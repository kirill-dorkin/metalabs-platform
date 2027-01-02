// Автопроверка практики по архиву (SPEC.md, модуль 12, приёмка): эталон — все шаги ✓; заготовка — ✗ с подсказкой
// у первого шага; подсказка подробнее после трёх попыток на одном шаге; не чаще раза в 30 секунд;
// «..» и абсолютные пути в архиве отбрасываются, «zip-бомба» — отказ; таблица группы у преподавателя.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import os from 'node:os';
import { execSync } from 'node:child_process';
import { startServer } from './helpers.js';
import * as att from '../../server/services/attendance.js';
import * as practice from '../../server/services/practice.js';
import { readZip, projectRoot } from '../../server/zip.js';
import { runMarkup } from '../../engine/markup-check.js';

const C = new URL('../../course/html/13/', import.meta.url).pathname;
const SCHOOL = '77.88.1.10';

function dirFiles(d, base = d, out = {}) {
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f);
    if (fs.statSync(p).isDirectory()) dirFiles(p, base, out);
    else out[path.relative(base, p)] = fs.readFileSync(p);
  }
  return out;
}
// Небольшой ZIP-писатель для теста (deflate); size — подделать заявленный размер
function makeZip(entries) {
  const locals = [], central = [];
  let off = 0;
  for (const [name, content, opts = {}] of entries) {
    const data = Buffer.isBuffer(content) ? content : Buffer.from(String(content));
    const comp = zlib.deflateRawSync(data);
    const nb = Buffer.from(name, 'utf8');
    const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(0x800, 6); lh.writeUInt16LE(8, 8);
    lh.writeUInt32LE(zlib.crc32(data), 14); lh.writeUInt32LE(comp.length, 18); lh.writeUInt32LE(opts.size ?? data.length, 22); lh.writeUInt16LE(nb.length, 26);
    const ch = Buffer.alloc(46); ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(0x800, 8); ch.writeUInt16LE(8, 10);
    ch.writeUInt32LE(zlib.crc32(data), 16); ch.writeUInt32LE(comp.length, 20); ch.writeUInt32LE(opts.size ?? data.length, 24); ch.writeUInt16LE(nb.length, 28); ch.writeUInt32LE(off, 42);
    locals.push(lh, nb, comp); central.push(ch, nb);
    off += 30 + nb.length + comp.length;
  }
  const cd = Buffer.concat(central);
  const end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(off, 16);
  return Buffer.concat([...locals, cd, end]);
}
const zipOf = (dir, prefix) => makeZip(Object.entries(dirFiles(dir)).map(([k, v]) => [prefix + k, v]));

test('архив: пути с «..» и абсолютные отбрасываются, корень — папка с index.html, «zip-бомба» — отказ', () => {
  const z = makeZip([['../../etc/passwd', 'x'], ['/abs.html', 'x'], ['__MACOSX/a.html', 'x'], ['work/joint/index.html', '<h1>a</h1>'], ['work/joint/img/a.png', 'PNG'], ['work/joint/node_modules/x.js', '1']]);
  const files = readZip(z);
  assert.deepEqual(Object.keys(files).sort(), ['work/joint/img/a.png', 'work/joint/index.html']);
  assert.equal(files['work/joint/img/a.png'], '', 'картинка — только имя');
  assert.deepEqual(Object.keys(projectRoot(files).files).sort(), ['img/a.png', 'index.html']);
  // 3 МБ нулей сжимаются в несколько КБ, но файл больше 2 МБ — отказ (и заявленный размер подделан)
  assert.throws(() => readZip(makeZip([['index.html', Buffer.alloc(3 * 1024 * 1024)]])), /больше 2 МБ/);
  assert.throws(() => readZip(makeZip([['index.html', Buffer.alloc(3 * 1024 * 1024), { size: 100 }]])), /больше 2 МБ/);
  assert.throws(() => readZip(Buffer.from('not a zip at all, definitely not a zip')), /не ZIP/);
});

