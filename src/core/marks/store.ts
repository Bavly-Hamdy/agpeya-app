/**
 * التحديد بقلم فسفوري: مدى داخل فقرة (ساعة، قسم، فقرة، بداية ونهاية بالمحارف)
 * مع نوت اختياري. الموضع هو المرجع، مش النص، عشان التحديد يفضل في مكانه لو
 * نص الساعة اتحدّث.
 *
 * «حفظ السطر» القديم مش قايمة تانية: أول تحميل بيحوّل كل سطر محفوظ إلى تحديد
 * بيغطي الفقرة كلها، وبعد كده في مخزن واحد بس.
 */
import { HOUR_IDS, type HourId } from '../agpeya/schema';
import type { KeyValueStorage } from '../storage';
import { reportStorageError } from '../storage';
import { logicalText } from './offsets';

export type MarkLanguage = 'ar' | 'en';

export interface Mark {
  id: string;
  hourId: HourId;
  sectionIndex: number;
  paragraphIndex: number;
  /** اللغة اللي اتحدد فيها النص؛ التحديد بيظهر في نسختها هي بس. */
  lang: MarkLanguage;
  start: number;
  end: number;
  /** النص المحدد وقت الحفظ، للعرض في القائمة لو النص الأصلي اتغيّر. */
  quote: string;
  note: string | null;
  /** اسم الإشارة اللي صاحبها كتبه بنفسه؛ بيفضل ظاهر في القايمة وفي البحث. */
  name: string | null;
  /** في المفضلة؟ المفضلة بتروح أول القايمة. */
  starred: boolean;
  sectionTitle: { ar: string | null; en: string | null };
  savedAt: string;
  updatedAt: string;
}

export const MARKS_STORAGE_KEY = 'agpeya.marks.v1';
/** مفتاح المفضلة القديم؛ بيتقرأ مرة واحدة للتحويل. */
export const LEGACY_FAVORITES_KEY = 'agpeya.favorites.v1';
export const MAX_MARKS = 500;

