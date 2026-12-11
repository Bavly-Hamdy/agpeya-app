import { HOUR_IDS, type HourId } from '../agpeya/schema';
import type { KeyValueStorage } from '../storage';
import { reportStorageError } from '../storage';

/** عنوان القسم باللغتين، فيُعرض في الشاشة الرئيسية بلغة القارئ الحالية. */
export interface SectionTitles {
  ar: string | null;
  en: string | null;
}

export interface HourProgress {
  /** رقم القسم الذي وصل إليه القارئ (0-based). */
  sectionIndex: number;
  /**
   * عنوان القسم وقت الحفظ بالعربية والإنجليزية معًا.
   * غيابه يعني موضعًا محفوظًا بنسخة قديمة من التطبيق (كان يحفظ لغة واحدة فقط)،
   * والشاشة الرئيسية بتحلّ العنوان من ملف الساعة نفسه في الحالة دي.
   */
  titles?: SectionTitles;
  /** وقت الحفظ بصيغة ISO. */
  updatedAt: string;
}

export interface ReadingState {
  lastHourId: HourId | null;
  progress: Partial<Record<HourId, HourProgress>>;
}

export const EMPTY_READING_STATE: ReadingState = { lastHourId: null, progress: {} };

export const READING_STORAGE_KEY = 'agpeya.reading.v1';

type Listener = () => void;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isHourIdValue(value: unknown): value is HourId {
  return typeof value === 'string' && (HOUR_IDS as readonly string[]).includes(value);
}

/** يقرأ مواضع القراءة المحفوظة ويتجاهل أي مدخل تالف بدل ما يرمي استثناء. */
export function parseReadingState(raw: string | null): ReadingState {
  if (!raw) return EMPTY_READING_STATE;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return EMPTY_READING_STATE;
  }
  if (!isRecord(parsed)) return EMPTY_READING_STATE;

  const progress: Partial<Record<HourId, HourProgress>> = {};
  if (isRecord(parsed.progress)) {
    for (const [key, value] of Object.entries(parsed.progress)) {
      if (!isHourIdValue(key) || !isRecord(value)) continue;
      const sectionIndex = value.sectionIndex;
      if (typeof sectionIndex !== 'number' || !Number.isFinite(sectionIndex) || sectionIndex < 0) continue;
      const titles = isRecord(value.titles)
        ? {
            ar: typeof value.titles.ar === 'string' ? value.titles.ar : null,
            en: typeof value.titles.en === 'string' ? value.titles.en : null,
          }
        : undefined;
      progress[key] = {
        sectionIndex: Math.floor(sectionIndex),
        ...(titles ? { titles } : {}),
        updatedAt: typeof value.updatedAt === 'string' ? value.updatedAt : new Date().toISOString(),
      };
    }
  }

  return {
    lastHourId: isHourIdValue(parsed.lastHourId) ? parsed.lastHourId : null,
    progress,
  };
}

/**
 * مخزن مواضع القراءة. الحفظ مؤجَّل، لأن التمرير يولّد تغييرات كثيرة
 * وما ينفعش نكتب على التخزين مع كل واحد منها.
 */
export class ReadingStore {
  private state: ReadingState = EMPTY_READING_STATE;
  private listeners = new Set<Listener>();
  private writeTimer: ReturnType<typeof setTimeout> | null = null;
  private pending: ReadingState | null = null;
  private hydrated = false;
  private readonly storage: KeyValueStorage;
  private readonly debounceMs: number;

  constructor(storage: KeyValueStorage, debounceMs = 400) {
    this.storage = storage;
    this.debounceMs = debounceMs;
  }

  getState = (): ReadingState => this.state;

  isHydrated = (): boolean => this.hydrated;

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  async hydrate(): Promise<void> {
    try {
      const raw = await this.storage.getItem(READING_STORAGE_KEY);
      this.state = parseReadingState(raw);
    } catch (error) {
      reportStorageError(error);
    } finally {
      this.hydrated = true;
      this.emit();
    }
  }

  progressFor = (hourId: HourId): HourProgress | undefined => this.state.progress[hourId];

  savePosition = (hourId: HourId, sectionIndex: number, titles: SectionTitles | null): void => {
    if (!Number.isFinite(sectionIndex) || sectionIndex < 0) return;
    const index = Math.floor(sectionIndex);
    const previous = this.state.progress[hourId];
    if (
      previous &&
      previous.sectionIndex === index &&
      previous.titles?.ar === titles?.ar &&
      previous.titles?.en === titles?.en &&
      this.state.lastHourId === hourId
    ) {
      return;
    }

    const next: ReadingState = {
      lastHourId: hourId,
      progress: {
        ...this.state.progress,
        [hourId]: {
          sectionIndex: index,
          ...(titles ? { titles } : {}),
          updatedAt: new Date().toISOString(),
        },
      },
    };
    this.commit(next);
  };

  clear = (hourId?: HourId): void => {
    if (!hourId) {
      this.commit(EMPTY_READING_STATE);
      return;
    }
    const progress = { ...this.state.progress };
    delete progress[hourId];
    this.commit({
      lastHourId: this.state.lastHourId === hourId ? null : this.state.lastHourId,
      progress,
    });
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
      await this.storage.setItem(READING_STORAGE_KEY, JSON.stringify(value));
    } catch (error) {
      reportStorageError(error);
    }
  }

  private commit(next: ReadingState): void {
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
