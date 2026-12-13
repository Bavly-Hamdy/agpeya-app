/**
 * سجل الصوم الشخصي: أي يوم صمته فعلاً.
 *
 * ده سجل خاص بصاحبه: بيتخزن على الجهاز بس، ومش بيتزامن ومش بيتبعت لأي حد.
 * الأيام بتتسجل بالتاريخ الميلادي (YYYY-MM-DD) — نفس صيغة التقويم في التطبيق.
 */
import { daysBetween, shiftISO } from '../dates/iso';

export const FAST_LOG_STORAGE_KEY = 'agpeya.fastlog.v1';

export interface FastLogState {
  /** تواريخ الأيام اللي اتسجلت، مرتبة. */
  days: string[];
}

export const EMPTY_FAST_LOG: FastLogState = { days: [] };

const ISO = /^\d{4}-\d{2}-\d{2}$/;

/** بيقرا السجل من نص JSON، وأي حاجة مش مفهومة بتتجاهل بدل ما تسقط الشاشة. */
export function parseFastLog(raw: string | null): FastLogState {
  if (!raw) return EMPTY_FAST_LOG;
  try {
    const data = JSON.parse(raw) as unknown;
    const list = Array.isArray(data) ? data : (data as { days?: unknown })?.days;
    if (!Array.isArray(list)) return EMPTY_FAST_LOG;
    const days = [...new Set(list.filter((item): item is string => typeof item === 'string' && ISO.test(item)))];
    days.sort();
    return { days };
  } catch {
    return EMPTY_FAST_LOG;
  }
}

export function isLogged(state: FastLogState, iso: string): boolean {
  return state.days.includes(iso);
}

/**
 * بيسجّل اليوم أو بيشيله. المستقبل مبيتسجلش — السجل للحاجة اللي حصلت.
 */
export function toggleLogged(state: FastLogState, iso: string, todayISO: string): FastLogState {
  if (!ISO.test(iso) || iso > todayISO) return state;
  const days = isLogged(state, iso)
    ? state.days.filter((day) => day !== iso)
    : [...state.days, iso].sort();
  return { days };
}

/** كام يوم متسجل بين تاريخين (شاملين). */
export function countLogged(state: FastLogState, fromISO: string, toISO: string): number {
  return state.days.filter((day) => day >= fromISO && day <= toISO).length;
}

/** الأيام المتسجلة اللي بقت في المستقبل بعد تغيير التاريخ؟ مش بنحصلش — بنسيبها. */
export function loggedInRange(state: FastLogState, fromISO: string, toISO: string): string[] {
  return state.days.filter((day) => day >= fromISO && day <= toISO);
}

export interface FastLogStreaks {
  /** أطول سلسلة أيام متسجلة ورا بعض. */
  longest: number;
  /** السلسلة اللي لسه ماشية وبتوصل للنهاردة أو لأمبارح. */
  current: number;
}

/**
 * سلاسل الصوم: أطول سلسلة أيام متسجلة ورا بعض، والسلسلة اللي لسه ماشية.
 * السلسلة الحالية بتتحسب لو آخر يوم متسجل هو النهاردة أو أمبارح (اليوم اللي
 * لسه ما سجلتوش ما بيكسرهاش)، وأي حاجة أقدم معناها إن السلسلة اتقطعت.
 */
export function fastLogStreaks(state: FastLogState, todayISO: string): FastLogStreaks {
  const days = state.days;
  if (days.length === 0) return { longest: 0, current: 0 };
  let longest = 1;
  let run = 1;
  for (let i = 1; i < days.length; i += 1) {
    const gap = daysBetween(days[i - 1], days[i]);
    run = gap === 1 ? run + 1 : 1;
    if (run > longest) longest = run;
  }
  const last = days[days.length - 1];
  const sinceLast = daysBetween(last, todayISO);
  let current = 0;
  if (sinceLast === 0 || sinceLast === 1) {
    // نمشي بالعكس من آخر يوم لحد ما السلسلة تتقطع
    current = 1;
    for (let i = days.length - 1; i > 0; i -= 1) {
      if (daysBetween(days[i - 1], days[i]) === 1) current += 1;
      else break;
    }
  }
  return { longest, current };
}

/** مقارنة عدد أيام الصوم المتسجلة بين شهرين: فرق موجب = أكتر، سالب = أقل. */
export function compareLogged(
  current: number,
  previous: number,
): { delta: number; dir: 'up' | 'down' | 'same' } {
  const delta = current - previous;
  return { delta, dir: delta > 0 ? 'up' : delta < 0 ? 'down' : 'same' };
}

/** آخر `count` يوم لحد النهاردة (الأقدم الأول، والنهاردة آخر واحد). */
export function lastDays(todayISO: string, count: number): string[] {
  const out: string[] = [];
  for (let i = count - 1; i >= 0; i -= 1) out.push(shiftISO(todayISO, -i));
  return out;
}
