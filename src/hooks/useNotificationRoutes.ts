import { useEffect } from 'react';
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

/**
 * ضغطة على إشعار «آية اليوم» بتفتح القارئ على السطر نفسه: الإشعار بيحمل
 * المسار في `extra.hash`، وهنا بنفتحه.
 */
export function useNotificationRoutes(): void {
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const handle = LocalNotifications.addListener('localNotificationActionPerformed', (action) => {
      const hash = action.notification.extra?.hash;
      if (typeof hash === 'string' && hash.startsWith('#/')) {
        window.location.hash = hash;
      }
    });
    return () => {
      void handle.then((listener) => listener.remove());
    };
  }, []);
}
