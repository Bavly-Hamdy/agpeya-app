import { useEffect } from 'react';
import { resolveDailyVerse, shorten, verseHash, verseText } from '../core/today/verse';
import type { DailyVerseNotification } from '../platform/notifications';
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
export function useDailyVerseNotifications(): void {
  const t = useT();
  const { verseTime, language } = useSettings();

  useEffect(() => {
    if (!verseTime) {
      void syncDailyVerse({ time: null, title: '', entries: [] });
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
      await syncDailyVerse({ time: verseTime, title: t('verseTitle'), entries });
    })();
    return () => {
      alive = false;
    };
  }, [verseTime, language, t]);
}
