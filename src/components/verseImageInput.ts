import type { LanguageCode } from '../core/agpeya/schema';
import type { Translate } from '../core';
import { psalmReference, verseText } from '../core/today/verse';
import type { DailyVerse } from '../core/today/verse';
import type { VerseImageInput } from '../platform/share';

/**
 * يبني مدخلات كارت الآية من آية اليوم. مكان واحد بس، عشان المعاينة في
 * الإعدادات والصورة اللي بتتشارك تطلعوا من نفس المصدر وميتفرّقوش.
 */
export function buildVerseImageInput(
  verse: DailyVerse,
  language: LanguageCode,
  t: Translate,
): VerseImageInput | null {
  const text = verseText(verse, language);
  if (!text.text) return null;
  const imageLanguage: LanguageCode = text.missingEnglish ? 'ar' : language;
  return {
    text: text.text,
    language: imageLanguage,
    header: t('verseTitle'),
    sectionTitle: verse.sectionTitle[language] || verse.sectionTitle.ar,
    slotLabel: verse.slotLabel[language],
    reference: psalmReference(verse, imageLanguage),
    appName: t('appName'),
  };
}
