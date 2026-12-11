import { useEffect, useRef, useState } from 'react';
import { locateQuote, locateSection, prepareSearch, search } from '../core/search';
import type { SearchHit } from '../core/search';
import { groundingLine, matchStatesForQuery } from '../core/search/states';
import type { StateEntry } from '../core/search/states';
import { formatNumber } from '../core';
import { AppHeader } from '../components/AppHeader';
import { useT } from '../hooks/useT';
import { navigate } from '../router';
import { useReadingActions, useSettings } from '../state/AppState';

export function SearchScreen() {
  const t = useT();
  const { language } = useSettings();
  const { savePosition } = useReadingActions();
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [corpus, setCorpus] = useState<number | null>(null);
  const [ready, setReady] = useState(false);
  const [states, setStates] = useState<StateEntry[]>([]);
  const [resolved, setResolved] = useState<
    Record<string, { title: { ar: string; en: string }; quote: { ar: string; en: string } }>
  >({});
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let alive = true;
    prepareSearch()
      .then((index) => {
        if (!alive) return;
        setCorpus(index.docs.length);
        setReady(true);
      })
      .catch(() => {
        if (alive) setReady(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    const value = query.trim();
    setStates(value.length >= 3 ? matchStatesForQuery(value) : []);
    if (value.length < 2) {
      setHits([]);
      return;
    }
    search(value)
      .then((results) => {
        if (alive) setHits(results);
      })
      .catch(() => {
        if (alive) setHits([]);
      });
    return () => {
      alive = false;
    };
  }, [query]);

  useEffect(() => {
    let alive = true;
    if (!states.length) return;
    const wanted = states.flatMap((state) =>
      state.targets.map((target) => ({ section: target.section, quote: target.quote })),
    );
    Promise.all(
      wanted.map(async (item) => {
        const [place, text] = await Promise.all([
          locateSection(item.section),
          locateQuote(item.section, item.quote),
        ]);
        return { key: `${item.section}|${item.quote}`, place, text };
      }),
    )
      .then((entries) => {
        if (!alive) return;
        const next: Record<string, { title: { ar: string; en: string }; quote: { ar: string; en: string } }> = {};
        for (const entry of entries) {
          if (!entry.place) continue;
          next[entry.key] = {
            title: entry.place.sectionTitle,
            quote: entry.text ?? { ar: '', en: '' },
          };
        }
        setResolved(next);
      })
      .catch(() => {
        if (alive) setResolved({});
      });
    return () => {
      alive = false;
    };
  }, [states]);

  const open = (hit: SearchHit) => {
    savePosition(hit.hourId, hit.sectionIndex, hit.sectionTitle);
    navigate({ name: 'hour', hourId: hit.hourId });
  };

  const alsoIn = (hit: SearchHit) => {
    if (!hit.alsoIn.length) return null;
    const own = hit.hourName[language];
    const names: string[] = [];
    for (const place of hit.alsoIn) {
      const name = place.hourName[language];
      if (name && name !== own && !names.includes(name)) names.push(name);
    }
    if (!names.length) return null;
    const shown = names.slice(0, 3).join('، ');
    const rest = names.length - Math.min(names.length, 3);
    return rest > 0 ? `${shown} +${formatNumber(rest, language)}` : shown;
  };

  const quoteFor = (target: { section: string; quote: string }) => {
    const entry = resolved[`${target.section}|${target.quote}`];
    if (!entry) return target.quote;
    const text = language === 'ar' ? entry.quote.ar || target.quote : entry.quote.en || target.quote;
    return groundingLine(text, language === 'ar' ? target.quote : '');
  };

  const openSection = async (title: string) => {
    const place = await locateSection(title);
    if (!place) return;
    savePosition(place.hourId, place.sectionIndex, place.sectionTitle);
    navigate({ name: 'hour', hourId: place.hourId });
  };

  const snippet = (hit: SearchHit) => {
    const text = language === 'ar' ? hit.text.ar : hit.text.en;
    return text.length > 220 ? `${text.slice(0, 220)}…` : text;
  };

  return (
    <div className="screen screen--search">
      <AppHeader
        title={t('searchTitle')}
        onBack={() => navigate({ name: 'home' })}
        backLabel={t('back')}
      />

      <input
        ref={inputRef}
        className="search__field"
        type="search"
        inputMode="search"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        placeholder={t('searchPlaceholder')}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        aria-label={t('searchTitle')}
      />

      {states.length ? (
        <section className="search__states" aria-label={t('searchStatesTitle')}>
          {states.map((state) => (
            <div key={state.id} className="search__state">
              <p className="search__state-head">
                {t('searchStatesTitle')} <strong>{state.label[language]}</strong>
              </p>
              <ul className="search__state-list">
                {state.targets.map((target) => (
                  <li key={target.section}>
                    <button
                      type="button"
                      className="search__state-target"
                      onClick={() => void openSection(target.section)}
                    >
                      <span className="search__state-section">
                        {resolved[`${target.section}|${target.quote}`]?.title[language] ?? target.section}
                      </span>
                      <span className="search__state-quote">
                        «{quoteFor(target)}»
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <p className="search__state-note">{t('searchStatesNote')}</p>
        </section>
      ) : null}

      <p className="search__meta">
        {query.trim().length >= 2
          ? hits.length === 1
            ? t('searchResultOne')
            : t('searchResults', { n: hits.length })
          : corpus
            ? t('searchHint', { n: corpus })
            : ''}
      </p>

      {ready && query.trim().length >= 2 && hits.length === 0 ? (
        <p className="search__meta">{states.length ? t('searchStatesEmpty') : t('searchEmpty')}</p>
      ) : null}

      <ul>
        {hits.map((hit) => (
          <li key={`${hit.hourId}-${hit.sectionIndex}-${hit.text.ar.slice(0, 12)}`}>
            <button type="button" className="search__hit" onClick={() => open(hit)}>
              <span className="search__hit-head">
                <span className="search__hit-hour">
                  {formatNumber(hit.hourOrder, language)} · {hit.hourName[language]}
                </span>
                <span>{hit.sectionTitle[language]}</span>
              </span>
              <span className="search__hit-text">{snippet(hit)}</span>
              {alsoIn(hit) ? (
                <span className="search__hit-also">
                  {t('searchAlsoIn', { hours: alsoIn(hit) ?? '' })}
                </span>
              ) : null}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
