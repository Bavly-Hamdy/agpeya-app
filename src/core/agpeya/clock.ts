import type { LocalizedText } from './index';

/**
 * مواعيد الساعات على مدار اليوم.
 *
 * المصدر الوحيد هو نص الوقت المحفوظ في الفهرس نفسه (`hours[].time`)، فمفيش
 * جدول مواعيد ثاني في الكود يقدر يختلف عن البيانات. الساعة اللي مالهاش وقت
 * محدد (صلاة ستار الظلمة) ترجع null وتُستبعد من الشريط.
 */

const ARABIC_DIGITS = /[٠-٩]/g;

function toLatinDigits(value: string): string {
  return value.replace(ARABIC_DIGITS, (digit) => String(digit.charCodeAt(0) - 0x0660));
}

/** الدقائق من منتصف الليل لموعد مكتوب، أو null لو النص مش فيه وقت. */
export function clockMinutes(time: LocalizedText | null | undefined): number | null {
  if (!time) return null;

  // النص الإنجليزي أبسط صيغة: "6:00 AM".
  const english = time.en ? /(\d{1,2}):(\d{2})\s*([AaPp][Mm])/.exec(time.en) : null;
  if (english) {
    const hour = Number(english[1]) % 12;
    const minutes = Number(english[2]);
    const isPm = english[3].toLowerCase() === 'pm';
    return (hour + (isPm ? 12 : 0)) * 60 + minutes;
  }

  // العربي: «الساعة الأولى · ٦ صباحًا» أو «١٢ بعد منتصف الليل».
  if (!time.ar) return null;
  const arabic = /(\d{1,2})\s*:\s*(\d{2})/.exec(toLatinDigits(time.ar)) ?? /(\d{1,2})(?!\d)/.exec(toLatinDigits(time.ar));
  if (!arabic) return null;

  const rawHour = Number(arabic[1]);
  const minutes = arabic[2] ? Number(arabic[2]) : 0;
  const text = time.ar;
  const isPm = /مساء|مساءً|ظهر|ظهرًا|العصر/.test(text);
  const hour = rawHour % 12;
  return (hour + (isPm ? 12 : 0)) * 60 + minutes;
}

/** الدقائق الحالية من منتصف الليل بتوقيت الجهاز. */
export function nowMinutes(date: Date): number {
  return date.getHours() * 60 + date.getMinutes();
}
