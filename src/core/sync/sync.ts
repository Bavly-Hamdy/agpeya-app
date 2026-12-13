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
  const result: SyncResult = { keys: 0, pushed: 0, applied: 0, conflicts: 0, errors: [] };
  let meta: SyncMeta = parseMeta(deps.storage.getItem(SYNC_META_KEY));

  for (const key of keys) {
    try {
      const localRaw = deps.storage.getItem(key);
      const local = stampLocal(key, toRecords(key, localRaw, deps.now), meta, deps.now);
      const remote = await pullRecords(deps.config, deps.uid, deps.token, key, deps.fetcher);
      const outcome = mergeRecordMaps(local, remote, { conflictKeys: () => isContentKey(key) });

      if (!sameMap(local, outcome.merged)) {
        deps.storage.setItem(key, fromRecords(key, outcome.merged, localRaw));
        result.applied += 1;
      }
      if (!sameMap(remote, outcome.merged)) {
        await pushRecords(deps.config, deps.uid, deps.token, key, outcome.merged, deps.fetcher);
        result.pushed += 1;
      }
      meta = rememberMeta(key, outcome.merged, meta);
      result.conflicts += outcome.conflicts.filter((item) => item.copyKey).length;
      result.keys += 1;
    } catch (error) {
      result.errors.push(`${key}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  deps.storage.setItem(SYNC_META_KEY, serializeMeta(meta));
  return result;
}

/** نفس الدورة لكن من غير شبكة — بترجّع شكل البيانات بعد الدمج فقط، للاختبار. */
export function planSync(key: SyncKey, localRaw: string | null, remote: RecordMap, now: number): {
  merged: RecordMap;
  nextRaw: string;
} {
  const local = toRecords(key, localRaw, now);
  const outcome = mergeRecordMaps(local, remote, { conflictKeys: () => isContentKey(key) });
  return { merged: outcome.merged, nextRaw: fromRecords(key, outcome.merged, localRaw) };
}
