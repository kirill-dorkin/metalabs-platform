// Разминка в аналитике (модуль 4): доля верных на вопросы прошлых уроков и навыки, поднявшиеся после повтора
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import { getDb } from '../../server/db.js';

test('разминка: верно 50%, «querySelector» после повтора вырос у одного ученика', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Эффект 16', students: 'Асанова Алина\nБеков Тимур', position: 'js/16' })).data;
    const db = await getDb();
    const t0 = Date.now() - 10 * 864e5;
    // тест JS #14: оба ошиблись в «find»
    for (const [i, s] of g.students.entries()) {
      await db.run("INSERT INTO quiz_attempts (id, lesson_id, token, full_name, name_key, status, created_at, finished_at, layout, answers, result, student_id) VALUES (?, 'js/14', ?, 'x', 'x', 'done', ?, ?, '{}', '{}', ?, ?)",
        ['e' + i, 'te' + i, t0, t0, JSON.stringify({ items: [{ id: 'q1', correct: false }] }), s.id]);
    }
    // занятие JS #15: разминка по «find» — Асанова верно, Беков нет; вопрос самого урока js/15 в разминку не идёт
    await db.run('INSERT INTO class_meetings (id, room_code, group_id, lesson_id, started_at, ended_at, last_teacher_at) VALUES (?, ?, ?, ?, ?, ?, ?)', ['mw', 'RW', g.id, 'js/15', t0 + 3 * 864e5, t0 + 3 * 864e5 + 3600_000, t0 + 3 * 864e5 + 3600_000]);
    for (const [i, s] of g.students.entries()) {
      await db.run('INSERT INTO poll_answers (meeting_id, slide, round, student_id, choice, correct, skill, device, at) VALUES (?, 2, 1, ?, ?, ?, ?, NULL, ?)', ['mw', s.id, i ? 1 : 0, i ? 0 : 1, 'js/14:find', t0 + 3 * 864e5 + 60_000]);
      await db.run('INSERT INTO poll_answers (meeting_id, slide, round, student_id, choice, correct, skill, device, at) VALUES (?, 9, 1, ?, 0, 1, ?, NULL, ?)', ['mw', s.id, 'js/15:x', t0 + 3 * 864e5 + 600_000]);
    }
    const w = (await call('GET', `/api/teacher/groups/${g.id}/skills`)).data.warmup;
    assert.equal(w.answered, 2); assert.equal(w.rate, 50);
    assert.deepEqual(w.improved.map((x) => [x.id, x.students]), [['js/14:find', 1]]);
  } finally { server.close(); }
});
