#!/usr/bin/env node
/**
 * فحص مميزات الدفعة التانية على مستوى المنطق، من غير متصفح.
 *
 * بيبني ملفات `src/core/today/*` كوحدة ESM في /tmp، وبعدين بيتأكد من:
 *  ١) فهرس المزامير مطابق لملفات الساعات (مفيش رقم مزمور مخترع ولا قسم غلط).
 *  ٢) آية اليوم ثابتة: نفس التاريخ = نفس الآية، في أي ساعة من اليوم.
 *  ٣) كل آية مختارة بترجّع قسم موجود فعلًا ورقم مزمور مطابق للمرجع اللي جه منه.
 *  ٤) العدّاد (الصوم/العيد الجاي) بيطابق تواريخ معروفة في التقويم القبطي.
 *
 * التشغيل: node scripts/verify-features.mjs
 */
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'vite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = '/tmp/agpeya-core-verify';

let failures = 0;
function check(name, ok, detail = '') {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures += 1;
}

const HOUR_ORDER = ['prime', 'terce', 'sext', 'none', 'vespers', 'compline', 'veil', 'midnight1', 'midnight2', 'midnight3'];
const hours = new Map();
for (const id of HOUR_ORDER) {
  const data = JSON.parse(readFileSync(path.join(root, 'src/core/agpeya/hours', `${id}.json`), 'utf8'));
  hours.set(id, data.hours[0]);
}

// ---------- ١) فهرس المزامير ----------
const index = JSON.parse(readFileSync(path.join(root, 'src/core/agpeya/psalmIndex.json'), 'utf8'));
let indexOk = true;
let indexed = 0;
for (const [number, entries] of Object.entries(index.psalms)) {
  for (const entry of entries) {
    indexed += 1;
    const hour = hours.get(entry.hourId);
    const section = hour?.sections[entry.sectionIndex];
    if (!section || section.psalmNumber !== Number(number) || section.id !== entry.sectionId) {
      indexOk = false;
      console.log(`     stale index entry: psalm ${number} -> ${entry.hourId}[${entry.sectionIndex}]`);
    }
  }
}
const actualSections = [...hours.values()].reduce(
  (total, hour) => total + hour.sections.filter((section) => typeof section.psalmNumber === 'number').length,
  0,
);
check('psalm index matches the hour files', indexOk && indexed === actualSections, `${indexed} entries, ${actualSections} psalm sections`);

// ---------- بناء الوحدة ----------
await build({
  configFile: false,
  logLevel: 'silent',
  build: {
    outDir,
    emptyOutDir: true,
    lib: {
      entry: {
        verse: 'src/core/today/verse.ts',
        upcoming: 'src/core/today/upcoming.ts',
        share: 'src/platform/share.ts',
        favorites: 'src/core/favorites/store.ts',
      },
      formats: ['es'],
    },
    minify: false,
  },
});
function formatNumberAr(value) {
  return String(value).replace(/[0-9]/g, (digit) => '٠١٢٣٤٥٦٧٨٩'[Number(digit)]);
}

const load = (file) => import(pathToFileURL(path.join(outDir, file)).href);
const { resolveDailyVerse, verseText, verseHash, shorten, psalmReference } = await load('verse.js');
const { nextObservances, paramounLength } = await load('upcoming.js');
const yearFile = (year) => readdirSync(outDir).find((file) => file.startsWith(`${year}-`) && file.endsWith('.js'));
const days2026 = (await load(yearFile(2026))).default;
const days2027 = (await load(yearFile(2027))).default;

// ---------- ٢ و٣) آية اليوم ----------
const counts = { verse: 0, 'no-psalm': 0, 'not-in-corpus': 0, 'no-day': 0 };
let verseOk = true;
let determinismOk = true;
const detail = [];
for (let month = 1; month <= 12; month += 1) {
  const dayCount = new Date(2026, month, 0).getDate();
  for (let day = 1; day <= dayCount; day += 1) {
    const result = await resolveDailyVerse(new Date(2026, month - 1, day, 12, 0, 0));
    counts[result.status] += 1;
    if (result.status !== 'verse') continue;
    const { verse } = result;
    const section = hours.get(verse.hourId)?.sections[verse.sectionIndex];
    const numbers = [...verse.readingReference.matchAll(/(?:Psalms?|Psalm)\s*(\d+)/gi)].map((m) => Number(m[1]));
    if (!section || section.psalmNumber !== verse.psalmNumber || !numbers.includes(verse.psalmNumber)) {
      verseOk = false;
      detail.push(`${verse.dateISO}: ${verse.psalmNumber} not in ${verse.hourId}[${verse.sectionIndex}]`);
    }
    if (!verse.ar || verse.ar.trim().length === 0) {
      verseOk = false;
      detail.push(`${verse.dateISO}: empty arabic line`);
    }
    if (verse.en !== null && verse.en.trim().length === 0) {
      verseOk = false;
      detail.push(`${verse.dateISO}: empty english string`);
    }
    const later = await resolveDailyVerse(new Date(2026, month - 1, day, 23, 45, 0));
    if (later.status !== 'verse' || later.verse.ar !== verse.ar) {
      determinismOk = false;
      detail.push(`${verse.dateISO}: changed between morning and night`);
    }
  }
}
check('every verse points at a real section of the day psalm', verseOk, detail.slice(0, 3).join(' | '));
check('the verse is the same all day for a given date', determinismOk);
const covered = counts.verse;
check(
  'coverage of 2026 psalmody',
  covered > 0,
  `${covered}/365 days have a verse; ${counts['not-in-corpus']} days the psalm is not in this edition; ${counts['no-psalm']} days without a psalm slot`,
);

