// Ученика вписали в группу после занятия — на том занятии он не «не был», и присутствие группы за прошлое не падает
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import * as att from '../../server/services/attendance.js';
import { getDb } from '../../server/db.js';
const uniqName = (i) => { const L = 'абвгдежзиклмнопрстуфхцчшэюя'; return 'Тест' + L[i % L.length] + L[Math.floor(i / L.length) % L.length] + 'ов Ученик'; }; // ФИО без цифр — цифры из имён отбрасываются

test('новый ученик не портит прошлые занятия', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Поздний список', students: 'Асанова Алина\nБеков Тимур', position: 'js/14' })).data;
    const code = (await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id })).data.code;
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } }, { 'x-real-ip': '77.88.1.10' });
    const db = await getDb();
    const m = await db.get('SELECT * FROM class_meetings WHERE room_code = ?', [code]);
    for (const [k, s] of g.students.entries()) await att.beat(code, { device: 'd' + k, pin: s.pin, visible: true }, '77.88.1.10', Number(m.started_at) + 1000);
    // занятие закончилось два дня назад (сдвигаем во времени), потом вписали третьего ученика
    const shift = 2 * 864e5;
    await db.run("UPDATE class_meetings SET started_at = started_at - ?, last_teacher_at = last_teacher_at - ?, ended_at = started_at - ? + 2400000, end_reason = 'stop' WHERE id = ?", [shift, shift, shift, m.id]);
    await db.run('UPDATE attendance SET first_seen = first_seen - ?, last_seen = last_seen - ? WHERE meeting_id = ?', [shift, shift, m.id]);
    await db.run('UPDATE students SET created_at = created_at - ? WHERE group_id = ?', [shift + 864e5, g.id]); // первые двое — в группе с начала
    const add = await call('POST', `/api/teacher/groups/${g.id}/students`, { students: 'Иванова Айпери' });
    assert.ok(add.status < 300, JSON.stringify(add.data));
    const list = (await call('GET', `/api/teacher/lessons/js/14/attendance?group=${g.id}`)).data;
    const names = list[0].students.map((s) => s.name);
    assert.equal(names.length, 2, names.join(', '));
    assert.ok(!names.some((n) => /Иванова/.test(n)), 'новой ученицы нет в прошлом занятии: ' + names.join(', '));
    const an = (await call('GET', `/api/teacher/groups/${g.id}/analytics`)).data;
    assert.equal(an.attendance.meetings[0].expected, 2, 'ожидалось двое — кто был в списке тогда');
  } finally { server.close(); }
});

test('итоговый в классе на 40 человек: верный код вводят все с одного адреса, подбор — ограничен', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Итоговый 40', students: 'Асанова Алина', position: 'js/14' })).data;
    const s = (await call('POST', '/api/teacher/sessions', { block: 'html', groupId: g.id })).data;
    const ip = { 'x-real-ip': '77.88.1.20' };
    for (let k = 0; k < 40; k++) assert.notEqual((await call('POST', '/api/exam/check-code', { code: s.code, device: 'd' + k }, ip)).status, 429, 'верный код #' + (k + 1));
    let blocked = false;
    for (let k = 0; k < 30 && !blocked; k++) {
      const wrong = String((Number(s.code) + 1 + k) % 1e6).padStart(6, '0');
      blocked = (await call('POST', '/api/exam/check-code', { code: wrong, device: 'w' }, ip)).status === 429;
    }
    assert.ok(blocked, 'после 25 неверных кодов — пауза');
  } finally { server.close(); }
});

