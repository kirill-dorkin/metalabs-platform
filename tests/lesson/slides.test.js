// Слайды по правилу «ничего необъявленного и непройденного» (course/scripts/lint-slides.mjs).
// Проверяются уроки, переделанные под это правило: в lesson.js стоит standard: 2.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { lintLesson } from '../../course/scripts/lint-slides.mjs';

const COURSE = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../course');

test('переделанные уроки JS: слайды без ошибок', () => {
  const ids = fs.readdirSync(path.join(COURSE, 'js')).filter((d) => /^\d\d$/.test(d)).map((d) => 'js/' + d)
    .filter((id) => /\bstandard:\s*2\b/.test(fs.readFileSync(path.join(COURSE, id, 'lesson.js'), 'utf8')));
  assert.ok(ids.length > 0, 'есть хотя бы один переделанный урок');
  for (const id of ids) assert.deepEqual(lintLesson(id).errors, [], id);
});

// 16.11: в подписи слайда (lead) и заголовке `код` не оформляется — на экране видны обратные кавычки (js/10, js/22).
test('переделанные уроки: в подписи и заголовке слайда нет `обратных кавычек`', () => {
  const bad = [];
  for (const t of fs.readdirSync(COURSE).filter((d) => /^[a-z]+$/.test(d) && fs.statSync(path.join(COURSE, d)).isDirectory())) {
    for (const n of fs.readdirSync(path.join(COURSE, t)).filter((d) => /^\d\d$/.test(d))) {
      const f = path.join(COURSE, t, n, 'lesson.js');
      if (!fs.existsSync(f) || !/\bstandard:\s*2\b/.test(fs.readFileSync(f, 'utf8'))) continue;
      const ctx = { window: {} };
      vm.runInNewContext(fs.readFileSync(f, 'utf8'), ctx);
      ctx.window.LESSON.slides.forEach((s, i) => ['lead', 'title'].forEach((k) => { if (/`(?![^`]*\$\{)[^`]+`/.test(s[k] || '')) bad.push(`${t}/${n} слайд ${i + 1} ${k}: ${s[k]}`); }));
    }
  }
  assert.deepEqual(bad, []);
});
