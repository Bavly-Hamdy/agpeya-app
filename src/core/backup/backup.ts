/**
 * النسخة الاحتياطية: ملف JSON واحد فيه كل اللي المستخدم عمله في التطبيق.
 *
 * مفيش حساب ولا سيرفر، فالحفظ على الجهاز لوحده معناه إن مسح التطبيق أو تغيير
 * الموبايل بيضيّع كل حاجة. الملف ده هو الطريق الوحيد لنقل البيانات، وبيتحفظ
 * عند المستخدم نفسه: التطبيق بيكتبه وبيرجّعه، ومابيرفعوش لأي مكان.
 */
import type { KeyValueStorage } from '../storage';
import { SETTINGS_STORAGE_KEY } from '../settings/store';
import { MARKS_STORAGE_KEY } from '../marks/store';
import { READING_STORAGE_KEY } from '../reading/store';
import { DAYREAD_STORAGE_KEY } from '../dayread/store';
import { PLAN_STORAGE_KEY } from '../plan/plan';

/** عدّاد التسبيح بيتحفظ من شاشته مباشرة، والمفتاح هنا عشان النسخة تشيله. */
export const TASBEHA_STORAGE_KEY = 'agpeya.tasbeha.v1';

/** كل المفاتيح اللي بتتحفظ في النسخة. أي مفتاح جديد لازم يتضاف هنا. */
export const BACKUP_KEYS = [
  SETTINGS_STORAGE_KEY,
  MARKS_STORAGE_KEY,
  READING_STORAGE_KEY,
  DAYREAD_STORAGE_KEY,
  PLAN_STORAGE_KEY,
  TASBEHA_STORAGE_KEY,
] as const;

export const BACKUP_FORMAT = 'agpeya.backup.v1';
/** أقصى حجم مقبول لملف النسخة: ٥ ميجا، أكبر بكتير من أي بيانات حقيقية. */
const MAX_BACKUP_BYTES = 5 * 1024 * 1024;

export interface BackupFile {
  format: typeof BACKUP_FORMAT;
  appVersion: string;
  appVersionCode: number;
  exportedAt: string;
  keys: Record<string, string>;
}

export interface BackupSummary {
  marks: number;
  notes: number;
  tasbeha: number;
  readingHours: number;
  planDays: number;
  hasSettings: boolean;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readJson(raw: string | undefined): unknown {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

/** بيعدّ اللي جوه النسخة عشان المستخدم يشوف إن اللي خرج هو اللي كان متوقع. */
export function summarise(keys: Record<string, string>): BackupSummary {
  const marks = readJson(keys[MARKS_STORAGE_KEY]);
  const markList = Array.isArray(marks) ? marks : [];
  const notes = markList.filter((mark) => isRecord(mark) && typeof mark.note === 'string' && mark.note.length > 0);
  const tasbeha = readJson(keys[TASBEHA_STORAGE_KEY]);
  const reading = readJson(keys[READING_STORAGE_KEY]);
  const progress = isRecord(reading) && isRecord(reading.progress) ? Object.keys(reading.progress) : [];
  const plan = readJson(keys[PLAN_STORAGE_KEY]);
  const planDays = isRecord(plan) && Array.isArray(plan.log) ? plan.log.length : 0;

  return {
    marks: markList.length,
    notes: notes.length,
    tasbeha: isRecord(tasbeha) && Number.isFinite(tasbeha.count) ? Number(tasbeha.count) : 0,
    readingHours: progress.length,
    planDays,
    hasSettings: typeof keys[SETTINGS_STORAGE_KEY] === 'string',
  };
}

export async function createBackup(
  storage: KeyValueStorage,
  appVersion: string,
  appVersionCode: number,
): Promise<{ text: string; summary: BackupSummary }> {
  const keys: Record<string, string> = {};
  for (const key of BACKUP_KEYS) {
    const value = await storage.getItem(key);
    if (typeof value === 'string' && value.length > 0) keys[key] = value;
  }
  const file: BackupFile = {
    format: BACKUP_FORMAT,
    appVersion,
    appVersionCode,
    exportedAt: new Date().toISOString(),
    keys,
  };
  return { text: JSON.stringify(file, null, 2), summary: summarise(keys) };
}

export type ParsedBackup =
  | { status: 'ok'; keys: Record<string, string>; summary: BackupSummary; appVersion: string; exportedAt: string }
  | { status: 'unreadable' }
  | { status: 'wrong-format' }
  | { status: 'empty' };

/**
 * بيقرأ ملف النسخة ويتحقق منه قبل أي كتابة: الصيغة، إن فيه مفاتيح معروفة،
 * وإن كل قيمة JSON سليم. ملف غريب بيترفض كله، مش نصه.
 */
export function parseBackup(text: string): ParsedBackup {
  if (text.length > MAX_BACKUP_BYTES) return { status: 'unreadable' };
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { status: 'unreadable' };
  }
  if (!isRecord(parsed) || parsed.format !== BACKUP_FORMAT) return { status: 'wrong-format' };
  if (!isRecord(parsed.keys)) return { status: 'wrong-format' };

  const keys: Record<string, string> = {};
  for (const key of BACKUP_KEYS) {
    const value = parsed.keys[key];
    if (typeof value !== 'string' || value.length === 0) continue;
    try {
      JSON.parse(value);
    } catch {
      return { status: 'unreadable' };
    }
    keys[key] = value;
  }
  if (Object.keys(keys).length === 0) return { status: 'empty' };

  return {
    status: 'ok',
    keys,
    summary: summarise(keys),
    appVersion: typeof parsed.appVersion === 'string' ? parsed.appVersion : '',
    exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : '',
  };
}

/** بيكتب النسخة على الجهاز: بيستبدل المفاتيح اللي في الملف ويمسح الباقي. */
export async function applyBackup(storage: KeyValueStorage, keys: Record<string, string>): Promise<void> {
  for (const key of BACKUP_KEYS) {
    const value = keys[key];
    if (typeof value === 'string' && value.length > 0) await storage.setItem(key, value);
    else if ('removeItem' in storage && typeof storage.removeItem === 'function') await storage.removeItem(key);
  }
}
