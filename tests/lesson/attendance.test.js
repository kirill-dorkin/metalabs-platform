// Посещаемость без отметок: преподаватель ведёт урок по ссылке группы → ученики присылают «я здесь» →
// в классе (та же сеть, что пульт) / онлайн (минуты), опоздал, ушёл раньше, отпросился, не был.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import * as att from '../../server/services/attendance.js';

const MIN = 60_000;

test('посещаемость: всё само — в классе, онлайн, частично, опоздал, отпросился, не был', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: '16 группа', roster: 'Асанова Алина\nБеков Тимур\nИванова Айпери\nКасымов Эрлан\nОморова Бермет' })).data;
    const code = (await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id })).data.code;

    // ученик видит список группы; до начала урока «я здесь» не считается
    assert.equal((await call('GET', `/api/live/${code}/who`)).data.group.students.length, 5);
    const sid = Object.fromEntries(g.students.map((s) => [s.lastName, s.id]));
    // Асанова учится онлайн (живёт в другой стране) — онлайн для неё обычное занятие
    await call('PATCH', `/api/teacher/students/${sid['Асанова']}`, { mode: 'online' });
    let r = await call('POST', `/api/live/${code}/beat`, { name: 'Беков Тимур', device: 'd1', visible: true });
    assert.equal(r.data.tracking, false, 'урок не начался');
    assert.equal((await call('POST', `/api/live/${code}/beat`, { name: 'Чужой Человек' })).status, 400, 'не из списка');

    // Оморова заранее отпросилась
    assert.equal((await call('POST', `/api/live/${code}/excuse`, { name: 'оморова бермет', reason: 'у врача' })).status, 200);

    // преподаватель начинает трансляцию из класса (сеть 10.0.0.1) — занятие началось
    assert.equal((await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } }, { 'x-real-ip': '10.0.0.1' })).status, 200);
    const t0 = Date.now();
    const beat = (name, ip, at, visible = true) => att.beat(code, { name, device: 'd-' + name, visible }, ip, at);
    // Беков — в классе (та же сеть), отметился с телефона один раз
    assert.equal((await beat('Беков Тимур', '10.0.0.1', t0 + 1000)).place, 'class');
    // Асанова — онлайн весь урок (80 мин), вкладка видна половину времени
    for (let t = 0; t <= 80 * MIN; t += 30_000) await beat('Асанова Алина', '93.1.1.1', t0 + t, (t / 30_000) % 2 === 0);
    // Иванова — онлайн, пришла на 20-й минуте и ушла на 40-й
    for (let t = 20 * MIN; t <= 40 * MIN; t += 30_000) await beat('Иванова Айпери', '77.2.2.2', t0 + t);
    await att.teacherStop(code, t0 + 80 * MIN);

    // страница урока: занятие группы
    const [m] = (await call('GET', `/api/teacher/lessons/js/14/attendance?group=${g.id}`)).data;
    const by = Object.fromEntries(m.students.map((s) => [s.name, s]));
    assert.equal(by['Беков Тимур'].status, 'present');
    assert.equal(by['Беков Тимур'].place, 'class');
    assert.equal(by['Асанова Алина'].status, 'present');
    assert.equal(by['Асанова Алина'].place, 'online');
    assert.equal(by['Асанова Алина'].minutes, 80);
    assert.equal(by['Асанова Алина'].instead, false, 'онлайн-ученица — не исключение');
    assert.equal(by['Иванова Айпери'].instead, true, 'очная — онлайн вместо очного');
    assert.ok(by['Асанова Алина'].watched >= 45 && by['Асанова Алина'].watched <= 55, 'смотрела ~половину: ' + by['Асанова Алина'].watched);
    assert.equal(by['Иванова Айпери'].status, 'partial');
    assert.equal(by['Иванова Айпери'].minutes, 20);
    assert.equal(by['Иванова Айпери'].late, true);
    assert.equal(by['Иванова Айпери'].lateMin, 20);
    assert.equal(by['Иванова Айпери'].left, true, 'ушла раньше');
    assert.equal(by['Оморова Бермет'].status, 'excused');
    assert.equal(by['Оморова Бермет'].reason, 'у врача');
    assert.equal(by['Касымов Эрлан'].status, 'absent');
    assert.deepEqual(m.totals, { roster: 5, here: 3, inClass: 1, online: 2, instead: 1, excused: 1, absent: 1, late: 1 });
    assert.equal(m.live, false);
    assert.equal(m.minutes, 80);

    // журнал группы: столбец занятия и процент посещаемости (отпросился — не в счёт)
    const a = (await call('GET', `/api/teacher/groups/${g.id}`)).data.attendance;
    assert.equal(a.meetings.length, 1);
    const k = (last) => 's:' + sid[last];
    assert.equal(a.meetings[0].cells[k('Касымов')].status, 'absent');
    assert.equal(a.perStudent[k('Оморова')].percent, null, 'только уважительные — процента нет');
    assert.equal(a.perStudent[k('Иванова')].percent, 50, 'частично — половина');
    assert.equal(a.perStudent[k('Касымов')].streak, 1);

    // после конца занятия «я здесь» не считается; новая трансляция — новое занятие
    assert.equal((await beat('Касымов Эрлан', '1.1.1.1', t0 + 90 * MIN)).tracking, false);
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } }, { 'x-real-ip': '10.0.0.1' });
    assert.equal((await call('GET', `/api/teacher/lessons/js/14/attendance?group=${g.id}`)).data.length, 2);
  } finally { server.close(); }
});

test('посещаемость: статус считается по порогам — онлайн 75% урока, опоздание 10 минут', () => {
  const m = { started_at: 0, ended_at: 80 * MIN };
  const row = (first, last, ms, cls = 0) => ({ first_seen: first, last_seen: last, online_ms: ms, visible_ms: ms, gaps: 0, class_beats: cls, online_beats: cls ? 0 : 5 });
  assert.equal(att.statusOf(row(0, 80 * MIN, 60 * MIN), m, null).status, 'present', '75%');
  assert.equal(att.statusOf(row(0, 80 * MIN, 59 * MIN), m, null).status, 'partial');
  assert.equal(att.statusOf(row(9 * MIN, 80 * MIN, 70 * MIN), m, null).late, false);
  assert.equal(att.statusOf(row(11 * MIN, 80 * MIN, 69 * MIN), m, null).late, true);
  assert.equal(att.statusOf(row(0, 0, 0, 1), m, null).status, 'present', 'в классе — отметился, и всё');
  assert.equal(att.statusOf(null, m, { reason: 'болеет' }).status, 'excused');
  assert.equal(att.statusOf(null, m, null).status, 'absent');
});
