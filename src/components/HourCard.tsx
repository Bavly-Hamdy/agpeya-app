import { localizedText, type HourSummary } from '../core';
import { useT } from '../hooks/useT';
import { useSettings } from '../state/AppState';
import { ChevronIcon } from './icons';
import { ProgressBar } from './ProgressBar';

interface HourCardProps {
  hour: HourSummary;
  /** نسبة التقدّم المحفوظة، أو null لو لم تُقرأ الساعة بعد */
  progress: number | null;
  onOpen: () => void;
}

export function HourCard({ hour, progress, onOpen }: HourCardProps) {
  const t = useT();
  const { language } = useSettings();
  const name = localizedText(hour.name, language);
  const time = localizedText(hour.time, language);
  const theme = localizedText(hour.theme, language);
  const counts = `${t('sectionsCount', { n: hour.sectionCount })} · ${t('paragraphsCount', { n: hour.paragraphCount })}`;

  return (
    <button type="button" className="hour-card" onClick={onOpen} aria-label={t('a11yOpenHour', { name })}>
      <span className="hour-card__index" aria-hidden="true">
        {new Intl.NumberFormat(language === 'ar' ? 'ar-EG' : 'en-US').format(hour.order)}
      </span>
      <span className="hour-card__body">
        <span className="hour-card__name">{name}</span>
        <span className="hour-card__sub">{time}</span>
        <span className="hour-card__counts">{counts}</span>
        {theme ? <span className="hour-card__theme">{theme}</span> : null}
      </span>
      <ChevronIcon className="hour-card__chevron" />
      {progress !== null ? (
        <span className="hour-card__progress">
          <ProgressBar value={progress} label={t('progressLabel', { pct: Math.round(progress * 100) })} />
        </span>
      ) : null}
    </button>
  );
}
