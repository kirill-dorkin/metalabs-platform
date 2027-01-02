// Посещаемость без отметок: преподаватель ведёт урок по ссылке группы → ученики (код ученика один раз на устройстве)
// присылают «я здесь» → в классе / онлайн, минуты, опоздал, ушёл раньше, отпросился, не был.
// Плюс: занятие не «растёт», если пульт закрыли; пауза не в счёт; смена ФИО не ломает отметки; IPv6; пороги из настроек; QR.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import * as att from '../../server/services/attendance.js';

const MIN = 60_000;

async function setup(call, title, students) {
  await call('POST', '/api/teacher/login', { password: 'secret' });
  const g = (await call('POST', '/api/teacher/groups', { title, students, position: 'js/14' })).data;
  const code = (await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id })).data.code;
  const st = Object.fromEntries(g.students.map((s) => [s.lastName, s]));
  return { g, code, st };
}

test('посещаемость: в классе, онлайн, частично, опоздал, ушёл раньше, отпросился, не был — по коду ученика', async () => {
  const { call, server } = await startServer();
  try {
    const { g, code, st } = await setup(call, '16 группа', 'Асанова Алина\nБеков Тимур\nИванова Айпери\nКасымов Эрлан\nОморова Бермет');
    // ученику — только название группы и «нужен код», без ФИО одноклассников
    assert.deepEqual((await call('GET', `/api/live/${code}/who?device=d-x`)).data, { group: { title: '16 группа', needCode: true }, me: null });
    let r = await call('POST', `/api/live/${code}/beat`, { device: 'd-bek', pin: st['Беков'].pin, visible: true });
    assert.equal(r.data.tracking, false, 'урок не начался — но устройство уже привязано');
    assert.equal(r.data.name, 'Беков Тимур');
    assert.deepEqual((await call('GET', `/api/live/${code}/who?device=d-bek`)).data.me, { name: 'Беков Тимур' });
    assert.equal((await call('POST', `/api/live/${code}/beat`, { device: 'd-new' })).status, 401, 'новое устройство без кода');
    // Асанова учится онлайн (живёт в другой стране)
    await call('PATCH', `/api/teacher/students/${st['Асанова'].id}`, { mode: 'online' });
    // Оморова заранее отпросилась
    assert.equal((await call('POST', `/api/live/${code}/excuse`, { device: 'd-om', pin: st['Оморова'].pin, reason: 'у врача' })).status, 200);

    // преподаватель начинает трансляцию из класса — занятие началось
    assert.equal((await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } }, { 'x-real-ip': '10.0.0.1' })).status, 200);
    const t0 = Date.now();
    const pins = { 'd-as': st['Асанова'].pin, 'd-iv': st['Иванова'].pin };
    const beat = (device, ip, at, visible = true) => att.beat(code, { device, pin: pins[device], visible }, ip, at);
    const teacher = (at) => att.teacherSeen(code, '10.0.0.1', at); // пульт: слайды и сигнал раз в минуту
    assert.equal((await beat('d-bek', '10.0.0.1', t0 + 1000)).place, 'class');
    for (let t = 0; t <= 80 * MIN; t += 30_000) {
      if (t % MIN === 0) await teacher(t0 + t);
      await beat('d-as', '93.1.1.1', t0 + t, (t / 30_000) % 2 === 0);
      if (t >= 20 * MIN && t <= 40 * MIN) await beat('d-iv', '77.2.2.2', t0 + t);
    }
    await att.teacherStop(code, t0 + 80 * MIN);

    const [m] = (await call('GET', `/api/teacher/lessons/js/14/attendance?group=${g.id}`)).data;
    const by = Object.fromEntries(m.students.map((s) => [s.name, s]));
    assert.deepEqual([by['Беков Тимур'].status, by['Беков Тимур'].place, by['Беков Тимур'].left], ['present', 'class', false], 'в классе — не «ушёл раньше», хотя телефон замолчал');
    assert.deepEqual([by['Асанова Алина'].status, by['Асанова Алина'].place, by['Асанова Алина'].minutes, by['Асанова Алина'].instead], ['present', 'online', 80, false]);
    assert.ok(by['Асанова Алина'].watched >= 45 && by['Асанова Алина'].watched <= 55);
    assert.deepEqual([by['Иванова Айпери'].status, by['Иванова Айпери'].minutes, by['Иванова Айпери'].lateMin, by['Иванова Айпери'].left, by['Иванова Айпери'].instead], ['partial', 20, 20, true, true]);
    assert.deepEqual([by['Оморова Бермет'].status, by['Оморова Бермет'].reason], ['excused', 'у врача']);
    assert.equal(by['Касымов Эрлан'].status, 'absent');
    assert.deepEqual(m.totals, { roster: 5, here: 3, inClass: 1, online: 2, instead: 1, excused: 1, absent: 1, late: 1 });
    assert.deepEqual([m.live, m.minutes], [false, 80]);

    // журнал группы: процент посещаемости (отпросился — не в счёт), пропуски подряд
    const a = (await call('GET', `/api/teacher/groups/${g.id}`)).data.attendance;
    const k = (last) => 's:' + st[last].id;
    assert.equal(a.meetings[0].cells[k('Касымов')].status, 'absent');
    assert.equal(a.perStudent[k('Оморова')].percent, null);
    assert.equal(a.perStudent[k('Иванова')].percent, 50);
    assert.equal(a.perStudent[k('Касымов')].streak, 1);

    // пороги из настроек: «был» — от 20% — и Иванова уже «был»
    assert.equal((await call('PUT', '/api/teacher/settings/attendance', { presentPercent: 20, lateMin: 30 })).status, 200);
    const [m2] = (await call('GET', `/api/teacher/lessons/js/14/attendance?group=${g.id}`)).data;
    const iv = m2.students.find((s) => s.name === 'Иванова Айпери');
    assert.deepEqual([iv.status, iv.late], ['present', false]);
    assert.equal((await call('PUT', '/api/teacher/settings/attendance', { presentPercent: 5 })).status, 400, 'меньше 10% — нельзя');
    await call('PUT', '/api/teacher/settings/attendance', { presentPercent: 75, lateMin: 10 });
  } finally { server.close(); }
});

