import { useEffect, useMemo, useState } from 'react';
import { displayDigits, formatNumber } from '../core';
import { psalmReference, resolveDailyVerse, shorten, verseText } from '../core/today/verse';
import type { DailyVerseResult } from '../core/today/verse';
import { buildVerseImageInput } from './verseImageInput';
import { MAX_MARKS } from '../core/marks/store';
import { useMarks, useMarksActions, useSettings } from '../state/AppState';
import { useT } from '../hooks/useT';
import { navigate } from '../router';
import { ShareIcon } from './icons';
import { VerseShareSheet } from './VerseShareSheet';
import type { VerseImageInput } from '../platform/share';

type State = { status: 'loading' } | { status: 'ready'; result: DailyVerseResult };

/** أقصى طول لآية اليوم في الكارت (حروف). */
const VERSE_EXCERPT = 150;

/**
 * آية اليوم على الرئيسية: سطر واحد من مزمور اليوم نفسه، ومعاه القاعدة اللي
 * اختارته، ومكانه في الأجبية، وحفظه، ومشاركته كصورة.
 */
export function DailyVerseCard() {
  const t = useT();
  const { language, verseTime } = useSettings();
  const marks = useMarks();
  const { addParagraph } = useMarksActions();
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
  // آية اليوم آية واحدة قصيرة، مش المزمور كله: الباقي في القارئ.
  const excerpt = text ? shorten(text.text, VERSE_EXCERPT) : '';
  const saved = verse
    ? marks.some(
        (mark) =>
          mark.hourId === verse.hourId &&
          mark.sectionIndex === verse.sectionIndex &&
          mark.paragraphIndex === verse.paragraphIndex,
      )
    : false;

  const shareInput = useMemo<VerseImageInput | null>(() => {
    if (!verse) return null;
    return buildVerseImageInput(verse, language, t);
  }, [verse, language, t]);

  const filename = verse ? `agpeya-verse-${verse.dateISO}.png` : 'agpeya-verse.png';

  const saveLine = () => {
    if (!verse) return;
    const lang: 'ar' | 'en' = language === 'en' && verse.en ? 'en' : 'ar';
    const added = addParagraph({
      hourId: verse.hourId,
      sectionIndex: verse.sectionIndex,
      paragraphIndex: verse.paragraphIndex,
      lang,
      text: lang === 'en' ? (verse.en ?? '') : verse.ar,
      sectionTitle: verse.sectionTitle,
    });
    setStatus(
      added === 'added'
        ? t('markAdded')
        : added === 'full'
          ? t('marksFull', { n: formatNumber(MAX_MARKS, language) })
          : t('markExists'),
    );
  };

  return (
    <section className={state.status === 'loading' ? 'verse verse--loading' : 'verse'} aria-labelledby="verse-heading">
      <div className="verse__head">
        <h2 className="verse__title" id="verse-heading">
          {t('verseTitle')}
        </h2>
        {verse ? (
          <span className="verse__where">{psalmReference(verse, language)}</span>
        ) : null}
      </div>

      {state.status === 'loading' ? <p className="verse__pending">{t('verseLoading')}</p> : null}

      {/* مفيش رسائل تقنية في الواجهة: لو مفيش آية بنعرض سطر الانتظار بس. */}
      {state.status === 'ready' && state.result.status !== 'verse' ? (
        <p className="verse__pending">{t('verseLoading')}</p>
      ) : null}

      {verse && text ? (
        <>
          <p
            className="verse__text"
            lang={text.missingEnglish ? 'ar' : language}
            dir={text.missingEnglish || language === 'ar' ? 'rtl' : 'ltr'}
          >
            «{displayDigits(excerpt, language)}»
          </p>
          {text.missingEnglish ? <p className="verse__note">{t('verseNoEnglish')}</p> : null}

          <div className="verse__actions">
            <button
              type="button"
              className="link-btn link-btn--tap"
              onClick={() => navigate({ name: 'hour', hourId: verse.hourId, section: verse.sectionIndex })}
            >
              {t('verseOpen')}
            </button>
            <button type="button" className="link-btn link-btn--tap" onClick={saveLine}>
              {saved ? t('a11yLineSaved') : t('verseSave')}
            </button>
            <button
              type="button"
              className="link-btn link-btn--tap"
              onClick={() => navigate({ name: 'verses' })}
            >
              {t('verseArchiveLink')}
            </button>
            <button
              type="button"
              className="verse__share"
              aria-label={t('verseShare')}
              title={t('verseShare')}
              onClick={() => setShareOpen(true)}
            >
              <ShareIcon size={16} />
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


      <VerseShareSheet
        open={shareOpen}
        input={shareInput}
        filename={filename}
        onClose={() => setShareOpen(false)}
      />
    </section>
  );
}
