/** اتجاه الكتابة واللغة، مستقل عن أي واجهة. */
import type { LanguageCode } from '../agpeya/schema';

export type TextDirection = 'rtl' | 'ltr';

export function directionFor(lang: LanguageCode): TextDirection {
  return lang === 'ar' ? 'rtl' : 'ltr';
}

export function isRtl(lang: LanguageCode): boolean {
  return lang === 'ar';
}

export function textAlignFor(lang: LanguageCode): 'right' | 'left' {
  return lang === 'ar' ? 'right' : 'left';
}

/** الضلع الذي تبدأ منه العناصر في الصفوف (رجوع/عنوان/أزرار). */
export function rowDirectionFor(lang: LanguageCode): 'row' | 'row-reverse' {
  return lang === 'ar' ? 'row-reverse' : 'row';
}

export function otherLanguage(lang: LanguageCode): LanguageCode {
  return lang === 'ar' ? 'en' : 'ar';
}

export function languageName(lang: LanguageCode): string {
  return lang === 'ar' ? 'العربية' : 'English';
}
