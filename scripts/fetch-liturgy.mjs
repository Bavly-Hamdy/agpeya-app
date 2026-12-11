#!/usr/bin/env node
/**
 * يبني بيانات «الطقس النهارده» من واجهة coptic.io العامة.
 *
 * المصدر: https://coptic.io — GET /api/readings/:date و GET /api/fasting/calendar/:year
 * المخرجات: src/core/liturgy/data/<سنة-ميلادية>.json (سجل مضغوط لكل يوم)
 *          /tmp/liturgy-raw/<التاريخ>.json (الرد الخام للتدقيق)
 *
 * التشغيل: node scripts/fetch-liturgy.mjs 2026 2029
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';

const FROM_YEAR = Number(process.argv[2] ?? 2026);
const TO_YEAR = Number(process.argv[3] ?? 2029);
const CONCURRENCY = 2;
const RAW_DIR = '/tmp/liturgy-raw';
const OUT_DIR = path.resolve('src/core/liturgy/data');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getJson(url, tries = 8) {
  for (let attempt = 1; attempt <= tries; attempt += 1) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
      if (res.status === 429) {
        const retryAfter = Number(res.headers.get('retry-after'));
        const wait = Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 3000 * attempt;
        console.log(`429 on ${url} — waiting ${wait}ms`);
        await sleep(wait);
        continue;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (err) {
      if (attempt === tries) throw new Error(`${url} failed: ${err.message}`);
      await sleep(500 * attempt);
    }
  }
  throw new Error(`gave up on ${url}`);
}

function isoDates(year) {
  const out = [];
  const d = new Date(Date.UTC(year, 0, 1));
  while (d.getUTCFullYear() === year) {
    out.push(d.toISOString().slice(0, 10));
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return out;
}

function compactReading(r) {
  const out = {};
  for (const key of [
    'Prophecies',
    'VPsalm',
    'VGospel',
    'MPsalm',
    'MGospel',
    'Pauline',
    'Catholic',
    'Acts',
    'LPsalm',
    'LGospel',
  ]) {
    if (r && r[key]) out[key] = r[key];
  }
  return out;
}

async function main() {
  await mkdir(RAW_DIR, { recursive: true });
  await mkdir(OUT_DIR, { recursive: true });

  const conflicts = [];

  for (let year = FROM_YEAR; year <= TO_YEAR; year += 1) {
    const outFile = path.join(OUT_DIR, `${year}.json`);
    if (existsSync(outFile) && !process.env.FORCE) {
      console.log(`skip ${year} (exists)`);
      continue;
    }

    const fastCalendar = await getJson(`https://api.coptic.io/api/fasting/calendar/${year}`);
    const fastByDate = new Map();
    for (const row of fastCalendar) fastByDate.set(row.date, row.description ?? null);

    const dates = isoDates(year);
    const days = new Array(dates.length);
    let done = 0;

    async function worker(queue) {
      while (queue.length) {
        const i = queue.shift();
        if (i === undefined) return;
        const date = dates[i];
        const rawPath = path.join(RAW_DIR, `${date}.json`);
        let raw;
        if (existsSync(rawPath)) {
          raw = JSON.parse(await readFile(rawPath, 'utf8'));
        } else {
          raw = await getJson(`https://api.coptic.io/api/readings/${date}`);
          await writeFile(rawPath, JSON.stringify(raw));
          await sleep(150);
        }
        const full = raw.fullDate ?? {};
        const celebrations = Array.isArray(raw.celebrations)
          ? raw.celebrations.map((c) => [c.name, c.type])
          : [];
        const fast = fastByDate.has(date) ? fastByDate.get(date) : null;

        const hasFeast = celebrations.some(([, type]) =>
          ['feast', 'majorFeast', 'minorFeast', 'lordlyFeast'].includes(type),
        );
        if (fast && hasFeast) conflicts.push({ date, fast, celebrations });

        days[i] = {
          d: date,
          c: [full.day ?? null, full.month ?? null, full.year ?? null],
          s: raw.season ?? null,
          sd: raw.seasonDay ?? null,
          cy: raw.cycle ?? null,
          f: fast,
          ce: celebrations,
          r: compactReading(raw.reference),
        };
        done += 1;
        if (done % 50 === 0) console.log(`${year}: ${done}/${dates.length}`);
      }
    }

    const queue = dates.map((_, i) => i);
    await Promise.all(Array.from({ length: CONCURRENCY }, () => worker(queue)));

    await writeFile(outFile, JSON.stringify(days));
    console.log(`wrote ${outFile} (${days.length} days)`);
  }

  if (conflicts.length) {
    console.log('\n--- days with both a fast and a feast ---');
    for (const c of conflicts) {
      console.log(`${c.date}  fast=${c.fast}  feasts=${c.celebrations.map((x) => x[0]).join(' | ')}`);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
