import type { HourId } from '../agpeya';

/** إعدادات الخطة — كلها باختيار المستخدم، ومفيش أي قيمة بتتغير من غير علمه. */
export interface PlanSettings {
  /** كام يوم في الأسبوع. */
  daysPerWeek: number;
  /** طول الجلسة بالدقايق: ٥ = مزمور وإنجيل بس. */
  minutes: number;
  /** وقت التنبيه اللي هو اختاره، أو null يعني مفيش تنبيه. */
  reminder: string | null;
}

export interface PlanEntry {
  date: string;
  hourId: HourId;
  sectionIndexes: number[];
  minutes: number;
  done: boolean;
  /** short = وضع الخمس دقايق: مزمور وإنجيل بس. */
  mode: 'short' | 'full';
}

export interface PlanLogEntry {
  date: string;
  hourId: HourId;
  sections: number;
  done: boolean;
}

export interface PlanState {
  settings: PlanSettings;
  week: PlanEntry[];
  log: PlanLogEntry[];
}

export const PLAN_STORAGE_KEY = 'agpeya.plan.v1';

export const DEFAULT_PLAN_SETTINGS: PlanSettings = {
  daysPerWeek: 3,
  minutes: 10,
  reminder: null,
};

export const EMPTY_PLAN_STATE: PlanState = {
  settings: DEFAULT_PLAN_SETTINGS,
  week: [],
  log: [],
};

/** عدد الأقسام اللي بتتقري في الجلسة، تقدير بسيط: قسم ≈ دقيقة ونص. */
export function sectionsForMinutes(minutes: number): number {
  return Math.max(1, Math.round(minutes / 1.5));
}

export function isoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export interface HourMeta {
  id: HourId;
  /** أرقام الأقسام اللي هي مزمور أو إنجيل، بترتيبها. */
  psalmAndGospel: number[];
  sectionCount: number;
}

/**
 * اختيار الأقسام: وضع الخمس دقايق بياخد المزمور والإنجيل بس (نص الطقس اللي
 * بيتقرأ في أي حال)، وغيره بيكمّل من آخر موضع وقف عنده.
 */
export function pickSections(
  meta: HourMeta,
  minutes: number,
  lastSectionIndex: number | undefined,
): number[] {
  if (minutes <= 5) {
    return meta.psalmAndGospel.slice(0, 4);
  }
  const count = sectionsForMinutes(minutes);
  const start = lastSectionIndex !== undefined && lastSectionIndex + 1 < meta.sectionCount
    ? lastSectionIndex + 1
    : 0;
  const out: number[] = [];
  for (let i = 0; i < count; i += 1) {
    const index = (start + i) % meta.sectionCount;
    out.push(index);
  }
  return out;
}

/**
 * أيام الأسبوع المقترحة: لو عنده تاريخ قراءة، بنمشي على الأيام اللي بيسجّل فيها
 * مواضع فعلًا؛ لو مفيش تاريخ، بنوزّع الأيام على الأسبوع من غير ما نفترض عادة.
 */
export function suggestWeekdays(historyWeekdays: number[], daysPerWeek: number): number[] {
  const counts = new Map<number, number>();
  for (const weekday of historyWeekdays) counts.set(weekday, (counts.get(weekday) ?? 0) + 1);
  const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([weekday]) => weekday);
  const fallback = [0, 3, 5, 2, 4, 1, 6];
  const chosen: number[] = [];
  for (const weekday of [...ranked, ...fallback]) {
    if (chosen.length >= daysPerWeek) break;
    if (!chosen.includes(weekday)) chosen.push(weekday);
  }
  return chosen.sort((a, b) => a - b);
}

/**
 * بناء أسبوع جديد من تاريخ اليوم. بيحترم آخر موضع وقف عنده في كل ساعة،
 * وبيوزّع الساعات اللي بيقراها فعلًا بالتبادل.
 */
