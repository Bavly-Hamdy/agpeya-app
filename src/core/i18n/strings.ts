import type { LanguageCode } from '../agpeya/schema';

/**
 * نصوص الواجهة بالعربية والإنجليزية. الطبقة الأساسية تعرف النصوص ولا تعرف React،
 * فأي واجهة (موبايل، ويب، ديسكتوب) تستخدمها كما هي.
 * المفاتيح نفسها في اللغتين، فأي مفتاح ناقص يظهر كخطأ في TypeScript.
 */
const ar = {
  appName: 'الأجبية',
  appTagline: 'صلوات الساعات القبطية الأرثوذكسية',
  hoursTitle: 'الساعات',
  dayRuleTitle: 'مدار اليوم',
  nowLabel: 'الآن',
  meridiemAm: 'ص',
  meridiemPm: 'م',
  savedShort: '{hours} ساعة محفوظة',
  offlineShort: 'أوفلاين',
  groupAppearance: 'العرض',
  groupReading: 'القراءة',
  groupData: 'البيانات',
  groupAbout: 'التطبيق',
  hoursSubtitle: '٨ ساعات · {hours} ساعة محفوظة على الجهاز',
  hoursSubtitleNone: '٨ ساعات · شغّال أوفلاين',
  continueReading: 'أكمل من حيث توقفت',
  continueHint: 'آخر موضع: {title}',
  continueAction: 'افتح الساعة',
  settings: 'الإعدادات',
  about: 'عن النصوص',
  language: 'اللغة',
  arabic: 'عربي',
  english: 'English',
  appearance: 'المظهر',
  themeSystem: 'حسب النظام',
  themeLight: 'نهاري',
  themeDark: 'ليلي',
  fontSize: 'حجم الخط',
  fontSizeHint: 'التكبير بيطبَّق على كل شاشات القراءة.',
  sampleText: 'يا رب ارحم. يا رب ارحم.',
  readingProgressTitle: 'مواضع القراءة',
  readingProgressBody: 'التطبيق بيحفظ آخر قسم وصلت له في كل ساعة.',
  resetProgress: 'امسح مواضع القراءة',
  resetDone: 'اتمسحت',
  resetConfirmTitle: 'مسح مواضع القراءة؟',
  resetConfirmBody: 'هيتمسح آخر موضع في كل الساعات. النصوص نفسها مش هيتغير فيها حاجة.',
  cancel: 'إلغاء',
  confirm: 'امسح',
  contents: 'الفهرس',
  close: 'إغلاق',
  back: 'رجوع',
  nextHour: 'الساعة التالية',
  endOfHour: 'تمت الساعة',
  restoreNotice: 'رجعت لآخر موضع: {title}',
  startOver: 'ابدأ من الأول',
  loadingHour: 'بيتم تحضير الساعة…',
  loadErrorTitle: 'مش قادر أحمّل الساعة',
  loadErrorBody: 'بيانات الساعة موجودة على الجهاز لكن فحصها فشل. جرّب تاني، ولو المشكلة كملت ابعتلي الرسالة دي.',
  retry: 'حاول تاني',
  missingLanguageNote: 'النسخة {lang} من السطر ده غير متاحة في المصدر، فمعروض النص باللغة التانية.',
  sectionsCount: '{n} قسم',
  paragraphsCount: '{n} فقرة',
  progressLabel: '{pct}٪',
  personalUseNote: 'النصوص للاستخدام الشخصي — حقوق النسخة غير متحققة.',
  offlineNote: 'شغّال أوفلاين بالكامل',
  sourcesTitle: 'المصادر',
  rightsTitle: 'حقوق النصوص',
  rightsStatusLabel: 'الحالة',
  rightsNoteCaption: 'ملاحظة الحقوق كما وردت في الملف المصدر، بالعربية:',
  rightsUnverified: 'غير متحققة',
  rightsCleared: 'متحققة',
  rightsPublicDomain: 'ملك عام',
  coverageTitle: 'التغطية',
  coverageBody: '{sections} قسم · {paragraphs} فقرة · {bilingual} فقرة بالعربي والإنجليزي',
  versionLabel: 'إصدار المحتوى',
  generatedAtLabel: 'تاريخ التوليد',
  accessedAtLabel: 'تم الوصول',
  colSections: 'أقسام',
  colParagraphs: 'فقرات',
  crossCheckTitle: 'المقارنة بين المصادر',
  crossCheckBody: 'نسبة تطابق النص العربي مع المصدر الثاني لكل ساعة',
  aboutIntro: 'الصلوات نفسها قديمة وملك عام، لكن النسخة المحرَّرة أو المترجَمة الحديثة قد تكون محمية بحقوق. الملف بيحفظ حالة الحقوق لكل مصدر زي ما هي.',
  openSource: 'افتح المصدر',
  hoursLabel: 'الساعة {n} من ٨',
  sectionLabel: 'القسم {n} من {total}',
  footnote: 'ملاحظة',
  a11yBack: 'رجوع',
  a11yIncreaseFont: 'تكبير الخط',
  a11yDecreaseFont: 'تصغير الخط',
  a11yToggleTheme: 'تبديل الوضع الليلي',
  a11yOpenHour: 'افتح {name}',
  a11yContents: 'فهرس الأقسام',
  a11yLanguage: 'تبديل لغة القراءة',
  a11ySettings: 'الإعدادات',
  a11yAbout: 'عن النصوص والمصادر',
  tocSection: 'قسم {n}',
  todayTitle: 'الطقس النهارده',
  openToday: 'افتح',
  searchTitle: 'دوّر في الأجبية',
  searchPlaceholder: 'اكتب كلمة أو جملة…',
  searchHint: '{n} فقرة من الأجبية على الجهاز، والبحث بيشتغل أوفلاين.',
  searchEmpty: 'مفيش نتائج. جرّب كلمة تانية أو أقصر.',
  searchResults: '{n} نتيجة',
  searchResultOne: 'نتيجة واحدة',
  searchAlsoIn: 'كمان في: {hours}',
  searchStatesTitle: 'حاسس إنك كده؟',
  searchStatesNote: 'فهرس حالات مكتوب بالإيد — مش بحث ذكي ولا موديل. كل اختيار وراه سطر من الأجبية.',
  searchStatesOpen: 'افتح القسم',
  searchStatesEmpty: 'مفيش نتائج بالكلمات. الاقتراحات اللي فوق من فهرس الحالات.',
  searchStatesNoEnglish: 'السطر ده مالوش ترجمة إنجليزية في النص، فمعروض بالعربي.',
  searchAlsoInSame: 'متكررة في {n} ساعة',
  planTitle: 'خطة صلاتي',
  planLead: 'الخطة بتتبني من مواضع القراءة الحقيقية بتاعتك، مش من جدول مثالي. لو يوم فات، الخطة بتتظبط لوحدها من غير عتاب.',
  planDays: 'أيام في الأسبوع',
  planMinutes: 'طول الجلسة (دقايق)',
  planReminder: 'وقت التنبيه',
  planReminderNote: 'اختار وقت، والتطبيق هيطلب إذن الإشعارات في اللحظة دي.',
  planReminderOn: 'التنبيه متظبط على أيام الخطة.',
  planReminderDenied: 'إذن الإشعارات مرفوض، فالتنبيه مش هيوصل. تقدر تفتحه من إعدادات الجهاز.',
  planReminderWeb: 'الإشعارات بتشتغل في نسخة الموبايل بس.',
  planReminderError: 'مش قادر أظبط التنبيه.',
  planReminderBody: 'وقت الخطة.',
  planWeek: 'الأسبوع الجاي',
  planWeekNote: 'تقدير',
  planSections: '{n} أقسام · حوالي {m} دقايق',
  planShortMode: 'مزمور وإنجيل بس',
  planDone: 'تم',
  planDoneMark: 'تم ✓',
  planEmpty: 'مفيش جلسات في الأسبوع ده.',
  planLogNote: '{n} يوم فيه قراءة في سجل السنة.',
  planAdjustNote: 'لما أكتر من نص الجلسات تفوت، عدد أيام الأسبوع بيقل تلقائيًا بدل ما تتكدّس.',

  // آية اليوم
  verseTitle: 'آية اليوم',
  verseLead: 'من مزمور النهاردة نفسه، مش من قائمة آيات مختارة.',
  verseRule:
    'السطر من المزمور زي ما هو مطبوع في الأجبية. قراءة النهاردة في ورد اليوم هي {ref}، والسطر مختار برقم ثابت من التاريخ — نفس الآية طول اليوم، ولو رجعت للتاريخ ده تاني هتلاقيها زي ما هي.',
  verseOpen: 'افتح في القارئ',
  verseShare: 'شارك صورة',
  verseSave: 'حفظ السطر',
  verseSaved: 'اتحفظ في المفضلة.',
  verseAlreadySaved: 'السطر ده محفوظ في المفضلة أصلًا.',
  verseNoEnglish: 'السطر ده مالوش ترجمة إنجليزية في النص، فمعروض بالعربي.',
  verseLoading: 'بنجهّز آية النهاردة…',
  verseNoDay: 'بيانات طقس السنة دي مش في النسخة، فمفيش آية النهاردة.',
  verseNoPsalm: 'ورد النهاردة مفيش فيه مزمور مسجّل في البيانات.',
  verseNotInCorpus:
    'مزمور النهاردة ({ref}) مش موجود في نسخة الأجبية دي، فمفيش آية من ورد النهاردة بدل ما نستبدلها بواحدة تانية.',

  // مشاركة الصورة
  shareTitle: 'مشاركة الآية كصورة',
  shareNote: 'الصورة بورق الأجبية وخطها، من غير أي علامة أو رابط زيادة.',
  shareAction: 'مشاركة',
  shareSave: 'حفظ الصورة',
  shareDownloaded: 'الصورة اتحفظت في التنزيلات.',
  shareShared: 'اتفتحت نافذة المشاركة.',
  shareFailed: 'مش قادر أجهّز الصورة على الجهاز ده.',

  // المفضلة
  favoritesTitle: 'المفضلة',
  favoritesLead: 'السطور اللي حفظتها، كل واحد بموضعه في الساعة.',
  favoritesCount: '{n} سطر محفوظ',
  favoritesEmpty: 'لسه مفيش سطور محفوظة. من القارئ اضغط علامة الحفظ، أو احفظ آية اليوم من الرئيسية.',
  favoritesOpen: 'افتح',
  favoritesRemove: 'شيل',
  favoritesRemoved: 'اتشال من المفضلة.',
  favoritesClear: 'فضّي الكل',
  favoritesClearConfirm: 'هيتشال كل السطور المحفوظة. متأكد؟',
  favoritesSavedAt: 'اتحفظ في {date}',

  // حفظ السطر من القارئ
  a11ySaveLine: 'حفظ السطر اللي بتقراه',
  a11yLineSaved: 'السطر ده محفوظ',

  // ورد اليوم كامل
  dayTitle: 'ورد اليوم كامل',
  dayLead: 'الثمان ساعات ورا بعض في قراءة واحدة، بتقدّم واحد وموضع بترجع له.',
  dayProgress: '{done} من {total}',
  dayContinue: 'كمّل من {place}',
  dayStart: 'ابدأ من الأول',
  dayLoading: 'بنحمّل الثمان ساعات…',
  dayError: 'مش قادر أحمّل الساعات على الجهاز.',
  dayEnd: 'خلصت ورد اليوم.',
  dayHourSections: '{n} قسم',
  dayNote: 'الترتيب هو ترتيب الأجبية: باكر ← الستار. الموضع بيتحفظ لوحده.',

  // الجاي
  upcomingTitle: 'الجاي',
  upcomingFast: 'الصوم الجاي',
  upcomingFeast: 'العيد الجاي',
  upcomingInDays: 'بعد {n} يوم',
  upcomingTomorrow: 'بكرة',
  upcomingNone: 'مفيش في البيانات المتاحة',
  upcomingRule:
    'الصوم الجاي = أول يوم بعد النهاردة فيه صوم موسمي (مش صوم الأربع والجمعة). برامون الميلاد والغطاس بيوم واحد قبل العيد، ويومين لو العيد يوم حد، وتلاتة لو العيد يوم الاتنين — الطول ده محسوب من يوم العيد نفسه. العيد الجاي = أول يوم فيه عيد. كله من بيانات coptic.io اللي مع التطبيق، وبتغطي لحد {date}.',

  // إشعار آية اليوم
  verseNotifyTitle: 'إشعار آية اليوم',
  verseNotifyHint: 'بيوصل بنص الآية نفسها، وبيفتح القارئ على السطر.',
  verseNotifyNote:
    'الإشعارات بتتجدول ٧ أيام قدام وبتتجدد كل ما تفتح التطبيق، لأن الجهاز مابيحسبش آية الغد لوحده.',
  verseNotifyOn: 'متظبط على {time}، ومتجدول لـ ٧ أيام.',
  verseNotifyOff: 'قافل',
  verseNotifyClear: 'اقفله',
} as const;

