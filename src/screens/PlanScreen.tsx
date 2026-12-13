import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { formatNumber, hours, loadHour, localizedText } from '../core';
import type { HourId } from '../core';
import {
  buildWeek,
  readingDaysThisYear,
  getPlanState,
  markDone,
  settleWeek,
  subscribePlan,
  updatePlan,
  type HourMeta,
  type PlanEntry,
} from '../core/plan';
import { AppHeader } from '../components/AppHeader';
import { syncPlanReminder, type ReminderStatus } from '../platform/notifications';
import { useT } from '../hooks/useT';
import { navigate, goBack } from '../router';
import { useReading, useReadingActions, useSettings } from '../state/AppState';

const MINUTE_CHOICES = [5, 10, 20, 30];

export function PlanScreen() {
  const t = useT();
  const { language } = useSettings();
  const reading = useReading();
  const { savePosition } = useReadingActions();
  const plan = useSyncExternalStore(subscribePlan, getPlanState, getPlanState);
  const [metas, setMetas] = useState<HourMeta[] | null>(null);
  const [reminderStatus, setReminderStatus] = useState<ReminderStatus | null>(null);

  // بيانات الساعات: عدد الأقسام وأرقام المزمور والإنجيل في كل ساعة.
  useEffect(() => {
    let alive = true;
    Promise.all(hours.map((summary) => loadHour(summary.id)))
      .then((loaded) => {
        if (!alive) return;
        setMetas(
          loaded.map((hour) => ({
            id: hour.id,
            sectionCount: hour.sections.length,
            psalmAndGospel: hour.sections
              .map((section, index) => ({ kind: section.kind, index }))
              .filter((item) => item.kind === 'psalm' || item.kind === 'gospel')
              .map((item) => item.index),
          })),
        );
      })
      .catch(() => {
        if (alive) setMetas([]);
      });
    return () => {
      alive = false;
    };
  }, []);

  const today = useMemo(() => new Date(), []);

  // تسوية الأيام اللي فاتت + بناء أسبوع أول مرة.
  useEffect(() => {
    if (!metas || !metas.length) return;
    const settled = settleWeek(plan, today);
    if (settled.week.length) {
      if (settled !== plan) updatePlan(settled);
      return;
    }
    const entries = Object.entries(reading.progress).filter(([, value]) => value?.updatedAt);
    const recentEvents = reading.events.slice(-120);
    const hourPriority = [...new Set([...recentEvents].reverse().map((event) => event.hourId))].concat(
      entries
        .sort((a, b) => (b[1]?.updatedAt ?? '').localeCompare(a[1]?.updatedAt ?? ''))
        .map(([hourId]) => hourId as HourId),
    ).filter((id, index, all) => all.indexOf(id) === index);
    const historyWeekdays = recentEvents.length
      ? recentEvents.map((event) => new Date(event.at).getDay())
      : entries.map(([, value]) => new Date(value?.updatedAt ?? Date.now()).getDay());
    const lastSectionIndex: Partial<Record<HourId, number>> = {};
    for (const [hourId, value] of entries) {
      if (typeof value?.sectionIndex === 'number') lastSectionIndex[hourId as HourId] = value.sectionIndex;
    }
    const week = buildWeek({
      today,
      settings: settled.settings,
      hours: metas,
      hourPriority,
      historyWeekdays,
      lastSectionIndex,
    });
    updatePlan({ ...settled, week });
  }, [metas, plan, reading.progress, today]);

  // تنبيه الخطة: بيتزامن كل مرة الوقت أو الأيام يتغيّروا، وبيطلب الإذن في اللحظة دي.
  useEffect(() => {
    if (!plan.settings.reminder || !plan.week.length) {
      void syncPlanReminder({ time: null, weekdays: [], title: '', body: '' }).then(setReminderStatus);
      return;
    }
    const weekdays = [...new Set(plan.week.map((entry) => new Date(`${entry.date}T00:00:00`).getDay()))];
    void syncPlanReminder({
      time: plan.settings.reminder,
      weekdays,
      title: t('planTitle'),
      body: t('planReminderBody'),
    }).then(setReminderStatus);
  }, [plan.settings.reminder, plan.week, t]);

  const hourName = (id: HourId) => {
    const summary = hours.find((hour) => hour.id === id);
    return summary ? localizedText(summary.name, language) : id;
  };

  const dayName = (date: string) =>
    new Intl.DateTimeFormat(language === 'ar' ? 'ar-EG' : 'en-GB', { weekday: 'long' }).format(
      new Date(`${date}T00:00:00`),
    );

  const open = async (entry: PlanEntry) => {
    const hour = await loadHour(entry.hourId);
    const index = entry.sectionIndexes[0] ?? 0;
    const section = hour.sections[index];
    savePosition(entry.hourId, index, section ? section.title : null);
    navigate({ name: 'hour', hourId: entry.hourId });
  };

  return (
    <div className="screen screen--plan">
      <AppHeader
        title={t('planTitle')}
        onBack={goBack}
        backLabel={t('back')}
      />

      <p className="plan__lead">{t('planLead')}</p>

      <dl className="today__facts">
        <div className="today__fact">
          <dt className="today__key">{t('planDays')}</dt>
          <dd className="plan__control">
            <button
              type="button"
              className="plan__step"
              onClick={() =>
                updatePlan({
                  ...plan,
                  settings: { ...plan.settings, daysPerWeek: Math.max(1, plan.settings.daysPerWeek - 1) },
                })
              }
              aria-label={t('planDays')}
            >
              −
            </button>
            <span className="plan__value">
              {formatNumber(plan.settings.daysPerWeek, language)} / {formatNumber(7, language)}
            </span>
            <button
              type="button"
              className="plan__step"
              onClick={() =>
                updatePlan({
                  ...plan,
                  settings: { ...plan.settings, daysPerWeek: Math.min(7, plan.settings.daysPerWeek + 1) },
                })
              }
              aria-label={t('planDays')}
            >
              +
            </button>
          </dd>
        </div>
        <div className="today__fact">
          <dt className="today__key">{t('planMinutes')}</dt>
          <dd className="plan__control">
            {MINUTE_CHOICES.map((minutes) => (
              <button
                key={minutes}
                type="button"
                className={`plan__chip${plan.settings.minutes === minutes ? ' plan__chip--on' : ''}`}
                onClick={() => updatePlan({ ...plan, settings: { ...plan.settings, minutes } })}
              >
                {formatNumber(minutes, language)}
              </button>
            ))}
          </dd>
        </div>
        <div className="today__fact">
          <dt className="today__key">{t('planReminder')}</dt>
          <dd>
            <input
              className="plan__time"
              type="time"
              aria-label={t('planReminderLabel')}
              value={plan.settings.reminder ?? ''}
              onChange={(event) =>
                updatePlan({
                  ...plan,
                  settings: { ...plan.settings, reminder: event.target.value || null },
                })
              }
            />
            <span className="today__sub">
              {reminderStatus === 'scheduled'
                ? t('planReminderOn')
                : reminderStatus === 'denied'
                  ? t('planReminderDenied')
                  : reminderStatus === 'unsupported'
                    ? t('planReminderWeb')
                    : reminderStatus === 'inexact'
                      ? t('planReminderInexact')
                      : reminderStatus === 'error'
                      ? t('planReminderError')
                      : t('planReminderNote')}
            </span>
          </dd>
        </div>
      </dl>

      <section className="today__section" aria-labelledby="plan-week">
        <div className="today__section-head">
          <h2 className="today__section-title" id="plan-week">
            {t('planWeek')}
          </h2>
          <p className="today__section-note">{t('planWeekNote')}</p>
        </div>
        {plan.week.length ? (
          <ul>
            {plan.week.map((entry) => (
              <li className="plan__row" key={entry.date}>
                <button type="button" className="plan__open" onClick={() => open(entry)}>
                  <span className="plan__day">{dayName(entry.date)}</span>
                  <span className="plan__hour">{hourName(entry.hourId)}</span>
                  <span className="today__sub">
                    {t('planSections', { n: entry.sectionIndexes.length, m: entry.minutes })}
                    {entry.mode === 'short' ? ` · ${t('planShortMode')}` : ''}
                  </span>
                </button>
                <button
                  type="button"
                  className={`plan__done${entry.done ? ' plan__done--on' : ''}`}
                  onClick={() => updatePlan(markDone(plan, entry.date))}
                  disabled={entry.done}
                >
                  {entry.done ? t('planDoneMark') : t('planDone')}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="today__pending">{t('planEmpty')}</p>
        )}
      </section>

      <footer className="today__notes">
        <button type="button" className="btn plan__year" onClick={() => navigate({ name: 'psalms' })}>
          {t('psalmsTitle')}
        </button>
        <button type="button" className="btn plan__year" onClick={() => navigate({ name: 'year' })}>
          {t('yearOpen')}
        </button>
        <p>{t('planLogNote', { n: readingDaysThisYear(reading.events, today.getFullYear()) })}</p>
        <p>{t('planAdjustNote')}</p>
      </footer>
    </div>
  );
}
