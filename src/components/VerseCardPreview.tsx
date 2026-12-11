import { useEffect, useState } from 'react';
import { resolveDailyVerse } from '../core/today/verse';
import type { DailyVerse } from '../core/today/verse';
import { renderVerseImage } from '../platform/share';
import type { CardStyle, VerseImageInput } from '../platform/share';
import { useSettings } from '../state/AppState';
import { useT } from '../hooks/useT';
import { buildVerseImageInput } from './verseImageInput';

/**
 * معاينة كارت الآية بالشكل المختار: بترسم نفس الصورة اللي بتتشارك فعلًا
 * (نفس الكانفس ونفس الأرضية)، وبتتصغّر بالعرض بس.
 */
export function VerseCardPreview({ style }: { style: CardStyle }) {
  const t = useT();
  const { language } = useSettings();
  const [verse, setVerse] = useState<DailyVerse | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'failed' | 'unavailable'>('loading');

  useEffect(() => {
    let alive = true;
    resolveDailyVerse(new Date())
      .then((result) => {
        if (!alive) return;
        const found = result.status === 'verse' ? result.verse : null;
        setVerse(found);
        if (!found) setState('unavailable');
      })
      .catch(() => {
        if (alive) setVerse(null);
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!verse) return;
    const input: VerseImageInput | null = buildVerseImageInput(verse, language, t);
    if (!input) return;
    let alive = true;
    let objectUrl: string | null = null;
    setState('loading');
    renderVerseImage(input, style)
      .then((blob) => {
        if (!alive) return;
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
        setState('ready');
      })
      .catch(() => {
        if (alive) setState('failed');
      });
    return () => {
      alive = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [verse, language, style, t]);

  if (state === 'failed') return <p className="card-style__pending">{t('shareFailed')}</p>;
  if (state === 'unavailable') return <p className="card-style__pending">{t('verseNoDay')}</p>;
  if (state !== 'ready' || !url) return <p className="card-style__pending">{t('verseLoading')}</p>;

  return (
    <div className="card-style__preview">
      <img src={url} alt={t('cardStylePreview')} />
    </div>
  );
}
