/**
 * موضع «ورد اليوم كامل»: رقم القسم في القراءة المتصلة (من أول باكر لآخر الستار)،
 * عشان القارئ يرجع لنفس المكان بعد ما يقفل التطبيق.
 */
import type { KeyValueStorage } from '../storage';
import { reportStorageError } from '../storage';

export interface DayReadState {
  /** رقم القسم في القراءة المتصلة (0-based). */
  index: number;
  /** إجمالي الأقسام وقت الحفظ، للتحقق إن الموضع لسه في حدود الورد. */
  total: number;
  updatedAt: string | null;
}

export const DAYREAD_STORAGE_KEY = 'agpeya.dayread.v1';
export const EMPTY_DAYREAD_STATE: DayReadState = { index: 0, total: 0, updatedAt: null };

type Listener = () => void;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parseDayReadState(raw: string | null): DayReadState {
  if (!raw) return EMPTY_DAYREAD_STATE;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return EMPTY_DAYREAD_STATE;
  }
  if (!isRecord(parsed)) return EMPTY_DAYREAD_STATE;
  const index = typeof parsed.index === 'number' && Number.isFinite(parsed.index) && parsed.index >= 0 ? Math.floor(parsed.index) : 0;
  const total = typeof parsed.total === 'number' && Number.isFinite(parsed.total) && parsed.total >= 0 ? Math.floor(parsed.total) : 0;
  return {
    index,
    total,
    updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : null,
  };
}

export class DayReadStore {
  private state: DayReadState = EMPTY_DAYREAD_STATE;
  private listeners = new Set<Listener>();
  private writeTimer: ReturnType<typeof setTimeout> | null = null;
  private pending: DayReadState | null = null;
  private hydrated = false;
  private readonly storage: KeyValueStorage;
  private readonly debounceMs: number;

  constructor(storage: KeyValueStorage, debounceMs = 500) {
    this.storage = storage;
    this.debounceMs = debounceMs;
  }

  getState = (): DayReadState => this.state;

  isHydrated = (): boolean => this.hydrated;

  /** فيه تعديل لسه مااتكتبش في التخزين؟ */
  hasPending = (): boolean => this.pending !== null;

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  async hydrate(): Promise<void> {
    try {
      const raw = await this.storage.getItem(DAYREAD_STORAGE_KEY);
      this.state = parseDayReadState(raw);
    } catch (error) {
      reportStorageError(error);
    } finally {
      this.hydrated = true;
      this.emit();
    }
  }

  save = (index: number, total: number): void => {
    if (!Number.isFinite(index) || index < 0) return;
    const nextIndex = Math.floor(index);
    const nextTotal = Math.max(0, Math.floor(total));
    if (this.state.index === nextIndex && this.state.total === nextTotal) return;
    this.commit({ index: nextIndex, total: nextTotal, updatedAt: new Date().toISOString() });
  };

  clear = (): void => {
    if (this.state.index === 0 && this.state.total === 0) return;
    this.commit(EMPTY_DAYREAD_STATE);
  };

  async flush(): Promise<void> {
    if (this.writeTimer) {
      clearTimeout(this.writeTimer);
      this.writeTimer = null;
    }
    const value = this.pending;
    if (!value) return;
    this.pending = null;
    try {
      await this.storage.setItem(DAYREAD_STORAGE_KEY, JSON.stringify(value));
    } catch (error) {
      reportStorageError(error);
    }
  }

  private commit(next: DayReadState): void {
    this.state = next;
    this.pending = next;
    this.emit();
    if (this.writeTimer) clearTimeout(this.writeTimer);
    this.writeTimer = setTimeout(() => {
      void this.flush();
    }, this.debounceMs);
  }

  private emit(): void {
    for (const listener of this.listeners) listener();
  }
}