export function markId(
  hourId: HourId,
  sectionIndex: number,
  paragraphIndex: number,
  start: number,
  end: number,
  lang: MarkLanguage,
): string {
  return `${hourId}:${sectionIndex}:${paragraphIndex}:${start}-${end}:${lang}`;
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

function titleValue(value: unknown): { ar: string | null; en: string | null } {
  const titles = isRecord(value) ? value : {};
  return {
    ar: typeof titles.ar === 'string' && titles.ar.trim().length > 0 ? titles.ar : null,
    en: typeof titles.en === 'string' && titles.en.trim().length > 0 ? titles.en : null,
  };
}

function parseMark(value: unknown): Mark | null {
  if (!isRecord(value)) return null;
  if (!isHourIdValue(value.hourId)) return null;
  const sectionIndex = indexValue(value.sectionIndex);
  const paragraphIndex = indexValue(value.paragraphIndex);
  const start = indexValue(value.start);
  const end = indexValue(value.end);
  if (sectionIndex === null || paragraphIndex === null || start === null || end === null) return null;
  if (end <= start) return null;
  const lang: MarkLanguage = value.lang === 'en' ? 'en' : 'ar';
  const quote = typeof value.quote === 'string' ? value.quote : '';
  const note = typeof value.note === 'string' && value.note.trim().length > 0 ? value.note : null;
  const savedAt = typeof value.savedAt === 'string' ? value.savedAt : new Date().toISOString();
  return {
    id: markId(value.hourId, sectionIndex, paragraphIndex, start, end, lang),
    hourId: value.hourId,
    sectionIndex,
    paragraphIndex,
    lang,
    start,
    end,
    quote,
    note,
    name: typeof value.name === 'string' && value.name.trim().length > 0 ? value.name.trim() : null,
    starred: value.starred === true,
    sectionTitle: titleValue(value.sectionTitle),
    savedAt,
    updatedAt: typeof value.updatedAt === 'string' ? value.updatedAt : savedAt,
  };
}

/** يقرأ التحديدات ويتجاهل المدخل التالف بدل ما يرمي استثناء. */
export function parseMarks(raw: string | null): Mark[] {
  if (!raw) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  /*
   * الشكل الأصلي مصفوفة على الجذر. إصدارات 1.13.x كانت بتكتب
   * `{ marks: [...] }` عند نزول الإشارات من السيرفر، فبنقرا الشكلين: جهاز
   * سحب بالشكل القديم ما يفقدش إشاراته لما يحدّث.
   */
  const list = Array.isArray(parsed) ? parsed : isRecord(parsed) && Array.isArray(parsed.marks) ? parsed.marks : null;
  if (!list) return [];
  const out: Mark[] = [];
  const seen = new Set<string>();
  for (const value of list) {
    const mark = parseMark(value);
    if (!mark || seen.has(mark.id)) continue;
    seen.add(mark.id);
    out.push(mark);
  }
  return out.slice(0, MAX_MARKS);
}

/**
 * تحويل «حفظ السطر» القديم: كل سطر محفوظ بقى تحديد على الفقرة كلها.
 * بيحصل مرة واحدة وقت التحميل، ولو مفيش سطور قديمة بيرجّع قائمة فاضية.
 */
export function migrateFavorites(raw: string | null): Mark[] {
  if (!raw) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) return [];
  const out: Mark[] = [];
  for (const value of parsed) {
    if (!isRecord(value)) continue;
    if (!isHourIdValue(value.hourId)) continue;
    const sectionIndex = indexValue(value.sectionIndex);
    const paragraphIndex = indexValue(value.paragraphIndex);
    if (sectionIndex === null || paragraphIndex === null) continue;
    const ar = typeof value.ar === 'string' ? value.ar : '';
    const en = typeof value.en === 'string' && value.en.trim().length > 0 ? value.en : null;
    const lang: MarkLanguage = ar.trim().length > 0 ? 'ar' : 'en';
    const quote = lang === 'ar' ? ar : (en ?? '');
    if (quote.trim().length === 0) continue;
    const savedAt = typeof value.savedAt === 'string' ? value.savedAt : new Date().toISOString();
    out.push({
      id: markId(value.hourId, sectionIndex, paragraphIndex, 0, quote.length, lang),
      hourId: value.hourId,
      sectionIndex,
      paragraphIndex,
      lang,
      start: 0,
      end: quote.length,
      quote,
      note: null,
      name: null,
      starred: false,
      sectionTitle: titleValue(value.sectionTitle),
      savedAt,
      updatedAt: savedAt,
    });
  }
  return out.slice(0, MAX_MARKS);
}

export type MarkAddResult = 'added' | 'exists' | 'full';

export interface MarkDraft {
  hourId: HourId;
  sectionIndex: number;
  paragraphIndex: number;
  lang: MarkLanguage;
  start: number;
  end: number;
  quote: string;
  note?: string | null;
  sectionTitle: { ar: string | null; en: string | null };
}

export class MarksStore {
  private state: Mark[] = [];
  private listeners = new Set<Listener>();
  private hydrated = false;
  private readonly storage: KeyValueStorage;

  constructor(storage: KeyValueStorage) {
    this.storage = storage;
  }

  getState = (): Mark[] => this.state;

  isHydrated = (): boolean => this.hydrated;

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  async hydrate(): Promise<void> {
    try {
      const raw = await this.storage.getItem(MARKS_STORAGE_KEY);
      const stored = parseMarks(raw);
      if (stored.length > 0) {
        this.state = stored;
      } else {
        const legacy = await this.storage.getItem(LEGACY_FAVORITES_KEY);
        const migrated = migrateFavorites(legacy);
        if (migrated.length > 0) {
          this.state = migrated;
          await this.storage.setItem(MARKS_STORAGE_KEY, JSON.stringify(migrated));
        }
      }
    } catch (error) {
      reportStorageError(error);
    } finally {
      this.hydrated = true;
      this.emit();
    }
  }

  forParagraph = (
    hourId: HourId,
    sectionIndex: number,
    paragraphIndex: number,
    lang: MarkLanguage,
  ): Mark[] =>
    this.state.filter(
      (mark) =>
        mark.hourId === hourId &&
        mark.sectionIndex === sectionIndex &&
        mark.paragraphIndex === paragraphIndex &&
        mark.lang === lang,
    );

