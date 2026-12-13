import { useMemo, useSyncExternalStore } from 'react';
import { displayDigits, formatNumber } from '../core';
import { PSALM_NUMBERS, buildPsalmDays, markPsalmDone, pausePlan, planProgress, primaryPlace, resumePlan, restartPlan, startPlan, todayPsalmDay } from '../core/psalms/plan';
import { getPsalmPlan, subscribePsalmPlan, updatePsalmPlan } from '../core/psalms/store';
import { AppHeader } from '../components/AppHeader';
import { useT } from '../hooks/useT';
import { goBack, navigate } from '../router';
import { useSettings } from '../state/AppState';

/**
 * خطة المزامير في ٣٠ يوم: المستخدم يختار الترتيب (متسلسل أو من مزمور معيّن)،
 * والمزامير الـ٧٧ اللي في الأجبية بيتقسّموا على ٣٠ يوم بالتساوي. التقدّم محفوظ
 * على الجهاز، والخطة بتظهر في «ورد النهاردة» على الرئيسية.
 */
export function PsalmPlanScreen() {
  const t = useT();
  const { language } = useSettings();
  const state = useSyncExternalStore(subscribePsalmPlan, getPsalmPlan, getPsalmPlan);
  const today = useMemo(() => new Date(), []);
  const days = useMemo(() => buildPsalmDays(state), [state]);
  const day = useMemo(() => todayPsalmDay(state, today), [state, today]);

  const doneSet = useMemo(() => new Set(state.done), [state.done]);
  const percent = Math.round(planProgress(state) * 100);

  const openPsalm = (psalm: number) => {
    const place = primaryPlace(psalm);
    if (!place) return;
    navigate({ name: 'hour', hourId: place.hourId, section: place.sectionIndex + 1 });
  };

  const dayLabel = (date: string) =>
    date
      ? new Intl.DateTimeFormat(language === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'long' }).format(
          new Date(`${date}T00:00:00`),
        )
      : '';

  return (
    <div className="screen screen--psalms">
      <AppHeader
        title={t('psalmsTitle')}
        subtitle={t('psalmsSubtitle', { n: formatNumber(PSALM_NUMBERS.length, language) })}
        onBack={goBack}
        backLabel={t('back')}
      />

      <p className="plan__lead">{t('psalmsLead')}</p>

      {!state.active ? (
        <section className="today__section" aria-labelledby="psalms-setup">
          <div className="today__section-head">
            <h2 className="today__section-title" id="psalms-setup">
              {t('psalmsSetup')}
            </h2>
            <p className="today__section-note">{t('psalmsDays', { n: formatNumber(state.days, language) })}</p>
          </div>

          <div className="psalms__modes" role="radiogroup" aria-label={t('psalmsMode')}>
            {(['sequential', 'from'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                role="radio"
                aria-checked={state.mode === mode}
                className={state.mode === mode ? 'psalms__mode is-on' : 'psalms__mode'}
                onClick={() => updatePsalmPlan({ ...state, mode })}
              >
                {mode === 'sequential' ? t('psalmsModeSequential') : t('psalmsModeFrom')}
              </button>
            ))}
          </div>

          {state.mode === 'from' ? (
            <div className="psalms__start">
              <span className="today__key">{t('psalmsStartAt')}</span>
              <div className="plan__control">
                <button
                  type="button"
                  className="plan__step"
                  aria-label={t('psalmsStartAt')}
                  onClick={() => {
                    const index = Math.max(0, PSALM_NUMBERS.indexOf(state.startPsalm));
                    const next = PSALM_NUMBERS[Math.max(0, index - 1)] ?? state.startPsalm;
                    updatePsalmPlan({ ...state, startPsalm: next });
                  }}
                >
                  −
                </button>
                <span className="plan__value">{t('psalmsNumber', { n: formatNumber(state.startPsalm, language) })}</span>
                <button
                  type="button"
                  className="plan__step"
                  aria-label={t('psalmsStartAt')}
                  onClick={() => {
                    const index = Math.max(0, PSALM_NUMBERS.indexOf(state.startPsalm));
                    const next = PSALM_NUMBERS[Math.min(PSALM_NUMBERS.length - 1, index + 1)] ?? state.startPsalm;
                    updatePsalmPlan({ ...state, startPsalm: next });
                  }}
                >
                  +
                </button>
              </div>
            </div>
          ) : null}

          <p className="today__sub">{t('psalmsSplitNote', { n: formatNumber(state.days, language) })}</p>

          <button type="button" className="btn btn--primary psalms__start-btn" onClick={() => updatePsalmPlan(startPlan(state, today))}>
            {t('psalmsStart')}
          </button>
        </section>
      ) : (
        <>
          <section className="today__section" aria-labelledby="psalms-today">
            <div className="today__section-head">
              <h2 className="today__section-title" id="psalms-today">
                {t('psalmsToday')}
              </h2>
              <p className="today__section-note">
                {day ? t('psalmsDayOf', { n: formatNumber(day.index + 1, language), total: formatNumber(state.days, language) }) : t('psalmsDone')}
              </p>
            </div>

            {state.paused ? <p className="today__sub">{t('psalmsPaused')}</p> : null}

            {day ? (
              <ul className="psalms__list">
                {day.psalms.map((psalm) => {
                  const read = doneSet.has(psalm);
                  return (
                    <li className="psalms__row" key={psalm}>
                      <button type="button" className="psalms__open" onClick={() => openPsalm(psalm)}>
                        <span className="psalms__num">{t('psalmsNumber', { n: formatNumber(psalm, language) })}</span>
                        <span className="psalms__hint">{t('psalmsOpen')}</span>
                      </button>
                      <button
                        type="button"
                        className={read ? 'plan__done plan__done--on' : 'plan__done'}
                        aria-pressed={read}
                        onClick={() => updatePsalmPlan(markPsalmDone(state, psalm))}
                      >
                        {read ? t('planDoneMark') : t('planDone')}
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="today__pending">{t('psalmsFinished')}</p>
            )}
          </section>

          <div className="psalms__actions">
            {state.paused ? (
              <button type="button" className="btn" onClick={() => updatePsalmPlan(resumePlan(state))}>
                {t('psalmsResume')}
              </button>
            ) : (
              <button type="button" className="btn" onClick={() => updatePsalmPlan(pausePlan(state))}>
                {t('psalmsPause')}
              </button>
            )}
            <button type="button" className="btn" onClick={() => updatePsalmPlan(restartPlan(state, today))}>
              {t('psalmsRestart')}
            </button>
          </div>

          <section className="today__section" aria-labelledby="psalms-all">
            <div className="today__section-head">
              <h2 className="today__section-title" id="psalms-all">
                {t('psalmsAllDays')}
              </h2>
              <p className="today__section-note">{t('psalmsProgress', { pct: displayDigits(String(percent), language) })}</p>
            </div>
            <ul className="psalms__days">
              {days.map((entry) => {
                const full = entry.done === entry.total && entry.total > 0;
                return (
                  <li className={full ? 'psalms__day is-done' : 'psalms__day'} key={entry.index}>
                    <span className="psalms__day-num">{formatNumber(entry.index + 1, language)}</span>
                    <span className="psalms__day-date">{dayLabel(entry.date)}</span>
                    <span className="psalms__day-psalms">
                      {entry.psalms.map((psalm) => formatNumber(psalm, language)).join(' · ')}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
