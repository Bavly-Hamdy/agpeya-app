import {
  EMPTY_MEMORIZE,
  MEMORIZE_KEY,
  addToMemorize,
  parseMemorize,
  removeFromMemorize,
  reviewMemorize,
  type MemorizeState,
} from './schedule';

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
  try {
    window.localStorage.setItem(MEMORIZE_KEY, JSON.stringify(next));
  } catch {
    /* التخزين مقفول؟ الحالة بتفضل في الذاكرة. */
  }
  emit();
}

export function subscribeMemorize(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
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
