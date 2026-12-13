import { useEffect, useState } from 'react';
import { FASTS, TODAY_UI, loadLiturgyDay, pick } from '../core/liturgy';
import type { LiturgyDay } from '../core/liturgy';
import { ChevronIcon } from './icons';
import { useT } from '../hooks/useT';
import { navigate } from '../router';
import { useSettings } from '../state/AppState';

/**
 * سطر «الطقس النهارده» في الصفحة الرئيسية: حالة الصوم، وبيعرض الشاشة الكاملة
 * لما يتفتح. التاريخ القبطي مكانه الترويسة بس — كان بيتكرر هنا وتحتها.
 */
export function TodayTeaser() {
  const t = useT();
  const { language } = useSettings();
  const [day, setDay] = useState<LiturgyDay | null | undefined>(undefined);

  useEffect(() => {
    let alive = true;
    loadLiturgyDay(new Date())
      .then((value) => {
        if (alive) setDay(value);
      })
      .catch(() => {
        if (alive) setDay(null);
      });
    return () => {
      alive = false;
    };
  }, []);

  const fast = day?.f ? pick(FASTS[day.f] ?? { ar: day.f, en: day.f }, language) : null;
  const value = day === undefined ? '' : fast ?? pick(TODAY_UI.noFast, language);

  return (
    <button type="button" className="today-teaser" onClick={() => navigate({ name: 'today' })}>
      <span className="today-teaser__label">{t('todayTitle')}</span>
      <span className="today-teaser__row">
        <span className="today-teaser__value">{value}</span>
        <span className="today-teaser__go">
          {t('openToday')}
          <ChevronIcon size={13} />
        </span>
      </span>
    </button>
  );
}
