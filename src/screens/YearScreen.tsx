import { useMemo, useSyncExternalStore } from 'react';
import { formatNumber } from '../core';
import { getPlanState, subscribePlan } from '../core/plan';
import { isoDate } from '../core/plan/plan';
import { summarizeYear } from '../core/plan/yearly';
import { AppHeader } from '../components/AppHeader';
import { useT } from '../hooks/useT';
import { daysLabel } from '../core/i18n/days';
import { goBack } from '../router';
import { useReading, useSettings } from '../state/AppState';

/**
 * سنة القراءة: كل يوم فيه قراءة بيبان كمربّع في شهره، مع الأرقام المهمة فوق.
 * كل ده من سجل القراءة المحفوظ على الجهاز، ومفيش أي حاجة بتتبعت لبرّه.
 */
export function YearScreen() {
  const t = useT();
  const { language } = useSettings();
  const reading = useReading();
  const plan = useSyncExternalStore(subscribePlan, getPlanState, getPlanState);
  const today = useMemo(() => new Date(), []);
  const summary = useMemo(
    () => summarizeYear(reading.events, plan.log, today),
    [reading.events, plan.log, today],
  );

  const monthName = (month: number) =>
    new Intl.DateTimeFormat(language === 'ar' ? 'ar-EG' : 'en-GB', { month: 'long' }).format(
      new Date(summary.year, month, 1),
    );

  const todayKey = isoDate(today);
  const best = summary.bestMonth === null ? t('yearNone') : monthName(summary.bestMonth);

  const facts = [
    { key: 'days', label: t('yearDays'), value: daysLabel(summary.daysRead, language, t) },
    { key: 'now', label: t('yearStreakNow'), value: daysLabel(summary.currentStreak, language, t) },
    { key: 'longest', label: t('yearStreakLongest'), value: daysLabel(summary.longestStreak, language, t) },
    { key: 'best', label: t('yearBestMonth'), value: best },
  ];

  return (
    <div className="screen screen--year">
      <AppHeader
        title={t('yearTitle')}
        subtitle={formatNumber(summary.year, language)}
        onBack={goBack}
        backLabel={t('back')}
      />

      <p className="plan__lead">{t('yearLead')}</p>

      <dl className="today__facts">
        {facts.map((fact) => (
          <div className="today__fact" key={fact.key}>
            <dt className="today__key">{fact.label}</dt>
            <dd className="year__value">{fact.value}</dd>
          </div>
        ))}
      </dl>

      <section className="today__section" aria-labelledby="year-months">
        <div className="today__section-head">
          <h2 className="today__section-title" id="year-months">
            {t('yearMonths')}
          </h2>
          <p className="today__section-note">{t('yearLegend')}</p>
        </div>

        {summary.daysRead === 0 ? (
          <p className="today__pending">{t('yearEmpty')}</p>
        ) : (
          <div className="year__months">
            {summary.months.map((month) => {
              const label = daysLabel(month.daysRead, language, t);
              return (
                <div
                  className="year__month"
                  key={month.month}
                  role="group"
                  aria-label={`${t('a11yYearMonth', { month: monthName(month.month) })}: ${label}`}
                >
                  <div className="year__head">
                    <span className="year__name">{monthName(month.month)}</span>
                    <span className="year__count">{label}</span>
                  </div>
                  <div className="year__days" aria-hidden="true">
                    {Array.from({ length: 31 }, (_, index) => {
                      const day = month.days[index];
                      if (!day) return <span className="year__day is-blank" key={`b${index}`} />;
                      const classes = ['year__day'];
                      if (day.read) classes.push('is-on');
                      if (day.date === todayKey) classes.push('is-today');
                      return <span className={classes.join(' ')} key={day.date} />;
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
