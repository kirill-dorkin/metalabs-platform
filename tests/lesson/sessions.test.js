// Занятия группы на 2 недели (22.11, docs/TZ.md 3.2): из расписания группы, урок каждому — по программе; отмена и перенос
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import * as groups from '../../server/services/groups.js';
import { program } from '../../server/services/program.js';
import * as sessions from '../../server/services/sessions.js';
import { scheduledSlots } from '../../server/services/attendance.js';

const DAY = 86_400_000;
// понедельник 23.11.2026, 12:00 по Бишкеку (UTC+6) → 06:00 UTC
const NOW = Date.UTC(2026, 10, 23, 6, 0);

async function setup(call, { position = 'js/14', schedule = [{ d: 1, t: '19:00' }, { d: 3, t: '19:00' }] } = {}) {
  const g = (await call('POST', '/api/teacher/groups', { title: 'Занятия-' + Math.random().toString(36).slice(2, 6), position, students: 'Асанова Алина' })).data;
  if (schedule) await call('PUT', `/api/teacher/groups/${g.id}/schedule`, { schedule });
  return g.id;
}
const planOf = async (id, now = NOW) => sessions.plan(await groups.get(id), await program(id, now), now);

test('по расписанию пн/ср 19:00 — занятия на 14 дней, уроки по порядку программы', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const id = await setup(call);
    const p = await planOf(id);
    assert.equal(p.length, 4, 'пн 23, ср 25, пн 30, ср 2');
    assert.deepEqual(p.map((x) => x.lessonId), ['js/14', 'js/15', 'js/16', 'js/17']);
    assert.ok(p.every((x, i) => i === 0 || x.at > p[i - 1].at), 'по времени');
    assert.equal(p[0].at, scheduledSlots([{ d: 1, t: '19:00' }], NOW, NOW + DAY)[0], 'пн 19:00 по Бишкеку');
    assert.equal((await call('GET', `/api/teacher/groups/${id}/sessions`)).status, 200);
  } finally { server.close(); }
});

test('отменили занятие — уроки сдвигаются, ни один не пропущен; «вернуть» — снова в плане', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const id = await setup(call);
    const [first] = await planOf(id);
    await sessions.cancel(id, first.slot, NOW);
    const p = await planOf(id);
    assert.equal(p.length, 3);
    assert.equal(p[0].lessonId, 'js/14', 'урок отменённого занятия переходит на следующее');
    await sessions.restore(id, first.slot);
    assert.equal((await planOf(id)).length, 4);
  } finally { server.close(); }
});

test('перенесли на четверг 18:00 — занятие в четверг с тем же уроком', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const id = await setup(call);
    const p0 = await planOf(id);
    const thu = scheduledSlots([{ d: 4, t: '18:00' }], NOW, NOW + 7 * DAY)[0];
    await sessions.move(id, p0[1].slot, thu, NOW); // среда → четверг
    const p = await planOf(id);
    const moved = p.find((x) => x.moved);
    assert.equal(moved.at, thu); assert.equal(moved.slot, p0[1].slot); assert.equal(moved.lessonId, 'js/15');
    assert.equal(p.length, 4);
  } finally { server.close(); }
});

test('перенос в прошлое или на время другого занятия группы — 400 с текстом', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const id = await setup(call);
    const p = await planOf(id);
    await assert.rejects(sessions.move(id, p[0].slot, NOW - DAY, NOW), (e) => e.status === 400 && /прошл/.test(e.message));
    await assert.rejects(sessions.move(id, p[0].slot, p[1].at + 30 * 60_000, NOW), (e) => e.status === 400 && /занятие/.test(e.message));
    await assert.rejects(sessions.cancel(id, NOW + 3 * 3600_000, NOW), (e) => e.status === 404, 'не пара по расписанию');
  } finally { server.close(); }
});

