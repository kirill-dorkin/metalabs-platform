// Проход помощников в роли учеников (02.01): что сломалось на уроках, в тесте и при сдаче. Каждый случай на старом коде падает
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { startServer, takeTest } from './helpers.js';
import { getDb } from '../../server/db.js';
import * as groups from '../../server/services/groups.js';
import * as practice from '../../server/services/practice.js';
import { submit, setWorkSince, otherTask } from '../../server/services/work.js';
import { makeZip } from '../../web/app/zip-make.js';

const DAY = 864e5, C = path.join(import.meta.dirname, '..', '..', 'course');
const TEXT = /\.(html|css|js|ts|tsx|json|svg|md|prisma)$/;
const dir = (d, o = {}, p = '') => { if (fs.existsSync(d)) for (const f of fs.readdirSync(d)) { const q = path.join(d, f); if (f === 'node_modules') continue; if (fs.statSync(q).isDirectory()) dir(q, o, p + f + '/'); else o[p + f] = TEXT.test(f) ? fs.readFileSync(q, 'utf8') : ''; } return o; };
const start = (id, part) => dir(`${C}/${id}/materials/${part}`);
const solved = (id, part) => ({ ...start(id, part), ...(fs.existsSync(`${C}/${id}/teacher/${part}-solution`) ? dir(`${C}/${id}/teacher/${part}-solution`) : { 'script.js': fs.readFileSync(`${C}/${id}/teacher/${part}-solution.js`, 'utf8') }) });
const swap = (files, name, a, b) => { const text = files[name].replace(a, b); assert.notEqual(text, files[name], 'замена не сработала: ' + a); return { ...files, [name]: text }; };
const only = (files, re) => Object.fromEntries(Object.entries(files).filter(([f]) => re.test(f)));
const zip = async (files) => Buffer.from(await makeZip(files).arrayBuffer());
const lessons = ['html', 'htmlx', 'git', 'js', 'ts', 'react', 'node', 'nest', 'plus'].flatMap((t) => fs.readdirSync(path.join(C, t)).map((n) => `${t}/${n}`));

// группа, урок js/14 проведён вчера, у ученицы есть ключ кабинета
async function setup(call) {
  setWorkSince(0);
  await call('POST', '/api/teacher/login', { password: 'secret' });
  const g = (await call('POST', '/api/teacher/groups', { title: 'Проход-' + Math.random().toString(36).slice(2, 6), position: 'js/14', students: 'Асанова Алина\nБеков Тимур' })).data;
  const db = await getDb(), at = Date.now() - DAY;
  await db.run('UPDATE students SET created_at = ? WHERE group_id = ?', [at - 30 * DAY, g.id]);
  await db.run("INSERT INTO group_lessons (group_id, lesson_id, state, source, at) VALUES (?, 'js/14', 'done', 'nobroadcast', ?) ON CONFLICT (group_id, lesson_id) DO UPDATE SET state = 'done', source = 'nobroadcast', at = excluded.at", [g.id, at]);
  groups.forgetGroup(g.id);
  return { g, db, st: g.students[0], token: (await call('POST', `/api/teacher/students/${g.students[0].id}/report-link`, {})).data.token };
}
const done = (server) => { server.close(); setWorkSince(Date.UTC(2026, 11, 22) - 6 * 3600_000); };

