// Вторая проверка глазами ученика 02.01 (docs/SCENARIOS.md «Кабинет ученика»): перевод, объединение, повтор курса, заморозка, расписание,
// батлы, подготовка к тестированию, разбор теста, кабинет родителя. Проверки падали на коде до исправления, кроме «не в ту группу»: она
// держит границу новой правки.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, BANK } from './helpers.js';
import { setBankForTests } from '../../engine/lessons.js';
import { getDb } from '../../server/db.js';
import * as staff from '../../server/services/staff.js';
import * as settings from '../../server/services/settings.js';
import * as work from '../../server/services/work.js';
import * as groups from '../../server/services/groups.js';
import * as recordings from '../../server/services/recordings.js';
import * as battles from '../../server/services/battles.js';
import * as access from '../../server/services/access.js';
import { signals } from '../../server/services/summary.js';
import * as learn from '../../server/services/learn.js';
import { recommend, lessonGrade, moduleGrade } from '../../server/services/grades.js';
import { setDeadlineSince, DEADLINE_SINCE } from '../../server/services/deadlines.js';
import { COURSE } from '../../server/services/program.js';

const H = 3600_000, DAY = 24 * H, MIN = 60_000;
const daily = (t) => [1, 2, 3, 4, 5, 6, 7].map((d) => ({ d, t }));
const date = (n) => new Date(Date.now() + n * DAY + 6 * H).toISOString().slice(0, 10); // дата по Бишкеку
const at = (n, t = '12:00') => Date.parse(`${date(n)}T${t}:00+06:00`);
const clock = (ms) => new Date(ms + 6 * H).toISOString().slice(11, 16);
const anon = { cookie: '' };

let n = 0;
async function setup(call, { position = 'js/14', students = 'Асанова Алина\nБеков Тимур', time = '12:00', clean = true } = {}) {
  await call('POST', '/api/teacher/login', { password: 'secret' });
  const db = await getDb();
  if (clean) await db.run('UPDATE study_groups SET archived = 1'); // группы прошлых проверок не занимают аудитории
  const g = (await call('POST', '/api/teacher/groups', { title: 'День ' + ++n, position, students })).data;
  if (time) assert.equal((await call('PUT', `/api/teacher/groups/${g.id}/schedule`, { schedule: daily(time) })).status, 200);
  const tok = async (id) => (await call('POST', `/api/teacher/students/${id}/report-link`, {})).data.token;
  const token = await tok(g.students[0].id);
  return { g, sid: g.students[0].id, token, tok, db, cab: async (t = token) => (await call('GET', `/api/me/${t}/cabinet`, undefined, anon)).data };
}
// группа и её ученики существуют давно; урок отмечен проведённым days дней назад
async function held(db, g, lesson, days) {
  await db.run('UPDATE study_groups SET created_at = ? WHERE id = ?', [Date.now() - 60 * DAY, g.id]);
  await db.run('UPDATE students SET created_at = ? WHERE group_id = ? AND joined_at IS NULL', [Date.now() - 60 * DAY, g.id]);
  await db.run('DELETE FROM group_lessons WHERE group_id = ? AND lesson_id = ?', [g.id, lesson]);
  await db.run("INSERT INTO group_lessons (group_id, lesson_id, state, source, at) VALUES (?, ?, 'done', 'nobroadcast', ?)", [g.id, lesson, Date.now() - days * DAY]);
  groups.forgetGroup(g.id);
}
const lessonOf = (c, id) => c.blocks.flatMap((b) => b.lessons).find((l) => l.id === id);

test('перевод в отстающую группу: пройденное, записи и уроки прежней группы остаются; вернули: всё как было', async () => {
  const { call, server } = await startServer();
  try {
    const { g, sid, db, cab } = await setup(call);
    await held(db, g, 'js/14', 5);
    await recordings.setPart(g.id, 'js/14', 1, 'https://youtu.be/dQw4w9WgXcQ');
    const b = (await call('POST', '/api/teacher/groups', { title: 'Отстающая ' + n, position: 'html/05', students: 'Касымов Эрлан' })).data;
    await held(db, b, 'html/05', 3);
    const was = await cab();
    assert.ok(was.house.lessonsMine > 20);
    const move = (to) => call('POST', `/api/manager/students/${sid}/move`, { groupId: to, reason: 'time' });
    const r = await move(b.id); assert.equal(r.status, 200, JSON.stringify(r.data));
    const c = await cab();
    assert.equal(c.house.lessonsMine, was.house.lessonsMine, 'пройдено столько же');
    assert.deepEqual([lessonOf(c, 'js/14').done, lessonOf(c, 'js/14').before], [true, undefined]);
    const l = c.lessons.find((x) => x.lessonId === 'js/14');
    assert.deepEqual([l?.recording.length, l?.noRecording, !!l?.repeat], [1, undefined, true]);
    assert.equal((await move(g.id)).status, 200);
    const back = await cab();
    assert.equal(back.house.lessonsMine, was.house.lessonsMine);
    assert.equal(back.lessons.find((x) => x.lessonId === 'js/14')?.recording.length, 1);
  } finally { server.close(); }
});

test('записан не в ту группу: уроки той группы до платформы своими не становятся', async () => {
  const { call, server } = await startServer();
  try {
    const { sid, cab } = await setup(call);
    const b = (await call('POST', '/api/teacher/groups', { title: 'Своя ' + n, position: 'html/02', students: 'Касымов Эрлан' })).data;
    assert.equal((await call('POST', `/api/manager/students/${sid}/move`, { groupId: b.id, reason: 'mistake' })).status, 200);
    assert.ok(!lessonOf(await cab(), 'js/10').done);
  } finally { server.close(); }
});

