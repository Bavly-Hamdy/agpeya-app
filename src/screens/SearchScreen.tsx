import { useEffect, useRef, useState } from 'react';
import { prepareSearch, search } from '../core/search';
import type { SearchHit } from '../core/search';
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

      <p className="search__meta">
        {query.trim().length >= 2
          ? t('searchResults', { n: hits.length })
          : corpus
            ? t('searchHint', { n: corpus })
            : ''}
      </p>

      {ready && query.trim().length >= 2 && hits.length === 0 ? (
        <p className="search__meta">{t('searchEmpty')}</p>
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