export type StringKey = keyof typeof ar;

const en: Record<StringKey, string> = {
  appName: 'The Agpeya',
  appTagline: 'Coptic Orthodox Book of Hours',
  hoursTitle: 'The Hours',
  dayRuleTitle: 'The day at a glance',
  nowLabel: 'Now',
  meridiemAm: 'am',
  meridiemPm: 'pm',
  savedShort: '{hours} saved',
  offlineShort: 'Offline',
  groupAppearance: 'Appearance',
  groupReading: 'Reading',
  groupData: 'Data',
  groupAbout: 'App',
  hoursSubtitle: '8 hours · {hours} saved on this device',
  hoursSubtitleNone: '8 hours · works offline',
  continueReading: 'Continue where you stopped',
  continueHint: 'Last position: {title}',
  continueAction: 'Open this hour',
  settings: 'Settings',
  about: 'About the text',
  language: 'Language',
  arabic: 'عربي',
  english: 'English',
  appearance: 'Appearance',
  themeSystem: 'System',
  themeLight: 'Light',
  themeDark: 'Dark',
  fontSize: 'Text size',
  fontSizeHint: 'Applies to every reading screen.',
  sampleText: 'Lord have mercy. Lord have mercy.',
  readingProgressTitle: 'Reading positions',
  readingProgressBody: 'The app saves the last section you reached in each hour.',
  resetProgress: 'Clear reading positions',
  resetDone: 'Cleared',
  resetConfirmTitle: 'Clear reading positions?',
  resetConfirmBody: 'The last position in every hour will be removed. The text itself is untouched.',
  cancel: 'Cancel',
  confirm: 'Clear',
  contents: 'Contents',
  close: 'Close',
  back: 'Back',
  nextHour: 'Next hour',
  endOfHour: 'The hour is complete',
  restoreNotice: 'Resumed at: {title}',
  startOver: 'Start from the beginning',
  loadingHour: 'Preparing the hour…',
  loadErrorTitle: 'Could not load this hour',
  loadErrorBody: 'The hour data is on the device but failed validation. Try again, and if it keeps failing send me this message.',
  retry: 'Try again',
  missingLanguageNote: 'The {lang} version of this line is not available from the source, so the other language is shown.',
  sectionsCount: '{n} sections',
  paragraphsCount: '{n} paragraphs',
  progressLabel: '{pct}%',
  personalUseNote: 'Text for personal use - the rights of this edition are unverified.',
  offlineNote: 'Works fully offline',
  sourcesTitle: 'Sources',
  rightsTitle: 'Text rights',
  rightsStatusLabel: 'Status',
  rightsNoteCaption: 'The rights note as recorded in the source file, in Arabic:',
  rightsUnverified: 'Unverified',
  rightsCleared: 'Cleared',
  rightsPublicDomain: 'Public domain',
  coverageTitle: 'Coverage',
  coverageBody: '{sections} sections · {paragraphs} paragraphs · {bilingual} bilingual',
  versionLabel: 'Content version',
  generatedAtLabel: 'Generated',
  accessedAtLabel: 'Accessed',
  colSections: 'Sections',
  colParagraphs: 'Paragraphs',
  crossCheckTitle: 'Source cross-check',
  crossCheckBody: 'Arabic text similarity against the second source, per hour',
  aboutIntro: 'The prayers themselves are ancient and in the public domain, but a particular modern edition or translation may still be protected. This file records the rights status of each source exactly as found.',
  openSource: 'Open source',
  hoursLabel: 'Hour {n} of 8',
  sectionLabel: 'Section {n} of {total}',
  footnote: 'Note',
  a11yBack: 'Go back',
  a11yIncreaseFont: 'Increase text size',
  a11yDecreaseFont: 'Decrease text size',
  a11yToggleTheme: 'Toggle dark mode',
  a11yOpenHour: 'Open {name}',
  a11yContents: 'Section contents',
  a11yLanguage: 'Switch reading language',
  a11ySettings: 'Settings',
  a11yAbout: 'About the text and sources',
  tocSection: 'Section {n}',
  todayTitle: "Today's rite",
  openToday: 'Open',
  searchTitle: 'Search the Agpeya',
  searchPlaceholder: 'Type a word or a phrase…',
  searchHint: '{n} paragraphs on this device; search runs offline.',
  searchEmpty: 'No results. Try another or a shorter word.',
  searchResults: '{n} results',
  searchResultOne: '1 result',
  searchAlsoIn: 'Also in: {hours}',
  searchStatesTitle: 'Feeling like this?',
  searchStatesNote: 'A hand-written state index, not smart search and not a model. Every pick shows the line it is grounded in.',
  searchStatesOpen: 'Open the section',
  searchStatesEmpty: 'No keyword results. The suggestions above come from the state index.',
  searchStatesNoEnglish: 'This line has no English rendering in the text, so it is shown in Arabic.',
  searchAlsoInSame: 'Repeated in {n} hours',
  planTitle: 'My prayer plan',
  planLead: 'The plan is built from where you actually read, not from an ideal schedule. If a day slips, the plan adjusts itself without a scolding.',
  planDays: 'Days per week',
  planMinutes: 'Session length (min)',
  planReminder: 'Reminder time',
  planReminderNote: 'Pick a time and the app will ask for notification permission right then.',
  planReminderOn: 'The reminder is set for your plan days.',
  planReminderDenied: 'Notification permission is off, so the reminder will not arrive. You can turn it on in the device settings.',
  planReminderWeb: 'Reminders work in the mobile build only.',
  planReminderError: 'Could not set the reminder.',
  planReminderBody: 'Time for your plan.',
  planWeek: 'This coming week',
  planWeekNote: 'estimate',
  planSections: '{n} sections · about {m} min',
  planShortMode: 'psalm and gospel only',
  planDone: 'Done',
  planDoneMark: 'Done ✓',
  planEmpty: 'No sessions this week.',
  planLogNote: '{n} days with reading in this year’s log.',
  planAdjustNote: 'When more than half the sessions slip, the weekly days go down on their own instead of piling up.',

  verseTitle: 'Verse of the day',
  verseLead: 'From today’s own psalmody, not a hand-picked list of verses.',
  verseRule:
    'The line is from the psalm as printed in the Agpeya. Today’s portion is {ref}, and the line is chosen by a fixed number taken from the date: the same verse all day, and the same one whenever you come back to this date.',
  verseOpen: 'Open in the reader',
  verseShare: 'Share as image',
  verseSave: 'Save the line',
  verseSaved: 'Saved to favourites.',
  verseAlreadySaved: 'That line is already in your favourites.',
  verseNoEnglish: 'This line has no English rendering in the text, so it is shown in Arabic.',
  verseLoading: 'Preparing today’s verse…',
  verseNoDay: 'This build has no liturgical data for this year, so there is no verse today.',
  verseNoPsalm: 'Today’s psalmody has no psalm recorded in the data.',
  verseNotInCorpus:
    'Today’s psalm ({ref}) is not in this edition of the Agpeya, so there is no verse from today’s psalmody rather than substituting a different one.',

  shareTitle: 'Share the verse as an image',
  shareNote: 'The image uses the Agpeya’s paper and type, with no logo or link added.',
  shareAction: 'Share',
  shareSave: 'Save the image',
  shareDownloaded: 'The image was saved to your downloads.',
  shareShared: 'The share sheet opened.',
  shareFailed: 'Could not prepare the image on this device.',

  favoritesTitle: 'Favourites',
  favoritesLead: 'The lines you saved, each with its place in the hour.',
  favoritesCount: '{n} saved lines',
  favoritesEmpty: 'No saved lines yet. Use the save mark in the reader, or save the verse of the day from home.',
  favoritesOpen: 'Open',
  favoritesRemove: 'Remove',
  favoritesRemoved: 'Removed from favourites.',
  favoritesClear: 'Clear all',
  favoritesClearConfirm: 'Every saved line will be removed. Are you sure?',
  favoritesSavedAt: 'Saved {date}',

  a11ySaveLine: 'Save the line you are reading',
  a11yLineSaved: 'That line is saved',

  dayTitle: 'The whole day’s rite',
  dayLead: 'All eight hours in one continuous reading, with a single progress mark and a place to return to.',
  dayProgress: '{done} of {total}',
  dayContinue: 'Continue from {place}',
  dayStart: 'Start from the beginning',
  dayLoading: 'Loading the eight hours…',
  dayError: 'Could not load the hours on this device.',
  dayEnd: 'You have reached the end of the day’s rite.',
  dayHourSections: '{n} sections',
  dayNote: 'The order is the Agpeya’s own: Prime to the Veil. The place saves itself.',

  upcomingTitle: 'Coming up',
  upcomingFast: 'Next fast',
  upcomingFeast: 'Next feast',
  upcomingInDays: 'in {n} days',
  upcomingTomorrow: 'tomorrow',
  upcomingNone: 'Not in the available data',
  upcomingRule:
    'Next fast = the first day after today with a seasonal fast (not the weekly Wednesday or Friday fast). The paramoun of Christmas or Theophany is one day before the feast, two if the feast falls on a Sunday, three if it falls on a Monday, worked out from the feast day itself. Next feast = the first day with a feast. Both come from the coptic.io data shipped with the app, which runs to {date}.',

  verseNotifyTitle: 'Verse of the day notification',
  verseNotifyHint: 'It arrives with the verse itself and opens the reader on that line.',
  verseNotifyNote:
    'Notifications are scheduled 7 days ahead and refreshed each time you open the app, because the device cannot work out tomorrow’s verse on its own.',
  verseNotifyOn: 'Set to {time}, scheduled for 7 days.',
  verseNotifyOff: 'Off',
  verseNotifyClear: 'Turn off',
};

