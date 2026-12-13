import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { formatDate, formatNumber, localizedText } from '../core';
import { isoDate } from '../core/plan/plan';
import { fastBreak, fastRuns, fastsForScreen } from '../core/fasts/progress';
import { fastMarks, fastMonth, fastMonthSummary, nextMonth, previousMonth } from '../core/fasts/month';
import { compareLogged, countLogged, fastLogStreaks, isLogged, lastDays } from '../core/fasts/log';
import { fastLogToText } from '../core/fasts/exportLog';
import { getFastLog, mergeFastLogDays, subscribeFastLog, toggleFastLogDay } from '../core/fasts/logStore';
import { fastLogToJson, parseLogBackup } from '../core/fasts/backupLog';
import { buildLogPage } from '../core/fasts/logPage';
import { getFastGoals, setFastGoal, subscribeFastGoals } from '../core/fasts/goalStore';
import { goalFor, goalProgress } from '../core/fasts/goal';
import { fastYearMap, yearCovered } from '../core/fasts/year';
import type { FastRun } from '../core/fasts/progress';
import { daysLabel } from '../core/i18n/days';
import type { LiturgyDay } from '../core/liturgy';
import { loadLiturgyYear } from '../core/liturgy';
import { AppHeader } from '../components/AppHeader';
import { ProgressBar } from '../components/ProgressBar';
import { ShareIcon } from '../components/icons';
import { copyText, shareText } from '../platform/textShare';
import { readTextFile, saveBackupFile, saveBinaryFile } from '../platform/backupFile';
import { APP_VERSION_NAME } from '../core/version';
import { renderLogPdf } from '../platform/logPdf';
import { renderDayCard } from '../platform/dayCard';
import { shareImage } from '../platform/share';
import { useT } from '../hooks/useT';
import { goBack } from '../router';
import { useSettings } from '../state/AppState';

/**
 * الأصوام: الصوم الشغال دلوقتي (اليوم الكام من كام)، وبعده أقرب صومين جايين.
 * الأرقام كلها من تقويم التطبيق، ومفيش أي حاجة بتتبعت برّه.
 */
