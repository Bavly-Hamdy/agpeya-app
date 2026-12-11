import type { LanguageCode } from '../agpeya/schema';
import type { ReadingKey } from './types';

export interface Localized {
  ar: string;
  en: string;
}

export function pick(text: Localized, lang: LanguageCode): string {
  return text[lang];
}

/** أسماء الأصوام زي ما بترجّعها واجهة coptic.io. */
export const FASTS: Record<string, Localized> = {
  'Advent Fast': { ar: 'صوم الميلاد', en: 'Nativity Fast' },
  'Nativity Paramoun': { ar: 'برامون الميلاد', en: 'Nativity Paramoun' },
  'Theophany Paramoun': { ar: 'برامون الغطاس', en: 'Theophany Paramoun' },
  'Fast of Nineveh': { ar: 'صوم يونان', en: 'Nineveh Fast' },
  'Great Lent': { ar: 'الصوم الكبير', en: 'Great Lent' },
  'Good Friday': { ar: 'الجمعة العظيمة', en: 'Good Friday' },
  "Apostles' Fast": { ar: 'صوم الرسل', en: 'Apostles Fast' },
  'St. Mary Fast': { ar: 'صوم السيدة العذراء', en: 'St. Mary Fast' },
  'Wednesday Fast': { ar: 'صوم الأربعاء', en: 'Wednesday Fast' },
  'Friday Fast': { ar: 'صوم الجمعة', en: 'Friday Fast' },
};

/** المواسم الطقسية. */
export const SEASONS: Record<string, Localized> = {
  'Nativity Fast': { ar: 'صوم الميلاد', en: 'Nativity Fast' },
  'Fast of Nineveh': { ar: 'صوم يونان', en: 'Nineveh Fast' },
  'Great Lent': { ar: 'الصوم الكبير', en: 'Great Lent' },
  'Holy Week': { ar: 'أسبوع الآلام', en: 'Holy Week' },
  'Paschal Season': { ar: 'الخمسين المقدسة', en: 'Paschal Season' },
  "Apostles' Fast": { ar: 'صوم الرسل', en: 'Apostles Fast' },
};

/** الأعياد والتذكارات. */
export const CELEBRATIONS: Record<string, Localized> = {
  'Advent Fast': { ar: 'صوم الميلاد', en: 'Nativity Fast' },
  "Apostles' Fast": { ar: 'صوم الرسل', en: 'Apostles Fast' },
  'Fast of Nineveh': { ar: 'صوم يونان', en: 'Nineveh Fast' },
  'Great Lent': { ar: 'الصوم الكبير', en: 'Great Lent' },
  'St. Mary Fast': { ar: 'صوم السيدة العذراء', en: 'St. Mary Fast' },
  'Good Friday': { ar: 'الجمعة العظيمة', en: 'Good Friday' },
  'Nativity Paramoun': { ar: 'برامون الميلاد', en: 'Nativity Paramoun' },
  'Theophany Paramoun': { ar: 'برامون الغطاس', en: 'Theophany Paramoun' },
  Kiahk: { ar: 'شهر كيهك', en: 'Month of Kiahk' },
  'Coptic New Year (Nayrouz)': { ar: 'عيد النيروز', en: 'Coptic New Year' },
  'Appearance of the Cross': { ar: 'ظهور الصليب', en: 'Appearance of the Cross' },
  'Feast of the Cross': { ar: 'عيد الصليب', en: 'Feast of the Cross' },
  'Nativity Feast': { ar: 'عيد الميلاد', en: 'Nativity Feast' },
  'Circumcision Feast': { ar: 'عيد الختان', en: 'Circumcision Feast' },
  'Theophany Feast': { ar: 'عيد الغطاس', en: 'Theophany Feast' },
  'Wedding of Cana of Galilee Feast': { ar: 'عيد عرس قانا الجليل', en: 'Wedding of Cana' },
  'Entrance into the Temple Feast': { ar: 'عيد دخول المسيح إلى الهيكل', en: 'Entrance into the Temple' },
  'Annunciation Feast': { ar: 'عيد البشارة', en: 'Annunciation Feast' },
  'Palm Sunday': { ar: 'أحد الشعانين', en: 'Palm Sunday' },
  'Holy Thursday': { ar: 'خميس العهد', en: 'Holy Thursday' },
  Easter: { ar: 'عيد القيامة', en: 'Easter' },
  'Thomas Sunday': { ar: 'أحد توما', en: 'Thomas Sunday' },
  Ascension: { ar: 'عيد الصعود', en: 'Ascension' },
  Pentecost: { ar: 'عيد العنصرة', en: 'Pentecost' },
  Transfiguration: { ar: 'عيد التجلي', en: 'Transfiguration' },
  'Entry into Egypt': { ar: 'عيد دخول المسيح أرض مصر', en: 'Entry into Egypt' },
  'St. Mary Feast (Commemoration of Her Assumption)': {
    ar: 'عيد السيدة العذراء',
    en: 'St. Mary Feast',
  },
  'Apostles Feast (Martyrdom of Sts. Peter and Paul)': {
    ar: 'عيد الرسل',
    en: 'Apostles Feast',
  },
  'Annunciation, Nativity, and Resurrection': {
    ar: 'تذكار البشارة والميلاد والقيامة',
    en: 'Commemoration of the Annunciation, Nativity and Resurrection',
  },
};

