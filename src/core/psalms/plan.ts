import psalmIndexJson from '../agpeya/psalmIndex.json';
import type { HourId } from '../agpeya/schema';

/**
 * خطة المزامير في ٣٠ يوم.
 *
 * المزامير اللي في الأجبية ٧٧ مزمور (مش الـ١٥٠ كلهم)، والفهرس مبني على النص
 * نفسه، فكل مزمور عارف مكانه: الساعة ورقم القسم. الخطة بتقسّمهم على ٣٠ يوم
 * بالطريقة اللي المستخدم يختارها، وبتفتح المزمور في مكانه جوه الأجبية.
 *
 * كل حاجة بتتحسب من بيانات محفوظة على الجهاز؛ مفيش أي إرسال لبرّه.
 */

export interface PsalmPlace {
  hourId: HourId;
  sectionIndex: number;
  sectionId: string;
}

const PSALMS = (psalmIndexJson as unknown as { psalms: Record<string, PsalmPlace[]> }).psalms;

/** أرقام المزامير المتاحة في الأجبية، بالترتيب الرقمي. */
export const PSALM_NUMBERS: number[] = Object.keys(PSALMS)
  .map(Number)
  .filter((n) => Number.isFinite(n))
  .sort((a, b) => a - b);

export function psalmPlaces(psalm: number): PsalmPlace[] {
  return PSALMS[String(psalm)] ?? [];
}

/** أول مكان للمزمور: اللي الخطة بتفتحه. */
export function primaryPlace(psalm: number): PsalmPlace | null {
  const places = psalmPlaces(psalm);
  return places.length > 0 ? places[0] : null;
}

export type PsalmPlanMode = 'sequential' | 'balanced' | 'from';

export interface PsalmPlanState {
  /** الخطة اتظبطت ولسه متوقفة أو شغالة. */
  active: boolean;
  /** وقفها المستخدم مؤقتًا؛ التقدّم محفوظ زي ما هو. */
  paused: boolean;
  mode: PsalmPlanMode;
  /** المزمور اللي بيبدأ منه الترتيب (للوضع 'from' وللمرونة في الباقي). */
  startPsalm: number;
  /** عدد أيام الخطة. */
  days: number;
  /** تاريخ أول يوم بصيغة YYYY-MM-DD. */
  startedAt: string;
  /** المزامير اللي خلصت. */
  done: number[];
}

export const PSALMS_STORAGE_KEY = 'agpeya.psalms.v1';
export const DEFAULT_PSALM_DAYS = 30;

export const EMPTY_PSALM_PLAN: PsalmPlanState = {
  active: false,
  paused: false,
  // الشاشة بتعرض ترتيبين: متسلسل من الأول، أو من مزمور معيّن. الافتراضي الأول.
  mode: 'sequential',
  startPsalm: PSALM_NUMBERS[0] ?? 1,
  days: DEFAULT_PSALM_DAYS,
  startedAt: '',
  done: [],
};

export interface PsalmPlanDay {
  /** 0-based */
  index: number;
  /** تاريخ اليوم YYYY-MM-DD */
  date: string;
  psalms: number[];
  done: number;
  total: number;
}

function isoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

function daysBetween(a: string, b: string): number {
  const first = new Date(`${a}T00:00:00`);
  const second = new Date(`${b}T00:00:00`);
  if (Number.isNaN(first.getTime()) || Number.isNaN(second.getTime())) return 0;
  return Math.round((second.getTime() - first.getTime()) / 86400000);
}

/**
 * ترتيب المزامير حسب اختيار المستخدم:
 * - متسلسل: من أول مزمور لآخره بالترتيب الرقمي.
 * - من مكان معيّن: بيبدأ من مزمور معيّن ويكمّل لآخر الأجبية وبعدها يلف على اللي قبله،
 *   فمفيش مزمور بيتكرر ولا بيتساب.
 * - بالتساوي: نفس الترتيب المتسلسل بس التقسيم على الأيام بيتوازن بعدد المزامير
 *   في كل يوم (الزيادة بتتوزع على أول الأيام).
 */
export function orderedPsalms(state: PsalmPlanState): number[] {
  const all = PSALM_NUMBERS;
  if (all.length === 0) return [];
  if (state.mode === 'sequential') return [...all];
  const startIndex = Math.max(0, all.indexOf(state.startPsalm));
  return [...all.slice(startIndex), ...all.slice(0, startIndex)];
}

/** يقسّم قايمة على عدد أيام بأكبر تساوٍ ممكن. */
export function splitEvenly<T>(items: T[], days: number): T[][] {
  const count = Math.max(1, Math.floor(days));
  const out: T[][] = [];
  const base = Math.floor(items.length / count);
  let extra = items.length % count;
  let cursor = 0;
  for (let day = 0; day < count; day += 1) {
    const size = base + (extra > 0 ? 1 : 0);
    if (extra > 0) extra -= 1;
    out.push(items.slice(cursor, cursor + size));
    cursor += size;
  }
  return out;
}

