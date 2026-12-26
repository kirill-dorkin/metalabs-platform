// Решение менеджера и обмен с CRM (27.12): заморозил, отчислил или записал заново — следующий обмен не откатывает.
// До 27.12 seat() возвращал любого убранного, кто ещё числится в группе CRM: заморозка держалась до ближайшего сеанса (около минуты)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import * as staff from '../../server/services/staff.js';
import * as crm from '../../server/services/crm-events.js';
import { getDb } from '../../server/db.js';

const G1 = 'aaaaaaaa-4444-4555-8666-000000000001', G2 = 'aaaaaaaa-4444-4555-8666-000000000002';
const ev = (id, type, g) => ({ id, type, at: new Date().toISOString(), group: { revision: 1, course: 'JS', startsOn: '2026-12-01', endsOn: null, note: '', archived: false, mentorId: null, mentor: null, supportId: null, support: null, studentCodes: [], ...g } });
const sale = (id, code, name) => ({ id, type: 'student.sale', at: '2026-12-26T09:00:00Z', code, name, phone: null, status: 'paid', reason: null });

test('заморозка, отчисление и повторное обучение не откатываются обменом с CRM; заново добавили в CRM — вернулся', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const m = await staff.create({ name: 'Мээрим Менеджер', login: 'cf-m', role: 'manager' });
    await call('POST', '/api/teacher/logout'); await call('POST', '/api/teacher/login', { login: 'cf-m', password: m.password });
    await crm.apply('students', 'student.sale', sale(9801, 'Cf1Aa1', 'Асанова Алина'));
    await crm.apply('students', 'student.sale', sale(9802, 'Cf2Bb2', 'Беков Тимур'));
    await crm.apply('students', 'student.sale', sale(9803, 'Cf3Cc3', 'Орозова Айым'));
    const all = ['Cf1Aa1', 'Cf2Bb2', 'Cf3Cc3'];
    await crm.apply('groups', 'group.snapshot', ev(9810, 'group.snapshot', { id: G1, name: 'Обмен-1', studentCodes: all }));
    await crm.apply('groups', 'group.created', ev(9811, 'group.created', { id: G2, name: 'Обмен-2' }));
    await crm.seatAll();
    const db = await getDb();
    const st = (name) => db.get('SELECT s.id, s.archived, s.left_reason, g.title FROM students s JOIN study_groups g ON g.id = s.group_id WHERE s.full_name = ? ORDER BY s.created_at DESC, s.archived LIMIT 1', [name]);
    const [a, b, c] = [await st('Асанова Алина'), await st('Беков Тимур'), await st('Орозова Айым')];
    assert.equal(a.title, 'Обмен-1');
    const g2 = (await db.get('SELECT id FROM study_groups WHERE crm_id = ?', [G2])).id;
    await new Promise((r) => setTimeout(r, 5));
    assert.equal((await call('POST', `/api/manager/students/${a.id}/freeze`, { why: 'health', until: Date.now() + 30 * 864e5 })).status, 200);
    assert.equal((await call('PATCH', `/api/manager/students/${b.id}`, { archived: true, leftReason: 'money' })).status, 200);
    const re = await call('POST', `/api/manager/students/${c.id}/restudy`, { groupId: g2, reason: 'repeat' });
    assert.equal(re.status, 200, JSON.stringify(re.data));

    // обмен идёт дальше: повтор состава и событие о группе с тем же составом
    await crm.seatAll();
    await crm.apply('groups', 'group.updated', ev(9812, 'group.updated', { id: G1, name: 'Обмен-1', revision: 2, studentCodes: all }));
    const r = await crm.seatAll();
    assert.deepEqual([r.placed, r.moved, r.skipped], [0, 0, []]);
    assert.deepEqual([Number((await st('Асанова Алина')).archived), (await st('Асанова Алина')).left_reason], [1, 'freeze'], 'заморожена, как решил менеджер');
    assert.deepEqual([Number((await st('Беков Тимур')).archived), (await st('Беков Тимур')).left_reason], [1, 'money'], 'отчислен, как решил менеджер');
    const again = await db.get('SELECT group_id, archived FROM students WHERE id = ?', [re.data.id]);
    assert.deepEqual([again.group_id, Number(again.archived)], [g2, 0], 'повторное обучение осталось в новой группе');
    const hist = async (id) => (await call('GET', '/api/manager/students/' + id)).data.history.map((e) => e.kind);
    assert.deepEqual(await hist(a.id), ['freeze'], 'в истории одна заморозка, без «возвращён»');

    // в CRM убрали и добавили снова — это уже новое решение CRM: ученик вернулся
    await new Promise((x) => setTimeout(x, 5));
    await crm.apply('groups', 'group.members', ev(9813, 'group.members', { id: G1, name: 'Обмен-1', revision: 3, studentCodes: ['Cf1Aa1', 'Cf3Cc3'] }));
    await crm.apply('groups', 'group.members', ev(9814, 'group.members', { id: G1, name: 'Обмен-1', revision: 4, studentCodes: all }));
    await crm.seatAll();
    assert.equal(Number((await st('Беков Тимур')).archived), 0, 'снова в CRM — снова учится');
    // перевели в CRM замороженную в другую группу — тоже новое решение: учится там
    await crm.apply('groups', 'group.members', ev(9815, 'group.members', { id: G2, name: 'Обмен-2', revision: 2, studentCodes: ['Cf1Aa1'] }));
    await crm.seatAll();
    assert.deepEqual([(await st('Асанова Алина')).title, Number((await st('Асанова Алина')).archived)], ['Обмен-2', 0]);
  } finally { server.close(); }
});
