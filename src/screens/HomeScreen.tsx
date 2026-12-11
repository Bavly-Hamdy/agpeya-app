import { getHourSummary, hours, localizedText, meta, progressRatio } from '../core';
import { useT } from '../hooks/useT';
import { navigate } from '../router';
import { useReading, useSettings } from '../state/AppState';
import { AppHeader } from '../components/AppHeader';
import { HourCard } from '../components/HourCard';
import { IconButton } from '../components/IconButton';
import { ProgressBar } from '../components/ProgressBar';
import { ChevronIcon, InfoIcon, SettingsIcon } from '../components/icons';

export function HomeScreen() {
  const t = useT();
  const { language } = useSettings();
  const reading = useReading();

  const lastHour = reading.lastHourId ? getHourSummary(reading.lastHourId) : undefined;
  const lastProgress = reading.lastHourId ? reading.progress[reading.lastHourId] : undefined;
  const savedHours = Object.keys(reading.progress).length;

  return (
    <div className="screen screen--home">
      <AppHeader
        title={t('appName')}
        subtitle={t('appTagline')}
        actions={
          <>
            <IconButton label={t('a11yAbout')} onClick={() => navigate({ name: 'about' })}>
              <InfoIcon />
            </IconButton>
            <IconButton label={t('a11ySettings')} onClick={() => navigate({ name: 'settings' })}>
              <SettingsIcon />
            </IconButton>
          </>
        }
      />

      {lastHour && lastProgress ? (
        <button
          type="button"
          className="continue-card"
          onClick={() => navigate({ name: 'hour', hourId: lastHour.id })}
        >
          <span className="continue-card__eyebrow">{t('continueReading')}</span>
          <span className="continue-card__name">{localizedText(lastHour.name, language)}</span>
          <span className="continue-card__hint">
            {t('continueHint', { title: lastProgress.sectionTitle ?? t('tocSection', { n: lastProgress.sectionIndex + 1 }) })}
          </span>
          <ProgressBar
            value={progressRatio(lastProgress.sectionIndex, lastHour.sectionCount)}
            className="continue-card__progress"
          />
          <span className="continue-card__cta">
            {t('continueAction')}
            <ChevronIcon size={16} />
          </span>
        </button>
      ) : null}

      <section className="hours" aria-labelledby="hours-heading">
        <div className="hours__header">
          <h2 className="hours__title" id="hours-heading">
            {t('hoursTitle')}
          </h2>
          <p className="hours__subtitle">
            {savedHours > 0 ? t('hoursSubtitle', { hours: savedHours }) : t('hoursSubtitleNone')}
          </p>
        </div>
        <ul className="hours__list">
          {hours.map((hour) => {
            const saved = reading.progress[hour.id];
            return (
              <li key={hour.id}>
                <HourCard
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
        <p>{t('offlineNote')}</p>
        <p>{t('personalUseNote')}</p>
        <p className="home-footer__version">
          {t('versionLabel')}: {meta.contentVersion}
        </p>
      </footer>
    </div>
  );
}
