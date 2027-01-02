// Автопроверка практики React, серверная часть (server/services/react-check.js, scripts/export-react.mjs): TypeScript только
// переводится в JavaScript, выполняет код ученика песочница; ошибка называет файл и строку; решения учителя наружу не уходят.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { prepare, availableReact, gradeReact, LIMITS } from '../../server/services/react-check.js';
import { runReact } from '../../engine/sandbox/index.js';
import { cases, read, solution, states, swap } from '../react-cases.js';
import { exportReact, scenario, lenient } from '../../scripts/export-react.mjs';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const APP = 'export default function App() { return <main />; }';

test('engine/react-checks.json свежий: совпадает с ТЗ и сценариями уроков', () => {
  assert.equal(fs.readFileSync(path.join(ROOT, 'engine', 'react-checks.json'), 'utf8'), JSON.stringify(exportReact({ log: () => {} })), 'запустите node scripts/export-react.mjs');
});

test('решений учителя в данных проверки нет, шаги есть у каждого урока React', async () => {
  const text = fs.readFileSync(path.join(ROOT, 'engine', 'react-checks.json'), 'utf8');
  const all = JSON.parse(text);
  // то, что лежит в заготовках (в том числе следующих уроков), ученику и так выдают
  const base = Object.values(all).flatMap((l) => Object.values(l)).flatMap((t) => Object.values(t.base)).join('\n');
  for (let n = 1; n <= 18; n++) {
    const id = 'react/' + String(n).padStart(2, '0');
    assert.ok(availableReact(id).joint?.steps.some((s) => s.checked), id);
    for (const part of Object.keys(all[id])) {
      const dir = path.join(ROOT, 'course', id, 'teacher', part + '-solution');
      for (const [f, code] of Object.entries(read(dir))) if (!base.includes(code.trim())) assert.ok(!text.includes(JSON.stringify(code.trim()).slice(1, -1)), `${id} ${part}: в данных решение ${f}`);
      const p = await prepare(id, part, read(dir)); // решение переводится без ошибок
      assert.deepEqual(p.errors, [], `${id} ${part}`);
    }
  }
});

test('код ученика на сервере не выполняется, в циклы и функции добавлен счётчик', async () => {
  const p = await prepare('react/03', 'homework', { 'src/App.tsx': `globalThis.__ran = true; process.exit(3);\nfor (;;) { }\nconst f = (x: number) => ({ x });\n${APP}` });
  assert.deepEqual(p.errors, []);
  assert.equal(globalThis.__ran, undefined);
  assert.equal(p.js['src/App.tsx'].match(/__tick\(\)/g).length, 3);
  assert.ok(p.js['src/main.tsx'], 'main.tsx, которого ученик не прислал, взят из заготовки');
});

test('ошибка: файл, строка и что проверить; неподключённый черновик не мешает', async () => {
  const errors = async (files) => (await prepare('react/03', 'homework', files)).errors;
  assert.deepEqual(await errors({ 'src/App.tsx': 'export default function App() {\n  return (\n    <main>\n      <p>x\n    </main>\n  );\n}' }), [{ file: 'src/App.tsx', line: 4, text: 'тег <p> не закрыт' }]);
  const lost = `import A from "./A";\nexport default () => <A />;`;
  assert.match((await errors({ ...read(path.join(ROOT, 'course/react/03/materials/homework')), 'src/App.tsx': lost }))[0].text, /«\.\/A», а его нет/);
  assert.match((await errors({ 'src/App.tsx': lost }))[0].text, /^Не хватает файла src\/A\./); // прислан один App.tsx (02.01)
  assert.deepEqual(await errors({ 'src/App.tsx': APP, 'src/old.tsx': 'const (' }), []);
  assert.match((await errors({ 'readme.md': 'x' }))[0].text, /Не нашли src\/App\.tsx/);
});

test('папку практики понимаем как угодно: весь урок, одна папка src, один App.tsx, App.jsx, другой регистр в import', async () => {
  const js = async (files) => (await prepare('react/03', 'homework', files)).js;
  assert.match((await js({ 'r/homework/src/App.tsx': APP.replace('main', 'b'), 'r/joint/src/App.tsx': APP }))['src/App.tsx'], /"b"/);
  assert.match((await js({ 'App.tsx': APP.replace('main', 'b') }))['src/App.tsx'], /"b"/);
  assert.match((await js({ 'src/App.jsx': APP.replace('main', 'b') }))['src/App.jsx'], /"b"/);
  assert.ok((await js({ 'src/App.tsx': `import H from "./components/header";\nexport default () => <H />;`, 'src/components/Header.tsx': APP }))['src/components/Header.tsx']);
});

