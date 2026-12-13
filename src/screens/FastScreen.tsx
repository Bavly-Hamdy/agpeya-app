import { useEffect, useMemo, useState } from 'react';
import { formatDate, formatNumber, localizedText } from '../core';
import { isoDate } from '../core/plan/plan';
import { fastBreak, fastRuns, fastsForScreen } from '../core/fasts/progress';
import { daysLabel } from '../core/i18n/days';
import type { LiturgyDay } from '../core/liturgy';
import { loadLiturgyYear } from '../core/liturgy';
import { AppHeader } from '../components/AppHeader';
import { ProgressBar } from '../components/ProgressBar';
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

  // السنة الحالية الأول (عشان الشاشة تفتح بسرعة)، وبعدها سنة كمان في الخلفية
  // عشان آخر ديسمبر يلاقي صوم يناير.
  useEffect(() => {
    let alive = true;
    const year = today.getFullYear();
    loadLiturgyYear(year)
      .then((days) => {
        if (!alive) return;
        setCalendar(days ?? []);
        setStatus('ready');
        return loadLiturgyYear(year + 1).then((next) => {
          if (!alive || !next) return;
          setCalendar((current) => [...current, ...next]);
        });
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
  const allRuns = useMemo(
    () => fastRuns(calendar, isoDate(today)).filter((run) => run.state !== 'past'),
    [calendar, today],
  );
  const runs = useMemo(
    () => fastsForScreen(fastRuns(calendar, isoDate(today))),
    [calendar, today],
  );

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
                {breakDay ? (
                  <p className="fasts__break">
                    <span className="fasts__break-label">{t('fastsBreakLabel')}</span>
                    {localizedText(breakDay.label, language)} · {formatDate(breakDay.date, language)}
                  </p>
                ) : null}
              </>
            ) : active ? (
              <p className="fasts__left">{t('fastsLoading')}</p>
            ) : (
              <p className="fasts__left">
                {run.start === run.end
                  ? formatDate(run.start, language)
                  : t('fastsDates', {
                      from: formatDate(run.start, language),
                      to: formatDate(run.end, language),
                    })}
              </p>
            )}
          </section>
        );
      })}

      {complete && allRuns.length > 0 ? (
        <section className="fasts__all">
          <h2 className="fasts__all-title">{t('fastsAllTitle')}</h2>
          <ul className="fasts__all-list">
            {allRuns.map((run) => (
              <li className="fasts__all-row" key={`${run.key}-${run.start}`}>
                <span className="fasts__all-name">{localizedText(run.label, language)}</span>
                <span className="fasts__all-meta">
                  {run.start === run.end
                    ? formatDate(run.start, language)
                    : `${formatDate(run.start, language)} — ${formatDate(run.end, language)}`}
                </span>
                <span className="fasts__all-days">{daysLabel(run.days, language, t)}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <p className="fasts__note">{t('fastsNote')}</p>
    </div>
  );
}