test('повторное обучение: прежняя личная ссылка и приложение открывают новый курс', async () => {
  const { call, server } = await startServer();
  try {
    const { sid, token, db, cab } = await setup(call);
    await db.run('UPDATE students SET mode_set = 1 WHERE id = ?', [sid]);
    const phone = { headers: { authorization: 'Bearer ' + (await access.studentSignIn(token)).token } };
    const b = (await call('POST', '/api/teacher/groups', { title: 'Снова ' + n, position: 'html/01', students: 'Касымов Эрлан' })).data;
    const r = await call('POST', `/api/manager/students/${sid}/restudy`, { groupId: b.id, reason: 'repeat' });
    assert.equal(r.status, 200, JSON.stringify(r.data));
    assert.equal((await access.student(phone)).id, r.data.id);
    const c = await cab(token);
    assert.deepEqual([c.left, c.student.group], [null, 'Снова ' + n]);
    assert.equal(Number((await db.get('SELECT mode_set FROM students WHERE id = ?', [r.data.id])).mode_set), 1, 'формат уже выбран: второй раз не спрашиваем');
  } finally { server.close(); }
});

test('заморозка: урок без ученика не долг ни во время неё, ни после; свои очки видны', async () => {
  const { call, server } = await startServer();
  try {
    work.setWorkSince(0);
    const { g, sid, db, cab, token } = await setup(call);
    await held(db, g, 'js/14', 12); // до заморозки: неделя на сдачу не вышла
    await held(db, g, 'js/15', 8);
    const mine = (await cab()).house.lessonsMine;
    await call('POST', `/api/manager/students/${sid}/freeze`, { why: 'health', until: Date.now() + 9 * DAY });
    await db.run('UPDATE students SET left_at = ? WHERE id = ?', [Date.now() - 10 * DAY, sid]);
    await db.run("UPDATE study_events SET at = ? WHERE student_id = ? AND kind = 'freeze'", [Date.now() - 10 * DAY, sid]);
    await db.run("INSERT INTO kit_answers (id, student_id, item_id, skill, ok, how, retry, at) VALUES ('ka-0201', ?, 'x', 'x', 1, 'write', 0, ?)", [sid, Date.now()]);
    groups.forgetGroup(g.id);
    const check = async (name) => {
      const c = await cab(), l = c.lessons.find((x) => x.lessonId === 'js/15');
      assert.deepEqual([lessonOf(c, 'js/15').before, lessonOf(c, 'js/15').away], [true, true], name);
      assert.ok(!l?.work?.due, name + ': урок без ученика не обязателен');
      assert.ok(c.house.lessonsMine <= mine);
      const own = c.lessons.find((x) => x.lessonId === 'js/14');
      assert.ok(own.work.due && own.work.grade.state !== 'overdue' && own.work.grade.mark !== 2, name + ': дни заморозки в неделю на сдачу не входят ' + JSON.stringify(own.work.grade));
      return c;
    };
    const c = await check('на заморозке');
    assert.equal(c.testing, null);
    await db.run("INSERT INTO quiz_attempts (id, lesson_id, full_name, name_key, status, percent, student_id, created_at, finished_at, token, layout, answers) VALUES ('qa-0201', 'js/14', 'А', 'а', 'done', 80, ?, ?, ?, 'qa-0201', '[]', '{}')", [sid, Date.now() - 12 * DAY, Date.now() - 12 * DAY]);
    const rate = (await call('GET', `/api/me/${token}/rating`, undefined, anon)).data;
    assert.deepEqual([rate.mine?.score, rate.mine?.total, rate.gone], [3, 11, true], 'за неделю и за весь курс: тест 12 дней назад тоже в счёте');
    assert.deepEqual(c.grades.recommend, [], 'сдать сейчас нельзя: не зовём');
    await assert.rejects(work.submit(token, 'js/14', 'homework', Buffer.from('PK')), /Обучение заморожено: сдать работу можно после разморозки/, 'причина названа, а не «вы больше не учитесь»');
    assert.equal((await call('PATCH', `/api/manager/students/${sid}`, { archived: false, backReason: 'freeze' })).status, 200);
    await check('после разморозки');
  } finally { server.close(); }
});

test('пара началась, эфира ещё нет: ближайший урок она же; урок прошёл: следующий', async () => {
  const { call, server } = await startServer();
  try {
    const start = Math.floor((Date.now() - 5 * MIN) / MIN) * MIN;
    const { g, db, cab } = await setup(call, { time: clock(start) });
    const c = await cab();
    assert.deepEqual([c.next.at, c.next.lessonId], [start, 'js/14']);
    await db.run("INSERT INTO class_meetings (id, room_code, group_id, lesson_id, started_at, ended_at, last_teacher_at) VALUES ('m-0201', 'x', ?, 'js/14', ?, ?, ?)", [g.id, start - 10 * MIN, start + 4 * MIN, start + 4 * MIN]);
    assert.ok((await cab()).next.at > Date.now());
  } finally { server.close(); }
});

