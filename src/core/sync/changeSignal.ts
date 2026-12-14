/**
 * إشارة «فيه تعديل محلي».
 *
 * كل مخزن بيكتب بياناته بيمرّ من هنا، واللي بيسمع الإشارة هو مؤقّت المزامنة
 * (`trigger.ts`) اللي بيشغّل دورة واحدة بعد شوية. الملف ده صافي: مفيش مؤقتات
 * ولا شبكة ولا `window`، عشان يتختبر لوحده.
 */
import { SYNC_KEYS } from './records';

export type LocalWriteListener = (key: string) => void;

const listeners = new Set<LocalWriteListener>();

/** المفتاح ده بيتزامن؟ غير كده مفيش لزوم نصحّي المزامنة على تعديله. */
export function isSyncableKey(key: string): boolean {
  return (SYNC_KEYS as readonly string[]).includes(key);
}

/**
 * بيتنادى بعد أي كتابة ناجحة في التخزين المحلي لمفتاح بيتزامن.
 *
 * الكتابة نفسها مش شرط تكون من المستخدم: لو الحالة اتغيّرت واتكتبت، المزامنة
 * لازم تعرف — لأن السؤال اللي بتجاوب عليه هو «فيه حاجة على الجهاز مش على
 * السيرفر؟».
 */
export function notifyLocalWrite(key: string): void {
  if (!isSyncableKey(key)) return;
  for (const listener of listeners) {
    try {
      listener(key);
    } catch {
      // مستمع واحد وقع مش بيوقف الباقي.
    }
  }
}

export function subscribeLocalWrites(listener: LocalWriteListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
