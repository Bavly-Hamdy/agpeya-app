import { useEffect, useState } from 'react';
import { displayDigits, formatNumber, type Translate } from '../core';
import { psalmReference, shorten, verseText } from '../core/today/verse';
import type { ArchivedVerse } from '../core/today/verseArchive';
import { resolveVerseArchive } from '../core/today/verseArchive';
import { AppHeader } from '../components/AppHeader';
import { ChevronIcon } from '../components/icons';
import { useT } from '../hooks/useT';
import { goBack, navigate } from '../router';
import { useSettings } from '../state/AppState';

const EXCERPT = 110;

/** «النهاردة» و«إمبارح» أسهل في القراءة من تاريخ كامل، والباقي بتاريخه. */
function dayLabel(dateISO: string, language: 'ar' | 'en', t: Translate): string {
  const today = new Date();
  const key = (date: Date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  if (dateISO === key(today)) return t('versesToday');
  if (dateISO === key(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1))) {
    return t('versesYesterday');
  }
  const [year, month, day] = dateISO.split('-').map(Number);
  const date = new Date(year, (month ?? 1) - 1, day ?? 1);
  const text = new Intl.DateTimeFormat(language === 'ar' ? 'ar-EG' : 'en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(date);
  return displayDigits(text, language);
}

/**
 * أرشيف آية اليوم: آخر ٣٠ يوم من نفس آية اليوم اللي على الرئيسية، والاختيار
 * محسوب من التاريخ فمفيش حاجة مخزّنة ولا مزوّدة.
 */
export function VerseArchiveScreen() {
  const t = useT();
  const { language } = useSettings();
  const [items, setItems] = useState<ArchivedVerse[] | null>(null);

  useEffect(() => {
    let alive = true;
    resolveVerseArchive(30)
      .then((list) => {
        if (alive) setItems(list);
      })
      .catch(() => {
        if (alive) setItems([]);
      });
    return () => {
      alive = false;
    };
  }, []);

  return (
    <div className="screen screen--verses">
      <AppHeader
        title={t('versesTitle')}
        subtitle={items ? t('versesCount', { n: formatNumber(items.length, language) }) : undefined}
        onBack={goBack}
        backLabel={t('a11yBack')}
      />

      <p className="verses__lead">{t('versesLead')}</p>

      {items === null ? <p className="verses__pending">{t('verseLoading')}</p> : null}
      {items && items.length === 0 ? <p className="verses__pending">{t('versesEmpty')}</p> : null}

      <ol className="verses">
        {(items ?? []).map((item) => {
          const text = verseText(item.verse, language);
          return (
            <li key={item.dateISO}>
              <button
                type="button"
                className="verses__item"
                onClick={() =>
                  navigate({
                    name: 'hour',
                    hourId: item.verse.hourId,
                    section: item.verse.sectionIndex,
                  })
                }
              >
                <span className="verses__head">
                  <span className="verses__day">{dayLabel(item.dateISO, language, t)}</span>
                  <span className="verses__ref">{psalmReference(item.verse, language)}</span>
                </span>
                <span
                  className="verses__text"
                  lang={text.missingEnglish ? 'ar' : language}
                  dir={text.missingEnglish || language === 'ar' ? 'rtl' : 'ltr'}
                >
                  «{displayDigits(shorten(text.text, EXCERPT), language)}»
                </span>
                <span className="verses__open">
                  {t('verseOpen')}
                  <ChevronIcon size={14} />
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
