// Цвет кода в вариантах ответа и батле (02.01, docs/UX.md: код везде цветной): код в фразе раскрашен, слова и названия нет, текст не меняется
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const E = fs.readFileSync(new URL('../../course/engine/engine.js', import.meta.url), 'utf8');
const cut = (a, b) => { const i = E.indexOf(a), j = E.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return E.slice(i, j); };
const load = (track) => {
  const c = { L: { track } };
  vm.runInNewContext(cut('const TRACKS = {', '\n// ') + cut('function esc(s)', '\nconst TREE_NOTE') + ';this.phrase = phrase; this.hlJS = hlJS; this.inlineCode = inlineCode;', c);
  return c;
};
const js = load('js'), html = load('htmlx');
const text = (h) => h.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&amp;/g, '&');

test('варианты ответа: код цветной, фраза остаётся фразой, ни одна буква не потеряна', () => {
  for (const [e, t] of [[js, 'DELETE /products/7'], [js, 'Оба "error": хук один на двоих'], [js, 'express.json() перехватил запрос'], [js, '[60]'], [js, 'undefined'], [html, 'background-size: cover;'], [html, 'К .badge внутри .card'],
    [html, 'Одна: p внутри ul'], [js, 'текст <b>Скидка</b> вместе с тегами'], [js, '400 и { error: "Нужны title и price" }']]) {
    const h = e.phrase(t);
    assert.match(h, /<span class="token/, t); assert.equal(text(h), t);
  }
  for (const t of ['Ничего не изменится', 'Код в VS Code', '2 раза', 'В React Router', 'Код на GitHub', 'Нужен Node.js']) assert.equal(js.phrase(t), t);
});

test('адрес https:// в коде не комментарий, комментарий после адреса остаётся комментарием', () => {
  const h = js.hlJS('fetch(https://api.site.kg/menu) // меню');
  assert.doesNotMatch(h, /comment">\/\/api/); assert.match(h, /comment">\/\/ меню/);
  assert.match(js.inlineCode('http://localhost:3000/tasks'), /token string">http:\/\/localhost:3000\/tasks</);
});
