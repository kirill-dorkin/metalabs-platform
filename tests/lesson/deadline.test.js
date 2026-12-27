// Срок домашнего: до следующего урока группы, позже — «сдано позже» и на балл ниже (27.12, SPEC.md §7.39; docs/SCENARIOS.md).
// Кирилл: «на дз давалось время до след урока только, а дальше фиксировалось как сданное позже и от этого на балл меньше было»
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { startServer, takeTest } from './helpers.js';
import { getDb } from '../../server/db.js';
import * as work from '../../server/services/work.js';
import * as deadlines from '../../server/services/deadlines.js';
import * as groups from '../../server/services/groups.js';
import * as grades from '../../server/services/grades.js';
import * as settings from '../../server/services/settings.js';
import { program } from '../../server/services/program.js';
import { makeZip } from '../../web/app/zip-make.js';

const H = 3600_000, DAY = 24 * H;
const HW = fs.readFileSync(new URL('../../course/js/14/materials/homework.zip', import.meta.url));
const SOLVED = fs.readFileSync(new URL('../../course/js/14/teacher/homework-solution.js', import.meta.url), 'utf8');
const HTML = fs.readFileSync(new URL('../../course/js/14/materials/homework/index.html', import.meta.url), 'utf8');
const zip = async (script) => Buffer.from(await makeZip({ 'index.html': HTML, 'script.js': script }).arrayBuffer());

// вторник 6 октября 2026, 19:00 по Бишкеку: урок; пары вт, чт, сб
const TUE = Date.UTC(2026, 9, 6, 13), THU = TUE + 2 * DAY, SAT = TUE + 4 * DAY;
const SCHEDULE = [2, 4, 6].map((d) => ({ d, t: '19:00' }));

async function setup(call, { schedule = SCHEDULE, at = TUE, lesson = 'js/14' } = {}) {
  work.setWorkSince(0); deadlines.setDeadlineSince(0);
  await call('POST', '/api/teacher/login', { password: 'secret' });
  const g = (await call('POST', '/api/teacher/groups', { title: 'Срок-' + Math.random().toString(36).slice(2, 6), position: 'js/14', students: 'Асанова Алина\nБеков Тимур' })).data;
  const db = await getDb();
  await db.run('UPDATE study_groups SET schedule = ? WHERE id = ?', [JSON.stringify(schedule), g.id]);
  await db.run('UPDATE students SET created_at = ? WHERE group_id = ?', [TUE - 30 * DAY, g.id]);
  await db.run('UPDATE group_lessons SET at = ? WHERE group_id = ?', [TUE - 30 * DAY, g.id]); // место в программе указали до урока
  await meet(g.id, lesson, at);
  const link = (await call('POST', `/api/teacher/students/${g.students[0].id}/report-link`, {})).data;
  return { g, db, token: link.token, st: g.students[0] };
}
let n = 0;
async function meet(gid, lesson, at, minutes = 90) {
  const db = await getDb(), id = 'm' + ++n;
  await db.run('INSERT INTO class_meetings (id, room_code, group_id, lesson_id, started_at, ended_at, last_teacher_at, paused_ms, end_reason) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)', [id, 'r' + n, gid, lesson, at, at + minutes * 60_000, at + minutes * 60_000, 'stop']);
}
const due = async (gid, now, id = 'js/14') => { groups.forgetGroup(gid); const g = await groups.get(gid); return (await deadlines.ofGroup(g, await program(gid, now), now)).get(id) ?? null; };

test('срок — следующая пара: с отменой, переносом, забытой отменой и продолжением того же урока', async () => {
  const { call, server } = await startServer();
  try {
    const { g, db } = await setup(call);
    assert.equal(await due(g.id, TUE + 3 * H), THU, 'урок во вторник: сдать до четверга');
    // четверг отменили — до субботы; перенесли на пятницу — до пятницы
    const change = (kind, to) => db.run('INSERT INTO session_changes (group_id, slot_at, kind, to_at, created_at) VALUES (?, ?, ?, ?, ?)', [g.id, THU, kind, to, TUE]);
    await change('cancel', null);
    assert.equal(await due(g.id, TUE + 3 * H), SAT);
    await db.run('DELETE FROM session_changes WHERE group_id = ?', [g.id]);
    await change('move', THU + DAY);
    assert.equal(await due(g.id, TUE + 3 * H), THU + DAY);
    await db.run('DELETE FROM session_changes WHERE group_id = ?', [g.id]);
    // четверг прошёл, а занятия не было и отменить забыли: срок не сгорел, а ушёл на субботу
    assert.equal(await due(g.id, THU + DAY), SAT);
    // в четверг продолжили тот же урок — до субботы; другой урок — до четверга
    await meet(g.id, 'js/14', THU);
    assert.equal(await due(g.id, THU + DAY), SAT);
    await db.run('DELETE FROM class_meetings WHERE group_id = ? AND started_at = ?', [g.id, THU]);
    await meet(g.id, 'js/15', THU + 5 * 60_000);
    assert.equal(await due(g.id, THU + DAY), THU);
  } finally { server.close(); }
});

