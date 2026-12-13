/**
 * هدف الصوم الشخصي: كم يوم ناوي تصوم في الصوم الحالي.
 *
 * الهدف بيتخزن لكل صوم لوحده (بمفتاح تاريخ بدايته)، فصوم الميلاد له هدفه
 * والصوم الكبير له هدفه، والسنين اللي بعدها مش بتورث أهداف قديمة.
 * كله على الجهاز: مفيش مزامنة ومفيش إرسال.
 */
export const FAST_GOAL_STORAGE_KEY = 'agpeya.fastgoal.v1';

export interface FastGoalState {
  /** هدف كل صوم: مفتاحه تاريخ البداية (YYYY-MM-DD)، وقيمته عدد الأيام. */
  goals: Record<string, number>;
}

export const EMPTY_FAST_GOALS: FastGoalState = { goals: {} };

const ISO = /^\d{4}-\d{2}-\d{2}$/;

/** بيقرا الأهداف من نص JSON، وأي مدخل غلط بيتجاهل بدل ما يسقط الشاشة. */
export function parseFastGoals(raw: string | null): FastGoalState {
  if (!raw) return EMPTY_FAST_GOALS;
  try {
    const data = JSON.parse(raw) as unknown;
    const source = (data as { goals?: unknown })?.goals;
    if (typeof source !== 'object' || source === null || Array.isArray(source)) return EMPTY_FAST_GOALS;
    const goals: Record<string, number> = {};
    for (const [key, value] of Object.entries(source as Record<string, unknown>)) {
      if (!ISO.test(key)) continue;
      if (typeof value !== 'number' || !Number.isFinite(value)) continue;
      const days = Math.floor(value);
      if (days < 1) continue;
      goals[key] = days;
    }
    return { goals };
  } catch {
    return EMPTY_FAST_GOALS;
  }
}

/** هدف الصوم اللي بيبدأ في التاريخ ده، أو null لو مفيش هدف. */
export function goalFor(state: FastGoalState, runStart: string): number | null {
  const days = state.goals[runStart];
  return typeof days === 'number' && days > 0 ? days : null;
}

/**
 * بيحدد الهدف: بيتقصّ على طول الصوم ومبيقلش عن يوم واحد.
 * صفر أو أقل = مسح الهدف، مش هدف بصفر.
 */
export function setGoal(
  state: FastGoalState,
  runStart: string,
  days: number,
  runLength: number,
): FastGoalState {
  if (!ISO.test(runStart)) return state;
  const max = Math.max(1, Math.floor(runLength));
  const goals = { ...state.goals };
  const target = Math.floor(days);
  if (!Number.isFinite(target) || target <= 0) {
    delete goals[runStart];
    return { goals };
  }
  goals[runStart] = Math.min(max, target);
  return { goals };
}

export interface GoalProgress {
  target: number;
  logged: number;
  remaining: number;
  /** نسبة اللي صمته من الهدف، من ٠ لـ١. */
  ratio: number;
  done: boolean;
}

/** تقدّم الهدف: اللي صمته من الهدف، والباقي، وهل خلص. */
export function goalProgress(target: number, logged: number): GoalProgress {
  const safeTarget = Math.max(1, Math.floor(target));
  const safeLogged = Math.max(0, Math.floor(logged));
  return {
    target: safeTarget,
    logged: safeLogged,
    remaining: Math.max(0, safeTarget - safeLogged),
    ratio: Math.min(1, safeLogged / safeTarget),
    done: safeLogged >= safeTarget,
  };
}
