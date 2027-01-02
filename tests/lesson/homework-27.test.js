// Путь домашней работы целиком (27.12): сдал ученик, увидел учитель, долг ушёл везде одинаково. Каждый случай на старом коде падает
// Сценарий: docs/SCENARIOS.md «Тест открывает ДЗ, работы сдаются в LMS»
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { startServer, takeTest } from './helpers.js';
import { getDb } from '../../server/db.js';
import * as staff from '../../server/services/staff.js';
import * as groups from '../../server/services/groups.js';
import * as practice from '../../server/services/practice.js';
import { submit, setWorkSince } from '../../server/services/work.js';
import { makeZip } from '../../web/app/zip-make.js';

const DAY = 864e5;
const zip = (part) => fs.readFileSync(new URL(`../../course/js/14/materials/${part}.zip`, import.meta.url));
const HW = zip('homework'), JOINT = zip('joint'), OTHER = Buffer.from(await makeZip({ 'script.js': 'console.log(1);' }).arrayBuffer());

// группа, урок js/14 проведён вчера без трансляции
async function setup(call) {
  setWorkSince(0);
  await call('POST', '/api/teacher/login', { password: 'secret' });
  const g = (await call('POST', '/api/teacher/groups', { title: 'Домашка-' + Math.random().toString(36).slice(2, 6), position: 'js/14', students: 'Асанова Алина\nБеков Тимур' })).data;
  const db = await getDb(), at = Date.now() - DAY;
  await db.run('UPDATE students SET created_at = ? WHERE group_id = ?', [at - 30 * DAY, g.id]);
  await db.run("INSERT INTO group_lessons (group_id, lesson_id, state, source, at) VALUES (?, 'js/14', 'done', 'nobroadcast', ?) ON CONFLICT (group_id, lesson_id) DO UPDATE SET state = 'done', source = 'nobroadcast', at = excluded.at", [g.id, at]);
  groups.forgetGroup(g.id);
  const token = (await call('POST', `/api/teacher/students/${g.students[0].id}/report-link`, {})).data.token;
  return { g, token, st: g.students[0], db };
}
const lessonOf = async (call, token) => (await call('GET', `/api/me/${token}/cabinet`)).data.lessons.find((l) => l.lessonId === 'js/14');
const done = (server) => { server.close(); setWorkSince(Date.UTC(2026, 11, 22) - 6 * 3600_000); };

test('«Путь» и «Задания» согласны: шаг «домашнее задание» закрыт, когда работа сдана, и открыт снова при оценке 3 и 2', async () => {
  const { call, server } = await startServer();
  try {
    const { token, st, db } = await setup(call);
    await takeTest(call, token, 3);
    assert.equal((await lessonOf(call, token)).steps.hw, 0, 'не сдано');
    // все шаги проверены кнопкой «Проверить», но работа не сдана: «Задания» просят сдать, «Путь» тоже
    const total = practice.checkedOf(practice.available('js/14').homework);
    await db.run("INSERT INTO practice_attempts (id, who, student_id, lesson_id, part, done, total, ok_steps, notes, files_hash, at) VALUES ('hw27', ?, ?, 'js/14', 'homework', ?, ?, '[]', 0, 'x', ?)", ['s:' + st.id, st.id, total, total, Date.now()]);
    let l = await lessonOf(call, token);
    assert.equal(l.work.homework.sent, false);
    assert.equal(l.steps.hw, 0, 'проверил, но не сдал: шаг остался');
    await db.run("DELETE FROM practice_attempts WHERE id = 'hw27'");
    await submit(token, 'js/14', 'homework', HW);
    assert.equal((await lessonOf(call, token)).steps.hw, 0, 'автопроверка сразу поставила 2: шаг открыт, работу исправляют');
    const at = async () => (await db.get('SELECT id, graded_at FROM work_submissions WHERE student_id = ?', [st.id])), { id, graded_at } = await at();
    assert.equal((await call('POST', `/api/teacher/work/${id}/grade`, { grade: 5, seen: Number(graded_at) })).status, 200);
    assert.equal((await lessonOf(call, token)).steps.hw, 1, 'оценка 5: «осталось: домашнее задание» не пишем');
    await call('POST', `/api/teacher/work/${id}/grade`, { grade: 2, comment: 'Шаг 1', seen: Number((await db.get('SELECT graded_at FROM work_submissions WHERE id = ?', [id])).graded_at) });
    l = await lessonOf(call, token);
    assert.equal(l.work.homework.grade, 2);
    assert.equal(l.steps.hw, 0, 'оценка 2: «Исправить» в «Заданиях», шаг и на «Пути»');
  } finally { done(server); }
});

