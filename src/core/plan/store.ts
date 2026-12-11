import {
  EMPTY_PLAN_STATE,
  PLAN_STORAGE_KEY,
  parsePlanState,
  type PlanState,
} from './plan';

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

export function updatePlan(next: PlanState): void {
  state = next;
  try {
    window.localStorage.setItem(PLAN_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // التخزين ممكن يكون مقفول — الخطة بتفضل شغّالة في الذاكرة لحد ما الصفحة تتقفل.
  }
  emit();
}

export * from './plan';
