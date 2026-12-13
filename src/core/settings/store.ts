import type { HourId, LanguageCode } from '../agpeya/schema';
import { HOUR_IDS } from '../agpeya/schema';
import type { KeyValueStorage } from '../storage';
import { reportStorageError } from '../storage';
import { clampFontStep, DEFAULT_FONT_STEP } from './fontScale';
import { clampHeadingStep, DEFAULT_HEADING_STEP } from './headingScale';

export type ThemeMode = 'system' | 'light' | 'dark';

/** أنماط كارت الآية الثلاثة: بيفرّقوا في خط الآية وأرضية اللوحة. */
export const CARD_STYLES = ['a', 'b', 'c'] as const;
export type CardStyle = (typeof CARD_STYLES)[number];

/** خطوط نص الصلاة المتاحة — كلها برخصة SIL OFL ومحمّلة محليًا. */
export const READING_FONTS = [
  'amiri',
  'naskh',
  'scheherazade',
  'lateef',
  'plex',
  'almarai',
  'tajawal',
  'readex',
  'messiri',
  'alexandria',
  'cairo',
] as const;
export type ReadingFont = (typeof READING_FONTS)[number];

/** شكل رقم القسم في الميدالية: قبطي (ⲁ ⲃ ⲅ) أو عربي (١ ٢ ٣). */
export const SECTION_NUMERALS = ['coptic', 'arabic'] as const;
export type SectionNumerals = (typeof SECTION_NUMERALS)[number];

/** دقايق التقديم المتاحة لتذكير مواعيد الساعة (٠ = في الموعد نفسه). */
export const HOUR_REMINDER_OFFSETS = [0, 5, 10, 15] as const;
export type HourReminderOffset = (typeof HOUR_REMINDER_OFFSETS)[number];

export interface Settings {
  language: LanguageCode;
  themeMode: ThemeMode;
  fontStep: number;
  /** حجم العناوين لوحده، من غير ما يتحرّك نص الصلاة. */
  headingStep: number;
  /** تنبيه هادي جوه التطبيق لو ساعة اليوم عدّت من غير قراءة. مقفول افتراضيًا. */
  hourNudge: boolean;
  fastNudge: boolean;
  /** وقت إشعار «آية اليوم» بصيغة HH:MM، أو null لو الإشعار مقفول. */
  verseTime: string | null;
  /** تذكير مواعيد الساعة: مفعّل أو مقفول. */
  hourReminders: boolean;
  /** قد إيه قبل موعد الساعة ييجي التذكير. */
  hourReminderOffset: HourReminderOffset;
  /** الساعات اللي المستخدم قفل تذكيرها هو بس. */
  hourReminderMuted: HourId[];
  /** الشاشة تفضل صاحية طول ما المستخدم في القارئ. */
  keepAwake: boolean;
  /** شكل كارت الآية اللي بيتشارك، والمستخدم بيختاره من الإعدادات. */
  cardStyle: CardStyle;
  /** خط نص الصلاة. */
  readingFont: ReadingFont;
  /** شكل أرقام الأقسام في الميداليات. */
  sectionNumerals: SectionNumerals;
  /** تمرير تلقائي في وضع الصلاة: مقفول أو بسرعة من تلاتة. */
  prayerScroll: PrayerScroll;
  /** إضاءة هادية في وضع الصلاة. */
  prayerDim: boolean;
}

/** سرعات تمرير وضع الصلاة. */
export type PrayerScroll = 'off' | 'slow' | 'medium' | 'fast';

export const PRAYER_SCROLLS: readonly PrayerScroll[] = ['off', 'slow', 'medium', 'fast'];

export const DEFAULT_SETTINGS: Settings = {
  language: 'ar',
  themeMode: 'system',
  fontStep: DEFAULT_FONT_STEP,
  headingStep: DEFAULT_HEADING_STEP,
  hourNudge: false,
  fastNudge: false,
  verseTime: null,
  hourReminders: false,
  hourReminderOffset: 0,
  hourReminderMuted: [],
  keepAwake: true,
  cardStyle: 'b',
  readingFont: 'amiri',
  sectionNumerals: 'arabic',
  prayerScroll: 'off',
  prayerDim: false,
};

