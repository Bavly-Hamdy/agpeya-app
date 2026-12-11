import { createContext, useContext, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';
import {
  ReadingStore,
  SettingsStore,
  type HourId,
  type HourProgress,
  type LanguageCode,
  type ReadingState,
  type SectionTitles,
  type Settings,
  type ThemeMode,
} from '../core';
import { browserStorage } from '../platform/storage';

export interface AppStores {
  settings: SettingsStore;
  reading: ReadingStore;
}

function createStores(): AppStores {
  return {
    settings: new SettingsStore(browserStorage),
    reading: new ReadingStore(browserStorage),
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
    void Promise.all([stores.settings.hydrate(), stores.reading.hydrate()]).finally(() => {
      if (alive) setHydrated(true);
    });
    return () => {
      alive = false;
      void stores.settings.flush();
      void stores.reading.flush();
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
