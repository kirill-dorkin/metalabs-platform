// Находки проверки глазами ученика 02.01 (docs/SCENARIOS.md «Кабинет ученика»): расписание поменяли, курс закончен, заморозка,
// закрытый ключ, вход родителя. Каждая проверка падала на коде до исправления.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { startServer } from './helpers.js';
import { getDb } from '../../server/db.js';
import * as staff from '../../server/services/staff.js';
import * as settings from '../../server/services/settings.js';
import * as deadlines from '../../server/services/deadlines.js';
import * as work from '../../server/services/work.js';
import { ORDER } from '../../server/services/program.js';
import { recommend } from '../../server/services/grades.js';

const H = 3600_000, DAY = 24 * H;
const EVERY_DAY = (t) => [1, 2, 3, 4, 5, 6, 7].map((d) => ({ d, t }));
const dayAfter = (n) => new Date(Date.now() + n * DAY + 6 * H).toISOString().slice(0, 10); // дата по Бишкеку
const noon = (n) => Date.parse(dayAfter(n) + 'T12:00:00+06:00');
const anon = { cookie: '' };

let n = 0;
async function setup(call, { title = 'Вечер ' + ++n, position = 'js/14', students = 'Асанова Алина\nБеков Тимур' } = {}) {
  await call('POST', '/api/teacher/login', { password: 'secret' });
  await (await getDb()).run('UPDATE study_groups SET archived = 1'); // группы прошлых проверок не занимают аудитории
  const g = (await call('POST', '/api/teacher/groups', { title, position, students })).data;
  assert.equal((await call('PUT', `/api/teacher/groups/${g.id}/schedule`, { schedule: EVERY_DAY('12:00') })).status, 200);
  const token = (await call('POST', `/api/teacher/students/${g.students[0].id}/report-link`, {})).data.token;
  return { g, sid: g.students[0].id, token, db: await getDb(), cab: async (t = token) => (await call('GET', `/api/me/${t}/cabinet`, undefined, anon)).data,
    excuse: (b) => call('POST', `/api/me/${token}/excuse`, { device: 'd-0201', ...b }, anon) };
}

test('пару нельзя перенести на время доп. занятия ученика группы', async () => {
  const { call, server } = await startServer();
  try {
    const { g, sid } = await setup(call);
    const t = await staff.create({ name: 'Чынара Учитель', login: 'c02-chynara', role: 'teacher' });
    assert.equal((await call('POST', `/api/manager/students/${sid}/extra`, { date: dayAfter(2), time: '16:00', teacherId: t.id, place: 'online', topic: 'Циклы' })).status, 200);
    const to = (h) => Date.parse(`${dayAfter(2)}T${h}:00+06:00`);
    const r = await call('POST', `/api/manager/groups/${g.id}/sessions/${noon(1)}/move`, { to: to('16:30') });
    assert.equal(r.status, 409, JSON.stringify(r.data)); assert.match(r.data.error, /доп\. занятие у ученика: Асанова Алина/);
    assert.equal((await call('POST', `/api/manager/groups/${g.id}/sessions/${noon(1)}/move`, { to: to('17:00') })).status, 200, 'час доп. занятия кончился');
  } finally { server.close(); }
});

test('отмена и перенос: кабинет говорит, что было и что стало; «Не смогу быть» не уходит на другой день', async () => {
  const { call, server } = await startServer();
  try {
    const { g, sid, db, cab, excuse } = await setup(call);
    const was = (await cab()).next.at;
    assert.deepEqual((await cab()).changes, []);
    assert.equal((await call('POST', `/api/manager/groups/${g.id}/sessions/${was}/cancel`)).status, 200);
    const r = await excuse({ reason: 'Заболела', at: was });
    assert.deepEqual([r.status, r.data.reason], [409, 'moved'], 'на экране урок, которого уже нет');
    assert.equal(await db.get('SELECT 1 AS x FROM attendance_excuses WHERE student_id = ?', [sid]), undefined);
    const c = await cab();
    assert.ok(c.next.at > was);
    assert.deepEqual(c.changes, [{ slot: was, to: null }]);
    assert.equal((await excuse({ reason: 'Заболела', at: c.next.at })).status, 200);
    assert.equal(Number((await db.get('SELECT for_at FROM attendance_excuses WHERE student_id = ?', [sid])).for_at), c.next.at);
    const to = c.next.at + 3 * H;
    await call('POST', `/api/manager/groups/${g.id}/sessions/${c.next.at}/move`, { to });
    assert.deepEqual((await cab()).changes[1], { slot: c.next.at, to });
    // доп. занятие отменили: строка не пропадает без следа
    const t = await staff.create({ name: 'Азамат Учитель', login: 'c02-azamat', role: 'teacher' });
    const x = (await call('POST', `/api/manager/students/${sid}/extra`, { date: dayAfter(4), time: '18:00', teacherId: t.id, place: 'online', topic: 'Циклы' })).data;
    await call('POST', `/api/manager/extra/${x.id}`, { status: 'cancelled' });
    assert.deepEqual((await cab()).changes.at(-1), { extra: true, slot: x.at, to: null });
  } finally { server.close(); }
});

