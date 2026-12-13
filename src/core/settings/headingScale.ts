/** حجم العناوين مستقل عن حجم النص: العناوين مش لازم تكبر مع نص الصلاة. */
export const HEADING_STEPS = [0.9, 1, 1.18] as const;
export const MIN_HEADING_STEP = 0;
export const MAX_HEADING_STEP = HEADING_STEPS.length - 1;
export const DEFAULT_HEADING_STEP = 1;

export function clampHeadingStep(step: number): number {
  if (!Number.isFinite(step)) return DEFAULT_HEADING_STEP;
  return Math.min(MAX_HEADING_STEP, Math.max(MIN_HEADING_STEP, Math.round(step)));
}

export function headingMultiplier(step: number): number {
  return HEADING_STEPS[clampHeadingStep(step)] ?? 1;
}
