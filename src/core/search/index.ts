import { hours, loadHour, localizedText } from '../agpeya';
import type { HourId } from '../agpeya';
import { expand, loose, normalizeArabic, tokenize } from './normalize';

export interface SearchPlacement {
  hourId: HourId;
  hourOrder: number;
  hourName: { ar: string; en: string };
  sectionIndex: number;
  sectionTitle: { ar: string; en: string };
}

export interface SearchHit extends SearchPlacement {
  text: { ar: string; en: string };
  score: number;
  /** نفس الفقرة بالحرف في ساعات تانية. */
  alsoIn: SearchPlacement[];
  /** عدد كلمات الفقرة، مستخدم في قاعدة ترتيب التهليل القصير. */
  words: number;
}

interface Doc {
  hourId: HourId;
  hourOrder: number;
  hourName: { ar: string; en: string };
  sectionIndex: number;
  sectionTitle: { ar: string; en: string };
  text: { ar: string; en: string };
  /** نص الفقرة وحده بعد التطبيع - ده مفتاح التجميع. */
  flat: string;
  /** نص الفقرة + عنوان القسم، لمكافأة تطابق الجملة زي ما هي. */
  haystack: string;
  tokens: string[];
  length: number;
  /** كلمات نص الفقرة بس، من غير عنوان القسم. */
  bodyWords: number;
}

interface SearchIndex {
  docs: Doc[];
  postings: Map<string, Map<number, number>>;
  byText: Map<string, number[]>;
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
        const body = tokenize(`${text.ar} ${text.en}`);
        if (!body.length) continue;
        // عنوان القسم جزء من الفهرس: من غيره البحث عن «المزمور السادس» أو
        // «قانون الإيمان» مش بيلاقي حاجة، لأن العنوان مش مكتوب في نص الفقرة.
        const titleTokens = tokenize(`${sectionTitle.ar} ${sectionTitle.en}`);
        const tokens = titleTokens.length ? [...body, ...titleTokens, ...titleTokens, ...titleTokens] : body;
        const flat = normalizeArabic(`${text.ar} ${text.en}`);
        const haystack = `${flat} ${normalizeArabic(`${sectionTitle.ar} ${sectionTitle.en}`)}`.trim();
        docs.push({
          hourId: summary.id,
          hourOrder: summary.order,
          hourName: title(summary.name, ''),
          sectionIndex,
          sectionTitle,
          text,
          flat,
          haystack,
          tokens,
          length: tokens.length,
          bodyWords: body.length,
        });
      }
    });
  }

  const postings = new Map<string, Map<number, number>>();
  docs.forEach((doc, index) => {
    const counts = new Map<string, number>();
    for (const token of doc.tokens) counts.set(token, (counts.get(token) ?? 0) + 1);
    // الشكل الفضفاض بيتفهرس كمان، عشان اللي بيكتب «السموات» يلاقي «السماوات».
    for (const [token, count] of [...counts]) {
      const variant = loose(token);
      if (variant !== token && variant.length >= 3) counts.set(variant, (counts.get(variant) ?? 0) + count);
    }
    for (const [token, count] of counts) {
      let bucket = postings.get(token);
      if (!bucket) {
        bucket = new Map();
        postings.set(token, bucket);
      }
      bucket.set(index, count);
    }
  });

  const byText = new Map<string, number[]>();
  docs.forEach((doc, index) => {
    const list = byText.get(doc.flat);
    if (list) list.push(index);
    else byText.set(doc.flat, [index]);
  });

  const averageLength = docs.reduce((sum, doc) => sum + doc.length, 0) / Math.max(docs.length, 1);
  return { docs, postings, byText, averageLength };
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

/** بيلاقي مكان قسم بالعنوان، عشان فهرس الحالات يقدر يفتح الفصل. */
export async function locateSection(sectionAr: string): Promise<SearchPlacement | null> {
  const index = await prepareSearch();
  const doc = index.docs.find((item) => item.sectionTitle.ar === sectionAr);
  if (!doc) return null;
  return {
    hourId: doc.hourId,
    hourOrder: doc.hourOrder,
    hourName: doc.hourName,
    sectionIndex: doc.sectionIndex,
    sectionTitle: doc.sectionTitle,
  };
}

/** نص الفقرة اللي فيها السطر ده، بلغتيه، عشان الاقتراح يظهر بلغة الواجهة. */
export async function locateQuote(sectionAr: string, quoteAr: string): Promise<{ ar: string; en: string } | null> {
  const index = await prepareSearch();
  const doc = index.docs.find((item) => item.sectionTitle.ar === sectionAr && item.text.ar.includes(quoteAr));
  return doc ? doc.text : null;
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
    // الشكل الفضفاض بيدخل بوزن أقل: بيلاقي اللي الكتابة فيه مختلفة، من غير ما
    // يزاحم التطابق الحرفي على أول النتايج.
    const looseTerm = loose(term);
    if (looseTerm !== term && looseTerm.length >= 3 && !variants.includes(looseTerm)) {
      variants.push(looseTerm);
    }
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
      if (doc.haystack.includes(normalized)) {
        scores.set(docIndex, (scores.get(docIndex) ?? 0) + 6);
      }
    });
  }

  // الفقرة الواحدة بتتكرر في كل الساعات، فبنجمعها في نتيجة واحدة بدل ما
  // تملأ القائمة بنفس النص ثماني مرات.
  const grouped: SearchHit[] = [];
  const byText = new Map<string, SearchHit>();
  // الفقرة القصيرة جدًا (زي «هلليلويا») بتغلب الفقرة الكاملة لو النتيجتين
  // قريبين، فبنرجّح الأطول شوية من غير ما نلغي تطابق الكلمة.
  const weighted = [...scores.entries()]
    .map(([docIndex, score]) => {
      const doc = index.docs[docIndex];
      const fullness = 0.85 + 0.15 * (Math.min(doc.bodyWords, 60) / 60);
      return [docIndex, score * fullness] as [number, number];
    })
    .sort((a, b) => b[1] - a[1]);

  for (const [docIndex, score] of weighted) {
    const doc = index.docs[docIndex];
    const seenHit = byText.get(doc.flat);
    if (seenHit) continue;
    const hit: SearchHit = {
      hourId: doc.hourId,
      hourOrder: doc.hourOrder,
      hourName: doc.hourName,
      sectionIndex: doc.sectionIndex,
      sectionTitle: doc.sectionTitle,
      text: doc.text,
      score,
      words: doc.bodyWords,
      alsoIn: (index.byText.get(doc.flat) ?? [])
        .map((other) => index.docs[other])
        .filter((other) => other.hourId !== doc.hourId || other.sectionIndex !== doc.sectionIndex)
        .map((other) => ({
          hourId: other.hourId,
          hourOrder: other.hourOrder,
          hourName: other.hourName,
          sectionIndex: other.sectionIndex,
          sectionTitle: other.sectionTitle,
        })),
    };
    byText.set(doc.flat, hit);
    grouped.push(hit);
  }

  // قاعدة مقصودة: الفقرة الكاملة بتسبق التهليل القصير (زي «هلليلويا») اللي
  // طابق نفس البحث، والتهليل بيفضل ظاهر تحت مش بيتشال.
  const REFRAIN_TOKENS = 3;
  const full: SearchHit[] = [];
  const refrains: SearchHit[] = [];
  for (const hit of grouped) {
    if (hit.words <= REFRAIN_TOKENS) refrains.push(hit);
    else full.push(hit);
  }

  return [...full, ...refrains].slice(0, limit);
}
