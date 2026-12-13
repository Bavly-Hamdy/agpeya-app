/**
 * نص ورد اليوم كامل: كل الساعات بالترتيب، بأسماء الساعات وعناوين الأقسام،
 * عشان يبقى معاك الورد كله في نص واحد تنقله أو تحفظه. النصوص الفاضية
 * (اللي مش موجودة باللغة المختارة) بتتخطى بدل ما تطلع سطور فاضية.
 */
type Text = { ar: string | null; en: string | null };

export interface ParagraphLike {
  type: string;
  ar: string | null;
  en: string | null;
}

export interface SectionLike {
  title: Text;
  paragraphs: readonly ParagraphLike[];
}

export interface HourLike {
  name: Text;
  sections: readonly SectionLike[];
}

function pick(text: Text | null | undefined, language: 'ar' | 'en'): string {
  if (!text) return '';
  const value = language === 'ar' ? text.ar : text.en;
  return (value ?? '').trim();
}

/** بيبني نص واحد لكل الورد. */
export function dayText(hours: readonly HourLike[], language: 'ar' | 'en', heading: string): string {
  const out: string[] = [heading.trim()];
  for (const hour of hours) {
    const hourName = pick(hour.name, language);
    out.push('', `— ${hourName} —`);
    for (const section of hour.sections) {
      const title = pick(section.title, language);
      if (title) out.push('', title);
      for (const paragraph of section.paragraphs) {
        const text = pick({ ar: paragraph.ar, en: paragraph.en }, language);
        if (text) out.push(text);
      }
    }
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
}
