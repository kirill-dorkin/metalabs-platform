// «Дела» на «Сегодня» (20.11): по всем группам одним списком, у каждого дела кнопка; сделали — дело уходит
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import { getDb } from '../../server/db.js';

test('дела: нет места в программе, нет расписания, саппорту не отправлено, анкета — и уходят, когда сделаны', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Дела-15', position: 'js/14', students: 'Асанова Алина' })).data;
    const raw = (await call('POST', '/api/teacher/groups', { title: 'Дела-без-места', students: '' })).data;
    const todo = async () => (await call('GET', '/api/teacher/todo')).data;
    const kinds = async (id) => (await todo()).filter((x) => x.group === id).map((x) => x.kind);

    assert.deepEqual(await kinds(raw.id), ['program'], 'без места в программе — только «указать»');
    assert.ok((await kinds(g.id)).includes('schedule'), 'нет расписания');
    await call('PUT', `/api/teacher/groups/${g.id}/schedule`, { schedule: [{ d: 2, t: '19:00' }] });
    assert.ok(!(await kinds(g.id)).includes('schedule'), 'задали — дело ушло');

    // занятие прошло, саппорту не отправлено → «Отправить»; отправили — ушло
    const code = (await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id })).data.code;
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } });
    await call('POST', `/api/live/${code}/stop`, {});
    const sup = (await todo()).find((x) => x.group === g.id && x.kind === 'support');
    assert.ok(sup && sup.support && /JavaScript #14/.test(sup.text), 'саппорту не отправлено');
    assert.equal((await todo())[0].kind, 'support', 'самое срочное — первым');
    const m = await (await getDb()).get('SELECT id FROM class_meetings WHERE room_code = ?', [code]);
    await call('POST', `/api/teacher/meetings/${m.id}/share`, { hours: 1 });
    assert.ok(!(await kinds(g.id)).includes('support'), 'отправили — ушло');

    // анкета: ссылки созданы, никто не заполнил
    await call('POST', `/api/teacher/groups/${g.id}/invites`, { list: 'Даулет +996 704 932 742\nБилал 0509 208 079' });
    const ank = (await todo()).find((x) => x.group === g.id && x.kind === 'anketa');
    assert.match(ank.text, /2 из 2/);
    assert.equal(ank.href, `/teacher/#/groups/${g.id}?tab=students&box=anketaBox`);
    assert.equal((await call('GET', '/api/teacher/todo', undefined, { cookie: '' })).status, 401, 'без входа — нельзя');
  } finally { server.close(); }
});
