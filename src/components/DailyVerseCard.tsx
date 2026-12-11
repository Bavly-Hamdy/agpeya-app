import { useEffect, useMemo, useState } from 'react';
import { formatReference } from '../core/liturgy';
import { formatNumber } from '../core';
import { psalmReference, resolveDailyVerse, verseText } from '../core/today/verse';
import type { DailyVerseResult } from '../core/today/verse';
import { favoriteId, MAX_FAVORITES } from '../core/favorites/store';
import { useFavorites, useFavoritesActions, useSettings } from '../state/AppState';
import { useT } from '../hooks/useT';
import { navigate } from '../router';
import { ShareIcon } from './icons';
import { VerseShareSheet } from './VerseShareSheet';
import type { VerseImageInput } from '../platform/share';

type State = { status: 'loading' } | { status: 'ready'; result: DailyVerseResult };

/**
 * آية اليوم على الرئيسية: سطر واحد من مزمور اليوم نفسه، ومعاه القاعدة اللي
 * اختارته، ومكانه في الأجبية، وحفظه، ومشاركته كصورة.
 */
export function DailyVerseCard() {
  const t = useT();
  const { language, verseTime } = useSettings();
  const favorites = useFavorites();
  const { add } = useFavoritesActions();
  const [state, setState] = useState<State>({ status: 'loading' });
  const [status, setStatus] = useState<string | null>(null);
  const [shareOpen, setShareOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    resolveDailyVerse(new Date())
      .then((result) => {
        if (alive) setState({ status: 'ready', result });
      })
      .catch(() => {
        if (alive) setState({ status: 'ready', result: { status: 'no-day', dateISO: '' } });
      });
    return () => {
      alive = false;
    };
  }, []);

  const verse = state.status === 'ready' && state.result.status === 'verse' ? state.result.verse : null;
  const text = verse ? verseText(verse, language) : null;
  const sectionTitle = verse ? verse.sectionTitle[language] || verse.sectionTitle.ar : '';
  const slotLabel = verse ? verse.slotLabel[language] : '';
  const saved = verse
    ? favorites.some((line) => line.id === favoriteId(verse.hourId, verse.sectionIndex, verse.paragraphIndex))
    : false;

  const shareInput = useMemo<VerseImageInput | null>(() => {
    if (!verse || !text) return null;
    const imageLanguage = text.missingEnglish ? 'ar' : language;
    return {
      text: text.text,
      language: imageLanguage,
      header: t('verseTitle'),
      sectionTitle,
      slotLabel,
      reference: psalmReference(verse, imageLanguage),
    };
  }, [verse, text, language, sectionTitle, slotLabel, t]);

  const filename = verse ? `agpeya-verse-${verse.dateISO}.png` : 'agpeya-verse.png';

  const saveLine = () => {
    if (!verse) return;
    const added = add({
      hourId: verse.hourId,
      sectionIndex: verse.sectionIndex,
      paragraphIndex: verse.paragraphIndex,
      ar: verse.ar,
      en: verse.en,
      sectionTitle: verse.sectionTitle,
    });
    setStatus(
      added === 'added'
        ? t('verseSaved')
        : added === 'full'
          ? t('favoritesFull', { n: formatNumber(MAX_FAVORITES, language) })
          : t('verseAlreadySaved'),
    );
  };

  return (
    <section className="verse" aria-labelledby="verse-heading">
      <div className="verse__head">
        <h2 className="verse__title" id="verse-heading">
          {t('verseTitle')}
        </h2>
        {verse ? (
          <span className="verse__where">
            {sectionTitle}
            {slotLabel ? ` · ${slotLabel}` : ''}
          </span>
        ) : null}
      </div>

      {state.status === 'loading' ? <p className="verse__pending">{t('verseLoading')}</p> : null}

      {state.status === 'ready' && state.result.status === 'no-day' ? (
        <p className="verse__pending">{t('verseNoDay')}</p>
      ) : null}

      {state.status === 'ready' && state.result.status === 'no-psalm' ? (
        <p className="verse__pending">{t('verseNoPsalm')}</p>
      ) : null}

      {state.status === 'ready' && state.result.status === 'not-in-corpus' ? (
        <p className="verse__pending">
          {t('verseNotInCorpus', {
            ref: state.result.refs
              .map((entry) => formatNumber(formatReference(entry.reference, language), language))
              .join(' · '),
          })}
        </p>
      ) : null}

      {verse && text ? (
        <>
          <p
            className="verse__text"
            lang={text.missingEnglish ? 'ar' : language}
            dir={text.missingEnglish || language === 'ar' ? 'rtl' : 'ltr'}
          >
            «{text.text}»
          </p>
          {text.missingEnglish ? <p className="verse__note">{t('verseNoEnglish')}</p> : null}

          <div className="verse__actions">
            <button
              type="button"
              className="link-btn"
              onClick={() => navigate({ name: 'hour', hourId: verse.hourId, section: verse.sectionIndex })}
            >
              {t('verseOpen')}
            </button>
            <button type="button" className="link-btn" onClick={() => setShareOpen(true)}>
              <ShareIcon size={14} />
              {t('verseShare')}
            </button>
            <button type="button" className="link-btn" onClick={saveLine}>
              {saved ? t('a11yLineSaved') : t('verseSave')}
            </button>
          </div>
          {status ? (
            <p className="verse__status" role="status">
              {status}
            </p>
          ) : null}
        </>
      ) : null}

      {state.status === 'ready' && !verseTime ? (
        <p className="verse__note">
          {t('verseNotifyPrompt')}{' '}
          <button type="button" className="link-btn" onClick={() => navigate({ name: 'settings' })}>
            {t('verseNotifySetup')}
          </button>
        </p>
      ) : null}

      {verse ? (
        <p className="verse__rule">
          {t('verseRule', {
            ref: formatNumber(formatReference(verse.readingReference, language), language),
          })}
        </p>
      ) : null}

      <VerseShareSheet
        open={shareOpen}
        input={shareInput}
        filename={filename}
        onClose={() => setShareOpen(false)}
      />
    </section>
  );
}
