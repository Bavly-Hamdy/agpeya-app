/**
 * الجاي: أقرب صوم وأقرب عيد بعد النهاردة، من بيانات التقويم القبطي اللي مع
 * التطبيق (coptic.io)، من غير أي حساب فلكي أو تخمين.
 *
 * القاعدة اللي بتتكتب على الشاشة:
 *  • الصوم الجاي = أول يوم بعد النهاردة في البيانات فيه صوم موسمي.
 *  • العيد الجاي = أول يوم بعد النهاردة فيه مناسبة من نوع عيد
 *    (feast / lordlyFeast / majorFeast / minorFeast)، مش تذكار ولا صوم.
 *  • طول البرامون بيتحسب من يوم العيد نفسه، مش من طول السلسلة اللي في البيانات:
 *    البرامون يوم واحد قبل العيد، ويومين لو العيد يوم حد، وتلاتة لو العيد يوم
 *    الاتنين (طقس الكنيسة القبطية: السبت والأحد مش أيام انقطاع). البيانات
 *    بتحط البرامون ٣ أيام دايمًا، فلو أخدناها زي ما هي بنقول للمستخدم إن الصوم
 *    بدأ قبل ميعاده.
 *  • لو البيانات خلصت قبل ما نلاقي حاجة، بنقول كده ومش بنخترع تاريخ.
 */
import { CELEBRATIONS, FASTS } from '../liturgy';
import type { LiturgyDay, Localized } from '../liturgy';
import { SEASONAL_FASTS } from '../liturgy/fasts';
import { daysBetween, shiftISO, weekdayOf } from '../dates/iso';

/** أنواع المناسبات اللي بتتحسب «عيد» في السؤال ده. */
const FEAST_TYPES = new Set(['feast', 'majorFeast', 'lordlyFeast', 'minorFeast']);

export interface Observance {
  kind: 'fast' | 'feast';
  dateISO: string;
  daysAway: number;
  /** الأسماء المعروضة (ممكن يكون أكتر من عيد في نفس اليوم). */
  names: Localized[];
  coptic: [number, number, number];
}

export interface UpcomingResult {
  fast: Observance | null;
  feast: Observance | null;
  /** آخر يوم في البيانات المتاحة، عشان الشاشة تقول لحد فين بتشوف. */
  horizonEnd: string | null;
}

function labelFor(map: Record<string, Localized>, key: string): Localized {
  return map[key] ?? { ar: key, en: key };
}

/**
 * طول البرامون بطقس الكنيسة القبطية، محسوب من يوم العيد:
 * العيد يوم حد ← الجمعة والسبت، يوم الاتنين ← الجمعة والسبت والأحد،
 * وغير كده يوم واحد (اليوم اللي قبل العيد).
 */
export function paramounLength(feastISO: string): number {
  const weekday = weekdayOf(feastISO);
  if (weekday === 0) return 2;
  if (weekday === 1) return 3;
  return 1;
}

interface ParamounWindow {
  name: string;
  /** أول يوم في البرامون حسب الطقس. */
  start: string;
  /** آخر يوم قبل العيد. */
  end: string;
  feast: string;
}

function isParamoun(name: string | null | undefined): name is string {
  return typeof name === 'string' && name.endsWith('Paramoun');
}

function isFeast(day: LiturgyDay): boolean {
  return (day.ce ?? []).some(([, type]) => FEAST_TYPES.has(type));
}

/**
 * نوافذ البرامون: بنلاقي السلسلة اللي في البيانات، وبعدها بنحسب بدايتها من
 * يوم العيد اللي بعدها بدل ما ناخد طول السلسلة زي ما هو.
 */
function paramounWindows(days: LiturgyDay[]): ParamounWindow[] {
  const windows: ParamounWindow[] = [];
  let index = 0;
  while (index < days.length) {
    const day = days[index]!;
    const name = isParamoun(day.f) ? day.f : null;
    if (!name) {
      index += 1;
      continue;
    }
    let end = index;
    while (end + 1 < days.length && days[end + 1]!.f === name) end += 1;
    const feast = days.slice(end + 1).find((candidate) => isFeast(candidate));
    if (feast) {
      windows.push({
        name,
        feast: feast.d,
        start: shiftISO(feast.d, -paramounLength(feast.d)),
        end: shiftISO(feast.d, -1),
      });
    }
    index = end + 1;
  }
  return windows;
}

/**
 * بيدوّر من بكرة لآخر البيانات المتاحة. الأيام لازم تكون مرتبة تصاعديًا
 * (زي ما بتطلع من ملفات السنوات).
 */
export function nextObservances(todayISO: string, days: LiturgyDay[]): UpcomingResult {
  const ordered = [...days].sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0));
  const horizonEnd = ordered.length > 0 ? ordered[ordered.length - 1]!.d : null;
  const byDate = new Map(ordered.map((day) => [day.d, day]));

  const windows = paramounWindows(ordered);
  const ongoingParamoun = windows.find((window) => todayISO >= window.start && todayISO <= window.end) ?? null;

  // الصوم الموسمي الجاري النهاردة: بنعدّ للصوم اللي بعده، مش للصوم اللي إحنا فيه.
  const ongoing = byDate.get(todayISO)?.f ?? null;
  const ongoingFast = ongoing && SEASONAL_FASTS.includes(ongoing) ? ongoing : null;

  let fast: Observance | null = null;
  let feast: Observance | null = null;

  for (const day of ordered) {
    if (day.d <= todayISO) continue;

    if (!fast) {
      // البرامون ليه أول يوم محسوب من العيد، والباقي أيام جوه الصوم.
      const window = windows.find((candidate) => candidate.start === day.d);
      if (window && window.name !== ongoingFast && window.name !== ongoingParamoun?.name) {
        fast = {
          kind: 'fast',
          dateISO: window.start,
          daysAway: daysBetween(todayISO, window.start),
          names: [labelFor(FASTS, window.name)],
          coptic: day.c,
        };
      } else if (day.f && SEASONAL_FASTS.includes(day.f) && !isParamoun(day.f) && day.f !== ongoingFast) {
        fast = {
          kind: 'fast',
          dateISO: day.d,
          daysAway: daysBetween(todayISO, day.d),
          names: [labelFor(FASTS, day.f)],
          coptic: day.c,
        };
      }
    }

    if (!feast && isFeast(day)) {
      const feasts = (day.ce ?? []).filter(([, type]) => FEAST_TYPES.has(type));
      feast = {
        kind: 'feast',
        dateISO: day.d,
        daysAway: daysBetween(todayISO, day.d),
        names: feasts.map(([name]) => labelFor(CELEBRATIONS, name)),
        coptic: day.c,
      };
    }

    if (fast && feast) break;
  }

  return { fast, feast, horizonEnd };
}
