// Проверка прав доступа 27.12: чужое имя не даёт чужого кабинета и чужого теста.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import { getDb } from '../../server/db.js';

test('гость под именем одноклассника не получает его кабинет, когда тот заполняет анкету', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'FS-1', students: 'Беков Тимур', position: 'js/14' })).data;
    const code = (await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id })).data.code;
    const inv = await call('POST', `/api/teacher/groups/${g.id}/invites`, { list: 'Алина +996 704 932 742' });
    assert.equal(inv.status, 200, JSON.stringify(inv.data));
    const token = (await (await getDb()).get('SELECT token FROM enroll_invites WHERE group_id = ?', [g.id])).token;
    const pub = (await startAnon()).call;
    for (const [device, notMe] of [['chuzhoy', true], ['svoy', true]]) assert.equal((await pub('POST', `/api/live/${code}/guest`, { device, name: 'Асанова Алина', notMe })).status, 200);
    const a = await pub('POST', `/api/anketa/${token}`, { lastName: 'Асанова', firstName: 'Алина', middleName: 'Бакытовна', mode: 'class', birth: '01.02.2005', phone: '+996 704 932 742', parentName: 'Мээрим', parentPhone: '+996 995 016 116', consent: true, aim: 'job', chose: ['program'], device: 'svoy' });
    assert.equal(a.status, 200, JSON.stringify(a.data));
    const enter = async (device) => JSON.stringify((await pub('POST', '/api/enter/device', { device })).data);
    assert.match(await enter('svoy'), /Асанова/, 'свой телефон узнаётся');
    assert.doesNotMatch(await enter('chuzhoy'), /Асанова/, 'чужой телефон кабинет не открывает');
    const left = await (await getDb()).get('SELECT COUNT(*) AS n FROM lesson_guests WHERE student_id IS NULL');
    assert.equal(Number(left.n), 0, 'занятия гостем по-прежнему засчитаны');
  } finally { server.close(); anons.forEach((s) => s.close()); }
});

test('совместные группы: под именем ученика второй группы итоговый тест без входа не начать', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const mk = async (title, students) => (await call('POST', '/api/teacher/groups', { title, students, position: 'react/03' })).data;
    const a = await mk('FS-14', 'Асанова Алина'), b = await mk('FS-15', 'Иванова Айпери');
    assert.equal((await call('PATCH', `/api/manager/groups/${b.id}`, { jointWith: a.id })).status, 200);
    const s = (await call('POST', '/api/teacher/sessions', { block: 'js', groupId: a.id, variants: false })).data;
    if (s.status === 'draft') await call('POST', `/api/teacher/sessions/${s.id}/open`, {});
    const pub = (await startAnon()).call;
    const join = (lastName, firstName, device) => pub('POST', '/api/exam/join', { code: s.code, lastName, firstName, device, confirm: true, manual: true });
    assert.equal((await join('Асанова', 'Алина', 'x1')).status, 409, 'своя группа');
    const r = await join('Иванова', 'Айпери', 'x2');
    assert.equal(r.status, 409, 'вторая группа: ' + JSON.stringify(r.data));
    assert.match(r.data.error, /войдите номером телефона/);
  } finally { server.close(); anons.forEach((s) => s.close()); }
});

const anons = [];
async function startAnon() { const x = await startServer(); anons.push(x.server); return x; }
