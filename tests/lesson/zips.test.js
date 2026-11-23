// 23.11: у переделанных уроков JS задания в папках обновили, а архивы (их скачивают ученики) — нет: на сайте лежали
// старые задания без «Зачем» и «Как». Архив каждой практики должен совпадать с её папкой (собирает course/scripts/build.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';

const COURSE = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../course');
const PARTS = ['joint', 'solo', 'homework'];
const walk = (d, base = d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.name === '.DS_Store' ? []
  : e.isDirectory() ? walk(path.join(d, e.name), base) : [path.relative(base, path.join(d, e.name))]));

test('архивы практик совпадают с папками заданий (ученик скачивает то же, что в уроке)', () => {
  const stale = [];
  for (const t of fs.readdirSync(COURSE).filter((d) => /^[a-z]+$/.test(d) && fs.statSync(path.join(COURSE, d)).isDirectory())) {
    for (const n of fs.readdirSync(path.join(COURSE, t)).filter((d) => /^\d\d$/.test(d))) {
      const mat = path.join(COURSE, t, n, 'materials');
      for (const part of PARTS) {
        const dir = path.join(mat, part), zip = path.join(mat, part + '.zip');
        if (!fs.existsSync(dir) || !fs.existsSync(zip)) continue;
        // в архиве: путь → CRC32 (unzip -v); в папке — тот же список и те же CRC
        const inZip = new Map(execFileSync('unzip', ['-v', zip], { encoding: 'utf8' }).split('\n')
          .map((l) => l.trim().split(/\s+/)).filter((c) => c.length >= 8 && /^[0-9a-f]{8}$/.test(c[6]) && !c[7].endsWith('/')).map((c) => [c.slice(7).join(' '), c[6]]));
        for (const f of walk(dir)) {
          const crc = (zlib.crc32(fs.readFileSync(path.join(dir, f))) >>> 0).toString(16).padStart(8, '0');
          if (inZip.get(part + '/' + f) !== crc) { stale.push(`${t}/${n} ${part}.zip: ${f}`); break; }
        }
      }
    }
  }
  assert.deepEqual(stale, [], 'пересоберите: node course/scripts/build.mjs');
});
