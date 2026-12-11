import { formatNumber } from '../core';
import {
  isDividerSection,
  locateMark,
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

          const text = logicalText(resolved.text);
          // التحديد بيترسم بس لو الاقتباس المحفوظ لسه هو النص اللي عند الموضع،
          // أو لو الاقتباس لقي مكانه في الفقرة بعد أي تعديل.
          const paragraphMarks = marks
            .filter(
              (mark) =>
                mark.hourId === hourId &&
                mark.sectionIndex === index &&
                mark.paragraphIndex === paragraphIndex &&
                mark.lang === resolved.language,
            )
            .map((mark) => {
              const range = locateMark(text, mark);
              return range ? { id: mark.id, start: range.start, end: range.end } : null;
            })
            .filter((item): item is { id: string; start: number; end: number } => item !== null);
          const marked = paragraphMarks.length > 0;

          // القبطي بين قوسين زي طبعة المستخدم. رابط الكلمة الواحدة (U+2060)
          // بيمنع القوس إنه يقع لوحده في آخر السطر أو أوله.
          const copticRuns = coptic ? `(\u2060${coptic.text}\u2060)` : null;
          const copticNode =
            coptic && copticRuns ? (
              <p className="paragraph-coptic" lang={coptic.language} dir={coptic.dir}>
                {copticRuns}
              </p>
            ) : null;
          // لما القبطي ييجي في أول سطر عربي (زي صفحة المستخدم) بيتكتب جوه نفس
          // الفقرة، وبينه وبين أول كلمة عربية مسافة غير فاصلة عشان القوس ما ينفصلش.
          const copticLead =
            coptic && paragraph.copticBefore && copticRuns ? (
              <span
                className="paragraph-coptic paragraph-coptic--lead"
                lang={coptic.language}
                dir={coptic.dir}
              >
                {copticRuns}
                {'\u00a0'}
              </span>
            ) : null;

          return (
            <div
              key={`${section.id}-p-${paragraphIndex}`}
              className="paragraph-wrap"
              data-hour={hourId}
              data-section={index}
              data-p={paragraphIndex}
            >
              {/* مسار من غير سحب: زرار لكل سطر، بيظهر لما الكيبورد يوصله بس. */}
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
              <p
                className={classes}
                lang={resolved.language}
                dir={isLatin ? 'ltr' : 'rtl'}
                data-mark-text=""
              >
                {copticLead}
                {segmentByMarks(text, paragraphMarks).map((segment, segmentIndex) =>
                  segment.markId ? (
                    <mark className="hl" key={`${segment.markId}-${segmentIndex}`} data-mark-id={segment.markId}>
                      {segment.text}
                    </mark>
                  ) : (
                    <span key={`plain-${segmentIndex}`}>{segment.text}</span>
                  ),
                )}
              </p>
              {coptic && !paragraph.copticBefore ? copticNode : null}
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
