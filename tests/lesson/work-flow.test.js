// Тест урока открывает ДЗ, ДЗ и самостоятельное сдаются архивом в LMS, учитель или саппорт ставит оценку 2–5 (22.12, SPEC.md §7.35).
// Кирилл: «Пусть тестирование будет обязательным и будет открывать доступ к дз. Пока ученик не ответит на всё правильно, что бы не мог
// дойти до дз… дз сразу прикреплялось архивом и можно было так же архивом на проверку закинуть или файлами… Дз надо, что бы всегда
// корректно проверялось и ученик видел свою оценку по пятибальной шкале к уроку». Сценарий: docs/SCENARIOS.md «Тест открывает ДЗ, работы сдаются в LMS»
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { startServer, takeTest } from './helpers.js';
import { getDb } from '../../server/db.js';
import * as staff from '../../server/services/staff.js';
import { setWorkSince } from '../../server/services/work.js';

const DAY = 864e5;
const HW = fs.readFileSync(new URL('../../course/js/14/materials/homework.zip', import.meta.url));
const JOINT = fs.readFileSync(new URL('../../course/js/14/materials/joint.zip', import.meta.url));
// пустой архив: только конец каталога
const EMPTY = Buffer.from([0x50, 0x4b, 0x05, 0x06, ...new Array(18).fill(0)]);

// группа с учеником, урок js/14 проведён на платформе вчера; ключ кабинета первого ученика
export async function setup(call, { lessonAt = Date.now() - DAY } = {}) {
  setWorkSince(0);
  await call('POST', '/api/teacher/login', { password: 'secret' });
  const g = (await call('POST', '/api/teacher/groups', { title: 'Работы-' + Math.random().toString(36).slice(2, 6), position: 'js/14', students: 'Асанова Алина\nБеков Тимур' })).data;
  const db = await getDb();
  await db.run('UPDATE students SET created_at = ? WHERE group_id = ?', [lessonAt - 30 * DAY, g.id]);
  await db.run("INSERT INTO group_lessons (group_id, lesson_id, state, source, at) VALUES (?, 'js/14', 'done', 'nobroadcast', ?) ON CONFLICT (group_id, lesson_id) DO UPDATE SET state = 'done', source = 'nobroadcast', at = excluded.at", [g.id, lessonAt]);
  const link = (await call('POST', `/api/teacher/students/${g.students[0].id}/report-link`, {})).data;
  await call('POST', '/api/teacher/logout');
  return { g, token: link.token, student: g.students[0] };
}

const send = (call, token, part, buf) => fetchRaw(call, `/api/me/${token}/work/js/14/${part}`, buf);
let BASE = '';
async function fetchRaw(call, path, buf) {
  const r = await fetch(BASE + path, { method: 'POST', headers: { 'Content-Type': 'application/zip' }, body: buf });
  return { status: r.status, data: await r.json() };
}

