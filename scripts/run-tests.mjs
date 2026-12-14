/**
 * اختبارات الوحدة للمنطق النقي: مواعيد الساعات، تطبيع البحث، ومنطق خطة الورد.
 * بتشتغل بـ node مباشرة: بتحوّل ملفات TypeScript بـ esbuild لمجلد مؤقت،
 * وبعدين بتستوردها وتختبرها. مفيش مكتبة اختبار خارجية.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const out = fs.mkdtempSync(path.join(os.tmpdir(), 'agpeya-tests-'));
const entries = {
  clock: 'src/core/agpeya/clock.ts',
  normalize: 'src/core/search/normalize.ts',
  plan: 'src/core/plan/plan.ts',
  highlight: 'src/core/search/highlight.ts',
  cert: 'src/core/integrity/cert.ts',
  notes: 'src/core/marks/exportNotes.ts',
  heading: 'src/core/settings/headingScale.ts',
  weekly: 'src/core/plan/weekly.ts',
  yearly: 'src/core/plan/yearly.ts',
  markfilter: 'src/core/marks/filter.ts',
  backup: 'src/core/backup/backup.ts',
  psalms: 'src/core/psalms/plan.ts',
  favhours: 'src/core/prayers/order.ts',
  memorize: 'src/core/memorize/schedule.ts',
  daytext: 'src/core/dayread/exportText.ts',
  fasts: 'src/core/fasts/progress.ts',
  fastMonth: 'src/core/fasts/month.ts',
  fastYear: 'src/core/fasts/year.ts',
  fastLog: 'src/core/fasts/log.ts',
  fastExport: 'src/core/fasts/exportLog.ts',
  readTime: 'src/core/reading/timeEstimate.ts',
  fastBackup: 'src/core/fasts/backupLog.ts',
  fastGoal: 'src/core/fasts/goal.ts',
  imagePdf: 'src/core/pdf/imagePdf.ts',
  logPage: 'src/core/fasts/logPage.ts',
  prayerTimer: 'src/core/reading/prayerTimer.ts',
  currentHour: 'src/core/agpeya/currentHour.ts',
  agpeyaIndex: 'src/core/agpeya/index.ts',
  syncMerge: 'src/core/sync/merge.ts',
  syncRecords: 'src/core/sync/records.ts',
  syncFirestore: 'src/core/sync/firestore.ts',
  syncOnce: 'src/core/sync/sync.ts',
  syncMeta: 'src/core/sync/meta.ts',
  syncService: 'src/core/sync/service.ts',
  syncTrigger: 'src/core/sync/trigger.ts',
  syncReload: 'src/core/sync/reload.ts',
  syncSignal: 'src/core/sync/changeSignal.ts',
  marksStore: 'src/core/marks/store.ts',
};

for (const [name, file] of Object.entries(entries)) {
  execFileSync('npx', ['esbuild', file, '--format=esm', '--bundle', `--outfile=${path.join(out, name + '.mjs')}`, '--log-level=error'], { stdio: 'inherit' });
}

const clock = await import(path.join(out, 'clock.mjs'));
const normalize = await import(path.join(out, 'normalize.mjs'));
const plan = await import(path.join(out, 'plan.mjs'));
const highlight = await import(path.join(out, 'highlight.mjs'));
const cert = await import(path.join(out, 'cert.mjs'));
const notes = await import(path.join(out, 'notes.mjs'));
const heading = await import(path.join(out, 'heading.mjs'));
const weekly = await import(path.join(out, 'weekly.mjs'));
const yearly = await import(path.join(out, 'yearly.mjs'));
const markfilter = await import(path.join(out, 'markfilter.mjs'));
const backup = await import(path.join(out, 'backup.mjs'));
const psalms = await import(path.join(out, 'psalms.mjs'));
const favhours = await import(path.join(out, 'favhours.mjs'));
const memorize = await import(path.join(out, 'memorize.mjs'));
const daytext = await import(path.join(out, 'daytext.mjs'));
const fasts = await import(path.join(out, 'fasts.mjs'));
const fastMonth = await import(path.join(out, 'fastMonth.mjs'));
const fastYear = await import(path.join(out, 'fastYear.mjs'));
const fastLog = await import(path.join(out, 'fastLog.mjs'));
const fastExport = await import(path.join(out, 'fastExport.mjs'));
const readTime = await import(path.join(out, 'readTime.mjs'));
const fastBackup = await import(path.join(out, 'fastBackup.mjs'));
const fastGoal = await import(path.join(out, 'fastGoal.mjs'));
const imagePdf = await import(path.join(out, 'imagePdf.mjs'));
const logPage = await import(path.join(out, 'logPage.mjs'));
const prayerTimer = await import(path.join(out, 'prayerTimer.mjs'));
const currentHour = await import(path.join(out, 'currentHour.mjs'));
const agpeyaIndex = await import(path.join(out, 'agpeyaIndex.mjs'));
const syncMerge = await import(path.join(out, 'syncMerge.mjs'));
const syncRecords = await import(path.join(out, 'syncRecords.mjs'));
const syncFirestore = await import(path.join(out, 'syncFirestore.mjs'));
const syncOnce = await import(path.join(out, 'syncOnce.mjs'));
const syncMeta = await import(path.join(out, 'syncMeta.mjs'));
const syncService = await import(path.join(out, 'syncService.mjs'));
const syncTrigger = await import(path.join(out, 'syncTrigger.mjs'));
const syncReload = await import(path.join(out, 'syncReload.mjs'));
const syncSignal = await import(path.join(out, 'syncSignal.mjs'));
const marksStore = await import(path.join(out, 'marksStore.mjs'));

let passed = 0;
const failures = [];
const pending = [];
function test(name, fn) {
  try {
    const result = fn();
    if (result && typeof result.then === 'function') {
      // الاختبار غير المتزامن بيستنى فعلاً: قبل كده كان بيتحسب ناجح وهو لسه شغّال.
      pending.push(result.then(
        () => { passed += 1; },
        (error) => { failures.push(name + ': ' + error.message); },
      ));
      return;
    }
    passed += 1;
  } catch (error) {
    failures.push(name + ': ' + error.message);
  }
}

test('clockMinutes 6:00 ص = 360', () => assert.equal(clock.clockMinutes({ ar: '٦:٠٠ ص', en: '6:00 AM' }), 360));
test('12:00 ص = 0', () => assert.equal(clock.clockMinutes({ ar: '١٢:٠٠ ص', en: '12:00 AM' }), 0));
test('12:00 م = 720', () => assert.equal(clock.clockMinutes({ ar: '١٢:٠٠ م', en: '12:00 PM' }), 720));
test('9:00 م = 1260', () => assert.equal(clock.clockMinutes({ ar: '٩:٠٠ م', en: '9:00 PM' }), 1260));
test('نص فاضي = null', () => assert.equal(clock.clockMinutes({ ar: '', en: null }), null));
test('nowMinutes 3:45 = 225', () => assert.equal(clock.nowMinutes(new Date(2026, 0, 1, 3, 45)), 225));

test('التشكيل بيتشال', () => assert.equal(normalize.normalizeArabic('الرَّحْمَة'), 'الرحمه'));
test('الهمزات بتتوحد', () => assert.equal(normalize.normalizeArabic('أبانا إلهنا آمن'), 'ابانا الهنا امن'));
test('ألف مقصورة = ياء', () => assert.equal(normalize.normalizeArabic('هدى'), 'هدي'));
test('تاء مربوطة = هاء', () => assert.equal(normalize.normalizeArabic('توبة'), 'توبه'));
test('الشدّة بتتشال', () => assert.ok(!normalize.normalizeArabic('مجّد').includes('ّ')));
test('الترقيم بيتحول مسافة', () => assert.equal(normalize.normalizeArabic('يا رب، ارحمنا.'), 'يا رب ارحمنا'));
test('الشكل الفضفاض بيشيل كل ألف زايدة', () => assert.equal(normalize.loose('السماوات'), normalize.loose('السموات')));
test('الشكل الفضفاض بيسيب القصير', () => assert.equal(normalize.loose('ابا'), 'ابا'));
test('المرادفات بتتوسع', () => assert.ok(normalize.expand('خطي').includes('ذنب')));
test('كلمة بدون مرادفات ترجع نفسها', () => assert.deepEqual(normalize.expand('صليب'), ['صليب']));
test('البتر بيشيل «ال» واللاحقة', () => assert.equal(normalize.stem('الرحمه'), 'رحم'));
test('الكلمات الوظيفية بتتشال', () => assert.equal(normalize.tokenize('من في على').length, 0));
test('أبانا الذي في السماوات', () => assert.deepEqual(normalize.tokenize('أبانا الذي في السماوات'), ['ابا', 'سماو']));

test('5 دقايق = مزمور وإنجيل بس', () => {
  assert.deepEqual(plan.pickSections({ id: 'prime', sectionCount: 12, psalmAndGospel: [1, 2, 3, 4, 5] }, 5, undefined), [1, 2, 3, 4]);
});
test('10 دقايق = عدد أقسام محسوب', () => {
  assert.equal(plan.pickSections({ id: 'prime', sectionCount: 20, psalmAndGospel: [1, 2] }, 10, undefined).length, plan.sectionsForMinutes(10));
});
test('sectionsForMinutes مابيرجعش صفر', () => assert.ok(plan.sectionsForMinutes(0) >= 1));
test('توزيع الأيام بيحترم العدد', () => assert.equal(plan.suggestWeekdays([0, 0, 3], 3).length, 3));
test('مفيش يوم مكرر', () => {
  const days = plan.suggestWeekdays([1, 1, 1], 4);
  assert.equal(new Set(days).size, days.length);
});
test('markDone بيعلّم ويسجل', () => {
  const state = { settings: plan.DEFAULT_PLAN_SETTINGS, week: [{ date: '2026-12-13', hourId: 'prime', sectionIndexes: [0, 1], minutes: 10, done: false, mode: 'full' }], log: [] };
  const next = plan.markDone(state, '2026-12-13');
  assert.equal(next.week[0].done, true);
  assert.equal(next.log.length, 1);
});
test('settleWeek بينقل الفايت للسجل', () => {
  const state = { settings: plan.DEFAULT_PLAN_SETTINGS, week: [{ date: '2026-12-10', hourId: 'prime', sectionIndexes: [0], minutes: 10, done: false, mode: 'full' }], log: [] };
  const next = plan.settleWeek(state, new Date(2026, 11, 13));
  assert.equal(next.week.length, 0);
  assert.equal(next.log.length, 1);
});
test('settleWeek مابيلمسش النهاردة', () => {
  const state = { settings: plan.DEFAULT_PLAN_SETTINGS, week: [{ date: '2026-12-13', hourId: 'prime', sectionIndexes: [0], minutes: 10, done: false, mode: 'full' }], log: [] };
  assert.equal(plan.settleWeek(state, new Date(2026, 11, 13)).week.length, 1);
});

test('التظليل بيلاقي الكلمة مهما كانت كتابتها', () => {
  const parts = highlight.highlightParts('يَا رَبُّ ارْحَمْنِي', 'ارحم');
  assert.equal(parts.filter((p) => p.hit).length, 1);
});
test('التظليل بيحافظ على النص كما هو', () => {
  const text = 'الرَّحْمَةُ وَالسَّلَامُ';
  assert.equal(highlight.highlightParts(text, 'الرحمة').map((p) => p.text).join(''), text);
});
test('التظليل مابيلمسش حاجة لو الاستعلام فاضي', () => {
  assert.deepEqual(highlight.highlightParts('نص', ' '), [{ text: 'نص', hit: false }]);
});

test('التوقيع المتوقع بيتقبل بأي حالة حروف', () => {
  assert.equal(cert.isExpectedCertificate(cert.RELEASE_CERT_SHA256.toUpperCase()), true);
  assert.equal(cert.isExpectedCertificate('  ' + cert.RELEASE_CERT_SHA256 + '  '), true);
});
test('توقيع تاني بيترفض', () => {
  assert.equal(cert.isExpectedCertificate('00'.repeat(32)), false);
  assert.equal(cert.isExpectedCertificate(''), false);
  assert.equal(cert.isExpectedCertificate(null), false);
});

test('تصدير الملاحظات بيطلّع الملاحظات بس وبترتيب السواعي', () => {
  const mark = (id, hourId, sectionIndex, paragraphIndex, note) => ({
    id, hourId, sectionIndex, paragraphIndex, lang: 'ar', start: 0, end: 3,
    quote: 'اقتباس ' + id, note, sectionTitle: { ar: 'قسم ' + sectionIndex, en: 'section' },
    savedAt: '2026-12-01T00:00:00.000Z', updatedAt: '2026-12-02T00:00:00.000Z',
  });
  const text = notes.notesToText(
    [mark('b', 'vespers', 1, 0, 'ملاحظة ب'), mark('a', 'prime', 2, 0, null), mark('c', 'prime', 0, 0, 'ملاحظة ج')],
    { language: 'ar', hourName: (id) => (id === 'prime' ? 'باكر' : 'الغروب'), today: '2026-12-13' },
  );
  assert.ok(text.indexOf('ملاحظة ج') < text.indexOf('ملاحظة ب'));
  assert.equal(text.includes('اقتباس a'), false);
  assert.ok(text.includes('عدد الملاحظات: 2'));
  assert.ok(text.includes('ساعة باكر'));
});
test('حجم العناوين بيتحصر في المدى', () => {
  assert.equal(heading.headingMultiplier(0), 0.9);
  assert.equal(heading.headingMultiplier(1), 1);
  assert.equal(heading.headingMultiplier(99), 1.18);
  assert.equal(heading.headingMultiplier(-5), 0.9);
  assert.equal(heading.clampHeadingStep(NaN), 1);
});

test('ملخص الأسبوع بيعدّ الأيام اللي فيها قراءة بس', () => {
  const state = {
    settings: { daysPerWeek: 3, minutes: 10, reminder: null },
    week: [],
    log: [
      { date: '2026-12-11', hourId: 'prime', sections: 4, done: true },
      { date: '2026-12-11', hourId: 'vespers', sections: 2, done: true },
      { date: '2026-12-13', hourId: 'prime', sections: 3, done: true },
      { date: '2026-12-12', hourId: 'prime', sections: 5, done: false },
    ],
  };
  const summary = weekly.summarizeWeek(state, new Date(2026, 11, 13));
  assert.equal(summary.perDay.length, 7);
  assert.equal(summary.days, 2);
  assert.equal(summary.sections, 9);
  assert.equal(summary.perDay[6].done, true);
});
test('ملخص الأسبوع بيسيب الأيام القديمة بره السبعة', () => {
  const state = {
    settings: { daysPerWeek: 3, minutes: 10, reminder: null },
    week: [],
    log: [{ date: '2026-12-01', hourId: 'prime', sections: 9, done: true }],
  };
  const summary = weekly.summarizeWeek(state, new Date(2026, 11, 13));
  assert.equal(summary.days, 0);
  assert.equal(summary.sections, 0);
});

test('ملخص السنة بيعدّ الشهور كلها ١٢', () => {
  const summary = yearly.summarizeYear([], [], new Date(2026, 11, 13));
  assert.equal(summary.months.length, 12);
  assert.equal(summary.months[1].days.length, 28);
  assert.equal(summary.months[11].days.length, 31);
});
test('اليوم بيتحسب مرة واحدة مهما كان فيه أقسام', () => {
  const at = new Date(2026, 11, 13, 9, 0).toISOString();
  const summary = yearly.summarizeYear([
    { hourId: 'prime', sectionIndex: 0, at },
    { hourId: 'prime', sectionIndex: 1, at },
    { hourId: 'vespers', sectionIndex: 0, at },
  ], [], new Date(2026, 11, 13));
  assert.equal(summary.daysRead, 1);
  assert.equal(summary.months[11].daysRead, 1);
  assert.equal(summary.months[11].days[12].read, true);
});
test('أطول سلسلة = ٣ أيام ورا بعض', () => {
  const day = (d) => ({ hourId: 'prime', sectionIndex: 0, at: new Date(2026, 11, d, 8, 0).toISOString() });
  const summary = yearly.summarizeYear([day(1), day(2), day(3), day(7)], [], new Date(2026, 11, 13));
  assert.equal(summary.longestStreak, 3);
  assert.equal(summary.daysRead, 4);
});
test('السلسلة الحالية بتقف عند النهاردة', () => {
  const day = (d) => ({ hourId: 'prime', sectionIndex: 0, at: new Date(2026, 11, d, 8, 0).toISOString() });
  const summary = yearly.summarizeYear([day(12), day(13)], [], new Date(2026, 11, 13));
  assert.equal(summary.currentStreak, 2);
});
test('النهاردة لسه ما اتقريتش = السلسلة بتتحسب لحد إمبارح', () => {
  const day = (d) => ({ hourId: 'prime', sectionIndex: 0, at: new Date(2026, 11, d, 8, 0).toISOString() });
  assert.equal(yearly.summarizeYear([day(11), day(12)], [], new Date(2026, 11, 13)).currentStreak, 2);
  assert.equal(yearly.summarizeYear([day(10)], [], new Date(2026, 11, 13)).currentStreak, 0);
});
test('أقوى شهر = الشهر اللي فيه أكتر أيام', () => {
  const day = (m, d) => ({ hourId: 'prime', sectionIndex: 0, at: new Date(2026, m, d, 8, 0).toISOString() });
  const summary = yearly.summarizeYear([day(2, 1), day(2, 2), day(2, 3), day(5, 1)], [], new Date(2026, 11, 13));
  assert.equal(summary.bestMonth, 2);
});
test('سجل الخطة بيتحسب مع أحداث القارئ', () => {
  const summary = yearly.summarizeYear([], [{ date: '2026-03-04', done: true }, { date: '2026-03-05', done: false }], new Date(2026, 11, 13));
  assert.equal(summary.daysRead, 1);
  assert.equal(summary.months[2].daysRead, 1);
});
test('سنة فاضية: صفر وnull من غير كسر', () => {
  const summary = yearly.summarizeYear([], [], new Date(2026, 11, 13));
  assert.equal(summary.daysRead, 0);
  assert.equal(summary.bestMonth, null);
  assert.equal(summary.longestStreak, 0);
  assert.equal(summary.currentStreak, 0);
});
test('أحداث سنة تانية مابتتحسبش', () => {
  const summary = yearly.summarizeYear(
    [{ hourId: 'prime', sectionIndex: 0, at: new Date(2025, 11, 13, 8, 0).toISOString() }],
    [{ date: '2024-01-01', done: true }],
    new Date(2026, 11, 13),
  );
  assert.equal(summary.daysRead, 0);
});

const fieldsOf = (quote, note, hourName, sectionTitle) => ({ quote, note, hourName, sectionTitle });

test('البحث في التحديدات بيلاقي الكلمة من غير تشكيل', () => {
  assert.equal(markfilter.markMatches('الرحمه', fieldsOf('اَلرَّحْمَةُ وَالسَّلَامُ', '', 'صلاة باكر', 'المزمور')), true);
});
test('البحث في التحديدات بيلاقي الملاحظة', () => {
  assert.equal(markfilter.markMatches('توبه', fieldsOf('نص', 'ملاحظة عن التوبة', 'صلاة باكر', '')), true);
});
test('البحث بيلاقي اسم الساعة', () => {
  assert.equal(markfilter.markMatches('الغروب', fieldsOf('نص', '', 'صلاة الغروب', '')), true);
});
test('كلمة مش موجودة مابتطابقش', () => {
  assert.equal(markfilter.markMatches('صليب', fieldsOf('نص عادي', 'ملاحظة', 'صلاة باكر', 'المزمور')), false);
});
test('بحث فاضي بيرجّع كل حاجة', () => {
  const items = [1, 2, 3];
  assert.deepEqual(markfilter.filterMarks(items, '   ', () => fieldsOf('', '', '', '')), items);
});
test('فلتر التحديدات بيرجّع المطابق بس', () => {
  const items = [
    { id: 'a', ...fieldsOf('يارب ارحمني', '', 'صلاة باكر', '') },
    { id: 'b', ...fieldsOf('قدوس قدوس', 'ملاحظة', 'صلاة الغروب', '') },
  ];
  assert.deepEqual(markfilter.filterMarks(items, 'قدوس', (item) => item).map((item) => item.id), ['b']);
});

test('النسخة الاحتياطية بترجع زي ما طلعت', async () => {
  const store = new Map([
    ['agpeya.marks.v1', JSON.stringify([{ id: 'm1', quote: 'نص', note: 'ملاحظة' }])],
    ['agpeya.tasbeha.v1', JSON.stringify({ count: 33, cycles: 2 })],
  ]);
  const storage = {
    getItem: async (key) => (store.has(key) ? store.get(key) : null),
    setItem: async (key, value) => { store.set(key, value); },
  };
  const { text, summary } = await backup.createBackup(storage, '1.11.15', 56);
  assert.equal(summary.marks, 1);
  const parsed = backup.parseBackup(text);
  assert.equal(parsed.status, 'ok');
  assert.equal(parsed.keys['agpeya.marks.v1'], store.get('agpeya.marks.v1'));
  assert.equal(parsed.summary.notes, 1);
});
test('ملف غريب بيترفض كله مش نصه', () => {
  assert.equal(backup.parseBackup('{"format":"other","keys":{}}').status, 'wrong-format');
  assert.equal(backup.parseBackup('مش JSON').status, 'unreadable');
  assert.equal(backup.parseBackup('{"format":"agpeya.backup.v1","keys":{}}').status, 'empty');
});

test('فهرس المزامير فيه ٧٧ مزمور مرتبين', () => {
  assert.equal(psalms.PSALM_NUMBERS.length, 77);
  assert.ok(psalms.PSALM_NUMBERS[0] < psalms.PSALM_NUMBERS[77 - 1]);
});
test('٣٠ يوم بياخدوا كل المزامير مرة واحدة', () => {
  const state = { ...psalms.EMPTY_PSALM_PLAN, days: 30, startedAt: '2026-12-13', active: true };
  const days = psalms.buildPsalmDays(state);
  assert.equal(days.length, 30);
  const all = days.flatMap((d) => d.psalms);
  assert.equal(all.length, 77);
  assert.equal(new Set(all).size, 77);
  assert.equal(days[0].psalms.length, 3);
  assert.equal(days[29].psalms.length, 2);
});
test('التقسيم بالتساوي بيفرق يوم واحد على الأكثر', () => {
  const chunks = psalms.splitEvenly(Array.from({ length: 77 }, (_, i) => i), 30);
  const sizes = chunks.map((c) => c.length);
  assert.ok(Math.max(...sizes) - Math.min(...sizes) <= 1);
});
test('البداية من مزمور معيّن بتلف من غير تكرار', () => {
  const state = { ...psalms.EMPTY_PSALM_PLAN, mode: 'from', startPsalm: 50 };
  const ordered = psalms.orderedPsalms(state);
  assert.equal(ordered.length, 77);
  assert.equal(ordered[0], 50);
  assert.equal(new Set(ordered).size, 77);
});
test('يوم النهاردة بيتحدد من تاريخ البداية', () => {
  const state = { ...psalms.EMPTY_PSALM_PLAN, active: true, startedAt: '2026-12-01' };
  const day = psalms.todayPsalmDay(state, new Date(2026, 11, 13));
  assert.equal(day.index, 12);
  assert.equal(day.date, '2026-12-13');
});
test('الخطة المتوقفة مابتوريش يوم', () => {
  const state = { ...psalms.EMPTY_PSALM_PLAN, active: false, startedAt: '2026-12-01' };
  assert.equal(psalms.todayPsalmDay(state, new Date(2026, 11, 13)), null);
});
test('بعد ٣٠ يوم مفيش يوم', () => {
  const state = { ...psalms.EMPTY_PSALM_PLAN, active: true, startedAt: '2026-12-01' };
  assert.equal(psalms.todayPsalmDay(state, new Date(2027, 0, 5)), null);
});
test('تعليم مزمور بيتحفظ ونسبته بتزيد', () => {
  const state = { ...psalms.EMPTY_PSALM_PLAN, active: true, startedAt: '2026-12-01' };
  const next = psalms.markPsalmDone(state, state.startPsalm);
  assert.ok(next.done.includes(state.startPsalm));
  assert.ok(psalms.planProgress(next) > 0);
  assert.equal(psalms.markPsalmDone(next, state.startPsalm), next);
});
test('المزمور الجاي في اليوم هو اللي لسه ما اتقريش', () => {
  const day = { index: 0, date: '2026-12-01', psalms: [1, 2, 3], done: 1, total: 3 };
  assert.equal(psalms.nextPsalm(day, [1]), 2);
  assert.equal(psalms.nextPsalm(day, [1, 2, 3]), null);
});
test('الإيقاف والاستكمال بيحافظوا على التقدّم', () => {
  const started = psalms.startPlan({ ...psalms.EMPTY_PSALM_PLAN }, new Date(2026, 11, 13));
  const withOne = psalms.markPsalmDone(started, 1);
  const paused = psalms.pausePlan(withOne);
  assert.equal(paused.paused, true);
  const resumed = psalms.resumePlan(paused);
  assert.equal(resumed.paused, false);
  assert.deepEqual(resumed.done, [1]);
  assert.equal(resumed.startedAt, '2026-12-13');
});
test('قراءة خطة تالفة بترجع الافتراضي', () => {
  assert.equal(psalms.parsePsalmPlan('مش JSON').active, false);
  assert.equal(psalms.parsePsalmPlan('{"days":9999}').days, 30);
  assert.deepEqual(psalms.parsePsalmPlan('{"done":[1,1,999,"x"]}').done, [1]);
});


// ---- المفضلة عندي: قراءة، تبديل، وترتيب
const VALID = ['prime', 'terce', 'sext', 'none', 'vespers'];
test('مفضلة فاضية = ليستة فاضية', () => {
  assert.deepEqual(favhours.parseFavorites(null, VALID), []);
  assert.deepEqual(favhours.parseFavorites('مش JSON', VALID), []);
  assert.deepEqual(favhours.parseFavorites('{"a":1}', VALID), []);
});
test('المفضلة بتتنضف: تكرار وأسماء غريبة وأرقام بتتشال', () =>
  assert.deepEqual(favhours.parseFavorites('["prime","غريب","prime",7,"sext"]', VALID), ['prime', 'sext']));
test('التبديل بيضيف ويشيل وبيحترم الحد', () => {
  assert.deepEqual(favhours.toggleFavorite([], 'prime', VALID), ['prime']);
  assert.deepEqual(favhours.toggleFavorite(['prime'], 'prime', VALID), []);
  assert.deepEqual(favhours.toggleFavorite(['prime'], 'غريب', VALID), ['prime']);
  assert.equal(favhours.toggleFavorite(['a', 'b', 'c', 'd', 'e', 'f'], 'prime', VALID).length, 6);
});
test('الترتيب بيتحرك لفوق ولتحت وبيقف عند الطرف', () => {
  assert.deepEqual(favhours.moveFavorite(['prime', 'sext', 'none'], 'sext', -1), ['sext', 'prime', 'none']);
  assert.deepEqual(favhours.moveFavorite(['prime', 'sext', 'none'], 'sext', 1), ['prime', 'none', 'sext']);
  assert.deepEqual(favhours.moveFavorite(['prime', 'sext'], 'prime', -1), ['prime', 'sext']);
  assert.deepEqual(favhours.moveFavorite(['prime', 'sext'], 'none', 1), ['prime', 'sext']);
});

// ---- الحفظ: الجدول، المراجعة، وإخفاء الكلمات
test('إضافة أيام بتعدّي الشهر والسنة', () => {
  assert.equal(memorize.addDays('2026-12-30', 3), '2027-01-02');
  assert.equal(memorize.addDays('2026-02-27', 2), '2026-03-01');
  assert.equal(memorize.addDays('2026-03-01', -1), '2026-02-28');
});
test('قراءة الحفظ بتتجاهل المدخلات الغلط', () => {
  assert.deepEqual(memorize.parseMemorize(null), {});
  assert.deepEqual(memorize.parseMemorize('مش JSON'), {});
  assert.deepEqual(memorize.parseMemorize('[1,2]'), {});
  const ok = memorize.parseMemorize('{"m1":{"step":2,"due":"2026-12-20","addedAt":"2026-12-13"},"m2":{"due":"غلط"}}');
  assert.deepEqual(Object.keys(ok), ['m1']);
  assert.equal(ok.m1.step, 2);
});
test('الإضافة بتحط أول مراجعة بعد يوم وبتمنع التكرار', () => {
  const one = memorize.addToMemorize({}, 'm1', '2026-12-13');
  assert.equal(one.m1.due, '2026-12-14');
  assert.equal(one.m1.step, 0);
  assert.deepEqual(memorize.addToMemorize(one, 'm1', '2026-12-13'), one);
});
test('المراجعة الناجحة بتطوّل الفترة والفاشلة بترجّع للأول', () => {
  let state = memorize.addToMemorize({}, 'm1', '2026-12-13');
  state = memorize.reviewMemorize(state, 'm1', '2026-12-14', true);
  assert.equal(state.m1.step, 1);
  assert.equal(state.m1.due, '2026-12-17');
  state = memorize.reviewMemorize(state, 'm1', '2026-12-17', false);
  assert.equal(state.m1.step, 0);
  assert.equal(state.m1.due, '2026-12-18');
});
test('المستحق النهاردة بيرجّع اللي فات واللي النهاردة', () => {
  let state = memorize.addToMemorize({}, 'a', '2026-12-01');
  state = memorize.addToMemorize(state, 'b', '2026-12-13');
  assert.deepEqual(memorize.dueToday(state, '2026-12-13'), ['a']);
  assert.equal(memorize.dueCount(state, '2026-12-14'), 2);
});
test('إخفاء الكلمات بيزيد مع المرحلة', () => {
  const quote = 'يا رب ارحمنا وخلصنا';
  const hiddenAt = (step) => memorize.maskQuote(quote, step).filter((w) => w.hidden).length;
  assert.equal(hiddenAt(0), 1);
  assert.equal(hiddenAt(1), 2);
  assert.equal(hiddenAt(2), 3);
  assert.equal(hiddenAt(3), 4);
  assert.equal(memorize.maskQuote(quote, 3).length, 4);
});


// ---- نص ورد اليوم كامل
const HOURS = [
  { name: { ar: 'صلاة باكر', en: 'Morning' }, sections: [
    { title: { ar: 'القسم الأول', en: 'Section one' }, paragraphs: [
      { type: 'prayer', ar: 'بسم الآب', en: 'In the name' },
      { type: 'rubric', ar: '', en: null },
      { type: 'psalm', ar: 'يا رب ارحم', en: null },
    ] },
  ] },
  { name: { ar: 'صلاة النوم', en: 'Compline' }, sections: [
    { title: { ar: null, en: 'Section' }, paragraphs: [
      { type: 'prayer', ar: 'في السلام أنام', en: 'I sleep' },
    ] },
  ] },
];
test('نص ورد اليوم: كل الساعات بالترتيب والعناوين موجودة', () => {
  const text = daytext.dayText(HOURS, 'ar', 'ورد اليوم');
  assert.ok(text.startsWith('ورد اليوم'));
  assert.ok(text.indexOf('صلاة باكر') < text.indexOf('صلاة النوم'));
  assert.ok(text.includes('القسم الأول'));
  assert.ok(text.includes('يا رب ارحم'));
});
test('نص ورد اليوم: الفاضي بيتخطى واللغة بتتغيّر', () => {
  const ar = daytext.dayText(HOURS, 'ar', 'ورد');
  assert.ok(!ar.includes('Section one'));
  const en = daytext.dayText(HOURS, 'en', 'Rite');
  assert.ok(en.includes('In the name'));
  assert.ok(en.includes('I sleep'));
  assert.ok(!en.includes('بسم الآب'));
});


// ---- عدّاد الأصوام
const dayRow = (d, f) => ({ d, c: [1, 1, 1743], s: null, sd: null, cy: null, f, ce: [], r: {} });
const CAL = [
  dayRow('2026-12-01', null),
  dayRow('2026-12-02', 'Advent Fast'),
  dayRow('2026-12-03', 'Advent Fast'),
  dayRow('2026-12-04', 'Advent Fast'),
  dayRow('2026-12-05', 'Advent Fast'),
  dayRow('2026-12-06', null),
  dayRow('2026-12-07', 'Advent Fast'),
  dayRow('2026-12-10', 'Wednesday Fast'),
  dayRow('2026-12-11', 'Wednesday Fast'),
  dayRow('2027-01-06', 'Theophany Paramoun'),
  dayRow('2027-01-07', null),
  dayRow('2027-02-08', 'Great Lent'),
];
test('الصوم بيتجمّع أيام متتالية وبيتقسم لو فيه فجوة', () => {
  const runs = fasts.fastRuns(CAL, '2026-12-03');
  const advent = runs.filter((run) => run.key === 'Advent Fast');
  assert.equal(advent.length, 2);
  assert.equal(advent[0].days, 4);
  assert.equal(advent[0].start, '2026-12-02');
  assert.equal(advent[0].end, '2026-12-05');
  assert.equal(advent[1].days, 1);
});
test('اليوم الكام والباقي بيتحسبوا صح', () => {
  const runs = fasts.fastRuns(CAL, '2026-12-03');
  const advent = runs.find((run) => run.key === 'Advent Fast' && run.state === 'active');
  assert.equal(advent.dayNumber, 2);
  assert.equal(advent.remaining, 2);
});
test('الصوم الأسبوعي مش داخل العدّاد، والجاي ليه أيام للبداية', () => {
  const runs = fasts.fastRuns(CAL, '2026-12-03');
  assert.ok(!runs.some((run) => run.key === 'Wednesday Fast'));
  const theophany = runs.find((run) => run.key === 'Theophany Paramoun');
  assert.equal(theophany.state, 'upcoming');
  assert.equal(theophany.daysUntil, 34);
});
test('شاشة الأصوام: الشغال الأول وبعده الجاي', () => {
  const runs = fasts.fastRuns(CAL, '2026-12-03');
  const screen = fasts.fastsForScreen(runs, 2);
  assert.equal(screen[0].state, 'active');
  assert.ok(screen.slice(1).every((run) => run.state === 'upcoming'));
  assert.ok(screen.length <= 3);
  const upcoming = runs.filter((run) => run.state === 'upcoming').map((run) => run.start);
  assert.deepEqual(upcoming.slice(0, 1), ['2026-12-07']);
});

test('البرامون بياخد بدايته من يوم العيد زي شاشة «الجاي»', () => {
  // البيانات بتحط البرامون ٣ أيام (١٦–١٨ يناير)، والعيد ١٩ يناير ٢٠٢٧ (تلات).
  const paramoun = [
    dayRow('2027-01-16', 'Theophany Paramoun'),
    dayRow('2027-01-17', 'Theophany Paramoun'),
    dayRow('2027-01-18', 'Theophany Paramoun'),
    { ...dayRow('2027-01-19', null), ce: [['Epiphany', 'lordlyFeast']] },
  ];
  const runs = fasts.fastRuns(paramoun, '2026-12-13');
  const run = runs.find((item) => item.key === 'Theophany Paramoun');
  assert.equal(run.start, '2027-01-18');
  assert.equal(run.end, '2027-01-18');
  assert.equal(run.days, 1);
  assert.equal(run.daysUntil, 36);
});

test('الصوم الكبير سلسلة واحدة حتى لو الجمعة العظيمة جوّاه', () => {
  const lent = [
    dayRow('2027-03-08', 'Great Lent'),
    dayRow('2027-03-09', 'Great Lent'),
    dayRow('2027-03-10', 'Good Friday'),
    dayRow('2027-03-11', 'Great Lent'),
  ];
  const runs = fasts.fastRuns(lent, '2027-03-01');
  const big = runs.filter((run) => run.key === 'Great Lent');
  assert.equal(big.length, 1);
  assert.equal(big[0].start, '2027-03-08');
  assert.equal(big[0].end, '2027-03-11');
  assert.equal(big[0].days, 4);
  assert.ok(!runs.some((run) => run.key === 'Good Friday'));
});

test('إفطار الصوم: أول عيد بعد آخر يوم فيه', () => {
  const cal = [
    dayRow('2027-01-05', 'Advent Fast'),
    dayRow('2027-01-06', 'Advent Fast'),
    { ...dayRow('2027-01-07', null), ce: [['Nativity Feast', 'feast']] },
    dayRow('2027-02-24', 'Fast of Nineveh'),
    dayRow('2027-02-25', null),
  ];
  const runs = fasts.fastRuns(cal, '2026-12-13');
  const advent = runs.find((run) => run.key === 'Advent Fast');
  const breakDay = fasts.fastBreak(cal, advent);
  assert.equal(breakDay.date, '2027-01-07');
  const nineveh = runs.find((run) => run.key === 'Fast of Nineveh');
  assert.equal(fasts.fastBreak(cal, nineveh), null);
});

// الجدول المرجعي المؤكد كنسيًا (٢٠٢٧ و٢٠٢٨) — أي تعديل في الحساب لازم يعدّي من هنا.
const REAL_DAYS = ['2026', '2027', '2028', '2029'].flatMap((year) =>
  JSON.parse(fs.readFileSync(new URL(`../src/core/liturgy/data/${year}.json`, import.meta.url), 'utf8')),
);
const REFERENCE = [
  ['Advent Fast', '2026-11-25', '2027-01-06', 43],
  ['Nativity Paramoun', '2027-01-06', '2027-01-06', 1],
  ['Theophany Paramoun', '2027-01-18', '2027-01-18', 1],
  ['Fast of Nineveh', '2027-02-22', '2027-02-24', 3],
  ['Great Lent', '2027-03-08', '2027-05-01', 55],
  ["Apostles' Fast", '2027-06-21', '2027-07-11', 21],
  ['St. Mary Fast', '2027-08-07', '2027-08-21', 15],
  ['Advent Fast', '2027-11-25', '2028-01-06', 43],
  ['Nativity Paramoun', '2028-01-06', '2028-01-06', 1],
  ['Theophany Paramoun', '2028-01-19', '2028-01-19', 1],
  ['Fast of Nineveh', '2028-02-07', '2028-02-09', 3],
  ['Great Lent', '2028-02-21', '2028-04-15', 55],
  ["Apostles' Fast", '2028-06-05', '2028-07-11', 37],
  ['St. Mary Fast', '2028-08-07', '2028-08-21', 15],
];
test('أصوام ٢٠٢٧ و٢٠٢٨ مطابقة للجدول المرجعي الكنسي', () => {
  const runs = fasts.fastRuns(REAL_DAYS, '2026-12-13');
  for (const [key, start, end, days] of REFERENCE) {
    const run = runs.find((item) => item.key === key && item.start === start);
    assert.ok(run, `مفيش صوم ${key} بيبدأ ${start}`);
    assert.equal(run.end, end, `${key} بينتهي ${run.end} بدل ${end}`);
    assert.equal(run.days, days, `${key} طوله ${run.days} بدل ${days}`);
  }
});

test('شبكة الشهر: خانات فاضية في الأول وأيام الشهر كلها', () => {
  const cells = fastMonth.fastMonth(REAL_DAYS, 2026, 12, '2026-12-13');
  assert.equal(cells.length, 2 + 31); // ١ ديسمبر ٢٠٢٦ = ثلاثاء
  assert.equal(cells[0].date, null);
  assert.equal(cells[2].day, 1);
  const today = cells.find((cell) => cell.today);
  assert.equal(today.date, '2026-12-13');
});

test('أيام الصوم في الشهر بتتعلّم: موسمي وأسبوعي', () => {
  const december = fastMonth.fastMonth(REAL_DAYS, 2026, 12, '2026-12-13');
  const summary = fastMonth.fastMonthSummary(december);
  assert.equal(summary.fast, 31); // صوم الميلاد كل ديسمبر
  assert.equal(summary.seasonal, 31);
  const june = fastMonth.fastMonth(REAL_DAYS, 2027, 6, '2026-12-13');
  const juneSummary = fastMonth.fastMonthSummary(june);
  assert.ok(juneSummary.fast > 0);
  assert.ok(juneSummary.seasonal > 0);
  assert.ok(juneSummary.fast >= juneSummary.seasonal);
});

test('خريطة السنة: ١٢ شهر ومجموعهم = مجموع شهورهم', () => {
  const map = fastYear.fastYearMap(REAL_DAYS, 2026, '2026-12-13');
  assert.equal(map.months.length, 12);
  const sum = map.months.reduce((total, month) => total + month.summary.fast, 0);
  assert.equal(map.summary.fast, sum);
  assert.equal(map.months[1].cells.filter((cell) => cell.day !== null).length, 28); // فبراير ٢٠٢٦
  assert.equal(
    map.months[1].summary.fast,
    map.months[1].cells.filter((cell) => cell.fast).length,
  ); // مجموع الشهر = عدد خانات الصوم فيه
  assert.equal(map.seasonalMonths, map.months.filter((month) => month.seasonal).length);
  assert.ok(map.summary.seasonal <= map.summary.fast);
});

test('خريطة السنة: الشهور اللي فيها صوم موسمي والنهاردة', () => {
  const map = fastYear.fastYearMap(REAL_DAYS, 2026, '2026-12-13');
  assert.equal(map.months[11].seasonal, true); // ديسمبر: صوم الميلاد
  assert.equal(map.months[11].current, true);
  assert.equal(map.months[0].current, false);
  const year = fastYear.fastYearMap(REAL_DAYS, 2028, '2026-12-13');
  const febDays = year.months[1].cells.filter((cell) => cell.day !== null).length;
  assert.equal(febDays, 29); // ٢٠٢٨ كبيسة
});

test('خريطة السنة: السنة مش مغطاة في التقويم', () => {
  assert.equal(fastYear.yearCovered(REAL_DAYS, 2026), true);
  assert.equal(fastYear.yearCovered(REAL_DAYS, 2031), false);
  assert.equal(fastYear.yearCovered([], 2026), false);
});

test('خريطة السنة: ١٩٩ يوم صوم في ٢٠٢٦ و١٦٠ موسمي', () => {
  const runs = fasts.fastRuns(REAL_DAYS, '2026-12-13');
  const marks = fastMonth.fastMarks(REAL_DAYS, runs);
  const map = fastYear.fastYearMap(REAL_DAYS, 2026, '2026-12-13', marks);
  assert.equal(map.summary.seasonal, 160); // مجموع أطوال الصوامع الموسمية
  assert.equal(map.summary.fast, 199); // ١٦٠ موسمي + ٣٩ أربع/جمعة
  assert.equal(map.seasonalMonths, 9);
  // ١١ سبتمبر ٢٠٢٦ عيد النيروز (جمعة) — مش صوم. والباقي اللي البيانات
  // علّمت عليه نفس الاسم غلط بيرجع صوم.
  const september = fastMonth.fastMonth(REAL_DAYS, 2026, 9, '2026-12-13', marks);
  const fastDates = september.filter((cell) => cell.fast).map((cell) => cell.date);
  assert.ok(!fastDates.includes('2026-09-11'));
  assert.ok(fastDates.includes('2026-09-16'));
  assert.ok(fastDates.includes('2026-09-25'));
  // جوّه الخمسين مفيش صوم.
  const may = fastMonth.fastMonth(REAL_DAYS, 2026, 5, '2026-12-13', marks);
  assert.equal(fastMonth.fastMonthSummary(may).fast, 0);
});

test('التنقل بين الشهور بيلف على السنة', () => {
  assert.deepEqual(fastMonth.nextMonth(2026, 12), { year: 2027, month: 1 });
  assert.deepEqual(fastMonth.previousMonth(2027, 1), { year: 2026, month: 12 });
  assert.equal(fastMonth.monthLength(2028, 2), 29); // ٢٠٢٨ كبيسة
});

test('سجل الصوم: قراءة آمنة وتنظيم', () => {
  assert.deepEqual(fastLog.parseFastLog(null).days, []);
  assert.deepEqual(fastLog.parseFastLog('مش JSON').days, []);
  const parsed = fastLog.parseFastLog(JSON.stringify(['2026-12-13', '2026-12-05', '2026-12-13', 'غريب', 7]));
  assert.deepEqual(parsed.days, ['2026-12-05', '2026-12-13']);
});

test('سجل الصوم: تسجيل وشيل ومستقبل مرفوض', () => {
  const today = '2026-12-13';
  let state = fastLog.EMPTY_FAST_LOG;
  state = fastLog.toggleLogged(state, '2026-12-12', today);
  assert.equal(fastLog.isLogged(state, '2026-12-12'), true);
  state = fastLog.toggleLogged(state, '2026-12-13', today);
  assert.deepEqual(state.days, ['2026-12-12', '2026-12-13']);
  // بكرة مش بيتسجل
  const unchanged = fastLog.toggleLogged(state, '2026-12-14', today);
  assert.equal(unchanged, state);
  // وشيله تاني
  state = fastLog.toggleLogged(state, '2026-12-12', today);
  assert.deepEqual(state.days, ['2026-12-13']);
  assert.equal(fastLog.countLogged(state, '2026-12-01', '2026-12-31'), 1);
  assert.equal(fastLog.countLogged(state, '2026-11-01', '2026-11-30'), 0);
});


test('السجل على الخريطة: الشبكة بتعلّم المتسجل والملخص بيعدّه', () => {
  const runs = fasts.fastRuns(REAL_DAYS, '2026-12-13');
  const marks = fastMonth.fastMarks(REAL_DAYS, runs);
  const december = fastMonth.fastMonth(REAL_DAYS, 2026, 12, '2026-12-13', marks);
  const fastDays = december.filter((cell) => cell.fast).map((cell) => cell.date);
  assert.ok(fastDays.length > 0);
  const logged = new Set([fastDays[0], fastDays[1], '2026-12-02']); // آخر يوم مش صوم
  const withLog = fastMonth.fastMonth(REAL_DAYS, 2026, 12, '2026-12-13', marks, logged);
  assert.equal(withLog.filter((cell) => cell.logged).length, 2); // الصوم المتسجل بس
  assert.equal(fastMonth.fastMonthSummary(withLog).logged, 2);
  // من غير السجل، مفيش خانات متعلمة
  assert.equal(december.filter((cell) => cell.logged).length, 0);
});

test('السجل على الخريطة: ملخص السنة بيعدّ المتسجل في كل الشهور', () => {
  const runs = fasts.fastRuns(REAL_DAYS, '2026-12-13');
  const marks = fastMonth.fastMarks(REAL_DAYS, runs);
  const map = fastYear.fastYearMap(REAL_DAYS, 2026, '2026-12-13', marks);
  const picked = [];
  for (const month of map.months) {
    for (const cell of month.cells) {
      if (cell.fast && cell.date && picked.length < 5) picked.push(cell.date);
    }
  }
  const logged = new Set([...picked, '2026-05-01']); // يوم مش صوم ما بيتعدّش
  const withLog = fastYear.fastYearMap(REAL_DAYS, 2026, '2026-12-13', marks, logged);
  assert.equal(withLog.summary.logged, 5);
  assert.equal(withLog.summary.fast, map.summary.fast); // الصوم نفسه ما اتغيرش
  const total = withLog.months.reduce((sum, month) => sum + month.summary.logged, 0);
  assert.equal(total, withLog.summary.logged);
});


test('سجل الصوم: أطول سلسلة والسلسلة الحالية', () => {
  const state = { days: ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-05', '2026-12-11', '2026-12-12'] };
  const s = fastLog.fastLogStreaks(state, '2026-12-13');
  assert.equal(s.longest, 3);
  assert.equal(s.current, 2); // ١١ و١٢ ورا بعض، وآخر يوم أمبارح
  const broken = fastLog.fastLogStreaks(state, '2026-12-20');
  assert.equal(broken.current, 0);
  assert.equal(broken.longest, 3);
  assert.deepEqual(fastLog.fastLogStreaks({ days: [] }, '2026-12-13'), { longest: 0, current: 0 });
  const sameDay = fastLog.fastLogStreaks({ days: ['2026-12-13'] }, '2026-12-13');
  assert.equal(sameDay.current, 1);
});


test('سجل الصوم: مقارنة الشهر باللي قبله', () => {
  assert.deepEqual(fastLog.compareLogged(12, 8), { delta: 4, dir: 'up' });
  assert.deepEqual(fastLog.compareLogged(5, 9), { delta: -4, dir: 'down' });
  assert.deepEqual(fastLog.compareLogged(7, 7), { delta: 0, dir: 'same' });
  assert.deepEqual(fastLog.compareLogged(0, 0), { delta: 0, dir: 'same' });
});


test('سجل الصوم: آخر ٧ أيام', () => {
  const week = fastLog.lastDays('2026-12-13', 7);
  assert.equal(week.length, 7);
  assert.equal(week[0], '2026-12-07');
  assert.equal(week[6], '2026-12-13');
  assert.equal(fastLog.lastDays('2026-01-02', 3)[0], '2025-12-31'); // بيعبر رأس السنة
});


test('تصدير سجل الصوم: نص مقروء بالشهور', () => {
  const state = { days: ['2026-12-11', '2026-12-12', '2026-11-25'] };
  const marks = new Map([
    ['2026-12-11', { seasonal: 'nativity', weekly: false, feast: null }],
    ['2026-12-12', { seasonal: 'nativity', weekly: false, feast: null }],
    ['2026-11-25', { seasonal: null, weekly: true, feast: null }],
  ]);
  const text = fastExport.fastLogToText(state, {
    language: 'ar',
    marks,
    today: '2026-12-13',
    monthName: (year, month) => (month === 12 ? 'ديسمبر' : 'نوفمبر'),
  });
  assert.ok(text.includes('عدد الأيام: 3'));
  assert.ok(text.includes('ديسمبر — 2 يوم'));
  assert.ok(text.includes('نوفمبر — 1 يوم'));
  assert.ok(text.includes('صوم موسمي'));
  assert.ok(text.includes('صوم أسبوعي'));
  assert.ok(text.includes('أطول سلسلة: 2 يوم'));
  // النص مقروء: مفيش JSON ولا أقواس
  assert.ok(!text.includes('{'));
});


test('تقدير وقت القراءة', () => {
  assert.equal(readTime.minutesForWords(0), 0);
  assert.equal(readTime.minutesForWords(10), 1); // أقل من دقيقة = دقيقة
  assert.equal(readTime.minutesForWords(140), 1);
  assert.equal(readTime.minutesForWords(280), 2);
  assert.equal(readTime.minutesForWords(700, 140), 5);
  const section = (n) => ({ paragraphs: [{ ar: Array(n).fill('كلمة').join(' '), en: null }] });
  const sections = [section(140), section(280), section(140)];
  assert.equal(readTime.sectionWords(sections[0], 'ar'), 140);
  assert.equal(readTime.remainingMinutes(sections, 0, 'ar'), 4);
  assert.equal(readTime.remainingMinutes(sections, 1, 'ar'), 3);
  assert.equal(readTime.remainingMinutes([], 0, 'ar'), 0);
  // أسرع من الافتراضي = دقايق أقل
  assert.equal(readTime.remainingMinutes(sections, 0, 'ar', 280), 2);
});

test('سرعة القراءة الشخصية', () => {
  const section = (n) => ({ paragraphs: [{ ar: Array(n).fill('كلمة').join(' '), en: null }] });
  const sections = [section(140), section(140), section(140), section(140)];
  // atS: ثواني من الساعة ٦ صباحًا، عشان الفجوات تبقى مضبوطة بالثانية.
  const atS = (sec) => new Date(Date.UTC(2026, 11, 13, 6, 0, sec)).toISOString();
  const events = (...secs) => secs.map((sec, i) => ({ sectionIndex: i, at: atS(sec) }));

  assert.equal(readTime.personalPace([], sections, 'ar'), null);
  // قراءتين مش كفاية
  assert.equal(readTime.personalPace(events(0, 60), sections, 'ar'), null);
  // ١٤٠ كلمة في دقيقة = ١٤٠ كلمة/دقيقة
  assert.equal(readTime.personalPace(events(0, 60, 120, 180), sections, 'ar'), 140);
  // بطيء: دقيقتين للقسم = ٧٠ كلمة/دقيقة
  assert.equal(readTime.personalPace(events(0, 120, 240, 360), sections, 'ar'), 70);
  // الفجوة الطويلة (سايبه مفتوح) والفجوة القصيرة جدًا مش بيتحسبوا
  assert.equal(readTime.personalPace(events(0, 2700, 2700, 2760), sections, 'ar'), null);
  // أقل من ٢٠ ثانية مش قراءة
  assert.equal(readTime.personalPace(events(0, 6, 12, 18), sections, 'ar'), null);
  // الحدود: أسرع من ٣٢٠ بيتقصّ لـ٣٢٠ (٢٤ ثانية للقسم = ٣٥٠)، وأبطأ من ٦٠ بيتقصّ لـ٦٠
  assert.equal(readTime.personalPace(events(0, 24, 48, 72), sections, 'ar'), readTime.PACE_CEILING);
  assert.equal(readTime.personalPace(events(0, 900, 1800, 2700), sections, 'ar'), readTime.PACE_FLOOR);
  // أقسام قصيرة جدًا (أقل من ٦٠ كلمة) مش بتدّي عيّنة
  const tiny = [section(20), section(20), section(20), section(20)];
  assert.equal(readTime.personalPace(events(0, 60, 120, 180), tiny, 'ar'), null);
  // تاريخ تالف بيتجاهل بدل ما يرمي
  assert.equal(readTime.personalPace([{ sectionIndex: 0, at: 'مش تاريخ' }], sections, 'ar'), null);
});

test('نسخة احتياطية للسجل (JSON)', () => {
  const today = '2026-12-13';
  const json = fastBackup.fastLogToJson({ days: ['2026-12-05', '2026-12-01'] }, { todayISO: today, appVersion: '1.11.44' });
  const parsedFile = JSON.parse(json);
  assert.equal(parsedFile.format, 'agpeya.fastlog.v1');
  assert.deepEqual(parsedFile.days, ['2026-12-01', '2026-12-05']); // مرتّبة
  // استعادة نفس الملف
  const back = fastBackup.parseLogBackup(json, today);
  assert.equal(back.status, 'ok');
  assert.deepEqual(back.days, ['2026-12-01', '2026-12-05']);
  // ملف السجل الخام (من غير غلاف) بيتقبل كمان
  assert.deepEqual(fastBackup.parseLogBackup('{"days":["2026-12-02"]}', today).days, ['2026-12-02']);
  // ملف النسخة الكاملة للتطبيق مش ملف السجل
  assert.equal(fastBackup.parseLogBackup('{"format":"agpeya.backup.v1","keys":{}}', today).status, 'invalid');
  // ملفات تالفة
  assert.equal(fastBackup.parseLogBackup('مش JSON', today).status, 'invalid');
  assert.equal(fastBackup.parseLogBackup('', today).status, 'invalid');
  assert.equal(fastBackup.parseLogBackup('{"days":"2026-12-01"}', today).status, 'invalid');
  // أيام غلط أو مستقبلية بتتجاهل، وفاضي = empty
  assert.deepEqual(
    fastBackup.parseLogBackup('{"days":["2026-12-01","2026-13-40","2027-01-05","كلام"]}', today).days,
    ['2026-12-01'],
  );
  assert.equal(fastBackup.parseLogBackup('{"days":["2027-01-05"]}', today).status, 'empty');
  assert.equal(fastBackup.parseLogBackup('{"days":[]}', today).status, 'empty');
  // الدمج: الموجود بيفضل، والجديد بس بيتضاف
  const merged = fastBackup.mergeLoggedDays({ days: ['2026-12-01'] }, ['2026-12-01', '2026-12-03'], today);
  assert.deepEqual(merged.state.days, ['2026-12-01', '2026-12-03']);
  assert.equal(merged.added, 1);
  // مفيش جديد = نفس الحالة بالظبط
  const same = fastBackup.mergeLoggedDays({ days: ['2026-12-01'] }, ['2026-12-01'], today);
  assert.equal(same.added, 0);
  assert.equal(same.state.days.length, 1);
  // المستقبل مش بيتسجل حتى لو الملف فيه
  assert.equal(fastBackup.mergeLoggedDays({ days: [] }, ['2027-01-01'], today).added, 0);
});

test('هدف الصوم الشخصي', () => {
  const empty = fastGoal.parseFastGoals(null);
  assert.deepEqual(empty.goals, {});
  // قراءة سليمة، وتجاهل المداخل الغلط
  const parsed = fastGoal.parseFastGoals(
    '{"goals":{"2026-11-25":20,"مش تاريخ":5,"2026-03-02":"عشرة","2026-04-20":0}}',
  );
  assert.deepEqual(parsed.goals, { '2026-11-25': 20 });
  assert.equal(fastGoal.parseFastGoals('مش JSON').goals && Object.keys(fastGoal.parseFastGoals('مش JSON').goals).length, 0);
  // كل صوم له هدفه
  assert.equal(fastGoal.goalFor(parsed, '2026-11-25'), 20);
  assert.equal(fastGoal.goalFor(parsed, '2027-11-15'), null);
  // التحديد: بيتقصّ على طول الصوم، وصفر = مسح
  let state = fastGoal.setGoal(fastGoal.EMPTY_FAST_GOALS, '2026-11-25', 43, 43);
  assert.equal(fastGoal.goalFor(state, '2026-11-25'), 43);
  state = fastGoal.setGoal(state, '2026-11-25', 100, 43);
  assert.equal(fastGoal.goalFor(state, '2026-11-25'), 43); // مش أكتر من طول الصوم
  state = fastGoal.setGoal(state, '2026-11-25', 0, 43);
  assert.equal(fastGoal.goalFor(state, '2026-11-25'), null); // اتمسح
  // يوم واحد على الأقل
  state = fastGoal.setGoal(fastGoal.EMPTY_FAST_GOALS, '2026-11-25', -5, 43);
  assert.equal(fastGoal.goalFor(state, '2026-11-25'), null);
  // التقدّم
  const progress = fastGoal.goalProgress(20, 14);
  assert.equal(progress.remaining, 6);
  assert.equal(progress.done, false);
  assert.ok(Math.abs(progress.ratio - 0.7) < 1e-9);
  const finished = fastGoal.goalProgress(20, 20);
  assert.equal(finished.done, true);
  assert.equal(finished.remaining, 0);
  assert.equal(finished.ratio, 1);
  // الهدف مش بيتعدى ١٠٠٪ لو صمت أكتر
  assert.equal(fastGoal.goalProgress(10, 25).ratio, 1);
  // هدف بصفر أو سالب بيتعامل كيوم واحد بدل ما يقسم على صفر
  assert.equal(fastGoal.goalProgress(0, 3).target, 1);
});

test('طول كل صوم = التواريخ المعروضة', () => {
  // نفس قاعدة المستخدم: (النهاية − البداية + ١) لازم يساوي العدد المعروض،
  // واليوم الحالي + الباقي لازم يساوي نفس العدد.
  const span = (from, to) =>
    Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000);
  for (const today of ['2026-12-13', '2027-03-01', '2027-08-20', '2028-01-03']) {
    const runs = fasts.fastRuns(CAL, today);
    for (const run of runs) {
      const expected = span(run.start, run.end) + 1;
      assert.equal(run.days, expected, `${run.key} ${run.start}..${run.end}`);
      if (run.state === 'active') {
        assert.equal((run.dayNumber ?? 0) + (run.remaining ?? 0), run.days, `${run.key} اليوم + الباقي`);
        assert.ok(run.days >= 1);
      }
    }
  }
});

test('ملف PDF من صور', () => {
  const fake = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
  const pdf = imagePdf.imagesToPdf([
    { jpeg: fake, pixelWidth: 1240, pixelHeight: 1754 },
    { jpeg: fake, pixelWidth: 1240, pixelHeight: 1754 },
  ]);
  const text = new TextDecoder('latin1').decode(pdf);
  assert.ok(text.startsWith('%PDF-1.4'));
  assert.ok(text.trimEnd().endsWith('%%EOF'));
  assert.ok(text.includes('/Count 2'));
  assert.ok(text.includes('/MediaBox [0 0 595.28 841.89]'));
  assert.ok(text.includes('/Filter /DCTDecode'));
  // جدول xref: كل موضع لازم يبدأ بكائن «N 0 obj»
  const startxref = Number(text.slice(text.lastIndexOf('startxref') + 9).trim().split('\n')[0]);
  assert.ok(startxref > 0);
  const xref = text.slice(startxref).split('\n').slice(3); // xref + «0 N» + المدخل الحر
  let number = 1;
  for (const line of xref) {
    if (!/^\d{10} 00000 n $/.test(line)) break;
    const offset = Number(line.slice(0, 10));
    assert.ok(text.slice(offset, offset + `${number} 0 obj`.length) === `${number} 0 obj`, `كائن ${number}`);
    number += 1;
  }
  assert.equal(number - 1, 8); // كتالوج + صفحات + ٣ كائنات لكل صفحة
  // صفحة واحدة لو مفيش صفحات خالص
  assert.ok(new TextDecoder('latin1').decode(imagePdf.imagesToPdf([])).includes('/Count 1'));
});

test('صفحات تصدير السجل', () => {
  const marks = new Map([
    ['2026-11-25', { seasonal: 'Advent Fast', weekly: false, feast: null }],
    ['2026-12-04', { seasonal: null, weekly: true, feast: null }],
  ]);
  const page = logPage.buildLogPage(
    { days: ['2026-12-04', '2026-11-25', '2026-11-26'] },
    {
      language: 'ar',
      marks,
      today: '2026-12-13',
      todayLabel: '١٣ ديسمبر ٢٠٢٦',
      monthName: (y, m) => `${m}/${y}`,
      dayLabel: (iso) => iso,
      number: (n) => String(n),
    },
  );
  assert.equal(page.title, 'سجل الصوم — أجبية السواعي');
  assert.equal(page.blocks.length, 2); // نوفمبر وديسمبر
  assert.equal(page.blocks[0].month, '11/2026');
  assert.deepEqual(page.blocks[0].days.map((d) => d.date), ['2026-11-25', '2026-11-26']);
  assert.equal(page.blocks[0].days[0].mark, 'صوم موسمي');
  assert.equal(page.blocks[1].days[0].mark, 'صوم أسبوعي');
  assert.ok(page.meta.includes('عدد الأيام: 3'));
  assert.ok(page.meta[0].includes('١٣ ديسمبر ٢٠٢٦'));
  // يوم من غير علامة مايختفيش
  const plain = logPage.buildLogPage(
    { days: ['2026-12-09'] },
    {
      language: 'ar',
      marks: new Map(),
      today: '2026-12-13',
      todayLabel: '١٣ ديسمبر ٢٠٢٦',
      monthName: () => 'ديسمبر',
      dayLabel: (i) => i,
      number: String,
    },
  );
  assert.equal(plain.blocks[0].days.length, 1);
  assert.equal(plain.blocks[0].days[0].mark, 'مش يوم صوم');
});

test('المؤقت: الباقي ما بيرجعش سالب', () => {
  assert.equal(prayerTimer.remainingMs(1000, 1500), 0);
  assert.equal(prayerTimer.remainingMs(60000, 15000), 45000);
});
test('المؤقت: العرض د:ث من غير صفر زيادة', () => {
  assert.equal(prayerTimer.clockLabel(0), '0:00');
  assert.equal(prayerTimer.clockLabel(59000), '0:59');
  assert.equal(prayerTimer.clockLabel(60000), '1:00');
  assert.equal(prayerTimer.clockLabel(15 * 60000 + 7000), '15:07');
});
test('المؤقت: التقدير مقرّب لأقرب ٥ دقايق و٥ على الأقل', () => {
  assert.equal(prayerTimer.suggestMinutes(0), 5);
  assert.equal(prayerTimer.suggestMinutes(3), 5);
  assert.equal(prayerTimer.suggestMinutes(7.2), 10);
  assert.equal(prayerTimer.suggestMinutes(19), 20);
});
test('المؤقت: المدة بتتقص على المدى المسموح', () => {
  assert.equal(prayerTimer.clampMinutes(0), 1);
  assert.equal(prayerTimer.clampMinutes(500), 180);
  assert.equal(prayerTimer.clampMinutes(Number.NaN), 1);
  assert.equal(prayerTimer.clampMinutes(12.4), 12);
});

test('الساعة الحالية: آخر ساعة بدأت قبل دلوقتي', () => {
  const hours = agpeyaIndex.HOUR_IDS.map((id) => {
    const summary = agpeyaIndex.getHourSummary(id);
    return { id, minutes: summary ? clock.clockMinutes(summary.time) : null };
  }).filter((item) => item.minutes !== null);
  const at = (h, m) => currentHour.currentHourId(new Date(2026, 11, 13, h, m));
  for (const [h, m] of [[6, 30], [9, 5], [12, 0], [15, 45], [18, 10], [21, 30], [23, 50]]) {
    const id = at(h, m);
    const picked = hours.find((item) => item.id === id);
    assert.ok(picked, 'الساعة ' + id + ' لازم تكون من الفهرس');
    const now = h * 60 + m;
    const started = hours.filter((item) => item.minutes <= now);
    if (started.length > 0) {
      const latest = started.reduce((a, b) => (b.minutes > a.minutes ? b : a));
      assert.equal(picked.minutes, latest.minutes, 'الساعة عند ' + h + ':' + m);
    }
  }
});


// ---------------------------------------------------------------- المزامنة
test('مزامنة: سجل محلي بس بيفضل', () => {
  const local = { '2026-12-13': { v: true, t: 100 } };
  const out = syncMerge.mergeRecordMaps(local, {});
  assert.equal(out.merged['2026-12-13'].v, true);
  assert.equal(out.conflicts.length, 0);
});
test('مزامنة: سجل ريموت بس بيتضاف', () => {
  const out = syncMerge.mergeRecordMaps({}, { '2026-12-14': { v: true, t: 100 } });
  assert.equal(out.merged['2026-12-14'].v, true);
  assert.equal(out.changed, true);
});
test('مزامنة: مفتاح عادي (يوم صوم) مبيعملش نسخة حتى لو الفرق ثانية', () => {
  const out = syncMerge.mergeRecordMaps({ a: { v: true, t: 1000 } }, { a: { v: false, t: 1100 } });
  assert.equal(out.merged.a.v, false);
  assert.equal(Object.keys(out.merged).length, 1);
  assert.equal(out.conflicts.length, 1);
});
test('مزامنة: الأحدث وقته بيكسب (ريموت)', () => {
  const out = syncMerge.mergeRecordMaps({ a: { v: 1, t: 100 } }, { a: { v: 2, t: 500 } });
  assert.equal(out.merged.a.v, 2);
});
test('مزامنة: الأحدث وقته بيكسب (محلي)', () => {
  const out = syncMerge.mergeRecordMaps({ a: { v: 2, t: 900 } }, { a: { v: 1, t: 500 } });
  assert.equal(out.merged.a.v, 2);
});
test('مزامنة: نفس القيمة مفيش تعارض والوقت الأحدث بيفضل', () => {
  const out = syncMerge.mergeRecordMaps({ a: { v: 1, t: 100 } }, { a: { v: 1, t: 400 } });
  assert.equal(out.merged.a.t, 400);
  assert.equal(out.conflicts.length, 0);
});
test('مزامنة: الحذف الأحدث بيمسح', () => {
  const out = syncMerge.mergeRecordMaps({ a: { v: true, t: 100 } }, { a: { v: null, t: 500, d: true } });
  assert.equal(out.merged.a.d, true);
});
test('مزامنة: تعديل أحدث من حذف قديم بيرجّع السجل', () => {
  const out = syncMerge.mergeRecordMaps({ a: { v: null, t: 100, d: true } }, { a: { v: true, t: 500 } });
  assert.equal(out.merged.a.d, undefined);
  assert.equal(out.merged.a.v, true);
});
test('مزامنة: حذف قديم مبيرجعش سجل حي', () => {
  const out = syncMerge.mergeRecordMaps({ a: { v: null, t: 900, d: true } }, { a: { v: true, t: 100 } });
  assert.equal(out.merged.a.d, true);
});
test('مزامنة: تعديلين في نفس الدقيقة الاتنين بيتحفظوا (مفتاح محتوى)', () => {
  const out = syncMerge.mergeRecordMaps(
    { a: { v: 'من الموبايل', t: 1000 } },
    { a: { v: 'من التابلت', t: 1500 } },
    { conflictKeys: () => true },
  );
  assert.equal(out.merged.a.v, 'من الموبايل');
  const copyKey = syncMerge.conflictCopyKey('a', 1500);
  assert.equal(out.merged[copyKey].v, 'من التابلت');
  assert.equal(out.merged[copyKey].dup, 'a');
  assert.equal(out.conflicts.length, 1);
  assert.equal(out.conflicts[0].copyKey, copyKey);
});
test('مزامنة: مفتاح محتوى بفرق كبير بيمشي بالأحدث من غير نسخة', () => {
  const out = syncMerge.mergeRecordMaps(
    { a: { v: 'قديم', t: 1000 } },
    { a: { v: 'جديد', t: 1000 + 60 * 60 * 1000 } },
    { conflictKeys: () => true },
  );
  assert.equal(out.merged.a.v, 'جديد');
  assert.equal(Object.keys(out.merged).length, 1);
});
test('مزامنة: الدمج المتكرر بيدي نفس النتيجة', () => {
  const local = { a: { v: 1, t: 100 }, b: { v: null, t: 200, d: true } };
  const remote = { a: { v: 2, t: 300 }, c: { v: 'x', t: 400 } };
  const once = syncMerge.mergeRecordMaps(local, remote);
  const twice = syncMerge.mergeRecordMaps(once.merged, remote);
  assert.deepEqual(twice.merged, once.merged);
  assert.equal(twice.changed, false);
});
test('مزامنة: الدمج مبيعدّلش الخرايط الأصلية', () => {
  const local = { a: { v: 1, t: 100 } };
  const remote = { a: { v: 2, t: 900 } };
  syncMerge.mergeRecordMaps(local, remote);
  assert.equal(local.a.v, 1);
  assert.equal(remote.a.v, 2);
});
test('مزامنة: العدّاد بيمشي بالأحدث مش بالأكبر', () => {
  const out = syncMerge.mergeRecordMaps({ count: { v: 40, t: 900 } }, { count: { v: 12, t: 200 } });
  assert.equal(out.merged.count.v, 40);
});
test('مزامنة: الحذف القديم بيتشال بعد المدة', () => {
  const now = 1000 * 60 * 60 * 24 * 400;
  const map = { old: { v: null, t: 1, d: true }, fresh: { v: null, t: now - 1000, d: true }, alive: { v: 1, t: 1 } };
  const pruned = syncMerge.pruneTombstones(map, now);
  assert.equal(pruned.old, undefined);
  assert.ok(pruned.fresh);
  assert.ok(pruned.alive);
});
test('مزامنة: الأيام الحيّة بس بترجع', () => {
  const map = syncMerge.recordsFromDays(['2026-12-13', '2026-12-14'], 100);
  const after = syncMerge.deleteRecord(map, '2026-12-14', 200);
  assert.deepEqual(syncMerge.daysFromRecords(after), ['2026-12-13']);
});
test('مزامنة: خريطة فاضية + ريموت = changed', () => {
  const out = syncMerge.mergeRecordMaps({}, { a: { v: 1, t: 1 } });
  assert.equal(out.changed, true);
});
test('مزامنة: نفس الخريطة = مفيش تغيير', () => {
  const map = { a: { v: 1, t: 1 } };
  const out = syncMerge.mergeRecordMaps(map, map);
  assert.equal(out.changed, false);
});
test('مزامنة: نفس اللحظة بالظبط والحذف من طرف → الحذف بيكسب', () => {
  const out = syncMerge.mergeRecordMaps({ a: { v: 1, t: 500 } }, { a: { v: null, t: 500, d: true } });
  assert.equal(out.merged.a.d, true);
});


test('جسر: سجل الصوم بيتحوّل لأيام', () => {
  const map = syncRecords.toRecords('agpeya.fastlog.v1', JSON.stringify({ days: ['2026-12-13', '2026-12-14'] }), 100);
  assert.deepEqual(Object.keys(map).sort(), ['2026-12-13', '2026-12-14']);
  assert.equal(map['2026-12-13'].v, true);
});
test('جسر: الرجوع من السجلات لشكل التطبيق', () => {
  const records = { '2026-12-13': { v: true, t: 100 } };
  const raw = syncRecords.fromRecords('agpeya.fastlog.v1', records, JSON.stringify({ days: [] }));
  assert.deepEqual(JSON.parse(raw).days, ['2026-12-13']);
});
test('جسر: المحذوف مش بيرجع في الملف', () => {
  const records = { a: { v: true, t: 100 }, b: { v: null, t: 200, d: true } };
  const raw = syncRecords.fromRecords('agpeya.fastlog.v1', records, null);
  assert.deepEqual(JSON.parse(raw).days, ['a']);
});
test('جسر: نص بايظ بيرجع فاضي مش بيرمي', () => {
  assert.deepEqual(syncRecords.toRecords('agpeya.fastlog.v1', '{مش JSON', 100), {});
  assert.deepEqual(syncRecords.toRecords('agpeya.fastlog.v1', null, 100), {});
});
test('جسر: وقت السجل من updatedAt لو موجود', () => {
  const raw = JSON.stringify({ marks: [{ id: 'm1', note: 'x', updatedAt: '2026-12-13T10:00:00.000Z' }] });
  const map = syncRecords.toRecords('agpeya.marks.v1', raw, 1);
  assert.equal(map.m1.t, Date.parse('2026-12-13T10:00:00.000Z'));
});
test('جسر: الإشارات مفتاح محتوى والأيام لأ', () => {
  assert.equal(syncRecords.isContentKey('agpeya.marks.v1'), true);
  assert.equal(syncRecords.isContentKey('agpeya.fastlog.v1'), false);
});
test('جسر: العدّاد وأيامه بيفضلوا منفصلين', () => {
  const raw = JSON.stringify({ count: 27, cycles: 12, target: 41, days: { '2026-12-13': 33 } });
  const map = syncRecords.toRecords('agpeya.tasbeha.v1', raw, 100);
  assert.equal(map.count.v, 27);
  assert.equal(map['day:2026-12-13'].v, 33);
  const back = JSON.parse(syncRecords.fromRecords('agpeya.tasbeha.v1', map, raw));
  assert.equal(back.count, 27);
  assert.equal(back.days['2026-12-13'], 33);
});
test('جسر: موضع القراءة لكل ساعة سجل لوحده', () => {
  const raw = JSON.stringify({ lastHourId: 'prime', progress: { prime: { sectionIndex: 3, updatedAt: '2026-12-13T09:00:00.000Z' }, vespers: { sectionIndex: 1 } } });
  const map = syncRecords.toRecords('agpeya.reading.v1', raw, 100);
  assert.equal(map['hour:prime'].v.sectionIndex, 3);
  assert.equal(map['hour:vespers'].v.sectionIndex, 1);
  assert.equal(map.lastHourId.v, 'prime');
  const back = JSON.parse(syncRecords.fromRecords('agpeya.reading.v1', map, raw));
  assert.equal(back.progress.prime.sectionIndex, 3);
});
test('جسر: الدمج بعد التحويل بيدي نفس القيمة', () => {
  const localRaw = JSON.stringify({ days: ['2026-12-13'] });
  const remoteRaw = JSON.stringify({ days: ['2026-12-14'] });
  const local = syncRecords.toRecords('agpeya.fastlog.v1', localRaw, 100);
  const remote = syncRecords.toRecords('agpeya.fastlog.v1', remoteRaw, 200);
  const merged = syncMerge.mergeRecordMaps(local, remote).merged;
  const raw = syncRecords.fromRecords('agpeya.fastlog.v1', merged, localRaw);
  assert.deepEqual(JSON.parse(raw).days, ['2026-12-13', '2026-12-14']);
});


const fakeConfig = { projectId: 'agpeya-test', apiKey: 'k', authDomain: 'x', appId: 'a' };
function fakeFetcher(server) {
  return async (url, init) => {
    const key = url.split('/').pop();
    if (init.method === 'GET') {
      if (!(key in server)) return { ok: false, status: 404, json: async () => ({}) };
      return { ok: true, status: 200, json: async () => server[key] };
    }
    if (init.method === 'PATCH') {
      server[key] = JSON.parse(init.body);
      return { ok: true, status: 200, json: async () => server[key] };
    }
    return { ok: false, status: 400, json: async () => ({}) };
  };
}
function memStorage(initial) {
  const map = new Map(Object.entries(initial || {}));
  return { getItem: (k) => (map.has(k) ? map.get(k) : null), setItem: (k, v) => { map.set(k, v); }, dump: () => Object.fromEntries(map) };
}

test('مزامنة: رابط المستند صح', () => {
  assert.equal(
    syncFirestore.documentUrl(fakeConfig, 'uid1', 'agpeya.fastlog.v1'),
    'https://firestore.googleapis.com/v1/projects/agpeya-test/databases/(default)/documents/users/uid1/data/agpeya.fastlog.v1',
  );
});
test('مزامنة: تشفير المستند وفكّه بيرجع نفس الخريطة', () => {
  const map = { '2026-12-13': { v: true, t: 100 }, x: { v: null, t: 200, d: true } };
  const decoded = syncFirestore.decodeDocument(syncFirestore.encodeDocument(map));
  assert.deepEqual(decoded, map);
});
test('مزامنة: مستند بايظ بيرجع خريطة فاضية', () => {
  assert.deepEqual(syncFirestore.decodeDocument(null), {});
  assert.deepEqual(syncFirestore.decodeDocument({ fields: {} }), {});
  assert.deepEqual(syncFirestore.decodeDocument({ fields: { json: { stringValue: 'مش JSON' } } }), {});
});
test('مزامنة: سجل من غير وقت بيتشال', () => {
  const doc = { fields: { json: { stringValue: JSON.stringify({ a: { v: 1 }, b: { v: 2, t: 5 } }) } } };
  assert.deepEqual(Object.keys(syncFirestore.decodeDocument(doc)), ['b']);
});
test('مزامنة: دورة كاملة بترفع المحلي وتنزّل الريموت', async () => {
  const server = {};
  const fetcher = fakeFetcher(server);
  const storage = memStorage({ 'agpeya.fastlog.v1': JSON.stringify({ days: ['2026-12-13'] }) });
  const result = await syncOnce.syncOnce({ config: fakeConfig, uid: 'u', token: 't', storage, fetcher, now: 1000, keys: ['agpeya.fastlog.v1'] });
  assert.equal(result.keys, 1);
  assert.equal(result.pushed, 1);
  assert.deepEqual(JSON.parse(storage.dump()['agpeya.fastlog.v1']).days, ['2026-12-13']);
});
test('مزامنة: السيرفر فيه يوم زيادة فبينزل على الجهاز', async () => {
  const server = { 'agpeya.fastlog.v1': { fields: { json: { stringValue: JSON.stringify({ '2026-12-14': { v: true, t: 900 } }) } } } };
  const storage = memStorage({ 'agpeya.fastlog.v1': JSON.stringify({ days: ['2026-12-13'] }) });
  const result = await syncOnce.syncOnce({ config: fakeConfig, uid: 'u', token: 't', storage, fetcher: fakeFetcher(server), now: 1000, keys: ['agpeya.fastlog.v1'] });
  assert.equal(result.applied, 1);
  assert.deepEqual(JSON.parse(storage.dump()['agpeya.fastlog.v1']).days, ['2026-12-13', '2026-12-14']);
});
test('مزامنة: التاني مرة مفيش رفع ولا تنزيل', async () => {
  const server = {};
  const storage = memStorage({ 'agpeya.fastlog.v1': JSON.stringify({ days: ['2026-12-13'] }) });
  const deps = { config: fakeConfig, uid: 'u', token: 't', storage, fetcher: fakeFetcher(server), now: 1000, keys: ['agpeya.fastlog.v1'] };
  await syncOnce.syncOnce(deps);
  const second = await syncOnce.syncOnce(deps);
  assert.equal(second.pushed, 0);
  assert.equal(second.applied, 0);
});
test('مزامنة: مفتاح فاشل ما بيوقفش الباقي', async () => {
  const server = { 'agpeya.fastgoal.v1': { fields: { json: { stringValue: JSON.stringify({ g: { v: 20, t: 500 } }) } } } };
  const base = fakeFetcher(server);
  const fetcher = async (url, init) => {
    if (url.endsWith('agpeya.fastlog.v1') && init.method === 'GET') return { ok: false, status: 500, json: async () => ({}) };
    return base(url, init);
  };
  const storage = memStorage({ 'agpeya.fastlog.v1': JSON.stringify({ days: ['2026-12-13'] }) });
  const result = await syncOnce.syncOnce({ config: fakeConfig, uid: 'u', token: 't', storage, fetcher, now: 1000, keys: ['agpeya.fastlog.v1', 'agpeya.fastgoal.v1'] });
  assert.equal(result.errors.length, 1);
  assert.equal(result.keys, 1);
  assert.ok(result.errors[0].includes('agpeya.fastlog.v1'));
});
test('مزامنة: الحذف من السيرفر بيوصل للجهاز', async () => {
  const server = { 'agpeya.fastlog.v1': { fields: { json: { stringValue: JSON.stringify({ '2026-12-13': { v: null, t: 900, d: true } }) } } } };
  // الجهاز شاف السجل ده قبل كده (الوقت ٨٠٠ في الذاكرة) وما عدّلوش، فالحذف الأحدث بيكسب.
  const meta = JSON.stringify({ 'agpeya.fastlog.v1': { times: { '2026-12-13': 800 }, values: { '2026-12-13': JSON.stringify([true, false]) } } });
  const storage = memStorage({ 'agpeya.fastlog.v1': JSON.stringify({ days: ['2026-12-13'] }), 'agpeya.sync.v1': meta });
  await syncOnce.syncOnce({ config: fakeConfig, uid: 'u', token: 't', storage, fetcher: fakeFetcher(server), now: 1000, keys: ['agpeya.fastlog.v1'] });
  assert.deepEqual(JSON.parse(storage.dump()['agpeya.fastlog.v1']).days, []);
});
test('مزامنة: تعديل محلي جديد بيغلب السيرفر القديم', async () => {
  const server = { 'agpeya.fastlog.v1': { fields: { json: { stringValue: JSON.stringify({ '2026-12-13': { v: true, t: 800 } }) } } } };
  // الذاكرة فاضية = السجل ده جديد على الجهاز، فبيتختم بدلوقتي (١٠٠٠) وبيكسب.
  const storage = memStorage({ 'agpeya.fastlog.v1': JSON.stringify({ days: ['2026-12-14'] }) });
  const out = await syncOnce.syncOnce({ config: fakeConfig, uid: 'u', token: 't', storage, fetcher: fakeFetcher(server), now: 1000, keys: ['agpeya.fastlog.v1'] });
  assert.equal(out.pushed, 1);
  assert.deepEqual(JSON.parse(storage.dump()['agpeya.fastlog.v1']).days, ['2026-12-13', '2026-12-14']);
});
test('مزامنة: السجل اللي ما اتغيّرش بيحافظ على وقته القديم', () => {
  const meta = { k: { times: { a: 500 }, values: { a: JSON.stringify([1, false]) } } };
  const stamped = syncMeta.stampLocal('k', { a: { v: 1, t: 0 } }, meta, 9999);
  assert.equal(stamped.a.t, 500);
});
test('مزامنة: السجل اللي اتغيّر بياخد وقت دلوقتي', () => {
  const meta = { k: { times: { a: 500 }, values: { a: JSON.stringify([1, false]) } } };
  const stamped = syncMeta.stampLocal('k', { a: { v: 2, t: 0 } }, meta, 9999);
  assert.equal(stamped.a.t, 9999);
});
test('مزامنة: الذاكرة البايظة بترجع فاضية', () => {
  assert.deepEqual(syncMeta.parseMeta('{بايب'), {});
  assert.deepEqual(syncMeta.parseMeta(null), {});
});
test('مزامنة: الذاكرة بتتحفظ وبتتقري زي ما هي', () => {
  const meta = syncMeta.rememberMeta('k', { a: { v: 1, t: 500 } }, {});
  const round = syncMeta.parseMeta(syncMeta.serializeMeta(meta));
  assert.equal(round.k.times.a, 500);
  assert.equal(round.k.values.a, JSON.stringify([1, false]));
});


test('خدمة: الميزة مش متاحة من غير إعدادات', () => {
  const state = syncService.syncState(memStorage({}), false, null);
  assert.equal(state.available, false);
  assert.equal(state.enabled, false);
});
test('خدمة: مفتاح التشغيل ما بيفتحش لو الميزة مش متاحة', () => {
  const storage = memStorage({});
  const state = syncService.setSyncEnabled(storage, true, null);
  assert.equal(state.enabled, false);
  assert.equal(storage.dump()['agpeya.sync.on.v1'], undefined);
});
test('خدمة: التشغيل والقفل بيتحفظوا', () => {
  const storage = memStorage({});
  assert.equal(syncService.setSyncEnabled(storage, true, fakeConfig).enabled, true);
  assert.equal(syncService.setSyncEnabled(storage, false, fakeConfig).enabled, false);
});
test('خدمة: من غير ما يشغّلها المستخدم مفيش طلب شبكة', async () => {
  let calls = 0;
  const fetcher = async () => { calls += 1; return { ok: true, status: 200, json: async () => ({}) }; };
  const out = await syncService.runSync({ config: fakeConfig, uid: 'u', token: 't', storage: memStorage({}), fetcher, now: 1 });
  assert.equal(out.status, 'off');
  assert.equal(calls, 0);
});
test('خدمة: من غير تسجيل دخول مفيش طلب شبكة', async () => {
  let calls = 0;
  const fetcher = async () => { calls += 1; return { ok: true, status: 200, json: async () => ({}) }; };
  const out = await syncService.runSync({ config: fakeConfig, uid: null, token: null, storage: memStorage({ 'agpeya.sync.on.v1': 'on' }), fetcher, now: 1 });
  assert.equal(out.status, 'signed-out');
  assert.equal(calls, 0);
});
test('خدمة: الشروط كاملة → دورة مزامنة فعلية', async () => {
  const server = {};
  const storage = memStorage({ 'agpeya.sync.on.v1': 'on', 'agpeya.fastlog.v1': JSON.stringify({ days: ['2026-12-13'] }) });
  const out = await syncService.runSync({ config: fakeConfig, uid: 'u', token: 't', storage, fetcher: fakeFetcher(server), now: 1000 });
  assert.equal(out.status, 'done');
  assert.ok(out.result.pushed >= 1);
});
test('خدمة: الميزة مش متاحة → unavailable', async () => {
  const out = await syncService.runSync({ config: null, uid: 'u', token: 't', storage: memStorage({ 'agpeya.sync.on.v1': 'on' }), fetcher: fakeFetcher({}), now: 1 });
  assert.equal(out.status, 'unavailable');
});

test('مزامنة: مسح مستند بيستخدم DELETE على نفس المسار', async () => {
  const seen = [];
  const fetcher = async (url, init) => {
    seen.push({ url, method: init.method });
    return { ok: true, status: 200, json: async () => ({}) };
  };
  await syncFirestore.deleteRecord(fakeConfig, 'uid1', 'tok', 'agpeya.fastlog.v1', fetcher);
  assert.equal(seen.length, 1);
  assert.equal(seen[0].method, 'DELETE');
  assert.equal(seen[0].url, syncFirestore.documentUrl(fakeConfig, 'uid1', 'agpeya.fastlog.v1'));
});
test('مزامنة: مسح مستند مش موجود (٤٠٤) بيعتبر نجاح', async () => {
  const fetcher = async () => ({ ok: false, status: 404, json: async () => ({}) });
  await syncFirestore.deleteRecord(fakeConfig, 'uid1', 'tok', 'k', fetcher);
});
test('خدمة: مسح نسخة السيرفر بيمسح كل المفاتيح وبيبلّغ بالعدد', async () => {
  const seen = [];
  const fetcher = async (url, init) => {
    seen.push({ url, method: init.method });
    return { ok: true, status: 200, json: async () => ({}) };
  };
  const out = await syncService.deleteServerCopy({
    config: fakeConfig,
    uid: 'u',
    token: 't',
    storage: memStorage({ 'agpeya.sync.on.v1': 'on' }),
    fetcher,
  });
  assert.equal(out.status, 'done');
  assert.equal(out.errors, 0);
  assert.equal(out.deleted, syncRecords.SYNC_KEYS.length);
  assert.ok(seen.every((call) => call.method === 'DELETE'));
});
test('خدمة: مسح نسخة السيرفر من غير تسجيل دخول مبيبعش أي طلب', async () => {
  let calls = 0;
  const fetcher = async () => { calls += 1; return { ok: true, status: 200, json: async () => ({}) }; };
  const out = await syncService.deleteServerCopy({ config: fakeConfig, uid: null, token: null, storage: memStorage({}), fetcher });
  assert.equal(out.status, 'signed-out');
  assert.equal(calls, 0);
});
test('خدمة: مفتاح فشل في المسح مش بيوقف الباقي', async () => {
  let n = 0;
  const fetcher = async () => {
    n += 1;
    if (n === 2) return { ok: false, status: 500, json: async () => ({}) };
    return { ok: true, status: 200, json: async () => ({}) };
  };
  const out = await syncService.deleteServerCopy({ config: fakeConfig, uid: 'u', token: 't', storage: memStorage({ 'agpeya.sync.on.v1': 'on' }), fetcher });
  assert.equal(out.status, 'done');
  assert.equal(out.errors, 1);
  assert.equal(out.deleted, syncRecords.SYNC_KEYS.length - 1);
});

test('مزامنة: بيانات التطبيق الحقيقية بتتقرا من التخزين وبتترفع', async () => {
  const server = {};
  const storage = memStorage({
    'agpeya.sync.on.v1': 'on',
    'agpeya.fastlog.v1': JSON.stringify({ days: ['2026-12-10', '2026-12-11'] }),
    'agpeya.tasbeha.v1': JSON.stringify({ count: 27, cycles: 12, target: 41, days: { '2026-12-13': 27 } }),
    'agpeya.marks.v1': JSON.stringify([
      {
        id: 'm1', hourId: 'prime', sectionIndex: 0, paragraphIndex: 0, start: 0, end: 5, lang: 'ar',
        quote: 'نص', note: null, name: null, starred: true,
        sectionTitle: { ar: null, en: null }, savedAt: '2026-12-13T10:00:00Z', updatedAt: '2026-12-13T10:00:00Z',
      },
    ]),
    'agpeya.fastgoal.v1': JSON.stringify({ goals: { '2026-12-10': 14 } }),
    'agpeya.reading.v1': JSON.stringify({ lastHourId: 'prime', progress: { prime: { section: 2 } } }),
  });
  const out = await syncOnce.syncOnce({ config: fakeConfig, uid: 'u', token: 't', storage, fetcher: fakeFetcher(server), now: 1000 });
  assert.equal(out.errors.length, 0);
  assert.ok(out.pushed >= 5, 'pushed=' + out.pushed);
  assert.ok('agpeya.marks.v1' in server, 'marks not pushed');
  assert.ok('agpeya.fastlog.v1' in server, 'fastlog not pushed');
  const pushed = server['agpeya.fastlog.v1'];
  const json = pushed.fields.json.stringValue;
  assert.ok(json.includes('2026-12-10'), 'fastlog days missing');
});
test('مزامنة: مفضلة الساعات بتتقرا وبتترفع وبتترجع مصفوفة', () => {
  const raw = JSON.stringify(['prime', 'compline']);
  const map = syncRecords.toRecords('agpeya.hourFavorites.v1', raw);
  assert.deepEqual(Object.keys(map).sort(), ['compline', 'prime']);
  assert.equal(syncRecords.fromRecords('agpeya.hourFavorites.v1', map, raw), JSON.stringify(['prime', 'compline']));
});
test('مزامنة: كل مفاتيح المزامنة موجودة في التخزين اللي التطبيق بيكتب فيه', () => {
  const keys = syncRecords.SYNC_KEYS;
  assert.equal(keys.length, 10);
  for (const key of keys) assert.ok(key.startsWith('agpeya.') && key.endsWith('.v1'), key);
});


// ─── المزامنة: أول مزامنة على جهاز جديد ما بتمسحش بيانات السيرفر ───

const tasbehaKey = 'agpeya.tasbeha.v1';
function tasbehaDoc(count) {
  return JSON.stringify({ count, cycles: 3, target: 41, days: { '2026-12-10': count } });
}
function serverTasbeha(server) {
  return JSON.parse(server[tasbehaKey].fields.json.stringValue);
}

test('مزامنة: أول مزامنة والسجل على السيرفر → الوقت صفر عشان السيرفر يكسب', () => {
  const stamped = syncMeta.stampLocal(tasbehaKey, { count: { v: 5, t: 0 } }, {}, 9999, { count: { v: 100, t: 900 } });
  assert.equal(stamped.count.t, 0);
});
test('مزامنة: أول مزامنة والسجل مش على السيرفر → وقت حقيقي مش صفر', () => {
  const stamped = syncMeta.stampLocal(tasbehaKey, { count: { v: 5, t: 0 } }, {}, 9999, {});
  assert.equal(stamped.count.t, 9999);
});
test('مزامنة: إشارات اتخزنت بالشكل القديم بتتقري برضه', () => {
  const old = JSON.stringify({ marks: [{ id: 'prime:0:0:0-5:ar', hourId: 'prime', sectionIndex: 0, paragraphIndex: 0, lang: 'ar', start: 0, end: 5, quote: 'نص', savedAt: '2026-12-13T10:00:00.000Z' }] });
  assert.equal(marksStore.parseMarks(old).length, 1);
});
test('مزامنة: إشارات بتنزل من السيرفر لازم تقراها المخزن', () => {
  const raw = syncRecords.fromRecords('agpeya.marks.v1', { a: { v: { id: 'a' }, t: 5 } }, null);
  assert.ok(Array.isArray(JSON.parse(raw)), 'الإشارات اتكتبت في شكل المخزن مش بيقراه');
});
test('مزامنة: بعد أول مزامنة، تعديل حقيقي بياخد وقت دلوقتي', () => {
  const meta = syncMeta.rememberMeta(tasbehaKey, { count: { v: 5, t: 0 } }, {});
  const unchanged = syncMeta.stampLocal(tasbehaKey, { count: { v: 5, t: 0 } }, meta, 9999);
  assert.equal(unchanged.count.t, 0);
  const changed = syncMeta.stampLocal(tasbehaKey, { count: { v: 6, t: 0 } }, meta, 9999);
  assert.equal(changed.count.t, 9999);
});
test('مزامنة: جهاز تاني أول مزامنة مش بيقلب عدّاد السيرفر', async () => {
  const server = {};
  // جهاز أ: عدّاد ١٠٠ اترفع
  await syncOnce.syncOnce({
    config: fakeConfig, uid: 'u', token: 't', now: 1000, keys: [tasbehaKey],
    storage: memStorage({ [tasbehaKey]: tasbehaDoc(100) }), fetcher: fakeFetcher(server),
  });
  assert.equal(serverTasbeha(server).count.v, 100);
  // جهاز ب: نفس الحساب، عنده عدّاد قديم ٥، أول مزامنة ليه
  const deviceB = memStorage({ [tasbehaKey]: tasbehaDoc(5) });
  const out = await syncOnce.syncOnce({
    config: fakeConfig, uid: 'u', token: 't', now: 5000, keys: [tasbehaKey],
    storage: deviceB, fetcher: fakeFetcher(server),
  });
  assert.equal(out.applied, 1, 'جهاز ب ما نزّلش نسخة السيرفر');
  assert.equal(serverTasbeha(server).count.v, 100, 'السيرفر اتكتب عليه العدّاد الأقدم');
  assert.equal(JSON.parse(deviceB.dump()[tasbehaKey]).count, 100);
});
test('مزامنة: تعديل حقيقي بعد أول مزامنة بيغلب السيرفر', async () => {
  const server = {};
  const storage = memStorage({ [tasbehaKey]: tasbehaDoc(100) });
  const deps = { config: fakeConfig, uid: 'u', token: 't', keys: [tasbehaKey], storage, fetcher: fakeFetcher(server) };
  await syncOnce.syncOnce({ ...deps, now: 1000 });
  storage.setItem(tasbehaKey, tasbehaDoc(120));
  await syncOnce.syncOnce({ ...deps, now: 2000 });
  assert.equal(serverTasbeha(server).count.v, 120);
});

// ─── المزامنة: سطر التشخيص لكل مفتاح ───

test('مزامنة: سطر لكل مفتاح فيه عدد المحلي والسيرفر والاتجاه', async () => {
  const server = {};
  const storage = memStorage({ [tasbehaKey]: tasbehaDoc(7) });
  const out = await syncOnce.syncOnce({
    config: fakeConfig, uid: 'u', token: 't', now: 1000, storage,
    fetcher: fakeFetcher(server), keys: [tasbehaKey],
  });
  assert.equal(out.detail.length, 1);
  assert.ok(out.detail[0].startsWith('tasbeha '), out.detail[0]);
  assert.ok(out.detail[0].includes('L4'), out.detail[0]);
  assert.ok(out.detail[0].includes('R0'), out.detail[0]);
  assert.ok(out.detail[0].includes('↑'), out.detail[0]);
});
test('مزامنة: المفتاح اللي بيفشل بيظهر في سطر التشخيص', async () => {
  const fetcher = async () => ({ ok: false, status: 500, json: async () => ({}) });
  const out = await syncOnce.syncOnce({
    config: fakeConfig, uid: 'u', token: 't', now: 1000, keys: [tasbehaKey],
    storage: memStorage({ [tasbehaKey]: tasbehaDoc(1) }), fetcher,
  });
  assert.equal(out.detail.length, 1);
  assert.ok(out.detail[0].includes('✗'), out.detail[0]);
});

// ─── المزامنة: ٤٠٤ مش كلها مستند ناقص ───

test('مزامنة: ٤٠٤ «المستند مش موجود» مش خطأ', async () => {
  const fetcher = async () => ({
    ok: false, status: 404,
    json: async () => ({ error: { status: 'NOT_FOUND', message: 'Document `projects/p/databases/(default)/documents/users/u/data/k` not found.' } }),
  });
  const map = await syncFirestore.pullRecords(fakeConfig, 'u', 't', tasbehaKey, fetcher);
  assert.deepEqual(map, {});
});
test('مزامنة: ٤٠٤ «قاعدة البيانات مش موجودة» بتطلع خطأ واضح', async () => {
  const fetcher = async () => ({
    ok: false, status: 404,
    json: async () => ({ error: { status: 'NOT_FOUND', message: 'The database (default) does not exist for project `p`.' } }),
  });
  await assert.rejects(
    () => syncFirestore.pullRecords(fakeConfig, 'u', 't', tasbehaKey, fetcher),
    /does not exist/,
  );
});

// ─── مؤقّت المزامنة ───

function fakeClock() {
  let next = 0;
  const jobs = new Map();
  return {
    setTimer(fn) { const id = next++; jobs.set(id, fn); return id; },
    clearTimer(id) { jobs.delete(id); },
    tick() { const run = [...jobs.values()]; jobs.clear(); for (const fn of run) fn(); },
    pending() { return jobs.size; },
  };
}
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

test('trigger: مفيش دورة والشروط مش متحققة', async () => {
  const clock = fakeClock();
  let runs = 0;
  const trigger = syncTrigger.createSyncTrigger({
    canRun: () => false,
    run: async () => { runs += 1; return { applied: 0 }; },
    setTimer: clock.setTimer, clearTimer: clock.clearTimer,
  }, 1000);
  trigger.notify();
  clock.tick();
  await settle();
  assert.equal(runs, 0);
});
test('trigger: خمس تعديلات ورا بعض = دورة واحدة', async () => {
  const clock = fakeClock();
  let runs = 0;
  const trigger = syncTrigger.createSyncTrigger({
    canRun: () => true,
    run: async () => { runs += 1; return { applied: 0 }; },
    setTimer: clock.setTimer, clearTimer: clock.clearTimer,
  }, 1000);
  for (let i = 0; i < 5; i += 1) trigger.notify();
  assert.equal(clock.pending(), 1, 'المؤقّت اتراكم');
  clock.tick();
  await settle();
  assert.equal(runs, 1);
  trigger.stop();
});
test('trigger: مفيش دورتين في نفس الوقت، والتعديل الوسطاني بيعمل دورة زيادة', async () => {
  const clock = fakeClock();
  let runs = 0;
  let concurrent = 0;
  let maxConcurrent = 0;
  let release = null;
  const trigger = syncTrigger.createSyncTrigger({
    canRun: () => true,
    run: async () => {
      runs += 1;
      concurrent += 1;
      maxConcurrent = Math.max(maxConcurrent, concurrent);
      await new Promise((resolve) => { release = resolve; });
      concurrent -= 1;
      return { applied: 0 };
    },
    setTimer: clock.setTimer, clearTimer: clock.clearTimer,
  }, 1000);
  trigger.notify();
  clock.tick();
  await settle();
  assert.equal(runs, 1);
  trigger.notify();
  trigger.notify();
  release();
  await settle();
  assert.equal(clock.pending(), 1, 'التعديل اللي وسط الدورة ضاع');
  clock.tick();
  await settle();
  assert.equal(runs, 2);
  release();
  await settle();
  assert.equal(maxConcurrent, 1, 'دورتين اشتغلوا في نفس الوقت');
  trigger.stop();
});
test('trigger: stop بيقفل المؤقّت', async () => {
  const clock = fakeClock();
  let runs = 0;
  const trigger = syncTrigger.createSyncTrigger({
    canRun: () => true,
    run: async () => { runs += 1; return { applied: 0 }; },
    setTimer: clock.setTimer, clearTimer: clock.clearTimer,
  }, 1000);
  trigger.notify();
  trigger.stop();
  assert.equal(clock.pending(), 0);
  await settle();
  assert.equal(runs, 0);
});
test('trigger: onApplied بيشتغل بس لما فيه حاجة اتنزّلت', async () => {
  const clock = fakeClock();
  const applied = [];
  let next = 0;
  const trigger = syncTrigger.createSyncTrigger({
    canRun: () => true,
    run: async () => { next += 1; return { applied: next === 1 ? 3 : 0 }; },
    setTimer: clock.setTimer, clearTimer: clock.clearTimer,
    onApplied: (count) => applied.push(count),
  }, 1000);
  trigger.notify();
  clock.tick();
  await settle();
  trigger.notify();
  clock.tick();
  await settle();
  assert.deepEqual(applied, [3]);
  trigger.stop();
});

// ─── إشارة التعديل ───

test('إشارة التعديل: المفاتيح اللي مش بتتزامن مش بتنادي', () => {
  let calls = 0;
  const off = syncSignal.subscribeLocalWrites(() => { calls += 1; });
  syncSignal.notifyLocalWrite('agpeya.sync.v1');
  syncSignal.notifyLocalWrite('agpeya.settings.v1');
  syncSignal.notifyLocalWrite('agpeya.sync.session.v1');
  assert.equal(calls, 0);
  syncSignal.notifyLocalWrite(tasbehaKey);
  assert.equal(calls, 1);
  off();
  syncSignal.notifyLocalWrite(tasbehaKey);
  assert.equal(calls, 1);
});

// ─── إعادة تحميل المخازن بعد السحب ───

const sampleMark = {
  id: 'prime:0:0:0-5:ar', hourId: 'prime', sectionIndex: 0, paragraphIndex: 0, lang: 'ar',
  start: 0, end: 5, quote: 'باسم الآب', note: null, name: null, starred: false,
  sectionTitle: { ar: null, en: null },
  savedAt: '2026-12-13T10:00:00.000Z', updatedAt: '2026-12-13T10:00:00.000Z',
};

test('reload: السجل اللي اتنزّل من السيرفر بيوصل للمخزن من غير إعادة تشغيل', async () => {
  const server = {};
  // جهاز أ بيرفع إشارة
  await syncOnce.syncOnce({
    config: fakeConfig, uid: 'u', token: 't', now: 1000, keys: ['agpeya.marks.v1'],
    storage: memStorage({ 'agpeya.marks.v1': JSON.stringify([sampleMark]) }), fetcher: fakeFetcher(server),
  });
  assert.ok('agpeya.marks.v1' in server, 'الإشارة ما اترفعتش');

  // جهاز ب: المخزن فاضي، والمزامنة بتنزّل الإشارة
  const deviceB = memStorage({});
  const store = new marksStore.MarksStore(deviceB);
  await store.hydrate();
  assert.equal(store.getState().length, 0);

  const off = syncReload.registerSyncedStore({ flush: () => store.flush(), reload: () => store.hydrate() });
  try {
    const out = await syncOnce.syncOnce({
      config: fakeConfig, uid: 'u', token: 't', now: 2000, keys: ['agpeya.marks.v1'],
      storage: deviceB, fetcher: fakeFetcher(server),
    });
    assert.equal(out.applied, 1, 'الإشارة ما اتنزّلتش للتخزين');
    // من غير إعادة تحميل، الشاشة لسه شايفة الفاضي — ده العيب الأصلي.
    assert.equal(store.getState().length, 0);
    await syncReload.reloadSyncedStores();
    assert.equal(store.getState().length, 1, 'الإشارة ما وصلتش للمخزن');
    assert.equal(store.getState()[0].id, sampleMark.id);
  } finally {
    off();
  }
});
test('reload: المخزن اللي عنده تعديل لسه مااتكتبش بيتساب', async () => {
  let reloads = 0;
  const off = syncReload.registerSyncedStore({ reload: () => { reloads += 1; }, hasPending: () => true });
  try {
    await syncReload.reloadSyncedStores();
  } finally {
    off();
  }
  assert.equal(reloads, 0);
});
test('reload: flushSyncedStores بيكتب التعديلات المعلّقة', async () => {
  let flushed = 0;
  const off = syncReload.registerSyncedStore({ flush: () => { flushed += 1; }, reload: () => {} });
  try {
    await syncReload.flushSyncedStores();
  } finally {
    off();
  }
  assert.equal(flushed, 1);
});

await Promise.all(pending);

console.log('\n' + passed + ' اختبار ناجح، ' + failures.length + ' فاشل');
if (failures.length) {
  for (const failure of failures) console.error('FAIL ' + failure);
  process.exit(1);
}
