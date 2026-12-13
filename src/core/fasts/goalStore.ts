import { EMPTY_FAST_GOALS, FAST_GOAL_STORAGE_KEY, goalFor, parseFastGoals, setGoal } from './goal';
import type { FastGoalState } from './goal';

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

function save(next: FastGoalState): void {
  state = next;
  try {
    window.localStorage.setItem(FAST_GOAL_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // التخزين ممكن يكون مقفول — الهدف بيفضل في الذاكرة لحد ما الصفحة تتقفل.
  }
  emit();
}

/** بيحدد هدف الصوم اللي بيبدأ في التاريخ ده (أو بيمسحه لو صفر). */
export function setFastGoal(runStart: string, days: number, runLength: number): void {
  const next = setGoal(getFastGoals(), runStart, days, runLength);
  if (next !== getFastGoals()) save(next);
}

export { goalFor, FAST_GOAL_STORAGE_KEY };
export * from './goal';
