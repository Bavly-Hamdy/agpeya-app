import { createContext, useContext, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';
import {
  ReadingStore,
  SettingsStore,
  type HourId,
  type HourReminderOffset,
  type HourProgress,
  type LanguageCode,
  type ReadingState,
  type SectionTitles,
  type Settings,
  type ThemeMode,
  type CardStyle,
  type ReadingFont,
  type SectionNumerals,
  type PrayerScroll,
} from '../core';
import { browserStorage } from '../platform/storage';
import { MarksStore } from '../core/marks/store';
import type { Mark, MarkAddResult, MarkDraft } from '../core/marks/store';
import { DayReadStore } from '../core/dayread/store';
import type { DayReadState } from '../core/dayread/store';
import { reloadFastGoals } from '../core/fasts/goalStore';
import { reloadFastLog } from '../core/fasts/logStore';
import { reloadMemorize } from '../core/memorize/store';
import { reloadPlan } from '../core/plan/store';
import { reloadHourFavorites } from '../core/prayers/store';
import { reloadPsalmPlan } from '../core/psalms/store';
import { registerSyncedStore } from '../core/sync/reload';
import { markAppHydrated } from '../platform/syncTrigger';

export interface AppStores {
  settings: SettingsStore;
  reading: ReadingStore;
  marks: MarksStore;
  dayread: DayReadStore;
}

function createStores(): AppStores {
  return {
    settings: new SettingsStore(browserStorage),
    reading: new ReadingStore(browserStorage),
    marks: new MarksStore(browserStorage),
    dayread: new DayReadStore(browserStorage),
  };
}

const StoresContext = createContext<AppStores | null>(null);
const HydratedContext = createContext<boolean>(false);

/** يربط مخازن الطبقة الأساسية بـ React: قراءة تفاعلية وإجراءات ثابتة المرجع. */
export function AppStateProvider({ children }: { children: ReactNode }) {
  const [stores] = useState<AppStores>(createStores);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let alive = true;
    void Promise.all([
      stores.settings.hydrate(),
      stores.reading.hydrate(),
      stores.marks.hydrate(),
      stores.dayread.hydrate(),
    ]).finally(() => {
      if (alive) {
        setHydrated(true);
        // من هنا وطالع أي تعديل في المخازن يبقى تعديل مستخدم، مش جزء من التحميل.
        markAppHydrated();
      }
    });
    return () => {
      alive = false;
      void stores.settings.flush();
      void stores.reading.flush();
      void stores.marks.flush();
      void stores.dayread.flush();
    };
  }, [stores]);

  /*
   * المخازن اللي بتتزامن: المزامنة بتكتب اللي جاي من السيرفر في التخزين، ودي
   * بتخلي الشاشة تقرا منه تاني من غير ما التطبيق يتقفل ويتفتح. المخازن
   * المستقلة (الصوم، الخطة، المزامير، الحفظ، المفضلة) بتقرا التخزين أول ما
   * تتفتح بس، فهي محتاجة الإشارة دي كمان.
   */
  useEffect(() => {
    const unregister = [
      registerSyncedStore({
        flush: () => stores.reading.flush(),
        reload: () => stores.reading.hydrate(),
        hasPending: () => stores.reading.hasPending(),
      }),
      registerSyncedStore({ flush: () => stores.marks.flush(), reload: () => stores.marks.hydrate() }),
      registerSyncedStore({
        flush: () => stores.dayread.flush(),
        reload: () => stores.dayread.hydrate(),
        hasPending: () => stores.dayread.hasPending(),
      }),
      registerSyncedStore({ reload: reloadFastLog }),
      registerSyncedStore({ reload: reloadFastGoals }),
      registerSyncedStore({ reload: reloadPlan }),
      registerSyncedStore({ reload: reloadPsalmPlan }),
      registerSyncedStore({ reload: reloadMemorize }),
      registerSyncedStore({ reload: reloadHourFavorites }),
    ];
    return () => {
      for (const off of unregister) off();
    };
  }, [stores]);

  return (
    <StoresContext.Provider value={stores}>
      <HydratedContext.Provider value={hydrated}>{children}</HydratedContext.Provider>
    </StoresContext.Provider>
  );
}

function useStores(): AppStores {
  const stores = useContext(StoresContext);
  if (!stores) throw new Error('useStores must be used inside AppStateProvider');
  return stores;
}

export function useHydrated(): boolean {
  return useContext(HydratedContext);
}

export function useSettings(): Settings {
  const { settings } = useStores();
  return useSyncExternalStore(settings.subscribe, settings.getState, settings.getState);
}

