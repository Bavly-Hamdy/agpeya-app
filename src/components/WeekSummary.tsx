import { useSyncExternalStore } from 'react';
import { getPlanState, subscribePlan } from '../core/plan';
import { summarizeWeek } from '../core/plan/weekly';
import { formatNumber } from '../core';
import { useT } from '../hooks/useT';
import { navigate } from '../router';
import { useReading, useSettings } from '../state/AppState';

const WEEKDAY_LETTERS: Record<'ar' | 'en', string[]> = {
  ar: ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'],
  en: ['S', 'M', 'T', 'W', 'T', 'F', 'S'],
};

/**
 * ملخص الأسبوع على الرئيسية: ٧ نقط لآخر ٧ أيام وعدد الأيام والأقسام.
 * الخطة كانت بتعدّ أيام متبقية بس؛ السطر ده بيوري القراءة اللي حصلت فعلاً.
 */
export function WeekSummary() {
  const t = useT();
  const { language } = useSettings();
  const plan = useSyncExternalStore(subscribePlan, getPlanState, getPlanState);
  const reading = useReading();
  const summary = summarizeWeek(plan, new Date(), reading.events);
  const letters = WEEKDAY_LETTERS[language === 'ar' ? 'ar' : 'en'];

  // «١ أيام» غلط في العربي: ليوم واحد صيغة لوحدها.
  const line =
    summary.days === 0
      ? t('weekSummaryEmpty')
      : summary.days === 1
        ? t('weekSummaryOneDay', { sections: formatNumber(summary.sections, language) })
        : t('weekSummaryLine', {
            days: formatNumber(summary.days, language),
            sections: formatNumber(summary.sections, language),
          });

  return (
    <button
      type="button"
      className="week-summary"
      onClick={() => navigate({ name: 'plan' })}
      aria-label={`${t('a11yWeekSummary')}: ${line}`}
    >
      <span className="week-summary__text">{line}</span>
      <span className="week-summary__dots" aria-hidden="true">
        {summary.perDay.map((day) => (
          <span key={day.date} className={day.done ? 'week-summary__dot is-on' : 'week-summary__dot'}>
            {letters[day.weekday]}
          </span>
        ))}
      </span>
    </button>
  );
}