test('автопроверка практики: эталон ✓, заготовка ✗ с подсказкой, 30 секунд, подсказка подробнее, таблица группы', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Практика 17', students: 'Асанова Алина\nБеков Тимур\nИванова Айпери', position: 'html/13' })).data;
    const code = (await call('POST', '/api/live/create', { lesson: 'html/13', group: g.id })).data.code;
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } }, { 'x-real-ip': SCHOOL });
    for (const [k, s] of g.students.entries()) await att.beat(code, { device: 'd' + k, pin: s.pin, visible: true }, SCHOOL);

    // какие практики проверяются — без эталона
    const av = (await call('GET', '/api/practice/html/13')).data.parts;
    assert.deepEqual(Object.keys(av).sort(), ['homework', 'joint', 'solo']);
    assert.equal(av.joint.steps.length, 7);
    // 28.11 (практика в браузере, SPEC.md §7.27): у шага его строки ТЗ из открытой заготовки (что, как, проверьте); эталона нет
    assert.deepEqual(Object.keys(av.joint).sort(), ['files', 'mode', 'steps'], 'эталонных значений нет');
    assert.ok(av.joint.steps.every((x) => Object.keys(x).every((k) => ['n', 'title', 'checked', 'file', 'what', 'how', 'hint', 'see'].includes(k))));
    const starter = fs.readdirSync(C + 'materials/joint').map((f) => fs.readFileSync(C + 'materials/joint/' + f, 'utf8')).join('\n').replace(/\s+/g, ' ');
    assert.ok(av.joint.steps.every((x) => !x.what || starter.includes(x.what.split(' ').slice(0, 4).join(' '))), 'текст шага взят из ТЗ заготовки, она открыта всем');

    // эталон архивом (в папке joint/) — все шаги ✓, попытка за учеником
    const base = (await call('GET', '/api/health')).status && server.address().port;
    const send = (body, q, type) => fetch(`http://localhost:${base}/api/practice/html/13/joint/check?${q}`, { method: 'POST', headers: { 'Content-Type': type }, body }).then(async (r) => ({ status: r.status, data: await r.json() }));
    let r = await send(zipOf(C + 'teacher/joint-solution', 'joint/'), `code=${code}&device=d0`, 'application/zip');
    assert.equal(r.status, 200, JSON.stringify(r.data));
    assert.equal(r.data.done, 7); assert.equal(r.data.total, 7); assert.equal(r.data.first, null); assert.equal(r.data.saved, true);
    assert.ok(r.data.steps.every((s) => s.state === 'ok'));
    // сразу ещё раз — «не чаще раза в 30 секунд»
    r = await send(zipOf(C + 'teacher/joint-solution', ''), `code=${code}&device=d0`, 'application/zip');
    assert.equal(r.status, 429); assert.match(r.data.error, /через \d+ с/);

    // заготовка файлами (не архивом) — ни одного шага, подсказка у шага 1 без ответа
    const start = Object.fromEntries(Object.entries(dirFiles(C + 'materials/joint')).map(([k, v]) => [k, v.toString('utf8')]));
    r = await send(JSON.stringify({ files: start }), `code=${code}&device=d1`, 'application/json');
    assert.equal(r.status, 200, JSON.stringify(r.data));
    assert.equal(r.data.done, 0); assert.equal(r.data.first.n, 1); assert.equal(r.data.first.title, 'ИМЯ');
    assert.ok(r.data.first.labels.includes('имя'));
    assert.equal(r.data.first.more, undefined, 'подробная подсказка — не с первой попытки');
    const want = fs.readFileSync(C + 'teacher/joint-expect.txt', 'utf8').trim().split('\n');
    assert.ok(want.every((w) => !JSON.stringify(r.data).includes(w)), 'строк эталона ученик не видит');

    // без index.html
    const empty = await practice.grade('html/13', 'joint', { 'style.css': 'body{}' });
    assert.equal(empty.done, 0); assert.match(empty.notes[0], /Не хватает файла index\.html/);

    // три попытки на одном шаге — подсказка подробнее (время — через сервис)
    const t0 = Date.now() + 60_000;
    let x = await practice.check({ lessonId: 'html/13', part: 'joint', files: start, code, device: 'd1' }, t0);
    assert.equal(x.attempt, 2); assert.equal(x.first.more, undefined);
    await assert.rejects(practice.check({ lessonId: 'html/13', part: 'joint', files: start, code, device: 'd1' }, t0 + 10_000), /через 20 с/);
    x = await practice.check({ lessonId: 'html/13', part: 'joint', files: start, code, device: 'd1' }, t0 + 31_000);
    assert.equal(x.attempt, 3); assert.ok(x.first.more && x.first.more.see, 'Проверьте: из ТЗ');
    // шаг 1 сделан (имя) — первый несделанный уже шаг 2
    const half = { ...start, 'index.html': start['index.html'].replace('<!--\n        ── ШАГ 2', '<label for="name">Ваше имя</label>\n      <input type="text" id="name" name="name" placeholder="Айгуль" required>\n      <!--\n        ── ШАГ 2') };
    x = await practice.check({ lessonId: 'html/13', part: 'joint', files: half, code, device: 'd1' }, t0 + 62_000);
    assert.equal(x.steps.find((s) => s.n === 1).state, 'ok', JSON.stringify(x.steps));
    assert.equal(x.first.n, 2); assert.equal(x.attempt, 1);

    // не тот архив — не попытка: сразу можно прислать снова
    const e1 = await practice.check({ lessonId: 'html/13', part: 'joint', files: { 'readme.md': 'x' }, device: 'yy', ip: '5.6.7.8' }, t0);
    assert.equal(e1.empty, true);
    const e2 = await practice.check({ lessonId: 'html/13', part: 'joint', files: start, device: 'yy', ip: '5.6.7.8' }, t0 + 1000);
    assert.equal(e2.saved, false); assert.ok(e2.total > 0);
    // без ссылки группы — проверка без сохранения
    x = await practice.check({ lessonId: 'html/13', part: 'joint', files: start, device: 'zz', ip: '1.2.3.4' }, t0);
    assert.equal(x.saved, false);

    // преподаватель: живая таблица занятия
    const v = (await call('GET', `/api/live/${code}/practice`)).data.parts.joint;
    assert.equal(v.tried, 2); assert.equal(v.complete, 1);
    assert.deepEqual([v.stuck.n, v.stuck.count], [2, 1]);
    const ivanova = v.students.find((s) => s.name.startsWith('Иванова'));
    assert.equal(ivanova.tries, 0);
    const bekov = v.students.find((s) => s.name.startsWith('Беков'));
    assert.equal(bekov.tries, 4); assert.equal(bekov.firstBad, 2);
    // у ученика — все попытки
    const at = (await call('GET', `/api/teacher/students/${bekov.id}/practice?lesson=html/13`)).data.attempts;
    assert.equal(at.length, 4); assert.equal(at[1].same, true, 'та же заготовка — «без изменений»');
    // нет автопроверки
    assert.equal((await call('POST', '/api/practice/html/99/joint/check', { files: { 'index.html': 'x' } })).status, 404);
  } finally { server.close(); }
});

