// Навыки и освоение (SPEC.md, модули 1–2): каталог из тестов уроков; уровни — по ответам в разные дни (последовательное переучивание).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, BANK } from './helpers.js';
import { getDb } from '../../server/db.js';
import { catalog, levelOf } from '../../server/services/skills.js';

const DAY = 864e5;

test('уровни освоения: знакомство → закрепляется → освоен; неверный последний — не освоен; повторная попытка — слабая', () => {
  const t = Date.UTC(2026, 9, 1, 8), L = (a) => levelOf(a.map(([d, c, s = true]) => ({ at: t + d * DAY, correct: c, strong: s })), t + 60 * DAY);
  assert.equal(L([]).level, 'none');
  assert.equal(L([[0, true]]).level, 'intro');
  assert.equal(L([[0, true], [0.1, true]]).level, 'intro', 'два раза в один день — одна сессия');
  assert.equal(L([[0, true], [3, true]]).level, 'consolidating');
  assert.equal(L([[0, true], [3, true], [25, true]]).level, 'mastered');
  assert.equal(L([[0, true], [3, true], [25, false]]).level, 'weak');
  assert.equal(L([[0, false], [1, true, false], [2, true, false]]).level, 'intro', 'повторные попытки не поднимают выше знакомства');
  assert.equal(L([[0, true]]).due, true, 'через неделю — пора повторить');
});

test('навыки группы: каталог из теста урока, уровни по ученикам', async () => {
  const { call, server } = await startServer();
  try {
    assert.ok(catalog().byId['js/14:find'], 'навык js/14:find из теста урока');
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Навыки 15', students: 'Асанова Алина\nБеков Тимур', position: 'js/14' })).data;
    const [as, bek] = g.students;
    const db = await getDb();
    const put = async (id, sid, at, correct) => db.run("INSERT INTO quiz_attempts (id, lesson_id, token, full_name, name_key, status, created_at, finished_at, layout, answers, result, student_id) VALUES (?, 'js/14', ?, 'x', 'x', 'done', ?, ?, '{}', '{}', ?, ?)",
      [id, 'tok' + id, at, at, JSON.stringify({ items: BANK.lessons[0].questions.map((q) => ({ id: q.id, correct })) }), sid]);
    const now = Date.now();
    await put('a1', as.id, now - 10 * DAY, true);
    await put('b1', bek.id, now - 10 * DAY, false);
    const d = (await call('GET', `/api/teacher/groups/${g.id}/skills`)).data;
    const find = d.skills.find((s) => s.id === 'js/14:find');
    assert.deepEqual([find.counts.intro, find.counts.weak], [1, 1]);
    assert.equal(find.students[bek.id], 'weak');
    assert.equal(d.skills[0].counts.weak, 1, 'слабые — первыми');
    const rep = (await call('GET', `/api/teacher/students/${as.id}/report`)).data;
    assert.ok(rep.skills.some((x) => x.id === 'js/14:find' && x.level === 'intro' && x.due), 'знакомство 10 дней назад — пора повторить');
  } finally { server.close(); }
});
