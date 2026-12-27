// Путь домашней работы целиком (27.12): сдал ученик, увидел учитель, долг ушёл везде одинаково. Каждый случай на старом коде падает
// Сценарий: docs/SCENARIOS.md «Тест открывает ДЗ, работы сдаются в LMS»
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { startServer, takeTest } from './helpers.js';
import { getDb } from '../../server/db.js';
import * as groups from '../../server/services/groups.js';
import * as practice from '../../server/services/practice.js';
import { submit, setWorkSince } from '../../server/services/work.js';

const DAY = 864e5;
const zip = (part) => fs.readFileSync(new URL(`../../course/js/14/materials/${part}.zip`, import.meta.url));
const HW = zip('homework'), JOINT = zip('joint');

// группа, урок js/14 проведён вчера без трансляции
async function setup(call) {
  setWorkSince(0);
  await call('POST', '/api/teacher/login', { password: 'secret' });
  const g = (await call('POST', '/api/teacher/groups', { title: 'Домашка-' + Math.random().toString(36).slice(2, 6), position: 'js/14', students: 'Асанова Алина\nБеков Тимур' })).data;
  const db = await getDb(), at = Date.now() - DAY;
  await db.run('UPDATE students SET created_at = ? WHERE group_id = ?', [at - 30 * DAY, g.id]);
  await db.run("INSERT INTO group_lessons (group_id, lesson_id, state, source, at) VALUES (?, 'js/14', 'done', 'nobroadcast', ?) ON CONFLICT (group_id, lesson_id) DO UPDATE SET state = 'done', source = 'nobroadcast', at = excluded.at", [g.id, at]);
  groups.forgetGroup(g.id);
  const token = (await call('POST', `/api/teacher/students/${g.students[0].id}/report-link`, {})).data.token;
  return { g, token, st: g.students[0], db };
}
const lessonOf = async (call, token) => (await call('GET', `/api/me/${token}/cabinet`)).data.lessons.find((l) => l.lessonId === 'js/14');
const done = (server) => { server.close(); setWorkSince(Date.UTC(2026, 11, 22) - 6 * 3600_000); };

test('«Путь» и «Задания» согласны: шаг «домашнее задание» закрыт, когда работа сдана, и открыт снова при оценке 3 и 2', async () => {
  const { call, server } = await startServer();
  try {
    const { token, st, db } = await setup(call);
    await takeTest(call, token, 3);
    assert.equal((await lessonOf(call, token)).steps.hw, 0, 'не сдано');
    // все шаги проверены кнопкой «Проверить», но работа не сдана: «Задания» просят сдать, «Путь» тоже
    const total = practice.checkedOf(practice.available('js/14').homework);
    await db.run("INSERT INTO practice_attempts (id, who, student_id, lesson_id, part, done, total, ok_steps, notes, files_hash, at) VALUES ('hw27', ?, ?, 'js/14', 'homework', ?, ?, '[]', 0, 'x', ?)", ['s:' + st.id, st.id, total, total, Date.now()]);
    let l = await lessonOf(call, token);
    assert.equal(l.work.homework.sent, false);
    assert.equal(l.steps.hw, 0, 'проверил, но не сдал: шаг остался');
    await db.run("DELETE FROM practice_attempts WHERE id = 'hw27'");
    await submit(token, 'js/14', 'homework', HW);
    assert.equal((await lessonOf(call, token)).steps.hw, 1, 'сдано, ждёт проверки: долга нет');
    const id = (await call('GET', '/api/teacher/work')).data.list[0].id;
    await call('POST', `/api/teacher/work/${id}/grade`, { grade: 5 });
    assert.equal((await lessonOf(call, token)).steps.hw, 1, 'оценка 5: «осталось: домашнее задание» не пишем');
    await call('POST', `/api/teacher/work/${id}/grade`, { grade: 2, comment: 'Шаг 1', seen: Number((await db.get('SELECT graded_at FROM work_submissions WHERE id = ?', [id])).graded_at) });
    l = await lessonOf(call, token);
    assert.equal(l.work.homework.grade, 2);
    assert.equal(l.steps.hw, 0, 'оценка 2: «Исправить» в «Заданиях», шаг и на «Пути»');
  } finally { done(server); }
});

test('одна и та же работа ушла дважды разом (обновил страницу посреди отправки): сдача одна', async () => {
  const { call, server } = await startServer();
  try {
    const { token, st, db } = await setup(call);
    const n = async () => Number((await db.get('SELECT COUNT(*) AS n FROM work_submissions WHERE student_id = ?', [st.id])).n);
    const now = Date.now();
    const two = await Promise.all([submit(token, 'js/14', 'joint', JOINT, now), submit(token, 'js/14', 'joint', JOINT, now + 5)]);
    assert.equal(await n(), 1);
    assert.ok(two.every((x) => x.joint.current), 'оба ответа говорят, что работа принята');
    await submit(token, 'js/14', 'joint', HW, now + 10); // другая работа
    await submit(token, 'js/14', 'joint', JOINT, now + 20); // вернулся к прежней: это новая сдача
    assert.equal(await n(), 3);
  } finally { done(server); }
});