test('шрифт из Google Fonts (HTML&CSS #16): ссылка на внешний адрес не «не найден файл стилей», свой style.css читается', () => {
  const page = '<!doctype html><html><head><link rel="preconnect" href="https://fonts.googleapis.com">'
    + '<link href="https://fonts.googleapis.com/css2?family=Nunito:wght@400;700&display=swap" rel="stylesheet">'
    + '<link rel="stylesheet" href="//cdn.example.com/a.css"><link rel="stylesheet" href="style.css"></head><body><p>Берег</p></body></html>';
  const r = runMarkup({ 'index.html': page, 'style.css': 'p { font-family: "Nunito", sans-serif; }' }, "log(css('p', 'font-family'))");
  assert.deepEqual(r.notes, []);
  assert.equal(r.lines[0].text, '"nunito", sans-serif'); // значения CSS проверка сравнивает маленькими буквами
  // свой файл стилей по-прежнему ищется: опечатка в href — подсказка
  const miss = runMarkup({ 'index.html': page.replace('href="style.css"', 'href="styles.css"'), 'style.css': '' }, "log('x')");
  assert.ok(miss.notes.some((n) => /Не найден файл стилей «styles\.css»/.test(n)), miss.notes.join(' | '));
});

test('все практики HTML&CSS: эталон проходит все шаги, заготовка — нет', async () => {
  const all = JSON.parse(fs.readFileSync(new URL('../../engine/practice-checks.json', import.meta.url), 'utf8'));
  const text = (d) => Object.fromEntries(Object.entries(dirFiles(d)).map(([k, v]) => [k, /\.(html|css)$/.test(k) ? v.toString('utf8') : '']));
  let n = 0;
  for (const [id, parts] of Object.entries(all)) for (const part of Object.keys(parts)) {
    if (parts[part].mode === 'js') continue;
    const L = new URL('../../course/' + id + '/', import.meta.url).pathname;
    const sol = await practice.grade(id, part, text(L + 'teacher/' + part + '-solution'));
    assert.equal(sol.done, sol.total, id + ' ' + part + ': эталон — ' + JSON.stringify(sol.first));
    assert.ok(sol.total > 0, id + ' ' + part + ': нет проверяемых шагов');
    const st = await practice.grade(id, part, text(L + 'materials/' + part));
    assert.ok(st.done < st.total, id + ' ' + part + ': заготовка проходит всё');
    n++;
  }
  assert.ok(n >= 39);
});

