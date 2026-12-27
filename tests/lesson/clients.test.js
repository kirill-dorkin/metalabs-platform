// Менеджер по работе с клиентами (24.12, Кирилл: «Пусть будет роль "Менеджер по работе с клиентами". Именно по этой роли надо, что бы
// приходили "надо связаться"… Менеджер и менеджер по работе с клиентами - разные роли»). Сценарий: docs/SCENARIOS.md
// «Менеджер по работе с клиентами: с кем связаться»
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import { getDb } from '../../server/db.js';
import * as staff from '../../server/services/staff.js';
import * as notices from '../../server/services/notices.js';
import * as clients from '../../server/services/clients.js';

const DAY = 86_400_000, M = 60_000;

test('пропуски подряд в конце; «связался» закрывает причину до нового пропуска, «не отвечает» — на сутки', () => {
  const s = (d, status) => ({ startedAt: d * DAY, status });
  assert.equal(clients.missedRun([s(1, 'absent'), s(2, 'present'), s(3, 'absent'), s(4, 'absent')]).length, 2);
  assert.equal(clients.missedRun([s(1, 'absent'), s(2, 'absent'), s(3, 'excused')]).length, 0, 'отпросился — серия кончилась');
  const now = 10 * DAY;
  assert.equal(clients.handled({ at: now - DAY / 2, outcome: 'coming' }, now - DAY, now), true);
  assert.equal(clients.handled({ at: now - 2 * DAY, outcome: 'coming' }, now - DAY, now), false, 'пропустил снова после разговора');
  assert.equal(clients.handled({ at: now - DAY / 2, outcome: 'no_answer' }, now - DAY, now), true);
  assert.equal(clients.handled({ at: now - DAY - 1, outcome: 'no_answer' }, 0, now), false, 'не ответил — через день снова в списке');
  assert.equal(clients.handled(null, 0, now), false);
});

