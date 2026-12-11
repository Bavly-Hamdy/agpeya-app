import { useEffect, useState } from 'react';
import { hours } from '../core';
import { buildHourReminderEntries } from '../core/settings/hourReminders';
import type { ReminderStatus } from '../platform/notifications';
import { syncHourReminders } from '../platform/notifications';
import { useSettings } from '../state/AppState';
import { useT } from './useT';

/** قدّام كام يوم بنجهّز تذكيرات الساعات. */
const AHEAD_DAYS = 7;

/**
 * بيجدول تذكير كل ساعة من ساعات الأجبية لسبعة أيام قدام، بالوقت المكتوب في
 * الفهرس نفسه. بيتنفّذ عند فتح التطبيق وعند أي تغيير في الإعدادات، لأن
 * الجدولة بتتخزن في النظام مش في التطبيق.
 */
export function useHourReminders(): ReminderStatus | null {
  const [status, setStatus] = useState<ReminderStatus | null>(null);
  const t = useT();
  const { language, hourReminders, hourReminderOffset, hourReminderMuted } = useSettings();
  const mutedKey = hourReminderMuted.join(',');

  useEffect(() => {
    if (!hourReminders) {
      void syncHourReminders({ enabled: false, entries: [] }).then(setStatus);
      return;
    }
    let alive = true;
    void (async () => {
      const entries = buildHourReminderEntries({
        hours,
        offsetMinutes: hourReminderOffset,
        muted: mutedKey ? mutedKey.split(',') : [],
        language,
        title: t('hourReminderNotifTitle'),
        days: AHEAD_DAYS,
      });
      const next = await syncHourReminders({ enabled: true, entries });
      if (alive) setStatus(next);
    })();
    return () => {
      alive = false;
    };
  }, [hourReminders, hourReminderOffset, mutedKey, language, t]);

  return status;
}
