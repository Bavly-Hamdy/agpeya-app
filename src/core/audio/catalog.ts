import type { HourId } from '../index';

/**
 * تسجيلات الصلوات: الست ساعات بصوت فريق أبو فام، وخدمات نصف الليل التلاتة
 * بصوت الشماس بولس ملاك، وستار الظلمة تسجيل كامل. كلها مضغوطة بنفس الإعدادات:
 * مونو ٢٤ كيلوهرتز، ٤٨ كيلوبت/ثانية. الملفات على GitHub Releases
 * (tag: audio-v1) والتطبيق بينزّلها مرة واحدة ويحفظها على الجهاز.
 */
export interface HourAudio {
  /** اسم الملف على الريليز واسمه في التخزين المحلي. */
  file: string;
  /** الحجم بالبايت، بيتعرض للمستخدم قبل التنزيل. */
  bytes: number;
  /** المدة بالثواني. */
  seconds: number;
  /** مين اللي بيقرأ: فريق أبو فام، الشماس بولس ملاك، أو تسجيل كامل مش منسوب. */
  artist: 'abufam' | 'boles' | 'full';
}

const BASE = 'https://github.com/Bavly-Hamdy/agpeya-app/releases/download/audio-v1/';

export const HOUR_AUDIO: Partial<Record<HourId, HourAudio>> = {
  prime: { file: 'baker.mp3', bytes: 26345037, seconds: 4391, artist: 'abufam' },
  terce: { file: 'third.mp3', bytes: 18857469, seconds: 3143, artist: 'abufam' },
  sext: { file: 'sixth.mp3', bytes: 17856237, seconds: 2976, artist: 'abufam' },
  none: { file: 'ninth.mp3', bytes: 16741677, seconds: 2790, artist: 'abufam' },
  vespers: { file: 'ghoroub.mp3', bytes: 11946333, seconds: 1991, artist: 'abufam' },
  compline: { file: 'noum.mp3', bytes: 16406589, seconds: 2734, artist: 'abufam' },
  midnight1: { file: 'midnight-1.mp3', bytes: 30052570, seconds: 3471, artist: 'boles' },
  midnight2: { file: 'midnight-2.mp3', bytes: 17436732, seconds: 1368, artist: 'boles' },
  midnight3: { file: 'midnight-3.mp3', bytes: 20686235, seconds: 1910, artist: 'boles' },
  veil: { file: 'star.mp3', bytes: 21066816, seconds: 3511, artist: 'full' },
};

export function audioFor(hourId: HourId): HourAudio | null {
  return HOUR_AUDIO[hourId] ?? null;
}

/** الحجم المسجّل للملف ده بالبايت، أو صفر لو مش في الكتالوج. */
export function bytesForFile(file: string): number {
  const entry = Object.values(HOUR_AUDIO).find((value) => value.file === file);
  return entry?.bytes ?? 0;
}

/** الساعة اللي الملف ده بتاعتها — بيستخدمها قسم الصوت في الإعدادات. */
export function hourIdForFile(file: string): HourId | null {
  const entry = Object.entries(HOUR_AUDIO).find(([, value]) => value.file === file);
  return entry ? (entry[0] as HourId) : null;
}

export function audioUrl(file: string): string {
  return `${BASE}${file}`;
}

/** «٧٣٫٢ ميجا» أو «٨١٢ كيلو» — بيتعرض قبل التنزيل وفي الإعدادات. */
export function formatBytes(bytes: number, language: 'ar' | 'en'): string {
  const mb = bytes / (1024 * 1024);
  const value = mb >= 1 ? `${mb.toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`;
  if (language !== 'ar') return value;
  // الفاصلة العشرية العربية (٫) بدل النقطة اللاتينية: النقطة جوه أرقام عربية
  // بتتلخبط مع علامات الترقيم وبتخلي الرقم يتقري غلط.
  return value.replace('MB', 'ميجا').replace('KB', 'كيلو').replace('.', '\u066B');
}

/** ٣:١١ أو ٧٣:١١ — دقايق:ثواني. */
export function formatClock(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) return '0:00';
  const whole = Math.floor(totalSeconds);
  const minutes = Math.floor(whole / 60);
  const seconds = whole % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}
