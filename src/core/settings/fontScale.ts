/** درجات تكبير الخط المسموح بها، ومنطق تقييدها. مشتركة بين كل الواجهات. */
export const FONT_STEPS = [0.9, 1, 1.12, 1.26, 1.42] as const;

export const MIN_FONT_STEP = 0;
export const MAX_FONT_STEP = FONT_STEPS.length - 1;
export const DEFAULT_FONT_STEP = 1;

export function clampFontStep(step: number): number {
  if (!Number.isFinite(step)) return DEFAULT_FONT_STEP;
  return Math.min(MAX_FONT_STEP, Math.max(MIN_FONT_STEP, Math.round(step)));
}

export function fontMultiplier(step: number): number {
  return FONT_STEPS[clampFontStep(step)] ?? 1;
}

export function canIncreaseFontStep(step: number): boolean {
  return clampFontStep(step) < MAX_FONT_STEP;
}

export function canDecreaseFontStep(step: number): boolean {
  return clampFontStep(step) > MIN_FONT_STEP;
}
