import { useEffect, useState } from 'react';
import { audioFor, formatBytes, formatClock } from '../core/audio/catalog';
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
import { audioUrl } from '../core/audio/catalog';
import { CloseIcon, ListenIcon, PauseIcon, PlayIcon } from './icons';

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

  useEffect(() => subscribe(setPlayer), []);

  useEffect(() => {
    if (!open || !audio) return;
    let cancelled = false;
    void (async () => {
      const exists = await isSaved(audio.file);
      if (cancelled) return;
      setSaved(exists);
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
        <div className="sheet__head">
          <h2 className="sheet__title">{t('audioTitle')}</h2>
          <button type="button" className="icon-btn" aria-label={t('close')} onClick={onClose}>
            <CloseIcon size={18} />
          </button>
        </div>

        <div className="audio__body">
          <p className="audio__hour">{hourName}</p>
          <p className="audio__artist">
            <ListenIcon size={16} />
            {artist}
          </p>

          {!ready && !downloading ? (
            <>
              <p className="audio__meta">
                {displayDigits(formatBytes(audio.bytes, language), language)} · {displayDigits(formatClock(audio.seconds), language)}
              </p>
              <p className="audio__hint">{t('audioWifiHint')}</p>
              {failed ? <p className="audio__error">{t('audioFailed')}</p> : null}
              <button type="button" className="btn btn--primary audio__cta" onClick={() => void startDownload()}>
                {failed ? t('audioRetry') : t('audioDownload')}
              </button>
            </>
          ) : null}

          {downloading ? (
            <>
              <div className="audio__progress" role="progressbar" aria-valuenow={Math.round(player.progress * 100)}>
                <span style={{ width: `${Math.round(player.progress * 100)}%` }} />
              </div>
              <p className="audio__meta">{t('audioDownloading', { pct: displayDigits(String(Math.round(player.progress * 100)), language) })}</p>
              <button type="button" className="btn audio__cta" onClick={cancelDownload}>
                {t('cancel')}
              </button>
            </>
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
                  {player.playing ? <PauseIcon size={22} /> : <PlayIcon size={22} />}
                </button>
                <span className="audio__time">
                  <span className="audio__time-now">{displayDigits(formatClock(player.currentTime), language)}</span>
                  <span className="audio__time-sep">/</span>
                  <span className="audio__time-total">{displayDigits(formatClock(duration), language)}</span>
                </span>
              </div>
              <p className="audio__saved">{saved ? t('audioSavedNote') : t('audioMemoryNote')}</p>
              <button type="button" className="link-btn audio__remove" onClick={() => void remove(audio.file).then(() => setSaved(false))}>
                {t('audioRemove')}
              </button>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
