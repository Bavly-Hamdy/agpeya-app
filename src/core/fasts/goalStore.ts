import { EMPTY_FAST_GOALS, FAST_GOAL_STORAGE_KEY, goalFor, parseFastGoals, setGoal } from './goal';
import type { FastGoalState } from './goal';
import { writeLocal } from '../../platform/localWrite';

let state: FastGoalState = EMPTY_FAST_GOALS;
let hydrated = false;
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

function hydrate(): void {
  hydrated = true;
  try {
    state = parseFastGoals(window.localStorage.getItem(FAST_GOAL_STORAGE_KEY));
  } catch {
    state = EMPTY_FAST_GOALS;
  }
  emit();
}

export function getFastGoals(): FastGoalState {
  if (!hydrated) hydrate();
  return state;
}

export function subscribeFastGoals(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** إعادة قراءة أهداف الصوم من التخزين بعد سحب من السيرفر. */
export function reloadFastGoals(): void {
  if (!hydrated) return;
  hydrate();
}

function save(next: FastGoalState): void {
  state = next;
  writeLocal(FAST_GOAL_STORAGE_KEY, JSON.stringify(next));
  emit();
}

/** بيحدد هدف الصوم اللي بيبدأ في التاريخ ده (أو بيمسحه لو صفر). */
export function setFastGoal(runStart: string, days: number, runLength: number): void {
  const next = setGoal(getFastGoals(), runStart, days, runLength);
  if (next !== getFastGoals()) save(next);
}

export { goalFor, FAST_GOAL_STORAGE_KEY };
export * from './goal';
