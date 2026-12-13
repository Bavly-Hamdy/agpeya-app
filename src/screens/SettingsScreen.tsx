import { useEffect, useRef, useState } from 'react';
import { clockMinutes, displayDigits, formatDate, formatNumber, hours, localizedText, meta } from '../core';
import { APP_VERSION_CODE, APP_VERSION_NAME } from '../core/version';
import { applyBackup, BACKUP_RESULT_KEY, createBackup, parseBackup, readBackupKeys, summarise } from '../core/backup/backup';
import { notesToText } from '../core/marks/exportNotes';
import type { ImportMode, ParsedBackup } from '../core/backup/backup';
import { browserStorage } from '../platform/storage';
import { readTextFile, saveBackupFile } from '../platform/backupFile';
import { AppHeader } from '../components/AppHeader';
import { CrossDivider } from '../components/CrossDivider';
import { IconButton } from '../components/IconButton';
import { Segmented } from '../components/Segmented';
import { InfoIcon } from '../components/icons';
import { FontStepper } from '../components/FontStepper';
import { VerseCardPreview } from '../components/VerseCardPreview';
import { Toggle } from '../components/Toggle';
import { SyncSection } from '../components/SyncSection';
import { useT } from '../hooks/useT';
import { navigate, goBack } from '../router';
import { useMarks, useReadingActions, useSettings, useSettingsActions } from '../state/AppState';
import type { HourReminderOffset } from '../core';
import type { ReminderStatus } from '../platform/notifications';
import { requestRemindersPermission, sendTestNotification } from '../platform/notifications';
import { remove, savedFiles } from '../platform/audio';
import { formatBytes, hourIdForFile } from '../core/audio/catalog';

/** خطوط نص الصلاة: كل اسم بيتكتب بخطه عشان القارئ يشوف الفرق قبل ما يختار. */
const FONT_OPTIONS = [
  { id: 'amiri', label: 'fontAmiri', face: 'amiri', group: 'traditional' },
  { id: 'naskh', label: 'fontNaskh', face: 'naskh', group: 'traditional' },
  { id: 'scheherazade', label: 'fontScheherazade', face: 'scheherazade', group: 'traditional' },
  { id: 'lateef', label: 'fontLateef', face: 'lateef', group: 'traditional' },
  { id: 'plex', label: 'fontPlex', face: 'plex', group: 'modern' },
  { id: 'almarai', label: 'fontAlmarai', face: 'almarai', group: 'modern' },
  { id: 'tajawal', label: 'fontTajawal', face: 'tajawal', group: 'modern' },
  { id: 'readex', label: 'fontReadex', face: 'readex', group: 'modern' },
  { id: 'messiri', label: 'fontMessiri', face: 'messiri', group: 'modern' },
  { id: 'alexandria', label: 'fontAlexandria', face: 'alexandria', group: 'modern' },
  { id: 'cairo', label: 'fontCairo', face: 'cairo', group: 'modern' },
] as const;