test('онлайн с телефона: ушёл в приложение Meet и вернулся через 10 минут — засчитано; пропал на 30 — нет', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Онлайн Meet', students: 'Асанова Алина\nБеков Тимур', position: 'js/14' })).data;
    const code = (await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id })).data.code;
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } }, { 'x-real-ip': '77.88.1.10' });
    const db = await getDb();
    const m = await db.get('SELECT * FROM class_meetings WHERE room_code = ?', [code]);
    const t0 = Number(m.started_at), HOME = '5.6.7.8', HOME2 = '9.9.9.9';
    const keep = async (t) => { await att.teacherSeen(code, '77.88.1.10', t); };
    // Асанова: страница → фон (Meet) → вернулась через 10 минут
    await att.beat(code, { device: 'a', pin: g.students[0].pin, visible: true }, HOME, t0 + 1000);
    await att.beat(code, { device: 'a', visible: false }, HOME, t0 + 31_000);
    for (let t = 60_000; t <= 11 * 60_000; t += 60_000) await keep(t0 + t);
    await att.beat(code, { device: 'a', visible: true }, HOME, t0 + 11 * 60_000);
    // Беков: страница открыта, потом тишина 30 минут без ухода в фон (закрыл) — не засчитывается
    await att.beat(code, { device: 'b', pin: g.students[1].pin, visible: true }, HOME2, t0 + 1000);
    for (let t = 12 * 60_000; t <= 31 * 60_000; t += 60_000) await keep(t0 + t);
    await att.beat(code, { device: 'b', visible: true }, HOME2, t0 + 31 * 60_000);
    const rows = Object.fromEntries((await db.all('SELECT student_id, online_ms FROM attendance WHERE meeting_id = ?', [m.id])).map((r) => [r.student_id, Number(r.online_ms)]));
    assert.ok(rows[g.students[0].id] >= 10 * 60_000, 'Асанова: 10 минут в Meet засчитаны — ' + rows[g.students[0].id]);
    assert.ok(rows[g.students[1].id] < 60_000, 'Беков: 30 минут тишины не засчитаны — ' + rows[g.students[1].id]);
  } finally { server.close(); }
});

test('класс из 40 человек вводит коды с опечатками — никто не заблокирован', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Класс 40', students: Array.from({ length: 40 }, (_, i) => uniqName(i)).join('\n'), position: 'js/14' })).data;
    const code = (await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id })).data.code;
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } }, { 'x-real-ip': '77.88.1.10' });
    assert.equal(g.students.length, 40);
    let blocked = 0;
    for (const [k, s] of g.students.entries()) {
      const wrong = String((Number(s.pin) + 1) % 1e6).padStart(6, '0');
      await att.beat(code, { device: 'k' + k, pin: wrong, visible: true }, '77.88.1.10').catch(() => {});
      try { await att.beat(code, { device: 'k' + k, pin: s.pin, visible: true }, '77.88.1.10'); } catch (e) { if (e.status === 429) blocked++; }
    }
    assert.equal(blocked, 0, 'ни один ученик не получил «подождите 15 минут»');
  } finally { server.close(); }
});

test('у Wi-Fi школы второй адрес: трое учеников с соседнего адреса — «в классе»; с чужого адреса — онлайн', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Два адреса', students: Array.from({ length: 6 }, (_, i) => uniqName(i)).join('\n'), position: 'js/14' })).data;
    const code = (await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id })).data.code;
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } }, { 'x-real-ip': '77.88.1.10' }); // пульт
    const st = g.students;
    assert.equal(st.length, 6);
    const beat = (k, ip, pin) => att.beat(code, { device: 'n' + k, pin, visible: true }, ip);
    for (const k of [0, 1, 2]) await beat(k, '77.88.1.11', st[k].pin); // школа, второй адрес
    for (const k of [3, 4, 5]) await beat(k, '5.6.7.8', st[k].pin);    // общий адрес оператора, не рядом со школой
    for (let r = 0; r < 3; r++) for (const k of [0, 1, 2, 3, 4, 5]) await beat(k, k < 3 ? '77.88.1.11' : '5.6.7.8');
    const list = (await call('GET', `/api/teacher/lessons/js/14/attendance?group=${g.id}`)).data[0].students;
    const place = Object.fromEntries(list.map((s) => [s.name, s.place]));
    for (const k of [0, 1, 2]) assert.equal(place[st[k].fullName], 'class', st[k].fullName + ' — в классе');
    for (const k of [3, 4, 5]) assert.equal(place[st[k].fullName], 'online', st[k].fullName + ' — онлайн');
  } finally { server.close(); }
});
