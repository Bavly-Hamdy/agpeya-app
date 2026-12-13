import { useEffect, useState } from 'react';
import {
  CELEBRATIONS,
  COPTIC_MONTHS,
  CYCLES,
  FASTS,
  LITURGY_SOURCE,
  LITURGY_YEARS,
  READING_SLOTS,
  SEASONS,
  TODAY_UI,
  TUNE_LABELS,
  TUNE_RULES,
  formatReference,
  gregorianToCoptic,
  isoDate,
  loadLiturgyDay,
  loadLiturgyYear,
  pick,
  resolveTune,
} from '../core/liturgy';
import type { LiturgyDay, Localized } from '../core/liturgy';
import { fastRuns, fastsForScreen } from '../core/fasts/progress';
import { nextObservances } from '../core/today/upcoming';
import type { Observance } from '../core/today/upcoming';
import { displayDigits, formatDate, formatNumber, localizedText } from '../core';
import { AppHeader } from '../components/AppHeader';
import { useT } from '../hooks/useT';
import { ChevronIcon } from '../components/icons';
import { goBack, navigate } from '../router';
import { useSettings } from '../state/AppState';

type State =
  | { status: 'loading' }
  | { status: 'ready'; day: LiturgyDay | null }
  | { status: 'error' };

function fill(text: Localized, lang: 'ar' | 'en', vars: Record<string, string>): string {
  return displayDigits(
    Object.entries(vars).reduce(
      (out, [key, value]) => out.replaceAll(`{${key}}`, value),
      pick(text, lang),
    ),
    lang,
  );
}

function label(map: Record<string, Localized>, key: string | null, lang: 'ar' | 'en'): string | null {
  if (!key) return null;
  const entry = map[key];
  return entry ? displayDigits(pick(entry, lang), lang) : key;
}