test('нет расписания или места в программе — пустой план, без ошибки', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    assert.deepEqual(await planOf(await setup(call, { schedule: null })), []);
    const g = (await call('POST', '/api/teacher/groups', { title: 'Без места', students: 'Беков Тимур' })).data;
    await call('PUT', `/api/teacher/groups/${g.id}/schedule`, { schedule: [{ d: 1, t: '19:00' }] });
    const p = await planOf(g.id);
    assert.ok(p.every((x) => x.lessonId === null), 'занятия есть, урока нет — место в программе не задано');
  } finally { server.close(); }
});

// Task 3 (docs/TZ.md 3.2 п. 3): ссылки уроков создаются сами — при открытии «Сегодня» / «Группы»
test('открыли «Сегодня» — у группы есть ссылки на следующий урок и на один после; второй раз новые не создаются', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const id = await setup(call);
    await call('GET', '/api/teacher/groups-board');
    const mine = async (lesson) => (await call('GET', '/api/live/rooms?lesson=' + lesson)).data.filter((r) => r.group === id);
    assert.equal((await mine('js/14')).length, 1, 'следующий урок');
    assert.equal((await mine('js/15')).length, 1, 'один после');
    assert.equal((await mine('js/16')).length, 0, 'дальше — нет');
    const code = (await mine('js/14'))[0].code;
    await call('GET', '/api/teacher/groups-board');
    assert.deepEqual((await mine('js/14')).map((r) => r.code), [code], 'та же ссылка');
  } finally { server.close(); }
});

test('группа без места в программе — ссылок нет и ошибки нет', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Без места-2', students: 'Беков Тимур' })).data;
    assert.equal((await call('GET', '/api/teacher/groups-board')).status, 200);
    assert.equal((await call('GET', '/api/live/rooms?lesson=html/01')).data.filter((r) => r.group === g.id).length, 0);
  } finally { server.close(); }
});

// Task 4 (docs/TZ.md 3.2 п. 4): урок не уложился в занятие — «Продолжим на следующем»
test('урок прошёл трансляцией 80 мин, «Продолжим» — следующее занятие с тем же уроком, дальше всё сдвинуто; через 3 дня — 409', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const id = await setup(call);
    const { getDb } = await import('../../server/db.js');
    const db = await getDb();
    const start = Date.now() - 3 * 3600_000;
    const back = (g) => db.run('UPDATE group_lessons SET at = ? WHERE group_id = ?', [Date.now() - 10 * 86_400_000, g]); // место в программе задано давно
    await back(id);
    await db.run('INSERT INTO class_meetings (id, room_code, group_id, lesson_id, started_at, ended_at, last_teacher_at) VALUES (?, ?, ?, ?, ?, ?, ?)', ['mc1', 'RC1', id, 'js/14', start, start + 80 * 60_000, start + 80 * 60_000]);
    const before = await planOf(id, Date.now());
    assert.equal(before[0].lessonId, 'js/15', 'урок проведён — дальше следующий');
    const r = await call('POST', `/api/teacher/groups/${id}/lessons/js/14/continue`);
    assert.equal(r.status, 200);
    const after = await planOf(id, Date.now());
    assert.deepEqual(after.slice(0, 2).map((x) => x.lessonId), ['js/14', 'js/15'], 'тот же урок, потом следующий');
    // старый урок (занятие 3 дня назад) — нельзя
    const id2 = await setup(call);
    const old = Date.now() - 3 * 86_400_000;
    await back(id2);
    await db.run('INSERT INTO class_meetings (id, room_code, group_id, lesson_id, started_at, ended_at, last_teacher_at) VALUES (?, ?, ?, ?, ?, ?, ?)', ['mc2', 'RC2', id2, 'js/14', old, old + 80 * 60_000, old + 80 * 60_000]);
    const r2 = await call('POST', `/api/teacher/groups/${id2}/lessons/js/14/continue`);
    assert.equal(r2.status, 409); assert.match(r2.data.error, /2 дн/);
  } finally { server.close(); }
});
