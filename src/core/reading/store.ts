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

/** حدث قراءة واحد: أي ساعة، أي قسم، وإمتى. ده اللي الخطة بتتعلم منه. */
export interface ReadingEvent {
  hourId: HourId;
  sectionIndex: number;
  at: string;
}

export interface ReadingState {
  lastHourId: HourId | null;
  progress: Partial<Record<HourId, HourProgress>>;
  /** سجل أحداث القراءة، الأقدم الأول. */
  events: ReadingEvent[];
}

/** أقصى عدد أحداث محفوظة، عشان الملف ما يكبرش بلا حد. */
const MAX_EVENTS = 4000;
/** نفس القسم في نفس الساعة خلال المدة دي بيتحسب حدث واحد. */
const EVENT_DEDUPE_MS = 5 * 60 * 1000;

export const EMPTY_READING_STATE: ReadingState = { lastHourId: null, progress: {}, events: [] };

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

  const events: ReadingEvent[] = Array.isArray(parsed.events)
    ? parsed.events.filter(isRecord).flatMap((value) => {
        if (!isHourIdValue(value.hourId)) return [];
        const index = value.sectionIndex;
        if (typeof index !== 'number' || !Number.isFinite(index) || index < 0) return [];
        if (typeof value.at !== 'string') return [];
        return [{ hourId: value.hourId, sectionIndex: Math.floor(index), at: value.at }];
      })
    : [];

  // ترحيل: نسخة أقدم من التطبيق كانت بتحفظ آخر موضع بس لكل ساعة، فبنولّد
  // من كل موضع حدث واحد بوقته المحفوظ بدل ما نرميه.
  if (!events.length) {
    for (const [hourId, entry] of Object.entries(progress)) {
      if (!entry) continue;
      events.push({ hourId: hourId as HourId, sectionIndex: entry.sectionIndex, at: entry.updatedAt });
    }
    events.sort((a, b) => a.at.localeCompare(b.at));
  }

  return {
    lastHourId: isHourIdValue(parsed.lastHourId) ? parsed.lastHourId : null,
    progress,
    events: events.slice(-MAX_EVENTS),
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

    const at = new Date().toISOString();
    const last = this.state.events[this.state.events.length - 1];
    const duplicate =
      last !== undefined &&
      last.hourId === hourId &&
      last.sectionIndex === index &&
      Date.parse(at) - Date.parse(last.at) < EVENT_DEDUPE_MS;

    const events = duplicate
      ? this.state.events
      : [...this.state.events, { hourId, sectionIndex: index, at }].slice(-MAX_EVENTS);

    const next: ReadingState = {
      lastHourId: hourId,
      progress: {
        ...this.state.progress,
        [hourId]: {
          sectionIndex: index,
          ...(titles ? { titles } : {}),
          updatedAt: at,
        },
      },
      events,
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
      events: this.state.events,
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
