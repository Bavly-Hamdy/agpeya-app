import {
  EMPTY_MEMORIZE,
  MEMORIZE_KEY,
  addToMemorize,
  parseMemorize,
  removeFromMemorize,
  reviewMemorize,
  type MemorizeState,
} from './schedule';
import { writeLocal } from '../../platform/localWrite';

let state: MemorizeState = EMPTY_MEMORIZE;
let hydrated = false;
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

function hydrate(): void {
  hydrated = true;
  try {
    state = parseMemorize(window.localStorage.getItem(MEMORIZE_KEY));
  } catch {
    state = EMPTY_MEMORIZE;
  }
  emit();
}

function save(next: MemorizeState): void {
  state = next;
  writeLocal(MEMORIZE_KEY, JSON.stringify(next));
  emit();
}

export function subscribeMemorize(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** إعادة قراءة الحفظ من التخزين بعد سحب من السيرفر. */
export function reloadMemorize(): void {
  if (!hydrated) return;
  hydrate();
}

export function getMemorize(): MemorizeState {
  if (!hydrated) hydrate();
  return state;
}

export function memorizeAdd(id: string, today: string): void {
  if (!hydrated) hydrate();
  save(addToMemorize(state, id, today));
}

export function memorizeRemove(id: string): void {
  if (!hydrated) hydrate();
  save(removeFromMemorize(state, id));
}

export function memorizeReview(id: string, today: string, remembered: boolean): void {
  if (!hydrated) hydrate();
  save(reviewMemorize(state, id, today, remembered));
}
