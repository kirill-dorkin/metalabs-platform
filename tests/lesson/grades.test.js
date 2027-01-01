// Оценка за урок и за модуль, рекомендации (22.12, SPEC.md §7.35; Кирилл: «оценки за урок высчитывать платформа. Типо если всё сдал,
// то молодец и оценка за модуль. Что бы рекомендации были, что надо повторить или что у ученика проседает»)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import { markOf, lessonGrade, moduleGrade, recommend, forStudent } from '../../server/services/grades.js';
import { setWorkSince } from '../../server/services/work.js';
import * as groups from '../../server/services/groups.js';
import { getDb } from '../../server/db.js';

const DAY = 864e5;

test('доля верного → 2–5: 90% — 5, 75% — 4, 50% — 3, ниже — 2', () => {
  assert.deepEqual([1, 0.9, 0.89, 0.75, 0.74, 0.5, 0.49, 0].map(markOf), [5, 5, 4, 4, 3, 3, 2, 2]);
});

test('оценка урока: веса тест 1, самостоятельное 1, ДЗ 2; пока не всё сдано — оценки нет; через неделю несданное — 2', () => {
  const all = { test: { mark: 5 }, joint: { mark: 4 }, homework: { mark: 5 } };
  assert.deepEqual(lessonGrade(all), { mark: 5, state: 'done', left: [], wait: [] }, '(5 + 4 + 10) / 4 = 4,75 → 5');
  assert.equal(lessonGrade({ test: { mark: 3 }, joint: { mark: 4 }, homework: { mark: 4 } }).mark, 4, '(3 + 4 + 8) / 4 = 3,75 → 4');
  assert.equal(lessonGrade({ test: { mark: 4 }, joint: { mark: 5 }, homework: { mark: 4 } }).mark, 4, '(4 + 5 + 8) / 4 = 4,25 → 4');
  assert.equal(lessonGrade({ test: { mark: 5 }, joint: null, homework: { mark: 4 } }).mark, 4, 'у урока нет самостоятельного: (5 + 8) / 3 = 4,33');
  // не всё сдано, неделя не прошла — «в работе», без оценки
  const open = lessonGrade({ test: { mark: 5 }, joint: { mark: 5 }, homework: { missing: true } }, { overdue: false });
  assert.deepEqual([open.state, open.mark, open.left], ['open', null, ['homework']]);
  // неделя прошла — долг: несданное ДЗ считается 2
  const debt = lessonGrade({ test: { mark: 5 }, joint: { mark: 5 }, homework: { missing: true } }, { overdue: true });
  assert.deepEqual([debt.state, debt.mark], ['debt', 4], '(5 + 5 + 4) / 4 = 3,5 → 4');
  // урок до прихода в группу (due: false) долгом не бывает, даже через месяц
  assert.equal(lessonGrade({ test: { mark: 5 }, joint: { missing: true }, homework: { missing: true } }, { due: false, overdue: true }).state, 'open');
  // работа ждёт проверки — ученику в минус не идёт
  const wait = lessonGrade({ test: { mark: 5 }, joint: { mark: 5 }, homework: { mark: null, pending: true } }, { overdue: true });
  assert.deepEqual([wait.state, wait.mark], ['wait', null]);
  // новая версия на проверке, прежняя оценка есть — оценка по прежней, пока новую не проверили
  assert.equal(lessonGrade({ test: { mark: 5 }, joint: { mark: 5 }, homework: { mark: 3, pending: true } }).mark, 4);
  assert.equal(lessonGrade({ test: null, joint: null, homework: null }), null, 'нечего оценивать');
});

test('оценка модуля: средняя оценок уроков; «всё сдано» — все обязательные уроки сданы', () => {
  const l = (mark, state, due = true) => ({ due, grade: { mark, state } });
  assert.deepEqual(moduleGrade([l(5, 'done'), l(4, 'done'), l(4, 'done')]), { mark: 4, counted: 3, due: 3, done: 3, allDone: true }, '4,33 → 4');
  const m = moduleGrade([l(5, 'done'), l(null, 'open'), l(2, 'debt')]);
  assert.deepEqual([m.mark, m.allDone, m.done, m.due], [4, false, 1, 3], '(5 + 2) / 2 = 3,5 → 4; урок «в работе» не считается');
  assert.equal(moduleGrade([l(5, 'done', false)]).allDone, false, 'нет обязательных уроков — «всё сдано» не пишем');
});

