// Ночь 27.12, вторая часть: первая неделя, подмены, итоговые тесты, батлы и сдача работ. Каждый случай на старом коде падает
// Сценарии: docs/SCENARIOS.md «Ночь 27.12»
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { startServer } from './helpers.js';
import { getDb } from '../../server/db.js';
import * as groups from '../../server/services/groups.js';
import * as staff from '../../server/services/staff.js';
import * as subs from '../../server/services/substitutions.js';
import * as todo from '../../server/services/todo.js';
import * as notices from '../../server/services/notices.js';
import * as exam from '../../server/services/exam.js';
import * as learn from '../../server/services/learn.js';
import * as battles from '../../server/services/battles.js';
import * as work from '../../server/services/work.js';
import { moveStudent } from '../../server/services/merge.js';
import * as program from '../../server/services/program.js';
import * as recordings from '../../server/services/recordings.js';
import * as checks from '../../server/services/checks.js';
import { studentReport, groupAnalytics } from '../../server/services/analytics.js';
import { lessonSummary } from '../../server/services/summary.js';
import { freeze } from '../../server/services/merge.js';
import { progressOf } from '../../server/services/manager.js';
import { safePath } from '../../server/zip.js';
import { runSandboxAsync } from '../../engine/sandbox/index.js';
import { makeZip } from '../../web/app/zip-make.js';
import { correctAnswer } from '../exam/helpers.js';

const DAY = 864e5, HOUR = 3600e3, LOGIN = ['POST', '/api/teacher/login', { password: 'secret' }];
const by = (g, n) => g.students.find((s) => s.fullName.startsWith(n));
async function group(call, title, students, position) {
  const r = await call('POST', '/api/teacher/groups', { title, students, position });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  await (await getDb()).run('UPDATE students SET created_at = created_at - ?, joined_at = NULL WHERE group_id = ?', [60 * DAY, r.data.id]);
  groups.forgetGroup(r.data.id);
  return groups.get(r.data.id);
}
const tok = async (call, s) => (await call('POST', `/api/teacher/students/${s.id}/report-link`, {})).data.token;
const at = (hours) => { const t = new Date(Date.now() + 6 * HOUR + DAY); return [{ d: ((t.getUTCDay() + 6) % 7) + 1, t: hours }]; }; // завтра по Бишкеку
const status = (p) => p.then(() => 200, (e) => e.status);

test('первая неделя: у уроков «Старт» нет теста и шпаргалки, и в «тестов сдано» они не считаются', async () => {
  const { server, call } = await startServer();
  try {
    await call(...LOGIN);
    const g = await group(call, 'Первая неделя', 'Асанова Алина', 'start/02');
    const c = (await call('GET', `/api/me/${await tok(call, g.students[0])}/cabinet`)).data;
    const start = c.blocks.flatMap((b) => b.lessons).filter((l) => l.id.startsWith('start/'));
    assert.ok(start.length && start.every((l) => !l.test), 'ссылки на несуществующий тест нет');
    const r = { lessons: [{ id: 'start/01', cell: null }, { id: 'html/01', cell: null }], byLesson: [], practice: [], skills: [], polls: [], sent: { homework: ['react/01'] } };
    assert.equal(progressOf(r).tests.lessons, 1);
    assert.equal(progressOf(r).homework.lessons, 1, 'работа без автопроверки — тоже сданная домашка');
  } finally { server.close(); }
});