/** أيام الخطة كاملة، محسوبة من إعداداتها وتاريخ بدايتها. */
export function buildPsalmDays(state: PsalmPlanState): PsalmPlanDay[] {
  const ordered = orderedPsalms(state);
  const chunks = splitEvenly(ordered, state.days);
  const doneSet = new Set(state.done);
  const start = state.startedAt ? new Date(`${state.startedAt}T00:00:00`) : null;
  return chunks.map((psalms, index) => ({
    index,
    date: start ? isoDate(addDays(start, index)) : '',
    psalms,
    done: psalms.filter((psalm) => doneSet.has(psalm)).length,
    total: psalms.length,
  }));
}

/** يوم النهاردة في الخطة، أو null لو الخطة مش شغالة أو عدّت أيامها. */
export function todayPsalmDay(state: PsalmPlanState, today: Date): PsalmPlanDay | null {
  if (!state.active || !state.startedAt) return null;
  const offset = daysBetween(state.startedAt, isoDate(today));
  if (offset < 0 || offset >= state.days) return null;
  return buildPsalmDays(state)[offset] ?? null;
}

/** المزمور الجاي اللي لسه ما اتقريش في يوم معيّن. */
export function nextPsalm(day: PsalmPlanDay, done: number[]): number | null {
  const doneSet = new Set(done);
  for (const psalm of day.psalms) {
    if (!doneSet.has(psalm)) return psalm;
  }
  return null;
}

/** نسبة تقدّم الخطة كلها 0..1 */
export function planProgress(state: PsalmPlanState): number {
  const total = PSALM_NUMBERS.length;
  if (total === 0) return 0;
  const doneSet = new Set(state.done);
  return Math.min(1, PSALM_NUMBERS.filter((psalm) => doneSet.has(psalm)).length / total);
}

/** بيبدأ الخطة من النهاردة (أو بيكمّلها لو كانت متوقفة). */
export function startPlan(state: PsalmPlanState, today: Date): PsalmPlanState {
  return {
    ...state,
    active: true,
    paused: false,
    startedAt: state.startedAt || isoDate(today),
  };
}

/** يوقف الخطة ويحفظ مكانها. */
export function pausePlan(state: PsalmPlanState): PsalmPlanState {
  return { ...state, paused: true };
}

/** يرجّعها شغالة من نفس المكان. */
export function resumePlan(state: PsalmPlanState): PsalmPlanState {
  return { ...state, active: true, paused: false };
}

/** بيعلّم مزمور إنه اتقري. */
export function markPsalmDone(state: PsalmPlanState, psalm: number): PsalmPlanState {
  if (!Number.isFinite(psalm) || state.done.includes(psalm)) return state;
  return { ...state, done: [...state.done, psalm].sort((a, b) => a - b) };
}

/** يبدأ الخطة من أول جديد بتقسيم جديد. */
export function restartPlan(state: PsalmPlanState, today: Date): PsalmPlanState {
  return { ...state, active: true, paused: false, startedAt: isoDate(today), done: [] };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** بيقرأ الخطة من التخزين ويتجاهل أي قيمة تالفة بدل ما يرمي. */
export function parsePsalmPlan(raw: string | null): PsalmPlanState {
  if (!raw) return EMPTY_PSALM_PLAN;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return EMPTY_PSALM_PLAN;
  }
  if (!isRecord(parsed)) return EMPTY_PSALM_PLAN;
  const mode: PsalmPlanMode =
    parsed.mode === 'sequential' || parsed.mode === 'balanced' || parsed.mode === 'from'
      ? parsed.mode
      : EMPTY_PSALM_PLAN.mode;
  const startPsalm =
    typeof parsed.startPsalm === 'number' && PSALM_NUMBERS.includes(parsed.startPsalm)
      ? parsed.startPsalm
      : EMPTY_PSALM_PLAN.startPsalm;
  const days =
    typeof parsed.days === 'number' && parsed.days >= 1 && parsed.days <= 365
      ? Math.floor(parsed.days)
      : DEFAULT_PSALM_DAYS;
  const startedAt = typeof parsed.startedAt === 'string' ? parsed.startedAt.slice(0, 10) : '';
  const done = Array.isArray(parsed.done)
    ? parsed.done.filter((n): n is number => typeof n === 'number' && PSALM_NUMBERS.includes(n))
    : [];
  return {
    active: parsed.active === true,
    paused: parsed.paused === true,
    mode,
    startPsalm,
    days,
    startedAt,
    done: [...new Set(done)].sort((a, b) => a - b),
  };
}