/** قسمين في قائمة الخطوط: خطوط الصلاة التقليدية، والخطوط الحديثة. */
const FONT_GROUPS = [
  { id: 'traditional', label: 'fontsTraditional' },
  { id: 'modern', label: 'fontsModern' },
] as const;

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
  const {
    language,
    themeMode,
    fontStep,
    headingStep,
    hourNudge,
    fastNudge,
    verseTime,
    hourReminders,
    hourReminderOffset,
    hourReminderMuted,
    keepAwake,
    cardStyle,
    readingFont,
    sectionNumerals,
  } = useSettings();
  const {
    setLanguage,
    setThemeMode,
    increaseFontStep,
    decreaseFontStep,
    setHeadingStep,
    setHourNudge,
    setFastNudge,
    setVerseTime,
    setKeepAwake,
    setHourReminders,
    setHourReminderOffset,
    setCardStyle,
    toggleHourReminder,
    setReadingFont,
    setSectionNumerals,
  } = useSettingsActions();
  // تذكير واحد لكل موعد: خدمات نصف الليل التلاتة نفس الموعد، فتذكير واحد يكفي.
  const reminderMinutes = new Set<number>();
  const timedHours = hours.filter((hour) => {
    const minutes = clockMinutes(hour.time);
    if (minutes === null || reminderMinutes.has(minutes)) return false;
    reminderMinutes.add(minutes);
    return true;
  });
  const activeHourCount = timedHours.filter((hour) => !hourReminderMuted.includes(hour.id)).length;
  const { clear } = useReadingActions();
  const marks = useMarks();
  const [notesStatus, setNotesStatus] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  // الصوت المحفوظ على الجهاز: بيتقرأ عند فتح الإعدادات وبيتحدّث بعد أي مسح.
  const [audioFiles, setAudioFiles] = useState<{ file: string; bytes: number }[]>([]);
  useEffect(() => {
    void savedFiles().then(setAudioFiles);
  }, []);

  const [permissionNote, setPermissionNote] = useState<string | null>(null);
  const [cleared, setCleared] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [backupStatus, setBackupStatus] = useState<string | null>(null);
  const [pendingImport, setPendingImport] = useState<Extract<ParsedBackup, { status: 'ok' }> | null>(null);

  const exportBackup = async () => {
    setBackupStatus(null);
    try {
      const { text, summary } = await createBackup(browserStorage, APP_VERSION_NAME, APP_VERSION_CODE);
      const stamp = new Date().toISOString().slice(0, 10);
      const result = await saveBackupFile(text, `agpeya-backup-${stamp}.json`, t('backupTitle'));
      if (result === 'failed') setBackupStatus(t('backupExportFailed'));
      else if (result !== 'cancelled') {
        setBackupStatus(
          t('backupExported', { n: formatNumber(summary.marks, language), notes: formatNumber(summary.notes, language) }),
        );
      }
    } catch {
      setBackupStatus(t('backupExportFailed'));
    }
  };

  const exportNotes = async () => {
    setNotesStatus(null);
    try {
      const withNotes = marks.filter((mark) => mark.note && mark.note.trim().length > 0);
      if (withNotes.length === 0) {
        setNotesStatus(t('notesExportEmpty'));
        return;
      }
      const text = notesToText(marks, {
        language,
        hourName: (id) => {
          const hour = hours.find((item) => item.id === id);
          return hour ? localizedText(hour.name, language) : id;
        },
        today: new Date().toISOString().slice(0, 10),
      });
      const stamp = new Date().toISOString().slice(0, 10);
      const result = await saveBackupFile(text, `agpeya-notes-${stamp}.txt`, t('notesExportTitle'));
      if (result === 'failed') setNotesStatus(t('notesExportFailed'));
      else if (result !== 'cancelled') setNotesStatus(t('notesExportDone', { n: formatNumber(withNotes.length, language) }));
    } catch {
      setNotesStatus(t('notesExportFailed'));
    }
  };

  const pickBackup = async (file: File | undefined) => {
    if (!file) return;
    setBackupStatus(null);
    try {
      const text = await readTextFile(file);
      const parsed = parseBackup(text);
      if (parsed.status !== 'ok') {
        setBackupStatus(t('backupImportFailed'));
        return;
      }
      setPendingImport(parsed);
    } catch {
      setBackupStatus(t('backupImportFailed'));
    }
  };

  const runImport = async (mode: ImportMode) => {
    if (!pendingImport) return;
    await applyBackup(browserStorage, pendingImport.keys, mode);
    const summary = summarise(await readBackupKeys(browserStorage));
    setPendingImport(null);
    // إعادة تحميل كاملة: كل المخازن بتقرأ من جديد، فمفيش حالة قديمة فاضلة.
    // النتيجة بتتكتب في sessionStorage عشان تظهر بعد التحميل في نفس مكان الرسائل.
    try {
      window.sessionStorage.setItem(
        BACKUP_RESULT_KEY,
        JSON.stringify({ mode, marks: summary.marks, notes: summary.notes }),
      );
    } catch {
      // لو التخزين مقفول، بنكمل عادي من غير رسالة بعد التحميل.
    }
    window.location.reload();
  };

  // رسالة الاستيراد بتظهر بعد إعادة التحميل، لأن الاستيراد بيحمّل التطبيق من جديد.
  useEffect(() => {
    let raw: string | null = null;
    try {
      raw = window.sessionStorage.getItem(BACKUP_RESULT_KEY);
      if (raw) window.sessionStorage.removeItem(BACKUP_RESULT_KEY);
    } catch {
      return;
    }
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw) as { mode?: string; marks?: number; notes?: number };
      const n = formatNumber(Number(parsed.marks ?? 0), language);
      const notes = formatNumber(Number(parsed.notes ?? 0), language);
      setBackupStatus(
        t(parsed.mode === 'merge' ? 'backupImportedMerge' : 'backupImportedReplace', { n, notes }),
      );
    } catch {
      // نتيجة تالفة: مفيش رسالة، والباقي شغال.
    }
  }, [language, t]);

  return (
    <div className="screen screen--settings">
      <AppHeader
        onBack={goBack}
        backLabel={t('a11yBack')}
        title={t('settings')}
        actions={
          <IconButton label={t('a11yAbout')} onClick={() => navigate({ name: 'about' })}>
            <InfoIcon size={16} />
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
        <div className="row">
          <div className="row__main">
            <span className="row__label">{t('headingSizeLabel')}</span>
            <span className="row__hint">{t('headingSizeHint')}</span>
          </div>
          <div className="row__control">
            <Segmented
              options={[
                { value: '0', label: t('headingSmaller') },
                { value: '1', label: t('headingNormal') },
                { value: '2', label: t('headingLarger') },
              ]}
              value={String(headingStep)}
              onChange={(value) => setHeadingStep(Number(value))}
              ariaLabel={t('a11yHeadingSize')}
            />
          </div>
        </div>
        <div className="row">
          <div className="row__main">
            <span className="row__label">{t('hourNudgeLabel')}</span>
            <span className="row__hint">{t('hourNudgeHint')}</span>
          </div>
          <div className="row__control">
            <Toggle checked={hourNudge} onChange={setHourNudge} label={t('hourNudgeLabel')} />
          </div>
        </div>
        <div className="row">
          <div className="row__main">
            <span className="row__label">{t('fastNudgeLabel')}</span>
            <span className="row__hint">{t('fastNudgeHint')}</span>
          </div>
          <div className="row__control">
            <Toggle checked={fastNudge} onChange={setFastNudge} label={t('fastNudgeLabel')} />
          </div>
        </div>
        <div className="row">
          <div className="row__main">
            <span className="row__label">{t('keepAwakeToggle')}</span>
            <span className="row__hint">{t('keepAwakeHint')}</span>
          </div>
          <div className="row__control">
            <Toggle checked={keepAwake} onChange={setKeepAwake} label={t('keepAwakeToggle')} />
          </div>
        </div>
      </section>

      <section className="group">
        <span className="group__label">{t('typeGroup')}</span>
        <div className="row">
          <div className="row__main">
            <span className="row__label">{t('readingFont')}</span>
            <span className="row__hint">{t('readingFontHint')}</span>
          </div>
        </div>
        <div className="font-list" role="radiogroup" aria-label={t('readingFont')}>
          {FONT_GROUPS.map((group) => (
            <div className="font-group" key={group.id}>
              <span className="font-group__label">{t(group.label)}</span>
              {FONT_OPTIONS.filter((option) => option.group === group.id).map((option) => {
                const selected = readingFont === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    className={selected ? 'font-opt is-active' : 'font-opt'}
                    onClick={() => setReadingFont(option.id)}
                  >
                    <span className={`font-opt__name font-face--${option.face}`}>{t(option.label)}</span>
                    <span className={`font-opt__sample font-face--${option.face}`}>يا رب ارحم</span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        <div className="row row--stacked">
          <div className="row__main">
            <span className="row__label">{t('numeralsTitle')}</span>
            <span className="row__hint">{t('numeralsHint')}</span>
          </div>
          <div className="row__control">
            <Segmented
              ariaLabel={t('numeralsTitle')}
              value={sectionNumerals}
              onChange={setSectionNumerals}
              options={[
                { value: 'coptic', label: t('numeralsCoptic') },
                { value: 'arabic', label: t('numeralsArabic') },
              ]}
            />
          </div>
        </div>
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
        <p className="row__hint settings__local-note">{t('notifLocalNote')}</p>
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
            <div className="row">
              <div className="row__main">
                <span className="row__label">{t('notifTestLabel')}</span>
                <span className="row__hint">{t('notifTestHint')}</span>
              </div>
              <div className="row__control">
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    void sendTestNotification({
                      title: t('hourReminderNotifTitle'),
                      body: t('notifTestBody'),
                    }).then((status) => setPermissionNote(t(status === 'denied' ? 'reminderPermissionDenied' : 'notifTestSent')));
                  }}
                >
                  {t('notifTestAction')}
                </button>
              </div>
            </div>
            {hourReminderStatus === 'denied' ? (
              <div className="row__hint">
                <p>{t('reminderPermissionDenied')}</p>
                <button
                  type="button"
                  className="link-btn link-btn--tap"
                  onClick={() => {
                    void requestRemindersPermission().then((granted) => {
                      setPermissionNote(t(granted ? 'reminderPermissionGranted' : 'reminderPermissionDenied'));
                    });
                  }}
                >
                  {t('reminderPermissionAction')}
                </button>
                {permissionNote ? <p>{permissionNote}</p> : null}
              </div>
            ) : null}
            {hourReminderStatus === 'inexact' ? <p className="row__hint">{t('verseNotifyInexact')}</p> : null}
            <p className="row__hint">{t('hourRemindersNote')}</p>
            <p className="row__hint">{t('verseNotifyMobileOnly')}</p>
          </>
        ) : null}
      </section>

      <SyncSection />

      <section className="group">
        <span className="group__label">{t('groupData')}</span>
        <div className="row row--stacked">
          <div className="row__main">
            <span className="row__label">{t('notesExportTitle')}</span>
            <span className="row__hint">{t('notesExportHint')}</span>
          </div>
          <div className="row__control backup__actions">
            <button type="button" className="btn" onClick={() => void exportNotes()}>
              {t('notesExportAction')}
            </button>
          </div>
          {notesStatus ? <p className="settings__status">{notesStatus}</p> : null}
        </div>
        <div className="row row--stacked">
          <div className="row__main">
            <span className="row__label">{t('backupTitle')}</span>
            <span className="row__hint">{t('backupHint')}</span>
          </div>
          <div className="row__control backup__actions">
            <button type="button" className="btn" onClick={() => void exportBackup()}>
              {t('backupExport')}
            </button>
            <button type="button" className="btn" onClick={() => fileRef.current?.click()}>
              {t('backupImport')}
            </button>
          </div>
          <input
            ref={fileRef}
            className="backup__input"
            type="file"
            accept="application/json,.json"
            aria-label={t('backupImport')}
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = '';
              void pickBackup(file);
            }}
          />
        </div>
        {backupStatus ? (
          <p className="row__hint" role="status">
            {backupStatus}
          </p>
        ) : null}
        {pendingImport ? (
          <div className="confirm" role="alertdialog" aria-label={t('backupImportConfirm')}>
            <p className="confirm__title">{t('backupImportConfirm')}</p>
            <p className="confirm__body">
              {t('backupImportConfirmBody', {
                n: formatNumber(pendingImport.summary.marks, language),
                notes: formatNumber(pendingImport.summary.notes, language),
                date: formatDate(pendingImport.exportedAt || new Date().toISOString(), language),
              })}
            </p>
            <div className="confirm__actions">
              <button type="button" className="btn btn--primary" onClick={() => void runImport('merge')}>
                {t('backupImportMerge')}
              </button>
              <button type="button" className="btn btn--danger" onClick={() => void runImport('replace')}>
                {t('backupImportReplace')}
              </button>
              <button type="button" className="btn" onClick={() => setPendingImport(null)}>
                {t('cancel')}
              </button>
            </div>
          </div>
        ) : null}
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
        <span className="group__label">{t('audioSettingsTitle')}</span>
        {audioFiles.length === 0 ? (
          <p className="row__hint">{t('audioSettingsEmpty')}</p>
        ) : (
          <>
            <div className="row">
              <div className="row__main">
                <span className="row__label">{t('audioSettingsUsed')}</span>
                <span className="row__hint">
                  {displayDigits(
                    formatBytes(audioFiles.reduce((sum, item) => sum + item.bytes, 0), language),
                    language,
                  )}
                </span>
              </div>
            </div>
            {audioFiles.map((item) => {
              const hourId = hourIdForFile(item.file);
              const hour = hourId ? hours.find((entry) => entry.id === hourId) : undefined;
              const hourLabel = hour ? hour.name[language] ?? hour.name.ar ?? item.file : item.file;
              return (
                <div className="row" key={item.file}>
                  <div className="row__main">
                    <span className="row__label">{hourLabel}</span>
                    <span className="row__hint">{displayDigits(formatBytes(item.bytes, language), language)}</span>
                  </div>
                  <button
                    type="button"
                    className="link-btn"
                    onClick={() => void remove(item.file).then(() => savedFiles().then(setAudioFiles))}
                  >
                    {t('audioRemove')}
                  </button>
                </div>
              );
            })}
            <button
              type="button"
              className="btn audio__cta"
              onClick={() =>
                void Promise.all(audioFiles.map((item) => remove(item.file))).then(() =>
                  savedFiles().then(setAudioFiles),
                )
              }
            >
              {t('audioDeleteAll')}
            </button>
          </>
        )}
        <p className="row__hint">{t('audioSettingsHint')}</p>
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
          ['data', 'legalDataTitle', 'settingsDataHint'],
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
        {t('appVersionLabel')}: {displayDigits(APP_VERSION_NAME, language)} ({formatNumber(APP_VERSION_CODE, language)}) ·{' '}
        {t('versionLabel')}: {displayDigits(meta.contentVersion, language)}
      </p>
    </div>
  );
}
