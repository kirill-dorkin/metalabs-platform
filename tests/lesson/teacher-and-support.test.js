// Преподаватель в одной группе основной, в другой саппорт (23.12, SPEC.md §7.36; Кирилл: «Бывает человек и учитель у одних групп
// и саппорт у других», «Пусть будет преподаватель роль, а у группы как основной преподаватель или как саппорт»).
// Сценарий: docs/SCENARIOS.md «Преподаватель: основной в одной группе, саппорт в другой»
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import { getDb } from '../../server/db.js';
import * as staff from '../../server/services/staff.js';

const DAY = 864e5, M = 60_000;

test('преподаватель: основной в группе 1 и саппорт в группе 2 — видит обе, права в каждой по своему месту', async () => {
  const { call, server } = await startServer();
  try {
    const db = await getDb();
    const mgr = await staff.create({ name: 'Менеджер Айгерим', login: 'ts-m', role: 'manager' });
    const a = await staff.create({ name: 'Преподаватель Азамат', login: 'ts-a', role: 'teacher' });
    const b = await staff.create({ name: 'Преподаватель Бакыт', login: 'ts-b', role: 'teacher' });
    // старая строка с ролью «саппорт» (до 23.12) читается как преподаватель
    const old = await staff.create({ name: 'Бывший саппорт', login: 'ts-o', role: 'support' });
    assert.equal(old.role, 'teacher');
    await db.run("UPDATE staff SET role = 'support' WHERE id = ?", [old.id]);
    assert.equal((await staff.byId(old.id)).role, 'teacher', 'роль «саппорт» из старой базы — преподаватель');

    await call('POST', '/api/teacher/login', { login: 'ts-m', password: mgr.password });
    const g1 = (await call('POST', '/api/manager/groups', { title: 'Своя 1', position: 'js/14', students: 'Первый Ученик' })).data;
    const g2 = (await call('POST', '/api/manager/groups', { title: 'Саппорт 2', position: 'js/14', students: 'Второй Ученик' })).data;
    assert.equal((await call('PUT', `/api/manager/groups/${g1.id}/teacher`, { teacherId: a.id })).status, 200);
    assert.equal((await call('PUT', `/api/manager/groups/${g2.id}/teacher`, { teacherId: b.id })).status, 200);
    const r = await call('PUT', `/api/manager/groups/${g2.id}/support`, { supportId: a.id });
    assert.equal(r.status, 200, 'преподаватель — саппорт другой группы: ' + JSON.stringify(r.data));
    // один человек в группе — либо основной, либо саппорт
    const both = await call('PUT', `/api/manager/groups/${g2.id}/support`, { supportId: b.id });
    assert.equal(both.status, 400);
    assert.match(both.data.error, /и основным преподавателем, и саппортом/);
    assert.equal((await call('PUT', `/api/manager/groups/${g2.id}/teacher`, { teacherId: a.id })).status, 400);
    assert.equal((await call('PUT', `/api/manager/groups/${g1.id}/support`, { supportId: old.id })).status, 200, 'бывший саппорт — тоже в выборе');
    const list = (await call('GET', '/api/manager/groups')).data;
    for (const k of ['teachers', 'supports']) for (const p of [a, b, old]) assert.ok(list[k].some((x) => x.id === p.id), `${k}: ${p.name}`);
    await call('POST', '/api/teacher/logout');

    // новый сотрудник с ролью «саппорт» (старый клиент) заводится преподавателем
    await call('POST', '/api/teacher/login', { password: 'secret' });
    assert.equal((await call('POST', '/api/teacher/staff', { name: 'Новый', login: 'ts-n', role: 'support' })).data.role, 'teacher');
    await call('POST', '/api/teacher/logout');

    const s1 = (await db.get('SELECT id FROM students WHERE group_id = ?', [g1.id])).id;
    const s2 = (await db.get('SELECT id FROM students WHERE group_id = ?', [g2.id])).id;
    await db.run('UPDATE students SET parent_phone = ?, parent_name = ? WHERE id IN (?, ?)', ['996700111222', 'Гульнара', s1, s2]);
    const start = Date.now() - 2 * DAY;
    for (const [id, g] of [['tsm1', g1.id], ['tsm2', g2.id]]) {
      await db.run('INSERT INTO class_meetings (id, room_code, group_id, lesson_id, started_at, ended_at, last_teacher_at) VALUES (?, ?, ?, ?, ?, ?, ?)', [id, 'r-' + id, g, 'js/14', start, start + 80 * M, start + 80 * M]);
    }

    await call('POST', '/api/teacher/login', { login: 'ts-a', password: a.password });
    const me = (await call('GET', '/api/teacher/me')).data.user;
    assert.deepEqual([me.role, me.teachGroups, me.supportGroups], ['teacher', [g1.id], [g2.id]]);
    assert.deepEqual((await call('GET', '/api/teacher/groups')).data.map((x) => x.id).sort(), [g1.id, g2.id].sort(), 'видит обе группы');
    // в группе 2 — как саппорт: родителя видит, кода ученика нет; в группе 1 — как учитель: ни кода, ни родителя
    const c2 = (await call('GET', `/api/teacher/students/${s2}/report`)).data.student;
    assert.equal(c2.pin, undefined);
    assert.equal(c2.parentPhone, '996700111222', 'саппорт связывается с родителем');
    const c1 = (await call('GET', `/api/teacher/students/${s1}/report`)).data.student;
    assert.equal(c1.pin, undefined);
    assert.equal(c1.parentPhone, undefined, 'основному преподавателю родитель не нужен (21.12)');
    // посещаемость подтверждает саппорт своей группы; в группе, где он основной, — нет (как у учителя)
    const ok = await call('POST', '/api/teacher/meetings/tsm2/confirm');
    assert.equal(ok.status, 200, JSON.stringify(ok.data));
    assert.equal(ok.data.check.roleWord, 'саппорт');
    assert.equal((await call('POST', '/api/teacher/meetings/tsm1/confirm')).status, 403);
    // «Требуют внимания» — только группы, где он саппорт
    assert.deepEqual((await call('GET', '/api/teacher/support')).data.groups.map((x) => x.id), [g2.id]);
    // утечек нет (проверка безопасности 23.12): код ученика не приходит ни в одном ответе; в ответе о группе 2 (как саппорт)
    // нет учеников группы 1 с их родителями; в списках без группы (как учитель) нет родителей группы 2
    const pins = (await db.all('SELECT pin FROM students WHERE id IN (?, ?)', [s1, s2])).map((x) => x.pin).filter(Boolean);
    assert.equal(pins.length, 2, 'у учеников есть коды');
    const g2view = JSON.stringify((await call('GET', `/api/teacher/groups/${g2.id}`)).data);
    assert.match(g2view, /996700111222/, 'в группе 2 родитель виден');
    assert.ok(!g2view.includes(s1) && !g2view.includes('Первый Ученик'), 'ученика группы 1 в ответе о группе 2 нет');
    const supView = JSON.stringify((await call('GET', '/api/teacher/support')).data);
    assert.ok(!supView.includes(s1) && !supView.includes('Своя 1'), '«Требуют внимания» — без группы 1');
    const lists = await Promise.all(['/api/teacher/groups', '/api/teacher/groups-board', '/api/teacher/todo', `/api/teacher/groups/${g1.id}`].map(async (u) => JSON.stringify((await call('GET', u)).data)));
    for (const [i, body] of lists.entries()) assert.ok(!body.includes('996700111222'), `без названной группы 2 — вырезка учителя: ${i}`);
    for (const body of [g2view, supView, ...lists]) for (const pin of pins) assert.ok(!body.includes(`"${pin}"`), 'кода ученика нет');
    // «связался»: в группе 2 — как саппорт, в группе 1 — как учитель
    assert.equal((await call('POST', `/api/teacher/students/${s2}/contact`, {})).data.contact.roleWord, 'саппорт');
    assert.equal((await call('POST', `/api/teacher/students/${s1}/contact`, {})).data.contact.roleWord, 'учитель');
    await call('POST', '/api/teacher/logout');

    // основной преподаватель группы 2 саппортские права в ней не получает
    await call('POST', '/api/teacher/login', { login: 'ts-b', password: b.password });
    assert.equal((await call('POST', '/api/teacher/meetings/tsm2/confirm')).status, 403);
    assert.equal((await call('GET', `/api/teacher/students/${s2}/report`)).data.student.parentPhone, undefined);
  } finally { server.close(); }
});