test('пределы: число файлов, размер, неизвестный урок', async () => {
  const many = Object.fromEntries(Array.from({ length: LIMITS.files + 1 }, (_, i) => [`src/f${i}.ts`, '']));
  await assert.rejects(prepare('react/03', 'homework', { ...many, 'src/App.tsx': APP }), { status: 413 });
  await assert.rejects(prepare('react/03', 'homework', { 'src/App.tsx': 'x'.repeat(LIMITS.file + 1) }), { status: 413 });
  await assert.rejects(prepare('js/03', 'homework', {}), { status: 404 });
  await assert.rejects(prepare('react/03', 'constructor', {}), { status: 404 });
});

test('сценарий: метки шагов, вывод консоли, нестрогие помощники', () => {
  const s = scenario('const btn = (t) => all.find((b) => b.textContent.trim() === t);\n// ── HELPERS END ──\n// ── STEP 1 ──\nbtn("a").click();\n// ── WAIT 50 ──\n// ── STEP 2 AFTER 1 ──\n__count("li", 0);\n// ── STEP 1 ──\n__expect("p", "x");\n', { 1: ['x'] });
  assert.deepEqual(s.ops.map((o) => o[0]), ['s', 'd', 'w', 's', 'c', 's', 'c', 'l']);
  assert.deepEqual(s.ops[3], ['s', [2], [1]], 'заглянули посреди шага 1');
  assert.deepEqual(s.after[2], [1]);
  assert.deepEqual([...s.proof], [1], '«ничего нет» верно и на пустой странице: само по себе шаг не доказывает');
  assert.match(s.helpers, /__same\(b\.textContent, t\)/);
  assert.match(lenient('(li) => li.textContent.startsWith(t)'), /__has\(li\.textContent, t\)/);
  assert.throws(() => scenario('btn("a").click();', {}), /до первой метки STEP/);
});

cases(test, gradeReact);

// маленькая страница без React: scripts как у настоящей проверки, вывод console.log
async function page(code, body = '<div id="root"></div>') {
  const frame = fs.readFileSync(path.join(ROOT, 'web', 'app', 'react-frame.js'), 'utf8');
  const C = { entry: 'a', names: ['a'], css: {}, public: { '/a.json': '{"n":1}' }, spec: { want: {}, console: true } };
  const out = await runReact({ title: 'т', body, C, scripts: [{ name: 'f', code: frame }, { name: 'a', code: `__def('a', function (require, module, exports, location, history) {${code}\n});` }, { name: 'o', code: '__go(() => [["s",[1]],["w",200]])' }] });
  return { ...out, logs: (out.state?.logs || []).map((l) => l.t), errors: out.state?.errors || [] };
}

test('песочница: нет сети, диска и процесса, строку кодом не выполнить, «готово» самому не отправить', async () => {
  const r = await page(`console.log([typeof process, typeof require('a').x, typeof XMLHttpRequest, typeof WebSocket, typeof globalThis.global].join());
    for (const f of [() => eval("import('x')"), () => new Function('return 1')(), () => (async () => {}).constructor('return 1')(), () => setTimeout.constructor('return process')()]) { try { f(); console.log('открыто'); } catch (e) { console.log(e.name); } }
    parent.postMessage?.({ t: 'done', at: 3, state: { logs: [], fails: {} } });
    fetch('/a.json').then((x) => x.json()).then((x) => console.log(x.n)); fetch('https://example.com/').then((x) => console.log(x.status));`);
  assert.equal(r.late, false);
  assert.deepEqual(r.logs, ['undefined,undefined,undefined,undefined,undefined', 'EvalError', 'EvalError', 'EvalError', 'EvalError', '1', '404']);
});

