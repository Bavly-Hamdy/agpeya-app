import { useEffect } from 'react';
import { displayDigits, formatNumber, resolveSectionTitle } from '../core';
import type { Hour, LanguageCode } from '../core';
import { useT } from '../hooks/useT';
import { useDialogFocus } from '../hooks/useDialogFocus';
import { CloseIcon } from './icons';
import { IconButton } from './IconButton';

interface ContentsDialogProps {
  open: boolean;
  hour: Hour;
  language: LanguageCode;
  activeIndex: number;
  onSelect: (index: number) => void;
  onClose: () => void;
}

export function ContentsDialog({
  open,
  hour,
  language,
  activeIndex,
  onSelect,
  onClose,
}: ContentsDialogProps) {
  const t = useT();
  const panelRef = useDialogFocus(open);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="sheet" role="presentation" onClick={onClose}>
      <div
        className="sheet__panel"
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={t('contents')}
        onClick={(event) => event.stopPropagation()}
      >
        <span className="sheet__grab" aria-hidden="true" />
        <div className="sheet__header">
          <h2 className="sheet__title">{t('contents')}</h2>
          <IconButton label={t('close')} onClick={onClose}>
            <CloseIcon size={18} />
          </IconButton>
        </div>
        <ol className="sheet__list">
          {hour.sections.map((section, index) => {
            const title = displayDigits(resolveSectionTitle(section, language), language);
            return (
              <li key={section.id}>
                <button
                  type="button"
                  className={['sheet__item', index === activeIndex ? 'is-active' : '']
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => onSelect(index)}
                >
                  <span className="sheet__item-index" aria-hidden="true">
                    {formatNumber(index + 1, language)}
                  </span>
                  <span className="sheet__item-title">{title}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
