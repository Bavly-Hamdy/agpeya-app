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
  loadLiturgyDay,
  pick,
  resolveTune,
} from '../core/liturgy';
import type { LiturgyDay, Localized } from '../core/liturgy';
import { formatNumber } from '../core';
import { AppHeader } from '../components/AppHeader';
import { useT } from '../hooks/useT';
import { navigate } from '../router';
import { useSettings } from '../state/AppState';

type State =
  | { status: 'loading' }
  | { status: 'ready'; day: LiturgyDay | null }
  | { status: 'error' };

function fill(text: Localized, lang: 'ar' | 'en', vars: Record<string, string>): string {
  return Object.entries(vars).reduce(
    (out, [key, value]) => out.replaceAll(`{${key}}`, value),
    pick(text, lang),
  );
}

function label(map: Record<string, Localized>, key: string | null, lang: 'ar' | 'en'): string | null {
  if (!key) return null;
  const entry = map[key];
  return entry ? pick(entry, lang) : key;
}

export function TodayScreen() {
  const t = useT();
  const { language } = useSettings();
  const [today] = useState(() => new Date());
  const [state, setState] = useState<State>({ status: 'loading' });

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
  const seasonLabel = day ? label(SEASONS, day.s, language) : null;
  const feasts = day
    ? day.ce.filter(([, type]) => type !== 'fast').map(([name]) => label(CELEBRATIONS, name, language))
    : [];
  const readings = day ? READING_SLOTS.filter((slot) => day.r[slot.key]) : [];

  return (
    <div className="screen screen--today">
      <AppHeader
        title={t('todayTitle')}
        subtitle={gregorianLabel}
        onBack={() => navigate({ name: 'home' })}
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
              <dd className="today__value">{fastLabel ?? pick(TODAY_UI.noFast, language)}</dd>
            </div>
            <div className="today__fact">
              <dt className="today__key">{pick(TODAY_UI.tune, language)}</dt>
              <dd>
                <span className="today__value">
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