test('отменили перенесённое занятие: отменено новое время; вернуть в прошлое нельзя', async () => {
  const { call, server } = await startServer();
  try {
    const { g, db, cab } = await setup(call);
    const s = `/api/manager/groups/${g.id}/sessions/`, was = at(1), to = at(1, '16:00');
    assert.equal((await call('POST', `${s}${was}/move`, { to })).status, 200);
    assert.equal((await call('POST', `${s}${was}/cancel`)).status, 200);
    assert.deepEqual((await cab()).changes, [{ slot: to, to: null }]);
    const past = at(-1); // вчерашнее перенесли на завтра и отменили
    await db.run("INSERT INTO session_changes (group_id, slot_at, kind, to_at, created_at) VALUES (?, ?, 'cancel', ?, 1)", [g.id, past, at(2, '16:00')]);
    assert.equal((await call('POST', `${s}${past}/restore`)).status, 400);
  } finally { server.close(); }
});

test('новое расписание: ученик видит «было и стало», причина «Не смогу быть» остаётся; группа-пара меняется вместе', async () => {
  const { call, server } = await startServer();
  try {
    // оба времени впереди или оба позади: между 12:00 и 15:00 сегодняшнее занятие уже началось, и тест падал по часам, а не из-за кода
    const [from, to] = clock(Date.now()) < '11:30' ? ['12:00', '15:00'] : ['08:00', '09:00'];
    const { g, token, tok, cab } = await setup(call, { time: from });
    const b = (await call('POST', '/api/teacher/groups', { title: 'Пара ' + n, position: 'js/14', students: 'Касымов Эрлан' })).data, mate = await tok(b.students[0].id);
    assert.equal((await call('PATCH', `/api/manager/groups/${g.id}`, { jointWith: b.id })).status, 200);
    await call('POST', `/api/manager/groups/${g.id}/sessions/${(await cab()).next.at}/cancel`); // чтобы ближайшее было завтра или позже
    const was = (await cab()).next.at, next = Date.parse(new Date(was + 6 * H).toISOString().slice(0, 10) + `T${to}:00+06:00`);
    assert.equal((await call('POST', `/api/me/${token}/excuse`, { device: 'd-1', reason: 'Врач', at: was }, anon)).status, 200);
    assert.equal((await call('PUT', `/api/teacher/groups/${g.id}/schedule`, { schedule: daily(to) })).status, 200);
    for (const c of [await cab(), await cab(mate)]) {
      assert.equal(c.next.at, next);
      assert.ok(c.changes.some((x) => x.slot === was && x.to === next && x.regular), JSON.stringify(c.changes));
    }
    assert.equal((await cab()).next.excuse, 'Врач');
    assert.equal((await cab(mate)).changes.filter((x) => x.to === null).length, 1, 'отмена не потерялась и не удвоилась');
  } finally { server.close(); }
});

test('новое расписание не встаёт на доп. занятие ученика; доп. занятие перенесли дважды: одна строка', async () => {
  const { call, server } = await startServer();
  try {
    const { g, sid, cab } = await setup(call);
    const t = await staff.create({ name: 'Чынара Учитель', login: 's02-' + n, role: 'teacher' });
    const extra = (await call('POST', `/api/manager/students/${sid}/extra`, { date: date(2), time: '15:00', teacherId: t.id, place: 'online', topic: 'Циклы' })).data;
    const r = await call('PUT', `/api/teacher/groups/${g.id}/schedule`, { schedule: daily('14:30') });
    assert.equal(r.status, 409); assert.match(r.data.error, /Асанова Алина/);
    assert.equal((await groups.get(g.id)).schedule[0].t, '12:00');
    const a = (await call('POST', `/api/manager/extra/${extra.id}`, { status: 'moved', date: date(3), time: '17:00' })).data.next;
    const b = (await call('POST', `/api/manager/extra/${a.id}`, { status: 'moved', date: date(4), time: '18:00' })).data.next;
    const list = async () => (await cab()).changes.filter((x) => x.extra);
    assert.deepEqual(await list(), [{ extra: true, slot: extra.at, to: b.at }]);
    await call('POST', `/api/manager/extra/${b.id}`, { status: 'cancelled' });
    assert.deepEqual(await list(), [{ extra: true, slot: b.at, to: null }]);
  } finally { server.close(); }
});

test('каникулы: одна строка на весь период, с названием', async () => {
  const { call, server } = await startServer();
  try {
    const { cab } = await setup(call);
    const h = { from: date(1), to: date(8), title: 'Весна' };
    await settings.setHolidays([h]);
    assert.deepEqual((await cab()).changes, [{ slot: at(1), to: null, holiday: { title: 'Весна', from: h.from, to: h.to } }]);
  } finally { await settings.setHolidays([]); server.close(); }
});