test('рекомендации: сначала что сдать, потом что исправить, потом что повторить', () => {
  const g = { lessons: [
    { lessonId: 'js/14', name: 'JavaScript #14', date: 2, parts: { test: { mark: 3, ok: false }, joint: { mark: 5 }, homework: { missing: true } }, testWrong: ['find'], grade: { state: 'open', left: ['homework'] } },
    { lessonId: 'js/13', name: 'JavaScript #13', date: 1, parts: { test: { mark: 5, ok: true }, joint: { mark: 3, comment: 'шаг 2' }, homework: { mark: 4 } }, testWrong: [], grade: { state: 'done', left: [] } },
  ] };
  const r = recommend(g, [{ title: 'Циклы', lesson: 'JavaScript #9' }]);
  assert.equal(r[0].kind, 'test', 'тест не на все верно, ДЗ закрыто — сначала тест');
  assert.match(r[0].text, /JavaScript #14: пройдите тест на все верные ответы/);
  assert.ok(r.some((x) => x.kind === 'fix' && /JavaScript #13, самостоятельное: оценка 3\. Прочитайте комментарий/.test(x.text)));
  delete g.lessons[1].parts.joint.comment; // оценила автопроверка (02.01)
  assert.ok(recommend(g, []).some((x) => /оценка 3\. Посмотрите разбор/.test(x.text)), 'комментария нет: читать его не зовём');
  assert.ok(r.some((x) => x.kind === 'skill' && /Повторите: querySelector \(JavaScript #14\)/.test(x.text)), 'ошибка теста — навык урока словами');
  assert.ok(r.some((x) => /Проседает: Циклы \(JavaScript #9\)/.test(x.text)));
  assert.ok(r.length <= 6);
});

test('новичок: уроки до прихода в группу в оценку не идут, пока не сданы целиком; прошлые уроки ему открыты', async () => {
  const { server } = await startServer();
  try {
    setWorkSince(0);
    const db = await getDb();
    const g = await groups.create({ title: 'Оценки новичка ' + Math.random().toString(36).slice(2, 6), students: 'Старов Илья' });
    const old = g.students[0];
    await db.run('UPDATE students SET created_at = ? WHERE id = ?', [Date.now() - 60 * DAY, old.id]);
    await db.run("INSERT INTO group_lessons (group_id, lesson_id, state, source, at) VALUES (?, 'js/14', 'done', 'nobroadcast', ?)", [g.id, Date.now() - 10 * DAY]);
    await groups.addStudents(g.id, { students: 'Новикова Алия' });
    const full = await groups.get(g.id);
    const nw = full.students.find((s) => s.fullName === 'Новикова Алия');
    const o = full.students.find((s) => s.id === old.id);
    // старому ученику урок десятидневной давности — долг (ничего не сдано: всё по 2)
    const go = await forStudent(o, full);
    const lo = go.lessons.find((x) => x.lessonId === 'js/14');
    assert.equal(lo.due, true);
    assert.deepEqual([lo.grade.state, lo.grade.mark], ['debt', 2]);
    // новичку тот же урок не долг и в модуль не идёт
    const gn = await forStudent(nw, full);
    assert.equal(gn.lessons.find((x) => x.lessonId === 'js/14'), undefined, 'урока до прихода нет в оценках, пока он ничего по нему не делал');
    assert.equal(gn.modules.length, 0);
    // сдал тест старого урока — урок появился, но без долга
    await db.run(`INSERT INTO quiz_attempts (id, lesson_id, token, full_name, name_key, status, created_at, layout, answers, percent, group_id, student_id, result)
      VALUES ('gn1', 'js/14', 'tok-gn1', 'Новикова Алия', 'новикова алия', 'done', ?, '{}', '{}', 100, ?, ?, '{"items":[]}')`, [Date.now(), g.id, nw.id]);
    const ln = (await forStudent(nw, full)).lessons.find((x) => x.lessonId === 'js/14');
    assert.equal(ln.due, false);
    assert.equal(ln.grade.state, 'open', 'не сдано целиком — не в оценке, но и не 2');
  } finally { server.close(); setWorkSince(Date.UTC(2026, 11, 22) - 6 * 3600_000); }
});

test('уроки до начала сдачи в LMS (до 22.12) — без долгов: иначе у всех сразу «не сдано ДЗ»', async () => {
  const { server } = await startServer();
  try {
    setWorkSince(Date.now() - 2 * DAY);
    const db = await getDb();
    const g = await groups.create({ title: 'До LMS ' + Math.random().toString(36).slice(2, 6), students: 'Ранов Ильяс' });
    await db.run('UPDATE students SET created_at = ? WHERE group_id = ?', [Date.now() - 60 * DAY, g.id]);
    await db.run("INSERT INTO group_lessons (group_id, lesson_id, state, source, at) VALUES (?, 'js/14', 'done', 'nobroadcast', ?)", [g.id, Date.now() - 10 * DAY]);
    const full = await groups.get(g.id);
    const r = await forStudent(full.students[0], full);
    assert.equal(r.lessons.length, 0);
  } finally { server.close(); setWorkSince(Date.UTC(2026, 11, 22) - 6 * 3600_000); }
});
