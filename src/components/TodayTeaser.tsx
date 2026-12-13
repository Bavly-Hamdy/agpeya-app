import { useEffect, useState } from 'react';
import { FASTS, TODAY_UI, loadLiturgyDay, loadLiturgyYear, pick } from '../core/liturgy';
import type { LiturgyDay } from '../core/liturgy';
import { fastRuns } from '../core/fasts/progress';
import { isoDate } from '../core/plan/plan';
import { formatNumber } from '../core';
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
  const [calendar, setCalendar] = useState<LiturgyDay[]>([]);
  const [today] = useState(() => new Date());

  useEffect(() => {
    let alive = true;
    loadLiturgyDay(today)
      .then((value) => {
        if (alive) setDay(value);
      })
      .catch(() => {
        if (alive) setDay(null);
      });
    return () => {
      alive = false;
    };
  }, [today]);

  // العدّاد: سنة النهاردة الأول (الشاشة بتفتح على طول)، والسنة اللي بعدها
  // بعدها عشان صوم بيخلص في يناير يطلع بطوله الحقيقي.
  useEffect(() => {
    let alive = true;
    const year = today.getFullYear();
    loadLiturgyYear(year)
      .then((days) => {
        if (!alive || !days) return;
        setCalendar(days);
        return loadLiturgyYear(year + 1).then((next) => {
          if (!alive || !next) return;
          setCalendar([...days, ...next]);
        });
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [today]);

  const activeRun = calendar.length
    ? fastRuns(calendar, isoDate(today)).find((run) => run.state === 'active') ?? null
    : null;
  const dayLine =
    activeRun && activeRun.dayNumber !== null
      ? `${t('fastsDayOf', {
          n: formatNumber(activeRun.dayNumber, language),
          total: formatNumber(activeRun.days, language),
        })}`
      : null;

  const fast = day?.f ? pick(FASTS[day.f] ?? { ar: day.f, en: day.f }, language) : null;
  const value = day === undefined ? '' : fast ?? pick(TODAY_UI.noFast, language);

  return (
    <button type="button" className="today-teaser" onClick={() => navigate({ name: 'today' })}>
      <span className="today-teaser__label">{t('todayTitle')}</span>
      <span className="today-teaser__row">
        <span className="today-teaser__value">
          {value}
          {dayLine ? <span className="today-teaser__day">{dayLine}</span> : null}
        </span>
        <span className="today-teaser__go">
          {t('openToday')}
          <ChevronIcon size={14} />
        </span>
      </span>
    </button>
  );
}