test('доступ закрыт, а ученик ещё не входил: в соперниках его нет, кабинет по ссылке и новая попытка теста закрыты', async () => {
  const { call, server } = await startServer();
  try {
    const { g, token, tok, db } = await setup(call, { position: 'js/20', students: 'Асанова Алина\nБеков Тимур\nИльясов Ильяс' });
    const [, timur, ilyas] = g.students, shut = await tok(ilyas.id);
    const quiz = (await call('POST', '/api/lesson/start', { lessonId: 'js/14', me: shut, device: 'd-9' }, anon)).data;
    await db.run("UPDATE quiz_attempts SET status = 'done', finished_at = ?, percent = 0, result = '{\"right\":0,\"total\":0,\"items\":[]}' WHERE token = ?", [Date.now(), quiz.token]);
    const names = async () => (await battles.home(token)).opponents.map((o) => o.id).sort();
    assert.deepEqual(await names(), [timur.id, ilyas.id].sort());
    await db.run("INSERT INTO crm_codes (code, name, stage, blocked, reason, student_id, updated_at) VALUES ('Blk201', 'Ильяс', 'paid', 1, 'payment_overdue', ?, ?)", [ilyas.id, Date.now()]);
    assert.deepEqual(await names(), [timur.id]);
    await assert.rejects(battles.challenge(token, ilyas.id), /сейчас не может ответить/);
    assert.equal((await call('GET', `/api/me/${shut}/cabinet`, undefined, anon)).status, 403);
    const r = await call('POST', '/api/lesson/retake', {}, { ...anon, 'x-attempt-token': quiz.token });
    assert.equal(r.status, 403, JSON.stringify(r.data)); assert.match(r.data.error, /Доступ приостановлен/);
    // соперника перевели: имя в начатом батле остаётся
    await battles.challenge(token, timur.id);
    const b = (await call('POST', '/api/teacher/groups', { title: 'Другая ' + n, position: 'js/20', students: 'Касымов Эрлан' })).data;
    await call('POST', `/api/manager/students/${timur.id}/move`, { groupId: b.id, reason: 'time' });
    assert.equal((await battles.home(token)).toPlay[0].opponent.name, 'Тимур Б.');
  } finally { server.close(); }
});

test('подготовка к тестированию: после ошибки порция идёт по другим темам', async () => {
  const { call, server } = await startServer();
  try {
    const { token } = await setup(call, { position: 'js/23' });
    let d = (await call('GET', `/api/me/${token}/learn?testing=1`, undefined, anon)).data;
    const asked = [];
    for (let i = 0; i < 10; i++) {
      const it = d.today.items[0]; asked.push(it.skillTitle);
      d = (await call('POST', `/api/me/${token}/learn/answer`, { item: it.id, answer: 'такого варианта нет', testing: 1 }, anon)).data;
      assert.equal(d.ok, false);
    }
    assert.equal(new Set(asked).size, 10, asked.join(' | '));
    d = (await call('GET', `/api/me/${token}/learn?testing=1&more=1`, undefined, anon)).data;
    assert.ok(asked.includes(d.today.items[0].skillTitle), 'следующая порция начинается с ошибок');
  } finally { server.close(); }
});

test('разбор теста: варианты в том порядке, в каком их видел ученик', async () => {
  const { call, server } = await startServer();
  try {
    const { token } = await setup(call);
    const h = { ...anon, 'x-attempt-token': (await call('POST', '/api/lesson/start', { lessonId: 'js/14', me: token, device: 'd-8' }, anon)).data.token };
    const seen = (await call('GET', '/api/lesson/state', undefined, h)).data.questions;
    for (const q of seen) assert.equal((await call('PUT', '/api/lesson/answer', { id: q.id, choice: [1] }, h)).status, 200);
    const { review } = (await call('POST', '/api/lesson/finish', {}, h)).data;
    for (const q of seen) { const r = review.items.find((x) => x.id === q.id); assert.deepEqual([r.options, r.chosen], [q.options, [1]]); if (r.correct.length === 1) assert.equal(r.ok, r.correct[0] === 1); }
  } finally { server.close(); }
});

test('дополнительное задание недоделанным не считается', () => {
  assert.deepEqual(signals({ practice: { solo: { done: 1, total: 5 } } }), signals({ practice: null }));
});

test('родитель: закончивший курс назван так', async () => {
  const { call, server } = await startServer();
  try {
    const { db, sid } = await setup(call);
    await db.run("UPDATE students SET parent_phone = '0555 200 777' WHERE id = ?", [sid]);
    const { p } = (await call('POST', '/api/account/login', { login: '0555 200 777', password: '0000' }, anon)).data;
    const mine = (await call('POST', '/api/parent/password', { p, password: 'mama-2027' }, anon)).data.p;
    await db.run("UPDATE students SET archived = 1, left_reason = 'done', left_at = ? WHERE id = ?", [Date.now(), sid]);
    assert.deepEqual((await call('POST', '/api/parent/state', { p: mine }, anon)).data.away, [{ name: 'Асанова Алина', frozen: false, done: true }]);
  } finally { server.close(); }
});

test('открыл кабинет по личной ссылке: на уроке устройство узнаётся; чужие устройства и закрытый доступ не затронуты', async () => {
  const { call, server } = await startServer();
  try {
    const { g, sid, token, tok, db } = await setup(call);
    const mate = g.students[1].id, mateToken = await tok(mate), who = (device) => groups.identify(g, { device }, '1.1.1.1').then((s) => s.id, () => null);
    const bind = (t, device) => call('POST', `/api/me/${t}/device`, { device }, anon);
    assert.equal(await who('dev-a'), null);
    assert.equal((await bind(token, 'dev-a')).status, 200);
    assert.equal(await who('dev-a'), sid);
    assert.equal((await bind('x'.repeat(22), 'dev-a')).status, 404, 'негодная ссылка никого не привязывает');
    assert.equal(await who('dev-a'), sid);
    await bind(mateToken, 'dev-b');
    assert.deepEqual([await who('dev-a'), await who('dev-b')], [sid, mate], 'у каждого своё');
    await bind(mateToken, 'dev-a'); // общий компьютер: чей кабинет открыт, тот и на уроке
    assert.equal(await who('dev-a'), mate);
    await db.run('UPDATE students SET archived = 1 WHERE id = ?', [sid]);
    assert.equal((await bind(token, 'dev-c')).status, 200);
    assert.equal(await db.get("SELECT 1 AS x FROM student_devices WHERE device = 'dev-c'"), undefined, 'ушедшего на урок не приводит');
  } finally { server.close(); }
});

