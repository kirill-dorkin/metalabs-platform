// 22.12, Кирилл: «статистика пусть с этого момента у них начнётся… чтобы не было: ученика только добавили, а у него отвратительная
// статистика из-за занятий и заданий, которых у него фактически не было». Сценарий: docs/SCENARIOS.md «Новичок в идущей группе»
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import { getDb } from '../../server/db.js';
import * as groups from '../../server/services/groups.js';
import { studentsTable } from '../../server/services/students.js';
import { studentReport } from '../../server/services/analytics.js';
import { progressOf } from '../../server/services/manager.js';

const DAY = 864e5;

test('новичок в идущей группе: уроки до его прихода не считаются долгом, пройденный потом тест засчитывается', async () => {
  const { server } = await startServer();
  try {
    const db = await getDb();
    const g = await groups.create({ title: 'Новички 22', students: 'Старов Илья' });
    const old = g.students[0];
    await db.run('UPDATE students SET created_at = ? WHERE id = ?', [Date.now() - 30 * DAY, old.id]);
    const quiz = (id, lesson, st, name, at, percent) => db.run(`INSERT INTO quiz_attempts (id, lesson_id, token, full_name, name_key, status, created_at, layout, answers, percent, group_id, student_id)
      VALUES (?, ?, ?, ?, ?, 'done', ?, '{}', '{}', ?, ?, ?)`, [id, lesson, 'tok' + id, name, name.toLowerCase(), at, percent, g.id, st]);
    // два урока неделю назад: старый ученик сдал тесты
    await quiz('nc1', 'html/01', old.id, 'Старов Илья', Date.now() - 8 * DAY, 90);
    await quiz('nc2', 'html/02', old.id, 'Старов Илья', Date.now() - 7 * DAY, 85);
    // новичок пришёл сегодня (менеджер поставил в группу)
    const nw = (await groups.addStudents(g.id, { students: 'Новикова Алия' })).added?.[0] || (await groups.get(g.id)).students.find((s) => s.fullName === 'Новикова Алия');
    const fresh = await groups.get(g.id);
    let row = (await studentsTable(0, fresh)).rows.find((r) => r.studentId === nw.id);
    assert.equal(row.lessons, 0, 'уроки до прихода — не долг: «прошёл 0 из 0», а не «0 из 2»');
    let rep = await studentReport(nw.id);
    assert.deepEqual(rep.lessons.filter((l) => !l.exam).map((l) => l.id), [], 'в таблице по урокам нет уроков до прихода');
    assert.equal(rep.lessonsTotal, 0);
    assert.equal(progressOf(rep).tests.lessons, 0, 'у менеджера: «тестов не было», а не «0 из 2»');
    assert.equal((await studentsTable(0, fresh)).rows.find((r) => r.studentId === old.id).lessons, 2, 'старому ученику оба урока по-прежнему в счёт');
    // прошлое открыто: новичок сам прошёл тест старого урока — засчитывается
    await quiz('nc3', 'html/01', nw.id, 'Новикова Алия', Date.now(), 80);
    row = (await studentsTable(0, fresh)).rows.find((r) => r.studentId === nw.id);
    assert.equal(row.lessons, 1, 'пройденный потом тест старого урока идёт в зачёт');
    assert.equal(row.passed, 1);
    rep = await studentReport(nw.id);
    assert.deepEqual(rep.lessons.filter((l) => !l.exam).map((l) => l.id), ['html/01']);
  } finally { server.close(); }
});