test('практика JavaScript: эталон ✓ (с действиями на странице), заготовка ✗ с «ждали в консоли», бесконечный цикл — без зависания', async () => {
  const all = JSON.parse(fs.readFileSync(new URL('../../engine/practice-checks.json', import.meta.url), 'utf8'));
  const js = Object.entries(all).flatMap(([id, parts]) => Object.entries(parts).filter(([, t]) => t.mode === 'js').map(([part]) => [id, part]));
  assert.ok(js.length >= 60, 'практик JS с автопроверкой: ' + js.length);
  for (const [id, part] of [['js/02', 'joint'], ['js/16', 'joint'], ['js/19', 'homework'], ['js/24', 'solo']]) {
    const L = new URL('../../course/' + id + '/', import.meta.url).pathname;
    const sol = await practice.grade(id, part, { 'joint/script.js': fs.readFileSync(L + 'teacher/' + part + '-solution.js', 'utf8'), 'joint/index.html': '' });
    assert.equal(sol.done, sol.total, id + ' ' + part + ': ' + JSON.stringify(sol.first) + sol.notes);
    const st = await practice.grade(id, part, { 'script.js': fs.readFileSync(L + 'materials/' + part + '/script.js', 'utf8') });
    assert.ok(st.done < st.total);
    assert.ok(st.first.expected.length, 'что ждали — из «Проверки» ТЗ');
  }
  // js/16: шаг 1 сделан, шаг 2 нет — шаг 3 проверяется сам по себе (выравнивание, а не по номеру строки)
  const L = new URL('../../course/js/16/', import.meta.url).pathname;
  const sol = fs.readFileSync(L + 'teacher/joint-solution.js', 'utf8');
  const noTheme = sol.replace(/theme\.addEventListener\("click"[\s\S]*?\n\}\);\n/, '');
  assert.notEqual(noTheme, sol);
  const r = await practice.grade('js/16', 'joint', { 'script.js': noTheme });
  assert.equal(r.steps.find((s) => s.n === 1).state, 'ok');
  assert.equal(r.steps.find((s) => s.n === 2).state, 'bad');
  assert.equal(r.steps.find((s) => s.n === 3).state, 'ok', JSON.stringify(r.steps));
  assert.equal(r.first.n, 2);
  // бесконечный цикл
  const t0 = Date.now();
  const loop = await practice.grade('js/02', 'joint', { 'script.js': 'while (true) {}' });
  assert.ok(Date.now() - t0 < 8000);
  assert.match(loop.notes[0], /слишком долго — похоже на бесконечный цикл/);
  assert.equal(loop.done, 0);
});

