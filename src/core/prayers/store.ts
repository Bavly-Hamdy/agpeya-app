import { HOUR_FAVORITES_KEY, moveFavorite, parseFavorites, toggleFavorite } from './order';

let state: string[] = [];
let hydrated = false;
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

function hydrate(valid: readonly string[]): void {
  hydrated = true;
  try {
    state = parseFavorites(window.localStorage.getItem(HOUR_FAVORITES_KEY), valid);
  } catch {
    state = [];
  }
  emit();
}

function save(next: string[]): void {
  state = next;
  try {
    window.localStorage.setItem(HOUR_FAVORITES_KEY, JSON.stringify(next));
  } catch {
    /* التخزين مقفول؟ الحالة بتفضل في الذاكرة. */
  }
  emit();
}

export function subscribeHourFavorites(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getHourFavorites(valid: readonly string[]): string[] {
  if (!hydrated) hydrate(valid);
  return state;
}

export function toggleHourFavorite(id: string, valid: readonly string[]): void {
  if (!hydrated) hydrate(valid);
  save(toggleFavorite(state, id, valid));
}

export function moveHourFavorite(id: string, direction: -1 | 1, valid: readonly string[]): void {
  if (!hydrated) hydrate(valid);
  save(moveFavorite(state, id, direction));
}

export function resetHourFavorites(): void {
  save([]);
}
