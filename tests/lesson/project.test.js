// Проект урока (SPEC.md §7.40, docs/PRACTICE.md): разбор файлов на печатаемые части, проверка знака и правила всех проектов курса.
// Как каждый шаг работает в браузере: tests/ui/projects.test.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parse, assemble, wanted, judge } from '../../web/project/parts.js';
import { rules } from '../../scripts/check-project.mjs';

const C = new URL('../../course/', import.meta.url);
const ids = fs.readdirSync(C).flatMap((t) => (fs.statSync(new URL(t, C)).isDirectory() ? fs.readdirSync(new URL(t + '/', C)) : []).map((n) => `${t}/${n}`)).filter((id) => fs.existsSync(new URL(id + '/project/project.json', C)));

test('части файла: метки всех трёх языков, в собранном файле меток и будущих шагов нет', () => {
  const p = { 'a.js': parse('const a = 1;\n// ▸ 1\n  let b = 2;\n\n  b++;\n// ◂\nend();'), 'a.css': parse('/* ▸ 2 */\nh1 { color: red; }\n/* ◂ */'), 'a.html': parse('<b>\n<!-- ▸ 3 -->\n<i></i>\n<!-- ◂ -->\n</b>') };
  assert.deepEqual(assemble(p, 1), { 'a.js': 'const a = 1;\n  let b = 2;\n\n  b++;\nend();', 'a.css': '', 'a.html': '<b>\n</b>' });
  assert.equal(assemble(p, 3)['a.html'], '<b>\n<i></i>\n</b>');
  assert.equal(wanted(p['a.js'][1].text), 'let b = 2;\nb++;', 'отступы и пустые строки не печатают');
  assert.throws(() => parse('// ▸ 1\nx'), /не закрыт/);
});

test('знак: «умная» кавычка телефона верна, русская раскладка не ошибка, пробел в начале строки не считается', () => {
  assert.equal(judge('a"б', 0, 'a'), 'ok');
  assert.equal(judge('a"б', 1, '“'), 'ok');
  assert.equal(judge('a"б', 0, 'ф'), 'ru');
  assert.equal(judge('a"б', 2, 'в'), 'bad', 'там, где в коде русская буква, неверная русская это ошибка');
  assert.equal(judge('a\nb', 2, ' '), '');
  assert.equal(judge('a b', 1, 'b'), 'bad');
});

for (const id of ids) test(`проект ${id} по правилам docs/PRACTICE.md`, () => assert.deepEqual(rules(id).bad, []));
