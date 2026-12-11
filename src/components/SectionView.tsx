import { formatNumber } from '../core';
import {
  isDividerSection,
  resolveCopticText,
  resolveParagraphText,
  resolveReference,
  resolveSectionTitle,
} from '../core';
import type { LanguageCode, Section } from '../core';
import { useT } from '../hooks/useT';

interface SectionViewProps {
  section: Section;
  language: LanguageCode;
  index: number;
}

export function SectionView({ section, language, index }: SectionViewProps) {
  const t = useT();
  const title = resolveSectionTitle(section, language);
  const reference = resolveReference(section, language);

  if (isDividerSection(section)) {
    return (
      <section className="reader-divider" aria-label={title}>
        <span className="reader-divider__line" aria-hidden="true" />
        <span className="reader-divider__label">{title}</span>
        <span className="reader-divider__line" aria-hidden="true" />
      </section>
    );
  }

  const resolvedList = section.paragraphs.map((paragraph) => ({
    paragraph,
    resolved: resolveParagraphText(paragraph, language),
  }));
  // السطور الإرشادية ليست نصًا يُصلّى، فلا تُحسب فراغًا ولا تُعرض بالإنجليزية.
  const bodyGaps = resolvedList.filter(
    (item) => (!item.resolved || item.resolved.fellBack) && !item.paragraph.rubric,
  ).length;

  return (
    <section className="reader-section" id={`section-${index}`} aria-labelledby={`section-title-${index}`}>
      <header className="reader-section__header">
        <span className="reader-section__kicker">{formatNumber(index + 1, language)}</span>
        <h2 className="reader-section__title" id={`section-title-${index}`}>
          {title}
        </h2>
        {reference ? <p className="reader-section__reference">{reference}</p> : null}
      </header>

      {section.note ? <p className="reader-note">{section.note}</p> : null}

      <div className="reader-section__body">
        {section.paragraphs.map((paragraph, paragraphIndex) => {
          const resolved = resolveParagraphText(paragraph, language);
          if (!resolved || resolved.fellBack) return null;
          const coptic = resolveCopticText(paragraph, language);
          const isLatin = resolved.language === 'en';
          const classes = [
            'paragraph',
            `paragraph--${paragraph.type}`,
            isLatin ? 'paragraph--latin' : 'paragraph--arabic',
            paragraph.alignment === 'block' ? 'paragraph--block' : '',
          ]
            .filter(Boolean)
            .join(' ');

          return (
            <div
              key={`${section.id}-p-${paragraphIndex}`}
              className="paragraph-wrap"
              data-section={index}
              data-p={paragraphIndex}
            >
              <p className={classes} lang={resolved.language} dir={isLatin ? 'ltr' : 'rtl'}>
                {resolved.text}
              </p>
              {coptic ? (
                <p className="paragraph-coptic" lang={coptic.language} dir={coptic.dir}>
                  {coptic.text}
                </p>
              ) : null}
              {paragraph.note ? <p className="reader-note">{paragraph.note}</p> : null}
            </div>
          );
        })}
        {bodyGaps > 0 ? (
          <p className="reader-note reader-note--gap">
            {language === 'ar'
              ? t('missingArabicLines', { n: formatNumber(bodyGaps, language) })
              : t('missingEnglishLines', { n: formatNumber(bodyGaps, language) })}
          </p>
        ) : null}
      </div>
    </section>
  );
}