export function TodayScreen() {
  const t = useT();
  const { language } = useSettings();
  const [today] = useState(() => new Date());
  const [state, setState] = useState<State>({ status: 'loading' });
  const [calendar, setCalendar] = useState<LiturgyDay[]>([]);

  useEffect(() => {
    let alive = true;
    loadLiturgyDay(today)
      .then((day) => {
        if (alive) setState({ status: 'ready', day });
      })
      .catch(() => {
        if (alive) setState({ status: 'error' });
      });
    return () => {
      alive = false;
    };
  }, [today]);

  // العدّاد محتاج السنة الحالية واللي بعدها، عشان آخر ديسمبر يلاقي عيد يناير.
  useEffect(() => {
    let alive = true;
    const year = today.getFullYear();
    void Promise.all([loadLiturgyYear(year), loadLiturgyYear(year + 1)]).then((years) => {
      if (!alive) return;
      setCalendar(years.filter((days): days is LiturgyDay[] => Boolean(days)).flat());
    });
    return () => {
      alive = false;
    };
  }, [today]);

  const coptic = gregorianToCoptic(today.getFullYear(), today.getMonth() + 1, today.getDate());
  const month = COPTIC_MONTHS[coptic.month - 1] ?? COPTIC_MONTHS[0];
  const copticLabel = `${formatNumber(coptic.day, language)} ${pick(month, language)} ${formatNumber(coptic.year, language)}`;
  const gregorianLabel = new Intl.DateTimeFormat(language === 'ar' ? 'ar-EG' : 'en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(today);

  const day = state.status === 'ready' ? state.day : null;
  const tune = day ? resolveTune(day, today.getDay()) : null;
  const fastLabel = day ? label(FASTS, day.f, language) : null;
  const activeFast = calendar.length
    ? fastsForScreen(fastRuns(calendar, isoDate(today)), 0).find((run) => run.state === 'active') ?? null
    : null;
  const seasonLabel = day ? label(SEASONS, day.s, language) : null;
  const feasts = day
    ? day.ce.filter(([, type]) => type !== 'fast').map(([name]) => label(CELEBRATIONS, name, language))
    : [];
  const readings = day ? READING_SLOTS.filter((slot) => day.r[slot.key]) : [];
  const upcoming = calendar.length > 0 ? nextObservances(isoDate(today), calendar) : null;

  const observanceLine = (observance: Observance | null): string => {
    if (!observance) return t('upcomingNone');
    const names = observance.names.map((name) => pick(name, language)).join(' · ');
    const when =
      observance.daysAway <= 1 ? t('upcomingTomorrow') : t('upcomingInDays', { n: observance.daysAway });
    return `${names} — ${when} · ${formatNumber(formatDate(observance.dateISO, language), language)}`;
  };

  return (
    <div className="screen screen--today">
      <AppHeader
        title={t('todayTitle')}
        subtitle={gregorianLabel}
        onBack={goBack}
        backLabel={t('back')}
      />

      <p className="today__coptic">{copticLabel}</p>

      {state.status === 'loading' ? (
        <p className="today__pending">{pick(TODAY_UI.loading, language)}</p>
      ) : null}
      {state.status === 'error' ? (
        <p className="today__pending">{pick(TODAY_UI.error, language)}</p>
      ) : null}
      {state.status === 'ready' && !day ? (
        <p className="today__pending">
          {fill(TODAY_UI.noData, language, {
            from: formatNumber(LITURGY_YEARS[0] ?? '', language),
            to: formatNumber(LITURGY_YEARS[LITURGY_YEARS.length - 1] ?? '', language),
          })}
        </p>
      ) : null}

      {day ? (
        <>
          <dl className="today__facts">
            <div className="today__fact">
              <dt className="today__key">{pick(TODAY_UI.fast, language)}</dt>
              <dd className="today__value">
                {activeFast ? (
                  <button
                    type="button"
                    className="today__fastlink"
                    onClick={() => navigate({ name: 'fasts' })}
                  >
                    <span className="today__fastname">
                      {localizedText(activeFast.label, language)}
                    </span>
                    <span className="today__fastday">
                      {t('fastsDayOf', {
                        n: formatNumber(activeFast.dayNumber ?? 1, language),
                        total: formatNumber(activeFast.days, language),
                      })}
                      <span className="today__fastchev" aria-hidden="true">‹</span>
                    </span>
                  </button>
                ) : (
                  fastLabel ?? pick(TODAY_UI.noFast, language)
                )}
              </dd>
            </div>
            <div className="today__fact">
              <dt className="today__key">{pick(TODAY_UI.tune, language)}</dt>
              <dd>
                <span className="today__value today__value--tune">
                  {tune ? pick(TUNE_LABELS[tune.tune], language) : '—'}
                </span>
                {tune ? (
                  <span className="today__sub">
                    {pick(TUNE_RULES[tune.rule], language)} · {pick(TODAY_UI.derived, language)}
                  </span>
                ) : null}
              </dd>
            </div>
            {seasonLabel && seasonLabel !== fastLabel ? (
              <div className="today__fact">
                <dt className="today__key">{pick(TODAY_UI.season, language)}</dt>
                <dd className="today__value today__value--muted">{seasonLabel}</dd>
              </div>
            ) : null}
            <div className="today__fact">
              <dt className="today__key">{pick(TODAY_UI.feasts, language)}</dt>
              <dd className="today__value today__value--muted">
                {feasts.length ? feasts.join(language === 'ar' ? ' · ' : ' · ') : pick(TODAY_UI.noFeasts, language)}
              </dd>
            </div>
          </dl>

          <section className="today__section" aria-labelledby="today-readings">
            <div className="today__section-head">
              <h2 className="today__section-title" id="today-readings">
                {pick(TODAY_UI.readings, language)}
              </h2>
              <p className="today__section-note">{label(CYCLES, day.cy, language) ?? ''}</p>
            </div>
            {readings.length ? (
              <ul>
                {readings.map((slot) => (
                  <li className="today__reading" key={slot.key}>
                    <span className="today__slot">{pick(slot.label, language)}</span>
                    <span className="today__ref">
                      {formatNumber(formatReference(day.r[slot.key] ?? '', language), language)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="today__pending">{pick(TODAY_UI.noReadings, language)}</p>
            )}
          </section>
        </>
      ) : null}

      {upcoming ? (
        <section className="today__section" aria-labelledby="today-upcoming">
          <div className="today__section-head">
            <h2 className="today__section-title" id="today-upcoming">
              {t('upcomingTitle')}
            </h2>
          </div>
          <dl className="today__facts">
            <div className="today__fact">
              <dt className="today__key">{t('upcomingFast')}</dt>
              <dd className="today__value">{observanceLine(upcoming.fast)}</dd>
            </div>
            <div className="today__fact">
              <dt className="today__key">{t('upcomingFeast')}</dt>
              <dd className="today__value">{observanceLine(upcoming.feast)}</dd>
            </div>
          </dl>
          <p className="today__rule">
            {t('upcomingRule', {
              date: upcoming.horizonEnd ? formatNumber(formatDate(upcoming.horizonEnd, language), language) : '—',
            })}
          </p>
        </section>
      ) : null}

      <button type="button" className="today__archive" onClick={() => navigate({ name: 'verses' })}>
        <span>{t('todayVersesLink')}</span>
        <ChevronIcon size={14} />
      </button>

      <footer className="today__notes">
        <p>
          {fill(TODAY_UI.sourceNote, language, {
            date: formatNumber(LITURGY_SOURCE.fetchedAt, language),
          })}{' '}
          <a href={LITURGY_SOURCE.url} target="_blank" rel="noreferrer">
            {LITURGY_SOURCE.name}
          </a>
        </p>
        <p>{pick(TODAY_UI.tuneNote, language)}</p>
      </footer>
    </div>
  );
}
