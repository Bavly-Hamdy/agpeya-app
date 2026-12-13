#!/usr/bin/env node
/**
 * يبني فهرس المزامير: رقم المزمور ← الأقسام اللي فيها المزمور ده في الأجبية.
 *
 * الغرض: «آية اليوم» لازم تلاقي مزمور اليوم داخل نصوص الأجبية من غير ما تفتح
 * الثمان ساعات كلها على الشاشة الرئيسية. الفهرس ملف صغير (بضعة كيلوبايت)
 * بيتولّد من ملفات الساعات نفسها، فمفيش نص جديد ومفيش مصدر تاني.
 *
 * التشغيل: node scripts/build-psalm-index.mjs
 * التحقق: node scripts/verify-features.mjs (بيتأكد إن الفهرس مطابق للساعات)
 */
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const hoursDir = path.join(root, 'src/core/agpeya/hours');
const outFile = path.join(root, 'src/core/agpeya/psalmIndex.json');

/** ترتيب الأجبية نفسه، فالنتيجة ثابتة مهما تغيّر ترتيب الملفات على القرص. */
const HOUR_ORDER = ['prime', 'terce', 'sext', 'none', 'vespers', 'compline', 'veil', 'midnight1', 'midnight2', 'midnight3'];

const psalms = {};
let sections = 0;
for (const hourId of HOUR_ORDER) {
  const data = JSON.parse(readFileSync(path.join(hoursDir, `${hourId}.json`), 'utf8'));
  const hour = data.hours[0];
  hour.sections.forEach((section, sectionIndex) => {
    if (typeof section.psalmNumber !== 'number') return;
    sections += 1;
    const key = String(section.psalmNumber);
    (psalms[key] ??= []).push({ hourId, sectionIndex, sectionId: section.id });
  });
}

const index = {
  generatedAt: new Date().toISOString().slice(0, 10),
  source: 'src/core/agpeya/hours/*.json',
  sectionCount: sections,
  psalmCount: Object.keys(psalms).length,
  psalms,
};

writeFileSync(outFile, `${JSON.stringify(index)}\n`);
console.log(`wrote ${outFile}: ${index.psalmCount} psalms in ${sections} sections`);
