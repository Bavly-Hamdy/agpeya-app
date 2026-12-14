import {
  EMPTY_PLAN_STATE,
  PLAN_STORAGE_KEY,
  parsePlanState,
  type PlanState,
} from './plan';
import { writeLocal } from '../../platform/localWrite';

let state: PlanState = EMPTY_PLAN_STATE;
let hydrated = false;
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

function hydrate(): void {
  hydrated = true;
  try {
    state = parsePlanState(window.localStorage.getItem(PLAN_STORAGE_KEY));
  } catch {
    state = EMPTY_PLAN_STATE;
  }
  emit();
}

export function getPlanState(): PlanState {
  if (!hydrated) hydrate();
  return state;
}

export function subscribePlan(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** إعادة قراءة الخطة من التخزين بعد سحب من السيرفر. */
export function reloadPlan(): void {
  if (!hydrated) return;
  hydrate();
}

export function updatePlan(next: PlanState): void {
  state = next;
  writeLocal(PLAN_STORAGE_KEY, JSON.stringify(next));
  emit();
}

export * from './plan';