test('тест урока обязателен: ДЗ закрыто, пока не все ответы верные; потом архив ДЗ, сдача, проверка, оценка у ученика', async () => {
  const { call, server } = await startServer();
  BASE = 'http://localhost:' + server.address().port;
  try {
    const { token, student } = await setup(call);
    // до теста: ДЗ закрыто и на экране (locked), и на сервере (архив и сдача — 403)
    let w = (await call('GET', `/api/me/${token}/work/js/14`)).data;
    assert.equal(w.who, student.fullName, 'имя для «Это вы» на странице теста из кабинета');
    assert.equal(w.test.has, true);
    assert.equal(w.test.ok, false);
    assert.equal(w.homework.locked, true, 'ДЗ закрыто до теста');
    assert.equal((await call('GET', `/api/me/${token}/homework/js/14/homework.zip`)).status, 403, 'архив ДЗ не отдаётся');
    assert.equal((await call('GET', `/api/me/${token}/homework/js/14/script.js`)).status, 403, 'и файлы ДЗ тоже');
    let r = await send(call, token, 'homework', HW);
    assert.equal(r.status, 403);
    assert.equal(r.data.reason, 'test');
    assert.equal((await call('POST', `/api/me/${token}/practice/js/14/homework`, { files: { 'script.js': 'x' } })).status, 403, 'автопроверка ДЗ — тоже после теста');

    // тест с ошибкой: ДЗ по-прежнему закрыто, пересдать можно
    const t1 = await takeTest(call, token, 2);
    assert.equal(t1.review.percent, 67);
    w = (await call('GET', `/api/me/${token}/work/js/14`)).data;
    assert.equal(w.homework.locked, true, '67% — ДЗ закрыто');
    assert.equal((await call('GET', `/api/me/${token}/homework/js/14/homework.zip`)).status, 403);

    // пересдал на все верно — ДЗ открылось: архив со стартовыми файлами отдаётся
    const t2 = await takeTest(call, token, 3);
    assert.equal(t2.review.percent, 100);
    w = (await call('GET', `/api/me/${token}/work/js/14`)).data;
    assert.equal(w.test.ok, true);
    assert.equal(w.test.first, 67, 'первая попытка запомнена (из неё оценка за тест)');
    assert.equal(w.homework.locked, false);
    const zip = await fetch(`${BASE}/api/me/${token}/homework/js/14/homework.zip`);
    assert.equal(zip.status, 200);
    assert.deepEqual(Buffer.from(await zip.arrayBuffer()), HW, 'тот же архив, что в материалах урока');
    assert.equal((await fetch(`${BASE}/api/me/${token}/homework/js/14/script.js`)).status, 200, 'и файл ДЗ для «Практики в браузере»');
    assert.equal((await fetch(`${BASE}/api/me/${token}/homework/js/14/..%2F..%2Fteacher%2Fhomework-solution.js`)).status, 404, 'решение учителя — никогда');

    // плохие архивы: пустой, не архив, слишком большой
    assert.equal((await send(call, token, 'homework', EMPTY)).status, 400, 'пустой архив');
    assert.equal((await send(call, token, 'homework', Buffer.from('просто текст, не zip'))).status, 415, 'не архив');
    assert.equal((await send(call, token, 'homework', Buffer.concat([HW, Buffer.alloc(3.1 * 1024 * 1024)]))).status, 413, 'больше 3 МБ');
    assert.equal((await send(call, token, 'solo', HW)).status, 400, 'дополнительное не сдаётся на оценку');

    // сдал ДЗ: на проверке, оценки нет
    r = await send(call, token, 'homework', HW);
    assert.equal(r.status, 200, JSON.stringify(r.data));
    assert.equal(r.data.homework.current.status, 'sent');
    assert.equal(r.data.homework.mark, null);
    // та же работа второй раз — не новая сдача
    assert.equal((await send(call, token, 'homework', HW)).data.same, true);

    // самостоятельное с автопроверкой — оценка сама, по шагам (заготовка без кода — 2)
    r = await send(call, token, 'joint', JOINT);
    assert.equal(r.status, 200, JSON.stringify(r.data));
    assert.equal(r.data.joint.current.status, 'graded');
    assert.equal(r.data.joint.current.byRole, 'auto');
    assert.equal(r.data.joint.current.grade, 2);

    // учитель: очередь «На проверке», архив, оценка
    await call('POST', '/api/teacher/login', { password: 'secret' });
    let q = (await call('GET', '/api/teacher/work')).data.list;
    assert.equal(q.length, 1, 'в очереди только ДЗ (самостоятельное оценено автопроверкой)');
    assert.equal(q[0].name, student.fullName);
    assert.equal(q[0].part, 'homework');
    const id = q[0].id;
    const dl = await call('GET', `/api/teacher/work/${id}/download`);
    assert.equal(dl.status, 200);
    assert.equal((await call('POST', `/api/teacher/work/${id}/grade`, { grade: 6 })).status, 400, 'оценка 2–5');
    assert.equal((await call('POST', `/api/teacher/work/${id}/grade`, { grade: 3 })).status, 400, 'тройка без комментария — ученик не поймёт, что исправить');
    r = await call('POST', `/api/teacher/work/${id}/grade`, { grade: 4, comment: 'Шаг 3: проверьте селектор' });
    assert.equal(r.status, 200, JSON.stringify(r.data));
    assert.equal(r.data.grade, 4);
    assert.equal((await call('GET', '/api/teacher/work')).data.list.length, 0, 'очередь пуста');
    await call('POST', '/api/teacher/logout');

    // ученик видит оценку и комментарий к уроку
    w = (await call('GET', `/api/me/${token}/work/js/14`)).data;
    assert.equal(w.homework.mark.grade, 4);
    assert.equal(w.homework.mark.comment, 'Шаг 3: проверьте селектор');
    const c = (await call('GET', `/api/me/${token}/cabinet`)).data;
    const l = c.lessons.find((x) => x.lessonId === 'js/14');
    assert.equal(l.work.homework.grade, 4);
    assert.match(l.test, /&me=1$/, 'тест из кабинета — без кода ученика');
    // оценка урока: тест по первой попытке 67% → 3, самостоятельное 2, ДЗ 4 (вес 2): (3 + 2 + 8) / 4 = 3,25 → 3
    assert.equal(l.work.grade.state, 'done');
    assert.equal(l.work.grade.mark, 3);
    const mod = c.grades.modules.find((m) => m.counted);
    assert.equal(mod.mark, 3);
    assert.ok(c.grades.recommend.some((x) => x.kind === 'fix' && x.part === 'joint'), 'рекомендация: самостоятельное на 2 — исправить');

    // сдал новую версию после оценки: прежняя оценка видна, новая работа — на проверке; оценить старую нельзя
    r = await send(call, token, "homework", JOINT); // другой архив — новая версия
    assert.equal(r.status, 200);
    assert.equal(r.data.homework.current.status, 'sent');
    assert.equal(r.data.homework.mark.grade, 4, 'прежняя оценка остаётся, пока новую не проверили');
    await call('POST', '/api/teacher/login', { password: 'secret' });
    q = (await call('GET', '/api/teacher/work')).data.list;
    assert.equal(q.length, 1);
    assert.equal(q[0].before.grade, 4, 'проверяющий видит прежнюю оценку');
    const old = await call('POST', `/api/teacher/work/${id}/grade`, { grade: 5, comment: '' });
    assert.equal(old.status, 409, 'старую версию оценить нельзя: проверяют новую');
    assert.equal(old.data.reason, 'newer');
    assert.equal((await call('POST', `/api/teacher/work/${q[0].id}/grade`, { grade: 5 })).status, 200);
    await call('POST', '/api/teacher/logout');
  } finally { server.close(); setWorkSince(Date.UTC(2026, 11, 22) - 6 * 3600_000); }
});

