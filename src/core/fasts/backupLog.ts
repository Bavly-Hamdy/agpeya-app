/**
 * نسخة احتياطية من سجل الصوم كملف JSON، واستعادتها.
 *
 * السجل عايش على الجهاز بس، فده الطريق لنقله لموبايل تاني أو استرجاعه بعد مسح
 * التطبيق. الملف بيتكتب عند المستخدم نفسه ومابيتقدمش لأي مكان: مفيش رفع ولا مزامنة.
 *
 * الاستعادة بتدمج مش بتستبدل: أي يوم موجود عندك بيفضل، والجديد بس هو اللي بيتضاف.
 */
import type { FastLogState } from './log';
import { FAST_LOG_STORAGE_KEY } from './log';

export const FAST_LOG_BACKUP_FORMAT = 'agpeya.fastlog.v1';
/** أقصى حجم مقبول للملف: نصف ميجا، أكبر بكتير من أي سجل حقيقي. */
export const MAX_LOG_BACKUP_BYTES = 512 * 1024;

const ISO = /^\d{4}-\d{2}-\d{2}$/;

export interface FastLogBackupFile {
  format: typeof FAST_LOG_BACKUP_FORMAT;
  appVersion: string;
  exportedAt: string;
  days: string[];
}

/** السجل كملف JSON مرتّب، والأيام مرتّبة عشان الملف يتقري بالعين كمان. */
export function fastLogToJson(
  state: FastLogState,
  options: { todayISO: string; appVersion: string },
): string {
  const file: FastLogBackupFile = {
    format: FAST_LOG_BACKUP_FORMAT,
    appVersion: options.appVersion,
    exportedAt: options.todayISO,
    days: [...state.days].sort(),
  };
  return JSON.stringify(file, null, 2);
}

export type ParsedLogBackup =
  | { status: 'ok'; days: string[]; exportedAt: string | null }
  | { status: 'empty' }
  | { status: 'invalid' };

/**
 * بيقرا ملف نسخة احتياطية للسجل. بيقبل ملف السجل نفسه كمان (نسخة قديمة أو يدوية)،
 * وأي يوم مش تاريخ صحيح أو في المستقبل بيتجاهل بدل ما يفشل الملف كله.
 */
export function parseLogBackup(text: string, todayISO: string): ParsedLogBackup {
  if (!text || text.length > MAX_LOG_BACKUP_BYTES) return { status: 'invalid' };
  let data: unknown;
  try {
    data = JSON.parse(text) as unknown;
  } catch {
    return { status: 'invalid' };
  }
  const record = typeof data === 'object' && data !== null && !Array.isArray(data) ? (data as Record<string, unknown>) : null;
  const list = Array.isArray(data) ? data : record?.days;
  if (!Array.isArray(list)) return { status: 'invalid' };
  if (record && typeof record.format === 'string' && record.format !== FAST_LOG_BACKUP_FORMAT) {
    // ملف نسخة احتياطية كامل للتطبيق مش ملف السجل — الاستعادة بتاعته في الإعدادات.
    return { status: 'invalid' };
  }
  const days = [
    ...new Set(
      list.filter(
        (item): item is string => typeof item === 'string' && ISO.test(item) && item <= todayISO,
      ),
    ),
  ].sort();
  if (days.length === 0) return { status: 'empty' };
  const exportedAt = typeof record?.exportedAt === 'string' ? record.exportedAt : null;
  return { status: 'ok', days, exportedAt };
}

/** بيضم أيام الملف للسجل الموجود، وبيرجّع السجل الجديد وعدد الأيام اللي اتضافت فعلاً. */
export function mergeLoggedDays(
  state: FastLogState,
  incoming: readonly string[],
  todayISO: string,
): { state: FastLogState; added: number } {
  const merged = new Set(state.days);
  let added = 0;
  for (const day of incoming) {
    if (!ISO.test(day) || day > todayISO || merged.has(day)) continue;
    merged.add(day);
    added += 1;
  }
  if (added === 0) return { state, added: 0 };
  return { state: { days: [...merged].sort() }, added };
}

/** مفتاح التخزين نفسه اللي في السجل — عشان النسخة الكاملة للتطبيق تشيله. */
export { FAST_LOG_STORAGE_KEY };
