/**
 * صفحات تصدير السجل: الشكل اللي بيتحوّل بعدها PDF.
 *
 * الحساب هنا نقي (من غير DOM) عشان الاختبار يغطيه، والرسم في `platform/logPdf`.
 */
import type { FastMark } from './month';
import type { FastLogState } from './log';
import { fastLogStreaks } from './log';

export interface LogPageDay {
  /** «الخميس ٣ ديسمبر» */
  date: string;
  /** نوع الصوم في اليوم ده، أو فاضي لو مش معروف. */
  mark: string;
}

export interface LogPageBlock {
  /** اسم الشهر والسنة. */
  month: string;
  /** عدد الأيام المتسجلة في الشهر ده. */
  count: number;
  days: LogPageDay[];
}

export interface LogPage {
  title: string;
  /** سطور الملخّص تحت العنوان. */
  meta: string[];
  blocks: LogPageBlock[];
}

export interface LogPageOptions {
  language: 'ar' | 'en';
  marks: Map<string, FastMark>;
  today: string;
  /** تاريخ التصدير بلغة الواجهة وأرقامها (مش ISO — الـISO بيتقلب في العرض). */
  todayLabel: string;
  monthName: (year: number, month: number) => string;
  /** اسم اليوم بالكامل، زي «الخميس ٣ ديسمبر». */
  dayLabel: (iso: string) => string;
  /** نص العدد بلغة الواجهة (عربي هندي في العربي). */
  number: (value: number) => string;
}

/** اسم علامة اليوم بنفس صياغة تصدير النص، عشان التصديرين ما يختلفوش. */
export function markLabel(mark: FastMark | undefined, ar: boolean): string {
  if (mark?.seasonal) return ar ? 'صوم موسمي' : 'seasonal fast';
  if (mark?.weekly) return ar ? 'صوم أسبوعي' : 'weekly fast';
  return ar ? 'مش يوم صوم' : 'not a fasting day';
}

/**
 * بيجهّز صفحات السجل: العنوان، الملخّص، وبعدها الأيام مجموعة بالشهر.
 * أيام من غير نوع صوم معروف بتظهر من غير العلامة بدل ما تختفي.
 */
export function buildLogPage(state: FastLogState, options: LogPageOptions): LogPage {
  const { language, marks, today, todayLabel, monthName, dayLabel, number } = options;
  const ar = language === 'ar';
  const days = [...state.days].sort();
  const streaks = fastLogStreaks(state, today);

  const meta = [
    ar ? `تاريخ التصدير: ${todayLabel}` : `Exported: ${todayLabel}`,
    ar ? `عدد الأيام: ${number(days.length)}` : `Days: ${number(days.length)}`,
  ];
  if (streaks.longest > 0) {
    meta.push(ar ? `أطول سلسلة: ${number(streaks.longest)} يوم` : `Longest streak: ${number(streaks.longest)} days`);
  }

  const blocks: LogPageBlock[] = [];
  let currentKey = '';
  for (const iso of days) {
    const year = Number(iso.slice(0, 4));
    const month = Number(iso.slice(5, 7));
    const key = `${year}-${month}`;
    if (key !== currentKey) {
      currentKey = key;
      blocks.push({ month: monthName(year, month), count: 0, days: [] });
    }
    const block = blocks[blocks.length - 1];
    block.days.push({ date: dayLabel(iso), mark: markLabel(marks.get(iso), ar) });
    block.count += 1;
  }

  return {
    title: ar ? 'سجل الصوم — أجبية السواعي' : 'Fasting log — the Agpeya',
    meta,
    blocks,
  };
}
