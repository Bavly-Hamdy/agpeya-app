import { useMemo, useState } from 'react';
import { COPTIC_MONTHS, gregorianToCoptic } from '../core/liturgy/coptic';
import { clockMinutes, formatNumber, hours, localizedText, nowMinutes } from '../core';
import { useT } from '../hooks/useT';
import { navigate } from '../router';
import { useReading, useSettings } from '../state/AppState';
import { IconButton } from './IconButton';
import { ProgressBar } from './ProgressBar';
import { CopticCross, CoverMark } from './Ornament';
import { ChevronIcon, InfoIcon, SearchIcon, SettingsIcon } from './icons';

/**
 * ترويسة الصفحة الرئيسية: لوحة عنّابي فيها اسم الأجبية والتاريخ القبطي،
 * وتحتها الساعة اللي جاية دلوقتي — أهم حاجة على الشاشة، بضغطة واحدة.
 */
export function HomeMasthead() {
  const t = useT();
  const { language } = useSettings();
  const reading = useReading();
  const [mounted] = useState(() => new Date());

  // التاريخ القبطي في سطر لوحده — جزء من هوية الكتاب، مش معلومة إضافية.
  const coptic = useMemo(() => {
    const c = gregorianToCoptic(mounted.getFullYear(), mounted.getMonth() + 1, mounted.getDate());
    const month = COPTIC_MONTHS[c.month - 1]?.[language] ?? '';
    return language === 'ar'
      ? `${formatNumber(c.day, 'ar')} ${month} ${formatNumber(c.year, 'ar')}`
      : `${c.day} ${month} ${c.year}`;
  }, [mounted, language]);

  const today = useMemo(
    () =>
      new Intl.DateTimeFormat(language === 'ar' ? 'ar-EG' : 'en-GB', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
      }).format(mounted),
    [language, mounted],
  );

  /**
   * الساعة الحالية: آخر ساعة بدأت قبل دلوقتي، وإلا أول ساعة في اليوم.
   * المواعيد كلها من الفهرس نفسه، فمفيش جدول تاني يقدر يختلف عنه.
   */
  const current = useMemo(() => {
    const timed = hours
      .map((hour) => ({ hour, minutes: clockMinutes(hour.time) }))
      .filter((item): item is { hour: (typeof hours)[number]; minutes: number } => item.minutes !== null)
      .sort((a, b) => a.minutes - b.minutes);
    if (timed.length === 0) return undefined;

    const now = nowMinutes(mounted);
    const started = timed.filter((item) => item.minutes <= now);
    const active = started.length > 0 ? started[started.length - 1] : timed[timed.length - 1];
    const index = timed.findIndex((item) => item.hour.id === active.hour.id);
    const next = timed[(index + 1) % timed.length];
    // نهاية الساعة هي بداية اللي بعدها؛ آخر ساعة في اليوم بتخلص بعد ٢٤ ساعة.
    const endMinutes = next.minutes > active.minutes ? next.minutes : next.minutes + 24 * 60;
    const elapsed = now >= active.minutes ? now - active.minutes : now + 24 * 60 - active.minutes;
    const span = Math.max(1, endMinutes - active.minutes);
    return {
      hour: active.hour,
      next: next.hour,
      minutesLeft: Math.max(0, Math.round(span - elapsed)),
      ratio: Math.min(1, Math.max(0, elapsed / span)),
    };
  }, [mounted]);

  const saved = current ? reading.progress[current.hour.id] : undefined;

  /**
   * المواعيد المكتوبة في البيانات هي «الساعة الحادية عشرة · ٦ مساءً»، والتسمية
   * الطقسية لوحدها بتتلخبط مع الساعة على الحيطة. فالكارت بيقول نافذة الساعة
   * بالساعات العادية (٦ مساءً – ٩ مساءً) والعداد بيسمّي الصلاة الجاية.
   */
  const clockOf = (hour: (typeof hours)[number]) => {
    const text = localizedText(hour.time, language);
    const parts = text.split('·');
    return (parts.length > 1 ? parts[parts.length - 1] : text).trim();
  };
  const window = current ? `${clockOf(current.hour)} – ${clockOf(current.next)}` : '';
  const nextName = current ? localizedText(current.next.name, language) : '';

  /**
   * الوقت الباقي بالساعات والدقايق لما يعدّي الساعة: «فاضل ٥٠٣ دقيقة» رقم
   * غريب على الشاشة، واللي بعده بيقول ساعتين و٢٣ دقيقة.
   */
  const leftLabel = (() => {
    if (!current) return '';
    const left = current.minutesLeft;
    const hoursLeft = Math.floor(left / 60);
    const minsLeft = left % 60;
    if (hoursLeft === 0) {
      return t('nowHourLeftTo', { n: formatNumber(left, language), name: nextName });
    }
    if (minsLeft === 0) {
      return t('nowHourLeftToHoursOnly', { h: formatNumber(hoursLeft, language), name: nextName });
    }
    return t('nowHourLeftToHours', {
      h: formatNumber(hoursLeft, language),
      m: formatNumber(minsLeft, language),
      name: nextName,
    });
  })();

  return (
    <header className="masthead">
      <div className="masthead__top">
        <span className="masthead__actions">
          <IconButton label={t('searchTitle')} onClick={() => navigate({ name: 'search' })}>
            <SearchIcon size={24} />
          </IconButton>
          <IconButton label={t('a11yAbout')} onClick={() => navigate({ name: 'about' })}>
            <InfoIcon size={24} />
          </IconButton>
          <IconButton label={t('a11ySettings')} onClick={() => navigate({ name: 'settings' })}>
            <SettingsIcon size={24} />
          </IconButton>
        </span>
      </div>

      <div className="masthead__title">
        <span className="masthead__device" aria-hidden="true">
          <CoverMark size={42} />
        </span>
        <h1 className="masthead__word">{t('appName')}</h1>
        <p className="masthead__date">{today}</p>
        <p className="masthead__tag">{t('appTagline')}</p>
        <p className="masthead__coptic">{coptic}</p>
      </div>

      {current ? (
        <div className="nowcard">
          <p className="nowcard__label">
            <CopticCross size={14} />
            {t('nowHourLabel')}
          </p>
          <div className="nowcard__row">
            <span className="nowcard__name">{localizedText(current.hour.name, language)}</span>
            <span className="nowcard__time">{window}</span>
          </div>
          <ProgressBar
            value={current.ratio}
            className="nowcard__bar"
            label={t('progressLabel', { pct: Math.round(current.ratio * 100) })}
          />
          <div className="nowcard__foot">
            <span className="nowcard__hint">{leftLabel}</span>
            <button
              type="button"
              className="nowcard__go"
              onClick={() => navigate({ name: 'hour', hourId: current.hour.id })}
            >
              {saved ? t('nowHourContinue') : t('nowHourStart')}
              <ChevronIcon size={14} />
            </button>
          </div>
        </div>
      ) : null}
    </header>
  );
}
