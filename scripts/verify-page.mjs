#!/usr/bin/env node
/**
 * تسجيل صفحة مطبوعة كمرجع تحقق لساعة.
 *
 *   node scripts/verify-page.mjs --hour midnight --page 12 \
 *     --photo ~/Downloads/page12.jpg --sections 28,29 --status page-verified
 *
 * بيحوّل الصورة لـ docs/evidence/ وبيحدّث src/core/agpeya/provenance.json،
 * وصفحة «عن النصوص» بتقرأ الملف ده وبتعرض الحالة من غير أي تعديل يدوي.
 */
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const arg = (name, fallback = null) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};

const hourId = arg('hour');
const page = arg('page');
const photo = arg('photo');
const sections = (arg('sections', '') || '').split(',').map((v) => v.trim()).filter(Boolean).map(Number);
const status = arg('status', 'page-verified');
const date = arg('date', new Date().toISOString().slice(0, 10));

if (!hourId || !photo) {
  console.error('usage: node scripts/verify-page.mjs --hour <id> --photo <file> [--page N] [--sections 1,2] [--status page-verified|page-verified-partial] [--date YYYY-MM-DD]');
  process.exit(1);
}

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const provenancePath = path.join(root, 'src/core/agpeya/provenance.json');
const data = JSON.parse(fs.readFileSync(provenancePath, 'utf8'));
const record = data.hours[hourId];
if (!record) {
  console.error(`unknown hour: ${hourId} (have: ${Object.keys(data.hours).join(', ')})`);
  process.exit(1);
}

const evidenceDir = path.join(root, 'docs/evidence');
fs.mkdirSync(evidenceDir, { recursive: true });
const ext = path.extname(photo) || '.jpg';
const target = path.join(evidenceDir, `${hourId}-page${page ?? 'x'}${ext}`);
fs.copyFileSync(photo, target);

record.status = status;
record.page = page ? Number(page) : null;
record.checkedAt = date;
record.evidence = Array.from(new Set([...(record.evidence ?? []), path.relative(root, target)]));
record.sectionsVerified = sections.length ? sections : record.sectionsVerified;
record.source = { name: 'الطبعة المطبوعة (صفحة مصوّرة)', edition: 'صفحة من نسخة المستخدم المطبوعة', url: null };
record.note = {
  ar: `اتقارنت ${sections.length ? `الأقسام ${sections.join('، ')}` : 'الساعة'} بصفحة مطبوعة${page ? ` رقم ${page}` : ''} بتاريخ ${date}.`,
  en: `Compared against a photographed printed page${page ? ` (page ${page})` : ''} on ${date}.`,
};

fs.writeFileSync(provenancePath, JSON.stringify(data, null, 2) + '\n');
console.log(JSON.stringify(record, null, 2));
