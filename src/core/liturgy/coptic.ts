export interface CopticDate {
  year: number;
  /** ١ = توت … ١٣ = النسئ */
  month: number;
  day: number;
}

const DAY_MS = 86_400_000;

export const COPTIC_MONTHS: { ar: string; en: string }[] = [
  { ar: 'توت', en: 'Tout' },
  { ar: 'بابة', en: 'Baba' },
  { ar: 'هاتور', en: 'Hator' },
  { ar: 'كيهك', en: 'Kiahk' },
  { ar: 'طوبة', en: 'Toba' },
  { ar: 'أمشير', en: 'Amshir' },
  { ar: 'برمهات', en: 'Baramhat' },
  { ar: 'برمودة', en: 'Baramouda' },
  { ar: 'بشنس', en: 'Bashans' },
  { ar: 'بؤونة', en: 'Paona' },
  { ar: 'أبيب', en: 'Epep' },
  { ar: 'مسرى', en: 'Mesra' },
  { ar: 'النسئ', en: 'Nasie' },
];

function isGregorianLeap(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function daysSinceEpoch(year: number, month: number, day: number): number {
  return Math.floor(Date.UTC(year, month - 1, day) / DAY_MS);
}

/**
 * أول يوم في السنة القبطية (١ توت) بالتاريخ الميلادي.
 * ١ توت = ١١ سبتمبر، وبيبقى ١٢ سبتمبر في السنة اللي بعدها سنة كبيسة ميلادية
 * (زي ٢٠٢٣ اللي بدأت فيها سنة ١٧٤٠).
 */
export function copticYearStart(year: number): { year: number; month: number; day: number } {
  const gregorianYear = year + 283;
  return { year: gregorianYear, month: 9, day: isGregorianLeap(gregorianYear + 1) ? 12 : 11 };
}

/** عدد أيام السنة القبطية: ٣٦٥ أو ٣٦٦. */
export function copticYearLength(year: number): number {
  const start = copticYearStart(year);
  const next = copticYearStart(year + 1);
  return (
    daysSinceEpoch(next.year, next.month, next.day) -
    daysSinceEpoch(start.year, start.month, start.day)
  );
}

/** تحويل تاريخ ميلادي (بأرقامه المحلية) للتاريخ القبطي. */
export function gregorianToCoptic(year: number, month: number, day: number): CopticDate {
  const target = daysSinceEpoch(year, month, day);
  let copticYear = year - 283;
  let start = copticYearStart(copticYear);
  if (target < daysSinceEpoch(start.year, start.month, start.day)) {
    copticYear -= 1;
    start = copticYearStart(copticYear);
  }
  const offset = target - daysSinceEpoch(start.year, start.month, start.day);
  return {
    year: copticYear,
    month: Math.floor(offset / 30) + 1,
    day: (offset % 30) + 1,
  };
}
