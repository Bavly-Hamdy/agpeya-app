/**
 * محوّل Firestore عبر الـREST — بلا مكتبة firebase كاملة.
 *
 * المكتبة الرسمية بتضيف حوالي ٥٠٠ كيلو على الـAPK عشان نستخدم منها حاجتين:
 * قراءة مستند وكتابته. الـREST بيعمل نفس الشغل بنداءين، فالحجم بيفضل زي ما هو.
 *
 * كل مستند بيشيل حقل واحد `json` فيه خريطة السجلات كنص JSON. اخترت الشكل ده
 * مش خريطة قيم فايربيز المكتوبة (stringValue / integerValue…) لأن قيمنا شكلها
 * مختلف حسب المفتاح، والتحويل اليدوي لكل نوع بيدخل أخطاء من غير أي مكسب:
 * إحنا مش بنعمل استعلامات جوه المستند، بنقراه ونكتبه كله.
 */
import type { RecordMap } from './merge';
import type { FirebaseConfig } from './config';
import { userDataPath } from './config';

/** أقصى حجم مستند في فايربيز ١ ميجا؛ بنقف قبلها بمساحة أمان. */
export const MAX_DOC_BYTES = 900 * 1024;

export interface FetchResponse {
  ok: boolean;
  status: number;
  json(): Promise<unknown>;
}

export type FetchLike = (url: string, init: Record<string, unknown>) => Promise<FetchResponse>;

export function documentUrl(config: FirebaseConfig, uid: string, key: string): string {
  return `https://firestore.googleapis.com/v1/${userDataPath(config, uid)}/${key}`;
}

/** شكل المستند اللي بنبعته، ومنه بنقرا. */
export function encodeDocument(map: RecordMap): Record<string, unknown> {
  const json = JSON.stringify(map);
  return { fields: { json: { stringValue: json } } };
}

/** بيقرا مستند فايربيز ويرجّع خريطة السجلات (فاضي لو المستند مش موجود). */
export function decodeDocument(payload: unknown): RecordMap {
  if (!payload || typeof payload !== 'object') return {};
  const fields = (payload as Record<string, unknown>).fields;
  if (!fields || typeof fields !== 'object') return {};
  const json = (fields as Record<string, unknown>).json;
  if (!json || typeof json !== 'object') return {};
  const text = (json as Record<string, unknown>).stringValue;
  if (typeof text !== 'string' || !text) return {};
  try {
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out: RecordMap = {};
    for (const [id, record] of Object.entries(parsed as Record<string, unknown>)) {
      if (!record || typeof record !== 'object') continue;
      const item = record as Record<string, unknown>;
      if (typeof item.t !== 'number') continue;
      out[id] = { v: item.v, t: item.t, ...(item.d ? { d: true } : {}), ...(typeof item.dup === 'string' ? { dup: item.dup } : {}) };
    }
    return out;
  } catch {
    return {};
  }
}

function authHeaders(token: string): Record<string, string> {
  return { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
}

/** بيقرا سجلات مفتاح واحد من السيرفر. ٤٠٤ = مفيش حاجة مرفوعة بعد. */
export async function pullRecords(
  config: FirebaseConfig,
  uid: string,
  token: string,
  key: string,
  fetcher: FetchLike,
): Promise<RecordMap> {
  const response = await fetcher(documentUrl(config, uid, key), { method: 'GET', headers: authHeaders(token) });
  if (response.status === 404) return {};
  if (!response.ok) throw new Error(`pull ${key}: HTTP ${response.status}`);
  return decodeDocument(await response.json());
}

/** بيكتب سجلات مفتاح واحد على السيرفر (PATCH = إنشاء أو استبدال). */
export async function pushRecords(
  config: FirebaseConfig,
  uid: string,
  token: string,
  key: string,
  map: RecordMap,
  fetcher: FetchLike,
): Promise<void> {
  const body = JSON.stringify(encodeDocument(map));
  if (body.length > MAX_DOC_BYTES) throw new Error(`push ${key}: المستند أكبر من الحد`);
  const response = await fetcher(documentUrl(config, uid, key), {
    method: 'PATCH',
    headers: authHeaders(token),
    body,
  });
  if (!response.ok) throw new Error(`push ${key}: HTTP ${response.status}`);
}

/** بيمسح مستند مفتاح واحد من السيرفر. ٤٠٤ = أصلًا مش موجود، وده نجاح. */
export async function deleteRecord(
  config: FirebaseConfig,
  uid: string,
  token: string,
  key: string,
  fetcher: FetchLike,
): Promise<void> {
  const response = await fetcher(documentUrl(config, uid, key), {
    method: 'DELETE',
    headers: authHeaders(token),
  });
  if (response.status === 404) return;
  if (!response.ok) throw new Error(`delete ${key}: HTTP ${response.status}`);
}
