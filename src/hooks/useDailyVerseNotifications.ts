import { useEffect, useState } from 'react';
import { resolveDailyVerse, shorten, verseHash, verseText } from '../core/today/verse';
import type { DailyVerseNotification, ReminderStatus } from '../platform/notifications';
import { syncDailyVerse } from '../platform/notifications';
import { useT } from './useT';
import { useSettings } from '../state/AppState';

/** عدد الأيام اللي بنجهّز لهم إشعار مقدَّمًا. */
const AHEAD_DAYS = 7;
/** أقصى طول لنص الإشعار؛ النظام بيقطع الباقي على أي حال. */
const BODY_LIMIT = 170;

/**
 * بيجدول إشعار «آية اليوم» لسبعة أيام قدام، كل يوم بنص آيته هو.
 * بيتنفّذ عند فتح التطبيق وعند تغيير الوقت أو اللغة.
 */
export function useDailyVerseNotifications(): ReminderStatus | null {
  const [status, setStatus] = useState<ReminderStatus | null>(null);
  const t = useT();
  const { verseTime, language } = useSettings();

  useEffect(() => {
    if (!verseTime) {
      void syncDailyVerse({ time: null, title: '', entries: [] }).then(setStatus);
      return;
    }
    let alive = true;
    void (async () => {
      const entries: DailyVerseNotification[] = [];
      for (let offset = 0; offset < AHEAD_DAYS; offset += 1) {
        const date = new Date();
        date.setDate(date.getDate() + offset);
        const result = await resolveDailyVerse(date);
        if (result.status !== 'verse') continue;
        const { text } = verseText(result.verse, language);
        const where = result.verse.sectionTitle[language] || result.verse.sectionTitle.ar;
        entries.push({
          dateISO: result.verse.dateISO,
          body: `${shorten(text, BODY_LIMIT)} · ${where}`,
          hash: verseHash(result.verse),
        });
      }
      if (!alive) return;
      const next = await syncDailyVerse({ time: verseTime, title: t('verseTitle'), entries });
      if (alive) setStatus(next);
    })();
    return () => {
      alive = false;
    };
  }, [verseTime, language, t]);

  return status;
}
