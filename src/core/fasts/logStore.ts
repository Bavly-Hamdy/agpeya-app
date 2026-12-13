import { EMPTY_FAST_LOG, FAST_LOG_STORAGE_KEY, parseFastLog, toggleLogged } from './log';
import type { FastLogState } from './log';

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

function save(next: FastLogState): void {
  state = next;
  try {
    window.localStorage.setItem(FAST_LOG_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // التخزين ممكن يكون مقفول — السجل بيفضل في الذاكرة لحد ما الصفحة تتقفل.
  }
  emit();
}

/** بيسجّل اليوم أو بيشيله — على الجهاز بس. */
export function toggleFastLogDay(iso: string, todayISO: string): void {
  const current = getFastLog();
  const next = toggleLogged(current, iso, todayISO);
  if (next !== current) save(next);
}

export * from './log';
