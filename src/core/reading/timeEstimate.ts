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
