import type { CSSProperties } from 'react';
import { formatNumber, localizedText, type HourSummary } from '../core';
import { useT } from '../hooks/useT';
import { useSettings } from '../state/AppState';
import { ChevronIcon } from './icons';
import { ProgressBar } from './ProgressBar';
import { spawnRipple } from './ripple';

interface HourRowProps {
  hour: HourSummary;
  /** نسبة التقدّم المحفوظة، أو null لو لم تُقرأ الساعة بعد */
  progress: number | null;
  onOpen: () => void;
  /** يخفي رقم الترتيب والدايرة: للأقسام اللي مش ساعة (زي «صلوات أخرى»). */
  hideOrder?: boolean;
  /** ترتيب السطر جوه القايمة — بيدخل متأخر شوية عن اللي قبله. */
  index?: number;
  /** عنوان القسم اللي المستخدم وقف عنده في الساعة دي، لو محفوظ. */
  resume?: string | null;
}

/**
 * سطر الساعة في الفهرس: رقم في الهامش، الاسم، ثم موعدها وحجمها وسطر واحد
 * يشرح موضوعها. الفاصل خط شعري واحد، ومفيش أي إطار أو ظل.
 */
export function HourRow({ hour, progress, onOpen, hideOrder = false, index = 0, resume = null }: HourRowProps) {
  const t = useT();
  const { language } = useSettings();
  const name = localizedText(hour.name, language);
  const time = localizedText(hour.time, language);
  const theme = localizedText(hour.theme, language);
  const counts = `${t('sectionsCount', { n: hour.sectionCount })} · ${t('paragraphsCount', { n: hour.paragraphCount })}`;

  return (
    <button
      type="button"
      className="hour-row"
      onClick={onOpen}
      onPointerDown={spawnRipple}
      style={{ '--i': index } as CSSProperties}
      aria-label={t('a11yOpenHour', { name })}
    >
      <span
        className={hideOrder ? 'hour-row__num hour-row__num--blank' : 'hour-row__num'}
        aria-hidden="true"
      >
        {hideOrder ? '' : formatNumber(hour.order, language)}
      </span>
      <span className="hour-row__main">
        <span className="hour-row__name">{name}</span>
        <span className="hour-row__meta">
          {time}
          {time ? ' · ' : ''}
          {counts}
        </span>
        {theme ? <span className="hour-row__theme">{theme}</span> : null}
        {resume ? <span className="hour-row__resume">{t('resumeAt', { title: resume })}</span> : null}
      </span>
      <span className="hour-row__go" aria-hidden="true">
        <ChevronIcon size={16} />
      </span>
      {progress !== null ? (
        <ProgressBar
          value={progress}
          className="hour-row__bar"
          label={t('progressLabel', { pct: Math.round(progress * 100) })}
        />
      ) : null}
    </button>
  );
}