/** أسماء أسفار الكتاب المقدس زي ما بترجّعها الواجهة. */
export const BOOKS: Record<string, Localized> = {
  Genesis: { ar: 'تكوين', en: 'Genesis' },
  Exodus: { ar: 'خروج', en: 'Exodus' },
  Leviticus: { ar: 'لاويين', en: 'Leviticus' },
  Numbers: { ar: 'عدد', en: 'Numbers' },
  Deuteronomy: { ar: 'تثنية', en: 'Deuteronomy' },
  Joshua: { ar: 'يشوع', en: 'Joshua' },
  Judges: { ar: 'قضاة', en: 'Judges' },
  Ruth: { ar: 'راعوث', en: 'Ruth' },
  '1 Samuel': { ar: 'صموئيل الأول', en: '1 Samuel' },
  '2 Samuel': { ar: 'صموئيل الثاني', en: '2 Samuel' },
  '1 Kings': { ar: 'الملوك الأول', en: '1 Kings' },
  '2 Kings': { ar: 'الملوك الثاني', en: '2 Kings' },
  '1 Chronicles': { ar: 'أخبار الأيام الأول', en: '1 Chronicles' },
  '2 Chronicles': { ar: 'أخبار الأيام الثاني', en: '2 Chronicles' },
  Ezra: { ar: 'عزرا', en: 'Ezra' },
  Nehemiah: { ar: 'نحميا', en: 'Nehemiah' },
  Esther: { ar: 'أستير', en: 'Esther' },
  Job: { ar: 'أيوب', en: 'Job' },
  Psalms: { ar: 'مزامير', en: 'Psalms' },
  Proverbs: { ar: 'أمثال', en: 'Proverbs' },
  Ecclesiastes: { ar: 'جامعة', en: 'Ecclesiastes' },
  'Song of Solomon': { ar: 'نشيد الأناشيد', en: 'Song of Solomon' },
  Isaiah: { ar: 'إشعياء', en: 'Isaiah' },
  Jeremiah: { ar: 'إرميا', en: 'Jeremiah' },
  Lamentations: { ar: 'مراثي إرميا', en: 'Lamentations' },
  Ezekiel: { ar: 'حزقيال', en: 'Ezekiel' },
  Daniel: { ar: 'دانيال', en: 'Daniel' },
  Hosea: { ar: 'هوشع', en: 'Hosea' },
  Joel: { ar: 'يوئيل', en: 'Joel' },
  Amos: { ar: 'عاموس', en: 'Amos' },
  Obadiah: { ar: 'عوبديا', en: 'Obadiah' },
  Jonah: { ar: 'يونان', en: 'Jonah' },
  Micah: { ar: 'ميخا', en: 'Micah' },
  Nahum: { ar: 'ناحوم', en: 'Nahum' },
  Habakkuk: { ar: 'حبقوق', en: 'Habakkuk' },
  Zephaniah: { ar: 'صفنيا', en: 'Zephaniah' },
  Haggai: { ar: 'حجي', en: 'Haggai' },
  Zechariah: { ar: 'زكريا', en: 'Zechariah' },
  Malachi: { ar: 'ملاخي', en: 'Malachi' },
  Tobit: { ar: 'طوبيا', en: 'Tobit' },
  Judith: { ar: 'يهوديت', en: 'Judith' },
  Sirach: { ar: 'يشوع بن سيراخ', en: 'Sirach' },
  Wisdom: { ar: 'حكمة سليمان', en: 'Wisdom' },
  Baruch: { ar: 'باروخ', en: 'Baruch' },
  '1 Maccabees': { ar: 'المكابيين الأول', en: '1 Maccabees' },
  '2 Maccabees': { ar: 'المكابيين الثاني', en: '2 Maccabees' },
  Matthew: { ar: 'متى', en: 'Matthew' },
  Mark: { ar: 'مرقس', en: 'Mark' },
  Luke: { ar: 'لوقا', en: 'Luke' },
  John: { ar: 'يوحنا', en: 'John' },
  Acts: { ar: 'أعمال', en: 'Acts' },
  Romans: { ar: 'رومية', en: 'Romans' },
  '1 Corinthians': { ar: 'كورنثوس الأولى', en: '1 Corinthians' },
  '2 Corinthians': { ar: 'كورنثوس الثانية', en: '2 Corinthians' },
  Galatians: { ar: 'غلاطية', en: 'Galatians' },
  Ephesians: { ar: 'أفسس', en: 'Ephesians' },
  Philippians: { ar: 'فيلبي', en: 'Philippians' },
  Colossians: { ar: 'كولوسي', en: 'Colossians' },
  '1 Thessalonians': { ar: 'تسالونيكي الأولى', en: '1 Thessalonians' },
  '2 Thessalonians': { ar: 'تسالونيكي الثانية', en: '2 Thessalonians' },
  '1 Timothy': { ar: 'تيموثاوس الأولى', en: '1 Timothy' },
  '2 Timothy': { ar: 'تيموثاوس الثانية', en: '2 Timothy' },
  Titus: { ar: 'تيطس', en: 'Titus' },
  Philemon: { ar: 'فليمون', en: 'Philemon' },
  Hebrews: { ar: 'العبرانيين', en: 'Hebrews' },
  James: { ar: 'يعقوب', en: 'James' },
  '1 Peter': { ar: 'بطرس الأولى', en: '1 Peter' },
  '2 Peter': { ar: 'بطرس الثانية', en: '2 Peter' },
  '1 John': { ar: 'يوحنا الأولى', en: '1 John' },
  '2 John': { ar: 'يوحنا الثانية', en: '2 John' },
  '3 John': { ar: 'يوحنا الثالثة', en: '3 John' },
  Jude: { ar: 'يهوذا', en: 'Jude' },
  Revelation: { ar: 'الرؤيا', en: 'Revelation' },
};

