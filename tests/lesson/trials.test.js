// Пробный урок и кабинет менеджера (23.11, docs/SCENARIOS.md «Пробный урок»): менеджер записывает человека на занятие группы →
// на уроке человек сканирует QR «Для гостей», вписывает имя и телефон → у менеджера «пришёл» с минутами; пришедший без записи —
// в «Пришли без записи». Менеджер ищет любого ученика и видит его карточку; в кабинет преподавателя и презентации — нет доступа.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import * as att from '../../server/services/attendance.js';
import { getDb } from '../../server/db.js';

function client(base) {
  let cookie = '';
  return async (method, path, body) => {
    const r = await fetch(base + path, { method, headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { cookie } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
    const set = r.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0];
    return { status: r.status, data: await r.json().catch(() => null) };
  };
}

test('Пробный урок: запись менеджером → гость по QR с телефоном → «пришёл»; без записи — отдельно; поиск и карточка ученика', async () => {
  const { call: owner, server } = await startServer();
  const base = `http://localhost:${server.address().port}`;
  const mgr = client(base);
  try {
    await owner('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await owner('POST', '/api/teacher/groups', { title: 'Пробная 15', students: 'Асанова Алина\nБеков Тимур', position: 'js/10' })).data;
    await owner('PUT', `/api/teacher/groups/${g.id}/schedule`, { schedule: [1, 2, 3, 4, 5, 6, 7].map((d) => ({ d, t: '19:00' })) });
    const acc = (await owner('POST', '/api/teacher/staff', { name: 'Айгерим', login: 'aigerim', role: 'manager' })).data;
    assert.ok(acc.password, 'пароль менеджера показан один раз');

    // менеджер входит своим логином; кабинет преподавателя и трансляции — закрыты
    assert.equal((await mgr('POST', '/api/teacher/login', { login: 'aigerim', password: acc.password })).status, 200);
    assert.equal((await mgr('GET', '/api/teacher/me')).data.user.role, 'manager');
    assert.equal((await mgr('GET', '/api/teacher/groups')).status, 403, 'группы преподавателя менеджеру не открываются');
    assert.equal((await mgr('POST', '/api/live/create', { lesson: 'js/10', group: g.id })).status, 403, 'урок менеджер не запускает');

    // занятия на неделю: каждый день у группы — пара с уроком
    const slots = (await mgr('GET', '/api/manager/slots')).data.filter((s) => s.groupId === g.id);
    assert.ok(slots.length >= 6, 'пары группы на неделю');
    assert.equal(slots[0].lessonId, 'js/10');
    assert.equal(slots[0].booked, 0);
    const s = slots[0];

    // проверки записи: имя, телефон, занятие из расписания
    assert.equal((await mgr('POST', '/api/manager/trials', { fullName: 'типо', phone: '0700123456', groupId: g.id, at: s.at })).data.field, 'fullName');
    assert.equal((await mgr('POST', '/api/manager/trials', { fullName: 'Сыдыков Айбек', phone: 'abc', groupId: g.id, at: s.at })).data.field, 'phone');
    assert.equal((await mgr('POST', '/api/manager/trials', { fullName: 'Сыдыков Айбек', phone: '0700123456', groupId: g.id, at: s.at + 1 })).data.field, 'slot');
    const t = (await mgr('POST', '/api/manager/trials', { fullName: 'сыдыков айбек', phone: '0700 123 456', groupId: g.id, at: s.at, note: '14 лет, из Instagram' })).data;
    assert.equal(t.fullName, 'Сыдыков Айбек');
    assert.equal(t.phone, '996700123456');
    assert.equal(t.state, 'wait');
    assert.equal(t.by, 'Айгерим');
    assert.equal((await mgr('POST', '/api/manager/trials', { fullName: 'Сыдыков Айбек', phone: '+996700123456', groupId: g.id, at: s.at })).status, 409, 'дважды на одно занятие — нет');
    assert.equal((await mgr('GET', '/api/manager/slots')).data.find((x) => x.groupId === g.id && x.at === s.at).booked, 1);

    // урок: преподаватель показывает QR «Для гостей»; менеджеру его не получить
    const code = (await owner('POST', '/api/live/create', { lesson: 'js/10', group: g.id })).data.code;
    const qr = (await owner('GET', `/api/live/${code}/guest-qr`)).data;
    assert.ok(qr.url.endsWith(`/js/10/?live=${code}&guest=1`) && qr.svg.startsWith('<svg'));
    assert.equal((await mgr('GET', `/api/live/${code}/guest-qr`)).status, 403);
    await owner('POST', `/api/live/${code}/go`, { state: { slide: 0 } });
    const m = await (await getDb()).get('SELECT * FROM class_meetings WHERE room_code = ?', [code]);
    // по QR телефон обязателен
    await assert.rejects(att.guest(code, { device: 'g1', name: 'Сыдыков Айбек', contact: '', qr: true }), (e) => e.field === 'contact');
    await att.guest(code, { device: 'g1', name: 'Сыдыков Айбек', contact: '+996 700 123 456', qr: true });
    await att.guest(code, { device: 'g2', name: 'Орлова Мира', contact: '0555 987 654', qr: true }); // пришла посмотреть без записи
    for (const d of ['g1', 'g2']) await att.beat(code, { device: d, visible: true }, '10.0.0.5', Number(m.started_at) + 1000);
    assert.equal((await owner('GET', `/api/live/${code}/guest-qr`)).data.guests, 2, 'преподаватель видит, сколько гостей подключилось');
    // занятие прошло в то время, на которое записан пробный
    const db = await getDb();
    await db.run("UPDATE class_meetings SET started_at = ?, last_teacher_at = ?, ended_at = ?, end_reason = 'stop' WHERE id = ?", [s.at, s.at + 80 * 60_000, s.at + 80 * 60_000, m.id]);
    await db.run('UPDATE attendance SET first_seen = ?, last_seen = ?, online_ms = ? WHERE meeting_id = ?', [s.at + 60_000, s.at + 70 * 60_000, 70 * 60_000, m.id]);

    const l = (await mgr('GET', '/api/manager/trials')).data;
    const mine = l.trials.find((x) => x.id === t.id);
    assert.equal(mine.state, 'came', 'пришёл — по телефону гостя');
    assert.equal(mine.visit.minutes, 70);
    assert.deepEqual(l.walkIns.map((w) => [w.name, w.phone, w.group]), [['Орлова Мира', '996555987654', 'Пробная 15']], 'без записи — с кем связаться');

    // перенести и отменить
    const moved = (await mgr('POST', `/api/manager/trials/${t.id}/move`, { groupId: g.id, at: slots[1].at })).data;
    assert.equal(moved.at, slots[1].at); assert.equal(moved.state, 'wait');
    await mgr('POST', `/api/manager/trials/${t.id}/cancel`, {});
    assert.equal((await mgr('GET', '/api/manager/trials')).data.trials.find((x) => x.id === t.id).state, 'cancelled');
    assert.equal((await mgr('POST', '/api/manager/trials/nope/cancel', {})).status, 404);

    // поиск: все ученики (и записанные на пробный) — и карточка ученика
    await db.run("UPDATE students SET phone = '996700111222', parent_name = 'Асанова Гульнара', parent_phone = '996700333444' WHERE id = ?", [g.students[0].id]);
    const ppl = (await mgr('GET', '/api/manager/people')).data;
    const pg = ppl.groups.find((x) => x.id === g.id);
    assert.deepEqual(pg.students.map((x) => x.fullName), ['Асанова Алина', 'Беков Тимур']);
    assert.ok(!JSON.stringify(ppl).includes(g.students[0].pin), 'коды учеников менеджеру не нужны');
    const card = (await mgr('GET', `/api/manager/students/${g.students[0].id}`)).data;
    assert.equal(card.student.fullName, 'Асанова Алина');
    assert.equal(card.student.parentName, 'Асанова Гульнара');
    assert.equal(card.group.title, 'Пробная 15');
    assert.equal(card.attendance.absent, 1, 'на прошедшем занятии её не было');
    assert.ok(card.next && card.next.title, 'следующее занятие');
    assert.ok(!JSON.stringify(card).includes(g.students[0].pin));
    assert.equal((await mgr('GET', '/api/manager/students/nope')).status, 404);

    // учитель в кабинет менеджера не попадает
    const tch = (await owner('POST', '/api/teacher/staff', { name: 'Учитель', login: 'teach1', role: 'teacher' })).data;
    const tc = client(base);
    await tc('POST', '/api/teacher/login', { login: 'teach1', password: tch.password });
    assert.equal((await tc('GET', '/api/manager/trials')).status, 403);
    assert.equal((await owner('GET', '/api/manager/trials')).status, 200, 'владелец видит пробные');
  } finally { server.close(); }
});
