/**
 * ملف النسخة الاحتياطية: كتابته عند المستخدم واستقباله منه.
 *
 * على الموبايل بنكتب الملف في كاش التطبيق وبعدها بنفتح شيت المشاركة، فيقدر
 * المستخدم يحفظه في Drive أو يبعته لنفسه على واتساب. على الويب بينزل عادي.
 * الاستيراد بيستخدم منتقي الملفات بتاع النظام نفسه، فالملف بيفضل في إيده.
 */
import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { downloadBlob } from './share';

export type BackupSaveResult = 'shared' | 'downloaded' | 'cancelled' | 'failed';

/** نفس مسار الحفظ، بس لملف ثنائي جاهز كـbase64 (زي PDF). */
export async function saveBinaryFile(
  base64: string,
  filename: string,
  title: string,
  mimeType = 'application/pdf',
): Promise<BackupSaveResult> {
  if (!Capacitor.isNativePlatform()) {
    try {
      const binary = atob(base64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
      downloadBlob(new Blob([bytes], { type: mimeType }), filename);
      return 'downloaded';
    } catch {
      return 'failed';
    }
  }
  try {
    const path = `backup/${filename}`;
    await Filesystem.writeFile({ path, data: base64, directory: Directory.Cache, recursive: true });
    const { uri } = await Filesystem.getUri({ path, directory: Directory.Cache });
    await Share.share({ title, dialogTitle: title, files: [uri] });
    return 'shared';
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return /cancel/i.test(message) ? 'cancelled' : 'failed';
  }
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read-failed'));
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const comma = result.indexOf(',');
      if (comma < 0) reject(new Error('read-failed'));
      else resolve(result.slice(comma + 1));
    };
    reader.readAsDataURL(blob);
  });
}

/** بيحفظ ملف النسخة: شيت مشاركة على الموبايل، وتنزيل على الويب. */
export async function saveBackupFile(text: string, filename: string, title: string): Promise<BackupSaveResult> {
  const blob = new Blob([text], { type: 'application/json' });
  if (!Capacitor.isNativePlatform()) {
    try {
      downloadBlob(blob, filename);
      return 'downloaded';
    } catch {
      return 'failed';
    }
  }
  try {
    const data = await blobToBase64(blob);
    const path = `backup/${filename}`;
    await Filesystem.writeFile({ path, data, directory: Directory.Cache, recursive: true });
    const { uri } = await Filesystem.getUri({ path, directory: Directory.Cache });
    await Share.share({ title, dialogTitle: title, files: [uri] });
    return 'shared';
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return /cancel/i.test(message) ? 'cancelled' : 'failed';
  }
}

/** بيقرأ ملف اختاره المستخدم من منتقي النظام. */
export function readTextFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read-failed'));
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('read-failed'));
    };
    reader.readAsText(file);
  });
}
