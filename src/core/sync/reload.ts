/**
 * إعادة تحميل المخازن بعد سحب بيانات من السيرفر.
 *
 * المشكلة اللي الملف ده بيحلها: المزامنة بتكتب اللي جاي من السيرفر في التخزين
 * المحلي، لكن المخازن اللي في الذاكرة (اللي الشاشات بتقرا منها) بتقرا التخزين
 * مرة واحدة عند فتح التطبيق. فجهاز تاني كان بيسحب البيانات ويخزّنها والشاشة
 * لسه فاضية لحد ما يقفل التطبيق ويفتحه.
 *
 * قاعدتان:
 * - قبل المزامنة بنكتب أي تعديل معلّق في الذاكرة، عشان المزامنة تقرا آخر حالة
 *   مش حالة أقدم منها.
 * - بعد السحب بنعيد التحميل، ونسيب أي مخزن عنده تعديل لسه مااتكتبش (المستخدم
 *   بيكتب دلوقتي) لحد المرة الجاية — أحسن من إن تعديله يضيع من تحت إيده.
 */

export interface SyncedStore {
  /** كتابة التعديلات المعلّقة في الذاكرة للتخزين. */
  flush?(): void | Promise<void>;
  /** قراءة الحالة من التخزين من جديد. */
  reload(): void | Promise<void>;
  /** فيه تعديل لسه مااتكتبش؟ */
  hasPending?(): boolean;
}

const stores = new Set<SyncedStore>();

/** بيسجّل مخزن عشان يتحدّث بعد السحب. بيرجّع دالة بتشيله. */
export function registerSyncedStore(store: SyncedStore): () => void {
  stores.add(store);
  return () => {
    stores.delete(store);
  };
}

/** قبل المزامنة: نكتب أي تعديل معلّق عشان المزامنة تقرا آخر حالة. */
export async function flushSyncedStores(): Promise<void> {
  for (const store of stores) {
    if (!store.flush) continue;
    try {
      await store.flush();
    } catch {
      // مخزن واحد فشل مش بيوقف الباقي.
    }
  }
}

/** بعد السحب: نعيد تحميل كل مخزن، ونسيب اللي عنده تعديل لسه مااتكتبش. */
export async function reloadSyncedStores(): Promise<number> {
  let reloaded = 0;
  for (const store of stores) {
    if (store.hasPending?.()) continue;
    try {
      await store.reload();
      reloaded += 1;
    } catch {
      // مخزن واحد فشل مش بيوقف الباقي.
    }
  }
  return reloaded;
}

/** عدد المخازن المسجّلة — للاختبار والتشخيص. */
export function syncedStoreCount(): number {
  return stores.size;
}
