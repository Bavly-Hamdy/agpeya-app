/**
 * سجل الصوم الشخصي: أي يوم صمته فعلاً.
 *
 * ده سجل خاص بصاحبه: بيتخزن على الجهاز بس، ومش بيتزامن ومش بيتبعت لأي حد.
 * الأيام بتتسجل بالتاريخ الميلادي (YYYY-MM-DD) — نفس صيغة التقويم في التطبيق.
 */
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
