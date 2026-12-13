/**
 * أرشيف آية اليوم: نفس الدالة اللي بتختار آية النهاردة، بتتنادى على الأيام
 * اللي فاتت. الاختيار محسوب من التاريخ، فالنتيجة ثابتة ومش محتاجة تخزين.
 */
import { resolveDailyVerse } from './verse';
import type { DailyVerse } from './verse';

export interface ArchivedVerse {
  /** تاريخ اليوم الميلادي yyyy-mm-dd. */
  dateISO: string;
  verse: DailyVerse;
}

/**
 * بيرجّع آيات آخر `days` يوم (بما فيهم النهاردة)، الأحدث الأول، وبيسيب
 * الأيام اللي مالهاش آية في النسخة دي (مفيش مزمور أو مفيش بيانات طقس).
 */
export async function resolveVerseArchive(days = 30, from = new Date()): Promise<ArchivedVerse[]> {
  const dates: Date[] = [];
  for (let back = 0; back < days; back += 1) {
    dates.push(new Date(from.getFullYear(), from.getMonth(), from.getDate() - back));
  }
  const results = await Promise.all(
    dates.map(async (date) => {
      try {
        const result = await resolveDailyVerse(date);
        return result.status === 'verse' ? { dateISO: result.verse.dateISO, verse: result.verse } : null;
      } catch {
        return null;
      }
    }),
  );
  return results.filter((item): item is ArchivedVerse => item !== null);
}
