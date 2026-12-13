/**
 * خريطة السنة الصومية: ١٢ شهر صغيرين جنب بعض، كل يوم صوم فيهم متعلّم بنقطة.
 *
 * السؤال اللي بتجاوبه: «السنة شكلها إيه؟» — الصوم الكبير فين، والصوم الصغير
 * فين، والشهور اللي كلها صوم. من غير أرقام، عشان الشهر كله يدخل في كف اليد.
 * كله من نفس `fastMonth` اللي بتغذّي شبكة الشهر، فمفيش حساب تاني للتواريخ.
 */
import type { LiturgyDay } from '../liturgy';
import { fastMonth, fastMonthSummary } from './month';
import type { FastMark } from './month';
import type { FastMonthDay } from './month';

export interface FastYearMonth {
  year: number;
  /** ١ = يناير. */
  month: number;
  /** خانات الشهر كاملة (مع خانات الأول الفاضية) — نفس شكل شبكة الشهر. */
  cells: FastMonthDay[];
  /** كام يوم صوم في الشهر، وكام منهم موسمي، وكام منهم صاحبه سجّل إنه صامه. */
  summary: { fast: number; seasonal: number; logged: number };
  /** الشهر فيه صوم موسمي؟ (بيتلوّن اسمه في الخريطة). */
  seasonal: boolean;
  /** الشهر فيه النهاردة؟ */
  current: boolean;
}

export interface FastYearMap {
  year: number;
  months: FastYearMonth[];
  /** إجمالي أيام الصوم في السنة، ومنهم الموسمي، ومنهم اللي اتسجل. */
  summary: { fast: number; seasonal: number; logged: number };
  /** عدد الشهور اللي فيهم صوم موسمي. */
  seasonalMonths: number;
}

/**
 * خريطة سنة كاملة. السنة اللي مش في التقويم المحمّل بترجع خريطة فاضية
 * (كل الخانات من غير صوم) — الواجهة بتستعمل `covered` قبل ما تعرضها.
 */
export function fastYearMap(
  days: readonly LiturgyDay[],
  year: number,
  todayISO: string,
  marks?: Map<string, FastMark>,
  logged?: ReadonlySet<string>,
): FastYearMap {
  const months: FastYearMonth[] = [];
  let fast = 0;
  let seasonalDays = 0;
  let loggedDays = 0;
  let seasonalMonths = 0;
  for (let month = 1; month <= 12; month += 1) {
    const cells = fastMonth(days, year, month, todayISO, marks, logged);
    const summary = fastMonthSummary(cells);
    const hasSeasonal = summary.seasonal > 0;
    fast += summary.fast;
    seasonalDays += summary.seasonal;
    loggedDays += summary.logged;
    if (hasSeasonal) seasonalMonths += 1;
    months.push({
      year,
      month,
      cells,
      summary,
      seasonal: hasSeasonal,
      current: cells.some((cell) => cell.today),
    });
  }
  return { year, months, summary: { fast, seasonal: seasonalDays, logged: loggedDays }, seasonalMonths };
}

/** السنة دي في التقويم المحمّل؟ (أول وآخر يوم منها موجودين) */
export function yearCovered(days: readonly LiturgyDay[], year: number): boolean {
  if (days.length === 0) return false;
  const first = `${year}-01-01`;
  const last = `${year}-12-31`;
  let hasFirst = false;
  let hasLast = false;
  for (const day of days) {
    if (day.d === first) hasFirst = true;
    if (day.d === last) hasLast = true;
    if (hasFirst && hasLast) return true;
  }
  return false;
}
