import { useEffect, useState } from 'react';
import {
  formatNumber,
  getHourSummary,
  hours,
  loadHour,
  localizedText,
  meta,
  progressRatio,
  sectionTitleAt,
} from '../core';
import { useT } from '../hooks/useT';
import { navigate } from '../router';
import { useFavorites, useReading, useSettings } from '../state/AppState';
import { DailyVerseCard } from '../components/DailyVerseCard';
import { DayRule } from '../components/DayRule';
import { HomeMasthead } from '../components/HomeMasthead';
import { HourRow } from '../components/HourRow';
import { ProgressBar } from '../components/ProgressBar';
import { TodayTeaser } from '../components/TodayTeaser';
import { BookIcon, BookmarkIcon, ChevronIcon, ListIcon, SearchIcon } from '../components/icons';

export function HomeScreen() {
  const t = useT();
  const { language } = useSettings();
  const reading = useReading();
  const favorites = useFavorites();

  const lastHour = reading.lastHourId ? getHourSummary(reading.lastHourId) : undefined;
  const lastProgress = reading.lastHourId ? reading.progress[reading.lastHourId] : undefined;
  const savedHours = Object.keys(reading.progress).length;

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

  return (
    <div className="screen screen--home">
      <HomeMasthead />
      <DayRule />
      <TodayTeaser />

      <DailyVerseCard />

      <button type="button" className="search-entry" onClick={() => navigate({ name: 'search' })}>
        <SearchIcon size={15} />
        <span>{t('searchTitle')}</span>
      </button>

      <button type="button" className="search-entry" onClick={() => navigate({ name: 'plan' })}>
        <ListIcon size={15} />
        <span>{t('planTitle')}</span>
      </button>

      <button type="button" className="search-entry" onClick={() => navigate({ name: 'day' })}>
        <BookIcon size={15} />
        <span>{t('dayTitle')}</span>
      </button>

      <button type="button" className="search-entry" onClick={() => navigate({ name: 'favorites' })}>
        <BookmarkIcon size={15} />
        <span>{t('favoritesTitle')}</span>
        {favorites.length > 0 ? (
          <span className="search-entry__count">{formatNumber(favorites.length, language)}</span>
        ) : null}
      </button>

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

      <section className="ledger" aria-labelledby="hours-heading">
        <div className="ledger__head">
          <h2 className="ledger__title" id="hours-heading">
            {t('hoursTitle')}
          </h2>
          <p className="ledger__note">
            {savedHours > 0 ? t('savedShort', { hours: savedHours }) : t('offlineShort')}
          </p>
        </div>
        <ul>
          {hours.map((hour) => {
            const saved = reading.progress[hour.id];
            return (
              <li key={hour.id}>
                <HourRow
                  hour={hour}
                  progress={saved ? progressRatio(saved.sectionIndex, hour.sectionCount) : null}
                  onOpen={() => navigate({ name: 'hour', hourId: hour.id })}
                />
              </li>
            );
          })}
        </ul>
      </section>

      <footer className="home-footer">
        <p>
          {t('offlineNote')} · {t('personalUseNote')}
        </p>
        <p className="home-footer__version">
          {t('versionLabel')}: {meta.contentVersion}
        </p>
      </footer>
    </div>
  );
}