test('одна и та же работа ушла дважды разом (обновил страницу посреди отправки): сдача одна', async () => {
  const { call, server } = await startServer();
  try {
    const { token, st, db } = await setup(call);
    const n = async () => Number((await db.get('SELECT COUNT(*) AS n FROM work_submissions WHERE student_id = ?', [st.id])).n);
    const now = Date.now();
    const two = await Promise.all([submit(token, 'js/14', 'joint', JOINT, now), submit(token, 'js/14', 'joint', JOINT, now + 5)]);
    assert.equal(await n(), 1);
    assert.ok(two.every((x) => x.joint.current), 'оба ответа говорят, что работа принята');
    await submit(token, 'js/14', 'joint', OTHER, now + 10); // другая работа
    await submit(token, 'js/14', 'joint', JOINT, now + 20); // вернулся к прежней: это новая сдача
    assert.equal(await n(), 3);
  } finally { done(server); }
});

test('страница урока у учителя: сданное из кабинета архивом видно в «Практика: автопроверка»', async () => {
  const { call, server } = await startServer();
  try {
    const { g, token, st } = await setup(call);
    const since = Date.now() - 1000;
    await submit(token, 'js/14', 'joint', JOINT);
    for (const opt of [{}, { since }]) {
      const p = (await practice.groupView(g.id, 'js/14', opt)).parts.joint;
      assert.equal(p.tried, 1, 'прислал один');
      assert.equal(p.students.find((s) => s.id === st.id).tries, 1);
      assert.equal(p.students.find((s) => s.id !== st.id).tries, 0);
    }
    assert.equal((await practice.groupView(g.id, 'js/14', { since: Date.now() + DAY })).parts.joint.tried, 0, 'прежние сдачи не в живой таблице');
  } finally { done(server); }
});

// Кирилл 27.12: «Пусть оценка и проверка будут автоматическими полностью»
test('домашнее задание оценивается само при сдаче; решение ученику не уходит; чужой архив не двойка, а подсказка', async () => {
  const { call, server } = await startServer();
  try {
    const { token, db } = await setup(call);
    await takeTest(call, token, 3);
    const cur = (await submit(token, 'js/14', 'homework', HW)).homework.current, a = cur.auto;
    assert.deepEqual([cur.status, cur.grade, cur.byRole], ['graded', 2, 'auto'], 'оценка сразу, без человека');
    assert.ok(a.steps.some((s) => s.state === 'bad') && a.fix.n >= 1 && a.fix.expected.length, 'шаги и что исправить первым');
    assert.equal(a.fix.more, undefined, 'подробной подсказки сразу нет: она после трёх попыток');
    assert.equal((await call('GET', '/api/teacher/work')).data.list.length, 0, 'человеку проверять нечего');

    // код для просмотра: общая папка архива убрана, рядом заготовка; чего не прислали, берётся из неё для показа страницы
    const c = (await call('GET', `/api/teacher/work/${cur.id}/content`)).data;
    const js = c.files.find((f) => f.name === 'script.js');
    assert.ok(js && js.start === js.text, 'заготовка без правок');
    assert.ok(c.page['index.html'], 'страница для показа');
    await call('POST', '/api/teacher/logout');
    assert.equal((await call('GET', `/api/teacher/work/${cur.id}/content`)).status, 401, 'только сотрудникам');

    const { makeZip } = await import('../../web/app/zip-make.js'), zipOf = async (f) => Buffer.from(await makeZip(f).arrayBuffer());
    await assert.rejects(zipOf({ 'photo.txt': 'не то' }).then((z) => submit(token, 'js/14', 'homework', z)), (e) => e.status === 400 && e.message.length > 20, 'нет файлов задания: сказано, что прислать');

    // сдано раньше, когда домашнее ждало человека, и без разбора по шагам: оценка встаёт сама, поставленную человеком не трогает
    await db.run("UPDATE work_submissions SET status = 'sent', grade = NULL, graded_by = NULL, graded_role = NULL, graded_at = NULL, auto = '{\"done\":0,\"total\":5,\"first\":\"x\"}'");
    await call('POST', '/api/teacher/login', { password: 'secret' });
    assert.equal((await call('GET', '/api/teacher/work')).data.list.length, 0);
    const w = await db.get('SELECT * FROM work_submissions');
    assert.deepEqual([w.status, Number(w.grade), w.graded_role], ['graded', 2, 'auto']);
    assert.ok(JSON.parse(w.auto).steps.length > 3);
    assert.equal((await fetch(`http://localhost:${server.address().port}/api/me/${token}/work/js/14/homework`, { method: 'POST', headers: { 'Content-Type': 'application/zip' }, body: Buffer.from('PK') })).status, 415, 'обрывок файла — не сбой сервера');
  } finally { done(server); }
});

