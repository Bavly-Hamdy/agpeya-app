/**
 * حفظ الصورة في صور الجهاز ومشاركتها من نظام أندرويد نفسه.
 *
 * ليه مش بنكتب على Pictures مباشرة: من أندرويد ١١ والتطبيق بيستهدف SDK حديث،
 * الكتابة بمسار ملف عادي على التخزين العام ممنوعة (scoped storage). الطريق
 * الشغّال هو مجلد الوسائط الخاص بالتطبيق (/Android/media/<package>/<album>)
 * وبعده إبلاغ MediaStore بالملف، فالجهاز بيدخّله في الصور ويظهر في المعرض.
 */
import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { Media } from '@capacitor-community/media';

/** اسم الألبوم اللي بتتجمع فيه صور الأجبية في معرض المستخدم. */
const ALBUM_NAME = 'أجبية السواعي';

export type SaveResult = 'saved' | 'failed' | 'unsupported';
export type ShareResult = 'shared' | 'cancelled' | 'failed' | 'unsupported';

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

/** بيكتب الصورة في كاش التطبيق وبيرجّع مسارها كـ file:// */
async function writeTempFile(blob: Blob, filename: string): Promise<string> {
  const data = await blobToBase64(blob);
  const path = `share/${filename}`;
  await Filesystem.writeFile({ path, data, directory: Directory.Cache, recursive: true });
  const { uri } = await Filesystem.getUri({ path, directory: Directory.Cache });
  return uri;
}

/** بيضمن وجود ألبوم التطبيق في المعرض، ويرجّع معرّفه (مسار المجلد على أندرويد). */
async function ensureAlbum(): Promise<string | null> {
  const existing = await Media.getAlbums();
  const found = existing.albums.find((album) => album.name === ALBUM_NAME);
  if (found) return found.identifier;
  await Media.createAlbum({ name: ALBUM_NAME });
  const again = await Media.getAlbums();
  return again.albums.find((album) => album.name === ALBUM_NAME)?.identifier ?? null;
}

/**
 * بيحفظ الصورة في معرض الجهاز. مابيرجّعش 'saved' غير لما النظام يقول إن
 * الكتابة نجحت — الرسالة في الواجهة بتتبني على النتيجة دي.
 */
export async function saveImageToGallery(blob: Blob, filename: string): Promise<SaveResult> {
  if (!Capacitor.isNativePlatform()) return 'unsupported';
  try {
    const uri = await writeTempFile(blob, filename);
    const albumIdentifier = await ensureAlbum();
    if (!albumIdentifier) return 'failed';
    await Media.savePhoto({
      path: uri,
      albumIdentifier,
      fileName: filename.replace(/\.png$/i, ''),
    });
    return 'saved';
  } catch {
    return 'failed';
  }
}

/** بيفتح شيت المشاركة في أندرويد بالصورة نفسها كملف. */
export async function shareImageFile(blob: Blob, filename: string, title: string): Promise<ShareResult> {
  if (!Capacitor.isNativePlatform()) return 'unsupported';
  try {
    const uri = await writeTempFile(blob, filename);
    await Share.share({ title, dialogTitle: title, files: [uri] });
    return 'shared';
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    // إلغاء المستخدم مش فشل: البلجن بيرمي برسالة فيها كلمة cancel.
    return /cancel/i.test(message) ? 'cancelled' : 'failed';
  }
}
