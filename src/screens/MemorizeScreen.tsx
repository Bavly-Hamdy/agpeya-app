import { useMemo, useState, useSyncExternalStore } from 'react';
import { formatNumber, localizedText } from '../core';
import { REVIEW_DAYS, daysBetween, dueToday, isoDay, maskQuote } from '../core/memorize/schedule';
import {
  getMemorize,
  memorizeAdd,
  memorizeRemove,
  memorizeReview,
  subscribeMemorize,
} from '../core/memorize/store';
import { AppHeader } from '../components/AppHeader';
import { useT } from '../hooks/useT';
import { goBack, navigate } from '../router';
import { useMarks, useSettings } from '../state/AppState';

/**
 * الحفظ: بتختار من السطور اللي علّمتها، والتطبيق بيراجعك عليها على فترات
 * متباعدة. في المراجعة الكلمات بتتخبّى على قد مرحلتك، وإنت اللي بتقول
 * افتكرتها ولا لأ. كل حاجة على الجهاز.
 */
export function MemorizeScreen() {
  const t = useT();
  const { language } = useSettings();
  const marks = useMarks();
  const state = useSyncExternalStore(subscribeMemorize, getMemorize, getMemorize);
  const today = useMemo(() => isoDay(new Date()), []);
  const [revealed, setRevealed] = useState<string | null>(null);

  const due = dueToday(state, today);
  const byId = new Map(marks.map((mark) => [mark.id, mark]));
  const dueMarks = due
    .map((id) => byId.get(id))
    .filter((mark): mark is NonNullable<typeof mark> => Boolean(mark));
  const savedMarks = marks.filter((mark) => state[mark.id]);
  const candidates = marks.filter((mark) => !state[mark.id]);
  const learned = Object.keys(state).length;

  return (
    <div className="screen screen--memorize">
      <AppHeader
        title={t('memorizeTitle')}
        subtitle={learned ? t('memorizeCount', { n: formatNumber(learned, language) }) : undefined}
        onBack={goBack}
        backLabel={t('a11yBack')}
      />

      <p className="favorites__lead">{t('memorizeLead')}</p>

      {dueMarks.length > 0 ? (
        <section className="ledger memorize__today" aria-labelledby="memorize-today">
          <div className="ledger__head">
            <h2 className="ledger__title" id="memorize-today">
              {t('memorizeToday')}
            </h2>
            <p className="ledger__note">
              {t('memorizeTodayCount', { n: formatNumber(dueMarks.length, language) })}
            </p>
          </div>
          <ul className="memorize__list">
            {dueMarks.map((mark) => {
              const step = state[mark.id]?.step ?? 0;
              const shown = revealed === mark.id;
              const words = maskQuote(mark.quote, step);
              return (
                <li className="memorize__card" key={mark.id}>
                  <p className="memorize__quote">
                    {words.map((word, index) => (
                      <span
                        key={`${mark.id}-${index}`}
                        className={word.hidden && !shown ? 'memorize__word is-hidden' : 'memorize__word'}
                      >
                        {word.hidden && !shown ? '•••' : word.text}{' '}
                      </span>
                    ))}
                  </p>
                  <p className="memorize__meta">
                    <span>
                      {localizedText(mark.sectionTitle, language)} ·{' '}
                      {t('memorizeStep', { n: formatNumber(step + 1, language) })}
                    </span>
                    <button
                      type="button"
                      className="memorize__reveal"
                      onClick={() => setRevealed(shown ? null : mark.id)}
                    >
                      {shown ? t('memorizeHide') : t('memorizeShow')}
                    </button>
                  </p>
                  <div className="memorize__actions">
                    <button
                      type="button"
                      className="memorize__yes"
                      onClick={() => {
                        memorizeReview(mark.id, today, true);
                        setRevealed(null);
                      }}
                    >
                      {t('memorizeRemembered')}
                    </button>
                    <button
                      type="button"
                      className="memorize__no"
                      onClick={() => {
                        memorizeReview(mark.id, today, false);
                        setRevealed(null);
                      }}
                    >
                      {t('memorizeForgot')}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ) : (
        <p className="today__pending">{learned ? t('memorizeNothingDue') : t('memorizeEmpty')}</p>
      )}

      {candidates.length > 0 ? (
        <section className="today__section" aria-labelledby="memorize-add">
          <div className="today__section-head">
            <h2 className="today__section-title" id="memorize-add">
              {t('memorizeAddTitle')}
            </h2>
            <p className="today__section-note">{t('memorizeAddNote')}</p>
          </div>
          <ul className="memorize__list">
            {candidates.map((mark) => (
              <li className="memorize__pick" key={mark.id}>
                <span className="memorize__pick-text">{mark.quote}</span>
                <button
                  type="button"
                  className="memorize__add"
                  onClick={() => memorizeAdd(mark.id, today)}
                >
                  {t('memorizeAdd')}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {savedMarks.length > 0 ? (
        <section className="today__section" aria-labelledby="memorize-all">
          <div className="today__section-head">
            <h2 className="today__section-title" id="memorize-all">
              {t('memorizeAllTitle')}
            </h2>
          </div>
          <ul className="memorize__list">
            {savedMarks.map((mark) => {
              const item = state[mark.id]!;
              const late = daysBetween(item.due, today);
              return (
                <li className="memorize__pick" key={mark.id}>
                  <span className="memorize__pick-text">{mark.quote}</span>
                  <span className="memorize__due">
                    {late > 0
                      ? t('memorizeLate', { n: formatNumber(late, language) })
                      : late === 0
                        ? t('memorizeDueToday')
                        : t('memorizeDueIn', { n: formatNumber(-late, language) })}
                  </span>
                  <button
                    type="button"
                    className="memorize__remove"
                    onClick={() => memorizeRemove(mark.id)}
                    aria-label={t('memorizeRemove')}
                  >
                    ✕
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      <p className="memorize__hint">
        {t('memorizeHint', { list: REVIEW_DAYS.map((day) => formatNumber(day, language)).join(' · ') })}
      </p>

      {marks.length === 0 ? (
        <button type="button" className="continue" onClick={() => navigate({ name: 'favorites' })}>
          <span className="continue__label">{t('memorizeGoMarks')}</span>
          <span className="continue__row">‹</span>
        </button>
      ) : null}
    </div>
  );
}