test('посещаемость: пульт закрыли без «Завершить» — занятие заканчивается в момент последнего действия, вернулся — продолжается', async () => {
  const { call, server } = await startServer();
  try {
    const { g, code, st } = await setup(call, '15 группа', 'Асанова Алина\nБеков Тимур');
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } }, { 'x-real-ip': '10.0.0.1' });
    const t0 = Date.now();
    const pin = st['Асанова'].pin;
    for (let t = 0; t <= 60 * MIN; t += 30_000) {
      if (t % MIN === 0) await att.teacherSeen(code, '10.0.0.1', t0 + t);
      await att.beat(code, { device: 'd-as', pin, visible: true }, '93.1.1.1', t0 + t);
    }
    // вкладку пульта закрыли: через два и через четыре часа итог одинаковый — занятие 60 минут, Асанова «была»
    for (const at of [t0 + 2 * 60 * MIN, t0 + 4 * 60 * MIN]) {
      const m = (await att.lessonMeetings('js/14', g.id, at))[0];
      assert.equal(m.live, false);
      assert.equal(m.minutes, 60);
      assert.equal(m.students.find((s) => s.name === 'Асанова Алина').status, 'present', 'не «частично» задним числом');
    }
    // «я здесь» после того, как пульт замолчал больше 5 минут, — не засчитывается
    assert.equal((await att.beat(code, { device: 'd-as', visible: true }, '93.1.1.1', t0 + 70 * MIN)).tracking, false);
    // ученику не «урок скоро начнётся»: учитель пропал посреди урока, через час урок считается законченным (02.01)
    assert.equal((await att.beat(code, { device: 'd-as', visible: true }, '93.1.1.1', t0 + 70 * MIN)).halt, 'paused');
    assert.equal((await att.beat(code, { device: 'd-as', visible: true }, '93.1.1.1', t0 + 125 * MIN)).halt, 'over');

    // второй урок: ноутбук уснул на 20 минут и проснулся — то же занятие, пауза в длительность не идёт
    const g2 = (await call('POST', '/api/teacher/groups', { title: '15Б', students: 'Ким Виктор', position: 'js/14' })).data;
    const code2 = (await call('POST', '/api/live/create', { lesson: 'js/14', group: g2.id })).data.code;
    const t1 = t0 + 5 * 60 * MIN;
    await att.teacherStart(code2, '10.0.0.1', t1);
    for (let t = 1; t <= 80; t++) if (t <= 30 || t >= 50) await att.teacherSeen(code2, '10.0.0.1', t1 + t * MIN); // с 30-й по 50-ю минуту пульт молчал
    await att.teacherStop(code2, t1 + 80 * MIN);
    const list = await att.lessonMeetings('js/14', g2.id, t1 + 81 * MIN);
    assert.equal(list.length, 1, 'одно занятие, а не два');
    assert.equal(list[0].minutes, 60, '80 минут минус 20 минут паузы');
  } finally { server.close(); }
});

