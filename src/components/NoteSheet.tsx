import { useEffect, useRef, useState } from 'react';
import { displayDigits } from '../core';
import { useSettings } from '../state/AppState';
import { CloseIcon } from './icons';

interface NoteSheetProps {
  open: boolean;
  title: string;
  label: string;
  placeholder: string;
  /** النص المحدد، بيتعرض فوق خانة الكتابة عشان تعرف بتكتب على إيه. */
  quote: string;
  initial: string;
  saveLabel: string;
  cancelLabel: string;
  onSave: (note: string) => void;
  onCancel: () => void;
}

/**
 * ورقة النوت: كتابة ملاحظة على تحديد. بتفتح فوق القارئ، والخلفية بتبقى معتمة
 * شوية عشان التركيز، ومفيش أي حركة أو ظل — نفس لغة الكتاب.
 */
export function NoteSheet({
  open,
  title,
  label,
  placeholder,
  quote,
  initial,
  saveLabel,
  cancelLabel,
  onSave,
  onCancel,
}: NoteSheetProps) {
  const { language } = useSettings();
  const [value, setValue] = useState(initial);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setValue(initial);
    const timer = window.setTimeout(() => inputRef.current?.focus(), 40);
    return () => window.clearTimeout(timer);
  }, [open, initial]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCancel();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div className="sheet" role="dialog" aria-modal="true" aria-label={title}>
      <div className="sheet__panel sheet__panel--note">
        <span className="sheet__grab" aria-hidden="true" />
        <div className="sheet__head">
          <h2 className="sheet__title">{title}</h2>
          <button type="button" className="icon-btn" aria-label={cancelLabel} onClick={onCancel}>
            <CloseIcon size={16} />
          </button>
        </div>
        <p className="sheet__quote">{displayDigits(quote, language)}</p>
        <label className="sheet__label" htmlFor="note-input">
          {label}
        </label>
        <textarea
          id="note-input"
          ref={inputRef}
          className="sheet__input"
          dir="auto"
          value={value}
          placeholder={placeholder}
          rows={4}
          onChange={(event) => setValue(event.target.value)}
        />
        <div className="sheet__actions">
          <button type="button" className="btn btn--primary" onClick={() => onSave(value)}>
            {saveLabel}
          </button>
          <button type="button" className="btn" onClick={onCancel}>
            {cancelLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
