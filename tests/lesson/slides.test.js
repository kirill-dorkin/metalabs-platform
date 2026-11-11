// Слайды по правилу «ничего необъявленного и непройденного» (course/scripts/lint-slides.mjs).
// Проверяются уроки, переделанные под это правило: в lesson.js стоит standard: 2.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { lintLesson } from '../../course/scripts/lint-slides.mjs';

const COURSE = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../course');

test('переделанные уроки JS: слайды без ошибок', () => {
  const ids = fs.readdirSync(path.join(COURSE, 'js')).filter((d) => /^\d\d$/.test(d)).map((d) => 'js/' + d)
    .filter((id) => /\bstandard:\s*2\b/.test(fs.readFileSync(path.join(COURSE, id, 'lesson.js'), 'utf8')));
  assert.ok(ids.length > 0, 'есть хотя бы один переделанный урок');
  for (const id of ids) assert.deepEqual(lintLesson(id).errors, [], id);
});