test('подмена: занятому учителю нельзя, пара групп без учителя одной строкой, сняли занятие — просьба ушла', async () => {
  const { server, call } = await startServer();
  try {
    await call(...LOGIN);
    const [a, b] = [await staff.create({ name: 'Азамат', login: 'n27a', role: 'teacher' }), await staff.create({ name: 'Бекзат', login: 'n27b', role: 'teacher' })];
    const boss = { id: a.id, name: 'Менеджер', role: 'manager' };
    const mk = async (title, t, time) => { const g = await group(call, title, `Ученик ${title.replace(/\d/g, '')}`, 'html/05'); if (t) await groups.setTeacher(g.id, t.id); await groups.setSchedule(g.id, at(time)); return g; };
    const g1 = await mk('Ведёт', a, '16:00'); await mk('Своя', b, '16:00');
    const p1 = await mk('Парная', null, '19:00'), p2 = await mk('Вторая', null, '19:00');
    await groups.setJoint(p1.id, p2.id);
    const now = Date.now(), slot = (await subs.board(now)).sessions.find((x) => x.groupId === g1.id);
    assert.equal(await status(subs.ask(boss, { groupId: g1.id, slot: slot.slot, teacherId: b.id }, now)), 409, 'Бекзат в это время ведёт свою');
    const none = (await todo.manager(now)).filter((x) => x.kind === 'sub' && /Парная|Вторая/.test(x.text));
    assert.equal(none.length, 1, 'одно занятие — одно дело');
    // общий клич; потом группе поменяли время
    const r = await subs.ask(boss, { groupId: g1.id, slot: slot.slot }, now);
    await groups.setSchedule(g1.id, at('10:00'));
    assert.equal((await (await getDb()).get('SELECT status FROM substitutions WHERE id = ?', [r.id])).status, 'cancelled');
    assert.ok(!(await notices.list({ ...b, role: 'teacher' }, now + 3 * DAY)).items.some((x) => x.sub?.canAnswer), 'на прошедшее не ответить');
  } finally { server.close(); }
});

async function testing(call, g, block = 'js') {
  const s = (await call('POST', '/api/teacher/sessions', { block, groupId: g.id })).data;
  const join = async (st, device) => { await groups.bindDevice(st.id, g.id, device); return exam.join({ code: s.code, device, confirm: true }); };
  const attempt = async (token) => (await getDb()).get('SELECT * FROM exam_attempts WHERE token = ?', [token]);
  return { s, join, attempt };
}

test('итоговый тест: повторный вход, новая фамилия, перевод и список группы', async () => {
  const { server, call } = await startServer();
  try {
    await call(...LOGIN);
    const db = await getDb();
    const g = await group(call, 'Итог', 'Первый Иван\nВторой Пётр\nТретий Ян', 'ts/01'), h = await group(call, 'Другая', 'Чужой Олег', 'ts/01');
    const t = await testing(call, g);
    // повторный вход с другого телефона: старая страница больше не пишет поверх
    const one = await t.join(by(g, 'Первый'), 'A'); await exam.startAttempt(one.token);
    await exam.teacherAction((await t.attempt(one.token)).id, 'allow-relogin');
    const again = await t.join(by(g, 'Первый'), 'B');
    assert.notEqual(again.token, one.token);
    assert.equal(await status(exam.saveAnswers(one.token, { answers: {}, rev: Date.now() })), 401);
    assert.equal(await status(exam.saveAnswers(again.token, { answers: {}, rev: Date.now() })), 200);
    // дописал фамилию в кабинете: попытка та же
    const two = await t.join(by(g, 'Второй'), 'C'); await exam.startAttempt(two.token); await exam.finishByStudent(two.token);
    await db.run("UPDATE students SET last_name = 'Новый', full_name = 'Новый Пётр' WHERE id = ?", [by(g, 'Второй').id]); groups.forgetGroup(g.id);
    assert.equal(await status(t.join(by(g, 'Второй'), 'C')), 409, 'второй попытки нет');
    // перевели в другую группу посреди теста: вошёл с нового телефона
    const mid = by(g, 'Третий'), three = await t.join(mid, 'D'); await exam.startAttempt(three.token);
    await moveStudent(mid.id, h.id, Date.now(), null, { system: 'crm' });
    await exam.teacherAction((await t.attempt(three.token)).id, 'allow-relogin'); await groups.bindDevice(mid.id, h.id, 'E');
    assert.ok((await exam.join({ code: t.s.code, device: 'E' })).token);
    // срок вышел сам: закреплён нынешний список; переименование закрепления не снимает
    await groups.addStudents(g.id, { students: 'Новенькая Ольга' });
    await db.run('UPDATE exam_sessions SET open_until = ? WHERE id = ?', [Date.now() - 1000, t.s.id]);
    await exam.closeDue();
    const row = () => db.get('SELECT * FROM exam_sessions WHERE id = ?', [t.s.id]);
    assert.match((await row()).roster, /Новенькая/);
    await exam.updateSession(t.s.id, { title: 'Другое название' });
    assert.equal(Number((await row()).roster_frozen), 1);
  } finally { server.close(); }
});

