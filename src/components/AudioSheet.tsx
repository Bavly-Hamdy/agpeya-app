import { useEffect, useState } from 'react';
import { audioFor, audioUrl, formatBytes, formatClock } from '../core/audio/catalog';
import { displayDigits, type HourId } from '../core';
import { useT } from '../hooks/useT';
import { useSettings } from '../state/AppState';
import {
  cancelDownload,
  download,
  getState,
  isSaved,
  load,
  pause,
  play,
  remove,
  seek,
  setNowPlaying,
  subscribe,
  type PlayerState,
} from '../platform/audio';
import { CheckIcon, CloseIcon, DownloadIcon, ListenIcon, PauseIcon, PlayIcon } from './icons';
import { IconButton } from './IconButton';
import { spawnRipple } from './ripple';

const ARTIST_KEYS = {
  abufam: 'audioArtistAbuFam',
  boles: 'audioArtistBoles',
  full: 'audioArtistFull',
} as const;

interface AudioSheetProps {
  hourId: HourId;
  hourName: string;
  open: boolean;
  onClose: () => void;
}

/**
 * ورقة الاستماع: بتعرّض حجم الملف قبل التنزيل، وبعد كده مشغّل حقيقي
 * (تشغيل/إيقاف، شريط تقدّم، تنقّل) بيشتغل من الملف المحفوظ على الجهاز.
 */
export function AudioSheet({ hourId, hourName, open, onClose }: AudioSheetProps) {
  const t = useT();
  const { language } = useSettings();
  const audio = audioFor(hourId);
  const artist = audio ? t(ARTIST_KEYS[audio.artist]) : '';
  const [player, setPlayer] = useState<PlayerState>(getState());
  const [saved, setSaved] = useState(false);
  /** لسه بنسأل الجهاز إذا الملف محفوظ — بنعرض هيكل عظمي بدل قفزة. */
  const [checking, setChecking] = useState(true);

  useEffect(() => subscribe(setPlayer), []);

  useEffect(() => {
    if (!open || !audio) return;
    let cancelled = false;
    setChecking(true);
    void (async () => {
      const exists = await isSaved(audio.file);
      if (cancelled) return;
      setSaved(exists);
      setChecking(false);
      if (exists) {
        const ready = await load(audio.file);
        if (ready && !cancelled) setNowPlaying(hourName, artist);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, audio, hourName, artist]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || !audio) return null;

  const downloading = player.status === 'downloading' && player.file === audio.file;
  const ready = player.status === 'ready' && player.file === audio.file;
  const failed = player.status === 'error' && player.file === audio.file;
  const duration = ready && player.duration > 0 ? player.duration : audio.seconds;
  const pct = Math.round(player.progress * 100);
  const moved = Math.round(audio.bytes * player.progress);

  const startDownload = async () => {
    const ok = await download(audio.file, audioUrl(audio.file));
    if (ok) {
      setSaved(true);
      const loaded = await load(audio.file);
      if (loaded) {
        setNowPlaying(hourName, artist);
        await play();
      }
    }
  };

  return (
    <div className="sheet" role="dialog" aria-modal="true" aria-label={t('audioTitle')} onClick={onClose}>
      <div className="sheet__panel audio" onClick={(event) => event.stopPropagation()}>
        <span className="sheet__grab" aria-hidden="true" />

        <div className="sheet__head">
          <h2 className="sheet__title">{t('audioTitle')}</h2>
          <IconButton label={t('close')} onClick={onClose}>
            <CloseIcon size={18} />
          </IconButton>
        </div>

        <div className="audio__body">
          <div className="audio__hero">
            <span className="audio__badge" aria-hidden="true">
              <ListenIcon size={22} />
            </span>
            <span className="audio__titles">
              <span className="audio__hour">{hourName}</span>
              <span className="audio__artist">{artist}</span>
            </span>
            {saved && !checking ? (
              <span className="audio__saved-chip">
                <CheckIcon size={14} />
                {t('audioOffline')}
              </span>
            ) : null}
          </div>

          {checking ? (
            <div className="audio__skeleton" aria-hidden="true">
              <span className="skeleton skeleton--line" />
              <span className="skeleton skeleton--line skeleton--short" />
              <span className="skeleton skeleton--block" />
            </div>
          ) : null}

          {!checking && !ready && !downloading ? (
            <>
              <div className="audio__stats">
                <span className="audio__chip">{displayDigits(formatBytes(audio.bytes, language), language)}</span>
                <span className="audio__chip">{displayDigits(formatClock(audio.seconds), language)}</span>
              </div>
              <p className="audio__hint">{t('audioWifiHint')}</p>
              {failed ? <p className="audio__error">{t('audioFailed')}</p> : null}
              {failed && player.errorDetail ? (
                <p
                  className="audio__error-detail"
                  dir={player.errorDetail === 'blocked-host' || player.errorDetail === 'size-mismatch' ? undefined : 'ltr'}
                >
                  {player.errorDetail === 'blocked-host'
                    ? t('audioErrHost')
                    : player.errorDetail === 'size-mismatch'
                      ? t('audioErrSize')
                      : player.errorDetail}
                </p>
              ) : null}
              <button
                type="button"
                className="btn btn--primary audio__cta"
                onPointerDown={spawnRipple}
                onClick={() => void startDownload()}
              >
                <DownloadIcon size={20} />
                {failed ? t('audioRetry') : t('audioDownload')}
              </button>
            </>
          ) : null}

          {downloading ? (
            <div className="audio__dl">
              <div className="audio__dl-row">
                <span className="audio__dl-label">{t('audioDownloadingShort')}</span>
                <span className="audio__dl-pct">{displayDigits(`${pct}%`, language)}</span>
              </div>
              <div
                className="audio__bar"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={pct}
              >
                <span className="audio__bar-fill" style={{ width: `${pct}%` }} />
              </div>
              <p className="audio__meta">
                {displayDigits(formatBytes(moved, language), language)} /{' '}
                {displayDigits(formatBytes(audio.bytes, language), language)}
              </p>
              <button type="button" className="btn audio__cta" onPointerDown={spawnRipple} onClick={cancelDownload}>
                {t('cancel')}
              </button>
            </div>
          ) : null}

          {ready ? (
            <>
              <div className="audio__controls">
                <input
                  className="audio__seek"
                  type="range"
                  min={0}
                  max={Math.round(duration)}
                  step={1}
                  value={Math.round(player.currentTime)}
                  aria-label={t('audioSeek')}
                  onChange={(event) => seek(Number(event.target.value))}
                />
                <button
                  type="button"
                  className="audio__play"
                  aria-label={player.playing ? t('audioPause') : t('audioPlay')}
                  onClick={() => (player.playing ? pause() : void play())}
                >
                  {player.playing ? <PauseIcon size={26} /> : <PlayIcon size={26} />}
                </button>
                <span className="audio__time">
                  <span className="audio__time-now">{displayDigits(formatClock(player.currentTime), language)}</span>
                  <span className="audio__time-sep">/</span>
                  <span className="audio__time-total">{displayDigits(formatClock(duration), language)}</span>
                </span>
              </div>
              <p className="audio__saved">{saved ? t('audioSavedNote') : t('audioMemoryNote')}</p>
              <button
                type="button"
                className="link-btn audio__remove"
                onClick={() => void remove(audio.file).then(() => setSaved(false))}
              >
                {t('audioRemove')}
              </button>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
