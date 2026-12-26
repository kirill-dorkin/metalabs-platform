// Кабинет родителя (24.12, Кирилл: «Акк для родителя. Там должно быть - посещения, оплата, успеваемость»).
// Сценарий: docs/SCENARIOS.md «Родитель входит по своему номеру и видит своих детей»
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import { getDb } from '../../server/db.js';
import * as crm from '../../server/services/crm-events.js';

const ev = (id, code, name, phone, extra = {}) => ({ id, type: 'student.sale', at: '2026-12-24T10:00:00Z', code, name, phone, status: 'paid', reason: null, ...extra });

test('родитель с двумя детьми: вход номером и 0000, свой пароль, видит обоих и оплату, чужого ребёнка не видит; номер ученика важнее', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/manager/groups', { title: 'Группа Р', position: 'js/14' })).data;
    // родители часто дают CRM свой номер: у брата и сестры в CRM один телефон, он же телефон родителя в анкете
    await crm.apply('students', 'student.sale', ev(9501, 'Pa1Rn1', 'Асанова Айпери', '0700 555 111'));
    await crm.apply('students', 'student.sale', ev(9502, 'Pa2Rn2', 'Асанов Бакыт', '0700 555 111'));
    await crm.apply('students', 'student.sale.blocked', ev(9503, 'Pa2Rn2', 'Асанов Бакыт', '0700 555 111', { type: 'student.sale.blocked', reason: 'payment_overdue' }));
    await crm.apply('students', 'student.sale', ev(9504, 'Pa3Rn3', 'Чужой Тимур', '0555 111 222'));
    const ids = {};
    for (const code of ['Pa1Rn1', 'Pa2Rn2', 'Pa3Rn3']) {
      const r = await call('POST', `/api/manager/accounts/codes/${code}/place`, { groupId: g.id });
      assert.equal(r.status, 200, JSON.stringify(r.data));
      ids[code] = r.data.studentId;
    }
    const db = await getDb();
    await db.run('UPDATE students SET parent_phone = ? WHERE id IN (?, ?)', ['+996 700 555 111', ids.Pa1Rn1, ids.Pa2Rn2]);
    await db.run('UPDATE students SET parent_phone = ? WHERE id = ?', ['0555111222', ids.Pa3Rn3]); // номер родителя совпал с номером ученика

    // неверный первый пароль — не входит, аккаунт не создаётся
    assert.equal((await call('POST', '/api/account/login', { login: '0700555111', password: '1234' })).status, 401);
    const first = await call('POST', '/api/account/login', { login: '0700 555 111', password: '0000' });
    assert.equal(first.status, 200, JSON.stringify(first.data));
    assert.ok(first.data.p && !first.data.a, 'вход родителя, а не ученика');
    const s1 = (await call('POST', '/api/parent/state', { p: first.data.p })).data;
    assert.equal(s1.newPassword, true);
    // 25.12: с общим 0000 ни имён, ни данных детей (кто знает номер родителя, не увидит учёбу ребёнка)
    assert.deepEqual(s1.children, []);
    assert.equal((await call('POST', '/api/parent/child', { p: first.data.p, id: ids.Pa1Rn1 })).status, 403);

    // свой пароль вместо 0000; прежний ключ закрыт
    assert.equal((await call('POST', '/api/parent/password', { p: first.data.p, password: '12' })).status, 400);
    const set = await call('POST', '/api/parent/password', { p: first.data.p, password: 'mama-2026!' });
    assert.equal(set.status, 200);
    assert.equal((await call('POST', '/api/parent/state', { p: first.data.p })).status, 401);
    let p = set.data.p;
    assert.equal((await call('POST', '/api/parent/state', { p })).data.newPassword, false);
    assert.deepEqual((await call('POST', '/api/parent/state', { p })).data.children.map((c) => c.name).sort(), ['Асанов Бакыт', 'Асанова Айпери']);
    assert.equal((await call('POST', '/api/account/login', { login: '+996700555111', password: '0000' })).status, 401, '0000 больше не подходит');
    assert.equal((await call('POST', '/api/account/login', { login: '700555111', password: 'mama-2026!' })).data.p, p);

    // забыл пароль (27.12): менеджер даёт ссылку, новый пароль закрывает прежние входы, ссылка одноразовая; родителю, который не входил, ссылки нет
    assert.equal((await call('GET', `/api/manager/students/${ids.Pa1Rn1}`)).data.parentAccount, true);
    const link = (await call('POST', `/api/manager/students/${ids.Pa1Rn1}/parent-reset`)).data.path, reset = new URL(link, 'http://x').searchParams.get('reset');
    const again = await call('POST', '/api/account/reset', { reset, password: 'mama-novyy-1' });
    assert.ok(again.data.p && !again.data.a);
    assert.equal((await call('POST', '/api/parent/state', { p })).status, 401);
    assert.equal((await call('POST', '/api/account/reset', { reset, password: 'mama-novyy-2' })).status, 410);
    p = again.data.p;
    assert.equal((await call('POST', `/api/manager/students/${ids.Pa3Rn3}/parent-reset`)).status, 404);

    // оплачено: доступ открыт, учёба видна; не оплачено: «доступ приостановлен» с причиной
    const a = (await call('POST', '/api/parent/child', { p, id: ids.Pa1Rn1 })).data;
    assert.equal(a.name, 'Асанова Айпери');
    assert.equal(a.payment.blocked, false);
    assert.equal(a.payment.stage, 'paid');
    assert.equal(a.group, 'Группа Р');
    assert.ok(a.progress && Array.isArray(a.lessons));
    const b = (await call('POST', '/api/parent/child', { p, id: ids.Pa2Rn2 })).data;
    assert.equal(b.payment.blocked, true);
    assert.match(b.payment.reason, /оплат/);
    // чужой ребёнок и чужой ключ
    assert.equal((await call('POST', '/api/parent/child', { p, id: ids.Pa3Rn3 })).status, 404);
    assert.equal((await call('POST', '/api/parent/child', { p: 'x'.repeat(32), id: ids.Pa1Rn1 })).status, 401);

    // номер есть и у ученика, и у родителя: входит ученик
    const kid = await call('POST', '/api/account/login', { login: '0555111222', password: '0000' });
    assert.equal(kid.status, 200);
    assert.ok(kid.data.a && !kid.data.p);

    // подбор пароля родителя держат те же счётчики, что у ученика: 8 неверных за 15 минут
    for (let i = 0; i < 8; i++) assert.equal((await call('POST', '/api/account/login', { login: '0700555111', password: 'wrong' + i })).status, 401);
    assert.equal((await call('POST', '/api/account/login', { login: '0700555111', password: 'mama-2026!' })).status, 429);
  } finally { server.close(); }
});