/** يقبل HH:MM فقط، وأي حاجة تانية بترجع null (إشعار مقفول). */
export function parseTimeOfDay(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value.trim());
  return match ? `${match[1]}:${match[2]}` : null;
}

export const SETTINGS_STORAGE_KEY = 'agpeya.settings.v1';

type Listener = () => void;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** يقرأ الإعدادات المحفوظة بأمان، وأي قيمة غير معروفة ترجع للافتراضي. */
export function parseSettings(raw: string | null): Settings {
  if (!raw) return DEFAULT_SETTINGS;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return DEFAULT_SETTINGS;
  }
  if (!isRecord(parsed)) return DEFAULT_SETTINGS;

  const language: LanguageCode = parsed.language === 'en' ? 'en' : 'ar';
  const themeMode: ThemeMode =
    parsed.themeMode === 'light' || parsed.themeMode === 'dark' || parsed.themeMode === 'system'
      ? parsed.themeMode
      : 'system';
  const fontStep = typeof parsed.fontStep === 'number' ? clampFontStep(parsed.fontStep) : DEFAULT_FONT_STEP;
  const headingStep =
    typeof parsed.headingStep === 'number' ? clampHeadingStep(parsed.headingStep) : DEFAULT_HEADING_STEP;
  const hourNudge = typeof parsed.hourNudge === 'boolean' ? parsed.hourNudge : false;
  const fastNudge = typeof parsed.fastNudge === 'boolean' ? parsed.fastNudge : false;
  const verseTime = parseTimeOfDay(parsed.verseTime);
  const hourReminders = parsed.hourReminders === true;
  const hourReminderOffset = HOUR_REMINDER_OFFSETS.includes(parsed.hourReminderOffset as HourReminderOffset)
    ? (parsed.hourReminderOffset as HourReminderOffset)
    : 0;
  const keepAwake = parsed.keepAwake !== false;
  const hourReminderMuted = Array.isArray(parsed.hourReminderMuted)
    ? (parsed.hourReminderMuted.filter(
        (value) => typeof value === 'string' && (HOUR_IDS as readonly string[]).includes(value),
      ) as HourId[])
    : [];

  const cardStyle: CardStyle = (CARD_STYLES as readonly unknown[]).includes(parsed.cardStyle)
    ? (parsed.cardStyle as CardStyle)
    : 'b';

  const readingFont: ReadingFont = (READING_FONTS as readonly unknown[]).includes(parsed.readingFont)
    ? (parsed.readingFont as ReadingFont)
    : 'amiri';
  const sectionNumerals: SectionNumerals = (SECTION_NUMERALS as readonly unknown[]).includes(parsed.sectionNumerals)
    ? (parsed.sectionNumerals as SectionNumerals)
    : 'arabic';

  const prayerScroll: PrayerScroll = (PRAYER_SCROLLS as readonly unknown[]).includes(parsed.prayerScroll)
    ? (parsed.prayerScroll as PrayerScroll)
    : 'off';
  const prayerDim = parsed.prayerDim === true;

  return {
    language,
    themeMode,
    fontStep,
    headingStep,
    hourNudge,
    fastNudge,
    verseTime,
    hourReminders,
    hourReminderOffset,
    hourReminderMuted,
    keepAwake,
    cardStyle,
    readingFont,
    sectionNumerals,
    prayerScroll,
    prayerDim,
  };
}

function isSameSettings(a: Settings, b: Settings): boolean {
  return (
    a.language === b.language &&
    a.themeMode === b.themeMode &&
    a.fontStep === b.fontStep &&
    a.headingStep === b.headingStep &&
    a.hourNudge === b.hourNudge &&
    a.fastNudge === b.fastNudge &&
    a.verseTime === b.verseTime &&
    a.hourReminders === b.hourReminders &&
    a.hourReminderOffset === b.hourReminderOffset &&
    a.hourReminderMuted.join(',') === b.hourReminderMuted.join(',') &&
    a.cardStyle === b.cardStyle &&
    a.readingFont === b.readingFont &&
    a.sectionNumerals === b.sectionNumerals &&
    a.prayerScroll === b.prayerScroll &&
    a.prayerDim === b.prayerDim
  );
}

