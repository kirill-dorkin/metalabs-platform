// Подготовка к уроку (SPEC.md, модуль 9): список из содержания курса, ученик по ссылке группы — «Всё готово», преподаватель видит кто.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import * as att from '../../server/services/attendance.js';
import { itemsFor } from '../../server/services/prep.js';

test('подготовка: TS #1 — Node.js и npm install; ученик подтверждает, преподаватель видит', async () => {
  assert.deepEqual(itemsFor('ts/01').map((x) => x.key), ['node', 'install']);
  assert.deepEqual(itemsFor('git/01').map((x) => x.key), ['git', 'github', 'gitname']);
  assert.deepEqual(itemsFor('js/21').map((x) => x.key), ['liveserver']);
  assert.deepEqual(itemsFor('js/05'), []);
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Подготовка 15', students: 'Асанова Алина\nБеков Тимур', position: 'ts/01' })).data;
    const code = (await call('POST', '/api/live/create', { lesson: 'ts/01', group: g.id })).data.code;
    let me = (await call('GET', `/api/live/${code}/prep?device=d0`)).data;
    assert.equal(me.items.length, 2); assert.equal(me.ready, false); assert.equal(me.known, false);
    assert.equal((await call('POST', `/api/live/${code}/prep`, { device: 'd0' })).status, 403, 'сначала код ученика');
    await att.beat(code, { device: 'd0', pin: g.students[0].pin, visible: true }, '1.2.3.4');
    assert.equal((await call('POST', `/api/live/${code}/prep`, { device: 'd0' })).status, 200);
    me = (await call('GET', `/api/live/${code}/prep?device=d0`)).data;
    assert.equal(me.ready, true);
    const t = (await call('GET', `/api/teacher/lessons/ts/01/prep?group=${g.id}`)).data;
    assert.deepEqual(t.students.map((s) => s.ready), [true, false]);
  } finally { server.close(); }
});