export interface SettingsActions {
  setLanguage: (language: LanguageCode) => void;
  setThemeMode: (mode: ThemeMode) => void;
  setFontStep: (step: number) => void;
  setHeadingStep: (step: number) => void;
  setHourNudge: (on: boolean) => void;
  setFastNudge: (on: boolean) => void;
  setVerseTime: (time: string | null) => void;
  setKeepAwake: (enabled: boolean) => void;
  setHourReminders: (enabled: boolean) => void;
  setHourReminderOffset: (offset: HourReminderOffset) => void;
  setCardStyle: (style: CardStyle) => void;
  setReadingFont: (font: ReadingFont) => void;
  setSectionNumerals: (numerals: SectionNumerals) => void;
  setPrayerScroll: (speed: PrayerScroll) => void;
  setPrayerDim: (on: boolean) => void;
  toggleHourReminder: (hourId: HourId) => void;
  increaseFontStep: () => void;
  decreaseFontStep: () => void;
  reset: () => void;
}

export function useSettingsActions(): SettingsActions {
  const { settings } = useStores();
  return useMemo<SettingsActions>(
    () => ({
      setLanguage: settings.setLanguage,
      setThemeMode: settings.setThemeMode,
      setFontStep: settings.setFontStep,
      setHeadingStep: settings.setHeadingStep,
      setHourNudge: settings.setHourNudge,
      setFastNudge: settings.setFastNudge,
      setVerseTime: settings.setVerseTime,
      setKeepAwake: settings.setKeepAwake,
      setHourReminders: settings.setHourReminders,
      setHourReminderOffset: settings.setHourReminderOffset,
      setCardStyle: settings.setCardStyle,
      setReadingFont: settings.setReadingFont,
      setSectionNumerals: settings.setSectionNumerals,
      setPrayerScroll: settings.setPrayerScroll,
      setPrayerDim: settings.setPrayerDim,
      toggleHourReminder: settings.toggleHourReminder,
      increaseFontStep: settings.increaseFontStep,
      decreaseFontStep: settings.decreaseFontStep,
      reset: settings.reset,
    }),
    [settings],
  );
}

export function useReading(): ReadingState {
  const { reading } = useStores();
  return useSyncExternalStore(reading.subscribe, reading.getState, reading.getState);
}

export interface ReadingActions {
  savePosition: (hourId: HourId, sectionIndex: number, titles: SectionTitles | null) => void;
  clear: (hourId?: HourId) => void;
  progressFor: (hourId: HourId) => HourProgress | undefined;
}

export function useReadingActions(): ReadingActions {
  const { reading } = useStores();
  return useMemo<ReadingActions>(
    () => ({
      savePosition: reading.savePosition,
      clear: reading.clear,
      progressFor: reading.progressFor,
    }),
    [reading],
  );
}

export function useMarks(): Mark[] {
  const { marks } = useStores();
  return useSyncExternalStore(marks.subscribe, marks.getState, marks.getState);
}

export interface MarksActions {
  add: (draft: MarkDraft) => MarkAddResult;
  addParagraph: (draft: {
    hourId: HourId;
    sectionIndex: number;
    paragraphIndex: number;
    lang: 'ar' | 'en';
    text: string;
    sectionTitle: { ar: string | null; en: string | null };
    note?: string | null;
  }) => MarkAddResult;
  hasParagraph: (hourId: HourId, sectionIndex: number, paragraphIndex: number, lang: 'ar' | 'en') => boolean;
  setNote: (id: string, note: string) => void;
  setName: (id: string, name: string) => void;
  toggleStar: (id: string) => void;
  remove: (id: string) => void;
  clear: () => void;
}

export function useMarksActions(): MarksActions {
  const { marks } = useStores();
  return useMemo<MarksActions>(
    () => ({
      add: marks.add,
      addParagraph: marks.addParagraph,
      hasParagraph: marks.hasParagraph,
      setNote: marks.setNote,
      setName: marks.setName,
      toggleStar: marks.toggleStar,
      remove: marks.remove,
      clear: marks.clear,
    }),
    [marks],
  );
}

export function useDayRead(): DayReadState {
  const { dayread } = useStores();
  return useSyncExternalStore(dayread.subscribe, dayread.getState, dayread.getState);
}

export interface DayReadActions {
  save: (index: number, total: number) => void;
  clear: () => void;
}

export function useDayReadActions(): DayReadActions {
  const { dayread } = useStores();
  return useMemo<DayReadActions>(
    () => ({
      save: dayread.save,
      clear: dayread.clear,
    }),
    [dayread],
  );
}