test('давний урок без даты: после сдачи домашнего день сдачи датой урока не становится', async () => {
  const { call, server } = await startServer();
  try {
    const { sid, db, cab } = await setup(call);
    await db.run("INSERT INTO practice_attempts (id, who, student_id, lesson_id, part, done, total, ok_steps, notes, files_hash, at) VALUES ('pa-0201', 'x', ?, 'js/12', 'homework', 7, 7, '[]', 0, 'h', ?)", [sid, Date.now()]);
    const l = (await cab()).lessons.find((x) => x.lessonId === 'js/12');
    assert.ok(l?.homework, 'урок со сданным домашним в кабинете есть');
    assert.equal(l.date, 0);
  } finally { server.close(); }
});

test('что сделать дальше: пропущенные подряд уроки в порядке изучения, как в «Заданиях»', () => {
  const l = (n) => ({ lessonId: 'js/' + n, name: 'JavaScript #' + n, date: n, testWrong: [], parts: { test: { missing: true }, homework: { missing: true } }, grade: { state: 'debt', left: ['homework'] } });
  const order = (ns, ...absent) => recommend({ lessons: ns.map(l) }, [], ns.map((n) => ({ lessonId: 'js/' + n, att: { status: absent.includes(n) ? 'absent' : 'class' } }))).map((x) => x.lessonId);
  assert.deepEqual(order([10, 11, 12, 13], 11, 12, 13), ['js/11', 'js/12', 'js/13']);
  assert.deepEqual(order([10, 11, 12, 13], 11, 12), ['js/13', 'js/11', 'js/12'], 'на свежем был: он первый, у него ближе срок');
});

test('собранная презентация: ответ не узнать ни по файлу, ни по месту варианта', async () => {
  const d = await learn.deckData('start/01'), again = await learn.deckData('start/01'), quiz = d.slides.map((x) => x.slide).filter((s) => s?.type === 'quiz');
  assert.ok(new Set(quiz.map((s) => s.correct)).size > 1, 'верный вариант не всегда на одном месте: ' + quiz.map((s) => s.correct));
  assert.deepEqual(again.slides, d.slides, 'у учителя и ученика порядок один');
  const src = { type: 'quiz', question: 'Где?', choices: ['тут', 'там', 'нигде', 'везде'], correct: 0 };
  for (let i = 0; i < 20; i++) { const m = learn.mixed({ ...src, question: 'Где ' + i }); assert.equal(m.choices[m.correct], 'тут'); assert.deepEqual([...m.choices].sort(), [...src.choices].sort()); }
  assert.deepEqual(src.choices, ['тут', 'там', 'нигде', 'везде'], 'пакет курса не тронут');
  const slide = { type: 'try', task: 'Задача', answer: 'СЕКРЕТ', answerNotes: 'СЕКРЕТ', lines: [['СЕКРЕТ']], pageOpen: 'СЕКРЕТ', say: ['Вопрос классу', 'СЕКРЕТ'] };
  const file = (v) => learn.deckScriptOf({ meta: {}, slides: [{ slide }] }, 'start/01', v);
  assert.ok(file('full').includes('СЕКРЕТ'));
  assert.ok(!file('live').includes('СЕКРЕТ') && file('live').includes('Вопрос классу'));
});

test('сайт гостя удалён: страница для телефона, а не строка мелким шрифтом', async () => {
  const { server } = await startServer();
  try {
    const r = await fetch(`http://localhost:${server.address().port}/api/free/site/net-takogo`), t = await r.text();
    assert.deepEqual([r.status, /text\/html/.test(r.headers.get('content-type')), /name="viewport"/.test(t), /Сайт не найден/.test(t)], [404, true, true, true]);
  } finally { server.close(); }
});

// ───────── Третья волна 02.01: перевод на заморозке, новое расписание, два занятия в одну минуту, гость урока
const events = (db, sid, list) => Promise.all(list.map(([kind, days], i) => db.run("INSERT INTO study_events (id, student_id, kind, at) VALUES (?, ?, ?, ?)", [`ev-${sid}-${i}`, sid, kind, Date.now() - days * DAY])));
const move = (call, sid, to) => call('POST', `/api/manager/students/${sid}/move`, { groupId: to, reason: 'time' });
const group = async (call, title, position, students, time) => {
  const g = (await call('POST', '/api/teacher/groups', { title: `${title} ${n}`, position, students })).data;
  if (time) assert.equal((await call('PUT', `/api/teacher/groups/${g.id}/schedule`, { schedule: daily(time) })).status, 200);
  return g;
};

