// Объяснение по частям (theory focus): шаг подсвечивает строки [от, до]. 29.11, Кирилл по «article и aside» (htmlx/14):
// «почему только открывающий выделился, а закрывающий нет». Теперь пара тега или скобки за пределами шага не гаснет.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const E = fs.readFileSync(new URL('../../course/engine/engine.js', import.meta.url), 'utf8');
const ctx = {};
vm.runInNewContext(E.slice(E.indexOf('const FOCUS_PAIRS'), E.indexOf('function codeWindow(')) + ';this.pairs = focusPairs;', ctx);
const pairs = (code, focus, lang) => [...ctx.pairs(code.split('\n'), focus, lang)].sort((a, b) => a - b);

test('подсвечен открывающий тег — и закрывающий; внутренности не подсвечиваются', () => {
  const html = '<section id="reviews">\n  <article>\n    <h3>Айгерим</h3>\n    <p>Чистая вода и тишина.</p>\n  </article>\n</section>\n\n<aside>\n  <h2>Сегодня на озере</h2>\n  <p>Вода +21°</p>\n</aside>';
  assert.deepEqual(pairs(html, [1, 1], 'html'), [6], 'section: открывающий на 1-й строке, закрывающий на 6-й');
  assert.deepEqual(pairs(html, [2, 5], 'html'), [], 'article целиком в шаге — добавлять нечего');
  assert.deepEqual(pairs(html, [8, 8], 'html'), [11]);
  assert.deepEqual(pairs(html, [11, 11], 'html'), [8], 'и наоборот: закрывающий — открывающий');
  assert.deepEqual(pairs('<img src="a.png">\n<br>\n<p>\n  текст\n</p>', [1, 2], 'html'), [], 'одиночные теги пары не ищут');
});

test('скобки в JS и CSS: блок функции, цикла, правила; скобки в строках и комментариях не считаются', () => {
  const js = 'function total(items) {\n  let sum = 0;\n  for (const x of items) {\n    sum += x.price; // {не скобка}\n  }\n  return sum;\n}';
  assert.deepEqual(pairs(js, [1, 1], 'js'), [7]);
  assert.deepEqual(pairs(js, [3, 4], 'js'), [5]);
  assert.deepEqual(pairs(js, [6, 6], 'js'), []);
  assert.deepEqual(pairs('const s = "{";\nif (ok) {\n  go();\n}', [2, 2], 'js'), [4]);
  assert.deepEqual(pairs('.card {\n  color: red;\n}', [1, 1], 'css'), [3]);
  assert.deepEqual(pairs('function App() {\n  return (\n    <main>\n      <h1>Привет</h1>\n    </main>\n  );\n}', [3, 3], 'js'), [5], 'JSX: тег в JS');
});
