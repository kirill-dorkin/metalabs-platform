// Кабинет ученика (23.11, docs/TZ.md часть 2): по личной ссылке — следующий урок, мои уроки (повторить, запись, тест, ДЗ), сдать ДЗ, «Не смогу быть»
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import { getDb } from '../../server/db.js';
import { hhmm } from '../../server/services/attendance.js';

async function setup(call) {
  await call('POST', '/api/teacher/login', { password: 'secret' });
  const g = (await call('POST', '/api/teacher/groups', { title: 'Кабинет-' + Math.random().toString(36).slice(2, 6), position: 'js/14', students: 'Асанова Алина\nБеков Тимур' })).data;
  // пары каждый день в это же время + 3 часа — следующий урок всегда впереди
  await call('PUT', `/api/teacher/groups/${g.id}/schedule`, { schedule: [1, 2, 3, 4, 5, 6, 7].map((d) => ({ d, t: hhmm(Date.now() + 3 * 3600_000) })) });
  const db = await getDb();
  await db.run('UPDATE group_lessons SET at = ? WHERE group_id = ?', [Date.now() - 10 * 864e5, g.id]);
  const room = (await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id })).data;
  const st = Date.now() - 26 * 3600_000;
  await db.run('INSERT INTO class_meetings (id, room_code, group_id, lesson_id, started_at, ended_at, last_teacher_at) VALUES (?, ?, ?, ?, ?, ?, ?)', ['cab-' + g.id, room.code, g.id, 'js/14', st, st + 80 * 60_000, st + 80 * 60_000]);
  await call('POST', `/api/teacher/groups/${g.id}/lessons/js/14/recording`, { part: 1, url: 'https://youtu.be/AAAAAAAAAAA' });
  const link = (await call('POST', `/api/teacher/students/${g.students[0].id}/report-link`, {})).data;
  await call('POST', '/api/teacher/logout');
  return { g, token: link.token, room };
}

test('кабинет: следующий урок по плану, пройденный урок — повторить, запись, тест, ДЗ; профиль', async () => {
  const { call, server } = await startServer();
  try {
    const { g, token } = await setup(call);
    const r = await call('GET', `/api/me/${token}/cabinet`, undefined, { cookie: '' });
    assert.equal(r.status, 200);
    const c = r.data;
    assert.equal(c.student.name, 'Асанова Алина'); assert.equal(c.student.group, g.title);
    assert.equal(c.next.lessonId, 'js/15', 'следующий — по программе');
    assert.ok(c.next.at > Date.now(), 'время — по плану занятий');
    const l = c.lessons.find((x) => x.lessonId === 'js/14');
    assert.ok(l, 'пройденный урок в «Моих уроках»');
    assert.match(l.repeat, /^\/js\/14\/\?live=/, 'повторить — ссылка урока в режиме «сам»');
    assert.deepEqual(l.recording, ['https://www.youtube.com/watch?v=AAAAAAAAAAA']);
    assert.match(l.test, /^\/quiz\/\?lesson=js\/14&g=/, 'тест — ссылка');
    assert.equal(typeof l.homework.total, 'number', 'ДЗ — шаги');
    assert.equal(l.homework.done, 0);
    // «как прошёл урок» приходит этим же ответом: кабинету хватает одного запроса (24.11, docs/UX.md §5щ)
    assert.ok(Array.isArray(l.signals) && 'polls' in l, 'у урока — вопросы на уроке и вывод');
    assert.equal((await call('GET', '/api/me/not-a-token-at-all-xxxx/cabinet')).status, 404);
  } finally { server.close(); }
});

test('кабинет: «Не смогу быть» на следующий урок — учитель видит причину', async () => {
  const { call, server } = await startServer();
  try {
    const { g, token } = await setup(call);
    const r = await call('POST', `/api/me/${token}/excuse`, { reason: 'Заболел', device: 'cab-dev-1' }, { cookie: '' });
    assert.equal(r.status, 200, JSON.stringify(r.data));
    const db = await getDb();
    const ex = await db.get('SELECT reason, student_id FROM attendance_excuses WHERE student_id = ?', [g.students[0].id]);
    assert.equal(ex.reason, 'Заболел');
    assert.equal((await call('POST', `/api/me/${token}/excuse`, { reason: '', device: 'cab-dev-1' }, { cookie: '' })).status, 400, 'без причины — нельзя');
  } finally { server.close(); }
});

test('кабинет: сдать ДЗ — автопроверка, попытка записана за учеником', async () => {
  const { call, server } = await startServer();
  try {
    const { g, token } = await setup(call);
    const r = await call('POST', `/api/me/${token}/practice/js/14/homework`, { files: { 'script.js': 'console.log(1)', 'index.html': '<script src="script.js"></script>' } }, { cookie: '' });
    assert.equal(r.status, 200, JSON.stringify(r.data));
    assert.ok(Array.isArray(r.data.steps), 'шаги проверки');
    const db = await getDb();
    const a = await db.get("SELECT student_id FROM practice_attempts WHERE lesson_id = 'js/14' AND part = 'homework' ORDER BY at DESC LIMIT 1");
    assert.equal(a.student_id, g.students[0].id, 'попытка — за этим учеником');
  } finally { server.close(); }
});

// Дни подряд (docs/UX.md §5а2, docs/SCENARIOS.md «Главная ученика: дни подряд»)
test('кабинет: дни подряд — второй вход за день не считается, следующий день плюс один, пропуск дня обнуляет; просмотр преподавателем не считается', async () => {
  const { call, server } = await startServer();
  try {
    const { token } = await setup(call);
    const { cabinet } = await import('../../server/services/cabinet.js');
    const DAY = 864e5, t0 = Date.now();
    const days = async (now, opts) => (await cabinet(token, now, opts)).streak;
    assert.equal(await days(t0, { visit: false }), 0, 'преподаватель посмотрел кабинет: цепочка ученика не началась');
    assert.equal(await days(t0), 1, 'первый вход');
    assert.equal(await days(t0 + 60_000), 1, 'второй вход в тот же день');
    assert.equal(await days(t0 + DAY), 2, 'на следующий день');
    assert.equal(await days(t0 + 2 * DAY, { visit: false }), 2, 'просмотр на третий день показывает живую цепочку, но не продлевает её');
    assert.equal(await days(t0 + 2 * DAY), 3, 'сам ученик на третий день');
    assert.equal(await days(t0 + 4 * DAY), 1, 'пропустил день: цепочка заново');
    assert.equal((await call('GET', `/api/me/${token}/cabinet?look=1`, undefined, { cookie: '' })).data.streak, 0, 'просмотр по адресу с look=1 спустя дни: цепочка оборвана и не начата');
  } finally { server.close(); }
});
