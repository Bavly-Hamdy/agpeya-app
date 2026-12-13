/**
 * مؤقت «صلّي معايا»: عدّاد وقت بسيط بيشتغل جوّه القارئ.
 *
 * ليه مؤقت في تطبيق أجبية؟ لأن السؤال اللي بيتكرر: «أنا صلّيت أد إيه؟» أو
 * «عايز أصلي ١٠ دقايق النهاردة». المؤقت ده بيرد على السؤال ده من غير ما
 * يبعت إشعار ولا يشغّل صوت: بيعدّ، وبيقول «خلص الوقت» بهدوء، وبس.
 *
 * كل الحساب هنا دوال صافية (بتاخد الوقت الحالي كوسيط) عشان تتختبر من غير
 * ساعة حقيقية.
 */

/** أقل مدة ممكنة (دقايق) وأكتر مدة — خارج المدى ده بيتقص. */
export const MIN_TIMER_MINUTES = 1;
export const MAX_TIMER_MINUTES = 180;

/** المدد الجاهزة في الشريط. */
export const TIMER_CHOICES = [5, 10, 15, 20, 30] as const;

export function clampMinutes(minutes: number): number {
  if (!Number.isFinite(minutes)) return MIN_TIMER_MINUTES;
  return Math.min(MAX_TIMER_MINUTES, Math.max(MIN_TIMER_MINUTES, Math.round(minutes)));
}

/** الباقي بالمللي ثانية، وعمره ما بيرجع سالب. */
export function remainingMs(endsAt: number, now: number): number {
  return Math.max(0, endsAt - now);
}

/** الباقي كـ«م:ث» — الأرقام نفسها عربي-هندي بترندر في الواجهة. */
export function clockParts(ms: number): { minutes: number; seconds: number } {
  const total = Math.ceil(Math.max(0, ms) / 1000);
  return { minutes: Math.floor(total / 60), seconds: total % 60 };
}

/**
 * «٤:٣٠» — الدقايق من غير صفر زيادة، لأن ٠ العربي-هندي بيتقري نقطة،
 * والثواني بخانتين عشان العدّاد ما يقفزش في العرض.
 */
export function clockLabel(ms: number): string {
  const { minutes, seconds } = clockParts(ms);
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

/** تقدير المدة المقترحة للساعة: الباقي من الصلاة مقرّب لأقرب ٥ دقايق، ٥ على الأقل. */
export function suggestMinutes(estimatedRemaining: number): number {
  if (!Number.isFinite(estimatedRemaining) || estimatedRemaining <= 0) return 5;
  return clampMinutes(Math.max(5, Math.ceil(estimatedRemaining / 5) * 5));
}