export function FastScreen() {
  const t = useT();
  const { language } = useSettings();
  const [today] = useState(() => new Date());
  const [calendar, setCalendar] = useState<LiturgyDay[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready'>('loading');
  const [shared, setShared] = useState<string | null>(null);
  const [sharedMonth, setSharedMonth] = useState(false);
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const logFileRef = useRef<HTMLInputElement | null>(null);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [dayShareStatus, setDayShareStatus] = useState<string | null>(null);
  const fastLog = useSyncExternalStore(subscribeFastLog, getFastLog, getFastLog);
  const fastGoals = useSyncExternalStore(subscribeFastGoals, getFastGoals, getFastGoals);
  const [monthView, setMonthView] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() + 1 };
  });

  // السنة الحالية الأول (عشان الشاشة تفتح بسرعة)، وبعدها سنتين في الخلفية:
  // واحدة عشان آخر ديسمبر يلاقي صوم يناير، وواحدة كمان عشان صوم الميلاد اللي
  // بيبدأ في نوفمبر وبيخلص في يناير اللي بعده يطلع بطوله الحقيقي.
  useEffect(() => {
    let alive = true;
    const year = today.getFullYear();
    const load = (y: number) =>
      loadLiturgyYear(y).then((days) => {
        if (!alive || !days) return;
        setCalendar((current) => [...current, ...days]);
      });
    loadLiturgyYear(year)
      .then((days) => {
        if (!alive) return;
        setCalendar(days ?? []);
        setStatus('ready');
        return load(year + 1).then(() => load(year + 2));
      })
      .catch(() => {
        if (alive) setStatus('ready');
      });
    return () => {
      alive = false;
    };
  }, [today]);

  // التقويم بيوصل على مرحلتين: سنة النهاردة الأول، وبعدها اللي بعدها. طول الصوم
  // مش معروف غير لما السنتين يوصلوا — قبل كده بنقول اليوم الكام بس، عشان ما
  // نكتبش طول صوم ناقص على الشاشة.
  const complete = calendar.length > 400;
  const horizon = calendar.length > 0 ? calendar[calendar.length - 1]!.d : null;
  // «أصوام السنة» = الصوم الشغال + كل صوم هيبدأ في الـ٣٦٥ يوم الجايين.
  // السنة التالتة بتتحمّل في الخلفية بس عشان صوم نوفمبر يطلع بطوله الحقيقي
  // (بيكمل لـيناير اللي بعده)، مش عشان نعرض أصوام السنتين الجايين.
  const allRuns = useMemo(
    () =>
      fastRuns(calendar, isoDate(today)).filter(
        (run) =>
          run.state === 'active' || (run.daysUntil !== null && run.daysUntil <= 365),
      ),
    [calendar, today],
  );
  // الخريطة وشبكة الشهر بياخدوا **كل** الصوامع (حتى اللي خلصت)، مش أصوام
  // السنة الجاية بس — وإلا أول السنة يطلع ناقص.
  const everyRun = useMemo(() => fastRuns(calendar, isoDate(today)), [calendar, today]);
  const marks = useMemo(() => fastMarks(calendar, everyRun), [calendar, everyRun]);
  // السجل الشخصي كـSet عشان الخريطة والشبكة يعلّموا الأيام اللي صاحبها سجّلها.
  const loggedDays = useMemo(() => new Set(fastLog.days), [fastLog]);
  const monthCells = useMemo(
    () => fastMonth(calendar, monthView.year, monthView.month, isoDate(today), marks, loggedDays),
    [calendar, monthView, today, marks, loggedDays],
  );
  const monthSummary = fastMonthSummary(monthCells);
  // مقارنة بالشهر اللي قبله: نفس الحساب، بس على الشهر السابق.
  const previousMonthView = previousMonth(monthView.year, monthView.month);
  const previousMonthCells = useMemo(
    () =>
      fastMonth(
        calendar,
        previousMonthView.year,
        previousMonthView.month,
        isoDate(today),
        marks,
        loggedDays,
      ),
    [calendar, previousMonthView.year, previousMonthView.month, today, marks, loggedDays],
  );
  const previousMonthLogged = fastMonthSummary(previousMonthCells).logged;
  const monthCompare = compareLogged(monthSummary.logged, previousMonthLogged);
  const previousMonthName = useMemo(
    () =>
      new Intl.DateTimeFormat(language === 'ar' ? 'ar-EG' : 'en-GB', { month: 'long' }).format(
        new Date(previousMonthView.year, previousMonthView.month - 1, 1),
      ),
    [previousMonthView, language],
  );
  const selectedLine = useMemo(() => {
    if (!selectedDay) return null;
    const mark = marks.get(selectedDay);
    const date = formatDate(selectedDay, language);
    if (mark?.seasonal) {
      const run = everyRun.find((item) => item.key === mark.seasonal);
      return t('fastsDaySeasonal', {
        date,
        fast: run ? localizedText(run.label, language) : mark.seasonal,
      });
    }
    if (mark?.weekly) return t('fastsDayWeekly', { date });
    if (mark?.feast) return t('fastsDayFeast', { date });
    return t('fastsDayFree', { date });
  }, [selectedDay, marks, everyRun, language, t]);
  const todayISO = isoDate(today);
  const selectedLoggable = Boolean(
    selectedDay && selectedDay <= todayISO && marks.get(selectedDay)?.seasonal,
  );
  const selectedLogged = selectedDay ? isLogged(fastLog, selectedDay) : false;
  const streaks = fastLogStreaks(fastLog, todayISO);
  // شريط آخر ٧ أيام: كل يوم بيتعلّم لو كان صوم، وبيتلوّن لو إنت سجلته.
  const week = lastDays(todayISO, 7).map((iso) => {
    const mark = marks.get(iso);
    return {
      iso,
      fast: Boolean(mark && (mark.seasonal || mark.weekly)),
      logged: isLogged(fastLog, iso),
      today: iso === todayISO,
      label: formatDate(iso, language),
    };
  });
  const weekLogged = week.filter((day) => day.logged).length;
  const activeRun = allRuns.find((run) => run.state === 'active') ?? null;
  const activeLogged = activeRun ? countLogged(fastLog, activeRun.start, todayISO) : 0;
  const monthName = useMemo(
    () =>
      new Intl.DateTimeFormat(language === 'ar' ? 'ar-EG' : 'en-GB', {
        month: 'long',
        year: 'numeric',
      }).format(new Date(monthView.year, monthView.month - 1, 1)),
    [monthView, language],
  );
  const yearMap = useMemo(() => {
    const year = today.getFullYear();
    if (!yearCovered(calendar, year)) return null;
    return fastYearMap(calendar, year, isoDate(today), marks, loggedDays);
  }, [calendar, today, marks, loggedDays]);
  const monthShort = useMemo(() => {
    const format = new Intl.DateTimeFormat(language === 'ar' ? 'ar-EG' : 'en-GB', { month: 'short' });
    return Array.from({ length: 12 }, (_, index) => format.format(new Date(2024, index, 1)));
  }, [language]);
  const weekdayInitials = useMemo(() => {
    const format = new Intl.DateTimeFormat(language === 'ar' ? 'ar-EG' : 'en-GB', { weekday: 'narrow' });
    // الأسبوع بيبدأ بالأحد زي الكنيسة.
    return Array.from({ length: 7 }, (_, index) => format.format(new Date(2024, 0, 7 + index)));
  }, [language]);

  const runs = useMemo(
    () => fastsForScreen(fastRuns(calendar, isoDate(today))),
    [calendar, today],
  );

  // مشاركة حالة الصوم: نص واحد بيطلع بلغة الواجهة، والمشاركة على الجهاز بس.
  const shareRun = async (run: FastRun) => {
    const name = localizedText(run.label, language);
    const parts = [name];
    if (run.dayNumber !== null) {
      parts.push(
        t('fastsDayOf', {
          n: formatNumber(run.dayNumber, language),
          total: formatNumber(run.days, language),
        }),
      );
      if (run.remaining !== null) parts.push(t('fastsLeft', { n: formatNumber(run.remaining, language) }));
    } else if (run.daysUntil !== null) {
      parts.push(t('fastsStartsIn', { n: formatNumber(run.daysUntil, language) }));
    }
    const breakDay = fastBreak(calendar, run);
    if (breakDay) {
      parts.push(`${t('fastsBreakLabel')} ${localizedText(breakDay.label, language)} ${formatDate(breakDay.date, language)}`);
    }
    const text = parts.join(' · ');
    const result = await shareText(text, t('fastsTitle'));
    if (result === 'unsupported' || result === 'failed') {
      const copied = await copyText(text);
      if (copied) setShared(run.start);
    }
  };

  // مشاركة يوم واحد كصورة: التاريخ وحالته، بنفس هوية التطبيق.
  const shareDayCard = async () => {
    if (!selectedDay) return;
    setDayShareStatus(t('fastsDayCardWorking'));
    try {
      const mark = marks.get(selectedDay);
      const fasting = Boolean(mark && (mark.seasonal || mark.weekly));
      const run = mark?.seasonal ? everyRun.find((item) => item.key === mark.seasonal) : null;
      const detail = mark?.seasonal
        ? run
          ? localizedText(run.label, language)
          : mark.seasonal
        : mark?.weekly
          ? t('fastsDayCardWeekly')
          : mark?.feast
            ? t('fastsDayCardFeast')
            : t('fastsDayCardNoFast');
      const weekday = new Intl.DateTimeFormat(language === 'ar' ? 'ar-EG' : 'en-GB', {
        weekday: 'long',
      }).format(new Date(selectedDay));
      const blob = await renderDayCard({
        date: formatDate(selectedDay, language),
        weekday,
        title: fasting ? t('fastsDayCardFast') : t('fastsDayCardFree'),
        detail,
        logged: isLogged(fastLog, selectedDay),
        loggedLabel: t('fastsDayCardLogged'),
        header: t('fastsDayCardHeader'),
        appName: t('fastsPdfFooter'),
        language,
      });
      const result = await shareImage(blob, `agpeya-day-${selectedDay}.png`, t('fastsDayCardHeader'));
      setDayShareStatus(result === 'failed' ? t('fastsDayCardFailed') : t('fastsDayCardDone'));
    } catch {
      setDayShareStatus(t('fastsDayCardFailed'));
    }
  };

  // تصدير السجل كملف نصي مقروء — نفس طريقة تصدير الملاحظات.
  const exportLog = async () => {
    setExportStatus(null);
    if (fastLog.days.length === 0) {
      setExportStatus(t('fastsExportLogEmpty'));
      return;
    }
    try {
      const text = fastLogToText(fastLog, {
        language,
        marks,
        today: todayISO,
        monthName: (year, month) =>
          new Intl.DateTimeFormat(language === 'ar' ? 'ar-EG' : 'en-GB', { month: 'long' }).format(
            new Date(year, month - 1, 1),
          ),
      });
      const result = await saveBackupFile(text, `agpeya-fasting-${todayISO}.txt`, t('fastsExportLogTitle'));
      if (result === 'failed') setExportStatus(t('fastsExportLogFailed'));
      else if (result !== 'cancelled') {
        setExportStatus(t('fastsExportLogDone', { n: formatNumber(fastLog.days.length, language) }));
      }
    } catch {
      setExportStatus(t('fastsExportLogFailed'));
    }
  };

  // نسخة احتياطية من السجل كـJSON: الملف بيتحفظ عند المستخدم نفسه، مفيش رفع لأي مكان.
  const backupLogJson = async () => {
    setExportStatus(null);
    if (fastLog.days.length === 0) {
      setExportStatus(t('fastsExportLogEmpty'));
      return;
    }
    try {
      const text = fastLogToJson(fastLog, { todayISO, appVersion: APP_VERSION_NAME });
      const result = await saveBackupFile(text, `agpeya-fastlog-${todayISO}.json`, t('fastsBackupTitle'));
      if (result === 'failed') setExportStatus(t('fastsBackupFailed'));
      else if (result !== 'cancelled') {
        setExportStatus(t('fastsBackupDone', { n: formatNumber(fastLog.days.length, language) }));
      }
    } catch {
      setExportStatus(t('fastsBackupFailed'));
    }
  };

  // الاستعادة بتدمج: الأيام اللي عندك بتفضل، والجديد بس هو اللي بيتضاف.
  const restoreLogJson = async (file: File | undefined) => {
    if (!file) return;
    setExportStatus(null);
    try {
      const parsed = parseLogBackup(await readTextFile(file), todayISO);
      if (parsed.status === 'invalid') {
        setExportStatus(t('fastsRestoreFailed'));
        return;
      }
      if (parsed.status === 'empty') {
        setExportStatus(t('fastsRestoreEmpty'));
        return;
      }
      const added = mergeFastLogDays(parsed.days, todayISO);
      setExportStatus(
        added > 0
          ? t('fastsRestoreDone', { n: formatNumber(added, language) })
          : t('fastsRestoreNothing'),
      );
    } catch {
      setExportStatus(t('fastsRestoreFailed'));
    }
  };

  // تصدير السجل PDF: الرسم على canvas (بيشكّل العربي صح) وملف PDF على الجهاز.
  const exportLogPdf = async () => {
    setExportStatus(null);
    if (fastLog.days.length === 0) {
      setExportStatus(t('fastsExportLogEmpty'));
      return;
    }
    setExportStatus(t('fastsPdfWorking'));
    try {
      const page = buildLogPage(fastLog, {
        language,
        marks,
        today: todayISO,
        todayLabel: formatDate(todayISO, language),
        monthName: (year, month) =>
          new Intl.DateTimeFormat(language === 'ar' ? 'ar-EG' : 'en-GB', {
            month: 'long',
            year: 'numeric',
          }).format(new Date(year, month - 1, 1)),
        dayLabel: (iso) =>
          new Intl.DateTimeFormat(language === 'ar' ? 'ar-EG' : 'en-GB', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
          }).format(new Date(`${iso}T00:00:00`)),
        number: (value: number) => formatNumber(value, language),
      });
      const { base64, pages } = await renderLogPdf(page, {
        language,
        footer: t('fastsPdfFooter'),
        number: (value: number) => formatNumber(value, language),
      });
      const result = await saveBinaryFile(base64, `agpeya-fasting-${todayISO}.pdf`, t('fastsPdfTitle'));
      if (result === 'failed') setExportStatus(t('fastsPdfFailed'));
      else if (result !== 'cancelled') {
        setExportStatus(
          t('fastsPdfDone', {
            n: formatNumber(fastLog.days.length, language),
            pages: formatNumber(pages, language),
          }),
        );
      } else {
        setExportStatus(null);
      }
    } catch {
      setExportStatus(t('fastsPdfFailed'));
    }
  };

  return (
    <div className="screen screen--fasts">
      <AppHeader title={t('fastsTitle')} onBack={goBack} backLabel={t('a11yBack')} />
      <p className="favorites__lead">{t('fastsLead')}</p>

      {status === 'loading' ? <p className="today__pending">{t('fastsLoading')}</p> : null}

      {status === 'ready' && runs.length === 0 ? (
        <p className="today__pending">{t('fastsEmpty')}</p>
      ) : null}

      {runs.map((run) => {
        const active = run.state === 'active';
        const breakDay = fastBreak(calendar, run);
        const ratio = active && run.dayNumber !== null ? run.dayNumber / run.days : 0;
        return (
          <section className="fasts__card" key={`${run.key}-${run.start}`}>
            <div className="fasts__head">
              <h2 className="fasts__name">{localizedText(run.label, language)}</h2>
              <p className="fasts__badge">
                {active
                  ? complete
                    ? t('fastsDayOf', {
                        n: formatNumber(run.dayNumber ?? 0, language),
                        total: formatNumber(run.days, language),
                      })
                    : t('fastsDayOnly', { n: formatNumber(run.dayNumber ?? 0, language) })
                  : t('fastsStartsIn', { n: formatNumber(run.daysUntil ?? 0, language) })}
              </p>
            </div>

            {active && complete ? (
              <>
                <ProgressBar value={ratio} className="progress--hairline" label={t('fastsProgress')} />
                <p className="fasts__left">
                  {t('fastsLeft', { n: formatNumber(run.remaining ?? 0, language) })}
                </p>
                <p className="fasts__break">
                  <span className="fasts__break-label">{t('fastsStartedLabel')}</span>
                  {formatDate(run.start, language)}
                </p>
                {breakDay ? (
                  <p className="fasts__break">
                    <span className="fasts__break-label">{t('fastsBreakLabel')}</span>
                    {localizedText(breakDay.label, language)} · {formatDate(breakDay.date, language)}
                  </p>
                ) : null}
                {activeLogged > 0 ? (
                  <p className="fasts__break fasts__break--log">
                    {t('fastsLoggedCount', {
                      done: formatNumber(activeLogged, language),
                      total: formatNumber(run.dayNumber ?? run.days, language),
                    })}
                  </p>
                ) : null}
                {(() => {
                  const target = goalFor(fastGoals, run.start);
                  if (target === null) {
                    return (
                      <button
                        type="button"
                        className="fasts__goal-set"
                        onClick={() => setFastGoal(run.start, Math.max(1, Math.round(run.days / 2)), run.days)}
                      >
                        {t('fastsGoalSet')}
                      </button>
                    );
                  }
                  const progress = goalProgress(target, activeLogged);
                  return (
                    <div className="fasts__goal">
                      <p className="fasts__goal-line">
                        {progress.done
                          ? t('fastsGoalDone', { days: daysLabel(progress.target, language, t) })
                          : t('fastsGoalLine', {
                              done: formatNumber(progress.logged, language),
                              days: daysLabel(progress.target, language, t),
                            })}
                      </p>
                      <ProgressBar
                        value={progress.ratio}
                        className="progress--hairline fasts__goal-bar"
                        label={t('fastsGoalLabel')}
                      />
                      <div className="fasts__goal-actions">
                        <button
                          type="button"
                          className="fasts__goal-step"
                          aria-label={t('fastsGoalLess')}
                          onClick={() => setFastGoal(run.start, progress.target - 1, run.days)}
                        >
                          −
                        </button>
                        <span className="fasts__goal-target">{formatNumber(progress.target, language)}</span>
                        <button
                          type="button"
                          className="fasts__goal-step"
                          aria-label={t('fastsGoalMore')}
                          onClick={() => setFastGoal(run.start, progress.target + 1, run.days)}
                        >
                          +
                        </button>
                      </div>
                    </div>
                  );
                })()}
              </>
            ) : active ? (
              <p className="fasts__left">{t('fastsLoading')}</p>
            ) : (
              <>
                <p className="fasts__left">
                  {run.start === run.end
                    ? formatDate(run.start, language)
                    : t('fastsDates', {
                        from: formatDate(run.start, language),
                        to: formatDate(run.end, language),
                      })}
                </p>
                {breakDay ? (
                  <p className="fasts__break">
                    <span className="fasts__break-label">{t('fastsBreakLabel')}</span>
                    {localizedText(breakDay.label, language)} · {formatDate(breakDay.date, language)}
                  </p>
                ) : null}
              </>
            )}
            <button
              type="button"
              className="fasts__share"
              onClick={() => void shareRun(run)}
              aria-label={t('fastsShare')}
            >
              <ShareIcon size={15} />
              <span>{shared === run.start ? t('fastsCopied') : t('fastsShare')}</span>
            </button>
          </section>
        );
      })}

      {complete ? (
        <section className="fasts__week">
          <div className="fasts__week-head">
            <h2 className="fasts__week-title">{t('fastsWeekTitle')}</h2>
            <span className="fasts__week-count">
              {weekLogged > 0
                ? t('fastsWeekCount', {
                    n: formatNumber(weekLogged, language),
                    total: formatNumber(week.length, language),
                  })
                : t('fastsWeekNone')}
            </span>
          </div>
          <div className="fasts__week-dots" role="list">
            {week.map((day) => (
              <span
                role="listitem"
                key={`wd-${day.iso}`}
                title={day.label}
                aria-label={`${day.label}${day.logged ? ' ✓' : ''}`}
                className={[
                  'fasts__week-dot',
                  day.fast ? 'fasts__week-dot--fast' : '',
                  day.logged ? 'fasts__week-dot--logged' : '',
                  day.today ? 'fasts__week-dot--today' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
              />
            ))}
          </div>
        </section>
      ) : null}

      {complete ? (
        <section className="fasts__month">
          <div className="fasts__month-head">
            <button
              type="button"
              className="fasts__month-nav"
              onClick={() => setMonthView(nextMonth(monthView.year, monthView.month))}
              aria-label={t('fastsNextMonth')}
            >
              ‹
            </button>
            <h2 className="fasts__month-title">{monthName}</h2>
            <button
              type="button"
              className="fasts__month-nav"
              onClick={() => setMonthView(previousMonth(monthView.year, monthView.month))}
              aria-label={t('fastsPrevMonth')}
            >
              ›
            </button>
          </div>
          <div className="fasts__month-grid" role="grid">
            {weekdayInitials.map((initial, index) => (
              <span className="fasts__month-weekday" key={`wd-${index}`}>
                {initial}
              </span>
            ))}
            {monthCells.map((cell, index) =>
              cell.day === null ? (
                <span className="fasts__month-cell fasts__month-cell--empty" key={`e-${index}`} />
              ) : (
                <button
                  type="button"
                  className={[
                    'fasts__month-cell',
                    cell.fast ? 'fasts__month-cell--fast' : '',
                    cell.today ? 'fasts__month-cell--today' : '',
                    cell.logged ? 'fasts__month-cell--logged' : '',
                    selectedDay === cell.date ? 'fasts__month-cell--picked' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  key={cell.date}
                  onClick={() => setSelectedDay(cell.date)}
                >
                  {formatNumber(cell.day, language)}
                </button>
              ),
            )}
          </div>
          {selectedLine ? <p className="fasts__month-day">{selectedLine}</p> : null}
          {selectedDay ? (
            <div className="fasts__day-actions">
              {selectedLoggable ? (
                <button
                  type="button"
                  className="fasts__log-toggle"
                  onClick={() => selectedDay && toggleFastLogDay(selectedDay, todayISO)}
                >
                  {selectedLogged ? t('fastsUnmarkDay') : t('fastsMarkDay')}
                </button>
              ) : null}
              <button
                type="button"
                className="fasts__log-toggle fasts__day-share"
                onClick={() => void shareDayCard()}
              >
                <ShareIcon size={15} />
                <span>{t('fastsDayCardShare')}</span>
              </button>
            </div>
          ) : null}
          {dayShareStatus ? <p className="fasts__export-status">{dayShareStatus}</p> : null}
          <p className="fasts__month-note">
            {t('fastsMonthSummary', {
              fast: formatNumber(monthSummary.fast, language),
              seasonal: formatNumber(monthSummary.seasonal, language),
            })}
          </p>
          {monthSummary.logged > 0 ? (
            <p className="fasts__month-logged">
              {t('fastsMonthLogged', {
                n: formatNumber(monthSummary.logged, language),
                fast: formatNumber(monthSummary.fast, language),
              })}
            </p>
          ) : null}
          {monthCompare.dir !== 'same' || monthSummary.logged > 0 ? (
            <p className="fasts__month-compare">
              {monthCompare.dir === 'up'
                ? t('fastsMonthCompareUp', {
                    month: previousMonthName,
                    n: formatNumber(monthCompare.delta, language),
                  })
                : monthCompare.dir === 'down'
                  ? t('fastsMonthCompareDown', {
                      month: previousMonthName,
                      n: formatNumber(-monthCompare.delta, language),
                    })
                  : t('fastsMonthCompareSame', { month: previousMonthName })}
            </p>
          ) : null}
          <div className="fasts__month-actions">
          <button
            type="button"
            className="fasts__share fasts__month-share"
            onClick={() => {
              const text =
                monthSummary.logged > 0
                  ? `${monthName} · ${t('fastsMonthShare', {
                      n: formatNumber(monthSummary.logged, language),
                      fast: formatNumber(monthSummary.fast, language),
                    })}`
                  : `${monthName} · ${t('fastsMonthShareEmpty', {
                      fast: formatNumber(monthSummary.fast, language),
                      seasonal: formatNumber(monthSummary.seasonal, language),
                    })}`;
              void shareText(text, t('fastsTitle')).then(async (result) => {
                if (result === 'unsupported' || result === 'failed') {
                  const copied = await copyText(text);
                  if (copied) setSharedMonth(true);
                }
              });
            }}
            aria-label={t('fastsShare')}
          >
            <ShareIcon size={15} />
            <span>{sharedMonth ? t('fastsCopied') : t('fastsShare')}</span>
          </button>
          <button type="button" className="fasts__export" onClick={() => void exportLog()}>
            {t('fastsExportLog')}
          </button>
          <button type="button" className="fasts__export" onClick={() => void backupLogJson()}>
            {t('fastsBackupJson')}
          </button>
          <button type="button" className="fasts__export" onClick={() => void exportLogPdf()}>
            {t('fastsPdf')}
          </button>
          <button type="button" className="fasts__export" onClick={() => logFileRef.current?.click()}>
            {t('fastsRestore')}
          </button>
          </div>
          <input
            ref={logFileRef}
            className="fasts__file"
            type="file"
            accept="application/json,.json"
            aria-label={t('fastsRestore')}
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = '';
              void restoreLogJson(file);
            }}
          />
          {exportStatus ? <p className="fasts__export-status">{exportStatus}</p> : null}
        </section>
      ) : null}

      {complete && yearMap ? (
        <section className="fasts__year">
          <div className="fasts__year-head">
            <h2 className="fasts__year-title">
              {t('fastsYearTitle', { year: formatNumber(yearMap.year, language) })}
            </h2>
            <span className="fasts__year-legend">{t('fastsYearLegend')}</span>
          </div>
          <div className="fasts__year-grid">
            {yearMap.months.map((month) => (
              <button
                type="button"
                className={[
                  'fasts__year-month',
                  month.seasonal ? 'fasts__year-month--seasonal' : '',
                  month.current ? 'fasts__year-month--current' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                key={`ym-${month.month}`}
                onClick={() => setMonthView({ year: month.year, month: month.month })}
                aria-label={monthShort[month.month - 1]}
              >
                <span className="fasts__year-label">{monthShort[month.month - 1]}</span>
                <div className="fasts__year-cells">
                  {month.cells.map((cell, index) =>
                    cell.day === null ? (
                      <span className="fasts__year-cell fasts__year-cell--empty" key={`ye-${index}`} />
                    ) : (
                      <span
                        className={[
                          'fasts__year-cell',
                          cell.fast ? 'fasts__year-cell--fast' : '',
                          cell.logged && cell.fast ? 'fasts__year-cell--logged' : '',
                          cell.today ? 'fasts__year-cell--today' : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                        key={cell.date}
                      />
                    ),
                  )}
                </div>
              </button>
            ))}
          </div>
          <p className="fasts__month-note">
            {t('fastsYearSummary', {
              fast: formatNumber(yearMap.summary.fast, language),
              seasonal: formatNumber(yearMap.summary.seasonal, language),
              months: formatNumber(yearMap.seasonalMonths, language),
            })}
          </p>
          {yearMap.summary.logged > 0 ? (
            <p className="fasts__year-logged">
              {t('fastsYearLogged', {
                n: formatNumber(yearMap.summary.logged, language),
                fast: formatNumber(yearMap.summary.fast, language),
                year: formatNumber(yearMap.year, language),
              })}
            </p>
          ) : null}
          {streaks.longest > 0 ? (
            <p className="fasts__year-streak">
              {t('fastsStreakLongest', { n: formatNumber(streaks.longest, language) })}
              {streaks.current > 0
                ? ` · ${t('fastsStreakCurrent', { n: formatNumber(streaks.current, language) })}`
                : ''}
            </p>
          ) : null}
        </section>
      ) : null}

      {complete && allRuns.length > 0 ? (
        <section className="fasts__all">
          <h2 className="fasts__all-title">{t('fastsAllTitle')}</h2>
          <ul className="fasts__all-list">
            {allRuns.map((run) => {
              const name = localizedText(run.label, language);
              const repeated = allRuns.filter((other) => localizedText(other.label, language) === name).length > 1;
              const startYear = formatNumber(Number(run.start.slice(0, 4)), language);
              // لو الصوم بيكمل بعد آخر يوم في التقويم المحمّل، الطول مش معروف —
              // ما نكتبش رقم ناقص، نقول إنه بيكمل.
              const beyond = horizon !== null && run.end >= horizon;
              return (
                <li className="fasts__all-row" key={`${run.key}-${run.start}`}>
                  <span className="fasts__all-name">
                    {repeated ? `${name} ${startYear}` : name}
                  </span>
                  <span className="fasts__all-meta">
                    {beyond
                      ? `${formatDate(run.start, language)} — ${t('fastsContinues')}`
                      : run.start === run.end
                        ? formatDate(run.start, language)
                        : `${formatDate(run.start, language)} — ${formatDate(run.end, language)}`}
                  </span>
                  <span className="fasts__all-days">
                    {beyond ? '' : daysLabel(run.days, language, t)}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      <p className="fasts__note">{t('fastsNote')}</p>
    </div>
  );
}