test('вёрстка в браузере: картинки страница не шлёт, и верный путь к ним не ошибка — во всех уроках', async () => {
  let n = 0;
  for (const id of lessons.filter((x) => /^htmlx?\//.test(x) && fs.existsSync(`${C}/${x}/quiz.json`))) for (const part of Object.keys(practice.available(id))) {
    const r = await practice.grade(id, part, only(solved(id, part), /\.(html|css|js)$/));
    assert.equal(r.done, r.total, `${id} ${part}: ${r.done} из ${r.total}, ${JSON.stringify(r.first?.mine)}`); n++;
  }
  assert.ok(n > 60, 'заданий: ' + n);
  const wrong = await practice.grade('html/04', 'homework', swap(only(solved('html/04', 'homework'), /html$/), 'index.html', 'src="img/photo.svg"', 'src="photo.svg"'));
  assert.deepEqual(wrong.steps.filter((s) => s.state === 'bad').map((s) => s.n), [2], 'неверный путь по-прежнему не засчитан');
});

test('вёрстка: прислали не все файлы — сказано, какого нет, и это не оценка', async () => {
  const all = solved('html/04', 'homework');
  let r = await practice.grade('html/04', 'homework', only(all, /^index/));
  assert.ok(r.empty); assert.match(r.notes[0], /Не хватает файла pages\/contacts\.html/);
  r = await practice.grade('html/04', 'homework', only(all, /contacts/));
  assert.ok(r.empty); assert.match(r.notes[0], /Не хватает файла index\.html/); assert.doesNotMatch(r.notes[0], /архиве/);
  r = await practice.grade('html/12', 'homework', only(solved('html/12', 'homework'), /html$/));
  assert.ok(r.empty); assert.match(r.notes[0], /style\.css/);
});

test('вёрстка: одна ошибка снимает один шаг, а лишний тег назван понятно', async () => {
  const bad = async (id, files) => { const r = await practice.grade(id, 'homework', files); return [r.steps.filter((s) => s.state === 'bad').map((s) => s.n), r]; };
  const two = solved('html/02', 'homework'), four = solved('html/04', 'homework'), one = solved('html/01', 'homework');
  assert.deepEqual((await bad('html/02', swap(two, 'index.html', /,?\s*<br>/, '')))[0], [4], 'забыт br');
  assert.deepEqual((await bad('html/04', swap(four, 'index.html', 'href="pages/contacts.html"', 'href="contacts.html"')))[0], [1], 'ссылка в меню');
  assert.deepEqual((await bad('html/01', swap(one, 'index.html', /<hr>/, '')))[0], [5], 'нет линии');
  assert.deepEqual((await bad('html/02', swap(two, 'index.html', '</head>', '<meta name="description" content="Барбершоп">\n</head>')))[0], [], 'лишний meta в head не ошибка');
  const [steps, r] = await bad('html/02', swap(two, 'index.html', '<hr>', '<hr><p></p>'));
  assert.ok(steps.length); assert.ok(r.first.labels.length, 'сказано, что не совпало');
  // заготовка: шаг «Дерево» не засчитан, хотя он весь про страницу целиком
  assert.ok((await practice.grade('html/02', 'joint', start('html/02', 'joint'))).steps.every((s) => s.state === 'bad'));
});

test('вёрстка: вся страница написана внутри комментария с заданием — так и сказано', async () => {
  const body = solved('html/02', 'homework')['index.html'].split('-->').slice(1).join('-->');
  const r = await practice.grade('html/02', 'homework', swap(start('html/02', 'homework'), 'index.html', /Ответы:\n/, (x) => x + body));
  assert.match(r.notes.join(' '), /внутри комментария/);
  assert.equal((await practice.grade('html/02', 'homework', start('html/02', 'homework'))).notes.some((n) => /внутри комментария/.test(n)), false, 'нетронутая заготовка');
});

test('JavaScript: код не запустился — исправить ошибку, а не шаг 1; образец вывода не обрывается', async () => {
  const js = solved('js/12', 'homework');
  const r = await practice.grade('js/12', 'homework', { 'script.js': js['script.js'] + '\nconst passed2;' });
  assert.equal(r.first, null); assert.match(r.notes[0], /не запустился/);
  const head = await practice.grade('js/12', 'homework', { 'script.js': start('js/12', 'homework')['script.js'] + '\nconsole.log("x")' });
  assert.ok(head.first.expected.length >= 5, 'все пять строк списка: ' + head.first.expected);
});

test('React: кнопки ещё нет — названа кнопка; «должно быть» не смешивает до и после второго нажатия; ошибка браузера без обрывка', async () => {
  const all = solved('react/07', 'homework'), app = Object.keys(all).find((f) => /App\.tsx$/.test(f));
  let r = await practice.grade('react/07', 'homework', { ...all, ...Object.fromEntries(Object.entries(all).filter(([f]) => /\.tsx$/.test(f)).map(([f, x]) => [f, x.replace(/<(\/?)button/g, '<$1b')])) });
  assert.equal(r.first.n, 3, JSON.stringify(r));
  assert.deepEqual([r.first.expected[0], r.first.mine[0]], ['на странице есть кнопка «Сначала дешёвые»', 'не нашли']);
  assert.doesNotMatch(JSON.stringify(r.first), /Cannot|undefined/);
  r = await practice.grade('react/07', 'homework', swap(all, app, '.sort((a, b) => a.price - b.price)', '.slice()'));
  assert.equal(r.first.n, 3, JSON.stringify(r));
  assert.ok(!r.first.expected.some((x) => /нет \?sort=price/.test(x)), 'про второе нажатие здесь не говорим: ' + r.first.expected);
  r = await practice.grade('react/07', 'homework', swap(all, app, /export default /, ''));
  assert.ok(r.notes.length && r.notes.every((n) => n.length < 600 && !/class\/funct$/.test(n)), r.notes.join(' '));
});

test('чужое задание узнаётся по шапке файла, своё всегда проходит', () => {
  for (const id of lessons) for (const part of ['joint', 'homework']) {
    const files = start(id, part);
    if (Object.keys(files).length) assert.equal(otherTask(files, id, part), null, `${id} ${part}`);
  }
  assert.match(otherTask(start('js/12', 'homework'), 'js/11', 'homework'), /JavaScript #12/);
  assert.match(otherTask(start('js/12', 'joint'), 'js/12', 'homework'), /практика/);
  assert.equal(otherTask({ 'script.js': 'console.log(1)' }, 'js/12', 'homework'), null, 'шапку стёрли');
});

test('сдача: чужой архив и .rar не оценка, прежняя оценка остаётся; оценку человека автопроверка не опускает', async () => {
  const { call, server } = await startServer();
  try {
    const { token, db, st } = await setup(call);
    await takeTest(call, token, 3);
    const good = solved('js/14', 'homework');
    let w = await submit(token, 'js/14', 'homework', await zip(good));
    assert.equal(w.homework.current.grade, 5);
    await assert.rejects(submit(token, 'js/14', 'homework', await zip(solved('js/14', 'joint'))), /другое задание: JavaScript #14, практика/);
    await assert.rejects(submit(token, 'js/14', 'homework', await zip({ 'homework.rar': 'Rar!' })), /homework\.rar внутри не читается: нужен один архив \.zip/);
    w = await submit(token, 'js/14', 'homework', await zip(start('js/14', 'homework')));
    assert.equal(w.homework.current.grade, 2, 'своя недоделанная версия оценивается как раньше');
    const { id, graded_at } = await db.get('SELECT id, graded_at FROM work_submissions WHERE student_id = ? ORDER BY created_at DESC LIMIT 1', [st.id]);
    assert.equal((await call('POST', `/api/teacher/work/${id}/grade`, { grade: 4, seen: Number(graded_at) })).status, 200);
    w = await submit(token, 'js/14', 'homework', await zip({ 'script.js': start('js/14', 'homework')['script.js'] + '\n// правка' }));
    assert.equal(w.homework.current.grade, 4);
    w = await submit(token, 'js/14', 'homework', await zip({ 'script.js': good['script.js'] + '\n// ещё' }));
    assert.equal(w.homework.current.grade, 5, 'лучше — оценка растёт');
  } finally { done(server); }
});

test('ссылки на слайды из разбора теста: с кодом ссылки урока и номером из файла урока', async () => {
  const { call, server } = await startServer();
  try {
    const { token } = await setup(call);
    const r = await takeTest(call, token, 0);
    assert.equal(r.cabinet, true, 'ученик известен: с разбора ведём в кабинет');
    assert.match(r.lessonUrl, /\/js\/14\/\?live=[a-z0-9]+$/);
    for (const x of [...r.review.items, ...r.review.repeat].filter((i) => i.slide)) assert.match(x.slideUrl, new RegExp(`/js/14/\\?live=[a-z0-9]+#s?${x.slide}$`));
    assert.ok(r.review.items.some((i) => /#s\d+$/.test(i.slideUrl)));
  } finally { done(server); }
});

test('презентация: #s10 это десятый слайд файла урока, даже когда впереди вставлена разминка по ошибкам группы', () => {
  const src = fs.readFileSync(path.join(C, 'engine/engine.js'), 'utf8'), body = src.slice(src.indexOf('function fromHash()'), src.indexOf('\nfunction go('));
  const at = (hash, L = {}) => { const s = [...'123456789'].map((n) => ({ id: 'a' + n })); if (L.warmupCount) s.splice(L.warmupAt, 0, {}, {}); return s[new Function('location', 'slides', 'L', body + '; return fromHash();')({ hash }, s, L)].id; };
  const warm = { warmupAt: 3, warmupCount: 2 };
  assert.deepEqual([at('#s3'), at('#s7')], ['a3', 'a7']);
  assert.deepEqual([at('#s3', warm), at('#s4', warm), at('#s7', warm)], ['a3', 'a4', 'a7']);
  assert.deepEqual([at('#7'), at('#7', warm), at('#s99'), at('#a5', warm)], ['a7', 'a5', 'a1', 'a5'], 'номер на экране, имя слайда и чужой номер работают как раньше');
});

test('доступ закрыт: презентация и практика ведут на понятный экран', async () => {
  const { call, server } = await startServer();
  try {
    const { g, db, token } = await setup(call);
    await db.run("INSERT INTO crm_codes (code, name, phone, stage, blocked, reason, updated_at) VALUES ('Zk1', 'Асанова Алина', NULL, 'paid', 1, 'payment_overdue', ?)", [Date.now()]);
    await db.run("INSERT INTO student_accounts (id, name, email, pass_hash, token, crm_code, student_id, created_at) VALUES ('zk1', 'Асанова Алина', 'zk1@x.test', 'x', 'tok-zk1xxxxxxxxxxxxxxxxxxxx', 'Zk1', ?, ?)", [g.students[0].id, Date.now()]);
    const open = await fetch(`http://localhost:${server.address().port}/api/me/${token}/open/js/14`, { redirect: 'manual' });
    assert.deepEqual([open.status, open.headers.get('location')], [302, '/me/']);
    const hw = await call('GET', `/api/me/${token}/homework/js/14/script.js`);
    assert.deepEqual([hw.status, hw.data.blocked], [403, true]);
    assert.match(hw.data.error, /Доступ приостановлен/);
  } finally { done(server); }
});
