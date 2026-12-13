import { useEffect, useState } from 'react';
import { displayDigits, formatNumber, getHourSummary, hours, loadHour, localizedText, meta, progressRatio, sectionTitleAt } from '../core';
import { useT } from '../hooks/useT';
import { navigate } from '../router';
import { useMarks, useReading, useSettings } from '../state/AppState';
import { Braid } from '../components/Ornament';
import { DailyVerseCard } from '../components/DailyVerseCard';
import { DayRule } from '../components/DayRule';
import { HomeMasthead } from '../components/HomeMasthead';
import { ProgressBar } from '../components/ProgressBar';
import { TodayTeaser } from '../components/TodayTeaser';
import { BookIcon, BookmarkIcon, ChevronIcon, ListIcon, MarkIcon, SearchIcon } from '../components/icons';


/** معاينة اتجاهات الرئيسية: ?home=a|c بتضيف كلاس على الشاشة. مؤقتة للمراجعة. */
function homeVariant(): string {
  if (typeof window === 'undefined') return '';
  const value = new URLSearchParams(window.location.search).get('home');
  return value === 'a' || value === 'c' ? ` home-${value}` : '';
}

export function HomeScreen() {
  const t = useT();
  const { language, hourReminders } = useSettings();
  const reading = useReading();
  const marks = useMarks();

  const lastHour = reading.lastHourId ? getHourSummary(reading.lastHourId) : undefined;
  const lastProgress = reading.lastHourId ? reading.progress[reading.lastHourId] : undefined;

  const storedTitles = lastProgress?.titles;
  const [legacyTitle, setLegacyTitle] = useState<string | null>(null);

  /**
   * المواضع المحفوظة بنسخة أقدم من التطبيق ما فيهاش العنوان باللغتين، فبنقرأ
   * ملف الساعة نفسه ونستخرج عنوان القسم بلغة القارئ الحالية بدل ما نعرض عنوان
   * محفوظ بلغة تانية.
   */
  useEffect(() => {
    if (!lastHour || !lastProgress || storedTitles) {
      setLegacyTitle(null);
      return;
    }
    let alive = true;
    const { sectionIndex } = lastProgress;
    loadHour(lastHour.id)
      .then((hour) => {
        if (alive) setLegacyTitle(sectionTitleAt(hour, sectionIndex, language));
      })
      .catch(() => {
        if (alive) setLegacyTitle(null);
      });
    return () => {
      alive = false;
    };
  }, [lastHour, lastProgress, storedTitles, language]);

  const sectionTitle = storedTitles ? storedTitles[language] : legacyTitle;
  const sectionLabel = lastHour && lastProgress
    ? t('sectionLabel', { n: lastProgress.sectionIndex + 1, total: lastHour.sectionCount })
    : '';
  const continueHint = t('continueHint', {
    title: sectionTitle ? `${sectionTitle} · ${sectionLabel}` : sectionLabel,
  });

  const quick = [
    {
      key: 'prayers',
      label: t('prayersTitle'),
      meta: formatNumber(hours.length, language),
      icon: <ListIcon size={15} />,
      go: () => navigate({ name: 'prayers' }),
    },
    {
      key: 'search',
      label: t('searchTitle'),
      icon: <SearchIcon size={15} />,
      go: () => navigate({ name: 'search' }),
    },
    {
      key: 'plan',
      label: t('planTitle'),
      icon: <BookmarkIcon size={15} />,
      go: () => navigate({ name: 'plan' }),
    },
    {
      key: 'day',
      label: t('dayTitle'),
      icon: <BookIcon size={15} />,
      go: () => navigate({ name: 'day' }),
    },
    {
      key: 'tasbeha',
      label: t('tasbehaTitle'),
      icon: <MarkIcon size={15} />,
      go: () => navigate({ name: 'tasbeha' }),
    },
    {
      key: 'marks',
      label: t('marksTitle'),
      meta: marks.length > 0 ? formatNumber(marks.length, language) : undefined,
      icon: <BookmarkIcon size={15} />,
      go: () => navigate({ name: 'favorites' }),
    },
  ];

  return (
    <div className={`screen screen--home${homeVariant()}`}>
      <HomeMasthead />
      <DayRule />
      <TodayTeaser />

      {!hourReminders ? (
        <button type="button" className="continue" onClick={() => navigate({ name: 'settings' })}>
          <span className="continue__label">{t('remindersOffTitle')}</span>
          <span className="continue__row">
            <span className="continue__name">{t('remindersOffBody')}</span>
            <span className="continue__go">
              {t('remindersOffAction')}
              <ChevronIcon size={13} />
            </span>
          </span>
        </button>
      ) : null}

      <DailyVerseCard />

      <Braid />

      <nav className="quick" aria-label={t('quickTitle')}>
        {quick.map((item) => (
          <button key={item.key} type="button" className="quick__card" onClick={item.go}>
            <span className="quick__icon" aria-hidden="true">
              {item.icon}
            </span>
            <span>
              <span className="quick__label">{item.label}</span>
              {item.meta ? <span className="quick__meta">{item.meta}</span> : null}
            </span>
          </button>
        ))}
      </nav>

      {lastHour && lastProgress ? (
        <button
          type="button"
          className="continue"
          onClick={() => navigate({ name: 'hour', hourId: lastHour.id })}
        >
          <span className="continue__label">{t('continueReading')}</span>
          <span className="continue__row">
            <span className="continue__name">{localizedText(lastHour.name, language)}</span>
            <span className="continue__go">
              {t('continueAction')}
              <ChevronIcon size={13} />
            </span>
          </span>
          <span className="continue__hint">{continueHint}</span>
          <ProgressBar
            value={progressRatio(lastProgress.sectionIndex, lastHour.sectionCount)}
            className="continue__progress"
            label={t('progressLabel', { pct: Math.round(progressRatio(lastProgress.sectionIndex, lastHour.sectionCount) * 100) })}
          />
        </button>
      ) : null}

      <footer className="home-footer">
        <p>
          {t('offlineNote')} ·{' '}
          <button type="button" className="link-btn link-btn--credit" onClick={() => navigate({ name: 'license' })}>
            {t('homeCredit')}
          </button>
        </p>
        <p className="home-footer__version">
          {t('versionLabel')}: {displayDigits(meta.contentVersion, language)}
        </p>
      </footer>
    </div>
  );
}