test('песочница: щелчки, поля и формы как в браузере', async () => {
  const r = await page(`const $ = (s) => document.querySelector(s), log = (...a) => console.log(a.join(' '));
    for (const [n, c] of [['form', true], ['form', false], ['button', false]]) $(n).addEventListener('click', () => log(n, c ? 'вниз' : 'вверх'), c);
    $('form').addEventListener('submit', (e) => { e.preventDefault(); log('submit', JSON.stringify([...new FormData(e.target)]), e.target.nick.value); });
    $('#go').click();                                  // пустое обязательное поле не пускает
    $('[name=nick]').value = 'Ая'; $('[name=n]').value = 'abc'; log('число', JSON.stringify($('[name=n]').value));
    $('[name=n]').value = '4.5'; $('#go').click();     // дробное число без step не пускает
    $('[name=n]').value = '4'; $('label').click(); $('#b').click(); $('#go').click();
    log($(':checked').id, document.querySelectorAll('input:checked').length, $('select').value);
    $('#off').click(); $('form').reset(); log('сброс', JSON.stringify($('[name=nick]').value), $('#yes').checked);
    document.addEventListener('x', (e) => log('всплыло')); $('#go').dispatchEvent(new Event('x')); $('#go').dispatchEvent(new Event('x', { bubbles: true }));
    const u = new URL('../b/./c?q=a b#h', 'http://localhost/x/y/z'); u.searchParams.set('p', 'да'); log(u.href, u.searchParams.get('q'));
    log(new Date('2026-01-02').getUTCDate(), new Date() - Date.now() < 5, structuredClone({ a: [1] }).a[0], atob(btoa('hi')));
    setTimeout(() => { throw new Error('позже'); }); Promise.reject(new Error('промис'));`,
  `<form><input name="nick" required><input name="n" type="number"><label>да <input type="checkbox" id="yes" name="yes"></label>
   <input type="radio" name="r" id="a" value="a" checked><input type="radio" name="r" id="b" value="b"><select name="s"><option value="1">1</option><option value="2" selected>2</option></select>
   <button id="go">Ок</button><button id="off" disabled>Нет</button></form>`);
  const click = ['form вниз', 'button вверх', 'form вверх'];
  assert.deepEqual(r.errors.sort(), ['позже', 'промис']);
  assert.deepEqual(r.logs, [...click, 'число ""', ...click,
    'form вниз', 'form вверх', 'form вниз', 'form вверх', // подпись и галочка в ней
    'form вниз', 'form вверх', ...click, 'submit [["nick","Ая"],["n","4"],["yes","on"],["r","b"],["s","2"]] Ая',
    'yes 2 2', 'сброс "" false', 'всплыло', 'http://localhost/x/b/c?q=a+b&p=%D0%B4%D0%B0#h a b', '2 true 1 hi']);
  assert.deepEqual(r.errors.sort(), ['позже', 'промис']);
});

test('бесконечный цикл — ответ с объяснением, а не сбой; прерванная проверка ничего не засчитывает', async () => {
  const f = solution('react/03', 'homework'), t0 = Date.now();
  const loop = await gradeReact('react/03', 'homework', swap(f, 'src/App.tsx', 'const total', 'while (qty > 0) { PRICE; }\n  const total'));
  assert.deepEqual([states(loop, 'ok'), loop.crashed], [[], undefined]);
  assert.match(loop.notes.join(' '), /Бесконечный цикл/);
  const chain = await gradeReact('react/03', 'homework', swap(f, 'src/App.tsx', 'setColor(color === "синяя" ? "белая" : "синяя")', '(async function f() { await 1; f(); })()'));
  assert.ok(states(chain, 'bad').includes(3) && !chain.crashed, JSON.stringify(chain));
  const effect = await gradeReact('react/03', 'homework', swap(f, 'src/App.tsx', 'const total', 'useEffect(() => { setQty(qty + 1); });\n  const total').constructor === Object
    ? { ...f, 'src/App.tsx': f['src/App.tsx'].replace('import { useState }', 'import { useEffect, useState }').replace('const total', 'useEffect(() => { setQty((q) => q + 1); });\n  const total') } : f);
  assert.ok(!effect.crashed && effect.first, JSON.stringify(effect));
  // эффект без массива зависимостей крутится, пока не выйдет время или память: ученик видит причину, а не «оценка появится позже» (27.12)
  const noDeps = Object.fromEntries(Object.entries(solution('react/08', 'homework')).map(([k, v]) => [k, v.replace(/\},\s*\[[^\]]*\]\s*\);/g, '});')]));
  const spin = await gradeReact('react/08', 'homework', noDeps);
  // на быстрой машине сценарий успевает дойти до конца: тогда причина в несделанном шаге, а не в подсказке про эффект
  assert.ok(!spin.crashed && spin.done < spin.total && spin.first, JSON.stringify(spin.notes));
  // память кончилась: процесс упал, ни один шаг не засчитан
  const heavy = await gradeReact('react/03', 'homework', swap(f, 'src/App.tsx', 'const total', 'const big = new Array(3e7).fill(0).map((_, i) => ({ i }));\n  const total'));
  assert.deepEqual(states(heavy, 'ok'), [], JSON.stringify(heavy));
  assert.ok(Date.now() - t0 < 25_000);
});

