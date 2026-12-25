// Урок и расписание групп без менеджера (25.12, Кирилл: «У 14 тот же урок, что у 15», «Сам исправь без менеджера быстро»)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import { getDb } from '../../server/db.js';
import * as groups from '../../server/services/groups.js';
import * as program from '../../server/services/program.js';
import { fill, gaps, studentsCheck } from '../../server/services/group-setup.js';

const TUE = [2, 4, 6].map((d) => ({ d, t: '19:00' }));
const next = async (g) => (await program.program(g.id)).current.map((l) => l.id).join();

test('14 встаёт на урок 15 и получает её расписание; 16 и 17 — своё; заданное не меняется, второй раз не трогаем', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const mk = async (title, position) => (await call('POST', '/api/teacher/groups', { title, students: '', position })).data;
    const g14 = await mk('Fullstack-14', 'react/01'), g15 = await mk('Fullstack-15', 'react/03'), g16 = await mk('Fullstack-16', 'js/14'), g17 = await mk('Fullstack-17', 'js/05'), g18 = await mk('Fullstack-18');
    const db = await getDb();
    await program.setStretch(g14.id, true);
    // урок 14 проведён без трансляции: дата и способ должны остаться
    await db.run("UPDATE group_lessons SET source = 'nobroadcast', at = 1000 WHERE group_id = ? AND lesson_id = 'js/14'", [g14.id]);
    await groups.setSchedule(g15.id, TUE);
    await groups.setSchedule(g17.id, [{ d: 1, t: '10:00' }]); // человек поставил своё
    await groups.setJoint(g14.id, g15.id);
    await db.run('DELETE FROM group_lessons WHERE group_id = ?', [g18.id]);
    assert.deepEqual(await gaps(), { all: 5, noLesson: 1, noSchedule: 3, plannedNoSchedule: 0, pairsApart: 1 });

    await fill();
    assert.equal(await next(g14), 'react/03'); assert.equal(await next(g15), 'react/03', '15 не сдвинулась');
    const m = await db.get("SELECT source, at FROM group_lessons WHERE group_id = ? AND lesson_id = 'js/14'", [g14.id]);
    assert.deepEqual([m.source, Number(m.at)], ['nobroadcast', 1000], 'история 14 цела');
    assert.deepEqual((await groups.get(g14.id)).schedule, TUE);
    assert.deepEqual((await groups.get(g16.id)).schedule.map((x) => x.d + x.t), ['119:00', '319:00', '519:00']);
    assert.deepEqual((await groups.get(g17.id)).schedule, [{ d: 1, t: '10:00' }], 'своё расписание не тронуто');
    assert.deepEqual(await gaps(), { all: 5, noLesson: 1, noSchedule: 0, plannedNoSchedule: 0, pairsApart: 0 }, 'у 18 осталось указать урок')
    assert.deepEqual((await groups.get(g18.id)).schedule, TUE, '18: вт, чт, сб 19:00');

    // менеджер потом поменял урок 14 — сайт с ним не спорит
    await program.setPosition(g14.id, 'react/02'); await fill();
    assert.equal(await next(g14), 'react/02');
    // группа ушла дальше партнёра — назад не двигаем
    assert.equal(await program.catchUp(g15.id, g14.id), 'ahead'); assert.equal(await next(g15), 'react/03');
    // у пары нет урока совсем — берёт у партнёра
    await groups.setJoint(g18.id, g16.id); await fill();
    assert.equal(await next(g18), 'js/14'); assert.equal((await groups.get(g18.id)).schedule.length, 3);
  } finally { server.close(); }
});

test('сверка учеников с CRM: числа по каждому случаю, без имён и кодов', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const db = await getDb();
    const mk = async (title, students) => (await call('POST', '/api/teacher/groups', { title, students, position: 'js/05' })).data;
    const a = await mk('Сверка А', 'Асанова Алина\nПетров Пётр\nУсенов Бекзат'), b = await mk('Сверка Б', 'Осмонова Жылдыз');
    await db.run('UPDATE study_groups SET crm_id = ? WHERE id = ?', ['crm-a', a.id]); await db.run('UPDATE study_groups SET crm_id = ? WHERE id = ?', ['crm-b', b.id]);
    const id = (g, last) => g.students.find((s) => s.lastName === last).id;
    const add = async (code, sid, crm, phone = '+996700000000') => {
      await db.run('INSERT INTO crm_codes (code, name, phone, stage, updated_at, student_id) VALUES (?, ?, ?, ?, 1, ?)', [code, 'Имя' + code, phone, 'sale', sid]);
      if (crm) await db.run('INSERT INTO crm_members (code, group_crm, at) VALUES (?, ?, 1)', [code, crm]);
    };
    await add('ok1', id(a, 'Асанова'), 'crm-a'); await add('mv1', id(b, 'Осмонова'), 'crm-a'); await add('no1', null, 'crm-a', null);
    await add('gone1', id(a, 'Усенов'), 'crm-a'); await db.run('UPDATE students SET archived = 1 WHERE id = ?', [id(a, 'Усенов')]);
    await add('free1', null, null);
    await db.run("INSERT INTO crm_members (code, group_crm, at) VALUES ('nocard1', 'crm-a', 1), ('old1', 'crm-unknown', 1)");
    assert.deepEqual(await studentsCheck(), { inCrmGroups: 5, ok: 1, notPlaced: 1, otherGroup: 1, removedInLms: 1, noCard: 1, archivedGroup: 1, sharedRecord: 0, noPhone: 1, lmsOnly: 1, codesNoCrmGroup: 1 });
    const h = JSON.stringify((await call('GET', '/api/health?crm=1')).data);
    assert.ok(h.includes('"roster"') && !/ok1|Имя|Асанова/.test(h));
    assert.ok(!JSON.stringify((await call('GET', '/api/health')).data).includes('roster'));
  } finally { server.close(); }
});
