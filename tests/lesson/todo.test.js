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

    // 21.11: проверочная трансляция на минуту — не урок, саппорту отправлять нечего
    const code = (await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id })).data.code;
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } });
    await call('POST', `/api/live/${code}/stop`, {});
    assert.ok(!(await kinds(g.id)).includes('support'), 'проверка на минуту — не урок');
    const db = await getDb(), H = 3600_000;
    await db.run('UPDATE class_meetings SET started_at = started_at - ?, last_teacher_at = last_teacher_at - ?, ended_at = ended_at - ? WHERE room_code = ?', [2 * H, 2 * H, 2 * H, code]);
    // занятие (40 минут) прошло, саппорту не отправлено → «Отправить»; отправили — ушло
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } });
    await db.run('UPDATE class_meetings SET started_at = started_at - ? WHERE room_code = ? AND ended_at IS NULL', [40 * 60_000, code]);
    await call('POST', `/api/live/${code}/stop`, {});
    const sup = (await todo()).find((x) => x.group === g.id && x.kind === 'support');
    assert.ok(sup && sup.support && /JavaScript #14/.test(sup.text), 'саппорту не отправлено');
    assert.equal((await todo())[0].kind, 'support', 'самое срочное — первым');
    const m = await db.get('SELECT id FROM class_meetings WHERE room_code = ? ORDER BY started_at DESC LIMIT 1', [code]);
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

// 22.11 (docs/TZ.md 3.5): урок прошёл без записи — дело «Добавьте запись урока»; запись или «записи нет» — дело уходит
test('дела: «Добавьте запись урока» после урока без записи; добавили или «записи нет» — дела нет', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Запись-дело', position: 'js/14', students: 'Асанова Алина' })).data;
    await call('PUT', `/api/teacher/groups/${g.id}/schedule`, { schedule: [{ d: 2, t: '19:00' }] });
    const db = await getDb();
    const st = Date.now() - 3 * 3600_000;
    await db.run('INSERT INTO class_meetings (id, room_code, group_id, lesson_id, started_at, ended_at, last_teacher_at) VALUES (?, ?, ?, ?, ?, ?, ?)', ['td-rec', 'TDREC', g.id, 'js/14', st, st + 80 * 60_000, st + 80 * 60_000]);
    const mine = async () => (await call('GET', '/api/teacher/todo')).data.filter((x) => x.group === g.id);
    const rec = (await mine()).find((x) => x.kind === 'record');
    assert.ok(rec, 'дело есть');
    assert.match(rec.text, /^Добавьте запись урока: JavaScript #14/);
    assert.equal(rec.href, `/teacher/#/l/js/14?g=${g.id}&tab=after`);
    const order = (await mine()).map((x) => x.kind);
    assert.ok(order.indexOf('record') < order.indexOf('care') || !order.includes('care'), 'после «саппорту», перед «вниманием»');
    await call('POST', `/api/teacher/groups/${g.id}/lessons/js/14/recording`, { none: true });
    assert.ok(!(await mine()).some((x) => x.kind === 'record'), '«записи нет» — дело ушло');
  } finally { server.close(); }
});
