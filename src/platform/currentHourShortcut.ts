/**
 * اختصار «الساعة الحالية» على شاشة الموبايل.
 *
 * الاختصار ده أندرويد بيفتحه من ضغطة طويلة على أيقونة التطبيق، وبيفتح التطبيق
 * على رابط داخلي `agpeya://hour/now`. هنا بنقرا الرابط (وقت الإقلاع أو وانت
 * شغّال) وبنروح للساعة اللي وقتها الآن — من غير أي صلاحية زيادة.
 *
 * على الويب (أو لو البلجن مش موجود) الدالة بترجع من غير ما تعمل حاجة.
 */
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { currentHourId } from '../core/agpeya/currentHour';
import { navigate } from '../router';

const SHORTCUT_URL = 'agpeya://hour/now';

/** الرابط بيفتح الساعة الحالية؟ */
export function isCurrentHourUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  return url.trim().toLowerCase().startsWith(SHORTCUT_URL);
}

function openCurrentHour(): void {
  navigate({ name: 'hour', hourId: currentHourId() });
}

export function installCurrentHourShortcut(): () => void {
  if (!Capacitor.isNativePlatform()) return () => undefined;
  let remove: (() => void) | null = null;
  let cancelled = false;

  // التطبيق كان مقفول: الرابط بييجي من الإقلاع.
  void App.getLaunchUrl()
    .then((launch) => {
      if (isCurrentHourUrl(launch?.url)) openCurrentHour();
    })
    .catch(() => undefined);

  // التطبيق شغّال في الخلفية: الرابط بييجي كحدث.
  void App.addListener('appUrlOpen', (event) => {
    if (isCurrentHourUrl(event.url)) openCurrentHour();
  })
    .then((handle) => {
      if (cancelled) {
        void handle.remove();
        return;
      }
      remove = () => {
        void handle.remove();
      };
    })
    .catch(() => undefined);

  return () => {
    cancelled = true;
    remove?.();
  };
}

/** بيستخدمه الاختبار/التشخيص: هل الرابط من الاختصار ولا لأ. */
export { SHORTCUT_URL };
