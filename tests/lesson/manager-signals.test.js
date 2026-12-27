// Сигналы менеджеру (21.12, Кирилл: «чтобы менеджеру приходило типо от не ходит что то не то или оплату не вносит»; «сделай сигналы
// менеджеру: не ходит, не платит»). Сценарий: docs/SCENARIOS.md «Сигналы менеджеру: не ходит, не платит»
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import { getDb } from '../../server/db.js';
import * as staff from '../../server/services/staff.js';
import * as crm from '../../server/services/crm-events.js';
import { absentTwice } from '../../server/services/notices.js';

const DAY = 86_400_000, M = 60_000;

test('не ходит: два пропуска подряд — один сигнал на серию; пришёл или отпросился — серия обрывается', () => {
  const s = (id, d, status) => ({ id, startedAt: d * DAY, status });
  assert.deepEqual(absentTwice([s('a', 1, 'absent'), s('b', 2, 'absent'), s('c', 3, 'absent')]).map((x) => x.cur.id), ['b']);
  assert.deepEqual(absentTwice([s('a', 1, 'absent'), s('b', 2, 'excused'), s('c', 3, 'absent')]), []);
  assert.deepEqual(absentTwice([s('a', 1, 'absent'), s('b', 2, 'absent'), s('c', 3, 'present'), s('d', 4, 'absent'), s('e', 5, 'absent')]).map((x) => x.cur.id), ['b', 'e']);
});

test('колокольчик менеджера: «не ходит» по занятиям и «не платит» по событиям CRM; учителю этих сигналов нет', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Группа С', position: 'js/14', students: 'Пропускова Айсулуу\nХодоков Бакыт' })).data;
    const [miss, here] = g.students;
    await call('POST', '/api/teacher/logout');
    const db = await getDb();
    await db.run('UPDATE students SET created_at = ? WHERE group_id = ?', [Date.now() - 30 * DAY, g.id]);
    const now = Date.now();
    for (const [i, id] of ['m1', 'm2', 'm3'].entries()) {
      const start = now - (6 - i * 2) * DAY;
      await db.run('INSERT INTO class_meetings (id, room_code, group_id, lesson_id, started_at, ended_at, last_teacher_at) VALUES (?, ?, ?, ?, ?, ?, ?)', [id, 'r-' + id, g.id, 'js/14', start, start + 80 * M, start + 80 * M]);
      // второй ученик на каждом занятии (вручную отмечен), первый не был ни разу
      await db.run('INSERT INTO attendance_marks (meeting_id, student_id, status, reason, at) VALUES (?, ?, ?, ?, ?)', [id, here.id, 'present', null, start + M]);
    }
    // ученик активировал аккаунт кодом CRM — CRM блокирует за просрочку, напоминает о просрочке дважды по одному взносу
    await db.run("INSERT INTO student_accounts (id, email, name, pass_hash, token, crm_code, student_id, created_at) VALUES ('acc1', 'p@p.kg', 'Пропускова Айсулуу', 'x', 'tok-xxxxxxxxxxxxxxxxxxxxxxx', 'Ps7Kq4', ?, ?)", [miss.id, now]);
    const pay = { title: 'Месяц 2', amount: 10000, due: '2026-12-15' };
    const base = { code: 'Ps7Kq4', name: 'Айсулуу', phone: null, at: new Date(now - 3600_000).toISOString() }; // свежие события: о старых сигналов нет (ТЗ §6)
    await crm.apply('payments', 'payment.overdue', { ...base, id: 5001, type: 'payment.overdue', kind: 'overdue', days: 2, text: 't', payment: pay });
    await crm.apply('payments', 'payment.overdue', { ...base, id: 5002, type: 'payment.overdue', kind: 'overdue', days: 3, text: 't', payment: pay });
    await crm.apply('students', 'student.sale.blocked', { ...base, id: 5003, type: 'student.sale.blocked', status: 'blocked', reason: 'payment_overdue' });
    await crm.apply('students', 'student.sale.blocked', { ...base, code: 'Zz8Yy7', name: 'Незнакомец', phone: '0555123456', id: 5004, type: 'student.sale.blocked', status: 'blocked', reason: 'payment_cancelled' });

    await db.run("INSERT INTO notices (id, kind, title, text, at, to_uid) VALUES ('old-1', 'pay', 'Не платит', 'Незнакомец (код Zz8Yy7, на платформе ещё не зарегистрирован): просрочено.', ?, 'managers')", [now]);
    const m = await staff.create({ name: 'Менеджер', login: 'sig-m', role: 'manager' });
    await call('POST', '/api/teacher/login', { login: 'sig-m', password: m.password });
    const items = (await call('GET', '/api/manager/notices')).data.items;
    const absent = items.filter((x) => x.kind === 'absent');
    assert.equal(absent.length, 1, 'один сигнал на серию из трёх пропусков');
    assert.match(absent[0].text, /Пропускова Айсулуу, Группа С: не был/);
    assert.equal(absent[0].href, `/manager/students/${miss.id}`);
    assert.ok(!items.some((x) => x.kind === 'absent' && x.text.includes('Ходоков')), 'кто ходит — сигнала нет');
    const payItems = items.filter((x) => x.kind === 'pay');
    assert.equal(payItems.filter((x) => /просрочка/.test(x.title)).length, 1, 'просрочка одного взноса — один сигнал');
    assert.match(payItems.find((x) => /просрочка/.test(x.title)).text, /Пропускова Айсулуу, Группа С: Месяц 2, 10\s000 сом, срок 15\.12\.2026/);
    assert.match(payItems.find((x) => /доступ закрыт/.test(x.title) && x.href).text, /просрочена оплата/);
    assert.match(payItems.find((x) => !x.href).text, /Незнакомец \(\+996 555 123 456, ещё не в группе\): платежи отменены/); // 27.12: номер, а не код CRM
    assert.match(items.find((x) => x.id === 'old-1').text, /^Незнакомец \(\+996 555 123 456, на платформе ещё не зарегистрирован\): просрочено/, 'старое уведомление с кодом показывает номер');
    assert.ok(!items.some((x) => /Zz8Yy7|Ps7Kq4/.test(x.text)), 'кода CRM в уведомлениях нет');
    await call('POST', '/api/teacher/logout');

    // учитель группы этих сигналов не видит: люди и деньги у менеджера (SPEC.md §7.30)
    const t = await staff.create({ name: 'Учитель', login: 'sig-t', role: 'teacher' });
    await call('POST', '/api/teacher/login', { password: 'secret' });
    await call('PUT', `/api/teacher/groups/${g.id}/teacher`, { teacherId: t.id });
    await call('POST', '/api/teacher/logout');
    await call('POST', '/api/teacher/login', { login: 'sig-t', password: t.password });
    const tItems = (await call('GET', '/api/teacher/notices')).data.items;
    assert.ok(!tItems.some((x) => x.kind === 'absent' || x.kind === 'pay'));
  } finally { server.close(); }
});
