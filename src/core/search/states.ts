/**
 * فهرس الحالات: خريطة مكتوبة بالإيد من حالة الشخص (بالعامية المصرية) إلى
 * الفصل اللي كلامه فعلاً بيجاوب الحالة دي، مع السطر اللي بيبرر الاختيار.
 * ده مش موديل ولا بحث ذكي: 30 حالة مكتوبة ومراجعة، وكل اختيار وراه سطر
 * من نص الأجبية نفسه.
 */

export interface StateTarget {
  /** عنوان القسم زي ما هو في الأجبية. */
  section: string;
  /** السطر من القسم اللي بيجاوب الحالة. */
  quote: string;
}

export interface StateEntry {
  id: string;
  label: { ar: string; en: string };
  /** كلمات الشخص بالعامية اللي بتشغّل الحالة. */
  cues: string[];
  targets: StateTarget[];
}

export const STATES: StateEntry[] = [
  {
    id: 'weary',
    label: { ar: 'زهقان ومليت', en: 'Worn out' },
    cues: ['زهقان', 'زهقت', 'مليت', 'طفشان', 'مش لاقي معنى', 'مفيش فايدة'],
    targets: [
      { section: 'المزمور المائة والسادس والعشرون', quote: 'إن لم يبنِ الرب البيتَ فباطلًا تعب البناءون' },
      { section: 'المزمور المائة والرابع عشر', quote: 'ارجعي يا نفسي إلى موضع راحتكِ' },
    ],
  },
  {
    id: 'wronged',
    label: { ar: 'مضايق من حد ظلمني', en: 'Wronged by someone' },
    cues: ['مضايق', 'مظلوم', 'ظلمني', 'جرحني', 'ضايقني'],
    targets: [
      { section: 'المزمور الثاني والأربعون', quote: 'احكم لي يا رب وانتقم لمظلمتي' },
      { section: 'المزمور الثالث', quote: 'كثيرون قاموا علي' },
    ],
  },
  {
    id: 'afraid',
    label: { ar: 'خايف', en: 'Afraid' },
    cues: ['خايف', 'خوف', 'مرعوب', 'رعب', 'خايفة'],
    targets: [
      { section: 'المزمور السادس والعشرون', quote: 'الرب نوري وخلاصي ممن أخاف' },
      { section: 'المزمور الخامس والأربعون', quote: 'إلهنا ملجأنا وقوتنا، ومعيننا في شدائدنا التي أصابتنا جدا' },
    ],
  },
  {
    id: 'anxious',
    label: { ar: 'قلقان', en: 'Anxious' },
    cues: ['قلقان', 'قلق', 'مضطرب', 'متوتر', 'مش مرتاح'],
    targets: [
      { section: 'التحليل', quote: 'بغير خوف ولا اضطراب' },
      { section: 'من المزمور المائة والثامن عشر (٢١)', quote: 'من أقوالك جزع قلبي' },
    ],
  },
  {
    id: 'sad',
    label: { ar: 'حزين وزعلان', en: 'Sad' },
    cues: ['حزين', 'زعلان', 'زعل', 'مكتئب', 'مخنوق', 'دموعي'],
    targets: [
      { section: 'المزمور الثاني والأربعون', quote: 'لماذا أنت حزينة يا نفسي' },
      { section: 'المزمور المائة والرابع عشر', quote: 'وعيني من الدموع' },
    ],
  },
  {
    id: 'lonely',
    label: { ar: 'حاسس إني وحيد', en: 'Lonely' },
    cues: ['وحيد', 'لوحدي', 'وحدي', 'متروك', 'محدش معايا', 'محدش فاهمني'],
    targets: [
      { section: 'المزمور الثاني والعشرون', quote: 'لأنك أنت معي' },
      { section: 'المزمور الرابع والعشرون', quote: 'لأني ابن وحيد وفقير' },
    ],
  },
  {
    id: 'tired',
    label: { ar: 'تعبان', en: 'Tired' },
    cues: ['تعبان', 'تعبت', 'مجهد', 'عيا', 'مش قادر أكمل'],
    targets: [
      { section: 'المزمور السادس', quote: 'تعبت في تنهدي' },
      { section: 'القطع', quote: 'بعين متحننة يا رب انظر إلى ضعفى' },
    ],
  },
  {
    id: 'cant-pray',
    label: { ar: 'مش قادر أصلي', en: 'Cannot pray' },
    cues: ['مش قادر اصلي', 'مش قادر أصلي', 'مش عارف اصلي', 'مش عارف أصلي', 'صعبان عليا اصلي'],
    targets: [
      { section: 'القطع', quote: 'بعين متحننة يا رب انظر إلى ضعفى' },
      { section: 'المزمور الخمسون', quote: 'ارحمني يا الله كعظيم رحمتك' },
    ],
  },
  {
    id: 'cant-sleep',
    label: { ar: 'مش قادر أنام', en: 'Cannot sleep' },
    cues: ['مش قادر انام', 'مش قادر أنام', 'سهران', 'مش نايم', 'الليل طويل'],
    targets: [
      { section: 'المزمور السادس', quote: 'أبل فراشي' },
      { section: 'المزمور المائة والثاني والأربعون', quote: 'أنصت إلى طلبتي' },
    ],
  },
  {
    id: 'guilt',
    label: { ar: 'حاسس بالذنب', en: 'Guilt' },
    cues: ['ذنب', 'ذنبي', 'حاسس بالذنب', 'غلطت', 'خطيت', 'خطية', 'مكسوف'],
    targets: [
      { section: 'المزمور الخمسون', quote: 'اغسلني كثيرا من إثمي' },
      { section: 'القطع', quote: 'لكل إثم بحرص ونشاط فعلتُ' },
    ],
  },
  {
    id: 'repent',
    label: { ar: 'عايز أتوب', en: 'Want to repent' },
    cues: ['اتوب', 'أتوب', 'توبة', 'ارجع لربنا', 'ندمان'],
    targets: [
      { section: 'القطع', quote: 'هوذا أنا عتيد أن أقف أمام الديان العادل' },
      { section: 'المزمور الخمسون', quote: 'ومن خطيتي طهرني' },
    ],
  },
  {
    id: 'meaningless',
    label: { ar: 'مش لاقي معنى', en: 'No meaning' },
    cues: ['مش لاقي معنى', 'مفيش معنى', 'باطل', 'حياتي فاضية', 'مليت من كل حاجة'],
    targets: [
      { section: 'المزمور المائة والسادس والعشرون', quote: 'باطلًا تعب البناءون' },
      { section: 'المزمور المائة والثلاثون', quote: 'لم أسلك في العظائم' },
    ],
  },
  {
    id: 'rest',
    label: { ar: 'محتاج راحة', en: 'Need rest' },
    cues: ['محتاج راحة', 'محتاج ارتاح', 'محتاج أرتاح', 'مرهق', 'محتاج سكون'],
    targets: [
      { section: 'المزمور الثاني والعشرون', quote: 'إلى ماء الراحة يوردني' },
      { section: 'المزمور المائة والرابع عشر', quote: 'ارجعي يا نفسي إلى موضع راحتكِ' },
    ],
  },
  {
    id: 'strength',
    label: { ar: 'محتاج قوة', en: 'Need strength' },
    cues: ['محتاج قوة', 'ضعيف', 'مش قادر', 'محتاج اتشجع', 'محتاج أتشجع'],
    targets: [
      { section: 'المزمور الخامس والأربعون', quote: 'إلهنا ملجأنا وقوتنا' },
      { section: 'المزمور الخامس والعشرون', quote: 'وعلى الرب توكلت فلا أضعف' },
    ],
  },
  {
    id: 'reassure',
    label: { ar: 'محتاج أطمن', en: 'Need reassurance' },
    cues: ['محتاج اطمن', 'محتاج أطمن', 'خايف من بكرة', 'مش مطمن', 'محتاج طمانينة'],
    targets: [
      { section: 'المزمور الثاني والأربعون', quote: 'توكلي على الله' },
      { section: 'المزمور المائة والرابع والعشرون', quote: 'المتوكلون على الرب مثل جبل صهيون لا يتزعزع' },
    ],
  },
  {
    id: 'thankful',
    label: { ar: 'شاكر وممتن', en: 'Thankful' },
    cues: ['شاكر', 'ممتن', 'الحمد لله', 'ربنا حنين عليا'],
    targets: [
      { section: 'صلاة الشكر', quote: 'نشكرك' },
      { section: 'المزمور المائة والخامس والأربعون', quote: 'أسبح الرب في حياتي' },
    ],
  },
  {
    id: 'happy',
    label: { ar: 'فرحان', en: 'Happy' },
    cues: ['فرحان', 'مبسوط', 'سعيد', 'فرح'],
    targets: [
      { section: 'المزمور الخامس عشر', quote: 'تملأني فرحا مع وجهك' },
      { section: 'المزمور التاسع والعشرون', quote: 'في العشاء يحل البكاء، وفى الصباح السرور' },
    ],
  },
  {
    id: 'protect',
    label: { ar: 'محتاج حماية', en: 'Need protection' },
    cues: ['محتاج حماية', 'يحميني', 'محتاج حمايه', 'خايف على نفسي', 'محتاج ستر'],
    targets: [
      { section: 'المزمور الستون', quote: 'أستظل بستر جناحيك' },
      { section: 'المزمور المائة والعشرون', quote: 'رفعت عيني إلى الجبال' },
    ],
  },
  {
    id: 'guide',
    label: { ar: 'محتار ومحتاج إرشاد', en: 'Need guidance' },
    cues: ['محتار', 'محتاج ارشاد', 'محتاج إرشاد', 'مش عارف اقرر', 'مش عارف أقرر', 'محتاج هداية'],
    targets: [
      { section: 'المزمور الرابع والعشرون', quote: 'أظهر لي يا رب طرقك، وعلمني سبلك' },
      { section: 'من المزمور المائة والثامن عشر (٤)', quote: 'علمني حقوقك، وطريق عدلك فهمني' },
    ],
  },
  {
    id: 'patience',
    label: { ar: 'محتاج صبر', en: 'Need patience' },
    cues: ['محتاج صبر', 'مش قادر استني', 'مش قادر أستنى', 'طويل بالي', 'مستني'],
    targets: [
      { section: 'من المزمور المائة والثامن عشر (١١)', quote: 'كلت عيناي من انتظار' },
      { section: 'المزمور المائة والثلاثون', quote: 'لم أسلك في العظائم' },
    ],
  },
  {
    id: 'death',
    label: { ar: 'خايف من الموت', en: 'Fear of death' },
    cues: ['خايف من الموت', 'الموت', 'خايف اموت', 'خايف أموت'],
    targets: [
      { section: 'المزمور الثاني والعشرون', quote: 'إن سلكت في وسط ظلال الموت فلا أخاف شرا' },
      { section: 'المزمور المائة والرابع عشر', quote: 'أنقذ نفسي من الموت' },
    ],
  },
  {
    id: 'angry',
    label: { ar: 'غضبان', en: 'Angry' },
    cues: ['غضبان', 'متعصب', 'عصبي', 'زعلان من ربنا', 'غضب'],
    targets: [
      { section: 'المزمور السادس', quote: 'لا تبكتني بغضبك' },
      { section: 'المزمور الرابع والثمانون', quote: 'رجعتَ عن سخط غضبك' },
    ],
  },
  {
    id: 'people-against',
    label: { ar: 'الناس ضدي', en: 'People against me' },
    cues: ['الناس ضدي', 'بيحسدوني', 'حاسدني', 'كل الناس ضدي', 'بيتكلموا عليا'],
    targets: [
      { section: 'المزمور الثالث', quote: 'كثيرون قاموا علي' },
      { section: 'المزمور المائة والثالث والعشرون', quote: 'عندما قام الناس علينا' },
    ],
  },
  {
    id: 'remember',
    label: { ar: 'محتاج أفتكر ربنا', en: 'Need to remember God' },
    cues: ['محتاج افتكر ربنا', 'محتاج أفتكر ربنا', 'بعيد عن ربنا', 'نسيت ربنا', 'حاسس إني بعيد'],
    targets: [
      { section: 'المزمور الرابع والعشرون', quote: 'إليك يا رب رفعت نفسي' },
      { section: 'المزمور التاسع والعشرون', quote: 'اعترفوا لذكر قدسه' },
    ],
  },
  {
    id: 'dry',
    label: { ar: 'جاف ومش حاسس بحاجة', en: 'Dry and numb' },
    cues: ['جاف', 'مش حاسس بحاجة', 'قليبى قاسي', 'قلبي قاسي', 'مش حاسس بحاجه'],
    targets: [
      { section: 'القطع', quote: 'أعطني يا رب ينابيع دموع كثيرة' },
      { section: 'المزمور الخمسون', quote: 'ارحمني يا الله كعظيم رحمتك' },
    ],
  },
  {
    id: 'forgive-me',
    label: { ar: 'محتاج ربنا يسامحني', en: 'Need forgiveness' },
    cues: ['يسامحني', 'سامحني', 'مغفرة', 'غفران', 'محتاج اغفر لنفسي', 'محتاج أغفر لنفسي'],
    targets: [
      { section: 'الثلاث تقديسات', quote: 'يا رب اغفر لنا خطايانا' },
      { section: 'المزمور الخمسون', quote: 'ومن خطيتي طهرني' },
    ],
  },
  {
    id: 'praise',
    label: { ar: 'عايز أسبح', en: 'Want to praise' },
    cues: ['اسبح', 'أسبح', 'تسبيح', 'احمد ربنا', 'أحمد ربنا', 'هلليلويا'],
    targets: [
      { section: 'المزمور المائة والخامس والأربعون', quote: 'سبحي يا نفسي الرب' },
      { section: 'المزمور الخامس والتسعون', quote: 'سبحوا الرب تسبيحًا جديدًا' },
    ],
  },
  {
    id: 'self-blame',
    label: { ar: 'متضايق من نفسي', en: 'Angry at myself' },
    cues: ['متضايق من نفسي', 'مضايق من نفسي', 'زعلان من نفسي', 'حاسس إني فاشل', 'حاسس اني فاشل'],
    targets: [
      { section: 'القطع', quote: 'لكل إثم بحرص ونشاط فعلتُ' },
      { section: 'من المزمور المائة والثامن عشر (٢٠)', quote: 'انظر إلى مذلتي' },
    ],
  },
  {
    id: 'future',
    label: { ar: 'خايف من المستقبل', en: 'Worried about the future' },
    cues: ['خايف من المستقبل', 'خايف من بكرة', 'مش عارف بكرة فيها ايه', 'مش عارف بكرة فيها إيه'],
    targets: [
      { section: 'المزمور المائة والسادس والعشرون', quote: 'وإن لم يحرس الرب المدينة فباطلًا سهر الحراس' },
      { section: 'طلبة تصلى آخر كل ساعة', quote: 'سهل حياتنا، وأرشدنا إلى العمل بوصاياك' },
    ],
  },
  {
    id: 'peace',
    label: { ar: 'محتاج سلام', en: 'Need peace' },
    cues: ['محتاج سلام', 'محتاج هدوء', 'محتاج سكينه', 'محتاج سكينة', 'عايز سلام'],
    targets: [
      { section: 'المزمور المائة والرابع والعشرون', quote: 'لا يتزعزع' },
      { section: 'التحليل', quote: 'سلامة بغير ألم' },
    ],
  },
];

