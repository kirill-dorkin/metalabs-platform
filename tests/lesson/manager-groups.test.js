// 22.12, Кирилл: «надо, что бы менеджер имел возможность создания групп и полный контроль». Группы из CRM не приходят
// (ТЗ CRM: в событиях нет курса и группы), учеников в группы ставит менеджер: значит, и группы заводит он.
// Сценарий: docs/SCENARIOS.md «Менеджер заводит группу и управляет ею»
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';

function client(base) {
  let cookie = '';
  return async (method, path, body) => {
    const r = await fetch(base + path, { method, headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { cookie } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
    const set = r.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0];
    return { status: r.status, data: await r.json().catch(() => null) };
  };
}

test('менеджер создаёт группу с учителем и расписанием, переименовывает, добавляет учеников, отправляет в архив; учителю это закрыто', async () => {
  const { call: owner, server } = await startServer();
  const base = `http://localhost:${server.address().port}`;
  const [mgr, teacher] = [client(base), client(base)];
  try {
    await owner('POST', '/api/teacher/login', { password: 'secret' });
    const acc = {};
    for (const [login, name, role] of [['mg-t', 'Нур Учитель', 'teacher'], ['mg-m', 'Айгерим', 'manager']]) acc[login] = (await owner('POST', '/api/teacher/staff', { name, login, role })).data;
    await mgr('POST', '/api/teacher/login', { login: 'mg-m', password: acc['mg-m'].password });
    await teacher('POST', '/api/teacher/login', { login: 'mg-t', password: acc['mg-t'].password });

    assert.equal((await teacher('POST', '/api/manager/groups', { title: 'Чужая', position: 'html/01' })).status, 403, 'учитель групп не заводит');
    assert.equal((await mgr('POST', '/api/manager/groups', { title: 'Группа 30', position: 'нет/такого' })).status, 400, 'урок из программы');
    const made = await mgr('POST', '/api/manager/groups', { title: 'Группа 30', position: 'html/01', students: 'Асанова Алина\nБеков Тимур', teacherId: acc['mg-t'].id, schedule: [{ d: 2, t: '19:00' }, { d: 4, t: '19:00' }] });
    assert.equal(made.status, 200, JSON.stringify(made.data));
    const id = made.data.id;
    assert.equal((await mgr('POST', '/api/manager/groups', { title: 'группа 30', position: 'html/01' })).status, 409, 'название не повторяется');

    const list = (await mgr('GET', '/api/manager/groups')).data;
    const g = list.groups.find((x) => x.id === id);
    assert.deepEqual([g.title, g.teacherId, g.count, g.schedule.length], ['Группа 30', acc['mg-t'].id, 2, 2]);
    assert.ok(list.teachers.some((t) => t.id === acc['mg-t'].id) && !list.teachers.some((t) => t.id === acc['mg-m'].id), 'выбор учителя — только учителя');
    assert.deepEqual((await teacher('GET', '/api/teacher/groups')).data.map((x) => x.title), ['Группа 30'], 'группа сразу у учителя');

    assert.equal((await mgr('PATCH', `/api/manager/groups/${id}`, { title: 'Группа 30 (вечер)' })).status, 200);
    assert.equal((await mgr('PUT', `/api/manager/groups/${id}/schedule`, { schedule: [{ d: 6, t: '11:00' }] })).status, 200);
    assert.equal((await mgr('PUT', `/api/manager/groups/${id}/schedule`, { schedule: [{ d: 9, t: '11:00' }] })).status, 400);
    assert.equal((await mgr('POST', `/api/manager/groups/${id}/students`, { students: 'Кимов Олег' })).status, 200);
    const one = (await mgr('GET', `/api/manager/groups/${id}`)).data;
    assert.deepEqual([one.title, one.schedule, one.students.map((s) => s.fullName)], ['Группа 30 (вечер)', [{ d: 6, t: '11:00' }], ['Асанова Алина', 'Беков Тимур', 'Кимов Олег']]);

    assert.equal((await mgr('PATCH', `/api/manager/groups/${id}`, { archived: true })).status, 200);
    assert.equal((await mgr('GET', '/api/manager/groups')).data.groups.some((x) => x.id === id), false, 'в архиве — не в списке');
    assert.equal((await mgr('GET', '/api/manager/groups?archived=1')).data.groups.find((x) => x.id === id)?.archived, true, '«Показать группы в архиве»');
    assert.equal((await mgr('PATCH', `/api/manager/groups/${id}`, { archived: false })).status, 200, 'вернуть из архива');
  } finally { server.close(); }
});