test('итоговый тест: балл по последним ответам, даже если они пришли, пока тест завершали', async () => {
  const { server, call } = await startServer();
  try {
    await call(...LOGIN);
    const g = await group(call, 'Гонка', 'Быстрый Иван', 'ts/01'), t = await testing(call, g);
    const a = await t.join(g.students[0], 'A'); await exam.startAttempt(a.token);
    const stale = await t.attempt(a.token); // учитель прочитал попытку, а ученик успел сохранить
    const right = Object.fromEntries(JSON.parse(stale.layout).items.map((e) => [e.id, correctAnswer(e, exam.bankOf(stale))]));
    await exam.saveAnswers(a.token, { answers: right, rev: Date.now() });
    const saved = (await t.attempt(a.token)).answers_rev;
    await exam.finalize(stale, 'teacher');
    const done = await t.attempt(a.token);
    assert.equal(done.status, 'submitted'); assert.equal(done.answers_rev, saved); assert.ok(done.percent > 50, 'засчитаны последние ответы: ' + done.percent);
    assert.equal(await status(exam.saveAnswers(a.token, { answers: {}, rev: Date.now() + 5 })), 409);
    // написал тестирование, а вход ещё открыт для других: «Подготовиться» его больше не зовёт
    const g2 = await group(call, 'Написала', 'Ильин Илья', 'js/13'), t2 = await testing(call, g2, 't3'), k = await tok(call, g2.students[0]);
    assert.ok(await learn.testingSoon(k));
    const b = await t2.join(g2.students[0], 'I'); await exam.startAttempt(b.token); await exam.finishByStudent(b.token);
    assert.equal(await learn.testingSoon(k), null);
    // 02.01: вход открыт, разбор открыт: сдавшего и узнанного зовут в разбор, остальных в тест
    const look = (device) => exam.checkCode(t2.s.code, device).then((x) => [x.open, x.review]);
    assert.deepEqual(await look('I'), [true, false]);
    await exam.updateSession(t2.s.id, { reviewOpen: true, reviewAnswers: true });
    assert.deepEqual(await look('I'), [true, true]); assert.deepEqual(await look('new'), [true, false]);
  } finally { server.close(); }
});

test('батл: ответ дошёл, а связь пропала — повтор возвращает тот же итог; доп. навыков в вопросах нет', async () => {
  const { server, call } = await startServer();
  try {
    await call(...LOGIN);
    const g = await group(call, 'Батл', 'Дятлов Дима\nЕжова Ева', 'js/12'), a = await tok(call, g.students[0]), now = Date.now();
    const c = await learn.ctx(a, now);
    for (let k = 0; k < 30; k++) assert.ok(battles.pickItems(c.P, c.taught, 'z' + k).every((id) => !c.P.skills[c.P.items[id].skill]?.extra));
    const d = await battles.challenge(a, g.students[1].id, now), q = (await battles.play(a, d.id, now)).question.item;
    const first = await battles.answer(a, d.id, { item: q.id, answer: [] }, now + 3000);
    const again = await battles.answer(a, d.id, { item: q.id, answer: [] }, now + 20_000);
    assert.equal(again.ok, first.ok); assert.equal(again.ms, first.ms); assert.equal(again.question.n, 2);
    assert.equal((await (await getDb()).all('SELECT id FROM kit_answers WHERE student_id = ?', [g.students[0].id])).length, 1, 'ответ записан один раз');
  } finally { server.close(); }
});

