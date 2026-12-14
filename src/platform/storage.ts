import type { KeyValueStorage } from '../core';
import { writeLocal } from './localWrite';

/**
 * تخزين المتصفح (localStorage). داخل Capacitor هذه هي نفسها مساحة التخزين
 * التي يحتفظ بها الـ WebView، فهي دائمة بين تشغيلات التطبيق.
 *
 * الكتابة بتمرّ من `writeLocal` عشان المزامنة تعرف إن فيه تعديل حصل.
 */
export const browserStorage: KeyValueStorage = {
  getItem: async (key) => {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem: async (key, value) => {
    writeLocal(key, value);
  },
};