// Кирилл 27.12: «предлагалось задать вопрос, который вместе с заданием пришел бы саппорту»
test('вопрос к заданию: саппорт видит его с последней работой, ответ приходит ученику; чужой не видит', async () => {
  const { call, server } = await startServer();
  try {
    const { token, st } = await setup(call);
    const ask = (part, text) => call('POST', `/api/me/${token}/ask/js/14/${part}`, { text });
    assert.equal((await ask('homework', 'как?')).status, 403, 'домашнее закрыто до теста');
    assert.equal((await ask('joint', '  ')).status, 400);
    assert.equal((await ask('solo', 'как?')).status, 400);
    await submit(token, 'js/14', 'joint', JOINT);
    await ask('joint', 'Не пойму шаг 1');
    const mine = (await ask('joint', 'Не пойму шаг 1')).data.questions;
    assert.equal(mine.length, 1, 'нажали дважды: вопрос один');
    const box = (await call('GET', '/api/teacher/work')).data.questions;
    assert.deepEqual([box.length, box[0].name, box[0].text], [1, st.fullName, 'Не пойму шаг 1']);
    const q = (await call('GET', `/api/teacher/work-questions/${box[0].id}`)).data;
    assert.equal((await call('GET', `/api/teacher/work/${q.workId}`)).data.studentId, st.id, 'работа рядом с вопросом');
    const todo = (await call('GET', '/api/teacher/todo')).data;
    assert.match(JSON.stringify(todo), /Вопросы учеников к заданиям: 1/, 'дело на «Сегодня»');

    // чужой учитель не видит и по номеру не откроет
    const t = await staff.create({ name: 'Чужой Учитель', login: 'q-other', role: 'teacher' });
    await call('POST', '/api/teacher/login', { login: 'q-other', password: t.password });
    assert.equal((await call('GET', '/api/teacher/work')).data.questions.length, 0);
    assert.equal((await call('GET', `/api/teacher/work-questions/${q.id}`)).status, 404);
    assert.equal((await call('POST', `/api/teacher/work-questions/${q.id}/reply`, { text: 'x' })).status, 404);
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const reply = (body) => call('POST', `/api/teacher/work-questions/${q.id}/reply`, body);
    assert.equal((await reply({ text: '' })).status, 400);
    const r = await reply({ text: 'Проверьте селектор' });
    assert.equal(r.status, 200);
    assert.equal((await reply({ text: 'Другой ответ' })).status, 409, 'второй сотрудник не стирает первый ответ');
    assert.equal((await call('GET', '/api/teacher/work')).data.questions.length, 0);
    let c = (await call('GET', `/api/me/${token}/cabinet`)).data;
    assert.deepEqual(c.answers.map((x) => [x.lessonId, x.text]), [['js/14', 'Проверьте селектор']], 'колокольчик');
    assert.equal((await call('GET', `/api/me/${token}/work/js/14`)).data.joint.questions[0].reply.text, 'Проверьте селектор');
    await call('POST', `/api/me/${token}/ask-seen/js/14`, {});
    assert.equal((await call('GET', `/api/me/${token}/cabinet`)).data.answers.length, 0, 'прочитано');
    assert.equal((await reply({ text: 'Проверьте селектор #plus', seen: r.data.reply.at })).status, 200, 'свой ответ исправить можно');
    assert.equal((await call('GET', `/api/me/${token}/cabinet`)).data.answers.length, 1, 'исправленный приходит заново');
  } finally { done(server); }
});