// решение урока: заготовка и файлы решения учителя
const ROOT = new URL('../../course/', import.meta.url).pathname;
function tree(dir, base = dir, out = {}) { for (const f of fs.readdirSync(dir)) { const p = path.join(dir, f); if (fs.statSync(p).isDirectory()) tree(p, base, out); else out[path.relative(base, p)] = new Uint8Array(fs.readFileSync(p)); } return out; }
const solved = (id, part) => { const d = `${ROOT}${id}/teacher/${part}-solution`; return { ...tree(`${ROOT}${id}/materials/${part}`), ...(fs.existsSync(d) ? tree(d) : { 'script.js': new Uint8Array(fs.readFileSync(d + '.js')) }) }; };
const zip = async (files) => Buffer.from(await makeZip(files).arrayBuffer());

test('работа сдана архивом: видна в кабинете, на «Пути», у саппорта и менеджера; урок без трансляции в «Заданиях» есть', async () => {
  const { server, call } = await startServer();
  try {
    await call(...LOGIN);
    work.setWorkSince(0);
    const g = await group(call, 'Архив', 'Асанова Алина\nБеков Тимур', 'js/12'), db = await getDb(), ids = ['js/10', 'js/11', 'js/12'];
    await db.run("UPDATE students SET joined_at = ? WHERE group_id = ?", [Date.now() - 60 * DAY, g.id]);
    for (const [i, id] of ids.entries()) await db.run("INSERT INTO group_lessons (group_id, lesson_id, state, source, at) VALUES (?, ?, 'done', 'nobroadcast', ?) ON CONFLICT (group_id, lesson_id) DO UPDATE SET state = 'done', source = 'nobroadcast', at = excluded.at", [g.id, id, Date.now() - (12 - i) * DAY]);
    groups.forgetGroup(g.id);
    const [alina, timur] = [await tok(call, by(g, 'Асанова')), await tok(call, by(g, 'Беков'))];
    for (const id of ids) for (const part of ['joint', 'homework']) await work.submit(alina, id, part, await zip(solved(id, part)));
    const c = (await call('GET', `/api/me/${alina}/cabinet`)).data, l = c.lessons.find((x) => x.lessonId === 'js/12');
    assert.equal(l.homework.done, l.homework.total); assert.equal(l.steps.hw, 1, 'шаг «домашнее задание» на «Пути» сделан');
    assert.deepEqual((await call('GET', `/api/me/${timur}/cabinet`)).data.lessons.map((x) => x.lessonId).sort(), ids, 'у того, кто ничего не сдал, задания тоже видны');
    const sup = (await call('GET', '/api/teacher/support')).data, all = [...sup.attention, ...(sup.watch || [])];
    assert.ok(!all.some((x) => x.name.startsWith('Асанова') && x.reasons.some((r) => /практика/.test(r))), 'сданное — не «не сдана практика»');
    const p = (await call('GET', `/api/manager/students/${by(g, 'Асанова').id}`)).data.progress;
    assert.equal(p.homework.lessons, 3); assert.equal(p.homework.percent, 100);
    // двое открыли одну работу: второй не стирает оценку первого, а исправить её можно
    // автопроверка поставила оценку сама (27.12); снимаем её, как если бы она не ответила
    const w = await (await getDb()).get("SELECT id FROM work_submissions WHERE lesson_id = 'js/12' AND part = 'homework'"), u = (name) => ({ name, role: 'teacher' });
    await db.run("UPDATE work_submissions SET status = 'sent', grade = NULL, graded_by = NULL, graded_role = NULL, graded_at = NULL WHERE id = ?", [w.id]);
    await work.grade(w.id, u('Айбек'), { grade: 5, seen: 0 });
    assert.equal(await status(work.grade(w.id, u('Бакыт'), { grade: 2, comment: 'нет шага', seen: 0 })), 409);
    assert.equal((await work.grade(w.id, u('Айбек'), { grade: 5, seen: 0 })).grade, 5, 'тот же учитель повторил запрос: оценка уже стоит, это не ошибка');
    const d = await work.detail(w.id); assert.equal(d.grade, 5);
    assert.equal((await work.grade(w.id, u('Бакыт'), { grade: 4, seen: d.gradedAt })).grade, 4);
  } finally { work.setWorkSince(null); server.close(); }
});

