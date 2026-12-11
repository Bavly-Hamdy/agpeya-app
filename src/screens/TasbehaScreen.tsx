import { useCallback, useEffect, useRef, useState } from 'react';
import { formatNumber } from '../core';
import { useT } from '../hooks/useT';
import { useSettings } from '../state/AppState';
import { AppHeader } from '../components/AppHeader';
import { CopticCross } from '../components/Ornament';
import { goBack } from '../router';

const STORAGE_KEY = 'agpeya.tasbeha.v1';
const TARGETS = [33, 41, 100];

interface TasbehaState {
  count: number;
  cycles: number;
  target: number;
}

const EMPTY: TasbehaState = { count: 0, cycles: 0, target: 41 };

function read(): TasbehaState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as Partial<TasbehaState>;
    return {
      count: Number.isFinite(parsed.count) ? Math.max(0, Math.floor(parsed.count as number)) : 0,
      cycles: Number.isFinite(parsed.cycles) ? Math.max(0, Math.floor(parsed.cycles as number)) : 0,
      target: TARGETS.includes(parsed.target as number) ? (parsed.target as number) : EMPTY.target,
    };
  } catch {
    return EMPTY;
  }
}

/**
 * عدّاد التسبيح: دايرة كبيرة تتلمس مع كل تسبيحة، والهدف بيتغيّر (٣٣ / ٤١ / ١٠٠)،
 * وكل ما الهدف يخلص بتتحسب دورة جديدة. العدّاد محفوظ على الجهاز.
 */
export function TasbehaScreen() {
  const t = useT();
  const { language } = useSettings();
  const [state, setState] = useState<TasbehaState>(() => read());
  const [pulse, setPulse] = useState(0);
  const savedRef = useRef<TasbehaState>(state);

  useEffect(() => {
    if (savedRef.current === state) return;
    savedRef.current = state;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // التخزين ممكن يكون مقفول (وضع خاص)؛ العدّاد بيفضل شغال في الذاكرة.
    }
  }, [state]);

  const tap = useCallback(() => {
    setPulse((value) => value + 1);
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate?.(12);
    }
    setState((current) => {
      const next = current.count + 1;
      if (next >= current.target) {
        return { ...current, count: 0, cycles: current.cycles + 1 };
      }
      return { ...current, count: next };
    });
  }, []);

  const ratio = state.target > 0 ? state.count / state.target : 0;
  const radius = 50;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className="screen screen--tasbeha">
      <AppHeader title={t('tasbehaTitle')} subtitle={t('tasbehaSubtitle')} onBack={goBack} backLabel={t('a11yBack')} />

      <div className="tasbeha">
        <p className="tasbeha__lead">{t('tasbehaLead')}</p>

        <div className="tasbeha__targets" role="group" aria-label={t('tasbehaTargetLabel')}>
          {TARGETS.map((target) => (
            <button
              key={target}
              type="button"
              className="tasbeha__chip"
              aria-pressed={state.target === target}
              onClick={() => setState((current) => ({ ...current, target, count: 0 }))}
            >
              {formatNumber(target, language)}
            </button>
          ))}
        </div>

        <button
          type="button"
          className="tasbeha__dial"
          onClick={tap}
          aria-label={t('tasbehaTap')}
          aria-live="polite"
        >
          <svg className="tasbeha__ring" viewBox="0 0 110 110" aria-hidden="true" focusable="false">
            <circle className="track" cx="55" cy="55" r={radius} />
            <circle
              className="fill"
              cx="55"
              cy="55"
              r={radius}
              strokeDasharray={circumference}
              strokeDashoffset={circumference * (1 - ratio)}
            />
          </svg>
          <span className="tasbeha__count" key={pulse}>
            <span
              className={`tasbeha__num${state.count === 0 ? ' tasbeha__num--zero' : ''}`}
            >
              {state.count === 0 ? '0' : formatNumber(state.count, language)}
            </span>
            <span className="tasbeha__unit">
              {t('tasbehaUnit', { target: formatNumber(state.target, language) })}
            </span>
          </span>
        </button>

        <div className="tasbeha__foot">
          <span className="tasbeha__cycles">{t('tasbehaCycles', { n: formatNumber(state.cycles, language) })}</span>
          <button
            type="button"
            className="btn"
            onClick={() => setState((current) => ({ ...current, count: 0 }))}
          >
            {t('tasbehaReset')}
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => setState((current) => ({ ...current, count: 0, cycles: 0 }))}
          >
            {t('tasbehaResetAll')}
          </button>
        </div>

        <p className="tasbeha__hint">
          <CopticCross size={13} />
          {t('tasbehaHint')}
        </p>
      </div>
    </div>
  );
}
