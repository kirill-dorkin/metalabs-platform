// Ученики из CRM по группам (24.12, Кирилл: «надо учеников из crm распределить по группам в lms. Только ученики из crm могут состоять в группах»).
// Сценарий: docs/SCENARIOS.md «Менеджер ставит ученика из CRM в группу до регистрации»
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import { getDb } from '../../server/db.js';
import * as crm from '../../server/services/crm-events.js';
import * as acc from '../../server/services/accounts.js';

const ev = (id, code, name, extra = {}) => ({ id, type: 'student.sale', at: '2026-12-24T10:00:00Z', code, name, phone: null, status: 'paid', reason: null, ...extra });

test('менеджер ставит код CRM в группу до регистрации; ученик активирует аккаунт — сразу в этой группе; второй раз не ставится; имена списком не принимаются', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    // «Только ученики из crm»: группа без списка имён, «Добавить учеников» по именам — отказ
    const bad = await call('POST', '/api/manager/groups', { title: 'Группа К', position: 'js/14', students: 'Вписанный Руками' });
    assert.equal(bad.status, 400);
    assert.match(bad.data.error, /только ученики из CRM/);
    const g = (await call('POST', '/api/manager/groups', { title: 'Группа К', position: 'js/14' })).data;
    const g2 = (await call('POST', '/api/manager/groups', { title: 'Группа Л', position: 'js/14' })).data;
    assert.equal((await call('POST', `/api/manager/groups/${g.id}/students`, { students: 'Вписанный Руками' })).status, 400);

    await crm.apply('students', 'student.sale', ev(9301, 'Kr1Gp2', 'Асель Кадырова', { phone: '+996555000111' }));
    assert.equal((await call('POST', '/api/manager/accounts/codes/Nn0Nn0/place', { groupId: g.id })).status, 404, 'кода нет в CRM');
    const put = await call('POST', '/api/manager/accounts/codes/Kr1Gp2/place', { groupId: g.id });
    assert.equal(put.status, 200, JSON.stringify(put.data));
    const codes = (await call('GET', '/api/manager/accounts/codes')).data.crm;
    assert.equal(codes.find((x) => x.code === 'Kr1Gp2').group, 'Группа К', 'в списке CRM видно группу');
    // дубль: тот же код ещё раз (в ту же или другую группу) — отказ, ученик один
    const again = await call('POST', '/api/manager/accounts/codes/Kr1Gp2/place', { groupId: g2.id });
    assert.equal(again.status, 409);
    assert.match(again.data.error, /Уже в группе «Группа К»/);
    const roster = (await call('GET', '/api/manager/groups/' + g.id)).data.students;
    assert.equal(roster.length, 1);
    assert.equal((await (await getDb()).get('SELECT phone FROM students WHERE id = ?', [roster[0].id])).phone, '+996555000111', 'телефон из CRM');

    // ученик регистрируется и вводит код: «Ждут группу» не нужна, кабинет открыт
    const { a } = await acc.register({ login: 'kadyrova', password: 'secret-123' });
    assert.equal((await acc.activate(a, { code: 'Kr1Gp2' }, '10.4.4.4')).step, 'ready');
    assert.equal((await (await getDb()).get('SELECT student_id FROM student_accounts WHERE token = ?', [a])).student_id, roster[0].id);
    assert.equal((await call('GET', '/api/manager/accounts/waiting')).data.list.length, 0);

    // в CRM только имя: менеджер вписывает фамилию при постановке
    await crm.apply('students', 'student.sale', ev(9302, 'Bk1Im2', 'Бекзат'));
    const noLast = await call('POST', '/api/manager/accounts/codes/Bk1Im2/place', { groupId: g.id });
    assert.equal(noLast.status, 400);
    assert.equal(noLast.data.field, 'name');
    assert.equal((await call('POST', '/api/manager/accounts/codes/Bk1Im2/place', { groupId: g.id, name: 'Осмонов Бекзат' })).status, 200);
    // тёзка с другим кодом в той же группе не склеивается
    await crm.apply('students', 'student.sale', ev(9303, 'Tz1Zk2', 'Бекзат Осмонов'));
    assert.equal((await call('POST', '/api/manager/accounts/codes/Tz1Zk2/place', { groupId: g.id })).status, 409);
    // уже активировал, но группы нет: тот же путь, что «Ждут группу»
    await crm.apply('students', 'student.sale', ev(9304, 'Ak1Tv2', 'Нуртаев Алмаз'));
    const { a: b } = await acc.register({ login: 'almaz', password: 'secret-123' });
    assert.equal((await acc.activate(b, { code: 'Ak1Tv2' }, '10.4.4.5')).step, 'group');
    assert.equal((await call('POST', '/api/manager/accounts/codes/Ak1Tv2/place', { groupId: g2.id })).status, 200);
    assert.equal((await acc.state(b)).step, 'ready');
    assert.equal((await call('GET', '/api/manager/accounts/codes')).data.crm.find((x) => x.code === 'Ak1Tv2').group, 'Группа Л');

    // Кирилл: «либо в группе… Либо замораживают обучение… либо прекращают обучение, это тоже через менеджера» — в списке CRM видно, что с кодом
    const sid = (x) => x.studentId;
    assert.equal((await call('PATCH', '/api/manager/students/' + sid(put.data), { archived: true, leftReason: 'freeze' })).status, 200);
    const bk = (await call('POST', '/api/manager/accounts/codes/Bk1Im2/place', { groupId: g2.id }));
    assert.equal(bk.status, 409, 'Бекзат уже в группе');
    const bkId = (await (await getDb()).get("SELECT student_id FROM crm_codes WHERE code = 'Bk1Im2'")).student_id;
    assert.equal((await call('PATCH', '/api/manager/students/' + bkId, { archived: true, leftReason: 'money' })).status, 200);
    const list = (await call('GET', '/api/manager/accounts/codes')).data.crm;
    const of = (code) => list.find((x) => x.code === code);
    assert.deepEqual([of('Kr1Gp2').group, of('Kr1Gp2').left], [null, 'freeze'], 'заморозила');
    assert.deepEqual([of('Bk1Im2').group, of('Bk1Im2').left], [null, 'money'], 'прекратил: причина');
    assert.deepEqual([of('Tz1Zk2').group, of('Tz1Zk2').left], [null, null], 'без группы');
    // вернулась из заморозки: менеджер снова «В группу»
    assert.equal((await call('POST', '/api/manager/accounts/codes/Kr1Gp2/place', { groupId: g.id })).status, 200);
    assert.equal((await acc.state(a)).step, 'ready');
  } finally { server.close(); }
});
