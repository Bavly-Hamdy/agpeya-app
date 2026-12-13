import { useMemo, useSyncExternalStore } from 'react';
import { hours, loadHour, localizedText } from '../core';
import { getPlanState, isoDate, subscribePlan } from '../core/plan';
import type { PlanEntry } from '../core/plan';
import { ChevronIcon } from './icons';
import { useT } from '../hooks/useT';
import { navigate } from '../router';
import { useReadingActions, useSettings } from '../state/AppState';

/**
 * سطر «ورد النهاردة» في الصفحة الرئيسية: جلسة النهاردة من خطة صلاتي وحالتها.
 * الخطة كانت بتتنسي لأن مفيش أي أثر لها على الرئيسية، والسطر ده بيرجّعها كل يوم.
 * لو النهاردة مش من أيام الخطة، بيعرض الجلسة الجاية بدل ما يختفي.
 */
export function PlanTeaser() {
  const t = useT();
  const { language } = useSettings();
  const { savePosition } = useReadingActions();
  const plan = useSyncExternalStore(subscribePlan, getPlanState, getPlanState);

  const todayKey = isoDate(new Date());

  const pick = useMemo(() => {
    const week = plan.week ?? [];
    if (!week.length) return null;
    const today = week.find((entry) => entry.date === todayKey);
    if (today) return { kind: 'today' as const, entry: today };
    const next = [...week].filter((entry) => entry.date > todayKey).sort((a, b) => a.date.localeCompare(b.date))[0];
    if (next) return { kind: 'next' as const, entry: next };
    return null;
  }, [plan.week, todayKey]);

  if (!pick) return null;

  const hourName = (entry: PlanEntry) => {
    const summary = hours.find((hour) => hour.id === entry.hourId);
    return summary ? localizedText(summary.name, language) : entry.hourId;
  };

  const openSession = async (entry: PlanEntry) => {
    try {
      const hour = await loadHour(entry.hourId);
      const index = entry.sectionIndexes[0] ?? 0;
      const section = hour.sections[index];
      savePosition(entry.hourId, index, section ? section.title : null);
      navigate({ name: 'hour', hourId: entry.hourId });
    } catch {
      navigate({ name: 'plan' });
    }
  };

  const isToday = pick.kind === 'today';
  const value = isToday ? hourName(pick.entry) : t('planTeaserNone');

  const hint = isToday
    ? pick.entry.done
      ? t('planTeaserDone')
      : t('planSections', { n: pick.entry.sectionIndexes.length, m: pick.entry.minutes })
    : t('planTeaserNext', {
        day: new Intl.DateTimeFormat(language === 'ar' ? 'ar-EG' : 'en-GB', { weekday: 'long' }).format(
          new Date(`${pick.entry.date}T00:00:00`),
        ),
        hour: hourName(pick.entry),
      });

  return (
    <button
      type="button"
      className="today-teaser plan-teaser"
      onClick={() => {
        if (isToday) {
          void openSession(pick.entry);
        } else {
          navigate({ name: 'plan' });
        }
      }}
    >
      <span className="today-teaser__label">{t('planTeaserLabel')}</span>
      <span className="today-teaser__row">
        <span className="today-teaser__value">{value}</span>
        <span className="today-teaser__go">
          {isToday ? t('planTeaserOpen') : t('planTeaserPlan')}
          <ChevronIcon size={13} />
        </span>
      </span>
      <span className="today-teaser__hint">{hint}</span>
    </button>
  );
}