export const STRINGS: Record<LanguageCode, Record<StringKey, string>> = { ar, en };

const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'] as const;

/** يحوّل الأرقام لأرقام عربية-هندية عند القراءة بالعربية. */
export function formatNumber(value: number | string, lang: LanguageCode): string {
  const text = String(value);
  if (lang !== 'ar') return text;
  return text.replace(/[0-9]/g, (digit) => ARABIC_DIGITS[Number(digit)] ?? digit);
}

export function format(template: string, vars?: Record<string, string | number>): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, key: string) => {
    const value = vars[key];
    return value === undefined ? match : String(value);
  });
}

/** تاريخ مقروء بالعربية أو الإنجليزية؛ يرجع النص كما هو لو لم يكن تاريخًا صالحًا. */
export function formatDate(iso: string, lang: LanguageCode): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  try {
    return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-GB', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
  } catch {
    return iso;
  }
}

export type Translate = (key: StringKey, vars?: Record<string, string | number>) => string;

/** دالة ترجمة نقية مربوطة بلغة، تصلح لأي واجهة. */
export function createTranslator(lang: LanguageCode): Translate {
  return (key, vars) => {
    const template = STRINGS[lang][key] ?? STRINGS.ar[key];
    if (!vars) return template;
    const resolved: Record<string, string | number> = {};
    for (const [name, value] of Object.entries(vars)) {
      resolved[name] = typeof value === 'number' ? formatNumber(value, lang) : value;
    }
    return format(template, resolved);
  };
}
