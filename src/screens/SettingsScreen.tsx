import { useState } from 'react';
import { clockMinutes, formatDate, formatNumber, hours, meta } from '../core';
import { AppHeader } from '../components/AppHeader';
import { CrossDivider } from '../components/CrossDivider';
import { IconButton } from '../components/IconButton';
import { Segmented } from '../components/Segmented';
import { InfoIcon } from '../components/icons';
import { FontStepper } from '../components/FontStepper';
import { VerseCardPreview } from '../components/VerseCardPreview';
import { Toggle } from '../components/Toggle';
import { useT } from '../hooks/useT';
import { navigate, goBack } from '../router';
import { useReadingActions, useSettings, useSettingsActions } from '../state/AppState';
import type { HourReminderOffset } from '../core';
import type { ReminderStatus } from '../platform/notifications';

/** أنماط كارت الآية بالترتيب اللي بتظهر بيه في الإعدادات. */
const CARD_STYLE_OPTIONS = [
  { id: 'a', name: 'cardStyleModern', desc: 'cardStyleModernHint' },
  { id: 'b', name: 'cardStyleIlluminated', desc: 'cardStyleIlluminatedHint' },
  { id: 'c', name: 'cardStylePattern', desc: 'cardStylePatternHint' },
] as const;

export function SettingsScreen({
  verseReminderStatus,
  hourReminderStatus,
}: {
  verseReminderStatus?: ReminderStatus | null;
  hourReminderStatus?: ReminderStatus | null;
}) {
  const t = useT();
  const { language, themeMode, fontStep, verseTime, hourReminders, hourReminderOffset, hourReminderMuted, cardStyle } =
    useSettings();
  const {
    setLanguage,
    setThemeMode,
    increaseFontStep,
    decreaseFontStep,
    setVerseTime,
    setHourReminders,
    setHourReminderOffset,
    setCardStyle,
    toggleHourReminder,
  } = useSettingsActions();
  const timedHours = hours.filter((hour) => clockMinutes(hour.time) !== null);
  const activeHourCount = timedHours.filter((hour) => !hourReminderMuted.includes(hour.id)).length;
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

      <CrossDivider />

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
          {verseTime ? t('verseNotifyOn', { time: verseTime }) : t('verseNotifyOff')}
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
        <p className="row__hint">{t('verseNotifyMobileOnly')}</p>
      </section>


      <section className="group">
        <span className="group__label">{t('cardStyleTitle')}</span>
        <p className="row__hint card-style__hint">{t('cardStyleHint')}</p>
        <div className="card-style" role="radiogroup" aria-label={t('cardStyleTitle')}>
          {CARD_STYLE_OPTIONS.map((option) => {
            const selected = cardStyle === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={selected}
                className={selected ? 'card-style__opt is-active' : 'card-style__opt'}
                onClick={() => setCardStyle(option.id)}
              >
                <span className={`card-style__swatch card-style__swatch--${option.id}`} aria-hidden="true" />
                <span className="card-style__text">
                  <span className="card-style__name">{t(option.name)}</span>
                  <span className="card-style__desc">{t(option.desc)}</span>
                </span>
              </button>
            );
          })}
        </div>
        <p className="settings__subhead">{t('cardStylePreview')}</p>
        <VerseCardPreview style={cardStyle} />
        <p className="row__hint">{t('cardStylePreviewHint')}</p>
      </section>

      <section className="group">
        <span className="group__label">{t('hourRemindersTitle')}</span>
        <div className="row">
          <div className="row__main">
            <span className="row__label">{t('hourRemindersToggle')}</span>
            <span className="row__hint">{t('hourRemindersHint')}</span>
          </div>
          <div className="row__control">
            <Toggle checked={hourReminders} onChange={setHourReminders} label={t('hourRemindersToggle')} />
          </div>
        </div>
        {hourReminders ? (
          <>
            <div className="row row--stacked">
              <div className="row__main">
                <span className="row__label">{t('hourRemindersOffset')}</span>
                <span className="row__hint">{t('hourRemindersOffsetHint')}</span>
              </div>
              <div className="row__control">
                <Segmented
                  ariaLabel={t('hourRemindersOffset')}
                  value={String(hourReminderOffset)}
                  onChange={(value) => setHourReminderOffset(Number(value) as HourReminderOffset)}
                  options={[
                    { value: '0', label: t('hourRemindersOffsetAt') },
                    { value: '5', label: t('hourRemindersOffset5') },
                    { value: '10', label: t('hourRemindersOffset10') },
                    { value: '15', label: t('hourRemindersOffset15') },
                  ]}
                />
              </div>
            </div>
            <p className="settings__subhead">
              {t('hourRemindersHours')}
              <span className="settings__subhead-hint">{t('hourRemindersHoursHint')}</span>
            </p>
            <div className="hour-reminders">
              {timedHours.map((hour) => {
                const on = !hourReminderMuted.includes(hour.id);
                return (
                  <div className={['hour-reminders__row', on ? 'is-on' : ''].filter(Boolean).join(' ')} key={hour.id}>
                    <div className="hour-reminders__main">
                      <span className="hour-reminders__name">{hour.name[language] ?? hour.name.ar}</span>
                      <span className="hour-reminders__time">{hour.time[language] ?? hour.time.ar}</span>
                    </div>
                    <Toggle
                      checked={on}
                      onChange={() => toggleHourReminder(hour.id)}
                      label={hour.name[language] ?? hour.name.ar ?? hour.id}
                    />
                  </div>
                );
              })}
            </div>
            {activeHourCount === 0 ? <p className="row__hint">{t('hourRemindersNone')}</p> : null}
            {hourReminderStatus === 'denied' ? <p className="row__hint">{t('planReminderDenied')}</p> : null}
            {hourReminderStatus === 'inexact' ? <p className="row__hint">{t('verseNotifyInexact')}</p> : null}
            <p className="row__hint">{t('hourRemindersNote')}</p>
            <p className="row__hint">{t('verseNotifyMobileOnly')}</p>
          </>
        ) : null}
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
