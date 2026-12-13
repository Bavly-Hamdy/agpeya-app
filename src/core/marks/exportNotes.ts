import { HOUR_IDS } from '../agpeya/schema';
import type { HourId } from '../agpeya/schema';
import type { Mark } from './store';

export interface NotesExportOptions {
  language: 'ar' | 'en';
  /** اسم الساعة بلغة الواجهة — بتيجي من بيانات الأجبية نفسها. */
  hourName: (id: HourId) => string;
  today: string;
}

/**
 * الملاحظات كملف نصي مقروء برّه التطبيق: ساعة، قسم، الاقتباس، والملاحظة.
 * النص ده للمستخدم، مش للاستيراد — عشان كده هو نص عادي مش JSON.
 */
export function notesToText(marks: Mark[], options: NotesExportOptions): string {
  const { language, hourName, today } = options;
  const withNotes = marks
    .filter((mark) => mark.note && mark.note.trim().length > 0)
    .sort((a, b) => {
      const byHour = HOUR_IDS.indexOf(a.hourId) - HOUR_IDS.indexOf(b.hourId);
      if (byHour !== 0) return byHour;
      if (a.sectionIndex !== b.sectionIndex) return a.sectionIndex - b.sectionIndex;
      return a.paragraphIndex - b.paragraphIndex;
    });

  const head =
    language === 'ar'
      ? ['ملاحظاتي في أجبية السواعي', `تاريخ التصدير: ${today}`, `عدد الملاحظات: ${withNotes.length}`]
      : ['My notes in the Agpeya', `Exported: ${today}`, `Notes: ${withNotes.length}`];

  const blocks = withNotes.map((mark) => {
    const title = mark.sectionTitle[language] ?? mark.sectionTitle.ar ?? mark.sectionTitle.en ?? '';
    const lines = [
      language === 'ar' ? `ساعة ${hourName(mark.hourId)}` : hourName(mark.hourId),
      title,
      mark.name ? (language === 'ar' ? `الاسم: ${mark.name}` : `Name: ${mark.name}`) : '',
      `«${mark.quote}»`,
      language === 'ar' ? `ملاحظة: ${mark.note ?? ''}` : `Note: ${mark.note ?? ''}`,
      mark.updatedAt.slice(0, 10),
    ];
    return lines.filter((line) => line.length > 0).join('\n');
  });

  return [head.join('\n'), ...blocks].join('\n\n---\n\n') + '\n';
}
