// Вход по телефону без активации (24.12, Кирилл: «не было никакой активации, пусть если оплачен автоматически активирован,
// если не оплачен то не активирован… логином номер телефона, а пароль 0000 и что бы его уже сами ученики… меняли»).
// Сценарий: docs/SCENARIOS.md «Ученик входит по номеру телефона и паролю 0000»
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import * as crm from '../../server/services/crm-events.js';

const ev = (id, code, name, extra = {}) => ({ id, type: 'student.sale', at: '2026-12-24T10:00:00Z', code, name, phone: null, status: 'paid', reason: null, ...extra });

test('оплаченный ученик: телефон и 0000 → свой пароль → кабинет в группе; неоплаченный — доступ приостановлен; чужой номер не входит', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/manager/groups', { title: 'Группа Т', position: 'js/14' })).data;
    await crm.apply('students', 'student.sale', ev(9401, 'Ph1Tl2', 'Асанова Бермет', { phone: '+996 555 000 222' }));
    await crm.apply('students', 'student.sale', ev(9402, 'Ph3Tl4', 'Неоплатов Ильяс', { phone: '0700111333' }));
    await crm.apply('students', 'student.sale.blocked', { ...ev(9403, 'Ph3Tl4', 'Неоплатов Ильяс', { phone: '0700111333' }), type: 'student.sale.blocked', reason: 'payment_overdue' });
    assert.equal((await call('POST', '/api/manager/accounts/codes/Ph1Tl2/place', { groupId: g.id })).status, 200);

    // номера нет в CRM и неверный первый пароль — не входит, аккаунт не создаётся
    assert.equal((await call('POST', '/api/account/login', { login: '0555999999', password: '0000' })).status, 401);
    assert.equal((await call('POST', '/api/account/login', { login: '0555000222', password: '1234' })).status, 401);

    // номер пишут как удобно: 0555 000 222 — тот же, что +996 555 000 222 в CRM
    const first = await call('POST', '/api/account/login', { login: '0555 000 222', password: '0000' });
    assert.equal(first.status, 200, JSON.stringify(first.data));
    const a = first.data.a;
    const s1 = (await call('POST', '/api/account/state', { a })).data;
    assert.equal(s1.step, 'ready', 'урок и кабинет открыты сразу: менеджер уже поставил в группу');
    assert.equal(s1.newPassword, true, 'кабинет просит свой пароль вместо 0000');
    assert.equal(s1.login, '996555000222');
    assert.equal((await call('POST', '/api/account/password', { a, password: '12' })).status, 400);
    // двойное нажатие: рабочий ключ у одного ответа, второй честно отказан, а не получил мёртвый ключ (27.12)
    const two = await Promise.all([1, 2].map(() => call('POST', '/api/account/password', { a, password: 'bermet-2026' })));
    const set = two.find((r) => r.status === 200);
    assert.deepEqual(two.map((r) => r.status === 200).sort(), [false, true]);
    assert.equal((await call('POST', '/api/account/state', { a })).status, 401, 'вход с 0000 закрыт новым ключом');
    const s2 = (await call('POST', '/api/account/state', { a: set.data.a })).data;
    assert.equal(s2.newPassword, false, 'свой пароль задан');
    assert.ok(s1.who && s2.who === s1.who && s2.k !== s1.k, 'ключ кабинета новый, имя черновиков практики прежнее (27.12)');
    assert.equal((await call('POST', '/api/account/password', { a: set.data.a, password: 'chuzhoy-2026' })).status, 403, 'второй раз без старого пароля не меняется');
    // 0000 больше не подходит, свой пароль — да; номер в другом виде тоже
    assert.equal((await call('POST', '/api/account/login', { login: '+996555000222', password: '0000' })).status, 401);
    assert.equal((await call('POST', '/api/account/login', { login: '555000222', password: 'bermet-2026' })).status, 200);

    // не оплачено: войти можно, но кабинет закрыт с причиной
    const b = await call('POST', '/api/account/login', { login: '0700 111 333', password: '0000' });
    assert.equal(b.status, 200);
    const nb = (await call('POST', '/api/account/password', { a: b.data.a, password: 'ilyas-2026' })).data.a;
    const sb = (await call('POST', '/api/account/state', { a: nb })).data;
    assert.equal(sb.step, 'blocked');
    assert.match(sb.reason, /оплат/);
  } finally { server.close(); }
});