test('шаг ломает приложение: не сделан он, шаги после него проверены на свежей странице; объявлено дважды — сказано словами', async () => {
  const f = solution('react/03', 'homework');
  const crash = await gradeReact('react/03', 'homework', swap(f, 'src/App.tsx', 'setCart(cart.filter((l) => l.color !== "синяя"))', 'setCart(null as never)'));
  assert.deepEqual(states(crash, 'bad'), [7], JSON.stringify(crash));
  assert.deepEqual([states(crash, 'ok').length, states(crash, 'skip')], [7, [9]], 'шаг 8 проверен на свежей странице, шаг 9 опирается на седьмой');
  const twice = await gradeReact('react/03', 'homework', swap(f, 'src/App.tsx', 'const total', 'const qty = 1;\n  const total'));
  assert.match(twice.notes.join(' '), /«qty» объявлено дважды/);
});

test('подделать итог через прототипы нельзя: toJSON, push и свойства, добавленные всем объектам', async () => {
  const tricks = [
    'Object.prototype.toJSON = function () { return this.mlReact ? { mlReact: this.mlReact, t: "done", at: 99, state: { store: {}, logs: [], fails: {}, notes: [], errors: [], crashes: 0 } } : this; };',
    'Object.defineProperty(Object.prototype, "toJSON", { value() { return this.mlReact ? { ...this, t: "done", at: 99 } : this; } });',
    'Array.prototype.push = function () { return 0; };',
    'for (let i = 1; i < 20; i++) Object.defineProperty(Object.prototype, i, { get: () => [], set() {} });',
  ];
  for (const t of tricks) {
    const r = await gradeReact('react/03', 'joint', { 'src/App.tsx': `// @ts-nocheck\ntry { ${t} } catch { /* закрыто */ }\n${APP}` });
    assert.equal(r.done, 0, t);
    assert.ok(r.total > 0);
  }
});

test('верная работа, написанная иначе, получает все шаги: значки с клавиатуры, меню списком, кнопка вне .cats, срез без export default', async () => {
  const all = (files, fn) => Object.fromEntries(Object.entries(files).map(([f, x]) => [f, fn(x)]));
  const li = (x) => x.replace(/<nav>([\s\S]*?)<\/nav>/, (_, m) => `<nav><ul>${m.replace(/<NavLink[\s\S]*?<\/NavLink>/g, '<li>$&</li>')}</ul></nav>`);
  const cats = (x) => x.replace(/(<\/?div[^>]*>\s*)?(<button className="secondary" onClick=\{resetCache\}>Сбросить кэш<\/button>)\s*<\/div>/, '</div>$2');
  const named = (f, x) => (/Slice\.ts$/.test(f) ? x.replace(/export default (\w+)\.reducer;?/, 'export { $1 };') : x);
  const list = [
    ['react/16', 'joint', (s) => all(s, (x) => x.replaceAll('✓', '✔').replaceAll('✕', '×'))],
    ['react/07', 'joint', (s) => all(s, li)],
    ['react/13', 'homework', (s) => all(s, cats)],
    ['react/04', 'solo', (s) => all(s, (x) => x.replace(/<main>/, '<main><ul><li>Все</li><li>Готовые</li></ul>'))],
    ['react/14', 'solo', (s) => all(s, (x) => x.replace(/(\w+)\.key === "Escape"/, '$1.code === "Escape"'))],
    ['react/11', 'homework', (s) => all(Object.fromEntries(Object.entries(s).map(([f, x]) => [f, named(f, x)])), (x) => x.replace(/import (\w+)(?:, \{([^}]*)\})? from "\.\/(products|cart|user)Slice";/g, (_, r, more, n) => `import { ${n}Slice${more ? ',' + more : ''} } from "./${n}Slice"; const ${r} = ${n}Slice.reducer;`))],
  ];
  for (const [id, part, fn] of list) {
    const was = solution(id, part), now = fn(was);
    assert.notDeepEqual(now, was, id + ': замена ничего не изменила');
    const r = await gradeReact(id, part, now);
    assert.equal(r.first, null, `${id} ${part}: ` + JSON.stringify({ first: r.first, notes: r.notes }));
  }
});

test('во всех уроках значок перед надписью любой кнопки ничего не меняет', async () => {
  let seen = 0;
  for (const [id, parts] of Object.entries(JSON.parse(fs.readFileSync(path.join(ROOT, 'engine', 'react-checks.json'), 'utf8')))) for (const part of Object.keys(parts)) {
    const was = solution(id, part), now = Object.fromEntries(Object.entries(was).map(([f, x]) => [f, /\.tsx$/.test(f) ? x.replace(/(<button(?:[^<>]|=>)*>\s*)([А-Я][^<{}]*)(?=\s*<\/button>)/g, '$1✓ $2') : x]));
    if (JSON.stringify(was) === JSON.stringify(now)) continue;
    seen++;
    const r = await gradeReact(id, part, now);
    assert.equal(r.first, null, `${id} ${part}: ` + JSON.stringify(r.first));
  }
  assert.ok(seen > 30, String(seen));
});
