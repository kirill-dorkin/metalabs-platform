// Доп. занятие ученику (24.12, Кирилл: «Сделать назначение доп. занятий через менеджера ученику и его подтверждение так же через менеджера»).
// docs/SCENARIOS.md «Доп. занятие»: менеджер назначает, ученик и преподаватель видят, менеджер отмечает, чем кончилось.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import { getDb } from '../../server/db.js';
import * as staff from '../../server/services/staff.js';

const DAY = 86_400_000;
const EVERY_DAY = (t) => [1, 2, 3, 4, 5, 6, 7].map((d) => ({ d, t }));
const dayAfter = (n) => new Date(Date.now() + n * DAY + 6 * 3600_000).toISOString().slice(0, 10); // дата по Бишкеку

test('менеджер назначает доп. занятие: проверка занятости, ученик и преподаватель видят, менеджер отмечает', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const a = await staff.create({ name: 'Азамат Учитель', login: 'ex-azamat', role: 'teacher' });
    const c = await staff.create({ name: 'Чынара Учитель', login: 'ex-chynara', role: 'teacher' });
    const m = await staff.create({ name: 'Мээрим Менеджер', login: 'ex-meerim', role: 'manager' });
    // две группы каждый день в 12:00: обе аудитории заняты с 12:00 до 13:30
    const ga = (await call('POST', '/api/teacher/groups', { title: 'Доп-А', position: 'js/14', students: 'Асанова Алина' })).data;
    const gb = (await call('POST', '/api/teacher/groups', { title: 'Доп-Б', position: 'js/14', students: 'Беков Тимур' })).data;
    for (const g of [ga, gb]) assert.equal((await call('PUT', `/api/teacher/groups/${g.id}/schedule`, { schedule: EVERY_DAY('12:00') })).status, 200);
    assert.equal((await call('PUT', `/api/teacher/groups/${ga.id}/teacher`, { teacherId: a.id })).status, 200);
    const sid = ga.students[0].id;
    const token = (await call('POST', `/api/teacher/students/${sid}/report-link`, {})).data.token;
    const as = async (u) => { await call('POST', '/api/teacher/logout'); assert.equal((await call('POST', '/api/teacher/login', { login: u.login, password: u.password })).status, 200); };

    await as({ ...c, login: 'ex-chynara' });
    assert.equal((await call('POST', `/api/manager/students/${sid}/extra`, { date: dayAfter(2), time: '15:00', teacherId: c.id, place: 'room', topic: 'Циклы' })).status, 403, 'учитель сам не назначает');

    await as({ ...m, login: 'ex-meerim' });
    const before = (await call('GET', `/api/manager/students/${sid}`)).data;
    assert.ok(before.extra.teachers.some((t) => t.id === c.id), 'в форме есть преподаватели');
    const base = { date: dayAfter(2), teacherId: c.id, place: 'room', topic: 'Циклы и массивы', note: 'Пропустил две недели' };
    const add = (b) => call('POST', `/api/manager/students/${sid}/extra`, { ...base, ...b });
    assert.equal((await add({ topic: '' })).status, 400, 'без темы нельзя');
    assert.equal((await add({ date: dayAfter(-2), time: '15:00' })).status, 400, 'в прошлом нельзя');
    let r = await add({ time: '12:30', teacherId: a.id });
    assert.equal(r.status, 409); assert.match(r.data.error, /ведёт группу «Доп-А»/, 'Азамат в это время ведёт свою группу');
    r = await add({ time: '12:30' });
    assert.equal(r.status, 409); assert.match(r.data.error, /обе аудитории заняты/, 'две группы заняли обе аудитории');
    r = await add({ time: '12:30', place: 'online' });
    assert.equal(r.status, 409); assert.match(r.data.error, /у ученика занятие его группы/, 'онлайн аудитория не нужна, но ученик в это время на своём уроке (27.12)');
    assert.equal((await add({ time: '13:30', place: 'online' })).status, 200);
    assert.equal((await add({ time: '14:00' })).status, 409, 'у Чынары уже доп. занятие в 13:30, час не кончился');
    r = await add({ time: '15:00' });
    assert.equal(r.status, 200);
    const id = r.data.id;

    // ученик видит у себя: когда, где, с кем
    const cab = (await call('GET', `/api/me/${token}/cabinet`, undefined, { cookie: '' })).data;
    assert.equal(cab.extra.length, 2);
    assert.deepEqual({ ...cab.extra[1], at: 0 }, { at: 0, minutes: 60, teacher: 'Чынара Учитель', place: 'room', topic: 'Циклы и массивы' });

    // преподаватель видит у себя и получил уведомление
    await as({ ...c, login: 'ex-chynara' });
    const mine = (await call('GET', '/api/teacher/extra')).data.list;
    assert.deepEqual(mine.map((x) => x.student), ['Асанова Алина', 'Асанова Алина']);
    assert.ok((await call('GET', '/api/teacher/notices')).data.items.some((x) => x.kind === 'extra' && /Асанова Алина/.test(x.text)), 'колокольчик');
    await as({ ...a, login: 'ex-azamat' });
    assert.equal((await call('GET', '/api/teacher/extra')).data.list.length, 0, 'чужие доп. занятия учитель не видит');

    // подтверждение тоже через менеджера
    await as({ ...m, login: 'ex-meerim' });
    assert.equal((await call('POST', `/api/manager/extra/${id}`, { status: 'done' })).status, 400, '«Прошло» до начала нельзя');
    r = await call('POST', `/api/manager/extra/${id}`, { status: 'moved', date: dayAfter(3), time: '16:00' });
    assert.equal(r.status, 200);
    assert.equal((await call('POST', `/api/manager/extra/${id}`, { status: 'cancelled' })).status, 409, 'отмеченное второй раз не отмечается');
    const moved = r.data.next.id;
    await (await getDb()).run('UPDATE extra_lessons SET at = ? WHERE id = ?', [Date.now() - 2 * 3600_000, moved]); // занятие прошло
    assert.equal((await call('POST', `/api/manager/extra/${moved}`, { status: 'absent' })).status, 200);
    const online = (await call('GET', `/api/manager/students/${sid}`)).data.extra.list.find((x) => x.place === 'online');
    assert.equal((await call('POST', `/api/manager/extra/${online.id}`, { status: 'cancelled' })).status, 200);

    const card = (await call('GET', `/api/manager/students/${sid}`)).data;
    assert.deepEqual(card.extra.list.map((x) => x.status).sort(), ['absent', 'cancelled', 'moved']);
    assert.ok(card.extra.list.find((x) => x.status === 'moved').movedTo, 'у переноса видно новое время');
    assert.deepEqual(card.attendance, before.attendance, 'посещаемость группы доп. занятия не трогают');
    assert.equal((await call('GET', `/api/me/${token}/cabinet`, undefined, { cookie: '' })).data.extra.length, 0, 'отмеченные у ученика не висят');
  } finally { server.close(); }
});
