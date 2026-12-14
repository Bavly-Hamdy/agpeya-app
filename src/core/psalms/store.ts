import {
  EMPTY_PSALM_PLAN,
  PSALMS_STORAGE_KEY,
  parsePsalmPlan,
  type PsalmPlanState,
} from './plan';
import { writeLocal } from '../../platform/localWrite';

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

/** إعادة قراءة خطة المزامير من التخزين بعد سحب من السيرفر. */
export function reloadPsalmPlan(): void {
  if (!hydrated) return;
  hydrate();
}

export function updatePsalmPlan(next: PsalmPlanState): void {
  state = next;
  writeLocal(PSALMS_STORAGE_KEY, JSON.stringify(next));
  emit();
}

export * from './plan';
