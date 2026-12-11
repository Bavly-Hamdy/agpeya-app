import { useState } from 'react';
import { formatDate, meta } from '../core';
import { AppHeader } from '../components/AppHeader';
import { IconButton } from '../components/IconButton';
import { Segmented } from '../components/Segmented';
import { InfoIcon } from '../components/icons';
import { FontStepper } from '../components/FontStepper';
import { useT } from '../hooks/useT';
import { navigate } from '../router';
import { useReadingActions, useSettings, useSettingsActions } from '../state/AppState';

export function SettingsScreen() {
  const t = useT();
  const { language, themeMode, fontStep } = useSettings();
  const { setLanguage, setThemeMode, increaseFontStep, decreaseFontStep } = useSettingsActions();
  const { clear } = useReadingActions();
  const [confirming, setConfirming] = useState(false);
  const [cleared, setCleared] = useState(false);

  return (
    <div className="screen screen--settings">
      <AppHeader
        onBack={() => navigate({ name: 'home' })}
        backLabel={t('a11yBack')}
        title={t('settings')}
        actions={
          <IconButton label={t('a11yAbout')} onClick={() => navigate({ name: 'about' })}>
            <InfoIcon />
          </IconButton>
        }
      />

      <div className="card">
        <div className="setting-row setting-row--stacked">
          <div>
            <p className="setting-row__label">{t('language')}</p>
            <p className="setting-row__hint">{t('a11yLanguage')}</p>
          </div>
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

      <div className="card">
        <div className="setting-row setting-row--stacked">
          <div>
            <p className="setting-row__label">{t('appearance')}</p>
          </div>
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

      <div className="card">
        <div className="setting-row">
          <div>
            <p className="setting-row__label">{t('fontSize')}</p>
            <p className="setting-row__hint">{t('fontSizeHint')}</p>
          </div>
          <FontStepper
            boxed
            fontStep={fontStep}
            onDecrease={decreaseFontStep}
            onIncrease={increaseFontStep}
            decreaseLabel={t('a11yDecreaseFont')}
            increaseLabel={t('a11yIncreaseFont')}
          />
        </div>
        <p className="settings__preview" lang={language}>
          {t('sampleText')}
        </p>
      </div>

      <div className="card">
        <div className="setting-row">
          <div>
            <p className="setting-row__label">{t('readingProgressTitle')}</p>
            <p className="setting-row__hint">{t('readingProgressBody')}</p>
          </div>
          <button
            type="button"
            className="btn btn--danger"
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
      </div>

      <div className="card">
        <button type="button" className="setting-row setting-row--link" onClick={() => navigate({ name: 'about' })}>
          <div>
            <p className="setting-row__label">{t('about')}</p>
            <p className="setting-row__hint">{t('personalUseNote')}</p>
          </div>
          <span aria-hidden="true">›</span>
        </button>
      </div>

      <p className="settings__meta">
        {t('versionLabel')}: {meta.contentVersion} · {t('generatedAtLabel')}: {formatDate(meta.generatedAt, language)}
      </p>
    </div>
  );
}
