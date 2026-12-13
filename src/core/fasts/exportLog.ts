import type { FastMark } from './month';
import type { FastLogState } from './log';
import { fastLogStreaks } from './log';

export interface FastLogExportOptions {
  language: 'ar' | 'en';
  /** علامة كل يوم — بتيجي من `fastMarks` عشان السطر يقول نوع الصوم. */
  marks: Map<string, FastMark>;
  today: string;
  /** اسم الشهر بلغة الواجهة. */
  monthName: (year: number, month: number) => string;
}

/**
 * سجل الصوم كملف نصي مقروء برّه التطبيق: الأيام المتسجلة مرتّبة بالشهر،
 * وجنب كل يوم نوع الصوم. النص ده للمستخدم، مش للاستيراد.
 */
export function fastLogToText(state: FastLogState, options: FastLogExportOptions): string {
  const { language, marks, today, monthName } = options;
  const days = [...state.days].sort();
  const streaks = fastLogStreaks(state, today);
  const ar = language === 'ar';

  const head = ar
    ? ['سجل الصوم — أجبية السواعي', `تاريخ التصدير: ${today}`, `عدد الأيام: ${days.length}`]
    : ['Fasting log — the Agpeya', `Exported: ${today}`, `Days: ${days.length}`];
  if (streaks.longest > 0) {
    head.push(ar ? `أطول سلسلة: ${streaks.longest} يوم` : `Longest streak: ${streaks.longest} days`);
  }

  const groups: string[] = [];
  let currentKey = '';
  for (const iso of days) {
    const year = Number(iso.slice(0, 4));
    const month = Number(iso.slice(5, 7));
    const day = Number(iso.slice(8, 10));
    const key = `${year}-${month}`;
    const name = monthName(year, month);
    if (key !== currentKey) {
      currentKey = key;
      const count = days.filter((item) => item.slice(0, 7) === iso.slice(0, 7)).length;
      groups.push('');
      groups.push(ar ? `${name} — ${count} يوم` : `${name} — ${count} days`);
    }
    const mark = marks.get(iso);
    const label = mark?.seasonal
      ? ar
        ? 'صوم موسمي'
        : 'seasonal fast'
      : mark?.weekly
        ? ar
          ? 'صوم أسبوعي'
          : 'weekly fast'
        : ar
          ? 'مش يوم صوم'
          : 'not a fasting day';
    groups.push(`  ${day} ${name} ${year} — ${label}`);
  }

  return [...head, ...groups, ''].join('\n');
}
