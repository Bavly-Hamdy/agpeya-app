import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { MouseEvent as ReactMouseEvent, TouchEvent as ReactTouchEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  displayDigits,
  formatNumber,
  getHourSummary,
  loadHour,
  localizedText,
  nextHourId,
  previousHourId,
  progressRatio,
  logicalText,
  resolveCopticText,
  resolveParagraphText,
  resolveRestoreIndex,
  sectionTitleAt,
} from '../core';
import type { Hour, HourId } from '../core';
import { Banner } from '../components/Banner';
import { ContentsDialog } from '../components/ContentsDialog';
import { AudioSheet } from '../components/AudioSheet';
import { audioFor } from '../core/audio/catalog';
import { IconButton } from '../components/IconButton';
import { ProgressBar } from '../components/ProgressBar';
import { ReaderToolbar } from '../components/ReaderToolbar';
import { SectionView } from '../components/SectionView';
import { AppHeader } from '../components/AppHeader';
import { CloseIcon, ListIcon, ListenIcon, MarkIcon, MoonIcon } from '../components/icons';
import { MAX_MARKS } from '../core/marks/store';
import { findInHour } from '../core/search/inHour';
import type { InHourParagraph } from '../core/search/inHour';
import { NoteSheet } from '../components/NoteSheet';
import { VerseShareSheet } from '../components/VerseShareSheet';
import type { VerseImageInput } from '../platform/share';
import { personalPace, remainingMinutes, WORDS_PER_MINUTE } from '../core/reading/timeEstimate';
import {
  TIMER_CHOICES,
  clockLabel,
  remainingMs,
  suggestMinutes,
} from '../core/reading/prayerTimer';
import { useT } from '../hooks/useT';
import { navigate, goBack } from '../router';
import { useMarks, useMarksActions, useReading, useReadingActions, useSettings, useSettingsActions } from '../state/AppState';

type LoadState =
  | { status: 'loading' }
  | { status: 'ready'; hour: Hour }
  | { status: 'error'; message: string };

const SAVE_DEBOUNCE_MS = 600;
/** لمدة إضاءة الفقرة اللي البحث نطّ ليها. */
const HIT_FLASH_MS = 1800;
/** نسبة من ارتفاع الشاشة تُعتبر "السطر الحالي" */
const ACTIVE_LINE_RATIO = 0.3;

