import { useState } from 'react';
import { formatDate, formatNumber, getHourSummary, localizedText } from '../core';
import { shorten } from '../core/today/verse';
import { MAX_FAVORITES } from '../core/favorites/store';
import { AppHeader } from '../components/AppHeader';
import { useT } from '../hooks/useT';
import { navigate } from '../router';
import { useFavorites, useFavoritesActions, useSettings } from '../state/AppState';

/** المفضلة: سطور محفوظة بمواضعها، كل واحد بيفتح القارئ على السطر نفسه. */
export function FavoritesScreen() {
  const t = useT();
  const { language } = useSettings();
  const favorites = useFavorites();
  const { remove, clear } = useFavoritesActions();
  const [status, setStatus] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  return (
    <div className="screen screen--favorites">
      <AppHeader
        onBack={() => navigate({ name: 'home' })}
        backLabel={t('a11yBack')}
        title={t('favoritesTitle')}
        subtitle={favorites.length ? t('favoritesCount', { n: favorites.length }) : undefined}
      />

      <p className="favorites__lead">{t('favoritesLead')}</p>

      {status ? (
        <p className="favorites__status" role="status">
          {status}
        </p>
      ) : null}

      {favorites.length === 0 ? (
        <div className="favorites__empty">
          <p>{t('favoritesEmpty')}</p>
          <button type="button" className="link-btn link-btn--tap" onClick={() => navigate({ name: 'day' })}>
            {t('favoritesEmptyAction')}
          </button>
        </div>
      ) : (
        <ul className="favorites">
          {favorites.map((line) => {
            const summary = getHourSummary(line.hourId);
            const hourName = summary ? localizedText(summary.name, language) : '';
            const sectionTitle = line.sectionTitle[language] ?? line.sectionTitle.ar ?? '';
            const text = (language === 'en' ? line.en : line.ar) ?? line.ar;
            const latin = language === 'en' && Boolean(line.en);
            return (
              <li className="fav" key={line.id}>
                <button
                  type="button"
                  className="fav__open"
                  onClick={() => navigate({ name: 'hour', hourId: line.hourId, section: line.sectionIndex })}
                >
                  <span className="fav__where">
                    {hourName}
                    {sectionTitle ? ` · ${sectionTitle}` : ''}
                    {summary ? ` · ${t('sectionLabel', { n: line.sectionIndex + 1, total: summary.sectionCount })}` : ''}
                  </span>
                  <span className="fav__text" lang={latin ? 'en' : 'ar'} dir={latin ? 'ltr' : 'rtl'}>
                    «{text}»
                  </span>
                  <span className="fav__meta">{t('favoritesSavedAt', { date: formatDate(line.savedAt, language) })}</span>
                </button>
                <button
                  type="button"
                  className="link-btn link-btn--tap fav__remove"
                  aria-label={t('favoritesRemoveLine', { text: shorten(text, 40) })}
                  onClick={() => {
                    remove(line.id);
                    setStatus(t('favoritesRemoved'));
                  }}
                >
                  {t('favoritesRemove')}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {favorites.length >= MAX_FAVORITES - 50 ? (
        <p className="favorites__cap">{t('favoritesCapNote', { n: formatNumber(MAX_FAVORITES, language) })}</p>
      ) : null}

      {favorites.length > 0 ? (
        confirming ? (
          <div className="confirm" role="alertdialog" aria-label={t('favoritesClear')}>
            <p className="confirm__title">{t('favoritesClear')}</p>
            <p className="confirm__body">{t('favoritesClearConfirm')}</p>
            <div className="confirm__actions">
              <button
                type="button"
                className="btn btn--danger"
                onClick={() => {
                  clear();
                  setConfirming(false);
                  setStatus(t('favoritesRemoved'));
                }}
              >
                {t('confirm')}
              </button>
              <button type="button" className="btn" onClick={() => setConfirming(false)}>
                {t('cancel')}
              </button>
            </div>
          </div>
        ) : (
          <button type="button" className="link-btn link-btn--tap favorites__clear" onClick={() => setConfirming(true)}>
            {t('favoritesClear')}
          </button>
        )
      ) : null}
    </div>
  );
}
