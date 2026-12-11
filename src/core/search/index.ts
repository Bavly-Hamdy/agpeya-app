import { hours, loadHour, localizedText } from '../agpeya';
import type { HourId } from '../agpeya';
import { expand, normalizeArabic, tokenize } from './normalize';

export interface SearchHit {
  hourId: HourId;
  hourOrder: number;
  hourName: { ar: string; en: string };
  sectionIndex: number;
  sectionTitle: { ar: string; en: string };
  text: { ar: string; en: string };
  score: number;
}

interface Doc {
  hourId: HourId;
  hourOrder: number;
  hourName: { ar: string; en: string };
  sectionIndex: number;
  sectionTitle: { ar: string; en: string };
  text: { ar: string; en: string };
  flat: string;
  tokens: string[];
  length: number;
}

interface SearchIndex {
  docs: Doc[];
  postings: Map<string, Map<number, number>>;
  averageLength: number;
}

let cached: SearchIndex | null = null;
let pending: Promise<SearchIndex> | null = null;

function title(value: unknown, fallback: string): { ar: string; en: string } {
  if (value && typeof value === 'object' && 'ar' in value && 'en' in value) {
    const record = value as { ar?: string | null; en?: string | null };
    const ar = record.ar ?? record.en ?? fallback;
    return { ar, en: record.en ?? ar };
  }
  return { ar: fallback, en: fallback };
}

async function build(): Promise<SearchIndex> {
  const docs: Doc[] = [];
  for (const summary of hours) {
    const hour = await loadHour(summary.id);
    hour.sections.forEach((section, sectionIndex) => {
      const sectionTitle = title(section.title, localizedText(summary.name, 'ar'));
      for (const paragraph of section.paragraphs) {
        const text = { ar: paragraph.ar ?? '', en: paragraph.en ?? '' };
        const flat = normalizeArabic(`${text.ar} ${text.en}`);
        const tokens = tokenize(`${text.ar} ${text.en}`);
        if (!tokens.length) continue;
        docs.push({
          hourId: summary.id,
          hourOrder: summary.order,
          hourName: title(summary.name, ''),
          sectionIndex,
          sectionTitle,
          text,
          flat,
          tokens,
          length: tokens.length,
        });
      }
    });
  }

  const postings = new Map<string, Map<number, number>>();
  docs.forEach((doc, index) => {
    for (const token of doc.tokens) {
      let bucket = postings.get(token);
      if (!bucket) {
        bucket = new Map();
        postings.set(token, bucket);
      }
      bucket.set(index, (bucket.get(index) ?? 0) + 1);
    }
  });

  const averageLength = docs.reduce((sum, doc) => sum + doc.length, 0) / Math.max(docs.length, 1);
  return { docs, postings, averageLength };
}

export function prepareSearch(): Promise<SearchIndex> {
  if (cached) return Promise.resolve(cached);
  if (!pending) {
    pending = build().then((index) => {
      cached = index;
      pending = null;
      return index;
    });
  }
  return pending;
}

const K1 = 1.2;
const B = 0.75;

/** بحث BM25 على كلمات الفقرات، مع ترجيح لو جملة البحث ظاهرة زي ما هي. */
export async function search(query: string, limit = 30): Promise<SearchHit[]> {
  const index = await prepareSearch();
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const normalized = normalizeArabic(trimmed);
  const terms = tokenize(trimmed);
  if (!terms.length) return [];

  const scores = new Map<number, number>();
  const total = index.docs.length;

  for (const term of terms) {
    const variants = expand(term);
    const weight = 1 / variants.length;
    for (const variant of variants) {
      const bucket = index.postings.get(variant);
      if (!bucket) continue;
      const df = bucket.size;
      const idf = Math.log(1 + (total - df + 0.5) / (df + 0.5));
      for (const [docIndex, tf] of bucket) {
        const doc = index.docs[docIndex];
        const norm = tf + K1 * (1 - B + (B * doc.length) / index.averageLength);
        const score = idf * ((tf * (K1 + 1)) / norm) * weight;
        scores.set(docIndex, (scores.get(docIndex) ?? 0) + score);
      }
    }
  }

  if (normalized.length >= 4) {
    index.docs.forEach((doc, docIndex) => {
      if (doc.flat.includes(normalized)) {
        scores.set(docIndex, (scores.get(docIndex) ?? 0) + 6);
      }
    });
  }

  return [...scores.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([docIndex, score]) => {
      const doc = index.docs[docIndex];
      return {
        hourId: doc.hourId,
        hourOrder: doc.hourOrder,
        hourName: doc.hourName,
        sectionIndex: doc.sectionIndex,
        sectionTitle: doc.sectionTitle,
        text: doc.text,
        score,
      };
    });
}
