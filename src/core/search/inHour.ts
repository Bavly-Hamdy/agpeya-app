/**
 * بحث جوه نص ساعة واحدة بس.
 *
 * ليه ده غير البحث العام: البحث العام بيدوّر في كل الأجبية وبيرجّع أقسام.
 * هنا السؤال مختلف: «الكلمة دي فين في الصلاة اللي بصليها دلوقتي؟» — يعني
 * نفس تطبيع البحث العربي (تشكيل/همزات/تاء مربوطة)، بس على فقرات الساعة
 * الحالية، والنتيجة مواضع (قسم/فقرة) عشان نقدر ننطّ للفقرة نفسها.
 */
import { normalizeArabic, tokenize } from './normalize';

export interface InHourMatch {
  sectionIndex: number;
  paragraphIndex: number;
}

export interface InHourParagraph {
  sectionIndex: number;
  paragraphIndex: number;
  text: string;
}

/** كل فقرة فيها الكلمة (أو كل كلمات البحث) بترتيب الصلاة. */
export function findInHour(paragraphs: InHourParagraph[], query: string): InHourMatch[] {
  const q = normalizeArabic(query).trim();
  if (q.length === 0) return [];
  const tokens = tokenize(q);
  const out: InHourMatch[] = [];
  for (const paragraph of paragraphs) {
    const hay = normalizeArabic(paragraph.text);
    if (hay.trim().length === 0) continue;
    let hit: boolean;
    if (tokens.length === 0) {
      // استعلام كله كلمات وظيفية («في»، «من») مالوش جذر، فبنطابقه كنص عادي.
      hit = hay.includes(q);
    } else {
      const words = tokenize(hay);
      hit = tokens.every((token) => words.some((word) => word.startsWith(token)));
    }
    if (hit) out.push({ sectionIndex: paragraph.sectionIndex, paragraphIndex: paragraph.paragraphIndex });
  }
  return out;
}