test('та же работа второй раз: автопроверка стала вернее, оценка поднимается', async () => {
  const { call, server } = await startServer();
  try {
    const { token, db } = await setup(call);
    await submit(token, 'js/14', 'joint', JOINT);
    await db.run("UPDATE work_submissions SET auto = '{\"done\":-1,\"total\":5}', grade = 1");
    const r = await submit(token, 'js/14', 'joint', JOINT);
    assert.equal(r.same, true);
    assert.equal(r.joint.current.grade, 2);
    assert.equal(r.joint.count, 1, 'новой сдачи нет');
  } finally { done(server); }
});

test('просмотр кода: своё отдельно от задания, строка шага остаётся', async () => {
  globalThis.location ??= { pathname: '/teacher/', origin: 'http://x' };
  const { linesOf } = await importCode();
  const start = '// ── ШАГ 1 · ПЛЮС ───\n// Что: сделать\n\n// ── ШАГ 2 · МИНУС ───\n';
  const kinds = linesOf(start.replace('сделать\n', 'сделать\nif (a) {\n  // моё пояснение\n}\n'), start, 'script.js').filter((l) => l.kind !== 'gap').map((l) => l.kind + (l.n || ''));
  assert.deepEqual(kinds, ['step1', 'task', 'own', 'own', 'own', 'step2']);
  const html = '<!--\n ── ШАГ 1 · ТЕКСТ ──\n Что: текст\n-->\n<h1>Привет</h1>\n';
  assert.deepEqual(linesOf(html.replace('</h1>', '</h1>\n<p>мой</p>'), html, 'index.html').filter((l) => l.kind !== 'gap').map((l) => l.kind), ['task', 'step', 'task', 'task', 'old', 'own']);
});
test('папка сжата вместе с node_modules: библиотеки убираются до отправки, работа читается', async () => {
  const { makeZip, slimZip } = await import('../../web/app/zip-make.js'), { readZip } = await import('../../server/zip.js');
  const mine = { 'Моя работа/src/App.tsx': 'export default 1', 'Моя работа/package.json': '{}' };
  const big = makeZip({ 'Моя работа/node_modules/react/index.js': 'x'.repeat(5e6), ...mine, 'Моя работа/node_modules/a/b.js': 'y', '__MACOSX/._App.tsx': 'z' });
  const slim = await slimZip(big);
  assert.ok(slim.size < 1000);
  assert.deepEqual({ ...readZip(Buffer.from(await slim.arrayBuffer())) }, mine);
  const plain = makeZip(mine), text = new Blob(['это не архив, а просто текст']);
  assert.equal(await slimZip(plain), plain, 'лишнего нет — тот же файл');
  assert.equal(await slimZip(text), text, 'не архив — решает сервер');
  // архив, который собрал не наш код: с «описанием после данных» и сжатием
  const tmp = fs.mkdtempSync((await import('node:os')).tmpdir() + '/zip-'), { execFileSync } = await import('node:child_process');
  fs.mkdirSync(tmp + '/p/node_modules/x', { recursive: true }); fs.mkdirSync(tmp + '/p/src');
  fs.writeFileSync(tmp + '/p/node_modules/x/i.js', 'x'.repeat(9999)); fs.writeFileSync(tmp + '/p/src/App.tsx', 'const a = 1;\n'.repeat(50));
  try { execFileSync('zip', ['-qr', '-', 'p'], { cwd: tmp, maxBuffer: 1e7 }); } catch { return; } // нет программы zip
  const real = new Blob([execFileSync('zip', ['-qr', '-', 'p'], { cwd: tmp, maxBuffer: 1e7 })]);
  assert.deepEqual({ ...readZip(Buffer.from(await (await slimZip(real)).arrayBuffer())) }, { 'p/src/App.tsx': 'const a = 1;\n'.repeat(50) });
});

