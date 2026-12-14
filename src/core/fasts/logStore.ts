import { EMPTY_FAST_LOG, FAST_LOG_STORAGE_KEY, parseFastLog, toggleLogged } from './log';
import { mergeLoggedDays } from './backupLog';
import type { FastLogState } from './log';
import { writeLocal } from '../../platform/localWrite';

let state: FastLogState = EMPTY_FAST_LOG;
let hydrated = false;
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

function hydrate(): void {
  hydrated = true;
  try {
    state = parseFastLog(window.localStorage.getItem(FAST_LOG_STORAGE_KEY));
  } catch {
    state = EMPTY_FAST_LOG;
  }
  emit();
}

export function getFastLog(): FastLogState {
  if (!hydrated) hydrate();
  return state;
}

export function subscribeFastLog(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** إعادة قراءة السجل من التخزين — بعد ما المزامنة تنزّل أيام من السيرفر. */
export function reloadFastLog(): void {
  if (!hydrated) return;
  hydrate();
}

function save(next: FastLogState): void {
  state = next;
  writeLocal(FAST_LOG_STORAGE_KEY, JSON.stringify(next));
  emit();
}

/** بيسجّل اليوم أو بيشيله — على الجهاز بس. */
export function toggleFastLogDay(iso: string, todayISO: string): void {
  const current = getFastLog();
  const next = toggleLogged(current, iso, todayISO);
  if (next !== current) save(next);
}

/** بيضم أيام من نسخة احتياطية للسجل، وبيرجّع عدد الأيام اللي اتضافت فعلاً. */
export function mergeFastLogDays(days: readonly string[], todayISO: string): number {
  const current = getFastLog();
  const { state: next, added } = mergeLoggedDays(current, days, todayISO);
  if (added > 0) save(next);
  return added;
}

export * from './log';
