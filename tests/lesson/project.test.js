// Проект урока (SPEC.md §7.40, docs/PRACTICE.md): разбор файлов на печатаемые части, проверка знака и правила всех проектов курса.
// Как каждый шаг работает в браузере: tests/ui/projects.test.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { parse, assemble, wanted, judge, needsRussian, added, nameSet, markNames } from '../../web/project/parts.js';
import { recordedPage } from '../../web/project/recorded.js';
import { pageDoc } from '../../web/app/page-doc.js';
import { startOf, folderOf } from '../../web/project/start.js';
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

test('набор не встаёт: лишний Enter в начале строки, «е» за «ё», курсор не в конце поля, правка телефона (02.01)', () => {
  assert.deepEqual([judge('a\nb', 2, '\n'), judge('ab', 1, '\n'), judge('тяжёлое', 3, 'е'), judge('Ёлка', 0, 'Е'), judge('ёж', 0, 'я')], ['', 'bad', 'ok', 'ok', 'bad']);
  assert.equal(added('let ', 'let c', 'c'), 'c');
  assert.equal(added('let col', 'olet col', 'o'), 'o', 'Ctrl+A на Mac: знак встал в начало поля');
  assert.equal(added('let col', 'o', 'o'), 'o', 'Ctrl+A на Windows: знак заменил всё поле');
  assert.equal(added('let ', 'let. ', '. '), '', 'два пробела телефон превратил в «. »: правка отброшена');
  assert.equal(added('let c', 'let', null), '');
});

test('имена из кода в пояснении цветные, в том числе с дефисом; русский текст и названия программ обычные (02.01)', () => {
  const names = nameSet(['.a { flex-wrap: wrap; order: 1; }', 'function say(t) {} // React']), paint = (w) => `[${w}]`;
  assert.equal(markNames('Функция say готова, flex-wrap переносит, у соседей order 0. React и Enter.', names, paint), 'Функция [say] готова, [flex-wrap] переносит, у соседей [order] 0. React и Enter.');
  assert.equal(markNames('<code><span class="t">say</span></code> &amp; say', names, paint), '<code><span class="t">say</span></code> &amp; [say]');
});

test('записанные ответы: новое помечено, страница подъедет к нему (02.01)', () => {
  const c = (line) => ({ line, out: 'ok' }), a = { cmd: [c('git init')], graph: '' }, b = { cmd: [c('git init'), c('git status')], graph: '' };
  assert.match(recordedPage('Т', b, a), /id="new">\$<\/span> [^$]*status/);
  const r = (text) => ({ method: 'GET', title: 't', path: '/', status: 200, text });
  assert.match(recordedPage('Т', { req: [r('1'), r('3')], log: '' }, { req: [r('1'), r('2')] }).split('<article').at(-1), /^ class="r" id="new"/);
});

test('в коде русское слово, а раскладка английская: сказать, что переключить (02.01)', () => {
  assert.deepEqual([needsRussian('е', 'e'), needsRussian('й', ','), needsRussian('В', 'D')], [true, true, true]);
  assert.deepEqual([needsRussian('В', 'в'), needsRussian('a', 'b'), needsRussian('В', ' '), needsRussian(undefined, 'a')], [false, false, false, false]);
});

test('записанные ответы сервера: «Отправить» второй раз ответ не прячет (02.01)', () => {
  const on = new Set(), btn = {}, A = [{ classList: { add: (c) => on.add(c), toggle: (c) => (on.has(c) ? on.delete(c) : on.add(c)) }, querySelector: () => btn }];
  const html = recordedPage('Т', { req: [{ method: 'GET', title: 'Кто здесь?', path: '/', status: 200, text: 'я' }], log: '' });
  vm.runInNewContext(html.match(/<script>([\s\S]*)<\/script>/)[1], { document: { querySelectorAll: () => A }, window: {} });
  btn.onclick(); btn.onclick();
  assert.ok(on.has('on'));
});

test('консоль рамки показывает значения как браузер: undefined, NaN, элемент, список, вложенное (02.01)', () => {
  class Node {} class Element extends Node { outerHTML = '<h1>Витрина</h1>'; } class NodeList extends Array {}
  const out = [], ctx = { Node, Element, NodeList, parent: { postMessage: (m) => out.push(m.t) }, console: {}, addEventListener() {}, document: { addEventListener() {} } };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(pageDoc({ files: { 'index.html': '<p>' }, name: 'index.html', base: '/' }).match(/<script>([\s\S]*?)<\/script>/)[1], ctx);
  const log = (code) => { vm.runInContext(`console.log(${code})`, ctx); return out.pop(); };
  assert.equal(log('undefined'), 'undefined');
  assert.equal(log('Number("180 сом"), 1 / 0, null, true, "текст"'), 'NaN Infinity null true текст');
  assert.equal(log('new Element()'), '<h1>Витрина</h1>');
  assert.equal(log('NodeList.of(new Element(), new Element())'), 'NodeList(2) [<h1>Витрина</h1>,<h1>Витрина</h1>]');
  assert.equal(log('[1, undefined, "x", NaN]'), '[1,undefined,"x",NaN]');
  assert.equal(log('{ name: "Чай", price: undefined, f() {} }'), '{"name":"Чай","price":undefined,"f":ƒ f()}');
  assert.equal(log('new Map([["a", 1]]), new Error("нет")'), 'Map(1) [["a",1]] Error: нет');
  assert.equal(log('(() => { const a = { n: 1 }; a.me = a; return a; })()'), '{"n":1,"me":[Circular]}');
});

// 02.01 (Кирилл: «прям с нуля прописывали команду»): первая часть проекта на слайде, команды терминала и зачем каждая
test('начало проекта: команды из файлов самого проекта, папка латиницей', () => {
  const start = (id) => { const dir = new URL(id + '/project/', C), P = JSON.parse(fs.readFileSync(new URL('project.json', dir), 'utf8')); return startOf(P, Object.fromEntries(P.files.map((f) => [f, parse(fs.readFileSync(new URL(f, dir), 'utf8'))]))); };
  assert.equal(folderOf('Кино на крыше'), 'kino-na-kryshe');
  assert.deepEqual(start('js/16').map((c) => c[0]), ['mkdir igra-poymay-zerno', 'cd igra-poymay-zerno', 'code .']);
  assert.deepEqual(start('react/05').map((c) => c[0]), ['npm create vite@latest kino-na-kryshe -- --template react-ts', 'cd kino-na-kryshe', 'npm install', 'npm run dev']);
  assert.match(start('nest/05')[0][0], /^npx @nestjs\/cli new [a-z-]+ -p npm$/);
  assert.deepEqual(start('git/01'), [], 'в Git команды и есть проект');
  for (const id of ids) for (const [cmd, why] of start(id)) {
    assert.match(cmd, /^(mkdir|cd) [a-z0-9]+(-[a-z0-9]+)*$|^code \.$|^(npm|npx) [\x20-\x7e]+$/, `${id}: ${cmd}`);
    assert.ok(why.length > 15 && !why.includes('—'), `${id}: зачем «${cmd}»`);
  }
});

for (const id of ids) test(`проект ${id} по правилам docs/PRACTICE.md`, () => assert.deepEqual(rules(id).bad, []));
