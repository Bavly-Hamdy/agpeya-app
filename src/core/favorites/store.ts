/**
 * المفضلة: سطر واحد محفوظ بموضعه بالكامل (الساعة، القسم، الفقرة) عشان
 * الرجوع ليه يفتح القارئ على نفس المكان، مش على نص منزوع من سياقه.
 */
import { HOUR_IDS, type HourId } from '../agpeya/schema';
import type { KeyValueStorage } from '../storage';
import { reportStorageError } from '../storage';

export interface FavoriteLine {
  /** معرّف ثابت: نفس السطر في نفس الموضع ليه نفس المعرّف. */
  id: string;
  hourId: HourId;
  sectionIndex: number;
  paragraphIndex: number;
  ar: string;
  en: string | null;
  sectionTitle: { ar: string | null; en: string | null };
  savedAt: string;
}

export const FAVORITES_STORAGE_KEY = 'agpeya.favorites.v1';
/** سقف معقول: المفضلة قائمة للرجوع، مش أرشيف. */
export const MAX_FAVORITES = 500;

export function favoriteId(hourId: HourId, sectionIndex: number, paragraphIndex: number): string {
  return `${hourId}:${sectionIndex}:${paragraphIndex}`;
}

type Listener = () => void;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isHourIdValue(value: unknown): value is HourId {
  return typeof value === 'string' && (HOUR_IDS as readonly string[]).includes(value);
}

function indexValue(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? Math.floor(value) : null;
}

/** يقرأ المفضلة ويتجاهل أي مدخل تالف بدل ما يرمي استثناء. */
export function parseFavorites(raw: string | null): FavoriteLine[] {
  if (!raw) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) return [];

  const out: FavoriteLine[] = [];
  const seen = new Set<string>();
  for (const value of parsed) {
    if (!isRecord(value)) continue;
    if (!isHourIdValue(value.hourId)) continue;
    const sectionIndex = indexValue(value.sectionIndex);
    const paragraphIndex = indexValue(value.paragraphIndex);
    if (sectionIndex === null || paragraphIndex === null) continue;
    if (typeof value.ar !== 'string' || value.ar.trim().length === 0) continue;
    const titles = isRecord(value.sectionTitle) ? value.sectionTitle : {};
    const id = favoriteId(value.hourId, sectionIndex, paragraphIndex);
    if (seen.has(id)) continue;
    seen.add(id);
    out.push({
      id,
      hourId: value.hourId,
      sectionIndex,
      paragraphIndex,
      ar: value.ar,
      en: typeof value.en === 'string' && value.en.trim().length > 0 ? value.en : null,
      sectionTitle: {
        ar: typeof titles.ar === 'string' ? titles.ar : null,
        en: typeof titles.en === 'string' ? titles.en : null,
      },
      savedAt: typeof value.savedAt === 'string' ? value.savedAt : new Date().toISOString(),
    });
  }
  return out.slice(0, MAX_FAVORITES);
}

export type FavoriteDraft = Omit<FavoriteLine, 'id' | 'savedAt'>;

/**
 * نتيجة الحفظ: اتحفظ، أو موجود أصلًا، أو المفضلة وصلت سقفها.
 * السقف مش بيقصّ حاجة بصمت — الحفظ بيترفض واللي موجود بيفضل زي ما هو.
 */
export type FavoriteAddResult = 'added' | 'exists' | 'full';

/** مخزن المفضلة: الأحدث الأول، والحفظ فوري لأن الإضافة فعل صريح من المستخدم. */
export class FavoritesStore {
  private state: FavoriteLine[] = [];
  private listeners = new Set<Listener>();
  private hydrated = false;
  private readonly storage: KeyValueStorage;

  constructor(storage: KeyValueStorage) {
    this.storage = storage;
  }

  getState = (): FavoriteLine[] => this.state;

  isHydrated = (): boolean => this.hydrated;

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  async hydrate(): Promise<void> {
    try {
      const raw = await this.storage.getItem(FAVORITES_STORAGE_KEY);
      this.state = parseFavorites(raw);
    } catch (error) {
      reportStorageError(error);
    } finally {
      this.hydrated = true;
      this.emit();
    }
  }

  has = (id: string): boolean => this.state.some((line) => line.id === id);

  add = (draft: FavoriteDraft): FavoriteAddResult => {
    const id = favoriteId(draft.hourId, draft.sectionIndex, draft.paragraphIndex);
    if (this.has(id)) return 'exists';
    if (this.state.length >= MAX_FAVORITES) return 'full';
    const line: FavoriteLine = { ...draft, id, savedAt: new Date().toISOString() };
    this.commit([line, ...this.state]);
    return 'added';
  };

  remove = (id: string): void => {
    const next = this.state.filter((line) => line.id !== id);
    if (next.length === this.state.length) return;
    this.commit(next);
  };

  clear = (): void => {
    if (this.state.length === 0) return;
    this.commit([]);
  };

  async flush(): Promise<void> {
    try {
      await this.storage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(this.state));
    } catch (error) {
      reportStorageError(error);
    }
  }

  private commit(next: FavoriteLine[]): void {
    this.state = next;
    this.emit();
    void this.flush();
  }

  private emit(): void {
    for (const listener of this.listeners) listener();
  }
}
