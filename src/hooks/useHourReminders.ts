import { useCallback, useEffect, useState } from 'react';
import { App } from '@capacitor/app';
import { hours } from '../core';
import { buildHourReminderEntries } from '../core/settings/hourReminders';
import type { ReminderStatus } from '../platform/notifications';
import { syncHourReminders } from '../platform/notifications';
import { useSettings } from '../state/AppState';
import { useT } from './useT';

/** قدّام كام يوم بنجهّز تذكيرات الساعات. */
const AHEAD_DAYS = 14;

/**
 * بيجدول تذكير كل ساعة من ساعات الأجبية لأربعتاشر يوم قدام، بالوقت المكتوب في
 * الفهرس نفسه. بيتنفّذ عند فتح التطبيق، وعند رجوعه من الخلفية، وعند أي تغيير
 * في الإعدادات، لأن الجدولة بتتخزن في النظام مش في التطبيق.
 */
export function useHourReminders(): ReminderStatus | null {
  const [status, setStatus] = useState<ReminderStatus | null>(null);
  const t = useT();
  const { language, hourReminders, hourReminderOffset, hourReminderMuted } = useSettings();
  const mutedKey = hourReminderMuted.join(',');

  const sync = useCallback(async () => {
    if (!hourReminders) {
      setStatus(await syncHourReminders({ enabled: false, entries: [] }));
      return;
    }
    const entries = buildHourReminderEntries({
      hours,
      offsetMinutes: hourReminderOffset,
      muted: mutedKey ? mutedKey.split(',') : [],
      language,
      title: t('hourReminderNotifTitle'),
      days: AHEAD_DAYS,
    });
    setStatus(await syncHourReminders({ enabled: true, entries }));
  }, [hourReminders, hourReminderOffset, mutedKey, language, t]);

  useEffect(() => {
    void sync();
  }, [sync]);

  // الرجوع للتطبيق بعد إذن من إعدادات الجهاز، أو بعد أيام، بيعيد الجدولة.
  useEffect(() => {
    const resume = App.addListener('resume', () => {
      void sync();
    });
    const resync = () => {
      void sync();
    };
    window.addEventListener('agpeya:reminders-resync', resync);
    return () => {
      void resume.then((listener) => listener.remove());
      window.removeEventListener('agpeya:reminders-resync', resync);
    };
  }, [sync]);

  return status;
}