test('посещаемость: исправили ФИО посреди урока — та же строка; IPv6 — по сети /64; несколько адресов пульта', async () => {
  const { call, server } = await startServer();
  try {
    const { g, code, st } = await setup(call, '17 группа', 'Ким Виктор\nЛи Анна');
    await att.excuse(code, { device: 'd-li', pin: st['Ли'].pin, reason: 'болеет' }, null);
    await call('PATCH', `/api/teacher/students/${st['Ли'].id}`, { lastName: 'Пак' }); // фамилия изменилась
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } }, { 'x-real-ip': '2a02:6b8:10:20::1' });
    await att.teacherSeen(code, '85.1.1.1'); // пульт сменил сеть (две точки доступа в школе)
    const t0 = Date.now();
    await att.beat(code, { device: 'd-kim', pin: st['Ким'].pin }, '2a02:6b8:10:20:aaaa:bbbb:cccc:dddd', t0);
    await call('PATCH', `/api/teacher/students/${st['Ким'].id}`, { middleName: 'Олегович' });
    await att.beat(code, { device: 'd-kim' }, '85.1.1.1', t0 + 30_000);
    const [m] = (await call('GET', `/api/teacher/lessons/js/14/attendance?group=${g.id}`)).data;
    assert.equal(m.students.length, 2, 'без дублей после смены ФИО');
    const kim = m.students.find((s) => s.name === 'Ким Виктор Олегович');
    assert.equal(kim.place, 'class', 'IPv6 той же сети /64 и вторая сеть пульта — в классе');
    assert.equal(kim.minutes, 1, 'минуты — в той же строке');
    assert.equal(m.students.find((s) => s.name === 'Пак Анна').status, 'excused', '«отпросилась» — к ученице, а не к старой фамилии');
    assert.equal(att.netOf('2a02:6b8:10:20::1'), att.netOf('2a02:6b8:10:20:ffff::9'));
    assert.notEqual(att.netOf('2a02:6b8:10:21::1'), att.netOf('2a02:6b8:10:20::1'));
  } finally { server.close(); }
});

test('посещаемость: статус по порогам — онлайн 75% урока, опоздание 10 минут', () => {
  const m = { started_at: 0, ended_at: 80 * MIN, last_teacher_at: 80 * MIN, paused_ms: 0 };
  const row = (first, last, ms, cls = 0) => ({ first_seen: first, last_seen: last, online_ms: ms, visible_ms: ms, gaps: 0, class_beats: cls, online_beats: cls ? 0 : 5 });
  assert.equal(att.statusOf(row(0, 80 * MIN, 60 * MIN), m, null).status, 'present', '75%');
  assert.equal(att.statusOf(row(0, 80 * MIN, 59 * MIN), m, null).status, 'partial');
  assert.equal(att.statusOf(row(9 * MIN, 80 * MIN, 70 * MIN), m, null).late, false);
  assert.equal(att.statusOf(row(11 * MIN, 80 * MIN, 69 * MIN), m, null).late, true);
  assert.equal(att.statusOf(row(0, 0, 0, 1), m, null).status, 'present', 'в классе — отметился, и всё');
  assert.equal(att.statusOf(null, m, { reason: 'болеет' }).status, 'excused');
  assert.equal(att.statusOf(null, m, null).status, 'absent');
});

