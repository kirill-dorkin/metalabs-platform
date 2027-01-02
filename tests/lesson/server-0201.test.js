// Вторая проверка глазами ученика 02.01 (docs/SCENARIOS.md «Кабинет ученика»): перевод, объединение, повтор курса, заморозка, расписание,
// батлы, подготовка к тестированию, разбор теста, кабинет родителя. Проверки падали на коде до исправления, кроме «не в ту группу»: она
// держит границу новой правки.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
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
import { recommend } from '../../server/services/grades.js';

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
    const { g, token, tok, cab } = await setup(call);
    const b = (await call('POST', '/api/teacher/groups', { title: 'Пара ' + n, position: 'js/14', students: 'Касымов Эрлан' })).data, mate = await tok(b.students[0].id);
    assert.equal((await call('PATCH', `/api/manager/groups/${g.id}`, { jointWith: b.id })).status, 200);
    await call('POST', `/api/manager/groups/${g.id}/sessions/${(await cab()).next.at}/cancel`); // чтобы ближайшее было завтра или позже
    const was = (await cab()).next.at, next = Date.parse(new Date(was + 6 * H).toISOString().slice(0, 10) + 'T15:00:00+06:00');
    assert.equal((await call('POST', `/api/me/${token}/excuse`, { device: 'd-1', reason: 'Врач', at: was }, anon)).status, 200);
    assert.equal((await call('PUT', `/api/teacher/groups/${g.id}/schedule`, { schedule: daily('15:00') })).status, 200);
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
