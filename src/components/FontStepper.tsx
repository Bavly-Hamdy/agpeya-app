import { canDecreaseFontStep, canIncreaseFontStep } from '../core';
import { IconButton } from './IconButton';
import { MinusIcon, PlusIcon } from './icons';

interface FontStepperProps {
  fontStep: number;
  onDecrease: () => void;
  onIncrease: () => void;
  decreaseLabel: string;
  increaseLabel: string;
  /** إطار حول المجموعة (يُستخدم في الإعدادات) */
  boxed?: boolean;
}

/**
 * أداة حجم الخط. مُوجَّهة LTR دائمًا: نفس الترتيب في العربية والإنجليزية
 * وفي القارئ والإعدادات، فمفيش اختلاف بين شاشة وشاشة.
 */
export function FontStepper({
  fontStep,
  onDecrease,
  onIncrease,
  decreaseLabel,
  increaseLabel,
  boxed = false,
}: FontStepperProps) {
  return (
    <div className={['font-stepper', boxed ? 'font-stepper--boxed' : ''].filter(Boolean).join(' ')}>
      <IconButton label={decreaseLabel} onClick={onDecrease} disabled={!canDecreaseFontStep(fontStep)}>
        <MinusIcon />
      </IconButton>
      <span className="font-stepper__value" aria-hidden="true">
        Aa
      </span>
      <IconButton label={increaseLabel} onClick={onIncrease} disabled={!canIncreaseFontStep(fontStep)}>
        <PlusIcon />
      </IconButton>
    </div>
  );
}