export function HourScreen({
  hourId,
  section,
  mark,
}: {
  hourId: HourId;
  section?: number;
  mark?: string;
}) {
  const t = useT();
  const { language, fontStep, keepAwake, prayerScroll, prayerDim } = useSettings();
  const { setPrayerScroll, setPrayerDim } = useSettingsActions();
  const { savePosition, progressFor } = useReadingActions();
  const reading = useReading();
  const marks = useMarks();
  const { add: addMark, setNote } = useMarksActions();
  const summary = getHourSummary(hourId);

  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [reloadToken, setReloadToken] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [activeParagraph, setActiveParagraph] = useState({ sectionIndex: 0, paragraphIndex: 0 });
  const [restoredTitle, setRestoredTitle] = useState<string | null>(null);
  const [audioOpen, setAudioOpen] = useState(false);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [contentsOpen, setContentsOpen] = useState(false);
  // بحث جوه نص الساعة: بنطّ للفقرة اللي فيها الكلمة بدل ما نفلتر النص.
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchAt, setSearchAt] = useState(0);
  // مؤقت «صلّي معايا»: عدّاد هادي جوّه القارئ، من غير صوت ولا إشعار.
  const [timerPick, setTimerPick] = useState(false);
  const [timerEnd, setTimerEnd] = useState<number | null>(null);
  const [timerMinutes, setTimerMinutes] = useState(0);
  const [timerNow, setTimerNow] = useState(() => Date.now());
  const [pending, setPending] = useState<PendingSelection | null>(null);
  // التحديد بيتخزّن في ref كمان: ضغطة الزرار بتلغي التحديد قبل ما الـ click يوصل.
  const pendingRef = useRef<PendingSelection | null>(null);
  const clearTimer = useRef<number | null>(null);
  const [noteTarget, setNoteTarget] = useState<NoteTarget | null>(null);
  const [prayerMode, setPrayerMode] = useState(false);
  const [shareInput, setShareInput] = useState<VerseImageInput | null>(null);
  const [shareName, setShareName] = useState('agpeya-verse.png');
  const [slide, setSlide] = useState<'next' | 'prev' | null>(null);
  // مكان شريط «علّم»: فوق التحديد نفسه عشان ما يغطّيش الكلام.
  const [barTop, setBarTop] = useState<number | null>(null);
  const barRef = useRef<HTMLDivElement | null>(null);
  const swipeRef = useRef<{ x: number; y: number; t: number } | null>(null);
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);
  /** الشاشة بتفضل صاحية في القارئ طول ما الإعداد مفتوح، أو في وضع الصلاة. */
  const stayAwake = prayerMode || keepAwake;

  /**
   * تمرير تلقائي في وضع الصلاة: الصفحة بتمشي لوحدها بسرعة يختارها المستخدم.
   * أي لمسة من المستخدم بتوقّفه مؤقتًا (٣ ثواني) وبعدها بيكمّل من مكانه،
   * عشان لو حب يقرأ سطر بالراحة ما يلاقيش الصفحة سبقته.
   */
  const scrollPausedUntil = useRef(0);
  useEffect(() => {
    if (!prayerMode || prayerScroll === 'off') return;
    const speed = prayerScroll === 'slow' ? 10 : prayerScroll === 'medium' ? 20 : 34;
    let frame = 0;
    let last = performance.now();
    let carry = 0;
    const step = (now: number) => {
      const dt = Math.min(now - last, 100);
      last = now;
      if (now >= scrollPausedUntil.current) {
        const doc = document.documentElement;
        const max = doc.scrollHeight - window.innerHeight;
        if (window.scrollY < max - 1) {
          carry += (speed * dt) / 1000;
          const whole = Math.floor(carry);
          if (whole > 0) {
            window.scrollBy(0, whole);
            carry -= whole;
          }
        }
      }
      frame = window.requestAnimationFrame(step);
    };
    frame = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(frame);
  }, [prayerMode, prayerScroll]);

  useEffect(() => {
    if (!prayerMode) return;
    const hold = () => {
      scrollPausedUntil.current = performance.now() + 3000;
    };
    window.addEventListener('touchstart', hold, { passive: true });
    window.addEventListener('pointerdown', hold, { passive: true });
    window.addEventListener('wheel', hold, { passive: true });
    return () => {
      window.removeEventListener('touchstart', hold);
      window.removeEventListener('pointerdown', hold);
      window.removeEventListener('wheel', hold);
    };
  }, [prayerMode]);

  /**
   * وضع الصلاة: نص بس والشاشة مابتقفلش. قفل الشاشة بيتبعت من المتصفح/الويب-فيو
   * وبيترجع لوحده لما الوضع يتقفل أو الصفحة تختفي.
   */
  useEffect(() => {
    if (!stayAwake) return;
    let released = false;
    const wakeLock = (navigator as Navigator & {
      wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
    }).wakeLock;
    wakeLock
      ?.request('screen')
      .then((lock) => {
        if (released) void lock.release();
        else wakeLockRef.current = lock;
      })
      .catch(() => {
        // الجهاز مش سامح بقفل الشاشة؛ الوضع بيفضل شغال بدون القفل.
      });
    return () => {
      released = true;
      void wakeLockRef.current?.release();
      wakeLockRef.current = null;
    };
  }, [stayAwake]);

  const sectionRefs = useRef<Array<HTMLElement | null>>([]);
  const offsetsRef = useRef<number[]>([]);
  const restoredForRef = useRef<HourId | null>(null);
  const pendingIndexRef = useRef<number | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const hourRef = useRef<Hour | null>(null);

  // تحميل الساعة عند الطلب فقط (ملف JSON منفصل لكل ساعة).
  useEffect(() => {
    let alive = true;
    setState({ status: 'loading' });
    loadHour(hourId)
      .then((hour) => {
        if (!alive) return;
        hourRef.current = hour;
        setState({ status: 'ready', hour });
      })
      .catch((error: unknown) => {
        if (!alive) return;
        setState({ status: 'error', message: error instanceof Error ? error.message : String(error) });
      });
    return () => {
      alive = false;
    };
  }, [hourId, reloadToken]);

  const measureOffsets = useCallback(() => {
    paragraphOffsetsRef.current.clear();
    const scrollY = window.scrollY;
    offsetsRef.current = sectionRefs.current.map((element) =>
      element ? element.getBoundingClientRect().top + scrollY : Number.POSITIVE_INFINITY,
    );
  }, []);

  /**
   * مواضع الفقرات بتتقاس مرة واحدة لكل قسم وبتتخزّن. قبل كده كانت بتتقاس
   * بـ getBoundingClientRect جوه حلقة التمرير كل فريم، وده كان بيفرض layout
   * متزامن كل فريم على صفحة فيها ٤٠٠ فقرة — وده اللي كان بيعمل التقطيع.
   */
  const paragraphOffsetsRef = useRef<Map<number, number[]>>(new Map());

  const measureParagraphs = useCallback((sectionIndex: number) => {
    const slot = sectionRefs.current[sectionIndex];
    if (!slot) return [];
    const scrollY = window.scrollY;
    const offsets = Array.from(slot.querySelectorAll<HTMLElement>('.paragraph-wrap[data-p]')).map(
      (node) => node.getBoundingClientRect().top + scrollY,
    );
    paragraphOffsetsRef.current.set(sectionIndex, offsets);
    return offsets;
  }, []);

  const updateActiveParagraph = useCallback(
    (sectionIndex: number) => {
      const offsets =
        paragraphOffsetsRef.current.get(sectionIndex) ?? measureParagraphs(sectionIndex);
      if (offsets.length === 0) return;
      const line = window.scrollY + window.innerHeight * ACTIVE_LINE_RATIO;
      let best = 0;
      for (let i = 0; i < offsets.length; i += 1) {
        const top = offsets[i];
        if (top !== undefined && top <= line) best = i;
        else break;
      }
      setActiveParagraph((current) =>
        current.sectionIndex === sectionIndex && current.paragraphIndex === best
          ? current
          : { sectionIndex, paragraphIndex: best },
      );
    },
    [measureParagraphs],
  );

  const computeActiveIndex = useCallback((): number => {
    const offsets = offsetsRef.current;
    if (offsets.length === 0) return 0;
    const threshold = window.scrollY + window.innerHeight * ACTIVE_LINE_RATIO;
    let index = 0;
    for (let i = 0; i < offsets.length; i += 1) {
      const offset = offsets[i];
      if (offset === undefined) break;
      if (offset <= threshold) index = i;
      else break;
    }
    return index;
  }, []);

  const scrollToSection = useCallback((index: number) => {
    const element = sectionRefs.current[index];
    if (!element) return;
    element.scrollIntoView({ block: 'start', behavior: 'auto' });
  }, []);

  const flushSave = useCallback(() => {
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    const index = pendingIndexRef.current;
    const hour = hourRef.current;
    if (index === null || !hour) return;
    pendingIndexRef.current = null;
    savePosition(hourId, index, {
      ar: sectionTitleAt(hour, index, 'ar'),
      en: sectionTitleAt(hour, index, 'en'),
    });
  }, [hourId, savePosition]);

  const queueSave = useCallback(
    (index: number) => {
      pendingIndexRef.current = index;
      if (saveTimerRef.current !== null) window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = window.setTimeout(flushSave, SAVE_DEBOUNCE_MS);
    },
    [flushSave],
  );

  // استعادة آخر موضع مرة واحدة لكل ساعة.
  useEffect(() => {
    if (state.status !== 'ready') return;
    if (restoredForRef.current === hourId) return;
    restoredForRef.current = hourId;

    const hour = state.hour;
    const explicit = section === undefined ? null : Math.min(Math.max(0, section), hour.sections.length - 1);
    // لكل صلاة موضعها المحفوظ لوحدها: نفس الصلاة بترجع لمكانها، وصلاة جديدة من الأول.
    const saved = progressFor(hourId);
    const index = explicit ?? resolveRestoreIndex(saved, hour.sections.length);
    setActiveIndex(index);

    let cancelled = false;
    const apply = () => {
      if (cancelled) return;
      // أول حاجة: الشاشة تبدأ من فوق، عشان مفيش موضع قديم من شاشة تانية يتسرّب.
      window.scrollTo({ top: 0 });
      measureOffsets();
      if (explicit !== null) {
        // جاي من رابط سطر معيّن: بنروح له على طول، ومفيش تنبيه استعادة.
        scrollToSection(index);
        // جاي من صفحة التحديدات: ننزل على التحديد نفسه لا على أول القسم.
        if (mark) {
          const node = document.querySelector<HTMLElement>(`[data-mark-id="${CSS.escape(mark)}"]`);
          if (node) node.scrollIntoView({ block: 'center', behavior: 'auto' });
        }
        queueSave(index);
      } else if (index > 0) {
        // رجع لنفس الصلاة اللي كان واقف في نصها: يكمل من مكانه.
        scrollToSection(index);
        setRestoredTitle(sectionTitleAt(hour, index, language));
      }
    };
    // الخطوط تُحمَّل بعد أول رسم وتغيّر أطوال النص، فننتظرها قبل التمرير.
    const fonts = document.fonts;
    const ready = fonts && fonts.ready ? fonts.ready : Promise.resolve();
    void ready.then(() => window.setTimeout(apply, 40));
    return () => {
      cancelled = true;
    };
    // language مقصود عدم متابعته هنا: تغيير اللغة لا يعيد التمرير.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, hourId, measureOffsets, scrollToSection, section, mark, queueSave, language]);

  // متابعة القسم الحالي أثناء التمرير.
  useEffect(() => {
    if (state.status !== 'ready') return;
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const index = computeActiveIndex();
        setActiveIndex((current) => (current === index ? current : index));
        updateActiveParagraph(index);
        queueSave(index);
      });
    };

    const onResize = () => {
      measureOffsets();
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    const fonts = document.fonts;
    if (fonts && typeof fonts.ready?.then === 'function') {
      void fonts.ready.then(measureOffsets);
    }

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [state, computeActiveIndex, measureOffsets, queueSave, updateActiveParagraph]);

  // إعادة القياس عند تغيير اللغة أو حجم الخط (الأطوال تتغيّر).
  useEffect(() => {
    if (state.status !== 'ready') return;
    const frame = window.requestAnimationFrame(measureOffsets);
    return () => window.cancelAnimationFrame(frame);
  }, [state, language, fontStep, measureOffsets]);

  // إخفاء تأكيد الحفظ بعد فترة قصيرة.
  useEffect(() => {
    if (!saveStatus) return;
    const timer = window.setTimeout(() => setSaveStatus(null), 4000);
    return () => window.clearTimeout(timer);
  }, [saveStatus]);

  // إخفاء تنبيه الاستعادة تلقائيًا بعد فترة قصيرة.
  useEffect(() => {
    if (!restoredTitle) return;
    const timer = window.setTimeout(() => setRestoredTitle(null), 9000);
    return () => window.clearTimeout(timer);
  }, [restoredTitle]);

  // حفظ أي تغيير معلّق عند مغادرة الشاشة أو تصغير التطبيق.
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flushSave();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      flushSave();
    };
  }, [flushSave]);

  // تحديد الجملة: بنقيس المواضع على النص المنطقي جوه الفقرة نفسها.
  useEffect(() => {
    if (state.status !== 'ready') return;
    const keep = (next: PendingSelection | null) => {
      pendingRef.current = next;
      setPending(next);
    };
    const cancelClear = () => {
      if (clearTimer.current !== null) {
        window.clearTimeout(clearTimer.current);
        clearTimer.current = null;
      }
    };
    const read = () => {
      const selection = window.getSelection();
      if (!selection || selection.isCollapsed || selection.rangeCount === 0) {
        // مسح التحديد بيحصل بمجرد لمس الزرار، فبنستنى لحظة قبل ما نشيل الشريط.
        if (pendingRef.current && clearTimer.current === null) {
          clearTimer.current = window.setTimeout(() => {
            clearTimer.current = null;
            pendingRef.current = null;
            setPending(null);
          }, 900);
        }
        return;
      }
      cancelClear();
      const range = selection.getRangeAt(0);
      const wrapOf = (node: Node | null): HTMLElement | null => {
        if (!node) return null;
        const element = node.nodeType === Node.TEXT_NODE ? node.parentElement : (node as Element);
        return element ? (element.closest('.paragraph-wrap') as HTMLElement | null) : null;
      };
      const wrap = wrapOf(range.startContainer);
      if (!wrap || wrap !== wrapOf(range.endContainer)) {
        keep(null);
        return;
      }
      const paragraph = wrap.querySelector<HTMLElement>('p[data-mark-text]');
      if (!paragraph || !paragraph.contains(range.startContainer) || !paragraph.contains(range.endContainer)) {
        keep(null);
        return;
      }
      const start = offsetWithin(paragraph, range.startContainer, range.startOffset);
      const end = offsetWithin(paragraph, range.endContainer, range.endOffset);
      const full = paragraph.textContent ?? '';
      const isGap = (ch: string | undefined): boolean => !ch || /\s/.test(ch);
      let from = Math.min(start, end);
      let to = Math.max(start, end);
      // التحديد بيتوسّع لحدود الكلمة: مفيش اقتباس بيبدأ أو بيخلص في نص كلمة.
      while (from > 0 && !isGap(full[from - 1])) from -= 1;
      while (to < full.length && !isGap(full[to])) to += 1;
      // المسافات على الأطراف بتتشال من الحدود نفسها، عشان التحديد يلزق في الكلمة.
      const raw = full.slice(from, to);
      const lead = raw.length - raw.trimStart().length;
      const quote = raw.trim();
      if (quote.length < 2) {
        keep(null);
        return;
      }
      keep({
        sectionIndex: Number(wrap.dataset.section ?? 0),
        paragraphIndex: Number(wrap.dataset.p ?? 0),
        lang: paragraph.getAttribute('lang') === 'en' ? 'en' : 'ar',
        start: from + lead,
        end: from + lead + quote.length,
        quote,
      });
    };
    document.addEventListener('selectionchange', read);
    return () => {
      document.removeEventListener('selectionchange', read);
      cancelClear();
    };
  }, [state.status]);

  const activeMark = marks.find(
    (mark) =>
      mark.hourId === hourId &&
      mark.sectionIndex === activeParagraph.sectionIndex &&
      mark.paragraphIndex === activeParagraph.paragraphIndex &&
      mark.lang === language,
  );

  /** تحديد السطر الحالي بالكامل — المسار اللي مابيحتاجش سحب على الشاشة. */
  const markActiveLine = () => {
    if (state.status !== 'ready') return;
    const { sectionIndex, paragraphIndex } = activeParagraph;
    const section = state.hour.sections[sectionIndex];
    const paragraph = section?.paragraphs[paragraphIndex];
    if (!section || !paragraph) return;
    const resolved = resolveParagraphText(paragraph, language);
    if (!resolved || resolved.fellBack) return;
    const lang = resolved.language;
    const existing = marks.find(
      (mark) =>
        mark.hourId === hourId &&
        mark.sectionIndex === sectionIndex &&
        mark.paragraphIndex === paragraphIndex &&
        mark.lang === lang,
    );
    if (existing) {
      setNoteTarget({ mode: 'edit', id: existing.id, quote: existing.quote, note: existing.note ?? '' });
      return;
    }
    const text = logicalText(resolved.text);
    if (text.trim().length === 0) return;
    const result = addMark({
      hourId,
      sectionIndex,
      paragraphIndex,
      lang,
      start: 0,
      end: text.length,
      quote: text,
      note: null,
      sectionTitle: { ar: section.title.ar, en: section.title.en },
    });
    setSaveStatus(
      result === 'added'
        ? t('markAdded')
        : result === 'full'
          ? t('marksFull', { n: formatNumber(MAX_MARKS, language) })
          : t('markExists'),
    );
  };

  /** تثبيت التحديد اللي اتسحب على الشاشة، مع نوت أو من غيره. */
  /** مشاركة الجزء المحدد بس كصورة — من غير ما نعلّمه في السجل. */
  const shareSelectionImage = () => {
    const selection = pendingRef.current ?? pending;
    if (!selection || state.status !== 'ready') return;
    const text = selection.quote.trim();
    if (!text) return;
    buildShare(
      selection.sectionIndex,
      displayDigits(text, selection.lang),
      selection.lang,
      `${hourId}-quote-${selection.sectionIndex + 1}-${selection.start}`,
    );
    pendingRef.current = null;
    setPending(null);
    window.getSelection()?.removeAllRanges();
  };

  const commitSelection = (note: string | null) => {
    const selection = pendingRef.current ?? pending;
    if (!selection || state.status !== 'ready') return;
    const section = state.hour.sections[selection.sectionIndex];
    if (!section) return;
    const result = addMark({
      hourId,
      sectionIndex: selection.sectionIndex,
      paragraphIndex: selection.paragraphIndex,
      lang: selection.lang,
      start: selection.start,
      end: selection.end,
      quote: selection.quote,
      note,
      sectionTitle: { ar: section.title.ar, en: section.title.en },
    });
    setSaveStatus(
      result === 'added'
        ? t('markAdded')
        : result === 'full'
          ? t('marksFull', { n: formatNumber(MAX_MARKS, language) })
          : t('markExists'),
    );
    pendingRef.current = null;
    setPending(null);
    setNoteTarget(null);
    window.getSelection()?.removeAllRanges();
  };

  /** ضغطة على تحديد موجود بتفتح نوتّه، عشان النوت يفضل مربوط بالسطر نفسه. */
  const onReaderClick = (event: ReactMouseEvent<HTMLDivElement>) => {
    const target = event.target as Element | null;
    const hit = target?.closest?.('mark.hl[data-mark-id]') as HTMLElement | null;
    if (!hit) return;
    const id = hit.dataset.markId;
    const mark = marks.find((item) => item.id === id);
    if (!mark) return;
    setNoteTarget({ mode: 'edit', id: mark.id, quote: mark.quote, note: mark.note ?? '' });
  };

  const hourName = summary ? localizedText(summary.name, language) : t('appName');

  // عدد السطور التي عندها نص قبطي لكن المصدر لا ينشره بالحروف العربية.
  const copticGapCount =
    state.status === 'ready'
      ? state.hour.sections.reduce(
          (total, section) =>
            total +
            section.paragraphs.filter(
              (paragraph) =>
                (paragraph.coptic || paragraph.copticAr) &&
                !resolveCopticText(paragraph, language),
            ).length,
          0,
        )
      : 0;
  const time = summary ? localizedText(summary.time, language) : '';
  const sections = state.status === 'ready' ? state.hour.sections : [];
  const ownEvents = reading.events.filter((event) => event.hourId === hourId);
  // سرعة القراءة الشخصية من سجل قراءتك لهذه الساعة؛ لو السجل مش كفاية بنستخدم الافتراضي.
  const pace = sections.length > 0 ? personalPace(ownEvents, sections, language) : null;
  // تقدير وقت القراءة الباقي في الساعة من القسم الحالي — تقدير للعرض بس.
  const remaining =
    sections.length > 0
      ? remainingMinutes(sections, activeIndex, language, pace ?? WORDS_PER_MINUTE)
      : 0;
  const ratio = progressRatio(activeIndex, sections.length);
  const nextId = nextHourId(hourId);
  const nextSummary = nextId ? getHourSummary(nextId) : undefined;
  const previousId = previousHourId(hourId);

  /** يبني صورة القسم: نفس بيانات كارت الآية، بس بنص الساعة ومرجعها. */
  const buildShare = (
    sectionIndex: number,
    text: string,
    lang: 'ar' | 'en',
    slug: string,
  ) => {
    if (state.status !== 'ready') return;
    const trimmed = text.trim();
    if (!trimmed) return;
    const section = state.hour.sections[sectionIndex];
    const title = section ? section.title[language] || section.title.ar || '' : '';
    setShareName(`agpeya-${slug}.png`);
    setShareInput({
      text: displayDigits(trimmed, lang),
      language: lang,
      header: hourName,
      sectionTitle: title,
      slotLabel: time ?? '',
      reference: title ? `${hourName} · ${title}` : hourName,
      appName: t('appName'),
    });
  };

  /** مشاركة القسم اللي المستخدم واقف عنده كصورة. */
  const shareActiveSection = () => {
    if (state.status !== 'ready') return;
    const section = state.hour.sections[activeIndex];
    if (!section) return;
    const parts: Array<{ text: string; lang: 'ar' | 'en' }> = [];
    for (const paragraph of section.paragraphs) {
      const resolved = resolveParagraphText(paragraph, language);
      if (!resolved || resolved.fellBack) continue;
      const value = logicalText(resolved.text);
      if (!value.trim()) continue;
      parts.push({ text: value, lang: resolved.language });
    }
    if (parts.length === 0) return;
    buildShare(
      activeIndex,
      parts.map((part) => part.text).join('\n\n'),
      parts[0]!.lang,
      `${hourId}-${activeIndex + 1}`,
    );
  };

  const startTimer = useCallback((minutes: number) => {
    setTimerMinutes(minutes);
    setTimerEnd(Date.now() + minutes * 60_000);
    setTimerNow(Date.now());
    setTimerPick(false);
  }, []);

  // العدّاد بيدق كل ثانية وهو شغال بس، ولما يخلص بيقول «خلص الوقت» بهدوء.
  useEffect(() => {
    if (timerEnd === null) return;
    const tick = () => {
      const now = Date.now();
      setTimerNow(now);
      if (now >= timerEnd) {
        setTimerEnd(null);
        setSaveStatus(t('timerDone'));
      }
    };
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [timerEnd, t]);

  // فقرات الساعة الحالية كنص واحد لكل فقرة، بنفس ترتيب الصلاة.
  const searchParagraphs = useMemo<InHourParagraph[]>(() => {
    if (state.status !== 'ready') return [];
    const out: InHourParagraph[] = [];
    state.hour.sections.forEach((section, sectionIndex) => {
      section.paragraphs.forEach((paragraph, paragraphIndex) => {
        const resolved = resolveParagraphText(paragraph, language);
        if (!resolved || resolved.fellBack) return;
        const text = logicalText(resolved.text);
        if (text.trim().length === 0) return;
        out.push({ sectionIndex, paragraphIndex, text });
      });
    });
    return out;
  }, [state, language]);

  const searchMatches = useMemo(
    () => (searchQuery.trim().length === 0 ? [] : findInHour(searchParagraphs, searchQuery)),
    [searchParagraphs, searchQuery],
  );

  /** بينطّ للفقرة اللي فيها الكلمة ويضيئها لحظة — النص نفسه ما بيتغيّرش. */
  const jumpToMatch = useCallback((match: { sectionIndex: number; paragraphIndex: number } | undefined) => {
    if (!match) return;
    const node = document.querySelector<HTMLElement>(
      `.paragraph-wrap[data-section="${match.sectionIndex}"][data-p="${match.paragraphIndex}"]`,
    );
    if (!node) return;
    node.scrollIntoView({ block: 'center', behavior: 'auto' });
    node.classList.add('paragraph-wrap--hit');
    window.setTimeout(() => node.classList.remove('paragraph-wrap--hit'), HIT_FLASH_MS);
  }, []);

  // أول ما الكلمة تتكتب، بنروح لأول نتيجة على طول.
  useEffect(() => {
    if (searchQuery.trim().length === 0) {
      setSearchAt(0);
      return;
    }
    setSearchAt(0);
    jumpToMatch(searchMatches[0]);
    // عمدًا بنعتمد على النص بس: أي إعادة رسم تانية ما لازم تنقّل المستخدم.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery]);

  // شريط «علّم» بيتحط فوق أول سطر من التحديد؛ لو مفيش مساحة فوقه ينزل تحته
  // بمسافة كفاية، وعمره ما يغطي النص المحدد.
  useEffect(() => {
    if (!pending) {
      setBarTop(null);
      return;
    }
    const GAP = 12;
    const place = () => {
      const selection = window.getSelection();
      if (!selection || selection.rangeCount === 0) return;
      const rect = selection.getRangeAt(0).getBoundingClientRect();
      if (!rect || (rect.width === 0 && rect.height === 0)) return;
      const bar = barRef.current;
      const barHeight = bar ? bar.offsetHeight || 64 : 64;
      // الشريط عمره ما يدخل تحت هيدر القارئ الثابت ولا يغطي التحديد.
      const header = document.querySelector<HTMLElement>('.app-header');
      const minTop = header ? header.getBoundingClientRect().bottom + 8 : 12;
      const maxTop = window.innerHeight - barHeight - 16;
      const above = rect.top - barHeight - GAP;
      const below = rect.bottom + GAP;
      const desired =
        above >= minTop
          ? above
          : below <= maxTop
            ? below
            : Math.max(minTop, Math.min(maxTop, above));
      // قياس فعلي بدل الحساب النظري: بنشوف الشريط فين بيدخل فعلًا ونظبط الفرق.
      let offset = 0;
      if (bar) {
        const previous = bar.style.transform;
        bar.style.transform = 'none';
        offset = bar.getBoundingClientRect().top;
        bar.style.transform = previous;
      }
      setBarTop(Math.round(desired - offset));
    };
    place();
    window.addEventListener('scroll', place, { passive: true });
    window.addEventListener('resize', place);
    return () => {
      window.removeEventListener('scroll', place);
      window.removeEventListener('resize', place);
    };
  }, [pending]);

  const onReaderTouchStart = (event: ReactTouchEvent<HTMLDivElement>) => {
    if (event.touches.length !== 1) {
      swipeRef.current = null;
      return;
    }
    const touch = event.touches[0];
    if (!touch) return;
    swipeRef.current = { x: touch.clientX, y: touch.clientY, t: Date.now() };
  };

  /**
   * سحب بين الساعات: سحب لليسار يودّي للساعة اللي بعدها، ولليمين لللي
   * قبلها. بيتجاهل السحب لو فيه تحديد شغال، عشان التحديد يكمل براحته.
   */
  const onReaderTouchEnd = (event: ReactTouchEvent<HTMLDivElement>) => {
    const start = swipeRef.current;
    swipeRef.current = null;
    if (!start || pending || pendingRef.current) return;
    const touch = event.changedTouches[0];
    if (!touch) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Date.now() - start.t > 800) return;
    if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    const selection = window.getSelection();
    if (selection && !selection.isCollapsed) return;
    const target = dx < 0 ? nextId : previousId;
    if (!target) return;
    flushSave();
    setSlide(dx < 0 ? 'next' : 'prev');
    window.setTimeout(() => navigate({ name: 'hour', hourId: target }), 140);
  };

  return (
    <div className={prayerMode ? 'screen screen--reader is-prayer' : 'screen screen--reader'}>
      {prayerMode ? (
        <button
          type="button"
          className="prayer-exit"
          onClick={() => setPrayerMode(false)}
          aria-label={t('prayerExit')}
          title={t('prayerExit')}
        >
          <CloseIcon size={14} />
        </button>
      ) : null}
      {prayerMode ? <div className="prayer-fade" aria-hidden="true" /> : null}
      {prayerMode && prayerDim ? <div className="prayer-dim" aria-hidden="true" /> : null}
      {prayerMode ? (
        <button
          type="button"
          className={prayerDim ? 'prayer-dim-toggle is-on' : 'prayer-dim-toggle'}
          onClick={() => setPrayerDim(!prayerDim)}
          aria-pressed={prayerDim}
          aria-label={t('a11yPrayerDim')}
          title={t('a11yPrayerDim')}
        >
          <MoonIcon size={14} />
        </button>
      ) : null}
      {prayerMode ? (
        <div className="prayer-scroll" role="group" aria-label={t('a11yPrayerScroll')}>
          {(
            [
              ['off', t('prayerScrollOff')],
              ['slow', t('prayerScrollSlow')],
              ['medium', t('prayerScrollMedium')],
              ['fast', t('prayerScrollFast')],
            ] as const
          ).map(([speed, label]) => (
            <button
              key={speed}
              type="button"
              className={prayerScroll === speed ? 'prayer-scroll__btn is-on' : 'prayer-scroll__btn'}
              aria-pressed={prayerScroll === speed}
              onClick={() => setPrayerScroll(speed)}
            >
              {label}
            </button>
          ))}
        </div>
      ) : null}
      {searchOpen ? null : (
      <AppHeader
        sticky
        onBack={goBack}
        backLabel={t('a11yBack')}
        title={hourName}
        subtitle={time}
        actions={
          <>
            {audioFor(hourId) ? (
              <IconButton label={t('a11yAudio')} onClick={() => setAudioOpen(true)}>
                <ListenIcon size={16} />
              </IconButton>
            ) : null}
            <IconButton label={t('a11yPrayerMode')} onClick={() => setPrayerMode(true)}>
              <MarkIcon size={16} />
            </IconButton>
            <IconButton label={t('a11yContents')} onClick={() => setContentsOpen(true)}>
              <ListIcon size={16} />
            </IconButton>
          </>
        }
        footer={
          state.status === 'ready' ? (
            <ProgressBar
              value={ratio}
              className="progress--hairline"
              label={t('progressLabel', { pct: Math.round(ratio * 100) })}
            />
          ) : null
        }
      />
      )}

      {searchOpen ? (
        <div className="reader-search" role="search">
          <input
            className="reader-search__input"
            type="search"
            dir="auto"
            value={searchQuery}
            placeholder={t('readerSearchPlaceholder')}
            aria-label={t('readerSearchPlaceholder')}
            onChange={(event) => setSearchQuery(event.target.value)}
          />
          <span className="reader-search__count" role="status">
            {searchQuery.trim().length === 0
              ? ''
              : searchMatches.length === 0
                ? t('readerSearchNone')
                : t('readerSearchCount', {
                    n: formatNumber(searchAt + 1, language),
                    total: formatNumber(searchMatches.length, language),
                  })}
          </span>
          <button
            type="button"
            className="reader-search__btn reader-search__btn--step"
            aria-label={t('readerSearchPrev')}
            disabled={searchMatches.length === 0}
            onClick={() => {
              if (searchMatches.length === 0) return;
              const prev = (searchAt - 1 + searchMatches.length) % searchMatches.length;
              setSearchAt(prev);
              jumpToMatch(searchMatches[prev]);
            }}
          >
            <span aria-hidden="true">›</span>
          </button>
          <button
            type="button"
            className="reader-search__btn reader-search__btn--step"
            aria-label={t('readerSearchNext')}
            disabled={searchMatches.length === 0}
            onClick={() => {
              if (searchMatches.length === 0) return;
              const next = (searchAt + 1) % searchMatches.length;
              setSearchAt(next);
              jumpToMatch(searchMatches[next]);
            }}
          >
            <span aria-hidden="true">‹</span>
          </button>
          <button
            type="button"
            className="reader-search__btn reader-search__btn--close"
            aria-label={t('readerSearchClose')}
            onClick={() => {
              setSearchOpen(false);
              setSearchQuery('');
            }}
          >
            <CloseIcon size={15} />
          </button>
        </div>
      ) : null}

      {timerPick || timerEnd !== null ? (
        <div className="prayer-timer" role="group" aria-label={t('timerTitle')}>
          {timerEnd === null ? (
            <>
              <span className="prayer-timer__label">{t('timerPickLabel')}</span>
              {TIMER_CHOICES.map((minutes) => (
                <button
                  key={minutes}
                  type="button"
                  className="prayer-timer__chip"
                  onClick={() => startTimer(minutes)}
                >
                  {formatNumber(minutes, language)}
                </button>
              ))}
              {remaining > 0 ? (
                <button
                  type="button"
                  className="prayer-timer__chip prayer-timer__chip--suggest"
                  onClick={() => startTimer(suggestMinutes(remaining))}
                >
                  {t('timerSuggest', { n: formatNumber(suggestMinutes(remaining), language) })}
                </button>
              ) : null}
              <button
                type="button"
                className="prayer-timer__close"
                aria-label={t('cancel')}
                onClick={() => setTimerPick(false)}
              >
                <CloseIcon size={15} />
              </button>
            </>
          ) : (
            <>
              <span className="prayer-timer__clock" aria-live="off">
                {displayDigits(clockLabel(remainingMs(timerEnd, timerNow)), language)}
              </span>
              <span className="prayer-timer__label">
                {t('timerRunning', { n: formatNumber(timerMinutes, language) })}
              </span>
              <button
                type="button"
                className="prayer-timer__stop"
                onClick={() => {
                  setTimerEnd(null);
                  setSaveStatus(null);
                }}
              >
                {t('timerStop')}
              </button>
            </>
          )}
        </div>
      ) : null}

      {state.status === 'ready' && remaining > 0 ? (
        <p className="reader-remaining">
          {remaining === 1
            ? t('readerRemainingOne')
            : t('readerRemaining', { n: formatNumber(remaining, language) })}
          {pace ? t('readerPaceOwn') : ''}
        </p>
      ) : null}

      {state.status === 'loading' ? (
        <p className="reader-status" role="status">
          {t('loadingHour')}
        </p>
      ) : null}

      {state.status === 'error' ? (
        <div className="screen__notice">
          <Banner tone="warning">{t('loadErrorTitle')}</Banner>
          <p className="reader-status reader-status--error">{state.message}</p>
          <div className="reader-status__actions">
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => {
                restoredForRef.current = null;
                setReloadToken((token) => token + 1);
              }}
            >
              {t('retry')}
            </button>
            <button type="button" className="btn" onClick={() => navigate({ name: 'home' })}>
              {t('back')}
            </button>
          </div>
        </div>
      ) : null}

      {state.status === 'ready' ? (
        <>

          <div
            className={[
              prayerMode ? 'reader reader--prayer' : 'reader',
              slide ? `reader--slide-${slide}` : '',
            ]
              .filter(Boolean)
              .join(' ')}
            onClick={onReaderClick}
            onTouchStart={onReaderTouchStart}
            onTouchEnd={onReaderTouchEnd}
          >
            {state.hour.sections.map((section, index) => (
              <div
                key={section.id}
                className="reader__section-slot"
                ref={(element) => {
                  sectionRefs.current[index] = element;
                }}
              >
                <SectionView
                  section={section}
                  language={language}
                  index={index}
                  hourId={hourId}
                  onOpenNote={(markId) => {
                    const mark = marks.find((item) => item.id === markId);
                    if (!mark) return;
                    setNoteTarget({
                      mode: 'edit',
                      id: mark.id,
                      quote: mark.quote,
                      note: mark.note ?? '',
                    });
                  }}
                />
              </div>
            ))}
          </div>

          {copticGapCount > 0 ? (
            <p className="reader-note reader-note--gap">
              {t('missingCopticArabic', { n: formatNumber(copticGapCount, language) })}
            </p>
          ) : null}

          <footer className="reader-end">
            <p className="reader-end__title">{t('endOfHour')}</p>
            <div className="reader-end__actions">
              {nextId ? (
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={() => navigate({ name: 'hour', hourId: nextId })}
                >
                  {t('nextHour')}
                  {nextSummary ? ` · ${localizedText(nextSummary.name, language)}` : ''}
                </button>
              ) : null}
              <button type="button" className="btn" onClick={() => navigate({ name: 'home' })}>
                {t('back')}
              </button>
            </div>
          </footer>
        </>
      ) : null}

      {pending ? createPortal(
        <div
          ref={barRef}
          className="mark-bar"
          role="group"
          aria-label={t('markBarLabel')}
          style={barTop !== null ? { transform: `translateY(${barTop}px)` } : undefined}
          onPointerDown={(event) => event.preventDefault()}
        >
          <button type="button" className="mark-bar__btn" onClick={() => commitSelection(null)}>
            {t('markOnly')}
          </button>
          <button type="button" className="mark-bar__btn" onClick={shareSelectionImage}>
            {t('markShareImage')}
          </button>
          <button
            type="button"
            className="mark-bar__btn mark-bar__btn--quiet"
            onClick={() => {
              setPending(null);
              window.getSelection()?.removeAllRanges();
            }}
          >
            {t('cancel')}
          </button>
        </div>,
        document.body,
      ) : null}

      <AudioSheet
        hourId={hourId}
        hourName={hourName}
        open={audioOpen}
        onClose={() => setAudioOpen(false)}
      />

      <VerseShareSheet
        open={shareInput !== null}
        input={shareInput}
        filename={shareName}
        onClose={() => setShareInput(null)}
      />

      <NoteSheet
        open={noteTarget !== null}
        title={noteTarget?.mode === 'edit' ? t('noteEditTitle') : t('noteTitle')}
        label={t('noteLabel')}
        placeholder={t('notePlaceholder')}
        quote={noteTarget?.quote ?? ''}
        initial={noteTarget?.note ?? ''}
        saveLabel={t('save')}
        cancelLabel={t('cancel')}
        onSave={(note) => {
          if (!noteTarget) return;
          if (noteTarget.mode === 'edit') {
            setNote(noteTarget.id, note);
            setNoteTarget(null);
            setSaveStatus(t('noteSaved'));
            return;
          }
          commitSelection(note);
        }}
        onCancel={() => setNoteTarget(null)}
      />

      <ReaderToolbar
        index={activeIndex}
        total={sections.length}
        onSaveLine={state.status === 'ready' ? markActiveLine : undefined}
        lineSaved={Boolean(activeMark)}
        onShare={state.status === 'ready' ? shareActiveSection : undefined}
        onBackToTop={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        onSearch={() => {
          setSearchOpen((open) => {
            // أول ما البحث يتفتح بنروح لأول الصفحة عشان الشريط يبان تحت العنوان.
            if (!open) window.scrollTo({ top: 0, behavior: 'auto' });
            return !open;
          });
        }}
        searchOpen={searchOpen}
        onTimer={() => setTimerPick((pick) => !pick)}
        timerOn={timerEnd !== null}
      />


      {saveStatus ? (
        <div className="toast toast--status">
          <Banner>{saveStatus}</Banner>
        </div>
      ) : null}

      {restoredTitle ? (
        <div className="toast">
          <Banner
            action={{
              label: t('startOver'),
              onClick: () => {
                setRestoredTitle(null);
                window.scrollTo({ top: 0, behavior: 'smooth' });
                queueSave(0);
              },
            }}
          >
            {t('restoreNotice', { title: restoredTitle })}
          </Banner>
        </div>
      ) : null}

      {state.status === 'ready' ? (
        <ContentsDialog
          open={contentsOpen}
          hour={state.hour}
          language={language}
          activeIndex={activeIndex}
          onSelect={(index) => {
            setContentsOpen(false);
            scrollToSection(index);
            setActiveIndex(index);
            queueSave(index);
          }}
          onClose={() => setContentsOpen(false)}
        />
      ) : null}
    </div>
  );
}

interface PendingSelection {
  sectionIndex: number;
  paragraphIndex: number;
  /** اللغة اللي النص المحدد معروض بيها، لأن المواضع بتتحسب على نسختها. */
  lang: 'ar' | 'en';
  start: number;
  end: number;
  quote: string;
}

type NoteTarget =
  | { mode: 'new'; quote: string; note: string }
  | { mode: 'edit'; id: string; quote: string; note: string };

/** موضع النص جوه الفقرة، بعدّ المحارف في عُقد النص بالترتيب. */
function offsetWithin(root: HTMLElement, node: Node, offset: number): number {
  let total = 0;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let current = walker.nextNode();
  while (current) {
    if (current === node) return total + offset;
    total += (current.textContent ?? '').length;
    current = walker.nextNode();
  }
  return total;
}