test('убран из группы: сдать нельзя, в очереди учителя его работ нет; чужой учитель работу не видит', async () => {
  const { call, server } = await startServer();
  BASE = 'http://localhost:' + server.address().port;
  try {
    const { g, token, student } = await setup(call);
    await takeTest(call, token, 3);
    assert.equal((await send(call, token, 'homework', HW)).status, 200);
    const t = await staff.create({ name: 'Чужой Учитель', login: 'w-other', role: 'teacher' });
    await call('POST', '/api/teacher/login', { login: 'w-other', password: t.password });
    assert.equal((await call('GET', '/api/teacher/work')).data.list.length, 0, 'чужая группа — не его очередь');
    const id = (await (await getDb()).get('SELECT id FROM work_submissions WHERE student_id = ?', [student.id])).id;
    assert.equal((await call('GET', `/api/teacher/work/${id}`)).status, 404, 'и по номеру не открыть');
    assert.equal((await call('POST', `/api/teacher/work/${id}/grade`, { grade: 5 })).status, 404);
    await call('POST', '/api/teacher/logout');
    await call('POST', '/api/teacher/login', { password: 'secret' });
    await call('PATCH', `/api/teacher/students/${student.id}`, { archived: true, leftReason: 'other', leftNote: 'переехал' });
    assert.equal((await call('GET', '/api/teacher/work')).data.list.length, 0, 'убранного из группы нет в очереди');
    await call('POST', '/api/teacher/logout');
    const r = await send(call, token, 'homework', JOINT);
    assert.equal(r.status, 409, 'убранный из группы не сдаёт');
    assert.ok(g);
  } finally { server.close(); setWorkSince(Date.UTC(2026, 11, 22) - 6 * 3600_000); }
});
