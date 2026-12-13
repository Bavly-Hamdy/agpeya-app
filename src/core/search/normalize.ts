/**
 * تطبيع النص العربي وبتره لكلمات بحث.
 * كل ده بيشتغل على الجهاز من غير أي موديل أو شبكة.
 */

const DIACRITICS = /[\u064B-\u0652\u0670\u0640\u06D6-\u06ED]/g;

/** يوحّد شكل الحروف وبيشيل التشكيل والعلامات، فـ«الرَّحْمَة» و«الرحمه» يبقوا كلمة واحدة. */
export function normalizeArabic(text: string): string {
  return text
    .replace(DIACRITICS, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/** كلمات وظيفية مش بتفرق في البحث. */
const STOPWORDS = new Set(
  (
    'من في علي الى عن ان انا انت هو هي هم هن احنا نحن ما لا لم لن قد كان كانت يكون تكون هذا هذه ذلك تلك ' +
    'التي الذي الذين اللذين ثم او و ف ب ل ك يا ايضا كل بعض غير بين عند مع حتي اذ اذا لان لكن كما مثل هوه ' +
    'the and of to in that for with a an is are was were be by on as it he she they we you i not but or'
  ).split(/\s+/),
);

const PREFIXES = ['وال', 'بال', 'كال', 'فال', 'ال', 'و', 'ف', 'ب', 'ك', 'ل'];
const SUFFIXES = ['هما', 'هم', 'هن', 'كما', 'نا', 'ها', 'ات', 'ون', 'ين', 'ان', 'ه', 'ي'];

/** بتر خفيف: بيشيل السوابق واللواحق الشائعة من غير ما يغيّر جذر الكلمة. */
export function stem(token: string): string {
  let out = token;
  for (const prefix of PREFIXES) {
    if (out.length - prefix.length >= 3 && out.startsWith(prefix)) {
      out = out.slice(prefix.length);
      break;
    }
  }
  for (const suffix of SUFFIXES) {
    if (out.length - suffix.length >= 3 && out.endsWith(suffix)) {
      out = out.slice(0, out.length - suffix.length);
      break;
    }
  }
  return out;
}

export function tokenize(text: string): string[] {
  const normalized = normalizeArabic(text);
  if (!normalized) return [];
  const out: string[] = [];
  for (const word of normalized.split(' ')) {
    if (word.length < 2 || STOPWORDS.has(word)) continue;
    out.push(stem(word));
  }
  return out;
}

/**
 * كلمات قريبة في المعنى، عشان البحث يلاقي «ذنبي» لما تكتب «خطيتي».
 * دي قايمة بحث مكتوبة بإيد، مش نص صلاة — والتطبيق بيعرض دايمًا نص الفقرة الأصلي.
 */
export const SYNONYMS: Record<string, string[]> = {
  خطي: ['ذنب', 'اثم', 'معصي'],
  ذنب: ['خطي', 'اثم'],
  اثم: ['خطي', 'ذنب'],
  رحم: ['حنان', 'عطف', 'رافه'],
  حنو: ['رحم', 'عطف'],
  خوف: ['رهب', 'خشي', 'خاش'],
  رهب: ['خوف', 'خشي'],
  فرح: ['بهج', 'سرور'],
  بهج: ['فرح', 'سرور'],
  حزن: ['كاب', 'ندم', 'بكا'],
  ندم: ['حزن', 'توب'],
  توب: ['ندم', 'رجو'],
  قوه: ['عز', 'جبر', 'قدر'],
  ضعف: ['وهن', 'عجز'],
  وهن: ['ضعف'],
  نور: ['ضياء', 'ضو'],
  ظلم: ['ظلام', 'عتم'],
  مجد: ['كرام', 'تمجي'],
  سلام: ['سكين', 'طمان'],
  شكر: ['حمد', 'امتن'],
  حمد: ['شكر', 'تسبي'],
  تسبيح: ['حمد', 'مجد'],
  خلص: ['نجا', 'فدا', 'خلاص'],
  نجا: ['خلص', 'فدا'],
  شفا: ['برا', 'صح'],
  حفظ: ['صان', 'حراس', 'نجي'],
  سمع: ['صغا', 'انصت'],
  طلب: ['سال', 'دعا', 'صرخ'],
  دعا: ['طلب', 'صرخ', 'ناد'],
  صرخ: ['دعا', 'ناد'],
  قلب: ['فؤاد', 'ضمي'],
  نفس: ['روح', 'ذات'],
  روح: ['نفس', 'روحاني'],
  عدو: ['شيط', 'خصم'],
  شيط: ['عدو', 'شرير'],
  ملك: ['ملكوت', 'سلطان'],
  ملكوت: ['ملك', 'سلطان'],
};

/**
 * شكل «فضفاض» للكلمة: بيشيل الألف الزايدة اللي بتتكتب أو ماتتكتبش في نفس
 * الكلمة، فـ«السماوات» و«السموات» و«الرحمن/الرحمان» تتقابل في البحث.
 * مش بيتحسب في وزن النتيجة زي الكلمة الأصلية، هو طريق تاني للوصول لنفس الفقرة.
 */
export function loose(token: string): string {
  if (token.length < 4) return token;
  return token.replace(/ا/g, '');
}

/** توسيع كلمة البحث بمرادفاتها. */
export function expand(token: string): string[] {
  const extra = SYNONYMS[token];
  return extra ? [token, ...extra] : [token];
}