// كل آية لازم تفتح على قسم صحيح في القارئ
const sample = await resolveDailyVerse(new Date(2026, 11, 11, 9, 0, 0));
const hashMatch = sample.status === 'verse' ? /^#\/hour\/([a-z]+)\/(\d+)$/.exec(verseHash(sample.verse)) : null;
check('verse link opens the right hour and section', Boolean(hashMatch) && hashMatch[1] === sample.verse.hourId && Number(hashMatch[2]) === sample.verse.sectionIndex + 1, hashMatch?.[0] ?? 'no link');
check('notification text is shortened on a word boundary', shorten(sample.verse.ar, 60).length <= 61 && shorten('abc def ghi', 100) === 'abc def ghi');
const englishText = sample.status === 'verse' ? verseText(sample.verse, 'en') : null;
check('english mode shows an english line', Boolean(englishText?.text) && !englishText.missingEnglish, englishText?.text.slice(0, 40) ?? '');

// ---------- ٤) العدّاد ----------
const two = [...days2026, ...days2027];
const known = [
  // [اليوم، تاريخ العيد المتوقع، اسم العيد] — تواريخ معروفة في التقويم القبطي
  ['2026-01-01', '2026-01-07', 'عيد الميلاد'],
  // 2026-04-07 عيد البشارة بيقع جوه أسبوع الآلام، فبيتقال ٧ أبريل مش ٢٥ مارس.
  ['2026-04-06', '2026-04-07', 'عيد البشارة'],
  ['2026-12-11', '2027-01-07', 'عيد الميلاد'],
];
for (const [today, expected, name] of known) {
  const result = nextObservances(today, two);
  const ok = result.feast?.dateISO === expected && result.feast.names.some((entry) => entry.ar === name);
  check(`next feast after ${today}`, ok, `${result.feast?.dateISO ?? 'none'} ${result.feast?.names.map((entry) => entry.ar).join('+') ?? ''} (expected ${expected} ${name})`);
}
// القيامة ٢٠٢٦ = ١٢ أبريل في بيانات coptic.io؛ بنتأكد إنها العيد الجاي بعد أسبوع الآلام.
const afterHolyWeek = nextObservances('2026-04-11', two);
check(
  'next feast after Holy Saturday 2026 is Easter on 2026-04-12',
  afterHolyWeek.feast?.dateISO === '2026-04-12' && afterHolyWeek.feast.names.some((entry) => entry.ar === 'عيد القيامة'),
  `${afterHolyWeek.feast?.dateISO ?? 'none'} ${afterHolyWeek.feast?.names.map((entry) => entry.ar).join('+') ?? ''}`,
);
const adventStart = nextObservances('2026-11-24', two);
check('next fast before Advent starts is Advent', adventStart.fast?.dateISO === '2026-11-25' && adventStart.fast.names[0].ar === 'صوم الميلاد', `${adventStart.fast?.dateISO} ${adventStart.fast?.names[0].ar}`);
const insideAdvent = nextObservances('2026-12-11', two);
check(
  'inside a fast the counter points at the next fast, not the one we are in',
  Boolean(insideAdvent.fast) && insideAdvent.fast.names[0].ar !== 'صوم الميلاد',
  `${insideAdvent.fast?.dateISO} ${insideAdvent.fast?.names[0].ar}`,
);
const weekly = nextObservances('2026-06-03', two); // الأربع
check('weekly fasts are not the seasonal counter', weekly.fast?.names[0].ar !== 'صوم الأربعاء', `${weekly.fast?.names[0].ar}`);