export function buildWeek(
  options: {
    today: Date;
    settings: PlanSettings;
    hours: HourMeta[];
    hourPriority: HourId[];
    historyWeekdays: number[];
    lastSectionIndex: Partial<Record<HourId, number>>;
  },
): PlanEntry[] {
  const { today, settings, hours, hourPriority, historyWeekdays, lastSectionIndex } = options;
  if (!hours.length) return [];
  const days = suggestWeekdays(historyWeekdays, settings.daysPerWeek);
  const order = hourPriority.length ? hourPriority : hours.map((hour) => hour.id);
  const byId = new Map(hours.map((hour) => [hour.id, hour]));
  const week: PlanEntry[] = [];

  days.forEach((weekday, position) => {
    let offset = (weekday - today.getDay() + 7) % 7;
    if (offset === 0 && position > 0) offset = 7;
    const date = addDays(today, offset);
    const hourId = order[position % order.length];
    const meta = byId.get(hourId);
    if (!meta) return;
    week.push({
      date: isoDate(date),
      hourId,
      sectionIndexes: pickSections(meta, settings.minutes, lastSectionIndex[hourId]),
      minutes: settings.minutes,
      done: false,
      mode: settings.minutes <= 5 ? 'short' : 'full',
    });
  });

  return week.sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * تسوية الأيام اللي فاتت: بتتسجّل في السجل بهدوء، ولو أكتر من نص الأيام اتفوّت
 * بنقلّل عدد أيام الأسبوع بدل ما نكدّس فروض فايتة.
 */
export function settleWeek(state: PlanState, today: Date): PlanState {
  const key = isoDate(today);
  const past = state.week.filter((entry) => entry.date < key);
  if (!past.length) return state;

  const log: PlanLogEntry[] = [
    ...state.log,
    ...past.map((entry) => ({
      date: entry.date,
      hourId: entry.hourId,
      sections: entry.sectionIndexes.length,
      done: entry.done,
    })),
  ];

  const recent = log.slice(-21);
  const missed = recent.filter((entry) => !entry.done).length;
  const settings =
    recent.length >= 4 && missed > recent.length / 2 && state.settings.daysPerWeek > 1
      ? { ...state.settings, daysPerWeek: state.settings.daysPerWeek - 1 }
      : state.settings;

  return {
    settings,
    week: state.week.filter((entry) => entry.date >= key),
    log,
  };
}

export function markDone(state: PlanState, date: string): PlanState {
  const entry = state.week.find((item) => item.date === date);
  if (!entry) return state;
  return {
    ...state,
    week: state.week.map((item) => (item.date === date ? { ...item, done: true } : item)),
    log: [
      ...state.log,
      { date, hourId: entry.hourId, sections: entry.sectionIndexes.length, done: true },
    ],
  };
}

/** عدد الأيام اللي فيها قراءة فعلية في سنة معيّنة، من سجل القراءة الحقيقي. */
export function readingDaysThisYear(
  events: { at: string }[],
  year: number,
): number {
  const days = new Set<string>();
  for (const event of events) {
    if (event.at.startsWith(String(year))) days.add(event.at.slice(0, 10));
  }
  return days.size;
}

export function yearLogCount(state: PlanState, year: number): number {
  return state.log.filter((entry) => entry.done && entry.date.startsWith(String(year))).length;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parsePlanState(raw: string | null): PlanState {
  if (!raw) return EMPTY_PLAN_STATE;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return EMPTY_PLAN_STATE;
  }
  if (!isRecord(parsed)) return EMPTY_PLAN_STATE;

  const settingsRaw = isRecord(parsed.settings) ? parsed.settings : {};
  const days = Number(settingsRaw.daysPerWeek);
  const minutes = Number(settingsRaw.minutes);
  const settings: PlanSettings = {
    daysPerWeek: Number.isFinite(days) ? Math.min(7, Math.max(1, Math.round(days))) : DEFAULT_PLAN_SETTINGS.daysPerWeek,
    minutes: [5, 10, 20, 30].includes(minutes) ? minutes : DEFAULT_PLAN_SETTINGS.minutes,
    reminder: typeof settingsRaw.reminder === 'string' ? settingsRaw.reminder : null,
  };

  const week: PlanEntry[] = Array.isArray(parsed.week)
    ? parsed.week.filter(isRecord).flatMap((entry) => {
        if (typeof entry.date !== 'string' || typeof entry.hourId !== 'string') return [];
        const indexes = Array.isArray(entry.sectionIndexes)
          ? entry.sectionIndexes.filter((value): value is number => typeof value === 'number')
          : [];
        return [
          {
            date: entry.date,
            hourId: entry.hourId as HourId,
            sectionIndexes: indexes,
            minutes: typeof entry.minutes === 'number' ? entry.minutes : settings.minutes,
            done: entry.done === true,
            mode: entry.mode === 'short' ? 'short' : 'full',
          } satisfies PlanEntry,
        ];
      })
    : [];

  const log: PlanLogEntry[] = Array.isArray(parsed.log)
    ? parsed.log.filter(isRecord).flatMap((entry) => {
        if (typeof entry.date !== 'string' || typeof entry.hourId !== 'string') return [];
        return [
          {
            date: entry.date,
            hourId: entry.hourId as HourId,
            sections: typeof entry.sections === 'number' ? entry.sections : 0,
            done: entry.done === true,
          } satisfies PlanLogEntry,
        ];
      })
    : [];

  return { settings, week, log: log.slice(-400) };
}
