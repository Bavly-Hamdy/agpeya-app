import { Capacitor, registerPlugin } from '@capacitor/core';
import { isExpectedCertificate } from './integrity/cert';

export { RELEASE_CERT_SHA256, isExpectedCertificate } from './integrity/cert';

export type IntegrityState = 'checking' | 'verified' | 'mismatch' | 'unavailable' | 'web';

interface AppSignaturePlugin {
  verify(): Promise<{ sha256: string; packageName: string; debug: boolean }>;
}

const AppSignature = registerPlugin<AppSignaturePlugin>('AppSignature');

/** فحص التوقيع وقت التشغيل — بيشتغل في نسخة الأندرويد بس. */
export async function checkSignature(): Promise<IntegrityState> {
  if (!Capacitor.isNativePlatform()) return 'web';
  try {
    const result = await AppSignature.verify();
    return isExpectedCertificate(result.sha256) ? 'verified' : 'mismatch';
  } catch {
    return 'unavailable';
  }
}