/** أسماء بديلة موجودة في المصدر. */
const BOOK_ALIASES: Record<string, string> = {
  '2 Corinthian': '2 Corinthians',
  Canticles: 'Song of Solomon',
  Psalm: 'Psalms',
};

/** ترتيب القراءات زي ما بتتقال في الطقس. */
export const READING_SLOTS: { key: ReadingKey; label: Localized }[] = [
  { key: 'Prophecies', label: { ar: 'النبوات', en: 'Prophecies' } },
  { key: 'VPsalm', label: { ar: 'مزمور العشية', en: 'Vespers Psalm' } },
  { key: 'VGospel', label: { ar: 'إنجيل العشية', en: 'Vespers Gospel' } },
  { key: 'MPsalm', label: { ar: 'مزمور باكر', en: 'Matins Psalm' } },
  { key: 'MGospel', label: { ar: 'إنجيل باكر', en: 'Matins Gospel' } },
  { key: 'Pauline', label: { ar: 'البولس', en: 'Pauline Epistle' } },
  { key: 'Catholic', label: { ar: 'الكاثوليكون', en: 'Catholic Epistle' } },
  { key: 'Acts', label: { ar: 'الإبركسيس', en: 'Acts' } },
  { key: 'LPsalm', label: { ar: 'المزمور', en: 'Psalm' } },
  { key: 'LGospel', label: { ar: 'الإنجيل', en: 'Gospel' } },
];

