import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem, type ProgressStatus } from '@capacitor/filesystem';
import { bytesForFile } from '../core/audio/catalog';

/**
 * مشغّل صوت الصلوات: بينزّل الملف مرة واحدة على الجهاز، وبعد كده بيشتغل
 * من غير إنترنت. على المتصفح (المعاينة) بيشتغل من الذاكرة من غير ما يحفظ.
 */

const FOLDER = 'audio';

export type AudioStatus = 'idle' | 'downloading' | 'ready' | 'error';

export interface PlayerState {
  hourId: string | null;
  file: string | null;
  status: AudioStatus;
  /** ٠ لـ١ أثناء التنزيل. */
  progress: number;
  playing: boolean;
  currentTime: number;
  duration: number;
  /** محفوظ على الجهاز ولا شغال من الذاكرة بس. */
  saved: boolean;
  /** نص الخطأ الحقيقي آخر مرة فشل التنزيل — بيتعرض في الشيت بدل التخمين. */
  errorDetail: string | null;
}

const initial: PlayerState = {
  hourId: null,
  file: null,
  status: 'idle',
  progress: 0,
  playing: false,
  currentTime: 0,
  duration: 0,
  saved: false,
  errorDetail: null,
};

let state: PlayerState = { ...initial };
const listeners = new Set<(next: PlayerState) => void>();
let audio: HTMLAudioElement | null = null;
let downloadAbort: AbortController | null = null;
/** المستخدم لغى التنزيل الأصلي؛ بنمسح الملف أول ما ينزل. */
let nativeCancel = false;
const memoryBlobs = new Map<string, string>();

function emit(patch: Partial<PlayerState>) {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener(state));
}

export function subscribe(listener: (next: PlayerState) => void): () => void {
  listeners.add(listener);
  listener(state);
  return () => {
    listeners.delete(listener);
  };
}

export function getState(): PlayerState {
  return state;
}

function isNative(): boolean {
  return Capacitor.isNativePlatform();
}

function pathFor(file: string): string {
  return `${FOLDER}/${file}`;
}

/** الملف موجود على الجهاز؟ */
export async function isSaved(file: string): Promise<boolean> {
  if (memoryBlobs.has(file)) return true;
  if (!isNative()) return false;
  try {
    const info = await Filesystem.stat({ path: pathFor(file), directory: Directory.Data });
    return (info.size ?? 0) > 0;
  } catch {
    return false;
  }
}

/**
 * الملفات الصوتية بتتحدّث من صفحة إصدارات الريبو بس. أي رابط تاني بيتمنع قبل
 * ما يخرج أي طلب، حتى لو الرابط اتغيّر بالغلط في الكتالوج أو في مكان تاني.
 */
const ALLOWED_HOSTS = new Set([
  'github.com',
  'objects.githubusercontent.com',
  'release-assets.githubusercontent.com',
]);

function assertTrustedUrl(url: string): void {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error('blocked-host');
  }
  if (parsed.protocol !== 'https:' || !ALLOWED_HOSTS.has(parsed.hostname)) {
    throw new Error('blocked-host');
  }
}

/** الملف لازم يكون بنفس الحجم المسجّل في الكتالوج، وإلا مش بنشغّله. */
function assertExpectedSize(file: string, size: number): void {
  const expected = bytesForFile(file);
  if (expected > 0 && size !== expected) throw new Error('size-mismatch');
}

/** بينزّل الملف ويحفظه على الجهاز، وبيبلّغ بنسبة التقدّم. */
export async function download(file: string, url: string): Promise<boolean> {
  assertTrustedUrl(url);
  downloadAbort?.abort();
  const controller = new AbortController();
  downloadAbort = controller;
  emit({ file, status: 'downloading', progress: 0, saved: false, playing: false, currentTime: 0, errorDetail: null });

  try {
    if (isNative()) {
      // التنزيل بيتعمل من الطبقة الأصلية مش بـfetch: ملفات GitHub Releases
      // بترجّع ٣٠٢ على release-assets.githubusercontent.com ومحدش فيهم بيبعت
      // Access-Control-Allow-Origin، فطلب fetch من أصل الـWebView (https://localhost)
      // بيتمنع بـCORS قبل ما ينزل بايت واحد. التنزيل الأصلي مش خاضع لـCORS.
      nativeCancel = false;
      // downloadFile في بلجن Filesystem بيفتح الملف للكتابة على طول وبيتجاهل
      // recursive، فلو مجلد audio مش موجود بيرمي FileNotFoundException قبل
      // ما ينزل أي بايت. بننشئه الأول.
      await Filesystem.mkdir({ path: FOLDER, directory: Directory.Data, recursive: true }).catch(() => undefined);
      const listener = await Filesystem.addListener('progress', (status: ProgressStatus) => {
        const total = Number(status.contentLength) || 0;
        if (total > 0) emit({ progress: Math.min(0.99, Number(status.bytes) / total) });
      });
      try {
        await Filesystem.downloadFile({
          url,
          path: pathFor(file),
          directory: Directory.Data,
          recursive: true,
          progress: true,
        });
      } finally {
        await listener.remove();
      }

      if (nativeCancel) {
        await Filesystem.deleteFile({ path: pathFor(file), directory: Directory.Data }).catch(() => undefined);
        emit({ status: 'idle', progress: 0 });
        return false;
      }

      const info = await Filesystem.stat({ path: pathFor(file), directory: Directory.Data });
      if ((info.size ?? 0) === 0) throw new Error('empty file');
      try {
        assertExpectedSize(file, info.size ?? 0);
      } catch (error) {
        await Filesystem.deleteFile({ path: pathFor(file), directory: Directory.Data }).catch(() => undefined);
        throw error;
      }
    } else {
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok || !response.body) throw new Error(`HTTP ${response.status}`);
      const total = Number(response.headers.get('content-length') || 0);
      const reader = response.body.getReader();
      // المعاينة على المتصفح: بنجمع الملف في الذاكرة ونشغّله من blob.
      const chunks: Uint8Array[] = [];
      let received = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!value) continue;
        chunks.push(value);
        received += value.length;
        if (total > 0) emit({ progress: Math.min(0.99, received / total) });
      }
      assertExpectedSize(file, received);
      const blob = new Blob(chunks as BlobPart[], { type: 'audio/mpeg' });
      memoryBlobs.set(file, URL.createObjectURL(blob));
    }

    emit({ file, status: 'ready', progress: 1, saved: isNative() });
    return true;
  } catch (error) {
    if ((error as Error)?.name === 'AbortError') {
      emit({ file, status: 'idle', progress: 0 });
      return false;
    }
    const detail = String((error as Error)?.message || error);
    (globalThis as any).__audioErr = detail;
    emit({ file, status: 'error', progress: 0, errorDetail: detail });
    return false;
  } finally {
    if (downloadAbort === controller) downloadAbort = null;
  }
}

