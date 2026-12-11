import { useCallback, useEffect, useRef, useState } from 'react';
import {
  formatNumber,
  getHourSummary,
  loadHour,
  localizedText,
  nextHourId,
  progressRatio,
  resolveRestoreIndex,
  sectionTitleAt,
} from '../core';
import type { Hour, HourId } from '../core';
import { Banner } from '../components/Banner';
import { ContentsDialog } from '../components/ContentsDialog';
import { IconButton } from '../components/IconButton';
import { ProgressBar } from '../components/ProgressBar';
import { SectionView } from '../components/SectionView';
import { Segmented } from '../components/Segmented';
import { AppHeader } from '../components/AppHeader';
import { ArrowUpIcon, ListIcon, MoonIcon, SunIcon } from '../components/icons';
import { FontStepper } from '../components/FontStepper';
import { useIsDark } from '../hooks/useIsDark';
import { useT } from '../hooks/useT';
import { navigate } from '../router';
import { useReadingActions, useSettings, useSettingsActions } from '../state/AppState';

type LoadState =
  | { status: 'loading' }
  | { status: 'ready'; hour: Hour }
  | { status: 'error'; message: string };

const SAVE_DEBOUNCE_MS = 600;
/** نسبة من ارتفاع الشاشة تُعتبر "السطر الحالي" */
const ACTIVE_LINE_RATIO = 0.3;

export function HourScreen({ hourId }: { hourId: HourId }) {
  const t = useT();
  const { language, fontStep } = useSettings();
  const { setLanguage, increaseFontStep, decreaseFontStep, setThemeMode } = useSettingsActions();
  const { savePosition, progressFor } = useReadingActions();
  const isDark = useIsDark();
  const summary = getHourSummary(hourId);

  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [reloadToken, setReloadToken] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [restoredTitle, setRestoredTitle] = useState<string | null>(null);
  const [contentsOpen, setContentsOpen] = useState(false);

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
    const scrollY = window.scrollY;
    offsetsRef.current = sectionRefs.current.map((element) =>
      element ? element.getBoundingClientRect().top + scrollY : Number.POSITIVE_INFINITY,
    );
  }, []);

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
    const saved = progressFor(hourId);
    const index = resolveRestoreIndex(saved, hour.sections.length);
    setActiveIndex(index);

    let cancelled = false;
    const apply = () => {
      if (cancelled) return;
      measureOffsets();
      if (index > 0) {
        scrollToSection(index);
        setRestoredTitle(sectionTitleAt(hour, index, language));
      } else {
        window.scrollTo({ top: 0 });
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
  }, [state, hourId, progressFor, measureOffsets, scrollToSection]);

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
  }, [state, computeActiveIndex, measureOffsets, queueSave]);

  // إعادة القياس عند تغيير اللغة أو حجم الخط (الأطوال تتغيّر).
  useEffect(() => {
    if (state.status !== 'ready') return;
    const frame = window.requestAnimationFrame(measureOffsets);
    return () => window.cancelAnimationFrame(frame);
  }, [state, language, fontStep, measureOffsets]);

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

  const hourName = summary ? localizedText(summary.name, language) : t('appName');
  const time = summary ? localizedText(summary.time, language) : '';
  const sections = state.status === 'ready' ? state.hour.sections : [];
  const ratio = progressRatio(activeIndex, sections.length);
  const nextId = nextHourId(hourId);
  const nextSummary = nextId ? getHourSummary(nextId) : undefined;

  return (
    <div className="screen screen--reader">
      <AppHeader
        sticky
        onBack={() => navigate({ name: 'home' })}
        backLabel={t('a11yBack')}
        title={hourName}
        subtitle={time}
        actions={
          <IconButton label={t('a11yContents')} onClick={() => setContentsOpen(true)}>
            <ListIcon size={18} />
          </IconButton>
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
          <main className="reader">
            {state.hour.sections.map((section, index) => (
              <div
                key={section.id}
                className="reader__section-slot"
                ref={(element) => {
                  sectionRefs.current[index] = element;
                }}
              >
                <SectionView section={section} language={language} index={index} />
              </div>
            ))}
          </main>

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
            <button
              type="button"
              className="link-btn"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            >
              <ArrowUpIcon size={16} />
              {t('hoursTitle')}
            </button>
          </footer>
        </>
      ) : null}

      <div className="reader-toolbar" role="toolbar" aria-label={t('settings')}>
        <Segmented
          ariaLabel={t('a11yLanguage')}
          className="reader-toolbar__lang"
          value={language}
          onChange={setLanguage}
          options={[
            { value: 'ar', label: t('arabic'), ariaLabel: t('arabic') },
            { value: 'en', label: t('english'), ariaLabel: t('english') },
          ]}
        />
        <FontStepper
          fontStep={fontStep}
          onDecrease={decreaseFontStep}
          onIncrease={increaseFontStep}
          decreaseLabel={t('a11yDecreaseFont')}
          increaseLabel={t('a11yIncreaseFont')}
        />
        <IconButton
          label={t('a11yToggleTheme')}
          onClick={() => setThemeMode(isDark ? 'light' : 'dark')}
        >
          {isDark ? <SunIcon /> : <MoonIcon />}
        </IconButton>
        <span
          className="reader-toolbar__count"
          aria-label={t('progressLabel', { pct: Math.round(ratio * 100) })}
        >
          {formatNumber(activeIndex + 1, language)}
          {' / '}
          {formatNumber(sections.length, language)}
        </span>
      </div>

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
