// Полный расклад успеваемости у менеджера (21.12, Кирилл: «столько дз сдал и насколько правильно, столько тестов к урокам прошёл,
// насколько сдавал промежуточные тесты, насколько корректно отвечает на вопросы внутри урока, такая посещаемость»).
// Сценарий: docs/SCENARIOS.md «Менеджер видит полный расклад по ученику»
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import { getDb } from '../../server/db.js';
import * as staff from '../../server/services/staff.js';
import { progressOf } from '../../server/services/manager.js';

test('расклад: домашка по лучшей попытке, тесты уроков, промежуточные тесты, вопросы на уроке', () => {
  const p = progressOf({
    practice: [
      { parts: { homework: { best: 4, total: 4 }, joint: { best: 3, total: 6 } } },
      { parts: { homework: { best: 2, total: 6 } } },
    ],
    lessons: [
      { id: 'js/13', exam: false, cell: { best: 90, tries: 1 } },
      { id: 'js/14', exam: false, cell: null },
      { id: 'mid1', title: 'Промежуточный тест: HTML', exam: true, cell: { best: 72, tries: 2 } },
      { id: 'mid2', title: 'Промежуточный тест: JS', exam: true, cell: null },
    ],
    lessonsTotal: 1, passed: 1, avg: 90, passPercent: 70, // в журнале lessonsTotal — сколько тестов ученик проходил, а не сколько уроков
    polls: [{ summary: { scored: 4, right: 3, rightFirst: 2, none: 1 } }, { summary: { scored: 6, right: 4, rightFirst: 4, none: 0 } }],
    skills: [{ title: 'Цикл for', level: 'weak' }, { title: 'Массивы', level: 'ok' }],
    byLesson: [{ lessonId: 'js/13' }, { lessonId: 'js/15', att: { status: 'present' } }, { lessonId: 'js/12', att: null }], // урок 15 был, тест по нему никто не начинал; js/12 — до прихода в группу, не его (27.12)
  });
  assert.deepEqual(p.homework, { lessons: 2, full: 1, percent: 60 }, '6 верных шагов из 10');
  assert.deepEqual(p.classwork, { lessons: 1, full: 0, percent: 50 });
  assert.deepEqual(p.tests, { lessons: 3, taken: 1, passed: 1, avg: 90, passPercent: 70 });
  assert.deepEqual(p.exams, [{ title: 'Промежуточный тест: HTML', best: 72, tries: 2 }, { title: 'Промежуточный тест: JS', best: null, tries: 0 }]);
  assert.deepEqual(p.polls, { lessons: 2, scored: 10, right: 7, rightFirst: 6, none: 1, percent: 70 });
  assert.deepEqual(p.weakSkills, ['Цикл for']);
  assert.equal(progressOf({ practice: [], lessons: [], lessonsTotal: 0, passed: 0, avg: null, polls: [], skills: [] }).homework.percent, null, 'без домашки — не 0%, а «ещё не сдавал»');
});

test('карточка менеджера отдаёт расклад и таблицу по урокам', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Группа Р', position: 'js/14', students: 'Домашкина Айпери' })).data;
    const st = g.students[0];
    await call('POST', '/api/teacher/logout');
    const db = await getDb();
    const now = Date.now();
    for (const [i, [part, done, total]] of [['homework', 3, 4], ['homework', 4, 4], ['joint', 5, 5]].entries())
      await db.run('INSERT INTO practice_attempts (id, who, group_id, student_id, lesson_id, part, done, total, ok_steps, first_bad, notes, files_hash, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        ['pa' + i, 's:' + st.id, g.id, st.id, 'js/13', part, done, total, '[]', null, 0, 'h' + i, now - (3 - i) * 60_000]);
    const m = await staff.create({ name: 'Менеджер', login: 'prog-m', role: 'manager' });
    await call('POST', '/api/teacher/login', { login: 'prog-m', password: m.password });
    const c = (await call('GET', `/api/manager/students/${st.id}`)).data;
    assert.deepEqual(c.progress.homework, { lessons: 1, full: 1, percent: 100 }, 'засчитана лучшая попытка');
    assert.deepEqual(c.progress.classwork, { lessons: 1, full: 1, percent: 100 });
    assert.ok(Array.isArray(c.progress.exams) && c.progress.polls.scored === 0);
    assert.deepEqual([c.progress.tests.lessons, c.progress.tests.taken], [1, 0], 'урок с домашкой есть, тест по нему не проходил');
    assert.ok(c.byLesson.some((r) => r.lessonId === 'js/13' && r.practice.homework.done === 4), 'в таблице по урокам видна домашка');
  } finally { server.close(); }
});
