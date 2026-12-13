/**
 * حساب التواريخ بصيغة YYYY-MM-DD في مكان واحد.
 *
 * كل الأرقام اللي في التطبيق — طول صوم، أيام باقية، اليوم الكام، ميعاد حفظ —
 * بتتحسب من هنا، عشان ميبقاش فيه نسختين من نفس الحساب تطلعوا نتايج مختلفة.
 * الحساب كله UTC: التوقيت الصيفي ما بيأثرش على عدد الأيام بين تاريخين.
 */

/** عدد الأيام من تاريخ لتاريخ. سالب لو التاني قبل الأول. */
export function daysBetween(fromISO: string, toISO: string): number {
  const from = Date.parse(`${fromISO}T00:00:00Z`);
  const to = Date.parse(`${toISO}T00:00:00Z`);
  if (!Number.isFinite(from) || !Number.isFinite(to)) return 0;
  return Math.round((to - from) / 86_400_000);
}

/** نفس التاريخ مزوّد أو ناقص كام يوم. */
export function shiftISO(iso: string, deltaDays: number): string {
  const time = Date.parse(`${iso}T00:00:00Z`);
  if (!Number.isFinite(time)) return iso;
  return new Date(time + deltaDays * 86_400_000).toISOString().slice(0, 10);
}

/** ٠ = الأحد، ١ = الاتنين… -١ لو التاريخ مش مفهوم. */
export function weekdayOf(iso: string): number {
  const time = Date.parse(`${iso}T00:00:00Z`);
  return Number.isFinite(time) ? new Date(time).getUTCDay() : -1;
}
