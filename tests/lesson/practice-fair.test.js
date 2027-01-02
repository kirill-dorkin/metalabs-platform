// Автопроверка справедлива (27.12): верная работа, написанная по-своему, получает полный балл, а код, который
// в браузере падает, не получает. Берём решение учителя и меняем запись так, как пишут ученики.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { available, grade } from '../../server/services/practice.js';

const checks = JSON.parse(fs.readFileSync('engine/practice-checks.json', 'utf8'));
const dir = (d, o = {}, p = '') => { if (fs.existsSync(d)) for (const f of fs.readdirSync(d)) { const q = path.join(d, f); if (fs.statSync(q).isDirectory()) dir(q, o, p + f + '/'); else o[p + f] = /\.(html|css|js|ts|json|svg)$/.test(f) ? fs.readFileSync(q, 'utf8') : ''; } return o; };
function solution(id, part) {
  const T = `course/${id}/teacher/`, o = dir(`course/${id}/materials/${part}`);
  if (fs.existsSync(T + part + '-solution')) return { ...o, ...dir(T + part + '-solution') };
  return { ...o, 'script.js': fs.readFileSync(T + part + '-solution.js', 'utf8') };
}
const swap = (files, name, a, b) => { const text = files[name].replace(a, b); assert.notEqual(text, files[name], 'замена не сработала: ' + a); return { ...files, [name]: text }; };
const full = async (id, part, files, why) => { const r = await grade(id, part, files); assert.equal(r.done, r.total, `${id} ${part}, ${why}: ${r.done} из ${r.total}. ${r.notes.join(' ')}`); return r; };

test('JavaScript: DOMContentLoaded, onload, свои приёмы и невидимый пробел', async () => {
  for (const [id, part] of [['js/16', 'joint'], ['js/17', 'homework'], ['js/24', 'homework']]) {
    const s = solution(id, part);
    await full(id, part, { ...s, 'script.js': `document.addEventListener("DOMContentLoaded", () => {\n${s['script.js']}\n});` }, 'код в DOMContentLoaded');
    await full(id, part, { ...s, 'script.js': `window.onload = function () {\n${s['script.js']}\n};` }, 'код в window.onload');
  }
  const s = solution('js/13', 'homework');
  await full('js/13', 'homework', { ...s, 'script.js': 'console.clear(); alert("Привет"); console.table([1]);\n' + s['script.js'] }, 'console.clear, alert');
});

test('JavaScript и TypeScript: console.log списка элементов, элемента, события и объекта с кругом не роняет работу (02.01)', async () => {
  const show = 'const all = document.querySelectorAll("*");\nconst self = {}; self.self = self;\nconsole.log(all); console.log([all[0]], { el: all[0] }, document, self);\ndocument.addEventListener("click", (e) => console.log(e));\n';
  const s = solution('js/14', 'homework');
  await full('js/14', 'homework', { ...s, 'script.js': show + s['script.js'] }, 'печать списка элементов');
  const t = solution('ts/06', 'solo');
  await full('ts/06', 'solo', { ...t, 'src/main.ts': 'const self: any = {}; self.self = self; console.log(self);\n' + t['src/main.ts'] }, 'печать объекта с кругом');
  const { runJs } = await import('../../engine/js-check.js');
  const r = await runJs({ id: 't', page: '<p class="card">1</p><p class="card">2</p>' }, 'console.log(document.querySelectorAll(".card")); console.log({ el: document.querySelector(".card") });');
  assert.deepEqual(r.logs, ['[<p>, <p>]', '{"el":"<p>"}']); assert.equal(r.error, null);
});

test('JavaScript: ошибка в одном таймере или Promise не обнуляет работу и названа верно', async () => {
  const s = solution('js/22', 'homework');
  const r = await grade('js/22', 'homework', swap(s, 'script.js', 'percent += 25', 'percnt += 25'));
  assert.ok(r.done >= r.total - 1 && r.done < r.total, `${r.done} из ${r.total}`);
  assert.match(r.notes[0], /percnt/);
  assert.doesNotMatch(r.notes[0], /бесконечный/);
});

