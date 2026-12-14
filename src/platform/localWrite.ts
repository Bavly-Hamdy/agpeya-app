/**
 * الكتابة الوحيدة في التخزين المحلي.
 *
 * كل مخزن بيكتب بياناته من هنا، وده المكان الوحيد اللي بيبلّغ المزامنة إن فيه
 * تعديل حصل. أي كتابة على طول في `localStorage` معناها تعديل المزامنة مش
 * هتشوفه، وده بالظبط اللي كان بيحصل: يوم كامل استخدام ومفيش ولا دورة مزامنة.
 */
import { reportStorageError } from '../core/storage';
import { notifyLocalWrite } from '../core/sync/changeSignal';

export function writeLocal(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch (error) {
    // التخزين مقفول أو ممتلئ: الحالة بتفضل في الذاكرة، ومفيش إشارة للمزامنة
    // لأن مفيش حاجة اتكتبت فعلًا.
    reportStorageError(error);
    return;
  }
  notifyLocalWrite(key);
}
