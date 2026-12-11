import { useState } from 'react';
import { formatDate, formatNumber, meta } from '../core';
import { AppHeader } from '../components/AppHeader';
import { IconButton } from '../components/IconButton';
import { Segmented } from '../components/Segmented';
import { InfoIcon } from '../components/icons';
import { FontStepper } from '../components/FontStepper';
import { useT } from '../hooks/useT';
import { navigate, goBack } from '../router';
import { useReadingActions, useSettings, useSettingsActions } from '../state/AppState';
import type { ReminderStatus } from '../platform/notifications';

export function SettingsScreen({ verseReminderStatus }: { verseReminderStatus?: ReminderStatus | null }) {
  const t = useT();
  const { language, themeMode, fontStep, verseTime } = useSettings();
  const { setLanguage, setThemeMode, increaseFontStep, decreaseFontStep, setVerseTime } = useSettingsActions();
  const { clear } = useReadingActions();
  const [confirming, setConfirming] = useState(false);
  const [cleared, setCleared] = useState(false);

  return (
    <div className="screen screen--settings">
      <AppHeader
        onBack={goBack}
        backLabel={t('a11yBack')}
        title={t('settings')}
        actions={
          <IconButton label={t('a11yAbout')} onClick={() => navigate({ name: 'about' })}>
            <InfoIcon size={17} />
          </IconButton>
        }
      />

      <section className="group">
        <span className="group__label">{t('groupAppearance')}</span>
        <div className="row row--stacked">
          <div className="row__main">
            <span className="row__label">{t('appearance')}</span>
          </div>
          <div className="row__control">
            <Segmented
              ariaLabel={t('appearance')}
              value={themeMode}
              onChange={setThemeMode}
              options={[
                { value: 'system', label: t('themeSystem') },
                { value: 'light', label: t('themeLight') },
                { value: 'dark', label: t('themeDark') },
              ]}
            />
          </div>
        </div>
        <div className="row row--stacked">
          <div className="row__main">
            <span className="row__label">{t('language')}</span>
          </div>
          <div className="row__control">
            <Segmented
              ariaLabel={t('language')}
              value={language}
              onChange={setLanguage}
              options={[
                { value: 'ar', label: t('arabic') },
                { value: 'en', label: t('english') },
              ]}
            />
          </div>
        </div>
      </section>

      <section className="group">
        <span className="group__label">{t('groupReading')}</span>
        <div className="row">
          <div className="row__main">
            <span className="row__label">{t('fontSize')}</span>
            <span className="row__hint">{t('fontSizeHint')}</span>
          </div>
          <div className="row__control">
            <FontStepper
              fontStep={fontStep}
              onDecrease={decreaseFontStep}
              onIncrease={increaseFontStep}
              decreaseLabel={t('a11yDecreaseFont')}
              increaseLabel={t('a11yIncreaseFont')}
            />
          </div>
        </div>
        <p className="settings__preview" lang={language}>
          {t('sampleText')}
        </p>
      </section>

      <section className="group">
        <span className="group__label">{t('verseNotifyTitle')}</span>
        <div className="row">
          <div className="row__main">
            <span className="row__label">{t('planReminder')}</span>
            <span className="row__hint">{t('verseNotifyHint')}</span>
          </div>
          <div className="row__control">
            <input
              className="time-input"
              type="time"
              value={verseTime ?? ''}
              aria-label={t('verseNotifyTitle')}
              onChange={(event) => setVerseTime(event.target.value || null)}
            />
          </div>
        </div>
        <p className="row__hint settings__notify">
          {verseTime ? t('verseNotifyOn', { time: formatNumber(verseTime, language) }) : t('verseNotifyOff')}
          {verseTime ? (
            <>
              {' · '}
              <button type="button" className="link-btn" onClick={() => setVerseTime(null)}>
                {t('verseNotifyClearFull')}
              </button>
            </>
          ) : null}
        </p>
        {verseReminderStatus === 'inexact' ? <p className="row__hint">{t('verseNotifyInexact')}</p> : null}
        <p className="row__hint">{t('verseNotifyNote')}</p>
        <p className="row__hint">{t('verseNotifyGapNote')}</p>
        <p className="row__hint">{t('planReminderWeb')}</p>
      </section>

      <section className="group">
        <span className="group__label">{t('groupData')}</span>
        <div className="row">
          <div className="row__main">
            <span className="row__label">{t('readingProgressTitle')}</span>
            <span className="row__hint">{t('readingProgressBody')}</span>
          </div>
          <button
            type="button"
            className="btn btn--danger row__control"
            onClick={() => {
              setConfirming(true);
              setCleared(false);
            }}
          >
            {t('resetProgress')}
          </button>
        </div>
        {confirming ? (
          <div className="confirm" role="alertdialog" aria-label={t('resetConfirmTitle')}>
            <p className="confirm__title">{t('resetConfirmTitle')}</p>
            <p className="confirm__body">{t('resetConfirmBody')}</p>
            <div className="confirm__actions">
              <button
                type="button"
                className="btn btn--danger"
                onClick={() => {
                  clear();
                  setConfirming(false);
                  setCleared(true);
                }}
              >
                {t('confirm')}
              </button>
              <button type="button" className="btn" onClick={() => setConfirming(false)}>
                {t('cancel')}
              </button>
            </div>
          </div>
        ) : null}
        {cleared ? (
          <p className="confirm__done" role="status">
            {t('resetDone')}
          </p>
        ) : null}
      </section>

      <section className="group">
        <span className="group__label">{t('groupAbout')}</span>
        <button
          type="button"
          className="row row--link"
          aria-label={t('about')}
          onClick={() => navigate({ name: 'about' })}
        >
          <div className="row__main">
            <span className="row__label">{t('about')}</span>
            <span className="row__hint">{t('personalUseNote')}</span>
          </div>
          <span className="row__go" aria-hidden="true">
            ›
          </span>
        </button>
        {([
          ['license', 'legalLicenseTitle', 'settingsLicenseHint'],
          ['policy', 'legalPolicyTitle', 'settingsPolicyHint'],
          ['copyright', 'legalCopyrightTitle', 'settingsCopyrightHint'],
        ] as const).map(([routeName, title, hint]) => (
          <button
            key={routeName}
            type="button"
            className="row row--link"
            aria-label={t(title)}
            onClick={() => navigate({ name: routeName })}
          >
            <div className="row__main">
              <span className="row__label">{t(title)}</span>
              <span className="row__hint">{t(hint)}</span>
            </div>
            <span className="row__go" aria-hidden="true">
              ›
            </span>
          </button>
        ))}
      </section>

      <p className="settings__meta">
        {t('versionLabel')}: {meta.contentVersion} · {t('generatedAtLabel')}:{' '}
        {formatNumber(formatDate(meta.generatedAt, language), language)}
      </p>
    </div>
  );
}
