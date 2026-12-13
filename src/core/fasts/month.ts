/**
 * أيام الصوم في شهر: شبكة الشهر كاملة، وكل يوم فيه صوم بيتعلّم.
 *
 * الأصوام الموسمية والأسبوعية الاتنين بيتعلّموا هنا، لأن السؤال «آكل لحمة
 * النهاردة؟» مالوش علاقة بالعدّاد (العدّاد للموسمية بس، لأن الأسبوعية بتتكرر).
 * كله من تقويم التطبيق على الجهاز.
 */
import type { LiturgyDay } from '../liturgy';
import { SEASONAL_FASTS } from '../liturgy/fasts';
import { daysBetween, shiftISO, weekdayOf } from '../dates/iso';
import type { FastRun } from './progress';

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
  /** صاحبه سجّل إنه صام اليوم ده؟ (سجل شخصي على الجهاز، مش من التقويم) */
  logged: boolean;
}

export interface FastMark {
  /** اسم الصوم الموسمي لو اليوم منه — من `fastRuns` نفسها اللي بتغذّي الجدول. */
  seasonal: string | null;
  /** صوم أسبوعي (أربع/جمعة) برّه المواسم. */
  weekly: boolean;
  /** اسم العيد السيدي اللي أسقط الصوم في اليوم ده، لو فيه. */
  feast: string | null;
}

/**
 * علامة كل يوم في السنة: الصوم الموسمي من `fastRuns` (نفس مصدر الجدول والكاردات،
 * فمستحيل يختلفوا)، والأربع والجمعة من التقويم مع استرجاع الأيام اللي ضاعت
 * بسبب اسم عيد متكرر في البيانات.
 *
 * قاعدة الاسترجاع: العيد بيسقط صوم الأربع/الجمعة لو اسمه جه على يوم واحد في
 * السنة. اسم متكرر (زي «النيروز» اللي البيانات بتحطه على ٥ أيام) اسم موسم مش
 * عيد، فاليوم بيرجع صوم.
 */
export function fastMarks(
  days: readonly LiturgyDay[],
  runs: readonly FastRun[],
): Map<string, FastMark> {
  const marks = new Map<string, FastMark>();

  // ١) المواسم: كل يوم جوّه صوم من `fastRuns`.
  for (const run of runs) {
    let date = run.start;
    for (let guard = 0; guard < 400 && date <= run.end; guard += 1) {
      marks.set(date, { seasonal: run.key, weekly: false, feast: null });
      date = shiftISO(date, 1);
    }
  }

  // ٢) الأعياد السيدية اللي بتوقف الصوم. العيد بيسقط الصوم في يومه؛ الاسم
  // المتكرر على كام يوم (زي «النيروز» اللي البيانات بتحطه على ٥ أيام) بيسقط
  // أول يوم بس — لأنه هو العيد، والباقي اسم موسم مش عيد.
  const feastDates = new Map<string, string[]>();
  for (const day of days) {
    for (const celebration of day.ce ?? []) {
      const [name, kind] = celebration as [string, string];
      if (kind !== 'feast' && kind !== 'majorFeast') continue;
      const list = feastDates.get(name) ?? [];
      list.push(day.d);
      feastDates.set(name, list);
    }
  }
  const feastDay = new Map<string, string>();
  for (const [name, dates] of feastDates.entries()) {
    dates.sort();
    feastDay.set(dates[0], name);
  }

  // ٣) الأربع والجمعة: من التقويم، ونرجّع اللي ضاع بسبب اسم عيد متكرر.
  for (const day of days) {
    if (marks.has(day.d)) continue;
    // جوّه الخمسين مفيش صوم خالص.
    if (typeof day.s === 'string' && day.s.includes('Paschal')) continue;
    const name = day.f ?? null;
    const weekday = weekdayOf(day.d);
    if (name === 'Wednesday Fast' || name === 'Friday Fast') {
      marks.set(day.d, { seasonal: null, weekly: true, feast: null });
      continue;
    }
    if (name) {
      // اسم صوم موسمي مش داخل في أي صوم من `fastRuns` = يوم العيد نفسه أو
      // شواذ البيانات (زي ١٢ يوليو). مش يوم صوم.
      if (SEASONAL_FASTS.includes(name)) continue;
      marks.set(day.d, { seasonal: null, weekly: true, feast: null });
      continue;
    }
    if (weekday !== 3 && weekday !== 5) continue;
    const feast = feastDay.get(day.d);
    if (feast) {
      // عيد سيدي في يوم أربع/جمعة: مفيش صوم، وبنحفظ السبب.
      marks.set(day.d, { seasonal: null, weekly: false, feast });
      continue;
    }
    marks.set(day.d, { seasonal: null, weekly: true, feast: null });
  }
  return marks;
}

/** عدد أيام الصوم في شهر معيّن. */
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
  marks?: Map<string, FastMark>,
  logged?: ReadonlySet<string>,
): FastMonthDay[] {
  const byDate = new Map(days.map((day) => [day.d, day]));
  const cells: FastMonthDay[] = [];
  for (let i = 0; i < firstWeekday(year, month); i += 1) {
    cells.push({ date: null, day: null, fast: false, seasonal: null, today: false, logged: false });
  }
  const total = daysInMonth(year, month);
  for (let day = 1; day <= total; day += 1) {
    const iso = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const entry = byDate.get(iso);
    const raw = entry?.f ?? null;
    const mark = marks?.get(iso);
    const fast = marks ? Boolean(mark && (mark.seasonal || mark.weekly)) : Boolean(raw);
    const seasonal = marks
      ? (mark?.seasonal ?? null)
      : raw && SEASONAL_FASTS.includes(raw)
        ? raw
        : null;
    cells.push({
      date: iso,
      day,
      fast,
      seasonal: seasonal && SEASONAL_FASTS.includes(seasonal) ? seasonal : null,
      today: iso === todayISO,
      logged: Boolean(logged?.has(iso)),
    });
  }
  return cells;
}

/** كام يوم صوم في الشهر، وكام منهم موسمي. */
export function fastMonthSummary(cells: readonly FastMonthDay[]): {
  fast: number;
  seasonal: number;
  logged: number;
} {
  let fast = 0;
  let seasonal = 0;
  let logged = 0;
  for (const cell of cells) {
    if (!cell.fast) continue;
    fast += 1;
    if (cell.seasonal) seasonal += 1;
    if (cell.logged) logged += 1;
  }
  return { fast, seasonal, logged };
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
