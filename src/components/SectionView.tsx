import { displayDigits, formatNumber } from '../core';
import { toCopticNumeral } from '../core/liturgy/numerals';
import { CopticCross } from './Ornament';
import {
  isDividerSection,
  isolateReferences,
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
import { useMarks, useMarksActions, useSettings } from '../state/AppState';

interface SectionViewProps {
  section: Section;
  language: LanguageCode;
  index: number;
  hourId: HourId;
  /** فتح ملاحظة مربوطة بتحديد من جوه الصلاة نفسها. */
  onOpenNote?: (markId: string) => void;
}

/** ملاحظة تحريرية: مقفولة في الأصل، وبتتفتح بس لما القارئ يلمس أيقونة المعلومات. */
function EditorialNote({ text, gap = false }: { text: string; gap?: boolean }) {
  const t = useT();
  return (
    <details className={gap ? 'reader-note-details reader-note-details--gap' : 'reader-note-details'}>
      <summary className="reader-note-details__summary">
        <span className="reader-note-details__icon" aria-hidden="true">
          i
        </span>
        <span className="reader-note-details__label">{t('editorialNoteLabel')}</span>
      </summary>
      <p className="reader-note-details__body">{text}</p>
    </details>
  );
}

/** رقم القسم: قبطي كبير وتحته العربي، أو عربي بس حسب اختيار القارئ. */
function SectionNumeral({
  value,
  language,
  numerals,
}: {
  value: number;
  language: LanguageCode;
  numerals: 'coptic' | 'arabic';
}) {
  const coptic = numerals === 'coptic' ? toCopticNumeral(value) : null;
  const arabic = formatNumber(value, language);
  if (!coptic) return <span className="numeral numeral--arabic">{arabic}</span>;
  return (
    <span className="numeral numeral--coptic">
      <span className="numeral__coptic">{coptic}</span>
      <span className="numeral__arabic">{arabic}</span>
    </span>
  );
}

export function SectionView({ section, language, index, hourId, onOpenNote }: SectionViewProps) {
  const t = useT();
  const { sectionNumerals } = useSettings();
  const marks = useMarks();
  const { addParagraph, remove } = useMarksActions();
  const title = displayDigits(isolateReferences(resolveSectionTitle(section, language)), language);
  const rawReference = resolveReference(section, language);
  const reference = rawReference ? displayDigits(rawReference, language) : null;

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
        <span className="reader-section__kicker">
          <SectionNumeral value={index + 1} language={language} numerals={sectionNumerals} />
        </span>
        <h2 className="reader-section__title" id={`section-title-${index}`}>
          {title}
        </h2>
        {reference ? <p className="reader-section__reference">{reference}</p> : null}
      </header>

      {section.note ? <EditorialNote text={displayDigits(section.note, language)} /> : null}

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
              return range
                ? {
                    id: mark.id,
                    start: range.start,
                    end: range.end,
                    hasNote: Boolean(mark.note && mark.note.trim()),
                  }
                : null;
            })
            .filter(
              (item): item is { id: string; start: number; end: number; hasNote: boolean } =>
                item !== null,
            );
          const marked = paragraphMarks.length > 0;
          const notedIds = new Set(paragraphMarks.filter((m) => m.hasNote).map((m) => m.id));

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

          const existing = marks.find(
            (mark) =>
              mark.hourId === hourId &&
              mark.sectionIndex === index &&
              mark.paragraphIndex === paragraphIndex &&
              mark.lang === resolved.language,
          );
          // الدوسة على الآية بتعلّمها (وتتحفظ في المحفوظات) أو تشيل التعلم.
          // الآية اللي عليها ملاحظة بتفتح الملاحظة بدل ما تتمسح بالغلط.
          const toggleParagraph = (target: { language: 'ar' | 'en'; text: string }) => {
            if (existing) {
              if (existing.note && existing.note.trim().length > 0) {
                onOpenNote?.(existing.id);
                return;
              }
              remove(existing.id);
              return;
            }
            addParagraph({
              hourId,
              sectionIndex: index,
              paragraphIndex,
              lang: target.language,
              text: target.text,
              sectionTitle: { ar: section.title.ar, en: section.title.en },
            });
          };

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
                role="button"
                tabIndex={0}
                aria-pressed={marked}
                aria-label={marked ? t('a11yLineMarked') : t('a11yMarkLine')}
                onClick={() => toggleParagraph(resolved)}
                onKeyDown={(event) => {
                  if (event.key !== 'Enter' && event.key !== ' ') return;
                  event.preventDefault();
                  toggleParagraph(resolved);
                }}
              >
                {/* إضاءة أول القسم: صليب في ميدالية مذهّبة، وأول سطر بيلتفّ
                    حواليها. الحرف الأول نفسه ما بيتغيّرش — فصله بيكسر وصل
                    الحروف العربية ويخلي الكلمة تبان غلط. */}
                {paragraphIndex === 0 ? (
                  <span className="reader-illum" aria-hidden="true">
                    <CopticCross size={17} />
                  </span>
                ) : null}
                {copticLead}
                {segmentByMarks(text, paragraphMarks).map((segment, segmentIndex) =>
                  segment.markId ? (
                    notedIds.has(segment.markId) ? (
                      <mark
                        className="hl hl--noted"
                        key={`${segment.markId}-${segmentIndex}`}
                        data-mark-id={segment.markId}
                        role="button"
                        tabIndex={0}
                        title={t('openNoteHint')}
                        onClick={() => onOpenNote?.(segment.markId as string)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault();
                            onOpenNote?.(segment.markId as string);
                          }
                        }}
                      >
                        {displayDigits(segment.text, language)}
                        <span className="hl__note-dot" aria-hidden="true" />
                      </mark>
                    ) : (
                      <mark className="hl" key={`${segment.markId}-${segmentIndex}`} data-mark-id={segment.markId}>
                        {displayDigits(segment.text, language)}
                      </mark>
                    )
                  ) : (
                    <span key={`plain-${segmentIndex}`}>{displayDigits(segment.text, language)}</span>
                  ),
                )}
              </p>
              {coptic && !paragraph.copticBefore ? copticNode : null}
              {paragraph.note ? <EditorialNote text={displayDigits(paragraph.note, language)} /> : null}
            </div>
          );
        })}
        {bodyGaps > 0 ? (
          <EditorialNote
            text={
              language === 'ar'
                ? t('missingArabicLines', { n: formatNumber(bodyGaps, language) })
                : t('missingEnglishLines', { n: formatNumber(bodyGaps, language) })
            }
            gap
          />
        ) : null}
      </div>
    </section>
  );
}
