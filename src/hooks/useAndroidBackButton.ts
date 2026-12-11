import { useEffect } from 'react';
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { parseRoute } from '../router';

/**
 * زرار الرجوع بتاع الموبايل نفسه.
 *
 * من غير المستمع ده، أندرويد بيقفل التطبيق على طول. إحنا عايزينه يمشي خطوة
 * لورا جوه التطبيق، والقفل يحصل بس لما يكون واقف على الصفحة الرئيسية.
 * (Capacitor مابيوصلش الحدث ده إلا لما @capacitor/app متسطّب.)
 */
export function useAndroidBackButton(): void {
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let remove: (() => void) | null = null;
    let cancelled = false;
    void App.addListener('backButton', () => {
      const route = parseRoute(window.location.hash);
      if (route.name === 'home') {
        void App.exitApp();
        return;
      }
      // لو التطبيق فتح صفحة تانية قبل دي، ارجع لها؛ غير كده ارجع للرئيسية.
      if (window.history.length > 1) {
        window.history.back();
        return;
      }
      window.location.hash = '#/';
    }).then((handle) => {
      if (cancelled) {
        void handle.remove();
        return;
      }
      remove = () => {
        void handle.remove();
      };
    });
    return () => {
      cancelled = true;
      remove?.();
    };
  }, []);
}
