/**
 * نسخ ومشاركة نص محفوظ (آية من المحفوظات).
 *
 * التطبيق بيشتغل في الويب فيو بتاع Capacitor، فالمشاركة بتتم عن طريق
 * `@capacitor/share` الأول (ورقة المشاركة الأصلية)، وبعدها `navigator.share`
 * في المتصفح، ولو الاتنين مش موجودين بنرجّع unsupported بدل ما نعمل حاجة
 * غريبة. النسخ بيستخدم Clipboard API وبيرجع لـ execCommand لو مقفول.
 */
import { Share } from '@capacitor/share';

export type TextShareResult = 'shared' | 'cancelled' | 'failed' | 'unsupported';

export async function copyText(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // بنكمّل على الطريقة القديمة تحت.
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

export async function shareText(text: string, title: string): Promise<TextShareResult> {
  try {
    const available = await Share.canShare();
    if (available.value) {
      await Share.share({ text, title, dialogTitle: title });
      return 'shared';
    }
  } catch (error) {
    if (error instanceof Error && /cancel/i.test(error.message)) return 'cancelled';
  }
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      await navigator.share({ text, title });
      return 'shared';
    }
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled';
    return 'failed';
  }
  return 'unsupported';
}
