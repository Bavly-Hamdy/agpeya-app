/**
 * آية اليوم: سطر واحد من مزمور اليوم نفسه، لا من قائمة مختارة.
 *
 * القاعدة اللي بتحكم الاختيار — وهي مكتوبة على الشاشة كمان:
 *  ١) بنقرأ يوم النهاردة من بيانات coptic.io اللي مع التطبيق.
 *  ٢) بنجرّب مزامير اليوم بترتيب ثابت: مزمور العشية، ثم مزمور باكر، ثم المزمور.
 *  ٣) أول مزمور منهم موجود فعلًا في نسخة الأجبية دي (عن طريق فهرس المزامير
 *     المولَّد من ملفات الساعات) هو مصدر آية اليوم.
 *  ٤) السطر نفسه بيتختار برقم ثابت محسوب من تاريخ اليوم ومعرّف القسم، فالآية
 *     واحدة طول اليوم، وبتتكرر بنفس الشكل لو رجعت لنفس التاريخ تاني.
 *
 * لو مفيش مزمور لليوم في النسخة دي، الدالة بترجّع `not-in-corpus` ومعاها
 * مراجع اليوم، والشاشة بتقول كده بصراحة بدل ما تستبدل آية تانية.
 */
import { loadHour } from '../agpeya';
import psalmIndexJson from '../agpeya/psalmIndex.json';
import type { HourId, LanguageCode, Paragraph, Section } from '../agpeya/schema';
import { formatNumber } from '../i18n/strings';
import { READING_SLOTS, formatReference, loadLiturgyDay } from '../liturgy';
import type { LiturgyDay, Localized, ReadingKey } from '../liturgy';
import { vocalisedVerse } from './verseTashkeel';

interface PsalmIndexEntry {
  hourId: HourId;
  sectionIndex: number;
  sectionId: string;
}

const psalmIndex = psalmIndexJson as unknown as { psalms: Record<string, PsalmIndexEntry[]> };

/** ترتيب المحاولة، والساعة اللي بتتقدّم لو المزمور متكرر في أكتر من ساعة. */
const SLOT_ORDER: { key: ReadingKey; preferHour: HourId | null }[] = [
  { key: 'VPsalm', preferHour: 'vespers' },
  { key: 'MPsalm', preferHour: 'prime' },
  { key: 'LPsalm', preferHour: null },
];

export interface DailyVerse {
  dateISO: string;
  hourId: HourId;
  sectionIndex: number;
  sectionId: string;
  sectionTitle: Localized;
  psalmNumber: number;
  /** خانة القراءة اللي جه منها المزمور في ورد اليوم. */
  slot: ReadingKey;
  slotLabel: Localized;
  /** مرجع المزمور زي ما هو في بيانات coptic.io. */
  readingReference: string;
  paragraphIndex: number;
  ar: string;
  en: string | null;
}

export type DailyVerseResult =
  | { status: 'verse'; verse: DailyVerse }
  | { status: 'no-day'; dateISO: string }
  | { status: 'no-psalm'; day: LiturgyDay }
  | { status: 'not-in-corpus'; day: LiturgyDay; refs: { slotLabel: Localized; reference: string }[] };