test('перевод: урок прежней группы остаётся своим с той же датой, уроки за время заморозки не советуются', async () => {
  const { call, server } = await startServer();
  try {
    const { g, sid, db, cab } = await setup(call, { time: null });
    await held(db, g, 'js/14', 5); // был
    await held(db, g, 'js/15', 3); await held(db, g, 'js/16', 2); // на заморозке
    await events(db, sid, [['freeze', 4], ['unfreeze', 1 / 24]]);
    const b = await group(call, 'Впереди', 'js/14', 'Касымов Эрлан');
    await held(db, b, 'js/14', 0.5); // новая группа провела тот же урок, пока ученик был заморожен
    const was = await cab(), date = was.lessons.find((l) => l.lessonId === 'js/14').date, names = (c) => c.grades.recommend.map((x) => x.lessonId).sort();
    assert.ok(date < Date.now() - 4 * DAY);
    const r = await move(call, sid, b.id); assert.equal(r.status, 200, JSON.stringify(r.data));
    const c = await cab(), l = lessonOf(c, 'js/14');
    assert.deepEqual([l.done, l.before], [true, undefined]);
    assert.equal(c.house.lessonsMine, was.house.lessonsMine, 'пройдено столько же');
    assert.equal(c.lessons.find((x) => x.lessonId === 'js/14')?.date, date, 'дата та же');
    assert.deepEqual(c.lessons.map((x) => x.lessonId).filter((x) => ['js/15', 'js/16'].includes(x)), []);
    assert.deepEqual(names(c).filter((x) => ['js/15', 'js/16'].includes(x)), [], 'совет как до перевода');
  } finally { server.close(); }
});

test('перевод: дата урока та, когда ученик был на нём, а не когда его вела новая группа', async () => {
  const { call, server } = await startServer();
  try {
    const { g, sid, db, cab } = await setup(call, { time: null });
    await held(db, g, 'js/10', 30);
    const b = await group(call, 'Позже', 'js/14', 'Касымов Эрлан');
    await held(db, b, 'js/10', 29);
    const meet = async (id, gid, lesson, days, who) => {
      const t = Date.now() - days * DAY;
      await db.run('INSERT INTO class_meetings (id, room_code, group_id, lesson_id, started_at, ended_at, last_teacher_at) VALUES (?, ?, ?, ?, ?, ?, ?)', [id, 'r' + id, gid, lesson, t, t + 90 * MIN, t + 90 * MIN]);
      if (who) await db.run("INSERT INTO attendance (meeting_id, name_key, full_name, device, first_seen, last_seen, online_ms, visible_ms, class_beats, online_beats, student_id) VALUES (?, 'k', 'k', 'd', ?, ?, ?, ?, 9, 0, ?)", [id, t, t + 90 * MIN, 90 * MIN, 90 * MIN, who]);
      return t;
    };
    const was = await meet('w3-a', g.id, 'js/12', 10, sid), missed = await meet('w3-b', g.id, 'js/13', 8);
    await meet('w3-c', b.id, 'js/12', 6); await meet('w3-d', b.id, 'js/13', 4);
    groups.forgetGroup(g.id); groups.forgetGroup(b.id);
    assert.equal((await move(call, sid, b.id)).status, 200);
    const by = Object.fromEntries((await cab()).lessons.map((l) => [l.lessonId, l.date]));
    assert.deepEqual([by['js/12'], by['js/13']], [was, missed]);
  } finally { server.close(); }
});

test('доп. занятие отменили и назначили на то же время: одна строка, о действующем', async () => {
  const { call, server } = await startServer();
  try {
    const { sid, cab } = await setup(call);
    const a = await staff.create({ name: 'Айжан Учитель', login: 'w3a-' + n, role: 'teacher' }), b = await staff.create({ name: 'Бекзат Учитель', login: 'w3b-' + n, role: 'teacher' });
    const give = (t, place) => call('POST', `/api/manager/students/${sid}/extra`, { date: date(2), time: '15:00', teacherId: t.id, place, topic: 'Циклы' });
    const x = (await give(a, 'room')).data;
    await call('POST', `/api/manager/extra/${x.id}`, { status: 'cancelled' });
    assert.equal((await cab()).changes.length, 1);
    assert.equal((await give(b, 'online')).status, 200);
    const c = await cab();
    assert.deepEqual([c.changes, c.extra.map((e) => e.teacher)], [[], ['Бекзат Учитель']]);
  } finally { server.close(); }
});

test('новое расписание названо, даже если ближайшее занятие перенесено; в переносе прежнее время', async () => {
  const { call, server } = await startServer();
  try {
    const { g, cab } = await setup(call, { time: null });
    const d = (k) => new Date(at(k) + 6 * H).getUTCDay() || 7, put = async (t) => assert.equal((await call('PUT', `/api/teacher/groups/${g.id}/schedule`, { schedule: [1, 2, 3].map((k) => ({ d: d(k), t })) })).status, 200);
    const s = `/api/manager/groups/${g.id}/sessions/`, news = async () => (await cab()).changes;
    await put('19:00');
    assert.equal((await call('POST', `${s}${at(1, '19:00')}/move`, { to: at(1, '21:30') })).status, 200);
    await put('17:00');
    const moved = { slot: at(1, '19:00'), to: at(1, '21:30') }, fresh = (k, t) => ({ slot: at(k, '19:00'), to: at(k, t), regular: true });
    assert.deepEqual(await news(), [moved, fresh(2, '17:00')]);
    await put('17:30');
    assert.deepEqual(await news(), [moved, fresh(2, '17:30')], 'меняли дважды: было то, что ученик видел сначала');
    await call('POST', `${s}${at(2, '17:30')}/cancel`);
    assert.deepEqual(await news(), [moved, { slot: at(2, '17:30'), to: null }, fresh(3, '17:30')], 'занятие на новом времени отменили: расписание всё равно названо');
    await call('POST', `${s}${at(1, '17:30')}/move`, { to: at(1, '17:30') }); // вернули на своё время
    await call('POST', `${s}${at(1, '17:30')}/cancel`);
    assert.deepEqual((await news())[0], { slot: at(1, '17:30'), to: null }, 'новая отмена называет нынешнее время');
    await call('POST', `${s}${at(1, '17:30')}/restore`); await call('POST', `${s}${at(2, '17:30')}/restore`);
    await put('19:00');
    assert.deepEqual(await news(), [{ slot: at(1, '17:30'), to: at(1, '19:00'), regular: true }], 'вернули прежнее: о днях, где ничего не сменилось, молчим');
  } finally { server.close(); }
});

