import type { Section } from '../agpeya/schema';

/**
 * تقدير وقت القراءة: عدد الكلمات ÷ سرعة قراءة هادية.
 * الأرقام دي تقديرية للعرض بس — مش بيتخزن منها حاجة ومش بتتبعت لأي حد.
 */
export const WORDS_PER_MINUTE = 140;

/** كلمات القسم بلغة الواجهة (وبترجع للعربي لو الإنجليزي ناقص). */
export function sectionWords(section: Section, language: 'ar' | 'en'): number {
  let words = 0;
  for (const paragraph of section.paragraphs) {
    const text = (language === 'ar' ? paragraph.ar : paragraph.en) ?? paragraph.ar ?? paragraph.en ?? '';
    if (!text) continue;
    words += text.trim().split(/\s+/).filter(Boolean).length;
  }
  return words;
}

/** دقايق تقديرية لعدد كلمات، وأقل حاجة دقيقة واحدة لو فيه أي كلام. */
export function minutesForWords(words: number, wordsPerMinute = WORDS_PER_MINUTE): number {
  if (words <= 0 || wordsPerMinute <= 0) return 0;
  return Math.max(1, Math.round(words / wordsPerMinute));
}

/** باقي الساعة من القسم الحالي لآخرها. */
export function remainingMinutes(
  sections: readonly Section[],
  fromIndex: number,
  language: 'ar' | 'en',
  wordsPerMinute = WORDS_PER_MINUTE,
): number {
  if (sections.length === 0) return 0;
  const start = Math.min(Math.max(0, fromIndex), sections.length - 1);
  let words = 0;
  for (let i = start; i < sections.length; i += 1) words += sectionWords(sections[i], language);
  return minutesForWords(words, wordsPerMinute);
}

/**
 * سرعة القراءة الشخصية: بتتحسب من سجل قراءتك نفسه (الفترة بين قسم والقسم اللي بعده
 * في نفس الساعة) بدل رقم ثابت. أقل من ٣ قراءات صالحة → مفيش سرعة شخصية وبنرجع للافتراضي.
 * كل الحساب محلي من سجل القراءة الموجود أصلًا: مفيش تخزين جديد ولا إرسال.
 */
export const MIN_PACE_WORDS = 60;
export const MIN_PACE_GAP_MS = 20 * 1000;
export const MAX_PACE_GAP_MS = 20 * 60 * 1000;
export const MIN_PACE_SAMPLES = 3;
export const PACE_FLOOR = 60;
export const PACE_CEILING = 320;

/** حدث قراءة بأقل الحقول اللي الحساب محتاجها. */
export interface PaceEvent {
  sectionIndex: number;
  at: string;
}

/** الوسيط: بيقاوم القراءة السريعة الغلط أو الساعة اللي سبتها مفتوحة. */
function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

/** سرعة القراءة الشخصية بالكلمة/دقيقة، أو null لو السجل مش كفاية. */
export function personalPace(
  events: readonly PaceEvent[],
  sections: readonly Section[],
  language: 'ar' | 'en',
): number | null {
  const usable = events
    .filter((event) => Number.isFinite(event.sectionIndex) && event.sectionIndex >= 0)
    .map((event) => ({ sectionIndex: event.sectionIndex, time: Date.parse(event.at) }))
    .filter((event) => Number.isFinite(event.time))
    .sort((a, b) => a.time - b.time);

  const samples: number[] = [];
  for (let i = 1; i < usable.length; i += 1) {
    const previous = usable[i - 1];
    const current = usable[i];
    const gap = current.time - previous.time;
    if (gap < MIN_PACE_GAP_MS || gap > MAX_PACE_GAP_MS) continue;
    const section = sections[previous.sectionIndex];
    if (!section) continue;
    const words = sectionWords(section, language);
    if (words < MIN_PACE_WORDS) continue;
    samples.push(words / (gap / 60000));
  }

  if (samples.length < MIN_PACE_SAMPLES) return null;
  const pace = Math.round(median(samples));
  if (!Number.isFinite(pace) || pace <= 0) return null;
  return Math.min(PACE_CEILING, Math.max(PACE_FLOOR, pace));
}