test('страница урока у учителя: сданное из кабинета архивом видно в «Практика: автопроверка»', async () => {
  const { call, server } = await startServer();
  try {
    const { g, token, st } = await setup(call);
    const since = Date.now() - 1000;
    await submit(token, 'js/14', 'joint', JOINT);
    for (const opt of [{}, { since }]) {
      const p = (await practice.groupView(g.id, 'js/14', opt)).parts.joint;
      assert.equal(p.tried, 1, 'прислал один');
      assert.equal(p.students.find((s) => s.id === st.id).tries, 1);
      assert.equal(p.students.find((s) => s.id !== st.id).tries, 0);
    }
    assert.equal((await practice.groupView(g.id, 'js/14', { since: Date.now() + DAY })).parts.joint.tried, 0, 'прежние сдачи не в живой таблице');
  } finally { done(server); }
});

// Кирилл 27.12: «она должна проверяться автоматически и давать ученику обратную связь. А саппорт… подтвердить просто»
test('сдача хранит разбор по шагам: ученику что исправить, проверяющему оценка и комментарий; решение не уходит', async () => {
  const { call, server } = await startServer();
  try {
    const { token, db } = await setup(call);
    await takeTest(call, token, 3);
    const a = (await submit(token, 'js/14', 'homework', HW)).homework.current.auto;
    assert.equal(a.done, 0);
    assert.equal(a.plan, 2, 'предварительная оценка');
    assert.ok(a.steps.some((s) => s.state === 'bad') && a.fix.n >= 1 && a.fix.expected.length, 'шаги и что исправить первым');
    assert.equal(a.fix.more, undefined, 'подробной подсказки сразу нет: она после трёх попыток');
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const [q] = (await call('GET', '/api/teacher/work')).data.list;
    const d = (await call('GET', `/api/teacher/work/${q.id}`)).data;
    assert.equal(d.suggest.grade, 2);
    assert.match(d.suggest.comment, /^Сделано шагов: 0 из \d+\. Осталось: шаг \d+ «/);
    // предложенное принимается как есть: одно нажатие
    assert.equal((await call('POST', `/api/teacher/work/${q.id}/grade`, d.suggest)).status, 200);

    // код для просмотра: общая папка архива убрана, рядом заготовка; чего не прислали, берётся из неё для показа страницы
    const c = (await call('GET', `/api/teacher/work/${q.id}/content`)).data;
    const js = c.files.find((f) => f.name === 'script.js');
    assert.ok(js && js.start === js.text, 'заготовка без правок');
    assert.ok(c.page['index.html'], 'страница для показа');
    await call('POST', '/api/teacher/logout');
    assert.equal((await call('GET', `/api/teacher/work/${q.id}/content`)).status, 401, 'только сотрудникам');

    // сдано до разбора по шагам: шаги появляются, когда работу открыли
    const { makeZip } = await import('../../web/app/zip-make.js');
    await submit(token, 'js/14', 'homework', Buffer.from(await makeZip({ 'script.js': js.text + '\nconsole.log(1)' }).arrayBuffer()));
    await db.run("UPDATE work_submissions SET auto = '{\"done\":0,\"total\":5,\"first\":\"x\"}' WHERE status = 'sent'");
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const [q2] = (await call('GET', '/api/teacher/work')).data.list;
    assert.ok((await call('GET', `/api/teacher/work/${q2.id}`)).data.auto.steps.length > 3);
    assert.equal((await fetch(`http://localhost:${server.address().port}/api/me/${token}/work/js/14/homework`, { method: 'POST', headers: { 'Content-Type': 'application/zip' }, body: Buffer.from('PK') })).status, 415, 'обрывок файла — не сбой сервера');
  } finally { done(server); }
});

test('та же работа второй раз: автопроверка стала вернее, оценка поднимается', async () => {
  const { call, server } = await startServer();
  try {
    const { token, db } = await setup(call);
    await submit(token, 'js/14', 'joint', JOINT);
    await db.run("UPDATE work_submissions SET auto = '{\"done\":-1,\"total\":5}', grade = 1");
    const r = await submit(token, 'js/14', 'joint', JOINT);
    assert.equal(r.same, true);
    assert.equal(r.joint.current.grade, 2);
    assert.equal(r.joint.count, 1, 'новой сдачи нет');
  } finally { done(server); }
});

test('просмотр кода: своё отдельно от задания, строка шага остаётся', async () => {
  globalThis.location ??= { pathname: '/teacher/', origin: 'http://x' };
  const { linesOf } = await importCode();
  const start = '// ── ШАГ 1 · ПЛЮС ───\n// Что: сделать\n\n// ── ШАГ 2 · МИНУС ───\n';
  const kinds = linesOf(start.replace('сделать\n', 'сделать\nif (a) {\n  // моё пояснение\n}\n'), start, 'script.js').filter((l) => l.kind !== 'gap').map((l) => l.kind + (l.n || ''));
  assert.deepEqual(kinds, ['step1', 'task', 'own', 'own', 'own', 'step2']);
  const html = '<!--\n ── ШАГ 1 · ТЕКСТ ──\n Что: текст\n-->\n<h1>Привет</h1>\n';
  assert.deepEqual(linesOf(html.replace('</h1>', '</h1>\n<p>мой</p>'), html, 'index.html').filter((l) => l.kind !== 'gap').map((l) => l.kind), ['task', 'step', 'task', 'task', 'old', 'own']);
});
// модуль кабинета берёт подсветку по адресу сайта /app/core.js: в Node подставляем файл
async function importCode() {
  const url = new URL('../../web/teacher/work-code.js', import.meta.url), core = new URL('../../web/app/core.js', import.meta.url);
  return import('data:text/javascript,' + encodeURIComponent(fs.readFileSync(url, 'utf8').replace("'/app/core.js'", JSON.stringify(core.href))));
}