test('длинные каникулы и старт через месяц: следующий урок с датой, каникулы названы', async () => {
  const { call, server } = await startServer();
  try {
    const { g, db, cab } = await setup(call);
    await settings.setHolidays([{ from: dayAfter(0), to: dayAfter(20), title: 'Каникулы' }]);
    const c = await cab();
    assert.equal(c.next?.at, noon(21));
    assert.ok(c.changes.length && c.changes.every((x) => x.to === null && x.slot < c.next.at));
    await settings.setHolidays([]);
    await db.run('UPDATE study_groups SET started_at = ? WHERE id = ?', [noon(30) - 12 * H, g.id]);
    (await import('../../server/services/groups.js')).forgetGroup(g.id);
    assert.equal((await cab()).next?.at, noon(30), 'новичок видит день первого урока');
  } finally { await settings.setHolidays([]); server.close(); }
});

test('курс пройден: следующего урока и срока по нему нет', async () => {
  const { call, server } = await startServer();
  try {
    work.setWorkSince(0); deadlines.setDeadlineSince(0);
    const { g, db, cab } = await setup(call, { title: 'Финал', position: 'nest/16' });
    await db.run('UPDATE students SET created_at = ? WHERE group_id = ?', [Date.now() - 90 * DAY, g.id]);
    await db.run('DELETE FROM group_lessons WHERE group_id = ?', [g.id]);
    for (const l of ORDER) await db.run('INSERT INTO group_lessons (group_id, lesson_id, state, source, at) VALUES (?, ?, ?, ?, ?)', [g.id, l.id, 'done', l.id === 'nest/16' ? 'nobroadcast' : 'start', Date.now() - DAY]);
    const c = await cab();
    assert.equal(c.house.lessonsDone, c.house.lessonsTotal);
    assert.deepEqual([c.next, c.soonAt], [null, null]);
    const last = c.lessons.find((l) => l.lessonId === 'nest/16');
    assert.ok(last.work.homework && last.work.homework.deadline === null, JSON.stringify(last.work));
  } finally { server.close(); }
});

test('закончил курс и на заморозке: не спрашиваем, почему ушёл; урока группы и «Не смогу быть» нет; по паролю тот же кабинет', async () => {
  const { call, server } = await startServer();
  try {
    const { sid, db, token, cab, excuse } = await setup(call);
    const a = 'a'.repeat(30);
    await db.run("INSERT INTO crm_codes (code, name, stage, blocked, updated_at) VALUES ('Gr1Ad1', 'Асанова Алина', 'paid', 0, ?)", [Date.now()]).catch(() => db.run("INSERT INTO crm_codes (code, name, stage, blocked) VALUES ('Gr1Ad1', 'Асанова Алина', 'paid', 0)"));
    await db.run("INSERT INTO student_accounts (id, email, name, pass_hash, token, crm_code, student_id, created_at) VALUES ('ac-0201', 'alina-0201', 'Асанова Алина', 'x', ?, 'Gr1Ad1', ?, 1)", [a, sid]);
    for (const [why, left] of [['done', { answered: true, why: 'done' }], ['freeze', { answered: true, why: 'freeze' }], ['money', { answered: false }]]) {
      await db.run('UPDATE students SET archived = 1, left_reason = ?, left_at = ? WHERE id = ?', [why, Date.now(), sid]);
      const c = await cab();
      assert.deepEqual(c.left, left);
      assert.deepEqual([c.next, c.soonAt, c.upcoming], [null, null, []], why);
      const r = await excuse({ reason: 'Заболела' });
      assert.equal(r.status, 409); assert.match(r.data.error, /не в группе/);
      const s = (await call('POST', '/api/account/state', { a }, anon)).data;
      assert.deepEqual([s.step, s.left, s.k], ['group', why === 'freeze' ? 'freeze' : 'left', token]);
    }
  } finally { server.close(); }
});

test('«Открыть презентацию» со старым ключом ведёт в кабинет, а не на ответ сервера; шпаргалка открывается страницей', async () => {
  const { call, server } = await startServer();
  try {
    const { sid, token, cab } = await setup(call);
    await call('POST', `/api/teacher/students/${sid}/report-link`, { renew: true });
    const r = await fetch(`http://127.0.0.1:${server.address().port}/api/me/${token}/open/js/15`, { redirect: 'manual' });
    assert.deepEqual([r.status, r.headers.get('location')], [302, '/me/']);
    const fresh = (await call('POST', `/api/teacher/students/${sid}/report-link`, {})).data.token;
    for (const l of (await cab(fresh)).lessons) assert.equal(l.cheat, `/view/?l=${l.lessonId}&p=summary&me=1`);
  } finally { server.close(); }
});

