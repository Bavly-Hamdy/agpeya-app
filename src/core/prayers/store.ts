import { HOUR_FAVORITES_KEY, moveFavorite, parseFavorites, toggleFavorite } from './order';
import { writeLocal } from '../../platform/localWrite';

let state: string[] = [];
let hydrated = false;
/** آخر قايمة ساعات صحيحة اتعملت بيها قراءة — إعادة التحميل بتستخدمها. */
let lastValid: readonly string[] = [];
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

function hydrate(valid: readonly string[]): void {
  hydrated = true;
  lastValid = valid;
  try {
    state = parseFavorites(window.localStorage.getItem(HOUR_FAVORITES_KEY), valid);
  } catch {
    state = [];
  }
  emit();
}

function save(next: string[]): void {
  state = next;
  writeLocal(HOUR_FAVORITES_KEY, JSON.stringify(next));
  emit();
}

export function subscribeHourFavorites(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** إعادة قراءة المفضلة من التخزين بعد سحب من السيرفر. */
export function reloadHourFavorites(): void {
  if (!hydrated) return;
  hydrate(lastValid);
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