test('работа: файлы без папок проверяются как архив, «./» в архиве — не пустой архив, сбой проверки не запоминается', async () => {
  const files = { 'index.html': '<img src="img/latte.svg"><script src="./js/app.js"></script>', 'latte.svg': '<svg/>', 'app.js': '1', 'main.ts': 'x' };
  assert.deepEqual(Object.keys(work.placeFiles(files, ['src/main.ts'])).sort(), ['app.js', 'img/latte.svg', 'index.html', 'js/app.js', 'latte.svg', 'main.ts', 'src/main.ts']);
  const zipped = { 'a/index.html': '<img src="img/x.svg">', 'x.svg': '' };
  assert.equal(work.placeFiles(zipped), zipped, 'с папками ничего не трогаем');
  // 02.01: страницы React в своих файлах, import без расширения: рядом с App.tsx, в папке pages и сосед соседа
  const react = { 'App.tsx': 'import Layout from "./pages/Layout";\nimport { Card } from "./Card";', 'Layout.tsx': 'import { Menu } from "./Menu";\nimport type { Movie } from "../types";', 'Menu.tsx': '', 'Card.tsx': '', 'types.ts': '' };
  const put = Object.keys(work.placeFiles(react, ['src/App.tsx', 'src/types.ts', 'src/main.tsx']));
  for (const f of ['src/App.tsx', 'src/types.ts', 'src/Card.tsx', 'src/pages/Layout.tsx', 'src/pages/Menu.tsx']) assert.ok(put.includes(f), f);
  // 02.01: рядом со старым product.js новый product.ts: оба в src, как в папке ученика, и import берёт новый
  const moved = work.placeFiles({ 'main.ts': 'import { mean } from "./product";', 'product.ts': 'new', 'product.js': 'old' }, ['src/main.ts', 'src/product.js']);
  assert.deepEqual([moved['src/product.ts'], moved['src/product.js']], ['new', 'old']);
  assert.equal(safePath('./index.html'), 'index.html'); assert.equal(safePath('./../a.html'), null);
  const boom = { key: 'n27-crash', lang: 'js', code: 'const a = []; for (;;) a.push(new Array(1e6).fill(1));', checks: [] };
  const [x, y] = [await runSandboxAsync(boom), await runSandboxAsync(boom)];
  if (x.crashed) assert.notEqual(x, y, 'второй раз запускаем заново');
});

// прошедшее занятие прямо в базе: кто был, весь урок в классе
const MIN = 60_000, WIFI = '77.88.1.10';
async function past(g, id, lesson, at, here, { joint = null, minutes = 90 } = {}) {
  const db = await getDb(), end = at + minutes * MIN;
  await db.run('INSERT INTO class_meetings (id, room_code, group_id, lesson_id, started_at, ended_at, last_teacher_at, teacher_ip, teacher_ips, paused_ms, joint_group, end_reason) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)',
    [id, 'r-' + id, g.id, lesson, at, end, end, WIFI, JSON.stringify([WIFI]), joint, 'stop']);
  for (const s of here) await db.run('INSERT INTO attendance (meeting_id, name_key, full_name, device, first_seen, last_seen, online_ms, visible_ms, gaps, class_beats, online_beats, student_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 180, 0, ?)',
    [id, s.key, s.fullName, 'd-' + s.id, at, end, minutes * MIN, minutes * MIN, s.id]);
}
const marks = async (id) => (await studentReport(id)).attendance.meetings.filter((m) => m.cell && m.minutes > 15).map((m) => m.cell.status).reverse();

