import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  /** عدد التسبيحات في كل يوم، مفتاحه تاريخ محلي yyyy-mm-dd. */
  days: Record<string, number>;
}

const EMPTY: TasbehaState = { count: 0, cycles: 0, target: 41, days: {} };

/** مفتاح اليوم بالتوقيت المحلي — التسبيح بيحسب باليوم اللي إنت فيه مش بـUTC. */
function dayKey(date = new Date()): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/** بنحفظ آخر سنة بس، عشان الملف ما يكبرش من غير فايدة. */
function trimDays(days: Record<string, number>): Record<string, number> {
  const keys = Object.keys(days).sort();
  if (keys.length <= 400) return days;
  const out: Record<string, number> = {};
  for (const key of keys.slice(-400)) out[key] = days[key];
  return out;
}

function sumDays(days: Record<string, number>, count: number): number {
  let total = 0;
  const today = new Date();
  for (let back = 0; back < count; back += 1) {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - back);
    total += days[dayKey(date)] ?? 0;
  }
  return total;
}

/** أيام متتابعة فيها تسبيح، من النهاردة (أو من إمبارح لو النهاردة لسه صفر). */
function streakDays(days: Record<string, number>): number {
  const today = new Date();
  let back = (days[dayKey(today)] ?? 0) > 0 ? 0 : 1;
  let streak = 0;
  for (;;) {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - back);
    if ((days[dayKey(date)] ?? 0) <= 0) return streak;
    streak += 1;
    back += 1;
    if (streak > 400) return streak;
  }
}

function read(): TasbehaState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as Partial<TasbehaState>;
    const days: Record<string, number> = {};
    if (parsed.days && typeof parsed.days === 'object') {
      for (const [key, value] of Object.entries(parsed.days)) {
        if (/^\d{4}-\d{2}-\d{2}$/.test(key) && Number.isFinite(value)) {
          days[key] = Math.max(0, Math.floor(value as number));
        }
      }
    }
    return {
      count: Number.isFinite(parsed.count) ? Math.max(0, Math.floor(parsed.count as number)) : 0,
      cycles: Number.isFinite(parsed.cycles) ? Math.max(0, Math.floor(parsed.cycles as number)) : 0,
      target: TARGETS.includes(parsed.target as number) ? (parsed.target as number) : EMPTY.target,
      days,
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
      const key = dayKey();
      const days = trimDays({ ...current.days, [key]: (current.days[key] ?? 0) + 1 });
      const next = current.count + 1;
      if (next >= current.target) {
        return { ...current, count: 0, cycles: current.cycles + 1, days };
      }
      return { ...current, count: next, days };
    });
  }, []);

  const ratio = state.target > 0 ? state.count / state.target : 0;

  const stats = useMemo(
    () => ({
      today: state.days[dayKey()] ?? 0,
      week: sumDays(state.days, 7),
      month: sumDays(state.days, 30),
      streak: streakDays(state.days),
    }),
    [state.days],
  );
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
              {formatNumber(state.count, language)}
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

        <dl className="tasbeha__stats">
          <div className="tasbeha__stat">
            <dt>{t('tasbehaStatToday')}</dt>
            <dd>{formatNumber(stats.today, language)}</dd>
          </div>
          <div className="tasbeha__stat">
            <dt>{t('tasbehaStatWeek')}</dt>
            <dd>{formatNumber(stats.week, language)}</dd>
          </div>
          <div className="tasbeha__stat">
            <dt>{t('tasbehaStatMonth')}</dt>
            <dd>{formatNumber(stats.month, language)}</dd>
          </div>
          <div className="tasbeha__stat">
            <dt>{t('tasbehaStatStreak')}</dt>
            <dd>{formatNumber(stats.streak, language)}</dd>
          </div>
        </dl>

        <p className="tasbeha__hint">
          <CopticCross size={14} />
          {t('tasbehaHint')}
        </p>
      </div>
    </div>
  );
}