test('срок через новогодние каникулы: урок 30 декабря сдают до 4 января, урок 29-го в паре вт-чт-сб — до 5-го', async () => {
  const { call, server } = await startServer();
  try {
    await settings.setHolidays(settings.HOLIDAYS); // startServer их убирает
    const at = (y, m, d, h) => Date.UTC(y, m, d, h - 6); // часы Бишкека
    const wed = at(2026, 11, 30, 17), a = await setup(call, { schedule: [1, 3, 5].map((d) => ({ d, t: '17:00' })), at: wed });
    assert.equal(await due(a.g.id, wed + 3 * H), at(2027, 0, 4, 17), 'пятница 1 января: каникулы, не урок');
    const tue = at(2026, 11, 29, 19), b = await setup(call, { at: tue });
    assert.equal(await due(b.g.id, tue + 3 * H), at(2027, 0, 5, 19));
    // в каникулы ничего не сгорело, после них сдано вовремя
    assert.equal(await due(a.g.id, at(2027, 0, 2, 12)), at(2027, 0, 4, 17));
  } finally { server.close(); }
});

test('без срока: группа без расписания, урок до ввода правила, новичок', async () => {
  const { call, server } = await startServer();
  try {
    const { g, db, st } = await setup(call, { schedule: [] });
    assert.equal(await due(g.id, TUE + DAY), null, 'нет расписания и следующего урока ещё не было');
    await meet(g.id, 'js/15', SAT);
    assert.equal(await due(g.id, SAT + H), SAT, 'следующий урок провели: он и есть срок');
    deadlines.setDeadlineSince(TUE + DAY);
    assert.equal(await due(g.id, SAT + H), null, 'урок до ввода правила сдают как раньше');
    deadlines.setDeadlineSince(0);
    await db.run('UPDATE students SET created_at = ? WHERE id = ?', [SAT, st.id]);
    groups.forgetGroup(g.id);
    const full = await groups.get(g.id), me = full.students.find((x) => x.id === st.id);
    assert.equal(await deadlines.ofLesson({ ...me, joinedAt: SAT, createdAt: SAT }, full, await program(g.id, SAT + H), 'js/14', SAT + H), null, 'урок был до прихода ученика');
  } finally { server.close(); }
});

test('сдано позже: на балл ниже и пометка; исправление после срока не опускает оценку, полученную вовремя', async () => {
  const { call, server } = await startServer();
  try {
    const { g, token, st, db } = await setup(call);
    await call('POST', '/api/teacher/logout');
    await takeTest(call, token, 3);
    // вовремя: полная работа — 5, без пометки
    let w = await work.submit(token, 'js/14', 'homework', await zip(SOLVED), THU - H);
    assert.deepEqual([w.homework.mark.grade, w.homework.mark.late, w.homework.deadline], [5, false, THU]);
    // после срока прислал пустую заготовку: оценка, полученная вовремя, остаётся
    w = await work.submit(token, 'js/14', 'homework', HW, THU + H);
    assert.deepEqual([w.homework.mark.grade, w.homework.mark.late], [5, true]);
    // другой ученик той же группы: первый раз сдал уже после начала следующего урока
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const second = (await call('POST', `/api/teacher/students/${g.students[1].id}/report-link`, {})).data.token;
    await call('POST', '/api/teacher/logout');
    await takeTest(call, second, 3);
    w = await work.submit(second, 'js/14', 'homework', await zip(SOLVED), THU + H);
    assert.deepEqual([w.homework.mark.grade, w.homework.mark.late], [4, true], 'всё сделано, но позже: 4 вместо 5');
    // самостоятельное с урока срока не имеет
    const joint = await work.submit(second, 'js/14', 'joint', fs.readFileSync(new URL('../../course/js/14/materials/joint.zip', import.meta.url)), THU + 10 * DAY);
    assert.equal(joint.joint.mark.late, false);
    // пометку видят учитель, менеджер и кабинет: одни и те же оценки (grades.js)
    const full = await groups.get(g.id), r = await grades.forStudent(full.students.find((x) => x.id === g.students[1].id), full, THU + 2 * H);
    assert.deepEqual([r.lessons[0].parts.homework.mark, r.lessons[0].parts.homework.late, r.lessons[0].deadline], [4, true, THU]);
    // преподаватель поставил свою оценку: она остаётся как есть
    const row = await db.get("SELECT id FROM work_submissions WHERE student_id = ? AND part = 'homework'", [g.students[1].id]);
    assert.equal((await work.grade(row.id, { name: 'Учитель', role: 'teacher' }, { grade: 5 })).grade, 5);
    assert.ok(st);
  } finally { server.close(); }
});
