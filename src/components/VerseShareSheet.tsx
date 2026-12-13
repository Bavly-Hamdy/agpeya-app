import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { IconButton } from './IconButton';
import { CloseIcon } from './icons';
import { useT } from '../hooks/useT';
import { useDialogFocus } from '../hooks/useDialogFocus';
import { renderVerseImage, shareImage, downloadBlob, VERSE_FORMATS } from '../platform/share';
import { useSettings } from '../state/AppState';
import type { VerseImageInput, VerseImageFormat } from '../platform/share';
import { saveImageToGallery, shareImageFile } from '../platform/gallery';
import { copyText } from '../platform/textShare';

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
  const { cardStyle } = useSettings();
  const panelRef = useDialogFocus(open);
  const [format, setFormat] = useState<VerseImageFormat>('portrait');
  const [state, setState] = useState<SheetState>({ status: 'loading' });
  const [status, setStatus] = useState<string | null>(null);
  const urlRef = useRef<string | null>(null);

  useEffect(() => {
    if (!open || !input) return;
    let alive = true;
    setState({ status: 'loading' });
    setStatus(null);
    renderVerseImage(input, cardStyle, format)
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
  }, [open, input, cardStyle, format]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  // المشاركة على الموبايل بتفتح شيت أندرويد بالملف نفسه؛ على الويب بنرجع
  // لمشاركة المتصفح أو التنزيل العادي.
  const share = async () => {
    if (state.status !== 'ready') return;
    const native = await shareImageFile(state.blob, filename, t('verseTitle'));
    if (native === 'unsupported') {
      const result = await shareImage(state.blob, filename, t('verseTitle'));
      setStatus(result === 'shared' ? t('shareShared') : result === 'downloaded' ? t('shareDownloaded') : null);
      return;
    }
    if (native === 'shared') setStatus(t('shareShared'));
    else if (native === 'failed') setStatus(t('shareFailed'));
    else setStatus(null);
  };

  // الحفظ في صور الجهاز: مفيش رسالة نجاح غير لما الكتابة ترجع من النظام.
  const save = async () => {
    if (state.status !== 'ready') return;
    setStatus(null);
    const result = await saveImageToGallery(state.blob, filename);
    if (result === 'saved') {
      setStatus(t('shareSaved'));
      return;
    }
    if (result === 'unsupported') {
      try {
        downloadBlob(state.blob, filename);
        setStatus(t('shareDownloaded'));
      } catch {
        setStatus(t('shareFailed'));
      }
      return;
    }
    setStatus(t('shareSaveFailed'));
  };

  // مشاركة الكلام نفسه: ناس كتير بتحب تلصق النص في واتساب أو ملاحظاتها بدل
  // صورة. النسخ بيشتغل من غير أي شبكة.
  const copy = async () => {
    if (!input) return;
    const text = [input.text.trim(), input.reference ? `— ${input.reference}` : '']
      .filter(Boolean)
      .join('\n\n');
    const ok = await copyText(text);
    setStatus(ok ? t('shareCopied') : t('shareFailed'));
  };

  /**
   * الشيت بيترسم على `document.body` مش جوه الكارت اللي فتحه: أي أب عنده
   * `contain: layout` (زي كارت الآية) بيبقى هو المرجع لـ`position: fixed`،
   * فالشيت كان بيتحشر جوه الكارت ورأسه ومعاينته بيتقصّوا.
   */
  const sheet = (
    <div className="sheet" role="dialog" aria-modal="true" aria-label={t('shareTitle')}>
      <div className="sheet__panel share" ref={panelRef} tabIndex={-1}>
        <span className="sheet__grab" aria-hidden="true" />
        <div className="sheet__header">
          <span className="sheet__title">{t('shareTitle')}</span>
          <IconButton label={t('close')} onClick={onClose}>
            <CloseIcon size={16} />
          </IconButton>
        </div>

        <div className="share__formats" role="radiogroup" aria-label={t('shareFormat')}>
          {VERSE_FORMATS.map((value) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={format === value}
              className={format === value ? 'share__format is-on' : 'share__format'}
              onClick={() => setFormat(value)}
            >
              {t(
                value === 'square'
                  ? 'shareFormatSquare'
                  : value === 'story'
                    ? 'shareFormatStory'
                    : 'shareFormatPortrait',
              )}
            </button>
          ))}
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
            <button type="button" className="btn btn--primary" onClick={() => void share()}>
              {t('shareAction')}
            </button>
          ) : null}
          {state.status === 'ready' ? (
            <button type="button" className="btn" onClick={() => void save()}>
              {t('shareSave')}
            </button>
          ) : null}
          <button type="button" className="btn" onClick={() => void copy()}>
            {t('shareCopyText')}
          </button>
        </div>
        <button type="button" className="share__close" onClick={onClose}>
          {t('close')}
        </button>
      </div>
    </div>
  );
  return typeof document === 'undefined' ? sheet : createPortal(sheet, document.body);
}