/** بيدوّر على أول حالة كلماتها موجودة في اللي كتبه الشخص. */
export function matchStatesForQuery(query: string): StateEntry[] {
  return matchStates(normalizeArabic(query));
}

function matchStates(normalizedQuery: string): StateEntry[] {
  if (normalizedQuery.trim().length < 3) return [];
  const padded = ` ${normalizedQuery} `;
  const lower = ` ${normalizedQuery.toLowerCase()} `;
  return STATES.filter((entry) => {
    if (lower.includes(` ${entry.label.en.toLowerCase()} `)) return true;
    return entry.cues.some((cue) => {
      const normalized = normalizeArabic(cue);
      if (!normalized) return false;
      return padded.includes(` ${normalized} `) || normalizedQuery.includes(normalized);
    });
  }).slice(0, 2);
}

import { normalizeArabic } from './normalize';

/**
 * بيقصّ نص الفقرة على الجملة اللي فيها السطر اللي بيربط الحالة بالقسم،
 * عشان الاقتراح يفضل سطر واحد مش فقرة كاملة.
 */
export function groundingLine(text: string, quote: string, max = 170): string {
  const source = text.trim();
  if (!source) return quote;
  const at = source.indexOf(quote);
  const start = at < 0 ? 0 : Math.max(source.lastIndexOf('.', at) + 1, source.lastIndexOf('؛', at) + 1);
  const stops = [source.indexOf('.', start + Math.max(quote.length, 1)), source.indexOf('؛', start + Math.max(quote.length, 1))]
    .filter((index) => index > 0);
  const end = stops.length ? Math.min(...stops) + 1 : source.length;
  const line = source.slice(start, end).trim();
  const out = line.length > max ? `${line.slice(0, max).trim()}…` : line;
  return out || quote;
}
