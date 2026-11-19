// DOM-уроки JS (19.11): решения «Заполните пропуски» с живой страницей (page) автопроверка слайдов не запускает — нужен document.
// Здесь: страница слайда в linkedom (та же библиотека, что у автопроверки практик), решение выполняется на ней, вывод консоли = «Проверка» (expect). Новые уроки 15–19 подхватываются сами.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { parseHTML } from 'linkedom';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');

// act (урок 16–17, события и формы): [['click' | 'submit', селектор] | ['input', селектор, текст] | ['keydown', селектор, клавиша] | ['check', селектор]] — «нажимаем за ученика» после запуска решения
function runOnPage(page, answer, act = []) {
  const w = parseHTML('<!doctype html><html><body>' + page + '</body></html>');
  const { document } = w;
  const logs = [];
  // localStorage (урок 24): своё пустое хранилище на каждый запуск — как новый браузер
  const store = new Map();
  const localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k), clear: () => store.clear() };
  vm.runInNewContext(answer, { document, Number, JSON, localStorage, console: { log: (...a) => logs.push(a.map(String).join(' ')) } });
  for (const [type, sel, arg] of act) {
    const el = document.querySelector(sel);
    assert.ok(el, 'на странице нет ' + sel);
    if (type === 'input') el.value = arg;
    if (type === 'check') el.checked = true;
    const e = new w.Event(type === 'check' ? 'change' : type, { bubbles: true, cancelable: true });
    if (type === 'keydown') e.key = arg;
    el.dispatchEvent(e);
  }
  return logs;
}

test('DOM-уроки JS: решения пропусков на живой странице выводят ровно «Проверку»', () => {
  let checked = 0;
  for (const n of fs.readdirSync(path.join(ROOT, 'course/js')).filter((d) => /^\d\d$/.test(d))) {
    const c = { window: {} };
    vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'course/js', n, 'lesson.js'), 'utf8'), c);
    for (const s of c.window.LESSON.slides.filter((x) => x.type === 'try' && x.page && Array.isArray(x.expect))) {
      assert.deepEqual(runOnPage(s.page, s.answer, s.act), [...s.expect], `js/${n} «${s.title.replace(/<[^>]+>/g, '')}»`);
      checked++;
    }
  }
  assert.ok(checked >= 3, 'нашли пропуски с живой страницей');
});

test('События: обработчик срабатывает по нажатию, а со скобками — сразу и мимо', () => {
  const page = '<button class="buy" data-price="180">Купить</button>';
  const ok = 'const b = document.querySelector(".buy");\nfunction add() { console.log(b.dataset.price); }\nb.addEventListener("click", add);';
  assert.deepEqual(runOnPage(page, ok), []);
  assert.deepEqual(runOnPage(page, ok, [['click', '.buy'], ['click', '.buy']]), ['180', '180']);
  assert.deepEqual(runOnPage(page, ok.replace('add);', 'add());')), ['180'], 'add() выполнилась при загрузке, без нажатия');
});

test('DOM-уроки JS: проверка честная — неверное решение не совпадает', () => {
  const page = '<span class="price">180</span><span class="price">250</span>';
  assert.deepEqual(runOnPage(page, 'let s = 0;\ndocument.querySelectorAll(".price").forEach((p) => { s += Number(p.textContent); });\nconsole.log(s);'), ['430']);
  assert.notDeepEqual(runOnPage(page, 'let s = 0;\ndocument.querySelectorAll(".price").forEach((p) => { s += p.textContent; });\nconsole.log(s);'), ['430']);
});