test('практика JavaScript с модулями (JS #21): import / export по файлам, ошибка называет файл', async () => {
  const L = new URL('../../course/js/21/', import.meta.url).pathname;
  const dir = (d, pre = '') => Object.fromEntries(fs.readdirSync(d).filter((f) => /\.(js|html)$/.test(f)).map((f) => [pre + f, fs.readFileSync(d + '/' + f, 'utf8')]));
  for (const part of ['joint', 'solo', 'homework']) {
    const sol = await practice.grade('js/21', part, dir(L + 'teacher/' + part + '-solution', 'my-project/'));
    assert.equal(sol.done, sol.total, part + ': ' + JSON.stringify(sol.first) + sol.notes);
    const st = await practice.grade('js/21', part, dir(L + 'materials/' + part));
    assert.ok(st.done < st.total, part);
  }
  // забыли export у formatPrice — как в браузере: модуль не загрузился, ни один шаг не выполнен, причина названа
  const files = dir(L + 'teacher/joint-solution');
  files['utils.js'] = files['utils.js'].replace('export function formatPrice', 'function formatPrice');
  const r = await practice.grade('js/21', 'joint', files);
  assert.equal(r.done, 0);
  assert.match(r.notes[0], /В файле utils\.js нет export «formatPrice»/);
  // синтаксическая ошибка — с именем файла
  files['utils.js'] = 'export function total(items) { return items.reduce((s, i) => s + i.price, 0) ';
  const e = await practice.grade('js/21', 'joint', files);
  assert.match(e.notes[0], /Синтаксическая ошибка.*в файле utils\.js/);
});

test('практика TypeScript (TS 1–5): типы убираются, проект src/*.ts, импорт без расширения', async () => {
  const all = JSON.parse(fs.readFileSync(new URL('../../engine/practice-checks.json', import.meta.url), 'utf8'));
  const ts = Object.keys(all).filter((id) => id.startsWith('ts/'));
  assert.ok(ts.length >= 5, ts.join(','));
  const tree = (d, pre = '', out = {}) => { for (const f of fs.readdirSync(d)) { const p = d + '/' + f; if (fs.statSync(p).isDirectory()) tree(p, pre + f + '/', out); else out[pre + f] = fs.readFileSync(p, 'utf8'); } return out; };
  for (const id of ['ts/01', 'ts/04', 'ts/06']) {
    const L = new URL('../../course/' + id + '/', import.meta.url).pathname;
    const sol = await practice.grade(id, 'joint', tree(L + 'teacher/joint-solution', 'project/'));
    assert.equal(sol.done, sol.total, id + ': ' + JSON.stringify(sol.first) + sol.notes);
    const st = await practice.grade(id, 'joint', tree(L + 'materials/joint'));
    assert.ok(st.done < st.total, id);
  }
});

