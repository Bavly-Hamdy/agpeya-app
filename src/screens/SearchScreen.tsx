import { useEffect, useRef, useState } from 'react';
import { locateSection, prepareSearch, search } from '../core/search';
import type { SearchHit } from '../core/search';
import { highlightParts } from '../core/search/highlight';
import { isExactStateName, matchStatesForQuery, stateLine } from '../core/search/states';
import type { StateEntry } from '../core/search/states';
import { displayDigits, formatNumber } from '../core';
import { AppHeader } from '../components/AppHeader';
import { useT } from '../hooks/useT';
import { navigate, goBack } from '../router';
import { useReadingActions, useSettings } from '../state/AppState';

function groupTargets(targets: StateEntry['targets']): { section: string; targets: StateEntry['targets'] }[] {
  const groups: { section: string; targets: StateEntry['targets'] }[] = [];
  for (const target of targets) {
    const last = groups[groups.length - 1];
    if (last && last.section === target.section) last.targets.push(target);
    else groups.push({ section: target.section, targets: [target] });
  }
  return groups;
}

export function SearchScreen() {
  const t = useT();
  const { language } = useSettings();
  const { savePosition } = useReadingActions();
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [corpus, setCorpus] = useState<number | null>(null);
  const [ready, setReady] = useState(false);
  const [states, setStates] = useState<StateEntry[]>([]);
  const [titles, setTitles] = useState<Record<string, { ar: string; en: string }>>({});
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
    const wanted = [...new Set(states.flatMap((state) => state.targets.map((target) => target.section)))];
    Promise.all(wanted.map((title) => locateSection(title).then((place) => [title, place] as const)))
      .then((entries) => {
        if (!alive) return;
        const next: Record<string, { ar: string; en: string }> = {};
        for (const [title, place] of entries) {
          if (place) next[title] = place.sectionTitle;
        }
        setTitles(next);
      })
      .catch(() => {
        if (alive) setTitles({});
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

  const quoteFor = (target: StateEntry['targets'][number]) => stateLine(target, language);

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
        onBack={goBack}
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
                {isExactStateName(query, state) ? (
                  t('searchStatesTitle')
                ) : (
                  <>
                    {t('searchStatesTitle')} <strong>{state.label[language]}</strong>
                  </>
                )}
              </p>
              <ul className="search__state-list">
                {groupTargets(state.targets).map((group) => (
                  <li key={group.section}>
                    <button
                      type="button"
                      className="search__state-target"
                      onClick={() => void openSection(group.section)}
                    >
                      <span className="search__state-section">{titles[group.section]?.[language] ?? group.section}</span>
                      {group.targets.map((target) =>
                        quoteFor(target) ? (
                          <span key={target.quote} className="search__state-quote">
                            «{displayDigits(quoteFor(target), language)}»
                          </span>
                        ) : (
                          <span key={target.quote}>
                            <span className="search__state-quote">«{displayDigits(target.quote, language)}»</span>
                            <span className="search__state-missing">{t('searchStatesNoEnglish')}</span>
                          </span>
                        ),
                      )}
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
              <span className="search__hit-text">
                {highlightParts(snippet(hit), query).map((part, index) =>
                  part.hit ? (
                    <mark key={index} className="search__mark">
                      {part.text}
                    </mark>
                  ) : (
                    part.text
                  ),
                )}
              </span>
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