test('сервер занят и проверка не успела: работа принята, оценка появляется позже сама', async () => {
  const { call, server } = await startServer(), work = await import('../../server/services/work.js');
  try {
    const { token } = await setup(call), { makeZip } = await import('../../web/app/zip-make.js');
    const code = fs.readFileSync(new URL('../../course/js/16/materials/joint/script.js', import.meta.url), 'utf8');
    work.setCheckMs(1);
    const sent = await submit(token, 'js/16', 'joint', Buffer.from(await makeZip({ 'script.js': code + '\n// занято' }).arrayBuffer()));
    assert.equal(sent.joint.current.status, 'sent');
    work.setCheckMs(12_000);
    await work.settle(null, null, Date.now() + 6 * 60_000);
    assert.equal((await work.lessonWork(token, 'js/16')).joint.current.status, 'graded');
  } finally { work.setCheckMs(12_000); done(server); }
});

test('React и Nest оцениваются при сдаче; ошибка в коде не мешает сдать, чтобы спросить саппорта', async () => {
  const { call, server } = await startServer();
  try {
    const { token } = await setup(call);
    const { makeZip } = await import('../../web/app/zip-make.js'), dir = (p) => { const out = {}, root = new URL('../../course/' + p + '/', import.meta.url); for (const e of fs.readdirSync(root, { recursive: true, withFileTypes: true })) if (e.isFile()) { const f = e.parentPath + '/' + e.name; out[f.slice(root.pathname.length).replace(/^\/+/, '')] = fs.readFileSync(f, 'utf8'); } return out; };
    const send = async (id, files) => (await submit(token, id, 'joint', Buffer.from(await makeZip(files).arrayBuffer()))).joint.current;
    for (const id of ['react/03', 'nest/06']) {
      const ok = await send(id, { ...dir(id + '/materials/joint'), ...dir(id + '/teacher/joint-solution') });
      assert.deepEqual([ok.status, ok.grade, ok.auto.done], ['graded', 5, ok.auto.total], id);
      assert.equal((await send(id, dir(id + '/materials/joint'))).grade, 2, id + ': заготовка');
    }
    const bad = await send('react/03', { ...dir('react/03/materials/joint'), 'src/App.tsx': 'export default function App( { return <main>' });
    assert.deepEqual([bad.status, bad.grade], ['graded', 2]);
    assert.match(bad.auto.notes[0], /App\.tsx, строка 1/);
  } finally { done(server); }
});
// модуль кабинета берёт подсветку по адресу сайта /app/core.js: в Node подставляем файл
async function importCode() {
  const url = new URL('../../web/teacher/work-code.js', import.meta.url), core = new URL('../../web/app/core.js', import.meta.url);
  return import('data:text/javascript,' + encodeURIComponent(fs.readFileSync(url, 'utf8').replace("'/app/core.js'", JSON.stringify(core.href))));
}

// 02.01.2027 (docs/UX.md §5з80): ученик сдаёт папкой, файлами или архивом; скачанные библиотеки и служебные файлы не отправляем
test('выбранное учеником: папка без библиотек, архив как есть, пусто и слишком много', async () => {
  const { zipOfPicked, makeZip } = await import('../../web/app/zip-make.js'), { readZip } = await import('../../server/zip.js');
  const file = (path, text = 'x') => Object.defineProperty(new File([text], path.split('/').pop()), 'webkitRelativePath', { value: path });
  const names = async (zip) => Object.keys(readZip(Buffer.from(await zip.arrayBuffer()))).sort();
  const dir = [file('dz/a.js'), file('dz/node_modules/b/index.js'), file('dz/.DS_Store'), file('dz/.git/HEAD')];
  assert.deepEqual(await names(await zipOfPicked(dir)), ['dz/a.js']);
  assert.deepEqual(await names(await zipOfPicked(dir, { git: true })), ['dz/.git/HEAD', 'dz/a.js'], 'в уроках Git проверяют саму папку .git');
  assert.equal(await zipOfPicked([file('dz/node_modules/b/index.js')]), null);
  const zip = new File([await makeZip({ 'a.js': '1' })], 'a.zip');
  assert.equal(await zipOfPicked([zip]), zip);
  assert.ok((await zipOfPicked([{ name: 'v.mp4', size: 30 * 1024 * 1024 }])).size > 20 * 1024 * 1024, 'видео в память не читаем: размер скажет страница');
});
