import { useEffect, useRef, useState } from 'react';
import { IconButton } from './IconButton';
import { CloseIcon } from './icons';
import { useT } from '../hooks/useT';
import { useDialogFocus } from '../hooks/useDialogFocus';
import { renderVerseImage, shareImage, downloadBlob, canShareFiles } from '../platform/share';
import type { VerseImageInput } from '../platform/share';

type SheetState =
  | { status: 'loading' }
  | { status: 'ready'; blob: Blob; url: string }
  | { status: 'error' };

interface VerseShareSheetProps {
  open: boolean;
  input: VerseImageInput | null;
  filename: string;
  onClose: () => void;
}

/**
 * معاينة الصورة قبل المشاركة: المستخدم بيشوف اللي هيتشارك فعلًا، والتشكيل
 * العربي بيبان قدامه بدل ما يتفاجئ بيه بعد الإرسال.
 */
export function VerseShareSheet({ open, input, filename, onClose }: VerseShareSheetProps) {
  const t = useT();
  const panelRef = useDialogFocus(open);
  const [state, setState] = useState<SheetState>({ status: 'loading' });
  const [status, setStatus] = useState<string | null>(null);
  const urlRef = useRef<string | null>(null);

  useEffect(() => {
    if (!open || !input) return;
    let alive = true;
    setState({ status: 'loading' });
    setStatus(null);
    renderVerseImage(input)
      .then((blob) => {
        if (!alive) return;
        const url = URL.createObjectURL(blob);
        urlRef.current = url;
        setState({ status: 'ready', blob, url });
      })
      .catch(() => {
        if (alive) setState({ status: 'error' });
      });
    return () => {
      alive = false;
      if (urlRef.current) {
        URL.revokeObjectURL(urlRef.current);
        urlRef.current = null;
      }
    };
  }, [open, input]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const share = async () => {
    if (state.status !== 'ready') return;
    const result = await shareImage(state.blob, filename, t('verseTitle'));
    setStatus(result === 'shared' ? t('shareShared') : result === 'downloaded' ? t('shareDownloaded') : null);
  };

  const save = () => {
    if (state.status !== 'ready') return;
    try {
      downloadBlob(state.blob, filename);
      setStatus(t('shareDownloaded'));
    } catch {
      setStatus(t('shareFailed'));
    }
  };

  return (
    <div className="sheet" role="dialog" aria-modal="true" aria-label={t('shareTitle')}>
      <div className="sheet__panel share" ref={panelRef} tabIndex={-1}>
        <div className="sheet__header">
          <span className="sheet__title">{t('shareTitle')}</span>
          <IconButton label={t('close')} onClick={onClose}>
            <CloseIcon size={16} />
          </IconButton>
        </div>

        <div className="share__body">
          {state.status === 'loading' ? <p className="share__pending">{t('verseLoading')}</p> : null}
          {state.status === 'error' ? <p className="share__pending">{t('shareFailed')}</p> : null}
          {state.status === 'ready' ? (
            <img className="share__image" src={state.url} alt={t('shareTitle')} />
          ) : null}
          <p className="share__note">{t('shareNote')}</p>
          {status ? (
            <p className="share__status" role="status">
              {status}
            </p>
          ) : null}
        </div>

        <div className="share__actions">
          {state.status === 'ready' ? (
            <>
              <button type="button" className="btn btn--primary" onClick={() => void share()}>
                {canShareFiles(state.blob) ? t('shareAction') : t('shareSave')}
              </button>
              {canShareFiles(state.blob) ? (
                <button type="button" className="btn" onClick={save}>
                  {t('shareSave')}
                </button>
              ) : null}
            </>
          ) : null}
          <button type="button" className="btn" onClick={onClose}>
            {t('close')}
          </button>
        </div>
      </div>
    </div>
  );
}