const hasGit = (() => { try { return execSync('git --version && bash --version', { stdio: 'pipe' }) && true; } catch { return false; } })();
test('практика Git: история из папки .git — коммиты, .gitignore, личное не в истории', { skip: !hasGit && 'нет git или bash' }, async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mlg-'));
  const run = (cmd, cwd) => execSync(cmd, { cwd, env: { PATH: process.env.PATH, HOME: path.join(tmp, 'home'), GIT_CONFIG_NOSYSTEM: '1', LC_ALL: 'C' }, stdio: 'pipe' });
  try {
    fs.mkdirSync(path.join(tmp, 'home'));
    const C = new URL('../../course/git/01/', import.meta.url).pathname;
    const work = path.join(tmp, 'joint');
    fs.cpSync(C + 'materials/joint', work, { recursive: true, filter: (f) => path.basename(f) !== 'TASK.md' });
    run('bash ' + JSON.stringify(C + 'teacher/joint-solution.sh'), work);
    const zipDir = (d, pre) => makeZip(fs.readdirSync(d, { recursive: true }).map(String).filter((f) => fs.statSync(path.join(d, f)).isFile()).map((f) => [pre + f, fs.readFileSync(path.join(d, f))]));
    const files = readZip(zipDir(work, 'joint/'));
    assert.ok(Object.keys(files).some((k) => k.startsWith('joint/.git/objects/')), '.git попал в архив');
    let r = await practice.grade('git/01', 'joint', files);
    assert.equal(r.done, r.total, JSON.stringify(r.first));
    // без .git — понятный отказ
    r = await practice.grade('git/01', 'joint', readZip(zipDir(C + 'materials/joint', '')));
    assert.equal(r.empty, true); assert.match(r.notes[0], /нет скрытой папки \.git/);
    // личное попало в историю — шаг «Личное — не в историю» не сделан
    run('git add -f notes.txt && git commit -q -m "заметки"', work);
    r = await practice.grade('git/01', 'joint', readZip(zipDir(work, '')));
    const bad = r.steps.find((s) => s.state === 'bad');
    assert.equal(bad.n, 2, JSON.stringify(r.steps)); // шаг 2 «Личное — не в историю»
    assert.ok(r.first.expected.some((x) => /нет: notes\.txt/.test(x)));
    // так тоже верно (27.12): точка в подписи, «drafts» без косой черты, лишнее слияние после git pull
    const { hasFact } = await import('../../engine/git-facts.js');
    assert.ok(hasFact('коммит: Цена на бороду', ['коммит: цена на бороду.']) && !hasFact('коммит: Цена на бороду', ['коммит: Цена']));
    assert.ok(hasFact('.gitignore: drafts/', ['.gitignore: /drafts']) && !hasFact('.gitignore: drafts/', ['.gitignore: draft']));
    assert.ok(hasFact('слияний: 1', ['слияний: 2']) && !hasFact('слияний: 2', ['слияний: 1']) && !hasFact('слияний: 1', []));
    // упакованные объекты (после git gc / clone) тоже читаются
    run('git gc -q --aggressive', work);
    run('git reset -q --hard HEAD~1', work);
    r = await practice.grade('git/01', 'joint', readZip(zipDir(work, '')));
    assert.equal(r.done, r.total, 'после gc: ' + JSON.stringify(r.first));
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});