test('новое расписание: ближайшая пара прежняя, сменились дальние дни', async () => {
  const { call, server } = await startServer();
  try {
    const { g, cab } = await setup(call), near = (await cab()).next.at, far = near + DAY, d = (t) => new Date(t + 6 * H).getUTCDay() || 7;
    const put = (t) => call('PUT', `/api/teacher/groups/${g.id}/schedule`, { schedule: [{ d: d(near), t: '12:00' }, { d: d(far), t }] });
    await put('19:00'); await getDb().then((db) => db.run('UPDATE study_groups SET next_moved = NULL WHERE id = ?', [g.id])); groups.forgetGroup(g.id);
    await put('17:00');
    assert.deepEqual((await cab()).changes, [{ slot: far + 7 * H, to: far + 5 * H, regular: true }]);
  } finally { server.close(); }
});

test('два занятия в одну минуту: каникулы, перевод, объединение, старт, возврат в группу и связь групп спрашивают об этом', async () => {
  const { call, server } = await startServer();
  try {
    const { g, sid, db } = await setup(call);
    const t = await staff.create({ name: 'Чынара Учитель', login: 'w3c-' + n, role: 'teacher' });
    const give = (d, time) => call('POST', `/api/manager/students/${sid}/extra`, { date: date(d), time, teacherId: t.id, place: 'online', topic: 'Циклы' });
    const no = (r) => { assert.equal(r.status, 409, JSON.stringify(r.data)); assert.match(r.data.error, /Асанова Алина.*[Пп]еренесите или отмените/); };
    const holidays = (list) => call('PUT', '/api/manager/holidays', { list });
    assert.equal((await holidays([{ from: date(2), to: date(2) }])).status, 200);
    const x = (await give(2, '12:00')).data;
    no(await holidays([]));
    assert.equal((await settings.holidays()).length, 1, 'каникулы остались');
    assert.equal((await holidays([{ from: date(2), to: date(4) }])).status, 200, 'добавить каникулы можно');
    await call('POST', `/api/manager/extra/${x.id}`, { status: 'cancelled' });
    assert.equal((await holidays([])).status, 200);

    const b = await group(call, 'Вечер', 'js/14', 'Касымов Эрлан', '15:00');
    const y = (await give(3, '15:00')).data;
    no(await move(call, sid, b.id));
    no(await call('POST', `/api/teacher/groups/${b.id}/merge`, { from: g.id }));
    assert.equal((await groups.get(g.id)).count, 2, 'ученики на месте');

    // решает не человек (CRM): перевод проходит, менеджер узнаёт
    const merges = await import('../../server/services/merge.js');
    await merges.moveStudent(sid, b.id, Date.now(), { id: 'crm', name: 'CRM', role: 'crm' });
    const note = await db.get("SELECT text, href FROM notices WHERE id LIKE 'extraclash:%' ORDER BY at DESC LIMIT 1");
    assert.match(note.text, /Асанова Алина/); assert.equal(note.href, '/manager/students/' + sid);
    await call('POST', `/api/manager/extra/${y.id}`, { status: 'cancelled' });

    // на заморозке доп. занятие назначают без группы; вернуть на пару нельзя
    await db.run("UPDATE students SET archived = 1, left_reason = 'freeze', left_at = ? WHERE id = ?", [Date.now(), sid]); groups.forgetGroup(b.id);
    const z = await give(4, '15:00'); assert.equal(z.status, 200, JSON.stringify(z.data));
    no(await call('PATCH', `/api/manager/students/${sid}`, { archived: false, backReason: 'freeze' }));
    await call('POST', `/api/manager/extra/${z.data.id}`, { status: 'cancelled' });
    await db.run('UPDATE students SET archived = 0, left_reason = NULL WHERE id = ?', [sid]); groups.forgetGroup(b.id);

    // старт перенесли раньше: занятия появляются там, где уже стоит доп. занятие
    await groups.setStart(b.id, at(10, '00:00'));
    assert.equal((await give(5, '15:00')).status, 200);
    await assert.rejects(groups.setStart(b.id, at(1, '00:00')), /Асанова Алина/);
  } finally { await settings.setHolidays([]); server.close(); }
});

test('гость урока вошёл с этого же устройства: его время ему, время другого гостя остаётся гостю', async () => {
  const { call, server } = await startServer();
  try {
    const { g, sid, token, tok, db } = await setup(call, { students: 'Асанова Алина\nТоктосунов Данияр' }), mate = g.students[1].id;
    const guest = (id, device, name) => db.run('INSERT INTO lesson_guests (id, group_id, device, name, created_at) VALUES (?, ?, ?, ?, ?)', [id, g.id, device, name, Date.now()]);
    const whose = async (id) => (await db.get('SELECT student_id FROM lesson_guests WHERE id = ?', [id])).student_id;
    const bind = (t, device) => call('POST', `/api/me/${t}/device`, { device }, anon);
    await guest('w3-g1', 'dev-g1', 'Данияр Токтосун'); await guest('w3-g2', 'dev-g2', 'Петров Пётр');
    await bind(await tok(mate), 'dev-g1'); await bind(token, 'dev-g2');
    assert.deepEqual([await whose('w3-g1'), await whose('w3-g2')], [mate, null]);
    assert.equal(await groups.identify(g, { device: 'dev-g2' }, '1.1.1.1').then((s) => s.id), sid);
  } finally { server.close(); }
});