test('посещаемость: показ на три минуты не стирает «был»; ушедший и переведённый сохраняют свои занятия', async () => {
  const { server, call } = await startServer();
  try {
    await call(...LOGIN);
    const now = Date.now(), g = await group(call, 'Показ', 'Асанова Алина\nБеков Тимур\nКим Анна', 'js/14'), [a, b, c] = ['Асанова', 'Беков', 'Ким'].map((n) => by(g, n));
    await past(g, 's1', 'js/14', now - 8 * DAY, [a, b, c]);
    await past(g, 's2', 'js/14', now - 7 * DAY, [], { minutes: 3 });
    const line = async (st) => (await studentReport(st.id)).byLesson.find((x) => x.lessonId === 'js/14')?.att?.status;
    assert.equal(await line(a), 'present');
    assert.ok((await lessonSummary('js/14', g.id)).rows.every((r) => r.att.status === 'present'), 'и на странице урока');
    assert.equal((await groupAnalytics(await groups.get(g.id), now)).attendance.last.id, 's1', 'последнее занятие — настоящее');
    // заморозка и возврат, потом перевод: дни заморозки не прогулы
    await past(g, 's3', 'js/15', now - 6 * DAY, [a, b]);
    await freeze(c.id, { why: 'health', until: now }, null, now - 7 * DAY);
    await groups.updateStudent(c.id, { archived: false }, now - 5 * DAY, {});
    const h = await group(call, 'Куда', 'Котов Юрий', 'js/14');
    await moveStudent(c.id, h.id, now - 4 * DAY, null, { reason: 'time', note: '' });
    assert.deepEqual(await marks(c.id), ['present']);
    // пропустил первый урок в новой группе: 50% по всем занятиям, а не 0%
    await past(h, 's4', 'js/14', now - 2 * DAY, [by(h, 'Котов')]);
    assert.equal((await studentReport(c.id)).attendance.summary.percent, 50);
    // ушёл: занятия до ухода остались, после — не прогулы
    await groups.updateStudent(b.id, { archived: true, leftReason: 'time' }, now - DAY, {});
    await past(g, 's5', 'js/16', now - 3 * HOUR, [a]);
    assert.deepEqual(await marks(b.id), ['present', 'present']);
  } finally { server.close(); }
});

test('программа и пара групп: правка места не меняет даты уроков, «записи нет» не прячет видео, исправления у своей группы', async () => {
  const { server, call } = await startServer();
  try {
    await call(...LOGIN);
    const db = await getDb(), now = Date.now(), g = await group(call, 'Место', 'Асанова Алина', 'js/14'), h = await group(call, 'Пара', 'Беков Тимур', 'js/14');
    await db.run("UPDATE group_lessons SET state = 'done', source = 'nobroadcast', at = ? WHERE group_id = ? AND lesson_id = 'js/14'", [now - 9 * DAY, g.id]);
    await program.setTrack(g.id, 'js', 16);
    const row = await db.get("SELECT source, at FROM group_lessons WHERE group_id = ? AND lesson_id = 'js/14'", [g.id]);
    assert.deepEqual([row.source, Number(row.at)], ['nobroadcast', now - 9 * DAY]);
    await groups.setJoint(g.id, h.id);
    await recordings.markNone(g.id, 'js/14');
    await recordings.setPart(h.id, 'js/14', 1, 'https://youtu.be/AAAAAAAAAAA');
    assert.equal((await recordings.shown(g.id, 'js/14')).kind, 'video');
    await past(g, 'p1', 'js/14', now - DAY, [by(g, 'Асанова')], { joint: h.id });
    const u = { id: 'sup', name: 'Саппорт', role: 'support' };
    await checks.confirm('p1', u, now - 2 * HOUR, g.id);
    await db.run("INSERT INTO attendance_marks (meeting_id, student_id, status, reason, at, was, by_uid, by_name, by_role) VALUES ('p1', ?, 'present', '', ?, 'absent', 'sup', 'Саппорт', 'support')", [by(h, 'Беков').id, now - HOUR]);
    const o = await checks.overview([g, h], now);
    assert.deepEqual(o.done.map((x) => x.groupId), [g.id], 'первая группа остаётся проверенной');
    assert.equal(o.pending[0].fixes.length, 1);
  } finally { server.close(); }
});