/** دورة القراءات — الفرق الطقسي الأساسي بين يوم ويوم. */
export const CYCLES: Record<string, Localized> = {
  annual: { ar: 'القراءات السنوية', en: 'Annual readings' },
  sunday: { ar: 'قراءات الأحد', en: 'Sunday readings' },
  jonah: { ar: 'قراءات صوم يونان', en: 'Nineveh Fast readings' },
  greatLent: { ar: 'قراءات الصوم الكبير', en: 'Great Lent readings' },
  holyWeek: { ar: 'قراءات أسبوع الآلام', en: 'Holy Week readings' },
  holyFifty: { ar: 'قراءات الخمسين المقدسة', en: 'Pentecost readings' },
};

export const TUNE_LABELS: Record<string, Localized> = {
  annual: { ar: 'اللحن السنوي', en: 'Annual tune' },
  kiahk: { ar: 'اللحن الكيهكي', en: 'Kiahk tune' },
  festal: { ar: 'اللحن الفرايحي', en: 'Festal tune' },
  fasting: { ar: 'اللحن الصيامي', en: 'Fasting tune' },
  holyWeek: { ar: 'اللحن الحزايني (أدريبي)', en: 'Sorrowful (Adribi) tune' },
  palm: { ar: 'لحن الشعانين', en: 'Palm Sunday tune' },
};

export const TUNE_RULES: Record<string, Localized> = {
  holyWeek: { ar: 'أسبوع الآلام كله بلحن أدريبي', en: 'Holy Week is sung in the Adribi tune' },
  palmSunday: { ar: 'أحد الشعانين', en: 'Palm Sunday' },
  crossFeast: { ar: 'عيد الصليب', en: 'Feast of the Cross' },
  lordlyFeast: { ar: 'عيد سيدي في اليوم', en: 'A lordly feast falls today' },
  nineveh: { ar: 'صوم يونان', en: 'Nineveh Fast' },
  greatLent: { ar: 'يوم من أيام الصوم الكبير', en: 'A weekday of Great Lent' },
  lentWeekend: { ar: 'السبت والأحد في الصوم الكبير بالطقس السنوي', en: 'Great Lent weekends use the annual tune' },
  nativityParamoun: { ar: 'برامون الميلاد بالطقس السنوي', en: 'Nativity Paramoun uses the annual tune' },
  kiahk: { ar: 'شهر كيهك', en: 'The month of Kiahk' },
  festalPeriod: { ar: 'فترة فرايحي في التقويم', en: 'A festal period in the calendar' },
  sunday: { ar: 'الأحد', en: 'Sunday' },
  monthDay29: { ar: 'تذكار ٢٩ الشهر القبطي', en: 'The 29th-of-the-month commemoration' },
  ordinary: { ar: 'مفيش مناسبة خاصة', en: 'No special occasion' },
};

export function bookLabel(name: string, lang: LanguageCode): string | null {
  const canonical = BOOK_ALIASES[name] ?? name;
  const book = BOOKS[canonical];
  return book ? pick(book, lang) : null;
}

/**
 * مرجع زي «Psalms 112:6-7;Psalms 112:9» بيتحوّل لـ «مزامير ١١٢:٦-٧، ٩»
 * (اسم السفر بيتكتب مرة واحدة لو اتكرر).
 */