test('QR «в классе»: только у преподавателя, код живёт минуту, один телефон — один ученик', async () => {
  const { call, server } = await startServer();
  try {
    const { g, code, st } = await setup(call, '15 группа QR', 'Асанова Алина\nБеков Тимур\nКим Виктор');
    assert.equal((await call('GET', `/api/live/${code}/checkin-qr`)).status, 409, 'занятие ещё не началось');
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } }, { 'x-real-ip': '10.0.0.1' });
    const qr = (await call('GET', `/api/live/${code}/checkin-qr`)).data;
    assert.match(qr.svg, /^<svg/);
    assert.deepEqual([qr.checked, qr.expected], [0, 3]);
    const t = new URL(qr.url).searchParams.get('t');

    const stud = await startServer();
    try {
      assert.equal((await stud.call('GET', `/api/live/${code}/checkin-qr`)).status, 401, 'QR — только преподавателю');
      // Беков в классе на мобильном интернете — QR всё равно «в классе»
      let r = await stud.call('POST', `/api/live/${code}/checkin`, { pin: st['Беков'].pin, t, device: 'phone-1' }, { 'x-real-ip': '85.1.1.1' });
      assert.equal(r.status, 200, JSON.stringify(r.data));
      assert.equal(r.data.name, 'Беков Тимур');
      // тем же телефоном отметить друга нельзя
      r = await stud.call('POST', `/api/live/${code}/checkin`, { pin: st['Ким'].pin, t, device: 'phone-1' });
      assert.equal(r.status, 409);
      assert.equal((await stud.call('POST', `/api/live/${code}/checkin`, { pin: st['Ким'].pin, t: 'xxxxxxxxxxxx', device: 'phone-2' })).status, 410);
      // «не вы?» — отвязать телефон, дальше снова по коду
      assert.equal((await stud.call('POST', `/api/live/${code}/forget`, { device: 'phone-1' })).status, 200);
      assert.equal((await stud.call('GET', `/api/live/${code}/who?device=phone-1`)).data.me, null);
      // 26.12 (журнал сайта 19.12): весь класс с одного адреса школы — 15 «не вы?» за минуту на компьютерах класса не упираются в предел
      for (let i = 0; i < 15; i++) assert.equal((await stud.call('POST', `/api/live/${code}/forget`, { device: 'pc-' + i }, { 'x-real-ip': '10.9.9.9' })).status, 200, 'компьютер класса ' + i);
    } finally { stud.server.close(); }
    await assert.rejects(att.checkin(code, { pin: st['Ким'].pin, t, device: 'phone-3' }, null, Date.now() + 2 * att.QR_STEP_MS), /устарел/);
    const [m] = (await call('GET', `/api/teacher/lessons/js/14/attendance?group=${g.id}`)).data;
    const bek = m.students.find((s) => s.name === 'Беков Тимур');
    assert.deepEqual([bek.place, bek.qr], ['class', true]);
  } finally { server.close(); }
});

// 02.01, проверка глазами учеников: повторный скан писал «с опозданием» пришедшему вовремя, «Назад» после отметки отвечал «Не получилось»
test('QR ещё раз: опоздание от первой отметки, старый код отмеченному отвечает «вы отмечены», новой отметки не даёт', async () => {
  const { call, server } = await startServer();
  try {
    const { code, st } = await setup(call, 'QR ещё раз', 'Асанова Алина\nБеков Тимур\nКим Виктор');
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } }, { 'x-real-ip': '10.0.0.1' });
    const t0 = Date.now(), scan = async (last, device, at, pin = false) => att.checkin(code, { device, ...(pin ? { pin: st[last].pin } : {}), t: new URL((await att.checkinQr(code, 'http://x', at)).url).searchParams.get('t') }, '10.0.0.1', at);
    assert.equal((await scan('Асанова', 'tel-1', t0 + 2 * MIN, true)).late, false);
    await att.teacherSeen(code, '10.0.0.1', t0 + 12 * MIN);
    const again = await scan('Асанова', 'tel-1', t0 + 12 * MIN);
    assert.deepEqual([again.late, again.lateMin], [false, 0], 'пришла на второй минуте: в журнале опоздания нет, и на телефоне нет');
    assert.deepEqual([(await scan('Беков', 'tel-2', t0 + 12 * MIN, true)).late], [true], 'первая отметка на 12-й минуте: опоздание');
    // страницу отметки открыли ещё раз со старым кодом
    const back = await att.checkin(code, { device: 'tel-1', t: 'xxxxxxxxxxxx' }, '10.0.0.1', t0 + 13 * MIN);
    assert.deepEqual([back.name, back.late], ['Асанова Алина', false]);
    await att.beat(code, { device: 'tel-3', pin: st['Ким'].pin, visible: true }, '77.1.1.1', t0 + 12 * MIN);
    await assert.rejects(att.checkin(code, { device: 'tel-3', t: 'xxxxxxxxxxxx' }, '10.0.0.1', t0 + 13 * MIN), /устарел/, 'не отмечен: старый код не отмечает');
    await att.startCheck2(code, t0 + 13 * MIN);
    await assert.rejects(att.checkin(code, { device: 'tel-1', t: 'xxxxxxxxxxxx' }, '10.0.0.1', t0 + 14 * MIN), /устарел/, 'вторая отметка: нужен новый код');
  } finally { server.close(); }
});
