/**
 * عدّاد الأصوام: لكل صوم موسمي في تقويم التطبيق — بدايته وآخره، وإحنا في
 * أنهي يوم منه، وباقي كام. كله من بيانات التقويم القبطي اللي مع التطبيق،
 * من غير أي حساب فلكي ولا تخمين.
 *
 * الأصوام الأسبوعية (الأربع والجمعة) مش بتدخل هنا: مالهاش بداية ونهاية،
 * وبتتكرر كل أسبوع.
 */
import { FASTS } from '../liturgy/labels';
import type { LiturgyDay, Localized } from '../liturgy';
import { paramounLength } from '../today/upcoming';

/** الأصوام الموسمية اللي ليها بداية ونهاية. */
export const SEASONAL_FASTS: readonly string[] = [
  'Advent Fast',
  'Nativity Paramoun',
  'Theophany Paramoun',
  'Fast of Nineveh',
  'Great Lent',
  'Good Friday',
  "Apostles' Fast",
  'St. Mary Fast',
];

export type FastState = 'active' | 'upcoming' | 'past';

export interface FastRun {
  /** اسم الصوم زي ما هو في البيانات (مفتاح الترجمة). */
  key: string;
  label: Localized;
  start: string;
  end: string;
  /** طول الصوم بالأيام. */
  days: number;
  /** إحنا في اليوم الكام من الصوم (١-based)، أو null لو مش شغال دلوقتي. */
  dayNumber: number | null;
  /** باقي كام يوم بعد النهاردة، أو null. */
  remaining: number | null;
  /** لو لسه جاي: باقي كام يوم على بدايته. */
  daysUntil: number | null;
  state: FastState;
}

function daysBetween(fromISO: string, toISO: string): number {
  const from = Date.parse(`${fromISO}T00:00:00Z`);
  const to = Date.parse(`${toISO}T00:00:00Z`);
  if (!Number.isFinite(from) || !Number.isFinite(to)) return 0;
  return Math.round((to - from) / 86_400_000);
}

/**
 * «الجمعة العظيمة» جوّه الصوم الكبير مش صوم لوحده: بنحسبها من أيام الصوم
 * الكبير عشان الصوم يطلع سلسلة واحدة (٥٥ يوم) مش قطعتين.
 */
function seasonKey(name: string): string {
  return name === 'Good Friday' ? 'Great Lent' : name;
}

function shiftISO(iso: string, deltaDays: number): string {
  const time = Date.parse(`${iso}T00:00:00Z`);
  if (!Number.isFinite(time)) return iso;
  return new Date(time + deltaDays * 86_400_000).toISOString().slice(0, 10);
}

/** بيجمّع أيام الصوم المتتالية اللي بنفس الاسم في «صوم» واحد. */
export function fastRuns(days: readonly LiturgyDay[], todayISO: string): FastRun[] {
  const sorted = [...days]
    .filter((day) => typeof day?.d === 'string')
    .sort((a, b) => a.d.localeCompare(b.d));

  const runs: { key: string; start: string; end: string; count: number }[] = [];
  for (const day of sorted) {
    const name = day.f;
    if (!name || !SEASONAL_FASTS.includes(name)) continue;
    const key = seasonKey(name);
    const last = runs[runs.length - 1];
    if (last && last.key === key && daysBetween(last.end, day.d) === 1) {
      last.end = day.d;
      last.count += 1;
    } else {
      runs.push({ key, start: day.d, end: day.d, count: 1 });
    }
  }

  // البرامون: البيانات بتحطه ٣ أيام دايمًا، والطقس إنه يوم قبل العيد، ويومين لو
  // العيد يوم حد، وتلاتة لو العيد يوم الاتنين. بنحسب بدايته من يوم العيد نفسه —
  // نفس القاعدة اللي شاشة «الجاي» بتستخدمها، عشان الشاشتين ما يتناقضوش.
  for (const run of runs) {
    if (!run.key.endsWith('Paramoun')) continue;
    const feast = shiftISO(run.end, 1);
    const length = paramounLength(feast);
    const start = shiftISO(feast, -length);
    if (start > run.start) {
      run.count -= daysBetween(run.start, start);
      run.start = start;
    }
  }

  const out: FastRun[] = runs.map((run) => {
    const startedBefore = daysBetween(run.start, todayISO) >= 0;
    const endsAfter = daysBetween(todayISO, run.end) >= 0;
    const active = startedBefore && endsAfter;
    const upcoming = daysBetween(todayISO, run.start) > 0;
    const dayNumber = active ? daysBetween(run.start, todayISO) + 1 : null;
    return {
      key: run.key,
      label: FASTS[run.key] ?? { ar: run.key, en: run.key },
      start: run.start,
      end: run.end,
      days: run.count,
      dayNumber,
      remaining: active && dayNumber !== null ? run.count - dayNumber : null,
      daysUntil: upcoming ? daysBetween(todayISO, run.start) : null,
      state: active ? 'active' : upcoming ? 'upcoming' : 'past',
    };
  });

  return out;
}

/**
 * اللي يهم الشاشة: الصوم الشغال دلوقتي (لو فيه)، وبعده أقرب صومين جايين.
 * الصوم الشغال بياخد الأولوية دايمًا.
 */
export function fastsForScreen(runs: readonly FastRun[], upcomingCount = 3): FastRun[] {
  const active = runs.filter((run) => run.state === 'active');
  const upcoming = runs
    .filter((run) => run.state === 'upcoming')
    .sort((a, b) => a.start.localeCompare(b.start))
    .slice(0, upcomingCount);
  return [...active, ...upcoming];
}
