/**
 * بصمة شهادة التوقيع اللي بنيتُها بيها كل نسخة منشورة.
 * لو الملف اللي في إيد المستخدم اتوقّع بمفتاح تاني، البصمة دي مش هتطابق.
 */
export const RELEASE_CERT_SHA256 =
  'be1f498b92b8612a4cb14c976ed2d3c23d3c044fc1663377899de2180934a3a2';

/** المقارنة نفسها: نص خالص عشان تتاختبار من غير جهاز. */
export function isExpectedCertificate(sha256: string | null | undefined): boolean {
  if (!sha256) return false;
  return sha256.trim().toLowerCase() === RELEASE_CERT_SHA256;
}
