import { useEffect, useState } from 'react';
import { formatNumber, hours, loadHour, localizedText } from '../core';
import type { Hour, HourId } from '../core';
import psalmIndexJson from '../core/agpeya/psalmIndex.json';
import { AppHeader } from '../components/AppHeader';
import { useT } from '../hooks/useT';
import { goBack, navigate } from '../router';
import { useSettings } from '../state/AppState';

interface PsalmPlace {
  hourId: HourId;
  sectionIndex: number;
  sectionId: string;
}

const PSALMS = (psalmIndexJson as unknown as { psalms: Record<string, PsalmPlace[]> }).psalms;
const PSALM_NUMBERS = Object.keys(PSALMS).sort((a, b) => Number(a) - Number(b));

/**
 * الفهرس الكامل: المزامير بأرقامها والأقسام كلها في مكان واحد. أرقام المزامير
 * جاية من فهرس مبني على النص نفسه، مش مكتوبة بالإيد.
 */
export function IndexScreen() {
  const t = useT();
  const { language } = useSettings();
  const [loaded, setLoaded] = useState<Hour[] | null>(null);
  const [tab, setTab] = useState<'psalms' | 'sections'>('psalms');

  useEffect(() => {
    let alive = true;
    Promise.all(hours.map((summary) => loadHour(summary.id)))
      .then((value) => {
        if (alive) setLoaded(value);
      })
      .catch(() => {
        if (alive) setLoaded([]);
      });
    return () => {
      alive = false;
    };
  }, []);

  const hourName = (id: HourId) => {
    const summary = hours.find((hour) => hour.id === id);
    return summary ? localizedText(summary.name, language) : id;
  };

  const openAt = (hourId: HourId, sectionIndex: number) => {
    navigate({ name: 'hour', hourId, section: sectionIndex + 1 });
  };

  const sectionCount = loaded ? loaded.reduce((sum, hour) => sum + hour.sections.length, 0) : 0;

  return (
    <div className="screen screen--index">
      <AppHeader
        title={t('indexTitle')}
        subtitle={
          loaded === null
            ? undefined
            : t('indexCounts', {
                psalms: formatNumber(PSALM_NUMBERS.length, language),
                sections: formatNumber(sectionCount, language),
              })
        }
        onBack={goBack}
        backLabel={t('a11yBack')}
      />

      <div className="index__tabs" role="tablist" aria-label={t('indexTitle')}>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'psalms'}
          className={tab === 'psalms' ? 'index__tab is-on' : 'index__tab'}
          onClick={() => setTab('psalms')}
        >
          {t('indexPsalms')}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'sections'}
          className={tab === 'sections' ? 'index__tab is-on' : 'index__tab'}
          onClick={() => setTab('sections')}
        >
          {t('indexSections')}
        </button>
      </div>

      {tab === 'psalms' ? (
        <ol className="index__list">
          {PSALM_NUMBERS.map((number) => {
            const places = PSALMS[number];
            const first = places[0];
            return (
              <li key={number}>
                <button type="button" className="index__row" onClick={() => openAt(first.hourId, first.sectionIndex)}>
                  <span className="index__num">{formatNumber(number, language)}</span>
                  <span className="index__body">
                    <span className="index__title">{t('indexPsalmN', { n: formatNumber(number, language) })}</span>
                    <span className="index__where">
                      {places
                        .map((place) => hourName(place.hourId))
                        .filter((name, index, all) => all.indexOf(name) === index)
                        .join(' · ')}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      ) : null}

      {tab === 'sections' ? (
        loaded === null ? (
          <p className="reader-status" role="status">
            {t('loadingHour')}
          </p>
        ) : (
          loaded.map((hour) => (
            <section className="index__group" key={hour.id}>
              <h2 className="index__group-title">{localizedText(hour.name, language)}</h2>
              <ol className="index__list">
                {hour.sections.map((section, index) => (
                  <li key={section.id}>
                    <button type="button" className="index__row" onClick={() => openAt(hour.id, index)}>
                      <span className="index__num">{formatNumber(index + 1, language)}</span>
                      <span className="index__body">
                        <span className="index__title">
                          {localizedText(section.title, language) || t('tocSection', { n: index + 1 })}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            </section>
          ))
        )
      ) : null}
    </div>
  );
}
