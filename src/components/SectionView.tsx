import { useEffect, useState } from 'react';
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

/** حالة شريط الأدوات اللي بيطلع فوق التحديد أو فوق تحديد محفوظ. */
type ReaderSelection =
  | { kind: 'range'; paragraphIndex: number; start: number; end: number; text: string; x: number; y: number }
  | { kind: 'mark'; markId: string; hasNote: boolean; x: number; y: number };

/** أقرب فقرة لعقدة في الـDOM (التحديد ممكن يبدأ من نص جوه span). */
function paragraphElementOf(node: Node | null): HTMLElement | null {
  let current: Node | null = node;
  while (current) {
    if (current instanceof HTMLElement && current.classList.contains('paragraph')) return current;
    current = current.parentNode;
  }
  return null;
}

/**
 * بداية ونهاية التحديد بالمحارف جوه الفقرة. القبطي اللي في أول سطر بيتشال من
 * الحساب لأنه مش جزء من نص الفقرة العربي.
 */
function offsetsIn(paragraph: HTMLElement, range: Range): { start: number; end: number } | null {
  try {
    const lead = paragraph.querySelector('.paragraph-coptic--lead');
    const leadLength = lead ? (lead.textContent ?? '').length : 0;
    const before = range.cloneRange();
    before.selectNodeContents(paragraph);
    before.setEnd(range.startContainer, range.startOffset);
    const start = Math.max(0, before.toString().length - leadLength);
    const through = range.cloneRange();
    through.selectNodeContents(paragraph);
    through.setEnd(range.endContainer, range.endOffset);
    const end = Math.max(0, through.toString().length - leadLength);
    return { start, end };
  } catch {
    return null;
  }
}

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

  /**
   * تحديد جزء من نص المزمور: التطبيق بيسيب المتصفح يعمل تحديد عادي جوه القارئ،
   * وبعدين بيرسم شريط أدوات بتاعه فوق التحديد. التحديد بيتخزن كمدى (بداية
   * ونهاية بالمحارف) جوه الفقرة، مش الفقرة كلها.
   */
  const [sel, setSel] = useState<ReaderSelection | null>(null);

  useEffect(() => {
    const readSelection = () => {
      const selection = window.getSelection();
      if (!selection || selection.isCollapsed || selection.rangeCount === 0) {
        setSel((current) => (current && current.kind === 'range' ? null : current));
        return;
      }
      const range = selection.getRangeAt(0);
      const startEl = paragraphElementOf(range.startContainer);
      const endEl = paragraphElementOf(range.endContainer);
      if (!startEl || startEl !== endEl) {
        setSel(null);
        return;
      }
      const wrap = startEl.closest('.paragraph-wrap');
      const paragraphIndex = Number(wrap?.getAttribute('data-p'));
      if (!Number.isFinite(paragraphIndex)) {
        setSel(null);
        return;
      }
      const offsets = offsetsIn(startEl, range);
      if (!offsets || offsets.end - offsets.start < 1) {
        setSel(null);
        return;
      }
      const rect = range.getBoundingClientRect();
      setSel({
        kind: 'range',
        paragraphIndex,
        start: offsets.start,
        end: offsets.end,
        text: range.toString(),
        x: rect.left + rect.width / 2,
        y: rect.top,
      });
    };
    document.addEventListener('selectionchange', readSelection);
    return () => document.removeEventListener('selectionchange', readSelection);
  }, []);

  const clearSelection = () => {
    window.getSelection()?.removeAllRanges();
    setSel(null);
  };

  const markSelection = () => {
    if (!sel || sel.kind !== 'range') return;
    const paragraph = section.paragraphs[sel.paragraphIndex];
    if (!paragraph) return;
    const resolved = resolveParagraphText(paragraph, language);
    if (!resolved) return;
    add({
      hourId,
      sectionIndex: index,
      paragraphIndex: sel.paragraphIndex,
      lang: resolved.language,
      start: sel.start,
      end: sel.end,
      quote: sel.text,
      note: null,
      sectionTitle: { ar: section.title.ar, en: section.title.en },
    });
    clearSelection();
  };

  const { add, addParagraph, remove } = useMarksActions();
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
                      <mark
                        className="hl"
                        key={`${segment.markId}-${segmentIndex}`}
                        data-mark-id={segment.markId}
                        role="button"
                        tabIndex={0}
                        onClick={(event) => {
                          const rect = event.currentTarget.getBoundingClientRect();
                          setSel({
                            kind: 'mark',
                            markId: segment.markId as string,
                            hasNote: false,
                            x: rect.left + rect.width / 2,
                            y: rect.top,
                          });
                        }}
                      >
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

      {/* شريط أدوات التطبيق فوق التحديد: مفيش قائمة المتصفح ولا كوبي/بحث. */}
      {sel ? (
        <div
          className="sel-bar"
          style={{ left: `${sel.x}px`, top: `${sel.y}px` }}
          onMouseDown={(event) => event.preventDefault()}
        >
          {sel.kind === 'range' ? (
            <>
              <button type="button" className="sel-bar__btn sel-bar__btn--primary" onClick={markSelection}>
                {t('markSelected')}
              </button>
              <button type="button" className="sel-bar__btn" onClick={clearSelection}>
                {t('cancel')}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="sel-bar__btn sel-bar__btn--primary"
                onClick={() => {
                  remove(sel.markId);
                  setSel(null);
                }}
              >
                {t('removeMark')}
              </button>
              {sel.hasNote ? (
                <button
                  type="button"
                  className="sel-bar__btn"
                  onClick={() => {
                    onOpenNote?.(sel.markId);
                    setSel(null);
                  }}
                >
                  {t('openNoteHint')}
                </button>
              ) : null}
              <button type="button" className="sel-bar__btn" onClick={() => setSel(null)}>
                {t('cancel')}
              </button>
            </>
          )}
        </div>
      ) : null}
    </section>
  );
}
