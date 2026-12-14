/**
 * دورة مزامنة واحدة: اسحب، ادمج، احفظ محليًا، وارفع.
 *
 * الدالة دي صافية من ناحية الأطراف: بتاخد التخزين والشبكة كمعاملات، فبتتختبر
 * بمزوّر بلا إنترنت وبلا متصفح. اللي بيشغّلها في التطبيق هو `syncService` في
 * طبقة المنصة، وهو اللي بيجيب التوكن من تسجيل الدخول.
 */
import type { RecordMap } from './merge';
import { mergeRecordMaps, sameMap } from './merge';
import { SYNC_KEYS, fromRecords, isContentKey, toRecords } from './records';
import type { SyncKey } from './records';
import type { FirebaseConfig } from './config';
import { SYNC_META_KEY, parseMeta, rememberMeta, serializeMeta, stampLocal } from './meta';
import type { SyncMeta } from './meta';
import { pullRecords, pushRecords } from './firestore';
import type { FetchLike } from './firestore';

export interface SyncStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface SyncResult {
  /** عدد المفاتيح اللي اتزامنت. */
  keys: number;
  /** عدد المفاتيح اللي اترفعت. */
  pushed: number;
  /** عدد المفاتيح اللي اتغيّرت على الجهاز. */
  applied: number;
  /** عدد التعارضات اللي اتحفظ فيها نسختين. */
  conflicts: number;
  /** أخطاء المفاتيح اللي فشلت — المزامنة بتكمّل الباقي. */
  errors: string[];
  /**
   * سطر لكل مفتاح: كام سجل محلي (`L`)، كام على السيرفر (`R`)، واترفع (↑)
   * ولا اتنزّل (↓). ده اللي بيبيّن السبب الحقيقي بدل سطر البايتات اللي كان
   * بيقيس الطرف الغلط.
   */
  detail: string[];
}

export interface SyncDeps {
  config: FirebaseConfig;
  uid: string;
  token: string;
  storage: SyncStorage;
  fetcher: FetchLike;
  now: number;
  keys?: readonly SyncKey[];
}

/**
 * بيمشي على المفاتيح واحد واحد: أي مفتاح يفشل ما بيوقفش اللي بعده، وبيتسجل
 * في `errors` عشان الشاشة تقول «حصلت مشكلة في X» بدل ما تعلّق.
 */
export async function syncOnce(deps: SyncDeps): Promise<SyncResult> {
  const keys = deps.keys ?? SYNC_KEYS;
  const result: SyncResult = { keys: 0, pushed: 0, applied: 0, conflicts: 0, errors: [], detail: [] };
  let meta: SyncMeta = parseMeta(deps.storage.getItem(SYNC_META_KEY));

  for (const key of keys) {
    const label = key.replace('agpeya.', '').replace('.v1', '');
    try {
      const localRaw = deps.storage.getItem(key);
      const remote = await pullRecords(deps.config, deps.uid, deps.token, key, deps.fetcher);
      // الختم محتاج يعرف السيرفر فيه إيه: أول مزامنة، السجل اللي على السيرفر يكسب.
      const local = stampLocal(key, toRecords(key, localRaw), meta, deps.now, remote);
      const outcome = mergeRecordMaps(local, remote, { conflictKeys: () => isContentKey(key) });

      const localCount = Object.keys(local).length;
      const remoteCount = Object.keys(remote).length;
      const applied = !sameMap(local, outcome.merged);
      if (applied) {
        deps.storage.setItem(key, fromRecords(key, outcome.merged, localRaw));
        result.applied += 1;
      }
      const pushed = !sameMap(remote, outcome.merged);
      if (pushed) {
        await pushRecords(deps.config, deps.uid, deps.token, key, outcome.merged, deps.fetcher);
        result.pushed += 1;
      }
      result.detail.push(`${label} L${localCount} R${remoteCount}${pushed ? ' ↑' : ''}${applied ? ' ↓' : ''}`);
      meta = rememberMeta(key, outcome.merged, meta);
      result.conflicts += outcome.conflicts.filter((item) => item.copyKey).length;
      result.keys += 1;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      result.errors.push(`${key}: ${message}`);
      result.detail.push(`${label} ✗ ${message}`);
    }
  }

  deps.storage.setItem(SYNC_META_KEY, serializeMeta(meta));
  return result;
}

/** نفس الدورة لكن من غير شبكة — بترجّع شكل البيانات بعد الدمج فقط، للاختبار. */
export function planSync(key: SyncKey, localRaw: string | null, remote: RecordMap): {
  merged: RecordMap;
  nextRaw: string;
} {
  const local = toRecords(key, localRaw);
  const outcome = mergeRecordMaps(local, remote, { conflictKeys: () => isContentKey(key) });
  return { merged: outcome.merged, nextRaw: fromRecords(key, outcome.merged, localRaw) };
}
