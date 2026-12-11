import type { KeyValueStorage } from '../core';

/**
 * تخزين المتصفح (localStorage). داخل Capacitor هذه هي نفسها مساحة التخزين
 * التي يحتفظ بها الـ WebView، فهي دائمة بين تشغيلات التطبيق.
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
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // التخزين ممتلئ أو محظور: القراءة تكمل، بس الموضع مش هيتحفظ.
    }
  },
};
