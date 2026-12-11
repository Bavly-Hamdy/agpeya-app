import { Fragment } from 'react';
import { formatNumber } from '../core';
import {
  isDividerSection,
  logicalText,
  resolveCopticText,
  resolveParagraphText,
  resolveReference,
  resolveSectionTitle,
  segmentByMarks,
} from '../core';
import type { HourId, LanguageCode, Section } from '../core';
import { useT } from '../hooks/useT';
import { useMarks, useMarksActions } from '../state/AppState';

interface SectionViewProps {
  section: Section;
  language: LanguageCode;
  index: number;
  hourId: HourId;
}

export function SectionView({ section, language, index, hourId }: SectionViewProps) {
  const t = useT();
  const marks = useMarks();
  const { addParagraph } = useMarksActions();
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

          const marked = marks.some(
            (mark) =>
              mark.hourId === hourId &&
              mark.sectionIndex === index &&
              mark.paragraphIndex === paragraphIndex &&
              mark.lang === resolved.language,
          );

          // آخر صف في سلسلة معدودة بياخد خط شعري يقفلها، عشان مايتلخبطش
          // مع القسم اللي بعدها وهو بيقرأ بأكبر خط.
          const closesCount = Boolean(paragraph.count) && !section.paragraphs[paragraphIndex + 1]?.count;

          return (
            <Fragment key={`${section.id}-p-${paragraphIndex}`}>
            <div
              className={paragraph.count ? 'paragraph-wrap paragraph-wrap--counted' : 'paragraph-wrap'}
              data-hour={hourId}
              data-section={index}
              data-p={paragraphIndex}
            >
              {paragraph.count ? (
                <span className="paragraph__count" aria-hidden="true">
                  {formatNumber(paragraph.count.index, language)}
                </span>
              ) : (
                /* مسار من غير سحب: زرار لكل سطر، بيظهر لما الكيبورد يوصله بس. */
                <button
                  type="button"
                  className="paragraph__mark"
                  aria-pressed={marked}
                  aria-label={marked ? t('a11yLineMarked') : t('a11yMarkLine')}
                  onClick={() =>
                    addParagraph({
                      hourId,
                      sectionIndex: index,
                      paragraphIndex,
                      lang: resolved.language,
                      text: resolved.text,
                      sectionTitle: { ar: section.title.ar, en: section.title.en },
                    })
                  }
                >
                  {marked ? t('a11yLineMarked') : t('a11yMarkLine')}
                </button>
              )}
              <p
                className={classes}
                lang={resolved.language}
                dir={isLatin ? 'ltr' : 'rtl'}
                data-mark-text=""
              >
                {segmentByMarks(
                  logicalText(resolved.text),
                  marks
                    .filter(
                      (mark) =>
                        mark.hourId === hourId &&
                        mark.sectionIndex === index &&
                        mark.paragraphIndex === paragraphIndex &&
                        mark.lang === resolved.language,
                    )
                    .map((mark) => ({ id: mark.id, start: mark.start, end: mark.end })),
                ).map((segment, segmentIndex) =>
                  segment.markId ? (
                    <mark className="hl" key={`${segment.markId}-${segmentIndex}`} data-mark-id={segment.markId}>
                      {segment.text}
                    </mark>
                  ) : (
                    <span key={`plain-${segmentIndex}`}>{segment.text}</span>
                  ),
                )}
              </p>
              {coptic ? (
                <p className="paragraph-coptic" lang={coptic.language} dir={coptic.dir}>
                  {coptic.text}
                </p>
              ) : null}
              {paragraph.note ? <p className="reader-note">{paragraph.note}</p> : null}
            </div>
            {closesCount ? <span className="counted-end" aria-hidden="true" /> : null}
            </Fragment>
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