test('JavaScript: что падает в браузере, не засчитано', async () => {
  const s = solution('js/21', 'joint');
  const r = await grade('js/21', 'joint', swap(s, 'main.js', /from (["'])\.\//, 'from $1'));
  assert.equal(r.done, 0);
  assert.match(r.notes[0], /начинается с \.\//);
  const list = await grade('js/14', 'homework', { ...solution('js/14', 'homework'), 'script.js': 'const p = document.querySelectorAll("li").map((x) => x);' });
  assert.match(list.notes[0], /map/);
});

test('Файлы из «Блокнота» Windows: невидимый знак в начале не мешает', async () => {
  for (const [id, part] of [['js/21', 'joint'], ['js/16', 'joint'], ['html/10', 'solo']]) {
    await full(id, part, Object.fromEntries(Object.entries(solution(id, part)).map(([f, x]) => [f, /\.(js|css|html)$/.test(f) ? '\uFEFF' + x.replace(/\r?\n/g, '\r\n') : x])), 'знак BOM и переводы строк Windows');
  }
});

test('TypeScript: import интерфейса без слова type', async () => {
  const s = solution('ts/06', 'joint');
  const main = Object.keys(s).find((f) => /import type/.test(s[f]));
  await full('ts/06', 'joint', swap(s, main, /import type/g, 'import'), 'import без type');
});

test('Вёрстка: другая запись того же значения, путь с ./, вложенный :hover, весь урок одним архивом', async () => {
  const css = (id, part, a, b, why) => full(id, part, swap(solution(id, part), 'style.css', a, b), why);
  await css('html/10', 'solo', /repeat\(3,\s*1fr\)/, '1fr 1fr 1fr', 'колонки словами');
  await css('html/06', 'joint', /font-weight:\s*bold/, 'font-weight: 700', 'жирная числом');
  await css('html/11', 'joint', /top:\s*0;/, 'top: 0px;', '0px');
  await css('html/05', 'joint', /#([0-9a-f])\1([0-9a-f])\2([0-9a-f])\3/i, '#$1$2$3', 'короткий цвет');
  const s = solution('html/04', 'joint');
  await full('html/04', 'joint', swap(s, 'index.html', /src="img\//g, 'src="./img/'), 'путь с ./');
  const lesson = Object.fromEntries(['homework', 'joint', 'solo'].flatMap((p) => Object.entries(p === 'joint' ? solution('html/13', p) : dir(`course/html/13/materials/${p}`)).map(([k, v]) => [`13/${p}/${k}`, v])));
  await full('html/13', 'joint', lesson, 'архив всего урока');
});

test('Вёрстка: другое значение по-прежнему не засчитано', async () => {
  for (const [id, part, a, b] of [['html/10', 'solo', /repeat\(3,\s*1fr\)/, '1fr 1fr'], ['html/06', 'joint', /font-weight:\s*bold/, 'font-weight: 400'], ['html/11', 'joint', /top:\s*0;/, 'top: 10px;']]) {
    const r = await grade(id, part, swap(solution(id, part), 'style.css', a, b));
    assert.ok(r.done < r.total, `${id} ${part}: ${b}`);
  }
});

test('Селекторы как в браузере: :not, :nth-child, + и ~; непонятный селектор — ошибка', async () => {
  const { runSandbox } = await import('../../engine/sandbox/index.js');
  const page = '<ul id="list"><li class="done">a</li><li>b</li><li data-id="3" class="x done">c</li><li>d</li></ul><p>e</p><p class="y">f</p>';
  const texts = (sel) => `[...document.querySelectorAll(${JSON.stringify(sel)})].map((e) => e.textContent).join('')`;
  const want = { 'li:not(.done)': 'bd', 'li:nth-child(2)': 'b', 'li:nth-child(odd)': 'ac', 'li:nth-child(2n)': 'bd', 'li:first-child, li:last-child': 'ad', 'ul + p': 'e', 'ul ~ p': 'ef', '#list > li.done': 'ac', 'li[data-id="3"]': 'c', 'body ul li.x.done': 'c', 'p:not(.y):not(.z)': 'e', 'ul li:last-of-type': 'd' };
  const checks = Object.entries(want).map(([s, t]) => ({ id: s, expr: `${texts(s)} === ${JSON.stringify(t)}` }));
  checks.push({ id: 'внутри списка', expr: `document.querySelector('#list').querySelectorAll('ul li').length === 4` });
  for (const bad of ['li:nope', '#1a', 'li >', '']) checks.push({ id: 'плохой ' + bad, expr: `(() => { try { document.querySelector(${JSON.stringify(bad)}); return false; } catch (e) { return e.name === 'SyntaxError'; } })()` });
  checks.push({ id: 'нет такого', expr: `document.querySelector('#нет') === null` });
  const { r } = runSandbox({ key: 'selectors', lang: 'js', page, code: '', checks });
  assert.deepEqual(Object.keys(r).filter((k) => !r[k]), []);
});

test('Ошибка названа со строкой файла ученика: обычный файл, модули, TypeScript, задание с перезагрузкой', async () => {
  for (const [id, part, file] of [['js/16', 'joint', 'script.js'], ['js/21', 'joint', 'main.js'], ['js/21', 'joint', 'data.js'], ['js/20', 'homework', 'script.js'], ['ts/06', 'joint', 'src/main.ts']]) {
    const s = solution(id, part), row = s[file].split('\n').length + 1;
    for (const line of ['const zz = ;', 'abcd();']) {
      const r = await grade(id, part, { ...s, [file]: s[file] + '\n' + line });
      assert.ok(r.notes[0]?.includes(`${file}, строка ${row}:`), `${id} ${file} «${line}», ждём строку ${row}: ${r.notes[0]}`);
    }
  }
});

test('Форма без preventDefault: балл прежний, но ученик предупреждён; у решений учителя замечаний нет', async () => {
  const s = solution('js/17', 'homework');
  const r = await grade('js/17', 'homework', { ...s, 'script.js': s['script.js'].replace(/.*preventDefault.*\n/g, '') });
  assert.match(r.notes.join(), /preventDefault/);
  for (const n of fs.readdirSync('course/js')) for (const part of ['joint', 'solo', 'homework']) {
    if (!fs.existsSync(`course/js/${n}/teacher/${part}-solution.js`) && !fs.existsSync(`course/js/${n}/teacher/${part}-solution`)) continue;
    const g = await grade('js/' + n, part, solution('js/' + n, part)).catch(() => null);
    if (g) assert.deepEqual([g.notes, g.done], [[], g.total], `js/${n} ${part}`);
  }
});

test('Бонус в практике JS по желанию: без него полный балл, с ним тоже', async () => {
  let n = 0;
  for (const l of fs.readdirSync('course/js')) for (const part of ['joint', 'solo', 'homework']) {
    const f = `course/js/${l}/materials/${part}/script.js`;
    const bonus = fs.existsSync(f) && fs.readFileSync(f, 'utf8').match(/──\s*БОНУС[\s\S]*?Проверка:\s*(.+)/);
    if (!bonus) continue;
    n++;
    const r = await full('js/' + l, part, solution('js/' + l, part), 'с бонусом');
    const t = checks['js/' + l][part];
    assert.ok(t.want.length < r.logs.length && t.want.at(-1).text !== r.logs.at(-1), `js/${l} ${part}: бонус «${bonus[1]}» выведен, но не требуется`);
    assert.ok(t.steps.every((s) => !s.what.includes('БОНУС')) && r.total === t.steps.filter((s) => s.checked).length);
  }
  assert.ok(n >= 10, 'бонусы нашлись и проверены: ' + n);
});

test('Вёрстка: другой законный способ засчитан, забытое не засчитано', async () => {
  const css = (id, part, a, b, why) => full(id, part, swap(solution(id, part), 'style.css', a, b), why);
  await css('htmlx/18', 'joint', /order: 1\b/g, 'order: 3', 'кнопка в конце, меню на телефоне после неё через order: 3'); // 02.01: order стоит и в шаге 6
  await css('html/10', 'solo', /grid-column: span 2/, 'grid-column: 1/3', 'две колонки через 1/3');
  await css('htmlx/22', 'joint', /\bfrom \{/, '0% {', 'кадр 0% вместо from');
  await css('html/10', 'homework', 'grid-template-columns: repeat(4, 1fr);', 'grid-template-columns: 2fr 1fr 1fr 1fr;', 'колонки подвала заменены на месте');
  const less = async (id, part, a, b, why) => { const r = await grade(id, part, swap(solution(id, part), 'index.html', a, b)); assert.ok(r.done < r.total, `${id} ${part}: ${why} не должно засчитываться`); };
  await less('html/13', 'solo', 'type="checkbox" id="remember"', 'id="remember"', 'галочка без type');
  await less('htmlx/24', 'solo', /id="teacher"/, 'id="teachers"', 'ссылка меню в никуда');
});

// 27.12: 36 работ JS и TS решены «вслепую», потом переписаны так, как пишут ученики
test('JavaScript: подпись у вывода, несколько строк одной командой, стрелка с клавиатуры', async () => {
  const { alignSteps } = await import('../../engine/js-check.js');
  const ok = (want, got) => alignSteps(want.map((text, i) => ({ step: i + 1, text })), got).map((s) => s.ok);
  assert.deepEqual(ok(['1550', '3'], ['Сумма: 1550', 'штук = 3']), [true, true]);
  assert.deepEqual(ok(['1550'], ['Сумма: 1500']), [false], 'неверное число с подписью');
  assert.deepEqual(ok(['а', 'б', 'в'], ['а\nб\nв']), [true, true, true]);
  assert.deepEqual(ok(['Чай', '80', 'да'], ['Чай 80', 'да']), [true, true, true], 'одна команда на две строки');
  assert.deepEqual(ok(['Чай', '80', 'да'], ['Чай 90', 'да']), [false, false, true]);
  assert.deepEqual(ok(['Чай → 80'], ['Чай -> 80']), [true]);
  assert.deepEqual(ok(['4 true', 'true'], ['4', 'true', 'true']), [true, true], 'вторую половину строки не забирает соседний шаг');
  assert.deepEqual(ok(['4 true', 'true'], ['4', 'true']).filter(Boolean).length, 1, 'одного вывода на два шага не хватает');
});

test('страница: поле прямо у формы, select.options, кнопка без класса', async () => {
  const s = solution('js/17', 'homework');
  await full('js/17', 'homework', swap(s, 'script.js', 'addressInput.value.trim()', 'form.address.value.trim()'), 'form.address');
  const t = solution('js/18', 'joint');
  const r = await grade('js/18', 'joint', swap(t, 'script.js', 'del.className = "del";', ''));
  assert.ok(r.done >= r.total - 1, `без класса del теряется не больше одного шага: ${r.done} из ${r.total}`);
});

test('HTML&CSS, самостоятельная: checkbox внутри label, рамка по частям, порядок в head, знак внутри strong', async () => {
  const list = [
    ['html/13', 'index.html', '<label for="remember">', '<label>'],
    ['html/07', 'style.css', /border-left:\s*6px solid #2f6f57/, 'border-left-style: solid; border-left-width: 6px; border-left-color: #2f6f57'],
    ['html/08', 'style.css', 'list-style: none', 'list-style-type: none'],
    ['html/02', 'index.html', /(<meta name="viewport"[^>]*>)(\s*)(<title>[^<]*<\/title>)/, '$3$2$1'],
  ];
  for (const [id, file, a, b] of list) await full(id, 'solo', swap(solution(id, 'solo'), file, a, b), String(a));
});

// 02.01: шаг ТЗ на странице практики читался одной сплошной строкой: пункты списка, код «Как» и вывод консоли склеивались
test('шаги практики: списки и код построчно, файл шага назван, вывод консоли строка под строкой', async () => {
  const memo = available('htmlx/24').homework.steps.find((s) => s.n === 5);
  assert.equal(memo.file, 'thanks.html', 'шаг делают в другом файле: он назван');
  assert.ok(memo.what.split('\n').includes('Глина домой: 2 кг за 1 100 сом'), 'пункт списка своей строкой: ' + memo.what);
  assert.ok(memo.what.includes('пусть сразу узнает, как прийти готовым.'), 'перенос по ширине строкой не стал');
  const how = available('js/05').joint.steps.find((s) => s.n === 4).how;
  assert.ok(how.includes(') {\n  console.log("Нужен крем");\n} else {'), 'код с отступами: ' + how);
  assert.equal(available('js/14').joint.steps.find((s) => s.n === 7).see, '2\nКакао\nКруассан', 'вывод построчно');
});

// 02.01: домашние решены «вслепую» другими свойствами, снимки в Chrome совпали с эталоном, а проверка снимала шаги и называла чужие числа
test('HTML&CSS: рамка, углы, промежуток, rem, прозрачность и стороны любой записью', async () => {
  const hw = (id, ...list) => list.reduce((files, [a, b]) => swap(files, 'style.css', a, b), solution(id, 'homework'));
  const TOP = 'border-top: 8px solid #d9a05b;', SALE = 'border-top: 8px dashed #b3261e;', LINE = /border-bottom: 1px solid #ddd\w*;/, EDGE = 'border: 3px solid #7a2e4d;';
  const list = [
    ['html/07', [SALE, 'border-top-style: dashed; border-color: #b3261e;']],
    ['html/07', [SALE, 'border-top: 8px dashed; border-color: #b3261e;']],
    ['html/07', [TOP, 'border: 8px solid #d9a05b; border-left: none; border-right: none; border-bottom: none;']],
    ['html/07', [TOP, 'border: 8px solid #d9a05b; border-width: 8px 0 0;']],
    ['html/07', [EDGE, ['top', 'right', 'bottom', 'left'].map((x) => `border-${x}: 3px solid #7a2e4d;`).join(' ')]],
    ['html/07', [EDGE, 'border: 3px solid currentColor;']], ['html/07', [EDGE, 'border: 3px solid;']],
    ['html/07', ['border-radius: 14px;', 'border-radius: 14px 14px 14px 14px;']],
    ['html/07', ['border-radius: 14px;', ['top-left', 'top-right', 'bottom-right', 'bottom-left'].map((x) => `border-${x}-radius: 14px;`).join(' ')]],
    ['html/07', ['width: 320px;', 'width: 20rem;'], ['padding: 20px 28px;', 'padding: 1.25rem 1.75rem;'], ['margin: 0 auto 24px;', 'margin: 0 auto 1.5rem;'], ['max-width: 640px;', 'max-width: 40rem;'], ['padding: 32px 16px;', 'padding: 2rem 1rem;']],
    ['html/07', ['max-width: 640px;', '--wide: 640px; max-width: var(--wide);']],
    ['html/09', ['gap: 32px;', 'gap: 2rem;'], ['padding: 16px 32px;', 'padding: 1rem 2rem;']],
    ['html/09', ['gap: 28px;', 'column-gap: 28px;']], ['html/09', ['gap: 28px;', 'gap: 0 28px;']],
    ...['width: 100%;', 'width: calc(100% / 3);', 'flex: 1 1 33%;', 'flex-grow: 1; width: 0;', 'flex: 1 1 0;'].map((x) => ['html/09', [/flex: 1;/, x]]),
    ['html/11', [LINE, 'border-bottom: 1px solid; border-color: #ddd;']], ['html/11', [LINE, 'border: 1px solid #ddd; border-width: 0 0 1px;']],
    ['html/11', ['top: 0;', 'top: 0; left: 0; right: 0;']], ['html/11', ['top: 0;', 'inset: 0 0 auto 0;']], ['html/11', ['bottom: 0;', 'bottom: 0; left: 0; right: 0;']],
    ['html/11', ['inset: 0;', 'top: 0; left: 0; width: 100%; height: 100%;']], ['html/11', ['background: #ffffffcc', 'background: rgba(255, 255, 255, 0.8)']], ['html/11', ['background: #ffffffcc', 'background: rgb(255 255 255 / 80%)']],
  ];
  for (const [id, ...edits] of list) await full(id, 'homework', hw(id, ...edits), JSON.stringify(edits.map((x) => x[1])));
  const not = async (id, n, ...edits) => { const r = await grade(id, 'homework', hw(id, ...edits)); assert.deepEqual(r.steps.filter((s) => s.state === 'bad').map((s) => s.n), [n], `${id}: ${JSON.stringify(edits)}`); return r.first.mine.join(' '); };
  await not('html/07', 2, [TOP, 'border: 8px solid #d9a05b; border-top: none;']);
  await not('html/07', 4, [EDGE, 'border: 3px solid currentColor; border-left: none;']);
  assert.match(await not('html/07', 2, ['width: 320px;', 'width: 21rem;']), /21rem/, 'показано то, что написано');
  for (const x of ['flex-grow: 1;', 'width: 20%;', 'width: 100%; flex-shrink: 0;']) assert.match(await not('html/09', 5, [/flex: 1;/, x]), /одной ширины: нет/);
  await not('html/09', 3, ['gap: 28px;', 'row-gap: 28px;']);
  await not('html/11', 2, ['left: 24px;', 'left: 24px; right: 24px;']);
  await not('html/11', 5, ['background: #ffffffcc', 'background: rgba(255, 255, 255, 0.5)']);
  await not('html/11', 5, ['inset: 0;', 'top: 0; left: 0; width: 100%;']);
});

test('HTML&CSS: «Еще» через «е» и точка в конце alt не ошибка, другой текст ошибка', async () => {
  const s = solution('html/03', 'homework');
  await full('html/03', 'homework', swap(s, 'index.html', '<h2>Ещё</h2>', '<h2>Еще</h2>'), 'буква «е»');
  await full('html/03', 'homework', swap(s, 'index.html', /alt="([^"]+)"/, 'alt="$1."'), 'точка в alt');
  assert.equal((await grade('html/03', 'homework', swap(s, 'index.html', /alt="([^"]+)"/, 'alt="Фото"'))).first.n, 2);
});

// 02.01: «вслепую» решены домашние JS и TS: вывод через запятую, подпись у каждого из двух ответов, пропущенный шаг в конце файла, document
test('JavaScript: пробел перед запятой, подписи у нескольких ответов, шаг дописан в конце файла, document в задании без страницы', async () => {
  const js = (id, ...list) => list.reduce((files, [a, b]) => swap(files, 'script.js', a, b), solution(id, 'homework'));
  await full('js/10', 'homework', js('js/10', ['"По 500: " + big + ", по 200: " + small', '"По 500: ", big, ", по 200: ", small']), 'вывод через запятую');
  await full('js/12', 'homework', js('js/12', [/console\.log\(`Учеников.*\);/, 'console.log("Учеников:", report.students, ", отличников:", report.excellent, ", пропущено часов:", report.hours);'], [/console\.log\(`\$\{i \+ 1\}.*\);/, 'console.log(i + 1, ". ", s.name, ": ", s.score);']), 'вывод через запятую');
  await full('js/13', 'homework', js('js/13', ['console.log(soldOut, over25);', 'console.log("Закончился:", soldOut); console.log("Все дороже 25:", over25);'], ['console.log(pen.price, stock[0].price);', 'console.log("Со скидкой: " + pen.price); console.log("В stock: " + stock[0].price);']), 'подпись у каждого ответа');
  const late = (id, line) => { const s = js(id, [line, '']); return { ...s, 'script.js': s['script.js'] + '\n' + line }; };
  const index = 'console.log(stock.findIndex((p) => p.name === "Ластик"));', need = 'console.log("Нужна помощь: " + help);';
  await full('js/13', 'homework', late('js/13', index), 'шаг 2 в конце файла');
  await full('js/12', 'homework', late('js/12', need), 'шаг 4 в конце файла');
  for (const x of ['document.title = "Чек";', 'document.addEventListener("DOMContentLoaded", () => {});', 'window.onload = () => {};']) await full('js/10', 'homework', js('js/10', ['const names', x + '\nconst names']), x);

  const bad = async (id, files) => (await grade(id, 'homework', files)).steps.filter((s) => s.state === 'bad').map((s) => s.n);
  assert.deepEqual(await bad('js/13', js('js/13', [index, ''])), [2], 'шаг 2 не сделан');
  assert.deepEqual(await bad('js/13', js('js/13', [index, 'console.log(4);'], ['console.log(afterSale[2].qty', 'console.log(3); console.log(afterSale[2].qty'])), [2], 'неверный ответ на месте шага');
  const { alignSteps } = await import('../../engine/js-check.js');
  const ok = (want, got) => alignSteps(want.map((text, i) => ({ step: i + 1, text })), got).map((s) => s.ok);
  assert.deepEqual(ok(['а', '3', '5'], ['а', '5', '3']), [true, true, true], 'два шага поменяны местами, оба ответа верны');
  assert.ok(ok(['а', '3', 'б', '5', 'в'], ['а', '5', 'б', '3', 'в']).includes(false), 'ответы двух шагов перепутаны');
  assert.deepEqual(ok(['а', '3', '5', 'б'], ['а', '3', 'б']), [true, true, false, true]);
  assert.deepEqual(ok(['24 30'], ['Цена: 30', 'Было: 24']), [false], 'порядок ответов важен');
  assert.deepEqual(ok(['Привет, Аня'], ['Привет,Аня']), [false], 'забытый пробел это ошибка');
});

test('TypeScript: строка ошибки из файла ученика и с полями в конструкторе, new раньше class объяснён, не прислан types.ts', async () => {
  const s = solution('ts/05', 'homework'), name = 'src/main.ts', row = (text, part) => text.slice(0, text.indexOf(part)).split('\n').length;
  const own = s[name] + '\nclass Extra {\n  // скидка\n\n  constructor(private discount = 0) {}\n\n  get left() {\n    return discount;\n  }\n}\n\nconsole.log(new Extra().left);\n';
  let r = await grade('ts/05', 'homework', { ...s, [name]: own });
  assert.ok(r.notes[0].includes(`${name}, строка ${row(own, 'return discount;')}: «discount» не объявлено`), r.notes[0]);
  r = await grade('ts/05', 'homework', { ...s, [name]: 'const early = new Extra();\n' + own });
  assert.match(r.notes[0], /строка 1: «Extra» используется раньше, чем объявлено: перенесите объявление/);
  const two = solution('ts/02', 'homework');
  const values = { ...two, [name]: two[name].replace(/import type/g, 'import') };
  await full('ts/02', 'homework', values, 'import без type');
  r = await grade('ts/02', 'homework', { [name]: values[name] });
  assert.ok(r.empty, 'прислали один main.ts: не оценка');
  assert.match(r.notes[0], /^Не хватает файла src\/types\.ts\. Пришлите все файлы/);
});

// 02.01: письменные вопросы были только в конце кода, ученик сдавал работу, не узнав о них
test('в последнем шаге сказано о вопросах в конце файла, если они там есть; сравнению это не мешает', () => {
  const last = (id) => available(id).homework.steps.at(-1).what;
  for (const [id, f] of [['html/01', 'index.html'], ['js/05', 'script.js'], ['react/03', 'src/']]) assert.match(last(id), new RegExp('ответьте на вопросы: они в конце файла ' + f), id);
  const steps = available('html/01').homework.steps;
  assert.equal(steps.filter((s) => /ответьте на вопросы/.test(s.what || '')).length, 1);
  assert.doesNotMatch(JSON.stringify(steps), /строка ниже/);
  assert.doesNotMatch(available('html/01').joint.steps.at(-1).what || '', /ответьте на вопросы/);
});
