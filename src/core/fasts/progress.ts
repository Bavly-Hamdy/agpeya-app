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
import { CELEBRATIONS } from '../liturgy/labels';
import { SEASONAL_FASTS, FEAST_TYPES, seasonKey } from '../liturgy/fasts';
import { daysBetween, shiftISO } from '../dates/iso';
import { paramounLength } from '../today/upcoming';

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

  // البرامون اللي مكتوب في البيانات كمناسبة بس (زي برامون عيد الميلاد) مش
  // بيطلع من خانة الصوم، فبنجمعه من المناسبات: أي يوم فيه «… Paramoun».
  const paramounDays = new Map<string, string[]>();
  for (const day of sorted) {
    for (const [name] of day.ce ?? []) {
      if (!name.endsWith('Paramoun')) continue;
      // برامون عيد الميلاد ليه قاعدة ثابتة تحت (يوم واحد قبل ٧ يناير)، فمش
      // بنجمعه من المناسبات عشان ما يطلعش مرتين.
      if (name === 'Nativity Paramoun') continue;
      const key = seasonKey(name);
      const list = paramounDays.get(key) ?? [];
      list.push(day.d);
      paramounDays.set(key, list);
    }
  }
  for (const [key, dates] of paramounDays) {
    if (runs.some((run) => run.key === key)) continue;
    const unique = [...new Set(dates)].sort();
    let groupStart: string | null = null;
    let previous: string | null = null;
    const flush = () => {
      if (!groupStart || !previous) return;
      runs.push({ key, start: groupStart, end: previous, count: daysBetween(groupStart, previous) + 1 });
      groupStart = null;
    };
    for (const date of unique) {
      if (previous && daysBetween(previous, date) !== 1) flush();
      if (!groupStart) groupStart = date;
      previous = date;
    }
    flush();
  }
  runs.sort((a, b) => a.start.localeCompare(b.start));

  // قواعد ثابتة من الطقس (مرجع كنسي مؤكد):
  //  • عيد الميلاد ٧ يناير، وصوم الميلاد ٤٣ يوم بينتهي ٦ يناير (اليوم اللي قبله).
  //    السنة القبطية الكبيسة بتحرّك بدايته يوم بدري (٢٥ نوفمبر بدل ٢٦) عشان يفضل ٤٣.
  //  • برامون عيد الميلاد يوم واحد: ٦ يناير.
  const NATIVITY_FAST_DAYS = 43;
  // عيد الميلاد ثابت ٧ يناير كل سنة، مهما كانت البيانات (سنة ١٧٤٤ الكبيسة
  // البيانات بتحط العيد ٨ يناير، والطقس إنه ٧ يناير والصوم ٤٣ يوم بينتهي ٦).
  const years = new Set(sorted.map((day) => Number(day.d.slice(0, 4))));
  const firstDay = sorted[0]?.d ?? null;
  const lastDay = sorted[sorted.length - 1]?.d ?? null;
  for (const year of years) {
    const feast = `${year}-01-07`;
    const end = shiftISO(feast, -1);
    const start = shiftISO(end, -(NATIVITY_FAST_DAYS - 1));
    // القاعدة دي بتتطبّق بس لما التقويم يغطي الصوم كله؛ لو البيانات ناقصة
    // (زي اختبار أو سنة لسه ما اتحمّلتش) ما بنخترعش بداية من برّه.
    if (!firstDay || !lastDay || start < firstDay || end > lastDay) continue;
    const overlapping = runs.filter((run) => run.key === 'Advent Fast' && run.end >= start && run.start <= end);
    if (overlapping.length > 0) {
      const keep = overlapping[0]!;
      keep.start = start;
      keep.end = end;
      keep.count = NATIVITY_FAST_DAYS;
      for (const extra of overlapping.slice(1)) runs.splice(runs.indexOf(extra), 1);
    } else if (!runs.some((run) => run.key === 'Advent Fast' && run.end === end)) {
      runs.push({ key: 'Advent Fast', start, end, count: NATIVITY_FAST_DAYS });
    }
    const paramoun = runs.find((run) => run.key === 'Nativity Paramoun' && run.end === end);
    if (paramoun) {
      paramoun.start = end;
      paramoun.end = end;
      paramoun.count = 1;
    } else {
      runs.push({ key: 'Nativity Paramoun', start: end, end, count: 1 });
    }
  }
  runs.sort((a, b) => a.start.localeCompare(b.start));

  // لو آخر يوم في الصوم فيه عيد، الصوم بيخلص قبله: البيانات بتحط يوم عيد الرسل
  // (٥ أبيب) صوم كمان، والطقس إن الصوم بيخلص ٤ أبيب.
  for (const run of runs) {
    const day = sorted.find((item) => item.d === run.end);
    if (!day || !(day.ce ?? []).some(([, type]) => FEAST_TYPES.has(type))) continue;
    if (run.count <= 1) continue;
    run.end = shiftISO(run.end, -1);
    run.count -= 1;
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
    // طول الصوم من التواريخ المعروضة نفسها، عشان الرقم ما يختلفش عن السطر اللي
    // تحته لو القواعد الطقسية حرّكت البداية أو النهاية.
    const length = daysBetween(run.start, run.end) + 1;
    return {
      key: run.key,
      label: FASTS[run.key] ?? { ar: run.key, en: run.key },
      start: run.start,
      end: run.end,
      days: length,
      dayNumber,
      remaining: active && dayNumber !== null ? length - dayNumber : null,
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

export interface FastBreak {
  /** يوم الإفطار (أول عيد بعد آخر يوم في الصوم). */
  date: string;
  label: Localized;
}

/**
 * إفطار الصوم: أول عيد بعد آخر يوم فيه. صوم الميلاد بيفطر عيد الميلاد،
 * والغطاس بيفطر عيد الغطاس… ولو مفيش عيد بعده (زي صوم يونان) بيرجع null
 * لأن الصوم ببساطة بينتهي ومفيش يوم إفطار.
 */
export function fastBreak(days: readonly LiturgyDay[], run: FastRun): FastBreak | null {
  const after = days
    .filter((day) => daysBetween(run.end, day.d) > 0)
    .sort((a, b) => a.d.localeCompare(b.d));
  for (const day of after) {
    const feast = (day.ce ?? []).find(([, type]) => FEAST_TYPES.has(type));
    if (feast) {
      return {
        date: day.d,
        label: CELEBRATIONS[feast[0]] ?? { ar: feast[0], en: feast[0] },
      };
    }
    if (daysBetween(run.end, day.d) > 7) break;
  }
  return null;
}
