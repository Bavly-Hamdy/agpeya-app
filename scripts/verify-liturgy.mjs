#!/usr/bin/env node
/**
 * فحص بيانات الطقس والتقويم القبطي ومحرّك اللحن.
 * بيتأكد إن:
 *  ١) التاريخ القبطي المحسوب على الجهاز مطابق لكل يوم في البيانات المسحوبة.
 *  ٢) كل يوم فيه قراءات، وكل اسم صوم/موسم/عيد/سفر ليه ترجمة عربية.
 *  ٣) محرّك اللحن بيرجّع النتيجة المتوقعة لتواريخ معروفة.
 *
 * التشغيل: node scripts/verify-liturgy.mjs
 */
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const lib = (name) => path.join(root, 'src/core/liturgy', name);

const { gregorianToCoptic } = await import(lib('coptic.ts'));
const { resolveTune } = await import(lib('tune.ts'));
const { FASTS, SEASONS, CELEBRATIONS, BOOKS, CYCLES, TUNE_LABELS, TUNE_RULES, formatReference } =
  await import(lib('labels.ts'));

const dataDir = path.join(root, 'src/core/liturgy/data');
const files = readdirSync(dataDir).filter((name) => name.endsWith('.json')).sort();

let failures = 0;
const fail = (message) => {
  failures += 1;
  console.log(`  FAIL ${message}`);
};

let dayCount = 0;
const unknownFasts = new Set();
const unknownSeasons = new Set();
const unknownCelebrations = new Set();
const unknownBooks = new Set();
const unknownCycles = new Set();
const tunes = new Map();
const knownGaps = [];

for (const file of files) {
  const days = JSON.parse(readFileSync(path.join(dataDir, file), 'utf8'));
  for (const day of days) {
    dayCount += 1;
    const [y, m, d] = day.d.split('-').map(Number);

    const coptic = gregorianToCoptic(y, m, d);
    if (coptic.year !== day.c[2] || coptic.month !== day.c[1] || coptic.day !== day.c[0]) {
      fail(
        `${day.d}: computed ${coptic.day}/${coptic.month}/${coptic.year} != data ${day.c[0]}/${day.c[1]}/${day.c[2]}`,
      );
    }

    const readingKeys = Object.keys(day.r);
    // المصدر مش بيوفّر قراءات أسبوع الآلام، فاليوم ده ثغرة معروفة مش خطأ عندنا.
    if (readingKeys.length === 0) {
      if (day.cy === 'holyWeek') knownGaps.push(day.d);
      else fail(`${day.d}: no readings`);
    }

    if (day.f && !FASTS[day.f]) unknownFasts.add(day.f);
    if (day.s && !SEASONS[day.s]) unknownSeasons.add(day.s);
    if (day.cy && !CYCLES[day.cy]) unknownCycles.add(day.cy);
    for (const [name] of day.ce) if (!CELEBRATIONS[name]) unknownCelebrations.add(name);

    for (const reference of Object.values(day.r)) {
      const arabic = formatReference(reference, 'ar');
      // لو فضل اسم سفر بالإنجليزي في النص العربي يبقى مش متغطي.
      if (/[A-Za-z]{3,}/.test(arabic)) unknownBooks.add(`${reference} -> ${arabic}`);
    }

    const weekday = new Date(`${day.d}T00:00:00`).getDay();
    const tune = resolveTune(day, weekday);
    if (!TUNE_LABELS[tune.tune]) fail(`${day.d}: tune label missing for ${tune.tune}`);
    if (!TUNE_RULES[tune.rule]) fail(`${day.d}: tune rule text missing for ${tune.rule}`);
    tunes.set(tune.tune, (tunes.get(tune.tune) ?? 0) + 1);
  }
}

for (const value of unknownFasts) fail(`unknown fast: ${value}`);
for (const value of unknownSeasons) fail(`unknown season: ${value}`);
for (const value of unknownCycles) fail(`unknown cycle: ${value}`);
for (const value of unknownCelebrations) fail(`unknown celebration: ${value}`);
for (const value of unknownBooks) fail(`untranslated book: ${value}`);

const all = new Map();
for (const file of files) {
  for (const day of JSON.parse(readFileSync(path.join(dataDir, file), 'utf8'))) all.set(day.d, day);
}

const expectations = [
  ['2026-04-05', 'palm', 'Palm Sunday'],
  ['2026-04-10', 'holyWeek', 'Good Friday'],
  ['2026-04-12', 'festal', 'Easter'],
  ['2026-02-02', 'fasting', 'Nineveh fast'],
  ['2026-03-04', 'fasting', 'a Wednesday of Great Lent'],
  ['2026-03-07', 'annual', 'a Saturday of Great Lent'],
  ['2026-12-11', 'kiahk', 'Kiahk'],
  ['2027-01-07', 'festal', 'Nativity'],
  ['2027-01-19', 'festal', 'Theophany'],
];

for (const [date, expected, why] of expectations) {
  const day = all.get(date);
  if (!day) {
    fail(`missing data for ${date} (${why})`);
    continue;
  }
  const tune = resolveTune(day, new Date(`${date}T00:00:00`).getDay());
  if (tune.tune !== expected) fail(`${date} (${why}): tune ${tune.tune}, expected ${expected}`);
}

console.log(`days checked: ${dayCount}`);
if (knownGaps.length) {
  console.log(`known source gap: ${knownGaps.length} Holy Week days have no readings in coptic.io (${knownGaps[0]} … ${knownGaps[knownGaps.length - 1]})`);
}
console.log('tune distribution:', Object.fromEntries([...tunes].sort()));
console.log(failures === 0 ? 'OK — all checks passed' : `${failures} failure(s)`);
process.exit(failures === 0 ? 0 : 1);
