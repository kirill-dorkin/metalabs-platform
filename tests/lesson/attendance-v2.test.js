// Посещаемость v2 (SPEC.md, модуль 14): код класса с ноутбука, сеть класса как второй признак, вторая отметка,
// опоздание от начала пары по расписанию, «нет данных» вместо «не был», ручная отметка-исключение, страница ученика.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import * as att from '../../server/services/attendance.js';
import { getDb } from '../../server/db.js';

const MIN = 60_000;

async function setup(call, title) {
  await call('POST', '/api/teacher/login', { password: 'secret' });
  const g = (await call('POST', '/api/teacher/groups', { title, students: 'Асанова Алина\nБеков Тимур\nИванова Айпери\nКасымов Эрлан', position: 'js/14' })).data;
  const code = (await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id })).data.code;
  const st = Object.fromEntries(g.students.map((s) => [s.lastName, s]));
  return { g, code, st };
}
const cell = (a, s) => a.meetings.at(-1).cells['s:' + s.id];

test('посещаемость v2: код класса с ноутбука, другая сеть — спорно, подобрать код нельзя', async () => {
  const { call, server } = await startServer();
  try {
    const { g, code, st } = await setup(call, 'Посещ А');
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } }, { 'x-real-ip': '10.0.0.1' });
    // у преподавателя на экране: QR и код класса из 4 цифр
    const qr = (await call('GET', `/api/live/${code}/checkin-qr`, undefined, { 'x-real-ip': '10.0.0.1' })).data;
    assert.match(qr.classCode, /^\d{4}$/);
    // Асанова — ноутбук в классе: вписала код (устройство привязано кодом ученика)
    let r = await call('POST', `/api/live/${code}/checkin`, { cc: qr.classCode, device: 'lap-as', pin: st['Асанова'].pin }, { 'x-real-ip': '10.0.0.1' });
    assert.equal(r.status, 200); assert.equal(r.data.name, 'Асанова Алина');
    // Беков — дома, код ему переслали: принят, но из другой сети — спорно
    r = await call('POST', `/api/live/${code}/checkin`, { cc: qr.classCode, device: 'ph-bek', pin: st['Беков'].pin }, { 'x-real-ip': '93.1.1.1' });
    assert.equal(r.status, 200);
    // Иванова подбирает код: после 5 неверных — стоп, даже верный не принимается
    for (let k = 0; k < 5; k++) {
      const bad = String((Number(qr.classCode) + 1 + k) % 10000).padStart(4, '0');
      assert.equal((await call('POST', `/api/live/${code}/checkin`, { cc: bad, device: 'ph-iv', pin: st['Иванова'].pin }, { 'x-real-ip': '10.0.0.7' })).status, 400);
    }
    assert.equal((await call('POST', `/api/live/${code}/checkin`, { cc: qr.classCode, device: 'ph-iv', pin: st['Иванова'].pin }, { 'x-real-ip': '10.0.0.7' })).status, 429);

    const j = (await call('GET', `/api/teacher/groups/${g.id}`)).data.attendance;
    const as = cell(j, st['Асанова']), bek = cell(j, st['Беков']);
    assert.equal(as.place, 'class'); assert.equal(as.way, 'code'); assert.deepEqual(as.flags, []);
    assert.ok(as.evidence.some((e) => /^код класса \d\d:\d\d, сеть класса$/.test(e)), as.evidence.join(' | '));
    assert.equal(bek.place, 'class'); assert.deepEqual(bek.flags, ['net']);
    assert.ok(bek.evidence.some((e) => /другая сеть/.test(e)));
    assert.equal(j.meetings.at(-1).disputed, 1, 'одно спорное — на разбор преподавателю');
  } finally { server.close(); }
});