/**
 * مخزن الإعدادات: حالة قابلة للقراءة والاشتراك، مع حفظ مؤجَّل حتى لا نكتب
 * على القرص مع كل ضغطة زر.
 */
export class SettingsStore {
  private state: Settings = DEFAULT_SETTINGS;
  private listeners = new Set<Listener>();
  private writeTimer: ReturnType<typeof setTimeout> | null = null;
  private pending: Settings | null = null;
  private hydrated = false;
  private readonly storage: KeyValueStorage;
  private readonly debounceMs: number;

  constructor(storage: KeyValueStorage, debounceMs = 250) {
    this.storage = storage;
    this.debounceMs = debounceMs;
  }

  getState = (): Settings => this.state;

  isHydrated = (): boolean => this.hydrated;

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  async hydrate(): Promise<void> {
    try {
      const raw = await this.storage.getItem(SETTINGS_STORAGE_KEY);
      this.state = parseSettings(raw);
    } catch (error) {
      reportStorageError(error);
    } finally {
      this.hydrated = true;
      this.emit();
    }
  }

  setLanguage = (language: LanguageCode): void => {
    this.update({ ...this.state, language });
  };

  setThemeMode = (themeMode: ThemeMode): void => {
    this.update({ ...this.state, themeMode });
  };

  setFontStep = (fontStep: number): void => {
    this.update({ ...this.state, fontStep: clampFontStep(fontStep) });
  };

  setHeadingStep = (headingStep: number): void => {
    this.update({ ...this.state, headingStep: clampHeadingStep(headingStep) });
  };

  setHourNudge = (hourNudge: boolean): void => {
    this.update({ ...this.state, hourNudge });
  };

  setFastNudge = (fastNudge: boolean): void => {
    this.update({ ...this.state, fastNudge });
  };

  setVerseTime = (verseTime: string | null): void => {
    this.update({ ...this.state, verseTime: parseTimeOfDay(verseTime) });
  };

  setCardStyle = (cardStyle: CardStyle): void => {
    this.update({ ...this.state, cardStyle });
  };

  setReadingFont = (readingFont: ReadingFont): void => {
    this.update({ ...this.state, readingFont });
  };

  setSectionNumerals = (sectionNumerals: SectionNumerals): void => {
    this.update({ ...this.state, sectionNumerals });
  };

  setPrayerDim = (prayerDim: boolean): void => {
    this.update({ ...this.state, prayerDim });
  };

  setPrayerScroll = (prayerScroll: PrayerScroll): void => {
    this.update({ ...this.state, prayerScroll });
  };

  setKeepAwake = (keepAwake: boolean): void => {
    this.update({ ...this.state, keepAwake });
  };

  setHourReminders = (hourReminders: boolean): void => {
    this.update({ ...this.state, hourReminders });
  };

  setHourReminderOffset = (hourReminderOffset: HourReminderOffset): void => {
    this.update({ ...this.state, hourReminderOffset });
  };

  /** يقفل أو يفتح تذكير ساعة واحدة، من غير ما يمس الباقي. */
  toggleHourReminder = (hourId: HourId): void => {
    const muted = this.state.hourReminderMuted;
    const next = muted.includes(hourId) ? muted.filter((id) => id !== hourId) : [...muted, hourId];
    this.update({ ...this.state, hourReminderMuted: next });
  };

  increaseFontStep = (): void => {
    this.setFontStep(this.state.fontStep + 1);
  };

  decreaseFontStep = (): void => {
    this.setFontStep(this.state.fontStep - 1);
  };

  reset = (): void => {
    this.update(DEFAULT_SETTINGS);
  };

  /** يكتب أي تغيير معلّق فورًا. يُستدعى عند الإغلاق أو قبل قياس الحالة. */
  async flush(): Promise<void> {
    if (this.writeTimer) {
      clearTimeout(this.writeTimer);
      this.writeTimer = null;
    }
    const value = this.pending;
    if (!value) return;
    this.pending = null;
    try {
      await this.storage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(value));
    } catch (error) {
      reportStorageError(error);
    }
  }

  private update(next: Settings): void {
    if (isSameSettings(this.state, next)) return;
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