test('сигнал «не ходит» у менеджера по клиентам, без него у менеджеров; «С кем связаться», «Связался» с итогом, договор', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g1 = (await call('POST', '/api/teacher/groups', { title: 'Группа А', position: 'js/14', students: 'Пропускова Айсулуу\nХодоков Бакыт' })).data;
    const g2 = (await call('POST', '/api/teacher/groups', { title: 'Группа Б', position: 'js/14', students: 'Болотов Эрлан' })).data;
    await call('POST', '/api/teacher/logout');
    const [a, here] = g1.students, [b] = g2.students;
    const db = await getDb();
    await db.run('UPDATE students SET created_at = ? WHERE group_id IN (?, ?)', [Date.now() - 30 * DAY, g1.id, g2.id]);
    await db.run("UPDATE students SET phone = '996555000111', parent_name = 'Гульнара', parent_phone = '996555000222' WHERE id = ?", [a.id]);
    await db.run("UPDATE students SET parent_phone = '996700000333' WHERE id = ?", [b.id]);
    const now = Date.now();
    const meeting = async (id, gid, daysAgo, present = []) => {
      const start = now - daysAgo * DAY;
      await db.run('INSERT INTO class_meetings (id, room_code, group_id, lesson_id, started_at, ended_at, last_teacher_at) VALUES (?, ?, ?, ?, ?, ?, ?)', [id, 'r-' + id, gid, 'js/14', start, start + 80 * M, start + 80 * M]);
      for (const sid of present) await db.run('INSERT INTO attendance_marks (meeting_id, student_id, status, reason, at) VALUES (?, ?, ?, ?, ?)', [id, sid, 'present', null, start + M]);
    };
    // Айсулуу не была на двух занятиях подряд, Бакыт был
    await meeting('a1', g1.id, 4, [here.id]);
    await meeting('a2', g1.id, 2, [here.id]);

    // 1. менеджера по клиентам ещё нет — сигнал у менеджеров, как с 21.12 (не теряется)
    const mg = await staff.create({ name: 'Менеджер', login: 'cl-m', role: 'manager' });
    await call('POST', '/api/teacher/login', { login: 'cl-m', password: mg.password });
    let items = (await call('GET', '/api/manager/notices')).data.items;
    assert.equal(items.filter((x) => x.kind === 'absent').length, 1);
    assert.equal(items.find((x) => x.kind === 'absent').href, `/manager/students/${a.id}`);
    assert.equal((await call('GET', '/api/clients/list')).status, 403, 'менеджеру экран «С кем связаться» закрыт: разные роли');
    await call('POST', '/api/teacher/logout');

    // 2. руководитель завёл менеджера по работе с клиентами — новый сигнал (Эрлан из группы Б) приходит ему, а не менеджерам
    const cl = await staff.create({ name: 'Айшоола', login: 'cl-c', role: 'client' });
    await meeting('b1', g2.id, 3);
    await meeting('b2', g2.id, 1);
    await notices.list({ id: mg.id, role: 'manager', name: 'Менеджер' }, now + 11 * M); // пересчёт сигналов (раз в 10 минут)
    items = (await notices.list({ id: mg.id, role: 'manager', name: 'Менеджер' }, now + 11 * M)).items;
    assert.ok(!items.some((x) => x.kind === 'absent' && x.text.includes('Болотов')), 'менеджер больше не получает «надо связаться»');

    await call('POST', '/api/teacher/login', { login: 'cl-c', password: cl.password });
    assert.equal((await call('GET', '/api/teacher/groups')).status, 403, 'кабинет учителя ему закрыт');
    items = (await call('GET', '/api/clients/notices')).data.items;
    const sig = items.find((x) => x.kind === 'absent');
    assert.match(sig.text, /Болотов Эрлан, Группа Б: не был/);
    assert.equal(sig.href, '/clients/');
    assert.ok(!items.some((x) => x.text.includes('Пропускова')), 'прежний сигнал остался у менеджеров');

    // 3. «С кем связаться»: оба, кто сейчас не ходит; кто ходит — нет. Только данные для связи
    let list = (await call('GET', '/api/clients/list')).data;
    assert.deepEqual(list.todo.map((x) => x.name).sort(), ['Болотов Эрлан', 'Пропускова Айсулуу']);
    const ai = list.todo.find((x) => x.id === a.id);
    assert.equal(ai.missed.length, 2);
    assert.equal(ai.group, 'Группа А');
    assert.equal(ai.phone, '996555000111');
    assert.equal(ai.parentPhone, '996555000222');
    assert.equal(ai.contract, false);
    assert.deepEqual(Object.keys(ai).sort(), ['contract', 'firstName', 'group', 'id', 'missed', 'name', 'parentName', 'parentPhone', 'phone']);
    assert.deepEqual(list.done, []);

    // 4. «Связался» без итога — отказ; с итогом — ученик уходит из списка в «Сделано сегодня»; учитель видит отметку
    assert.equal((await call('POST', `/api/clients/students/${b.id}/contact`, {})).status, 400);
    assert.equal((await call('POST', `/api/clients/students/${b.id}/contact`, { outcome: 'other' })).status, 400, '«Другое» — с заметкой');
    const r = await call('POST', `/api/clients/students/${b.id}/contact`, { outcome: 'sick', note: 'мама сказала, болеет' });
    assert.equal(r.status, 200);
    assert.equal(r.data.contact.outcomeText, 'заболел');
    assert.equal(r.data.contact.roleWord, 'менеджер по клиентам');
    list = (await call('GET', '/api/clients/list')).data;
    assert.deepEqual(list.todo.map((x) => x.name), ['Пропускова Айсулуу']);
    assert.deepEqual(list.done.map((x) => [x.name, x.outcome, x.note]), [['Болотов Эрлан', 'sick', 'мама сказала, болеет']]);

    // 5. «Не отвечает» — уходит сейчас, возвращается через день с пометкой
    await call('POST', `/api/clients/students/${a.id}/contact`, { outcome: 'no_answer' });
    assert.equal((await call('GET', '/api/clients/list')).data.todo.length, 0);
    const me = { id: cl.id, role: 'client', name: 'Айшоола' };
    const tomorrow = await clients.board(me, Date.now() + DAY + M);
    assert.deepEqual(tomorrow.todo.map((x) => x.id), [a.id]);
    assert.ok(tomorrow.todo[0].noAnswerAt);

    // 6. договор: CRM ещё не сообщала (пусто) — причины нет; «не подписан» (0) — в списке, хоть и ходит
    await db.run("INSERT INTO crm_codes (code, name, phone, stage, blocked, updated_at, student_id) VALUES ('Kd1Kd1', 'Бакыт', NULL, 'paid', 0, ?, ?)", [now, here.id]);
    assert.ok(!(await call('GET', '/api/clients/list')).data.todo.some((x) => x.id === here.id));
    await db.run("UPDATE crm_codes SET contract_signed = 0 WHERE code = 'Kd1Kd1'");
    const ct = (await call('GET', '/api/clients/list')).data.todo.find((x) => x.id === here.id);
    assert.equal(ct.contract, true);
    assert.deepEqual(ct.missed, []);
    const cn = (await notices.list(me, now + 25 * M)).items.find((x) => x.kind === 'contract'); // и сигнал в колокольчик, ему же
    assert.match(cn.text, /Бакыт \((\+\d[\d -]+|номера в CRM нет)\): договор не подписан/);
    await db.run("UPDATE crm_codes SET contract_signed = 1 WHERE code = 'Kd1Kd1'");
    assert.ok(!(await call('GET', '/api/clients/list')).data.todo.some((x) => x.id === here.id), 'подписал — ушёл из списка');
  } finally { server.close(); }
});