// ---------- البرامون: الطول بيتحسب من يوم العيد نفسه ----------
check('paramoun before a Tuesday feast is one day', paramounLength('2027-01-19') === 1, String(paramounLength('2027-01-19')));
check('paramoun before a Sunday feast is two days', paramounLength('2029-01-07') === 2, String(paramounLength('2029-01-07')));
check('paramoun before a Monday feast is three days', paramounLength('2026-01-19') === 3, String(paramounLength('2026-01-19')));
const epiphany2027 = nextObservances('2026-12-11', two);
check(
  'next fast on 2026-12-11 is the Theophany paramoun on 2027-01-18, 38 days away',
  epiphany2027.fast?.dateISO === '2027-01-18' && epiphany2027.fast.daysAway === 38 && epiphany2027.fast.names[0].ar === 'برامون الغطاس',
  `${epiphany2027.fast?.dateISO} +${epiphany2027.fast?.daysAway} ${epiphany2027.fast?.names[0].ar}`,
);
check(
  'the data horizon is the last day loaded, not the day the search stopped',
  epiphany2027.horizonEnd === '2027-12-31',
  String(epiphany2027.horizonEnd),
);
const insideParamoun = nextObservances('2027-01-17', two);
check(
  'inside the paramoun the counter moves on to the next fast',
  Boolean(insideParamoun.fast) && insideParamoun.fast.names[0].ar !== 'برامون الغطاس',
  `${insideParamoun.fast?.dateISO} ${insideParamoun.fast?.names[0].ar}`,
);

// ---------- مرجع السطر: المزمور اللي السطر مطبوع فيه ----------
let refOk = true;
const refSample = [];
for (let month = 1; month <= 12; month += 1) {
  const dayCount = new Date(2026, month, 0).getDate();
  for (let day = 1; day <= dayCount; day += 1) {
    const iso = `2026-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const result = await resolveDailyVerse(new Date(`${iso}T09:00:00`));
    if (result.status !== 'verse') continue;
    const ar = psalmReference(result.verse, 'ar');
    const en = psalmReference(result.verse, 'en');
    if (ar !== `مزمور ${formatNumberAr(result.verse.psalmNumber)}` || en !== `Psalm ${result.verse.psalmNumber}`) {
      refOk = false;
      if (refSample.length < 4) refSample.push(`${iso}: ${ar} / ${en}`);
    }
  }
}
check('every verse reference names the psalm the line is printed in', refOk, refSample.join(' | '));

// ---------- سطر مراجع يوم مفيش فيه آية: اسم السفر مرة واحدة ----------
const { referencesLine } = await load('verse.js');
const toArabicDigits = (value) => String(value).replace(/[0-9]/g, (digit) => '٠١٢٣٤٥٦٧٨٩'[Number(digit)]);
const gapDays = [];
for (let month = 1; month <= 12; month += 1) {
  const dayCount = new Date(2026, month, 0).getDate();
  for (let day = 1; day <= dayCount; day += 1) {
    const iso = `2026-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const result = await resolveDailyVerse(new Date(`${iso}T09:00:00`));
    if (result.status === 'not-in-corpus' && result.refs.length > 0) gapDays.push({ iso, refs: result.refs });
  }
}
let lineOk = true;
const lineProblems = [];
for (const entry of gapDays) {
  const ar = referencesLine(entry.refs, 'ar');
  const en = referencesLine(entry.refs, 'en');
  const psalmOnly = entry.refs.every((item) => /^Psalm/i.test(item.reference.trim()));
  const bookLabels = (ar.match(/مزامير/g) ?? []).length;
  const numbers = [];
  for (const item of entry.refs) {
    for (const match of item.reference.matchAll(/(?:Psalms?|Psalm)\s*(\d+)/gi)) numbers.push(match[1]);
  }
  const missing = numbers.filter((number) => !ar.includes(toArabicDigits(number)));
  const badSeparator = /[;]/.test(ar) || /[,]/.test(ar) || /[;]/.test(en) || /،/.test(en);
  const emptyLine = ar.trim().length === 0 || en.trim().length === 0;
  if ((psalmOnly && bookLabels !== 1) || missing.length > 0 || badSeparator || emptyLine) {
    lineOk = false;
    if (lineProblems.length < 4) lineProblems.push(`${entry.iso}: ${ar} | missing=${missing.join(',')}`);
  }
}
check(
  'a no-verse day lists the book once and keeps every part',
  lineOk,
  `${gapDays.length} days checked${lineProblems.length ? ` — ${lineProblems.join(' | ')}` : ''}`,
);
for (const iso of ['2026-01-08', '2026-02-01', '2026-02-04', '2026-02-10']) {
  const entry = gapDays.find((item) => item.iso === iso);
  if (!entry) continue;
  console.log(`     ${iso}  ar: ${referencesLine(entry.refs, 'ar')}`);
  console.log(`     ${iso}  en: ${referencesLine(entry.refs, 'en')}`);
}