  /** فيه تحديد على الفقرة دي في اللغة دي؟ */
  hasParagraph = (
    hourId: HourId,
    sectionIndex: number,
    paragraphIndex: number,
    lang: MarkLanguage,
  ): boolean => this.forParagraph(hourId, sectionIndex, paragraphIndex, lang).length > 0;

  /**
   * تحديد الفقرة كلها. ده المسار اللي بيستخدمه زر الحفظ في القارئ، وورد
   * اليوم، وآية اليوم: نفس المخزن ونفس الصفحة، مش قايمة تانية.
   */
  addParagraph = (draft: {
    hourId: HourId;
    sectionIndex: number;
    paragraphIndex: number;
    lang: MarkLanguage;
    text: string;
    sectionTitle: { ar: string | null; en: string | null };
    note?: string | null;
  }): MarkAddResult => {
    const quote = logicalText(draft.text);
    if (quote.length === 0) return 'exists';
    return this.add({
      hourId: draft.hourId,
      sectionIndex: draft.sectionIndex,
      paragraphIndex: draft.paragraphIndex,
      lang: draft.lang,
      start: 0,
      end: quote.length,
      quote,
      note: draft.note ?? null,
      sectionTitle: draft.sectionTitle,
    });
  };

  add = (draft: MarkDraft): MarkAddResult => {
    const id = markId(
      draft.hourId,
      draft.sectionIndex,
      draft.paragraphIndex,
      draft.start,
      draft.end,
      draft.lang,
    );
    if (this.state.some((mark) => mark.id === id)) return 'exists';
    if (this.state.length >= MAX_MARKS) return 'full';
    const now = new Date().toISOString();
    const mark: Mark = {
      id,
      hourId: draft.hourId,
      sectionIndex: draft.sectionIndex,
      paragraphIndex: draft.paragraphIndex,
      lang: draft.lang,
      start: draft.start,
      end: draft.end,
      quote: draft.quote,
      note: draft.note && draft.note.trim().length > 0 ? draft.note.trim() : null,
      name: null,
      starred: false,
      sectionTitle: draft.sectionTitle,
      savedAt: now,
      updatedAt: now,
    };
    this.commit([mark, ...this.state]);
    return 'added';
  };

  setNote = (id: string, note: string): void => {
    const next = this.state.map((mark) =>
      mark.id === id
        ? {
            ...mark,
            note: note.trim().length > 0 ? note.trim() : null,
            updatedAt: new Date().toISOString(),
          }
        : mark,
    );
    this.commit(next);
  };

  /** اسم الإشارة: بيتكتب بإيد صاحبها، وفاضي بيرجّعها من غير اسم. */
  setName = (id: string, name: string): void => {
    const next = this.state.map((mark) =>
      mark.id === id
        ? {
            ...mark,
            name: name.trim().length > 0 ? name.trim() : null,
            updatedAt: new Date().toISOString(),
          }
        : mark,
    );
    this.commit(next);
  };

  /** نجمة المفضلة: بتتفتح وتتقفل، والمفضلة بتترتب فوق في الشاشة. */
  toggleStar = (id: string): void => {
    const next = this.state.map((mark) =>
      mark.id === id ? { ...mark, starred: !mark.starred, updatedAt: new Date().toISOString() } : mark,
    );
    this.commit(next);
  };

  remove = (id: string): void => {
    const next = this.state.filter((mark) => mark.id !== id);
    if (next.length === this.state.length) return;
    this.commit(next);
  };

  clear = (): void => {
    if (this.state.length === 0) return;
    this.commit([]);
  };

  async flush(): Promise<void> {
    try {
      await this.storage.setItem(MARKS_STORAGE_KEY, JSON.stringify(this.state));
    } catch (error) {
      reportStorageError(error);
    }
  }

  private commit(next: Mark[]): void {
    this.state = next;
    this.emit();
    void this.flush();
  }

  private emit(): void {
    for (const listener of this.listeners) listener();
  }
}