export function cancelDownload() {
  nativeCancel = true;
  downloadAbort?.abort();
}

async function sourceFor(file: string): Promise<string | null> {
  const memory = memoryBlobs.get(file);
  if (memory) return memory;
  if (!isNative()) return null;
  try {
    const { uri } = await Filesystem.getUri({ path: pathFor(file), directory: Directory.Data });
    return Capacitor.convertFileSrc(uri);
  } catch {
    return null;
  }
}

function ensureAudio(): HTMLAudioElement {
  if (audio) return audio;
  const element = new Audio();
  element.preload = 'metadata';
  element.addEventListener('timeupdate', () => emit({ currentTime: element.currentTime }));
  element.addEventListener('loadedmetadata', () => emit({ duration: element.duration || 0 }));
  element.addEventListener('play', () => emit({ playing: true }));
  element.addEventListener('pause', () => emit({ playing: false }));
  element.addEventListener('ended', () => emit({ playing: false, currentTime: 0 }));
  audio = element;
  return element;
}

/** بيجهّز الملف للتشغيل من مكانه المحفوظ. */
export async function load(file: string): Promise<boolean> {
  const element = ensureAudio();
  const source = await sourceFor(file);
  if (!source) return false;
  if (!element.src.endsWith(source)) {
    element.src = source;
    element.load();
  }
  emit({ file, status: 'ready', progress: 1, duration: element.duration || 0 });
  return true;
}

export async function play(): Promise<void> {
  const element = ensureAudio();
  try {
    await element.play();
    if ('mediaSession' in navigator) {
      navigator.mediaSession.playbackState = 'playing';
    }
  } catch {
    emit({ playing: false });
  }
}

export function pause() {
  audio?.pause();
}

export async function stopAndReset() {
  if (audio) {
    audio.pause();
    audio.currentTime = 0;
    audio.removeAttribute('src');
    audio.load();
  }
  emit({ playing: false, currentTime: 0, duration: 0, status: 'idle', progress: 0, file: null, hourId: null });
}

export function seek(seconds: number) {
  if (!audio) return;
  audio.currentTime = Math.max(0, Math.min(seconds, audio.duration || seconds));
  emit({ currentTime: audio.currentTime });
}

/** بيوصّل بيانات الإشعار (شاشة القفل) بالصلاة اللي بتتسمع. */
export function setNowPlaying(title: string, subtitle: string) {
  if (!('mediaSession' in navigator)) return;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({
      title,
      artist: subtitle,
      album: 'الأجبية',
    });
    navigator.mediaSession.setActionHandler('play', () => void play());
    navigator.mediaSession.setActionHandler('pause', () => pause());
    navigator.mediaSession.setActionHandler('seekbackward', () => seek((audio?.currentTime ?? 0) - 15));
    navigator.mediaSession.setActionHandler('seekforward', () => seek((audio?.currentTime ?? 0) + 15));
  } catch {
    // المتصفح مش بيدعم الإشعار؛ التشغيل نفسه شغال.
  }
}

/** بيمسح الملف المحفوظ من الجهاز. */
export async function remove(file: string): Promise<void> {
  const memory = memoryBlobs.get(file);
  if (memory) {
    URL.revokeObjectURL(memory);
    memoryBlobs.delete(file);
  }
  if (isNative()) {
    try {
      await Filesystem.deleteFile({ path: pathFor(file), directory: Directory.Data });
    } catch {
      // أصلاً مش موجود.
    }
  }
  if (state.file === file) {
    pause();
    emit({ status: 'idle', progress: 0, saved: false, playing: false, currentTime: 0, duration: 0, file: null });
  }
}

/** كل الملفات المحفوظة وحجمها — لشاشة الإعدادات. */
export async function savedFiles(): Promise<{ file: string; bytes: number }[]> {
  const result: { file: string; bytes: number }[] = [];
  if (!isNative()) return result;
  try {
    const listing = await Filesystem.readdir({ path: FOLDER, directory: Directory.Data });
    for (const entry of listing.files) {
      const name = typeof entry === 'string' ? entry : entry.name;
      if (!name.endsWith('.mp3')) continue;
      try {
        const info = await Filesystem.stat({ path: pathFor(name), directory: Directory.Data });
        result.push({ file: name, bytes: info.size ?? 0 });
      } catch {
        // اتحذف في النص.
      }
    }
  } catch {
    // مفيش مجلد لسه.
  }
  return result;
}
