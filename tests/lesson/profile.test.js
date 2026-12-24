// Профиль группы (SPEC.md, модуль 13): считается по последним урокам; «данных мало» < 3 уроков; «нужна опора» — 2 из 3;
// «разнородная» — большой разброс; профиль меняет число вопросов разминки; наблюдение преподавателя хранится с датой.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import { getDb } from '../../server/db.js';
import { profileKind, clearProfileCache } from '../../server/services/profile.js';

test('правила профиля', () => {
  const m = (o) => ({ pace: null, understanding: null, retention: null, practice: null, presence: null, ...o });
  assert.equal(profileKind(m({ understanding: 50, practice: 50 }), 2), 'little');
  assert.equal(profileKind(m({ understanding: 50, practice: 50 }), 3), 'support');
  assert.equal(profileKind(m({ understanding: 50, pace: 1.3 }), 3), 'support');
  assert.equal(profileKind(m({ understanding: 50, practice: 90 }), 3), 'mixed', 'одно условие из трёх — не опора');
  assert.equal(profileKind(m({ understanding: 90, practice: 90, retention: 80, pace: 0.9 }), 4), 'confident');
  assert.equal(profileKind(m({ understanding: 90, practice: 90, pace: 1.1 }), 4), 'mixed', 'темп выше плана — не уверенная');
  assert.equal(profileKind(m({ understanding: 90 }), 4), 'mixed', 'по одному показателю «уверенную» не ставим');
});

test('профиль группы из данных: понимание, разброс, разминка из 3 вопросов, наблюдение', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const names = ['Асанова Алина', 'Беков Тимур', 'Иванова Айпери', 'Касымов Эрлан', 'Ли Анна', 'Оморова Бермет'];
    const g = (await call('POST', '/api/teacher/groups', { title: 'Профиль 15', students: names.join('\n'), position: 'js/15' })).data;
    const db = await getDb();
    const now = Date.now();
    // занятия в полдень по Бишкеку (вчера и раньше): занятие и попытки до +2 ч не переходят за полночь («к концу дня»), прогон около полуночи падал
    const noon = Math.floor((now + 6 * 3600_000) / 864e5) * 864e5 - 6 * 3600_000 + 12 * 3600_000 - 864e5;
    let p = (await call('GET', `/api/teacher/groups/${g.id}/profile`)).data;
    assert.equal(p.kind, 'little'); assert.equal(p.withData, 0);
    // три урока на платформе; в тестах — двое сильных (10/10), четверо слабых (3/10)
    for (const [k, lesson] of ['js/12', 'js/13', 'js/14'].entries()) {
      const at = noon - (2 - k) * 2 * 864e5;
      await db.run('INSERT INTO class_meetings (id, room_code, group_id, lesson_id, started_at, ended_at, last_teacher_at) VALUES (?, ?, ?, ?, ?, ?, ?)', ['m' + k, 'R' + k, g.id, lesson, at, at + 80 * 60_000, at + 80 * 60_000]);
      for (const [i, s] of g.students.entries()) {
        const right = i < 2 ? 10 : 3;
        const items = Array.from({ length: 10 }, (_, q) => ({ id: 'q' + q, correct: q < right }));
        await db.run("INSERT INTO quiz_attempts (id, lesson_id, token, full_name, name_key, status, created_at, finished_at, layout, answers, result, student_id) VALUES (?, ?, ?, 'x', 'x', 'done', ?, ?, '{}', '{}', ?, ?)",
          ['a' + k + i, lesson, 't' + k + i, at + 3600_000, at + 3600_000, JSON.stringify({ items }), s.id]);
        // вторая попытка (100%) не считается — понимание по первой
        await db.run("INSERT INTO quiz_attempts (id, lesson_id, token, full_name, name_key, status, created_at, finished_at, layout, answers, result, student_id) VALUES (?, ?, ?, 'x', 'x', 'done', ?, ?, '{}', '{}', ?, ?)",
          ['b' + k + i, lesson, 'u' + k + i, at + 7200_000, at + 7200_000, JSON.stringify({ items: [{ id: 'q', correct: true }] }), s.id]);
      }
      // разминка: вопрос прошлого урока (js/11) — 2 из 6 верно; вопрос этого урока в удержание не идёт
      for (const [i, s] of g.students.entries()) {
        await db.run('INSERT INTO poll_answers (meeting_id, slide, round, student_id, choice, correct, skill, device, at) VALUES (?, 1, 1, ?, ?, ?, ?, NULL, ?)', ['m' + k, s.id, i < 2 ? 0 : -1, i < 2 ? 1 : 0, 'js/11:x', at]);
        await db.run('INSERT INTO poll_answers (meeting_id, slide, round, student_id, choice, correct, skill, device, at) VALUES (?, 5, 1, ?, 0, 1, ?, NULL, ?)', ['m' + k, s.id, lesson + ':y', at]);
      }
    }
    clearProfileCache();
    p = (await call('GET', `/api/teacher/groups/${g.id}/profile`)).data;
    assert.equal(p.withData, 3);
    assert.equal(p.metrics.understanding, Math.round((2 * 10 + 4 * 3) / 60 * 100)); // 53%
    assert.equal(p.metrics.retention, 33);
    assert.equal(p.kind, 'mixed', 'одно условие опоры (понимание) — смешанная');
    assert.equal(p.mixed, true, 'сильная треть 100%, слабая 30% — разнородная');
    assert.ok(p.advice.some((a) => /пары/.test(a)));
    assert.equal(p.warmupCount, 2);
    // практика урока низкая (модуль 12; с 27.11 считается по практике урока joint, её делает каждый сам) — второе условие → «нужна опора», разминка из 3 вопросов
    for (const [k, lesson] of ['js/12', 'js/13', 'js/14'].entries()) {
      const at = noon - (2 - k) * 2 * 864e5;
      for (const [i, s] of g.students.entries()) {
        await db.run("INSERT INTO practice_attempts (id, who, group_id, meeting_id, student_id, lesson_id, part, done, total, ok_steps, first_bad, notes, files_hash, at) VALUES (?, ?, ?, ?, ?, ?, 'joint', ?, 5, '[]', 1, 0, 'h', ?)",
          ['p' + k + i, 's:' + s.id, g.id, 'm' + k, s.id, lesson, i < 2 ? 5 : 1, at + 60_000]);
      }
    }
    clearProfileCache();
    p = (await call('GET', `/api/teacher/groups/${g.id}/profile`)).data;
    assert.equal(p.metrics.practice, Math.round((2 * 100 + 4 * 20) / 6), 'лучший результат к концу дня, среди всех (посещаемости нет)');
    assert.equal(p.kind, 'support');
    assert.equal(p.warmupCount, 3);
    // наблюдение — с датой, профиль не меняет
    await call('POST', `/api/teacher/groups/${g.id}/notes`, { text: 'Группа устала после каникул' });
    clearProfileCache();
    p = (await call('GET', `/api/teacher/groups/${g.id}/profile`)).data;
    assert.equal(p.notes[0].text, 'Группа устала после каникул'); assert.equal(p.kind, 'support');
  } finally { server.close(); }
});