test('посещаемость v2: вторая отметка — «ушёл раньше»; опоздание от начала пары по расписанию; «нет данных»', async () => {
  const { call, server } = await startServer();
  try {
    const { g, code, st } = await setup(call, 'Посещ Б');
    // расписание: каждый день в начале текущего часа (по местному времени)
    const now = Date.now();
    const hh = new Date(now).toLocaleTimeString('ru-RU', { hour: '2-digit', timeZone: process.env.APP_TZ || 'Asia/Bishkek' });
    const sched = [1, 2, 3, 4, 5, 6, 7].map((d) => ({ d, t: hh + ':00' }));
    assert.equal((await call('PUT', `/api/teacher/groups/${g.id}/schedule`, { schedule: [{ d: 8, t: '18:00' }] })).status, 400);
    assert.equal((await call('PUT', `/api/teacher/groups/${g.id}/schedule`, { schedule: sched })).status, 200);
    const pairStart = att.scheduledStart(sched, now);
    assert.ok(pairStart && Math.abs(pairStart - now) <= 60 * MIN);

    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } }, { 'x-real-ip': '10.0.0.1' });
    const db = await getDb();
    const m = await db.get('SELECT * FROM class_meetings WHERE room_code = ?', [code]);
    const t0 = Number(m.started_at);
    const tok = (at) => att.classCode(code, Math.floor(at / att.QR_STEP_MS));
    // Асанова и Беков отметились в начале; Касымов — на 25-й минуте пары (опоздал от начала по расписанию)
    await att.checkin(code, { cc: tok(t0), device: 'a', pin: st['Асанова'].pin }, '10.0.0.1', t0);
    await att.checkin(code, { cc: tok(t0), device: 'b', pin: st['Беков'].pin }, '10.0.0.1', t0);
    const late = Math.max(t0, pairStart) + 25 * MIN;
    for (let t = t0 + MIN; t <= late + 40 * MIN; t += MIN) await att.teacherSeen(code, '10.0.0.1', t);
    await att.checkin(code, { cc: tok(late), device: 'k', pin: st['Касымов'].pin }, '10.0.0.1', late);
    // вторая отметка через 35 минут после начала: Асанова отметилась, Беков — нет (ушёл)
    const c2 = late + 10 * MIN;
    assert.equal((await att.startCheck2(code, c2)).ok, true);
    await att.checkin(code, { cc: tok(c2 + 20_000), device: 'a', pin: st['Асанова'].pin }, '10.0.0.1', c2 + 20_000);
    await att.checkin(code, { cc: tok(c2 + 30_000), device: 'k', pin: st['Касымов'].pin }, '10.0.0.1', c2 + 30_000);
    await att.teacherStop(code, late + 40 * MIN);

    const j = (await call('GET', `/api/teacher/groups/${g.id}`)).data.attendance;
    const mt = j.meetings.at(-1);
    assert.equal(mt.scheduledAt, pairStart);
    assert.equal(cell(j, st['Асанова']).left, false);
    assert.equal(cell(j, st['Беков']).left, true, 'отметился в начале, не во второй раз — ушёл раньше');
    assert.ok(cell(j, st['Беков']).evidence.some((e) => /во второй раз не отметился/.test(e)));
    const k = cell(j, st['Касымов']);
    assert.equal(k.late, true);
    assert.equal(k.lateMin, Math.round((late - Math.max(pairStart, t0)) / MIN), 'опоздание — от более позднего: начала пары или начала трансляции');
    // пары по расписанию за прошлые дни без трансляции — «нет данных», а не «не был»
    assert.ok(Array.isArray(j.nodata));

    // ручная отметка-исключение: Иванова была в классе без телефона — с причиной; без причины нельзя
    assert.equal((await call('POST', `/api/teacher/meetings/${mt.id}/mark`, { studentId: st['Иванова'].id, status: 'class' })).status, 400);
    assert.equal((await call('POST', `/api/teacher/meetings/${mt.id}/mark`, { studentId: st['Иванова'].id, status: 'class', reason: 'была, сел телефон' })).status, 200);
    const j2 = (await call('GET', `/api/teacher/groups/${g.id}`)).data.attendance;
    const iv = cell(j2, st['Иванова']);
    assert.equal(iv.status, 'present'); assert.equal(iv.place, 'class'); assert.equal(iv.manual, true);
    assert.ok(iv.evidence[0].includes('сел телефон'));

    // страница ученика: занятия с объяснением, уроки, внимание
    const rep = (await call('GET', `/api/teacher/students/${st['Беков'].id}/report`)).data;
    assert.equal(rep.student.fullName, 'Беков Тимур');
    const bm = rep.attendance.meetings.find((x) => x.id === mt.id);
    assert.equal(bm.cell.left, true);
    assert.equal(bm.name, 'JavaScript #14');
  } finally { server.close(); }
});
