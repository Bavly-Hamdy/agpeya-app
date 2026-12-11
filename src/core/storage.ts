/**
 * تخزين مفتاح/قيمة بسيط. الطبقة الأساسية لا تعرف React Native ولا Electron:
 * أي منصة توفّر تنفيذًا لهذه الواجهة (AsyncStorage على الموبايل، localStorage
 * أو ملف على الديسكتوب).
 */
export interface KeyValueStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}

export interface RemovableKeyValueStorage extends KeyValueStorage {
  removeItem(key: string): Promise<void>;
}

/** تخزين في الذاكرة، للاختبارات وللبيئات بدون تخزين دائم. */
export function createMemoryStorage(initial: Record<string, string> = {}): RemovableKeyValueStorage {
  const data = new Map<string, string>(Object.entries(initial));
  return {
    getItem: async (key) => data.get(key) ?? null,
    setItem: async (key, value) => {
      data.set(key, value);
    },
    removeItem: async (key) => {
      data.delete(key);
    },
  };
}

/** يغلّف أي خطأ من التخزين حتى لا يسقط التطبيق بسبب قرص ممتلئ أو صلاحية. */
export function reportStorageError(error: unknown): void {
  if (typeof console !== 'undefined' && typeof console.warn === 'function') {
    console.warn('[agpeya] storage error', error);
  }
}
