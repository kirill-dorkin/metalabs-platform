// 16.11: в тесте урока у вопроса ссылка «к слайду» — /html/12/#media (id, метка или раздел слайда), а презентация понимала
// только номер (#7) — все 638 таких ссылок курса открывали обложку. Теперь engine.js fromHash ищет id → метку → раздел.
// Здесь — что каждая ссылка из quiz.json находит слайд урока тем же правилом.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const COURSE = path.join(import.meta.dirname, '..', '..', 'course');
const find = (slides, ref) => {
  const k = String(ref).trim().toLowerCase();
  if (/^\d+$/.test(k)) return Number(k) >= 1 && Number(k) <= slides.length ? Number(k) - 1 : -1;
  for (const f of ['id', 'tag', 'section']) { const i = slides.findIndex((s) => String(s[f] || '').toLowerCase() === k); if (i >= 0) return i; }
  return -1;
};

test('ссылки «к слайду» из тестов уроков ведут на слайд урока, а не на обложку', () => {
  const bad = [];
  let n = 0;
  for (const t of fs.readdirSync(COURSE)) {
    const dir = path.join(COURSE, t);
    if (!fs.statSync(dir).isDirectory()) continue;
    for (const l of fs.readdirSync(dir)) {
      const q = path.join(dir, l, 'quiz.json'), js = path.join(dir, l, 'lesson.js');
      if (!fs.existsSync(q) || !fs.existsSync(js)) continue;
      const ctx = { window: {} };
      vm.runInNewContext(fs.readFileSync(js, 'utf8'), ctx);
      const slides = ctx.window.LESSON.slides;
      for (const x of JSON.parse(fs.readFileSync(q, 'utf8')).questions || []) {
        if (!x.slide) continue;
        n++;
        if (find(slides, x.slide) < 0) bad.push(`${t}/${l}: «${x.slide}»`);
      }
    }
  }
  assert.ok(n > 100, 'ссылок найдено: ' + n);
  assert.deepEqual(bad, []);
});

test('движок презентации ищет слайд по id, метке и разделу (то же правило, что в тесте выше)', () => {
  const src = fs.readFileSync(path.join(COURSE, 'engine', 'engine.js'), 'utf8');
  assert.match(src, /for \(const f of \['id', 'tag', 'section'\]\)/, 'fromHash в engine.js');
});