// 02.01: цена не изменена, README пустой, логотипа нет, последний push забыт, а было «Все шаги выполнены» или «создайте репозиторий»
test('практика Git: содержимое файлов последнего коммита, забытый push и маркеры конфликта видны в своём шаге', { skip: !hasGit && 'нет git или bash' }, async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mlg-'));
  let k = 0;
  const grade = async (n, part, ...edits) => {
    const box = path.join(tmp, String(++k)), work = path.join(box, part), C = new URL(`../../course/git/${n}/`, import.meta.url).pathname;
    fs.cpSync(C + 'materials/' + part, work, { recursive: true });
    let sh = fs.readFileSync(C + `teacher/${part}-solution.sh`, 'utf8');
    for (const [from, to] of edits) { assert.ok(sh.includes(from), from); sh = sh.replace(from, to); }
    fs.writeFileSync(path.join(box, 's.sh'), sh);
    execSync('bash ../s.sh', { cwd: work, env: { PATH: process.env.PATH, HOME: box, GIT_CONFIG_NOSYSTEM: '1', LC_ALL: 'C' }, stdio: 'pipe' });
    const files = Object.fromEntries(fs.readdirSync(work, { recursive: true }).map(String).filter((f) => fs.statSync(path.join(work, f)).isFile()).map((f) => ['hw/' + f, fs.readFileSync(path.join(work, f), f.startsWith('.git/') ? null : 'utf8')])); // как readZip: TASK.md текстом, по нему видна версия задания
    const r = await practice.grade('git/' + n, part, files);
    return { ...r, bad: r.steps.filter((s) => s.state === 'bad').map((s) => s.n) };
  };
  try {
    assert.deepEqual((await grade('02', 'homework')).bad, []);
    let r = await grade('02', 'homework', ['git commit -q -m "Логотип на сайте"\ngit push -q 2>/dev/null', 'git commit -q -m "Логотип на сайте"']);
    assert.deepEqual(r.bad, [7]);
    assert.match(r.first.mine.join(), /не отправлен коммит «Логотип на сайте».*git push/);
    assert.deepEqual((await grade('02', 'homework', ["'# Барбершоп Усы\\n\\nСайт: https://emir.github.io/barbershop/\\n'", "'привет\\n'"])).bad, [4]);
    r = await grade('02', 'homework', ['sed -i.bak \'s|  <h1>|  <img src="img/Logo.svg"', 'sed -i.bak \'s|  <h1>|  <img src="img/logo.svg"']);
    assert.deepEqual(r.bad, [7], 'на Pages картинки с другим регистром не будет');
    assert.match(r.first.expected.join() + r.first.mine.join(), /img\/Logo\.svg.*сделайте коммит/);
    // отправлена не вся работа, но ни разу: шаг 2
    assert.deepEqual((await grade('02', 'homework', ['git remote add origin ../github.git', 'git remote add github ../github.git'], ['git push -q -u origin main', 'git push -q -u github main'])).bad, [2]);
    // сайт на Pages машина не видит: шаг не в счёте
    r = await grade('02', 'joint');
    assert.equal(r.steps.find((s) => s.n === 5).state, 'skip');
    assert.equal(r.done, r.total);
    r = await grade('03', 'joint', ['awk \'/^<<<<<<</', 'true || awk \'/^<<<<<<</'], [' && mv index.tmp index.html', '']);
    assert.deepEqual(r.bad, [6], 'в коммите остались маркеры конфликта');
    // 02.01: забыт последний git pull. Совет один, сделанные шаги засчитаны, «исправьте файл» не предлагаем
    const end = 'merge_pr 2 feature/price\ngit switch -q main\ngit pull -q';
    r = await grade('03', 'homework', [end, end.replace('git pull -q', 'git fetch -q')]);
    assert.deepEqual([r.bad, r.first.n, r.first.mine, r.first.expected], [[6], 6, [], []]);
    assert.match(r.first.what, /^На GitHub есть коммит, которого нет у вас в ветке main: сделайте git pull и сожмите/);
    r = await grade('03', 'homework', [end, end.replace('\ngit pull -q', '')], ['git branch -q -d feature/price', 'true'], ['git push -q origin --delete feature/price', 'true']);
    assert.deepEqual([r.bad, r.first.n], [[6], 6], 'без git fetch видно по ветке feature/price');
    assert.match(r.first.what, /есть в ветке feature\/price, а в main их нет.*сделайте git pull/);
    // логотип сохранён поверх старой истории: она разошлась с GitHub, и git push там отказан
    r = await grade('02', 'homework', ['git pull -q\ngit log --format=%s\ngrep -o "700 сом" index.html', 'true'], ['"Логотип на сайте"\ngit push -q 2>/dev/null', '"Логотип на сайте"']);
    assert.equal(r.first.n, 5);
    assert.match(r.first.what, /сделайте git pull, потом git push/);
    assert.doesNotMatch(JSON.stringify(r.first), /исправьте файл/);
    r = await grade('02', 'joint', ['git pull -q', 'git fetch -q']);
    assert.deepEqual([r.bad, /сделайте git pull и/.test(r.first.what)], [[6], true], JSON.stringify(r.first));
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});

test('JS #21: забыли export / опечатка в import — понятная ошибка, как в браузере', async () => {
  const L = new URL('../../course/js/21/teacher/joint-solution/', import.meta.url).pathname;
  const base = Object.fromEntries(fs.readdirSync(L).map((f) => [f, fs.readFileSync(L + f, 'utf8')]));
  let r = await practice.grade('js/21', 'joint', { ...base, 'data.js': base['data.js'].replace('export const menu', 'const menu') });
  assert.match(r.notes[0], /В файле data\.js нет export «menu»/);
  r = await practice.grade('js/21', 'joint', { ...base, 'greet.js': base['greet.js'].replace('export default function', 'function') });
  assert.match(r.notes[0], /В файле greet\.js нет export default/);
  r = await practice.grade('js/21', 'joint', { ...base, 'main.js': 'import { menu } from "./data.js";\nconsole.log(menu.lenght.x);' });
  assert.match(r.notes[0], /Код берёт «\.x» у undefined/);
});