/** بصمة ثابتة (FNV-1a) عشان الاختيار ما يتغيّرش بين تشغيل وتشغيل. */
function fingerprint(seed: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < seed.length; index += 1) {
    hash ^= seed.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

function isoDateOf(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/** أرقام المزامير في مرجع زي «Psalms 112:6-7;Psalms 112:9». */
export function psalmNumbersIn(reference: string | undefined | null): number[] {
  if (!reference) return [];
  const numbers: number[] = [];
  for (const match of reference.matchAll(/(?:Psalms?|Psalm)\s*(\d+)/gi)) {
    const value = Number(match[1]);
    if (Number.isFinite(value) && !numbers.includes(value)) numbers.push(value);
  }
  return numbers;
}

function slotLabelFor(slot: ReadingKey): Localized {
  const entry = READING_SLOTS.find((candidate) => candidate.key === slot);
  return entry ? entry.label : { ar: 'مزمور', en: 'Psalm' };
}

/**
 * بيختار سطر واحد من القسم: فقرات المزمور نفسها (مش الهلليلويا ولا الختام)،
 * وبيفضّل السطور اللي طولها معقول لآية تتقرأ في سطرين.
 */
function pickParagraph(section: Section, seed: string): { index: number; paragraph: Paragraph } | null {
  const candidates: { index: number; paragraph: Paragraph; length: number }[] = [];
  section.paragraphs.forEach((paragraph, index) => {
    const text = paragraph.ar;
    if (!text || text.trim().length === 0) return;
    if (paragraph.type === 'rubric' || paragraph.type === 'doxology' || paragraph.type === 'alleluia') return;
    candidates.push({ index, paragraph, length: text.trim().length });
  });
  if (candidates.length === 0) return null;

  const verseSized = candidates.filter((entry) => entry.length >= 50 && entry.length <= 200);
  const pool = verseSized.length > 0 ? verseSized : [candidates.slice().sort((a, b) => a.length - b.length)[0]!];
  const chosen = pool[fingerprint(seed) % pool.length]!;
  return { index: chosen.index, paragraph: chosen.paragraph };
}

async function verseForDay(day: LiturgyDay, dateISO: string): Promise<DailyVerseResult> {
  const tried: { slotLabel: Localized; reference: string }[] = [];

  for (const { key, preferHour } of SLOT_ORDER) {
    const reference = day.r[key];
    if (!reference) continue;
    const label = slotLabelFor(key);
    const numbers = psalmNumbersIn(reference);

    for (const psalmNumber of numbers) {
      const entries = psalmIndex.psalms[String(psalmNumber)];
      if (!entries || entries.length === 0) continue;
      const entry = (preferHour && entries.find((candidate) => candidate.hourId === preferHour)) || entries[0]!;

      let hour;
      try {
        hour = await loadHour(entry.hourId);
      } catch {
        continue;
      }
      const section = hour.sections[entry.sectionIndex];
      if (!section || section.psalmNumber !== psalmNumber) continue;

      const picked = pickParagraph(section, `${dateISO}|${section.id}`);
      if (!picked) continue;

      return {
        status: 'verse',
        verse: {
          dateISO,
          hourId: entry.hourId,
          sectionIndex: entry.sectionIndex,
          sectionId: section.id,
          sectionTitle: {
            ar: section.title.ar ?? '',
            en: section.title.en ?? '',
          },
          psalmNumber,
          slot: key,
          slotLabel: label,
          readingReference: reference,
          paragraphIndex: picked.index,
          ar: picked.paragraph.ar ?? '',
          en: picked.paragraph.en ?? null,
        },
      };
    }
    tried.push({ slotLabel: label, reference });
  }

  if (tried.length === 0) return { status: 'no-psalm', day };
  return { status: 'not-in-corpus', day, refs: tried };
}

/**
 * آخر حل لما ورد اليوم مايكونش في النسخة: بناخد مزمور من محتوى الأجبية نفسه.
 * الترتيب ثابت لكل تاريخ (بصمة التاريخ + رقم المزمور)، فآية اليوم بتفضل هي هي
 * طول اليوم، والمستخدم عمره ما بيشوف رسالة إن الورد مش موجود.
 */
async function verseFromCorpus(dateISO: string): Promise<DailyVerseResult | null> {
  const numbers = Object.keys(psalmIndex.psalms);
  const ordered = numbers
    .slice()
    .sort((a, b) => fingerprint(`${dateISO}|${a}`) - fingerprint(`${dateISO}|${b}`));

  for (const number of ordered) {
    const entries = psalmIndex.psalms[number];
    if (!entries) continue;
    for (const entry of entries) {
      let hour;
      try {
        hour = await loadHour(entry.hourId);
      } catch {
        continue;
      }
      const section = hour.sections[entry.sectionIndex];
      if (!section || section.psalmNumber !== Number(number)) continue;
      const picked = pickParagraph(section, `${dateISO}|${section.id}`);
      if (!picked) continue;
      return {
        status: 'verse',
        verse: {
          dateISO,
          hourId: entry.hourId,
          sectionIndex: entry.sectionIndex,
          sectionId: section.id,
          sectionTitle: {
            ar: section.title.ar ?? '',
            en: section.title.en ?? '',
          },
          psalmNumber: Number(number),
          slot: 'VPsalm',
          slotLabel: { ar: 'مزمور', en: 'Psalm' },
          readingReference: `Psalms ${number}`,
          paragraphIndex: picked.index,
          ar: picked.paragraph.ar ?? '',
          en: picked.paragraph.en ?? null,
        },
      };
    }
  }
  return null;
}

/**
 * آية اليوم لتاريخ معيّن. نفس التاريخ بيرجّع نفس الآية دايمًا.
 *
 * لو مزامير ورد اليوم مش موجودة في النسخة (أو مفيش بيانات طقس لليوم)، بنرجع
 * لمزمور من المحتوى نفسه بدل ما نعرض رسالة للمستخدم.
 */
export async function resolveDailyVerse(date: Date): Promise<DailyVerseResult> {
  const dateISO = isoDateOf(date);
  const day = await loadLiturgyDay(date);
  if (day) {
    const direct = await verseForDay(day, dateISO);
    if (direct.status === 'verse') return direct;
    const fallback = await verseFromCorpus(dateISO);
    return fallback ?? direct;
  }
  const fallback = await verseFromCorpus(dateISO);
  return fallback ?? { status: 'no-day', dateISO };
}

/**
 * مرجع السطر نفسه: المزمور اللي السطر مطبوع فيه، من غير أرقام آيات — لأن
 * نسخة الأجبية دي مش مرقّمة بالآيات، وقراءة اليوم ممكن تكون جزء من المزمور
 * مش السطر المختار. المرجع بيغطي السطر لأنه المزمور كله.
 */
export function psalmReference(verse: DailyVerse, language: LanguageCode): string {
  // الترقيم المعتمد هو اللي في عنوان القسم من الأجبية نفسها (الترقيم السبعيني):
  // «المزمور المائة والثاني عشر». الرقم psalmNumber جاي من فهرس المزامير
  // (ترقيم عبري) وبيختلف في بعض المزامير، فمابيتعرضش للمستخدم — البحث بس.
  const title = (language === 'ar' ? verse.sectionTitle.ar : verse.sectionTitle.en).trim();
  if (title) return title;
  return language === 'ar' ? `مزمور ${formatNumber(verse.psalmNumber, 'ar')}` : `Psalm ${verse.psalmNumber}`;
}

/** علامات عزل الاتجاه: بتخلّي الجزء الرقمي كتلة واحدة مش بتتقسّم. */
const LRI = '\u2066';
const PDI = '\u2069';
/** علامة اتجاه من الشمال لليمين: بتخلّي الشرطة بين رقمين جزء من المدى. */
const LRM = '\u200e';

/**
 * بيلفّ كل جزء رقمي في المرجع في عزل اتجاهي.
 *
 * الشرطة بين رقمين علامة محايدة، فبتتقسّم لكتلتين وتتقري بالمقلوب لو العين مشيت
 * من الشمال لليمين. العزل لوحده مش كفاية (اتقاس: المدى بيفضل مقلوب جوه العزل)،
 * فبنحط علامة LRM حوالين الشرطة كمان عشان تبقى جزء من المدى. اسم السفر بيفضل
 * برّه العزل عشان يفضل أول حاجة في القراءة العربية.
 */
function rangeSafe(numbers: string): string {
  return numbers.replace(/-/g, `${LRM}-${LRM}`);
}

export function isolateReferenceParts(reference: string, language: LanguageCode): string {
  const separator = language === 'ar' ? '،' : ',';
  const chunks = reference
    .split(separator)
    .map((chunk) => chunk.trim())
    .filter(Boolean);
  const [head, ...rest] = chunks;
  if (!head) return reference;
  const firstDigit = head.search(/[0-9٠-٩]/);
  if (firstDigit < 0) return reference;
  const book = head.slice(0, firstDigit).trimEnd();
  const numbers = head.slice(firstDigit);
  const parts = [
    book ? `${book} ${LRI}${rangeSafe(numbers)}${PDI}` : `${LRI}${rangeSafe(numbers)}${PDI}`,
    ...rest.map((chunk) => `${LRI}${rangeSafe(chunk)}${PDI}`),
  ];
  return parts.join(`${separator} `);
}

/**
 * مراجع ورد اليوم كلها في سطر واحد: اسم السفر بيتكتب مرة واحدة والأجزاء وراه،
 * بدل ما يتكرر لكل خانة قراءة. مثال: «مزامير ٧٢:١-٢، ١١، ١٩، ١٧».
 */
export function referencesLine(refs: { reference: string }[], language: LanguageCode): string {
  const joined = refs
    .map((entry) => entry.reference.trim())
    .filter((reference) => reference.length > 0)
    .join(';');
  const formatted = formatNumber(formatReference(joined, language), language);
  return isolateReferenceParts(formatted, language);
}

/** نص الآية بلغة القارئ، مع بيان إن مكنش ليها ترجمة إنجليزية في النص. */
export function verseText(verse: DailyVerse, language: LanguageCode): { text: string; missingEnglish: boolean } {
  if (language === 'en') {
    const english = verse.en?.trim() ?? '';
    if (english.length > 0) return { text: english, missingEnglish: false };
    return { text: verse.ar, missingEnglish: true };
  }
  // آية اليوم بس هي اللي بتتقرأ مشكولة؛ بقية نصوص الأجبية زي ما هي.
  return {
    text: vocalisedVerse(verse.hourId, verse.sectionIndex, verse.paragraphIndex, verse.ar),
    missingEnglish: false,
  };
}

/** يقرّب نص الآية لطول إشعار من غير ما يقطع كلمة. */
export function shorten(text: string, max: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const space = cut.lastIndexOf(' ');
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).trimEnd()}…`;
}

/** المسار اللي بيفتح القارئ على السطر نفسه (١-based للقسم، زي اللي في الشاشة). */
export function verseHash(verse: DailyVerse): string {
  return `#/hour/${verse.hourId}/${verse.sectionIndex + 1}`;
}
