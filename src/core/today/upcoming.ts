/**
 * الجاي: أقرب صوم وأقرب عيد بعد النهاردة، من بيانات التقويم القبطي اللي مع
 * التطبيق (coptic.io)، من غير أي حساب فلكي أو تخمين.
 *
 * القاعدة اللي بتتكتب على الشاشة:
 *  • الصوم الجاي = أول يوم بعد النهاردة في البيانات فيه اسم صوم مسجّل.
 *  • العيد الجاي = أول يوم بعد النهاردة فيه مناسبة من نوع عيد
 *    (feast / lordlyFeast / majorFeast / minorFeast)، مش تذكار ولا صوم.
 *  • لو البيانات خلصت قبل ما نلاقي حاجة، بنقول كده ومش بنخترع تاريخ.
 */
import { CELEBRATIONS, FASTS } from '../liturgy';
import type { LiturgyDay, Localized } from '../liturgy';

/** أنواع المناسبات اللي بتتحسب «عيد» في السؤال ده. */
const FEAST_TYPES = new Set(['feast', 'majorFeast', 'lordlyFeast', 'minorFeast']);

/**
 * الأصوام الموسمية اللي ليها بداية ونهاية في التقويم. صوم الأربع وصوم الجمعة
 * أسبوعية ومتكررة، فمش بتدخل في العدّاد: الشاشة بتعرض صوم النهاردة في مكان
 * تاني أصلًا، والعدّاد للسؤال «باقي كام على الصوم الجاي».
 */
const SEASONAL_FASTS = new Set([
  'Advent Fast',
  'Nativity Paramoun',
  'Theophany Paramoun',
  'Fast of Nineveh',
  'Great Lent',
  'Good Friday',
  "Apostles' Fast",
  'St. Mary Fast',
]);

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

function daysBetween(fromISO: string, toISO: string): number {
  const from = Date.parse(`${fromISO}T00:00:00Z`);
  const to = Date.parse(`${toISO}T00:00:00Z`);
  if (!Number.isFinite(from) || !Number.isFinite(to)) return 0;
  return Math.round((to - from) / 86_400_000);
}

/**
 * بيدوّر من بكرة لآخر البيانات المتاحة. الأيام لازم تكون مرتبة تصاعديًا
 * (زي ما بتطلع من ملفات السنوات).
 */
export function nextObservances(todayISO: string, days: LiturgyDay[]): UpcomingResult {
  let fast: Observance | null = null;
  let feast: Observance | null = null;
  let horizonEnd: string | null = null;

  // الصوم الموسمي الجاري النهاردة: بنعدّ للصوم اللي بعده، مش للصوم اللي إحنا فيه.
  const ongoing = days.find((day) => day.d === todayISO)?.f ?? null;
  const ongoingFast = ongoing && SEASONAL_FASTS.has(ongoing) ? ongoing : null;

  for (const day of days) {
    if (!horizonEnd || day.d > horizonEnd) horizonEnd = day.d;
    if (day.d <= todayISO) continue;

    if (!fast && day.f && SEASONAL_FASTS.has(day.f) && day.f !== ongoingFast) {
      fast = {
        kind: 'fast',
        dateISO: day.d,
        daysAway: daysBetween(todayISO, day.d),
        names: [labelFor(FASTS, day.f)],
        coptic: day.c,
      };
    }

    if (!feast) {
      const feasts = (day.ce ?? []).filter(([, type]) => FEAST_TYPES.has(type));
      if (feasts.length > 0) {
        feast = {
          kind: 'feast',
          dateISO: day.d,
          daysAway: daysBetween(todayISO, day.d),
          names: feasts.map(([name]) => labelFor(CELEBRATIONS, name)),
          coptic: day.c,
        };
      }
    }

    if (fast && feast) break;
  }

  return { fast, feast, horizonEnd };
}
