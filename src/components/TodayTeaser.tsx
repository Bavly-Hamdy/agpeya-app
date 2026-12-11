import { useEffect, useState } from 'react';
import {
  COPTIC_MONTHS,
  FASTS,
  TODAY_UI,
  gregorianToCoptic,
  loadLiturgyDay,
  pick,
} from '../core/liturgy';
import type { LiturgyDay } from '../core/liturgy';
import { formatNumber } from '../core';
import { ChevronIcon } from './icons';
import { useT } from '../hooks/useT';
import { navigate } from '../router';
import { useSettings } from '../state/AppState';

/**
 * سطر «الطقس النهارده» في الصفحة الرئيسية: التاريخ القبطي وحالة الصوم،
 * وبيعرض الشاشة الكاملة لما يتفتح.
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

  const now = new Date();
  const coptic = gregorianToCoptic(now.getFullYear(), now.getMonth() + 1, now.getDate());
  const month = COPTIC_MONTHS[coptic.month - 1] ?? COPTIC_MONTHS[0];
  const copticLabel = `${formatNumber(coptic.day, language)} ${pick(month, language)} ${formatNumber(coptic.year, language)}`;

  const fast = day?.f ? pick(FASTS[day.f] ?? { ar: day.f, en: day.f }, language) : null;
  const hint = day === undefined ? null : fast ?? pick(TODAY_UI.noFast, language);

  return (
    <button type="button" className="today-teaser" onClick={() => navigate({ name: 'today' })}>
      <span className="today-teaser__label">{t('todayTitle')}</span>
      <span className="today-teaser__row">
        <span className="today-teaser__value">{copticLabel}</span>
        <span className="today-teaser__go">
          {t('openToday')}
          <ChevronIcon size={13} />
        </span>
      </span>
      {hint ? <span className="today-teaser__hint">{hint}</span> : null}
    </button>
  );
}