test('забыть ученика: номер устройства гостя остаётся (по нему время гостя найдёт вошедшего), вошедшего ученика забываем целиком', async () => {
  const box = () => { const m = {}; return Object.defineProperties(m, { getItem: { value: (k) => m[k] ?? null }, removeItem: { value: (k) => { delete m[k]; } } }); };
  const had = globalThis.window; globalThis.window = { localStorage: box(), sessionStorage: box() };
  try {
    const { forgetStudent } = await import('../../web/app/forget.js'), ls = window.localStorage;
    Object.assign(ls, { mlp_device: 'd1', 'ml_me:День': 'Гость' });
    forgetStudent();
    assert.deepEqual({ ...ls }, { mlp_device: 'd1' });
    Object.assign(ls, { mlp_me: 'k', mlp_who: 'w' });
    forgetStudent();
    assert.deepEqual({ ...ls }, {});
  } finally { globalThis.window = had; }
});

test('ознакомительная неделя: тест, самостоятельное и домашнее по желанию, двойки нет; сданное на 3 и выше оценивается, следующие уроки как раньше', async () => {
  const last = COURSE.introWeek.at(-1), track = COURSE.tracks.find((t) => t.id === last.split('/')[0]), next = `${track.id}/${String(Number(last.split('/')[1]) + 1).padStart(2, '0')}`;
  const since = DEADLINE_SINCE, { call, server } = await startServer();
  try {
    setDeadlineSince(0);
    setBankForTests({ ...BANK, lessons: [...BANK.lessons, ...[last, next].map((id) => ({ ...BANK.lessons[0], id, track: track.id, n: Number(id.split('/')[1]) }))] });
    const { g, sid, db, cab } = await setup(call, { position: next });
    await held(db, g, last, 9); await held(db, g, next, 8.5);
    // следующее занятие было 7,3 дня назад: без его следа срок уходил на ближайшую пару, и тест проходил только с 12 до 15 часов (02.01)
    await db.run("INSERT INTO class_meetings (id, room_code, group_id, lesson_id, started_at, ended_at, last_teacher_at, paused_ms, end_reason) VALUES ('fw1', 'fw1', ?, ?, ?, ?, ?, 0, 'stop')", [g.id, `${track.id}/${String(Number(next.split('/')[1]) + 1).padStart(2, '0')}`, ...[0, 1.5, 1.5].map((h) => Date.now() - 7.3 * DAY + h * 3600e3)]);
    groups.forgetGroup(g.id);
    const c = await cab(), of = (id) => c.lessons.find((l) => l.lessonId === id), w = (id) => of(id).work, advice = (id) => c.grades.recommend.find((x) => x.lessonId === id)?.text || '';
    assert.deepEqual(['test', 'joint', 'homework'].map((k) => w(last)[k].free), [true, true, true]);
    assert.deepEqual([w(last).homework.deadline, w(last).grade], [null, null], 'прошло 9 дней, ничего не сдано: ни срока, ни оценки');
    assert.deepEqual([of(last).steps.hw, of(last).steps.joint], [null, null], 'шагами урока не считаются');
    assert.equal(advice(last), '', 'в «Что сделать дальше» первой недели нет');
    assert.deepEqual(['test', 'joint', 'homework'].map((k) => w(next)[k].free), [undefined, undefined, undefined]);
    assert.deepEqual([w(next).homework.deadline > 0, w(next).grade.mark, w(next).grade.state, w(next).grade.left], [true, 2, 'debt', ['test', 'joint', 'homework']], 'следующий урок как раньше');
    // учитель, саппорт и менеджер: за первую неделю ученика не записывают в должники
    const seen = JSON.stringify((await call('GET', `/api/teacher/students/${sid}/grades`)).data.lessons.find((l) => l.lessonId === last).grade);
    assert.equal(seen, 'null', 'в карточке сотрудника долга за первую неделю нет');
    const free = { missing: true, free: true }, late = { due: true, overdue: true };
    assert.equal(lessonGrade({ test: free, joint: free, homework: free }, late), null);
    assert.equal(lessonGrade({ test: { mark: 2, free: true }, joint: free, homework: free }, late), null, 'тест с ошибками двойкой не становится: иначе пройти его хуже, чем не проходить');
    assert.equal(lessonGrade({ test: { mark: 2, free: true }, joint: { mark: 5, free: true }, homework: free }, late).mark, 5);
    assert.equal(lessonGrade({ test: { mark: 3, free: true }, joint: { mark: 5, free: true }, homework: free }, late).mark, 4, 'сдано: в оценку идёт');
    assert.equal(lessonGrade({ test: { mark: 2 }, joint: { mark: 5 } }, late).mark, 4, 'обычный урок: двойка за тест считается');
    // блок: занятие первой недели без работ не мешает «всё сдано»
    const done = { mark: 5, state: 'done' };
    assert.deepEqual([moduleGrade([{ due: true, grade: null }, { due: true, grade: done }]).allDone, moduleGrade([{ due: true, grade: null }]).allDone], [true, false]);
  } finally { setBankForTests(BANK); setDeadlineSince(since); server.close(); }
});
