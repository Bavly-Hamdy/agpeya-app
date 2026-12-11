import type { Paragraph, Section } from './schema';

export interface ResolvedText {
  text: string;
  /** هل النص المعروض باللغة الأخرى لأن اللغة المطلوبة غير متاحة */
  fellBack: boolean;
  /** اللغة التي عُرض بها النص فعليًا */
  language: 'ar' | 'en';
}

function nonEmpty(value: string | null | undefined): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

/** نص الفقرة باللغة المطلوبة، مع بيان إن كنا اضطررنا للغة الأخرى. */
export function resolveParagraphText(
  paragraph: Paragraph,
  lang: 'ar' | 'en',
): ResolvedText | null {
  if (nonEmpty(paragraph[lang])) {
    return { text: paragraph[lang], fellBack: false, language: lang };
  }
  const other = lang === 'ar' ? 'en' : 'ar';
  if (nonEmpty(paragraph[other])) {
    return { text: paragraph[other], fellBack: true, language: other };
  }
  return null;
}

/**
 * الإشارة بين قوسين زي «(٢٥:١-١٣)» أرقام ورموز محايدة، فجوه سطر عربي بيتقلب
 * ترتيبها. بنعزلها في LTR isolate ونحوّل الشرطة لشرطة طويلة، فتتقرأ زي ما هي
 * في الكتاب: الأصحاح، ثم الآيات.
 */
const NUMERIC_PARENS = /\(([\u0660-\u0669\d\s:.\-\u2013\u2014]+)\)/g;
const DIGIT = '[\\d\\u0660-\\u0669]';

export function isolateReferences(text: string): string {
  return text.replace(NUMERIC_PARENS, (_whole, inner: string) => {
    const dashed = inner.replace(
      new RegExp(`(${DIGIT})\\s*[-\\u2013\\u2014]\\s*(?=${DIGIT})`, 'g'),
      '$1\u2013',
    );
    return `\u2066(${dashed})\u2069`;
  });
}

export function resolveSectionTitle(section: Section, lang: 'ar' | 'en'): string {
  const primary = section.title[lang];
  if (nonEmpty(primary)) return primary;
  const other = lang === 'ar' ? 'en' : 'ar';
  return section.title[other] ?? '';
}

export function resolveReference(section: Section, lang: 'ar' | 'en'): string | null {
  const reference = section.reference;
  if (!reference) return null;
  const primary = reference[lang];
  if (nonEmpty(primary)) return primary;
  return reference[lang === 'ar' ? 'en' : 'ar'] ?? null;
}

/** هل القسم فاصل يوضّح من أي ساعة أُخذت المزامير (يظهر في صلاة الستار)؟ */
export function isDividerSection(section: Section): boolean {
  return section.kind === 'divider';
}

/** عدد الفقرات التي تنقصها لغة معيّنة في ساعة كاملة. */
export function countMissing(paragraphs: readonly Paragraph[], lang: 'ar' | 'en'): number {
  return paragraphs.reduce((total, paragraph) => (nonEmpty(paragraph[lang]) ? total : total + 1), 0);
}

/** النص القبطي بحروف اللغة المعروضة: العربي بالحروف العربية، والإنجليزي باللاتينية. */
export interface ResolvedCoptic {
  text: string;
  language: 'ar' | 'en';
  dir: 'rtl' | 'ltr';
}

export function resolveCopticText(
  paragraph: Paragraph,
  lang: 'ar' | 'en',
): ResolvedCoptic | null {
  if (lang === 'ar') {
    return nonEmpty(paragraph.copticAr)
      ? { text: paragraph.copticAr, language: 'ar', dir: 'rtl' }
      : null;
  }
  return nonEmpty(paragraph.coptic)
    ? { text: paragraph.coptic, language: 'en', dir: 'ltr' }
    : null;
}
