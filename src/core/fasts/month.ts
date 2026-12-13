/**
 * أيام الصوم في شهر: شبكة الشهر كاملة، وكل يوم فيه صوم بيتعلّم.
 *
 * الأصوام الموسمية والأسبوعية الاتنين بيتعلّموا هنا، لأن السؤال «آكل لحمة
 * النهاردة؟» مالوش علاقة بالعدّاد (العدّاد للموسمية بس، لأن الأسبوعية بتتكرر).
 * كله من تقويم التطبيق على الجهاز.
 */
import type { LiturgyDay } from '../liturgy';
import { SEASONAL_FASTS } from '../liturgy/fasts';
import { daysBetween } from '../dates/iso';

export interface FastMonthDay {
  /** تاريخ اليوم بصيغة YYYY-MM-DD، أو null لو خانة فاضية في أول الشهر. */
  date: string | null;
  /** رقم اليوم في الشهر (١-based)، أو null للخانة الفاضية. */
  day: number | null;
  /** هل اليوم صوم؟ */
  fast: boolean;
  /** اسم الصوم الموسمي لو اليوم منه، وإلا null (صوم أسبوعي أو فاضي). */
  seasonal: string | null;
  /** النهاردة؟ */
  today: boolean;
}

/** عدد الأيام في شهر معيّن. */
function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** ٠ = الأحد … ٦ = السبت لأول يوم في الشهر. */
function firstWeekday(year: number, month: number): number {
  return new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
}

/**
 * شبكة الشهر: خانات فاضية في الأول لحد ما الأسبوع يبدأ من الأحد، وبعدها أيام
 * الشهر. الشهر هنا ميلادي (١ = يناير)، والبيانات بتغطي السنوات اللي مع التطبيق.
 */
export function fastMonth(
  days: readonly LiturgyDay[],
  year: number,
  month: number,
  todayISO: string,
): FastMonthDay[] {
  const byDate = new Map(days.map((day) => [day.d, day]));
  const cells: FastMonthDay[] = [];
  for (let i = 0; i < firstWeekday(year, month); i += 1) {
    cells.push({ date: null, day: null, fast: false, seasonal: null, today: false });
  }
  const total = daysInMonth(year, month);
  for (let day = 1; day <= total; day += 1) {
    const iso = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const entry = byDate.get(iso);
    const name = entry?.f ?? null;
    cells.push({
      date: iso,
      day,
      fast: Boolean(name),
      seasonal: name && SEASONAL_FASTS.includes(name) ? name : null,
      today: iso === todayISO,
    });
  }
  return cells;
}

/** كام يوم صوم في الشهر، وكام منهم موسمي. */
export function fastMonthSummary(cells: readonly FastMonthDay[]): { fast: number; seasonal: number } {
  let fast = 0;
  let seasonal = 0;
  for (const cell of cells) {
    if (!cell.fast) continue;
    fast += 1;
    if (cell.seasonal) seasonal += 1;
  }
  return { fast, seasonal };
}

/** الشهر اللي بعده (١٢ → يناير السنة اللي بعدها). */
export function nextMonth(year: number, month: number): { year: number; month: number } {
  return month === 12 ? { year: year + 1, month: 1 } : { year, month: month + 1 };
}

/** الشهر اللي قبله. */
export function previousMonth(year: number, month: number): { year: number; month: number } {
  return month === 1 ? { year: year - 1, month: 12 } : { year, month: month - 1 };
}

/** عدد أيام الشهر — بيستخدمه الاختبار والواجهة. */
export function monthLength(year: number, month: number): number {
  return daysInMonth(year, month);
}

/** فرق الأيام بين تاريخين — بيستخدمه الاختبار. */
export function monthDayGap(fromISO: string, toISO: string): number {
  return daysBetween(fromISO, toISO);
}