// ---------- صورة المشاركة: النص بيتصغّر بدل ما يخرج بره الإطار ----------
const { layoutVerse } = await load('share.js');
const region = { maxWidth: 1080 - 220, regionHeight: 1120 - 70 - 250 };
/** قياس تقديري: متوسط عرض الحرف نص حجم الخط، زي ما بيحصل في أميري وEB Garamond. */
const fakeMeasure = (text, font) => text.length * Number.parseInt(font, 10) * 0.5;
const shortLine = 'سبحوا الرب أيها الفتيان، سبحوا اسم الرب. ليكن اسم الرب مباركا من الآن وإلى الأبد.';
const shortLayout = layoutVerse({ text: shortLine, language: 'ar', ...region, measure: fakeMeasure });
check(
  'a normal verse keeps the largest size and is not truncated',
  shortLayout.fontSize === 62 && shortLayout.truncated === false && shortLayout.lines.length * shortLayout.lineHeight <= region.regionHeight,
  `${shortLayout.fontSize}px, ${shortLayout.lines.length} lines`,
);

const longArabic = `${shortLine} `.repeat(12).trim();
const longLayout = layoutVerse({ text: longArabic, language: 'ar', ...region, measure: fakeMeasure });
check(
  'a very long Arabic line shrinks or truncates instead of overflowing',
  longLayout.lines.length * longLayout.lineHeight <= region.regionHeight && longLayout.lines.length > 0,
  `${longLayout.fontSize}px, ${longLayout.lines.length} lines, truncated=${longLayout.truncated}`,
);
check(
  'a truncated block ends with an ellipsis',
  longLayout.truncated === false || longLayout.lines[longLayout.lines.length - 1].endsWith('…'),
  longLayout.lines[longLayout.lines.length - 1]?.slice(-12) ?? '',
);
const longEnglish = `${'The Lord is my shepherd, I shall not want. '.repeat(14)}`.trim();
const englishLayout = layoutVerse({ text: longEnglish, language: 'en', ...region, measure: fakeMeasure });
check(
  'the English block fits too',
  englishLayout.lines.length * englishLayout.lineHeight <= region.regionHeight,
  `${englishLayout.fontSize}px, ${englishLayout.lines.length} lines`,
);
const oneWord = 'كلمةطويلةجداجداجداجداجداجداجداجداجداجداجداجداجداجدا';
const wordLayout = layoutVerse({ text: oneWord, language: 'ar', maxWidth: 120, regionHeight: region.regionHeight, measure: fakeMeasure });
check(
  'a single over-wide word is broken instead of running out of the frame',
  wordLayout.lines.every((line) => fakeMeasure(line, `${wordLayout.fontSize}px x`) <= 120),
  `${wordLayout.lines.length} chunks`,
);

// ---------- المفضلة: السقف مابيقصّش حاجة بصمت ----------
const { FavoritesStore, MAX_FAVORITES } = await load('favorites.js');
const memory = new Map();
const store = new FavoritesStore({
  getItem: async (key) => memory.get(key) ?? null,
  setItem: async (key, value) => {
    memory.set(key, value);
  },
});
await store.hydrate();
let added = 0;
for (let index = 0; index < MAX_FAVORITES; index += 1) {
  const result = store.add({
    hourId: 'prime',
    sectionIndex: index,
    paragraphIndex: 0,
    ar: `سطر ${index}`,
    en: null,
    sectionTitle: { ar: 'قسم', en: null },
  });
  if (result === 'added') added += 1;
}
const overflow = store.add({
  hourId: 'prime',
  sectionIndex: MAX_FAVORITES + 1,
  paragraphIndex: 0,
  ar: 'سطر زيادة',
  en: null,
  sectionTitle: { ar: 'قسم', en: null },
});
const oldest = store.getState()[store.getState().length - 1];
check(
  'the favourites cap refuses the 501st line and keeps what is saved',
  added === MAX_FAVORITES && overflow === 'full' && store.getState().length === MAX_FAVORITES && oldest?.ar === 'سطر 0',
  `${added} added, overflow=${overflow}, kept ${store.getState().length}, oldest=${oldest?.ar}`,
);
check(
  'saving the same line twice reports it as already saved',
  store.add({ hourId: 'prime', sectionIndex: 0, paragraphIndex: 0, ar: 'سطر 0', en: null, sectionTitle: { ar: 'قسم', en: null } }) === 'exists',
);

console.log(failures === 0 ? '\nall feature checks passed' : `\n${failures} check(s) failed`);
process.exit(failures === 0 ? 0 : 1);
