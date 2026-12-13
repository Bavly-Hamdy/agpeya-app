import {
  EMPTY_PSALM_PLAN,
  PSALMS_STORAGE_KEY,
  parsePsalmPlan,
  type PsalmPlanState,
} from './plan';

let state: PsalmPlanState = EMPTY_PSALM_PLAN;
let hydrated = false;
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

function hydrate(): void {
  hydrated = true;
  try {
    state = parsePsalmPlan(window.localStorage.getItem(PSALMS_STORAGE_KEY));
  } catch {
    state = EMPTY_PSALM_PLAN;
  }
  emit();
}

export function getPsalmPlan(): PsalmPlanState {
  if (!hydrated) hydrate();
  return state;
}

export function subscribePsalmPlan(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function updatePsalmPlan(next: PsalmPlanState): void {
  state = next;
  try {
    window.localStorage.setItem(PSALMS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // التخزين ممكن يكون مقفول — الخطة بتفضل شغالة في الذاكرة.
  }
  emit();
}

export * from './plan';
