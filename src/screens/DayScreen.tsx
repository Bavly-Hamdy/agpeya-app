import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { HOUR_IDS, formatNumber, loadHour, localizedText } from '../core';
import { dayText } from '../core/dayread/exportText';
import { copyText } from '../platform/textShare';
import type { Hour, HourId, Section } from '../core';
import { AppHeader } from '../components/AppHeader';
import { Banner } from '../components/Banner';
import { ProgressBar } from '../components/ProgressBar';
import { ReaderToolbar } from '../components/ReaderToolbar';
import { SectionView } from '../components/SectionView';
import { useT } from '../hooks/useT';
import { MAX_MARKS } from '../core/marks/store';
import { navigate, goBack } from '../router';
import { useDayRead, useDayReadActions, useMarks, useMarksActions, useSettings } from '../state/AppState';

type LoadState =
  | { status: 'loading' }
  | { status: 'ready'; hours: Hour[] }
  | { status: 'error'; message: string };

interface Entry {
  hour: Hour;
  section: Section;
  sectionIndex: number;
  global: number;
}

const ACTIVE_LINE_RATIO = 0.3;

/** ورد اليوم كامل: الثمان ساعات في قراءة واحدة متصلة، بتقدّم واحد وموضع محفوظ. */
export function DayScreen() {
  const t = useT();
  const { language } = useSettings();
  const dayRead = useDayRead();
  const { save } = useDayReadActions();
  const marks = useMarks();
  const { addParagraph } = useMarksActions();

  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [active, setActive] = useState(0);
  const [activeLine, setActiveLine] = useState({ sectionIndex: 0, paragraphIndex: 0 });
  const [status, setStatus] = useState<string | null>(null);
  const [restoredTitle, setRestoredTitle] = useState<string | null>(null);
  /** كام ساعة من الثمان متعروضة في الصفحة دلوقتي. الباقي بيتعرض وإنت نازل. */
  const [mounted, setMounted] = useState(1);
  const moreRef = useRef<HTMLDivElement | null>(null);

  const sectionRefs = useRef<Array<HTMLElement | null>>([]);
  const offsetsRef = useRef<number[]>([]);
  const restoredRef = useRef(false);

  useEffect(() => {
    let alive = true;
    setState({ status: 'loading' });
    setMounted(1);
    Promise.all(HOUR_IDS.map((id: HourId) => loadHour(id)))
      .then((hours) => {
        if (alive) setState({ status: 'ready', hours });
      })
      .catch((error: unknown) => {
        if (alive) {
          setState({ status: 'error', message: error instanceof Error ? error.message : String(error) });
        }
      });
    return () => {
      alive = false;
    };
  }, []);

  const entries = useMemo<Entry[]>(() => {
    if (state.status !== 'ready') return [];
    const out: Entry[] = [];
    let global = 0;
    for (const hour of state.hours) {
      hour.sections.forEach((section, sectionIndex) => {
        out.push({ hour, section, sectionIndex, global });
        global += 1;
      });
    }
    return out;
  }, [state]);

  const measure = useCallback(() => {
    const scrollY = window.scrollY;
    offsetsRef.current = sectionRefs.current.map((element) =>
      element ? element.getBoundingClientRect().top + scrollY : Number.POSITIVE_INFINITY,
    );
  }, []);

  const computeActive = useCallback((): number => {
    const offsets = offsetsRef.current;
    if (offsets.length === 0) return 0;
    const line = window.scrollY + window.innerHeight * ACTIVE_LINE_RATIO;
    let index = 0;
    for (let i = 0; i < offsets.length; i += 1) {
      const offset = offsets[i];
      if (offset === undefined) break;
      if (offset <= line) index = i;
      else break;
    }
    return index;
  }, []);

  /** القسم والفقرة اللي عند علامة القراءة، من نفس ترتيب الشاشة. */
  const currentLine = useCallback((): { sectionIndex: number; paragraphIndex: number } | null => {
    const line = window.scrollY + window.innerHeight * ACTIVE_LINE_RATIO;
    const nodes = document.querySelectorAll<HTMLElement>('.paragraph-wrap[data-section]');
    let best: HTMLElement | null = null;
    for (const node of nodes) {
      const top = node.getBoundingClientRect().top + window.scrollY;
      if (top <= line) best = node;
      else break;
    }
    if (!best) return null;
    return {
      sectionIndex: Number(best.dataset.section ?? 0),
      paragraphIndex: Number(best.dataset.p ?? 0),
    };
  }, []);

  // استعادة الموضع مرة واحدة، بعد تحميل الخطوط لأنها بتغيّر أطوال النص.
  useEffect(() => {
    if (state.status !== 'ready' || restoredRef.current || entries.length === 0) return;
    restoredRef.current = true;
    const saved = Math.min(dayRead.index, entries.length - 1);
    setActive(saved);
    // لازم الساعة اللي فيها موضع القراءة تكون متعروضة قبل ما ننزل عليها.
    const savedHourId = entries[saved]?.hour.id;
    const savedHourIndex = savedHourId
      ? state.hours.findIndex((hour) => hour.id === savedHourId)
      : 0;
    setMounted((current) => Math.max(current, savedHourIndex + 1));
    let cancelled = false;
    const apply = () => {
      if (cancelled) return;
      measure();
      if (saved > 0) {
        sectionRefs.current[saved]?.scrollIntoView({ block: 'start', behavior: 'auto' });
        const entry = entries[saved];
        if (entry) {
          const title = entry.section.title[language] ?? entry.section.title.ar ?? '';
          setRestoredTitle(`${localizedText(entry.hour.name, language)} · ${title}`);
        }
      } else {
        window.scrollTo({ top: 0 });
      }
      // علامة القراءة بعد الرجوع، عشان زرار الحفظ يعرف السطر اللي تحتها.
      const at = currentLine();
      if (at) setActiveLine(at);
    };
    const fonts = document.fonts;
    void (fonts?.ready ?? Promise.resolve()).then(() => window.setTimeout(apply, 40));
    return () => {
      cancelled = true;
    };
    // مرة واحدة لكل جلسة
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, entries.length]);

  useEffect(() => {
    if (state.status !== 'ready') return;
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const index = computeActive();
        setActive((current) => (current === index ? current : index));
        const at = currentLine();
        if (at) {
          setActiveLine((current) =>
            current.sectionIndex === at.sectionIndex && current.paragraphIndex === at.paragraphIndex
              ? current
              : at,
          );
        }
        save(index, entries.length);
      });
    };
    const onResize = () => measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    void (document.fonts?.ready ?? Promise.resolve()).then(measure);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [state, computeActive, measure, save, entries.length, currentLine]);

  // تحميل تدريجي: الساعة اللي بعدها بتتعرض لما تقرب من آخر الصفحة،
  // عشان شاشة ورد اليوم ما تبنيش الثمان ساعات مرة واحدة في DOM.
  useEffect(() => {
    if (state.status !== 'ready' || mounted >= state.hours.length) return;
    const node = moreRef.current;
    if (!node) {
      setMounted(state.hours.length);
      return;
    }
    // بنقيس المسافة بنفسنا بدل ما نعتمد على IntersectionObserver لوحده،
    // لأن بعض نسخ الويب فيو القديمة بتبلّغ متأخر أو ما بتبلّغش خالص.
    const near = () => node.getBoundingClientRect().top - window.innerHeight < 900;
    const bump = () => {
      if (!near()) return;
      setMounted((current) => Math.min(current + 1, state.hours.length));
    };
    const onScroll = () => bump();
    window.addEventListener('scroll', onScroll, { passive: true });
    const timer = window.setInterval(bump, 400);
    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (items) => {
          if (items.some((item) => item.isIntersecting)) bump();
        },
        { rootMargin: '900px 0px' },
      );
      observer.observe(node);
    }
    bump();
    // شبكة أمان: لو المستخدم واقف مكانه، الساعات الباقية بتتبني واحدة واحدة
    // على مهله بعد أول رسم، فالشاشة بتفتح بسرعة وما بتتعلقش في النص.
    const idle = window.setTimeout(() => {
      setMounted((current) => Math.min(current + 1, state.hours.length));
    }, 700);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.clearInterval(timer);
      window.clearTimeout(idle);
      if (observer) observer.disconnect();
    };
  }, [state, mounted]);

  // كل ما ساعة جديدة تتعرض، الأطوال بتتغيّر فلازم نقيس تاني.
  useEffect(() => {
    if (state.status !== 'ready') return;
    const timer = window.setTimeout(measure, 60);
    return () => window.clearTimeout(timer);
  }, [mounted, state, measure]);

  useEffect(() => {
    if (!restoredTitle) return;
    const timer = window.setTimeout(() => setRestoredTitle(null), 9000);
    return () => window.clearTimeout(timer);
  }, [restoredTitle]);

  useEffect(() => {
    if (!status) return;
    const timer = window.setTimeout(() => setStatus(null), 4000);
    return () => window.clearTimeout(timer);
  }, [status]);

  const total = entries.length;
  const ratio = total > 0 ? Math.min(1, (active + 1) / total) : 0;

  const saveActiveLine = () => {
    const entry = entries[active];
    if (!entry) return;
    // السطر اللي عند علامة القراءة، مش أول القسم.
    const at = currentLine() ?? { sectionIndex: entry.sectionIndex, paragraphIndex: 0 };
    const { sectionIndex, paragraphIndex } = at;
    const section = entry.hour.sections[sectionIndex] ?? entry.section;
    const paragraph = section.paragraphs[paragraphIndex];
    if (!paragraph?.ar) {
      setStatus(t('dayNoLine'));
      return;
    }
    // التحديد بيتحسب على النص المنطقي بعد شيل علامات الاتجاه، زي القارئ بالظبط.
    const lang: 'ar' | 'en' = language === 'en' && paragraph.en ? 'en' : 'ar';
    const text = lang === 'en' ? (paragraph.en ?? '') : paragraph.ar;
    const added = addParagraph({
      hourId: entry.hour.id,
      sectionIndex,
      paragraphIndex,
      lang,
      text,
      sectionTitle: { ar: section.title.ar, en: section.title.en },
    });
    setStatus(
      added === 'added'
        ? t('markAdded')
        : added === 'full'
          ? t('marksFull', { n: formatNumber(MAX_MARKS, language) })
          : t('markExists'),
    );
  };

  const activeEntry = entries[active];
  const lineSaved = activeEntry
    ? marks.some(
        (mark) =>
          mark.hourId === activeEntry.hour.id &&
          mark.sectionIndex === activeLine.sectionIndex &&
          mark.paragraphIndex === activeLine.paragraphIndex,
      )
    : false;
  const progressText = t('dayProgress', {
    done: formatNumber(active + 1, language),
    total: formatNumber(total, language),
  });

  return (
    <div className="screen screen--reader screen--day">
      <AppHeader
        sticky
        onBack={goBack}
        backLabel={t('a11yBack')}
        title={t('dayTitle')}
        subtitle={activeEntry ? `${localizedText(activeEntry.hour.name, language)} · ${progressText}` : undefined}
        footer={
          total > 0 ? (
            <ProgressBar value={ratio} className="progress--hairline" label={progressText} />
          ) : null
        }
      />

      {state.status === 'loading' ? (
        <p className="reader-status" role="status">
          {t('dayLoading')}
        </p>
      ) : null}

      {state.status === 'error' ? (
        <div className="screen__notice">
          <Banner tone="warning">{t('dayError')}</Banner>
          {/* نص الخطأ التقني للتنمية بس؛ للمستخدم رسالة عربية واحدة. */}
          {import.meta.env.DEV ? (
            <p className="reader-status reader-status--error">{state.message}</p>
          ) : null}
        </div>
      ) : null}

      {state.status === 'ready' ? (
        <>
          <div className="reader reader--day">
            <p className="day__lead">{t('dayLead')}</p>
            <button
              type="button"
              className="day__copy"
              onClick={() => {
                const text = dayText(state.hours, language, t('dayTitle'));
                void copyText(text).then((ok) => setStatus(ok ? t('dayCopyDone') : t('dayCopyFailed')));
              }}
            >
              {t('dayCopyAll')}
            </button>
            {state.hours.slice(0, mounted).map((hour) => {
              const firstGlobal = entries.find((entry) => entry.hour.id === hour.id)?.global ?? 0;
              return (
                <section className="day-hour" key={hour.id} aria-labelledby={`day-hour-${hour.id}`}>
                  <header className="day-hour__head">
                    <h2 className="day-hour__title" id={`day-hour-${hour.id}`}>
                      {localizedText(hour.name, language)}
                    </h2>
                    <p className="day-hour__meta">
                      {localizedText(hour.time, language)} · {t('dayHourSections', { n: hour.sections.length })}
                    </p>
                  </header>
                  {hour.sections.map((section, sectionIndex) => {
                    const global = firstGlobal + sectionIndex;
                    return (
                      <div
                        className="reader__section-slot"
                        key={section.id}
                        ref={(element) => {
                          sectionRefs.current[global] = element;
                        }}
                      >
                        <SectionView
                          section={section}
                          language={language}
                          index={sectionIndex}
                          hourId={hour.id}
                        />
                      </div>
                    );
                  })}
                </section>
              );
            })}
            {mounted < state.hours.length ? (
              <div className="day__more" ref={moreRef} aria-hidden="true" />
            ) : null}
          </div>

          <footer className="reader-end">
            <p className="reader-end__title">{t('dayEnd')}</p>
            <div className="reader-end__actions">
              <button type="button" className="btn" onClick={() => navigate({ name: 'home' })}>
                {t('back')}
              </button>
            </div>
            <p className="reader-end__note">{t('dayNote')}</p>
          </footer>

          <ReaderToolbar index={active} total={total} onSaveLine={saveActiveLine} lineSaved={lineSaved} />

          {status ? (
            <div className="toast">
              <Banner>{status}</Banner>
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
                    save(0, total);
                  },
                }}
              >
                {t('restoreNotice', { title: restoredTitle })}
              </Banner>
            </div>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