export function formatReference(reference: string, lang: LanguageCode): string {
  const parts = reference
    .replace(/:\s+(?=[A-Za-z])/g, ';')
    .split(';')
    .map((part) => part.trim())
    .filter(Boolean);
  const out: string[] = [];
  let previousBook = '';
  for (const part of parts) {
    const match = part.match(/^((?:[1-3]\s+)?[^0-9]*?)\s*(\d.*)$/);
    if (!match) {
      out.push(part);
      continue;
    }
    const book = match[1].trim();
    const numbers = match[2]
      .trim()
      .replace(/\bLXX\b/, lang === 'ar' ? 'السبعينية' : 'LXX')
      // فواصل الأرقام جوه المرجع نفسه بتتكتب بفاصلة اللغة، مش فاصلة لاتينية ملزوقة.
      .replace(/\s*,\s*/g, lang === 'ar' ? '، ' : ', ')
      // الشرطة بين الأرقام شرطة طويلة، زي ما بتتطبع في الكتاب.
      .replace(/([\d\u0660-\u0669])\s*-\s*(?=[\d\u0660-\u0669])/g, '$1\u2013');
    const label = bookLabel(book, lang) ?? book;
    // المرجع كله (الأجزاء والفواصل جواه) بيتحط في override اتجاه واحد LTR،
    // عشان يتطبع زي الكتاب بالحرف: الأصحاح، الآيات، الشرطة، وبعدين الجزء
    // التاني. العزل العادي (LRI) مش كفاية لأن الأرقام العربية بتاخد اتجاه
    // RTL جوه أي عزل، فالأجزاء بتتقلب. اسم السفر بره الـoverride.
    const isolated = `\u202D${numbers}\u202C`;
    if (book === previousBook) {
      out.push(isolated);
    } else {
      out.push(`${label} ${isolated}`);
      previousBook = book;
    }
  }
  return out.join(lang === 'ar' ? '، ' : ', ');
}

/** نصوص شاشة «الطقس النهارده». */
export const TODAY_UI = {
  fast: { ar: 'الصوم', en: 'Fast' },
  season: { ar: 'الموسم', en: 'Season' },
  tune: { ar: 'اللحن', en: 'Tune' },
  feasts: { ar: 'الأعياد', en: 'Feasts' },
  readings: { ar: 'القراءات', en: 'Readings' },
  noFast: { ar: 'فطر — مفيش صوم', en: 'No fast today' },
  noFeasts: { ar: 'مفيش عيد في اليوم ده', en: 'No feast today' },
  derived: { ar: 'استنتاج من قواعد الطقس', en: 'derived from the tune rules' },
  noReadings: { ar: 'مفيش قراءات مسجّلة لليوم ده في البيانات.', en: 'No readings recorded for this day in the data.' },
  loading: { ar: 'بيتم تحضير طقس اليوم…', en: 'Loading the day’s rite…' },
  error: { ar: 'مش قادر أقرأ بيانات الطقس على الجهاز.', en: 'Could not read the liturgical data on this device.' },
  noData: {
    ar: 'بيانات الطقس لسه مش متاحة للسنة دي في النسخة الحالية (متاحة {from}–{to}). التاريخ القبطي محسوب على الجهاز.',
    en: 'Liturgical data for this year is not in this build yet (covers {from}–{to}). The Coptic date is computed on the device.',
  },
  sourceNote: {
    ar: 'التاريخ القبطي والصوم والأعياد والقراءات من بيانات coptic.io، اتسحبت في {date}.',
    en: 'Coptic date, fast, feasts and readings come from coptic.io data, fetched {date}.',
  },
  tuneNote: {
    ar: 'اللحن مش من مصدر يومي: هو استنتاج من قواعد «ملخص نظم طقوس وألحان صلوات الكنيسة القبطية على مدار العام» (الأنبا تكلا).',
    en: 'The tune is not from a per-day source: it is derived from St-Takla’s summary of the Coptic church’s rites and tunes for the year.',
  },
} satisfies Record<string, Localized>;