test('тесты в «Моём прогрессе» те же, что в «Заданиях», даже если тест ещё никто не сдавал', async () => {
  const { call, server } = await startServer();
  try {
    work.setWorkSince(0);
    const { g, db, cab } = await setup(call);
    await db.run('UPDATE students SET created_at = ? WHERE group_id = ?', [Date.now() - 30 * DAY, g.id]);
    await db.run("UPDATE group_lessons SET state = 'done', source = 'nobroadcast', at = ? WHERE group_id = ? AND lesson_id = 'js/14'", [Date.now() - DAY, g.id]);
    const c = await cab();
    assert.ok(c.lessons.some((l) => l.lessonId === 'js/14' && l.test && !l.testResult));
    assert.deepEqual([c.progress.passed, c.progress.lessons], [0, c.lessons.filter((l) => l.test).length]);
  } finally { server.close(); }
});

test('родитель со своим паролем ввёл 0000: неверен пароль, а не номер', async () => {
  const { call, server } = await startServer();
  try {
    const { db, sid } = await setup(call);
    await db.run("UPDATE students SET parent_phone = '0555 200 301' WHERE id = ?", [sid]);
    const login = (password) => call('POST', '/api/account/login', { login: '0555 200 301', password }, anon);
    const { p } = (await login('0000')).data;
    assert.equal((await call('POST', '/api/parent/password', { p, password: 'mama-2027' }, anon)).status, 200);
    const r = await login('0000');
    assert.deepEqual([r.status, r.data.field], [401, 'password'], JSON.stringify(r.data));
    assert.equal((await login('другой-пароль')).data.field, 'password');
  } finally { server.close(); }
});

test('тот же отзыв второй раз (ответ потерялся) не создаёт дубль; три несданные части через запятую', async () => {
  const { call, server } = await startServer();
  try {
    const { token } = await setup(call);
    const send = async (b) => (await call('POST', `/api/me/${token}/reviews`, b, anon)).data.reviews.length;
    assert.deepEqual([await send({ rating: 5, text: 'Всё хорошо' }), await send({ rating: 5, text: 'Всё хорошо ' }), await send({ rating: 4, text: 'Всё хорошо' })], [1, 1, 2]);
  } finally { server.close(); }
  const l = (left) => recommend({ lessons: [{ lessonId: 'js/14', name: 'JavaScript #14', date: 1, parts: {}, grade: { state: 'open', left } }] })[0].text;
  assert.equal(l(['test', 'joint', 'homework']), 'JavaScript #14: сдайте тест, самостоятельное и домашнее задание');
  assert.equal(l(['test']), 'JavaScript #14: сдайте тест');
});

// модуль сайта зовёт /app/core.js по адресу сайта: в проверке подставляем файл
const sheet = async () => import('data:text/javascript,' + encodeURIComponent(fs.readFileSync(new URL('../../web/app/sheet.js', import.meta.url), 'utf8').replace("'/app/core.js'", JSON.stringify(new URL('../../web/app/core.js', import.meta.url).href))));

test('шпаргалка: заголовки, списки, словарь и цветной код; чужая разметка не срабатывает; у всех уроков ни одна строка не теряется', async () => {
  const { sheetHtml } = await sheet();
  const h = sheetHtml('# Урок\n\n## Ссылки\n- Пусто: `null`.\n- <img src=x onerror=1>\n\n## Ловушки\n1. Раз\n2. Два\n\n## Словарь\n| Термин | English | Как говорят | Пример |\n|---|---|---|---|\n| Или | union | «юнион» | `string | number` |\n', 'ts');
  assert.match(h, /^<h2>Ссылки<\/h2><ul><li>Пусто: <code><span class="tk-\w+">null<\/span><\/code>\.<\/li>/);
  assert.match(h, /&lt;img src=x/); assert.match(h, /<\/ul><h2>Ловушки<\/h2><ol><li>Раз<\/li><li>Два<\/li><\/ol>/);
  assert.match(h, /<tr><th>Термин<\/th>.*<\/tr><tr><td>Или<\/td>/); assert.doesNotMatch(h, /---/);
  assert.equal(h.match(/<td>/g).length, 4, 'знак | в коде не делит столбец');
  const course = new URL('../../course/', import.meta.url);
  const files = fs.globSync('*/[0-9][0-9]/materials/SUMMARY.md', { cwd: course });
  assert.ok(files.length > 50);
  for (const f of files) for (const l of fs.readFileSync(new URL(f, course), 'utf8').split('\n')) assert.match(l, /^($|#{1,2} |- |\d+\. |\| |\|---)/, `${f}: строку не покажет страница шпаргалки`);
});

test('/me без косой черты в конце ведёт в кабинет: правило на сайте и на сервере одно', async () => {
  const routes = JSON.parse(fs.readFileSync(new URL('../../vercel.json', import.meta.url), 'utf8')).routes;
  for (const k of ['me', 'teacher', 'manager', 'clients']) {
    const i = routes.findIndex((r) => r.status && r.src && new RegExp(r.src).test('/' + k));
    assert.equal(routes[i]?.headers.Location.replace('$1', k), `/${k}/`);
    assert.ok(i < routes.findIndex((r) => r.handle === 'filesystem'), 'до файлов сайта: иначе страница отдаётся по адресу без черты');
  }
});
