/**
 * الأرقام القبطية (الحسابية) — زي ما بتتكتب في المخطوطات: حروف بتتجمع
 * (٣٩ = ⲗⲑ)، والواحد بييجي بعد العشرة زي رسم المخطوط.
 */

const UNITS = ['ⲁ', 'ⲃ', 'ⲅ', 'ⲇ', 'ⲉ', 'ⲋ', 'ⲍ', 'ⲏ', 'ⲑ'] as const;
const TENS = ['ⲓ', 'ⲕ', 'ⲗ', 'ⲙ', 'ⲛ', 'ⲝ', 'ⲟ', 'ⲡ', 'ϥ'] as const;
const HUNDREDS = ['ⲣ', 'ⲥ', 'ⲧ', 'ⲩ', 'ⲫ', 'ⲭ', 'ⲯ', 'ⲱ', 'ϣ'] as const;

/**
 * يحوّل رقمًا من ١ إلى ٩٩٩ إلى حروف قبطية، وأي رقم برّه المدى يرجع null
 * عشان الشاشة ترجع للرقم العربي بدل ما تعرض حاجة غلط.
 */
export function toCopticNumeral(value: number): string | null {
  if (!Number.isInteger(value) || value < 1 || value > 999) return null;
  const hundreds = Math.floor(value / 100);
  const tens = Math.floor((value % 100) / 10);
  const units = value % 10;
  let out = '';
  if (hundreds > 0) out += HUNDREDS[hundreds - 1];
  if (tens > 0) out += TENS[tens - 1];
  if (units > 0) out += UNITS[units - 1];
  return out;
}