// 15.11 (проход урока): в группе без списка попытка ученика ни за кем не записывалась — у преподавателя пустая таблица
test('автопроверка в группе без списка: попытка — за учеником, вписавшим фамилию и имя; таблица группы по именам', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Практика без списка', students: '', position: 'html/13' })).data;
    const code = (await call('POST', '/api/live/create', { lesson: 'html/13', group: g.id })).data.code;
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } }, { 'x-real-ip': SCHOOL });
    await att.beat(code, { device: 'a', name: 'Асанова Алина', visible: true }, SCHOOL);
    await att.beat(code, { device: 'b', name: 'Беков Тимур', visible: true }, SCHOOL);
    const start = Object.fromEntries(Object.entries(dirFiles(C + 'materials/joint')).map(([k, v]) => [k, v.toString('utf8')]));
    const x = await practice.check({ lessonId: 'html/13', part: 'joint', files: start, code, device: 'a' });
    assert.equal(x.saved, true, 'записано за ученицей'); assert.equal(x.student, 'Алина');
    const v = (await call('GET', `/api/teacher/groups/${g.id}/practice?lesson=html/13`)).data;
    const rows = v.parts.joint.students.map((s) => [s.name, s.tries]);
    assert.deepEqual(rows, [['Асанова Алина', 1], ['Беков Тимур', 0]]);
    const live = (await call('GET', `/api/live/${code}/practice`)).data;
    assert.equal(live.parts.joint.tried, 1, 'живая таблица на уроке — тоже');
  } finally { server.close(); }
});

// 27.12: домашние решены «вслепую», как ученик: верные работы теряли шаги, а оценку ставит только автопроверка
test('верная работа, написанная иначе, получает все шаги; настоящая ошибка — нет', async () => {
  const { grade } = await import('../../server/services/practice.js'), { sameValue } = await import('../../engine/graders/css.js'), { alignSteps } = await import('../../engine/js-check.js');
  const C = path.join(import.meta.dirname, '..', '..', 'course'), read = (l, d, f) => fs.readFileSync(path.join(C, l, d, f), 'utf8');
  const ok = (want, got) => alignSteps(want.map((text, i) => ({ step: i + 1, text })), got).map((s) => s.ok);
  assert.deepEqual(ok(['10 — 18°', '«Ещё» 2 × 3', 'Учусь в MetaLabs'], ['10 - 18', '"Еще" 2 x 3', 'Учусь в  MetaLabs']), [true, true, true], 'знаки, которых нет на клавиатуре');
  assert.deepEqual(ok(['a', '4 5', 'b'], ['a', '4', '5', 'b']), [true, true, true], 'два вывода вместо одного');
  assert.deepEqual(ok(['a', '4 5', 'b'], ['a', '5', '4', 'b']), [true, false, true], 'порядок важен');
  assert.deepEqual(ok(['-5'], ['5']), [false]);
  assert.equal(sameValue('шрифт: verdana, geneva, tahoma, sans-serif'), sameValue('шрифт: verdana, sans-serif'));
  assert.notEqual(sameValue('шрифт: arial, sans-serif'), sameValue('шрифт: verdana, sans-serif'));
  assert.notEqual(sameValue('скругление 8px'), sameValue('скругление 80px'));
  const form = { 'index.html': read('html/13', 'teacher/homework-solution', 'index.html'), 'style.css': read('html/13', 'teacher/homework-solution', 'style.css') };
  const more = (x) => ({ ...form, 'index.html': form['index.html'].replace('</form>', x + '</form>') });
  assert.equal((await grade('html/13', 'homework', more('<label for="own">Гостей</label><input id="own" name="own" type="number">'))).first, null, 'своё поле с подписью');
  assert.equal((await grade('html/13', 'homework', more('<input id="own" name="own" type="number">'))).first?.n, 4, 'своё поле без подписи');
});
