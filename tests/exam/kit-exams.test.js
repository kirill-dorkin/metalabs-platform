// Тестирования курса (docs/ENGINE-TZ.md, раздел 8): семь коротких тестирований, состав которых собрал движок-конструктор,
// проводятся существующей страницей теста. Сценарий: группа прошла первые 12 уроков JavaScript → преподаватель создаёт
// «Тестирование 3» (полный тест раздела ещё закрыт) → ученик проходит его целиком → итог по темам этого тестирования.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { correctAnswer } from './helpers.js';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mlp-kit-'));
for (const k of ['VERCEL', 'DATABASE_URL', 'EXAM_SOURCE_DATABASE_URL', 'ABLY_API_KEY']) delete process.env[k];
process.env.SQLITE_PATH = path.join(tmp, 'test.sqlite');
process.env.TEACHER_PASSWORD = 'secret-pass';

const { createPlatform } = await import('../../server/app.js');
const { getDb } = await import('../../server/db.js');
const { kitExamsReady } = await import('../../server/services/kit-exams.js');
const { EXAM_BY_ID } = await import('../../engine/banks/index.js');
const { buildLayout, gradeAttempt, publicItem, bankStats } = await import('../../engine/exam.js');
await kitExamsReady();
const KIT = ['t1', 't2', 't3', 't4', 't5', 't6', 't7'].map((id) => EXAM_BY_ID[id]);

let server, base, cookie = '';
before(async () => { server = createPlatform().listen(0); await new Promise((r) => server.once('listening', r)); base = `http://127.0.0.1:${server.address().port}`; });
after(() => { server.close(); fs.rmSync(tmp, { recursive: true, force: true }); });
async function call(method, url, body, { token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (cookie) headers.Cookie = cookie;
  if (token) headers['X-Attempt-Token'] = token;
  const res = await fetch(base + url, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const sc = res.headers.get('set-cookie');
  if (sc && sc.startsWith('ml_teacher=') && !sc.includes('Max-Age=0')) cookie = sc.split(';')[0];
  return { status: res.status, data: await res.json().catch(() => null) };
}

test('семь тестирований курса зарегистрированы как тесты и помещаются в урок', () => {
  assert.equal(KIT.filter(Boolean).length, 7);
  for (const b of KIT) {
    const st = bankStats(b);
    assert.equal(b.kit, true, b.id);
    assert.equal(b.duration, 80, b.id + ': окно тестирования 50 минут на вопросы и 30 на код');
    assert.ok(st.minutes <= 80 / 1.5 + 1, `${b.id}: расчётное время ${st.minutes} мин не больше двух третей окна`);
    assert.ok(st.questions >= 30 && st.questions <= 45, `${b.id}: вопросов ${st.questions}`);
    assert.ok(st.practice >= 1 && st.practice <= 3, `${b.id}: задач на код ${st.practice}`); // сколько помещается в расчётное время кода (20 минут)
    assert.ok(b.topics.length && b.topics.every((t) => b.items.some((q) => q.topic === t.id || (q.checks || []).some((c) => c.topic === t.id))), b.id + ': в итогах только темы заданий этого тестирования');
  }
  assert.deepEqual(EXAM_BY_ID.t1.needs, { start: 2, html: 13 });
  assert.deepEqual(EXAM_BY_ID.t3.needs, { js: 12 });
  assert.deepEqual(EXAM_BY_ID.t5.needs, { ts: 6, js: 24 });
  assert.equal(EXAM_BY_ID.t3.lessons, 'JavaScript 1–12');
  assert.equal(EXAM_BY_ID.t2.lessons, 'Git 1–4 + повторение: HTML&CSS');
  assert.ok(EXAM_BY_ID.t2.items.some((q) => q.topic === 't14') && EXAM_BY_ID.t2.items.some((q) => q.topic === 't01'), 'сборное тестирование: задания из двух банков');
  assert.ok(bankStats(EXAM_BY_ID.t1).questions < bankStats(EXAM_BY_ID.html).questions / 2 + 1, 'вопросов вдвое меньше, чем в полном тесте раздела');
});

for (const b of KIT) {
  test(`${b.id}: идеальная попытка = 100%, пустая = 0%, от простого к сложному, ответы не утекают`, () => {
    const layout = buildLayout(b, 'perfect');
    const answers = Object.fromEntries(layout.items.map((e) => [e.id, correctAnswer(e, b)]));
    const r = gradeAttempt(b, layout, answers);
    assert.equal(r.percent, 100);
    for (const [t, v] of Object.entries(r.byTopic)) assert.equal(v.percent, 100, `${b.id}: тема ${t}`);
    assert.equal(gradeAttempt(b, layout, {}).total, 0);
    const levels = layout.items.map((e) => b.itemById[e.id].level);
    assert.deepEqual(levels, [...levels].sort((x, y) => x - y));
    const pub = JSON.stringify(layout.items.map((e, i) => publicItem(b, e, i)));
    assert.ok(!pub.includes('"correct"') && !pub.includes('"accept"') && !pub.includes('"pairs"') && !pub.includes('solution'));
    assert.equal(layout.items.filter((e) => b.itemById[e.id].reserve).length, 0, 'без вариантов запасных вопросов в тесте нет');
  });

  test(`${b.id}: «разные вопросы у соседей»: столько же заданий и те же баллы по темам`, () => {
    const shape = (layout) => JSON.stringify(Object.entries(gradeAttempt(b, layout, {}).byTopic).map(([t, v]) => [t, v.max]));
    const plain = buildLayout(b, 'base');
    const sets = new Set();
    for (const seed of ['s1', 's2', 's3', 's4', 's5', 's6']) {
      const v = buildLayout(b, seed, { variants: true });
      assert.equal(v.items.length, plain.items.length);
      assert.equal(shape(v), shape(plain));
      const answers = Object.fromEntries(v.items.map((e) => [e.id, correctAnswer(e, b)]));
      assert.equal(gradeAttempt(b, v, answers).percent, 100);
      sets.add(v.items.map((e) => e.id).sort().join());
    }
    assert.ok(sets.size >= 3, `${b.id}: варианты почти не отличаются: ${sets.size} из 6`);
  });
}

test('тестирование 3 открывается после 12 уроков JavaScript, полный тест раздела и тестирование 4 ещё закрыты; ученик проходит его целиком', async () => {
  await call('POST', '/api/teacher/login', { password: 'secret-pass' });
  const list = (await call('GET', '/api/teacher/exams')).data;
  assert.deepEqual(list.filter((b) => b.kit).map((b) => b.id), ['t1', 't2', 't3', 't4', 't5', 't6', 't7']);
  assert.equal(list.find((b) => b.id === 't3').duration, 80);
  // группа: следующий урок JavaScript #13, первые 12 пройдены
  const g = (await call('POST', '/api/teacher/groups', { title: 'Тестирование JS', students: 'Асанова Алина Бакытовна\nБеков Тимур Азаматович', position: 'js/13' })).data;
  const full = await call('POST', '/api/teacher/sessions', { groupId: g.id, block: 'js' });
  assert.equal(full.status, 409, 'полный тест раздела: только после всех 24 уроков');
  const early = await call('POST', '/api/teacher/sessions', { groupId: g.id, block: 't4' });
  assert.equal(early.status, 409);
  assert.match(early.data.error, /JavaScript 12 из 24/, 'сказано, сколько уроков пройдено из нужных');
  const made = await call('POST', '/api/teacher/sessions', { groupId: g.id, block: 't3' });
  assert.equal(made.status, 200, JSON.stringify(made.data));
  const s = made.data;
  assert.equal(s.durationMin, 80);
  assert.match(s.title, /Тестирование 3\. JavaScript, уроки 1–12/);

  const db = await getDb();
  const pin = (await db.get('SELECT pin FROM students WHERE group_id = ? AND last_name = ?', [g.id, 'Асанова'])).pin;
  const join = await call('POST', '/api/exam/join', { code: s.code, lastName: 'Асанова', firstName: 'Алина', middleName: 'Бакытовна', confirm: true, device: 'kit-dev-1', pin });
  assert.equal(join.status, 200, JSON.stringify(join.data));
  const token = join.data.token;
  let st = (await call('POST', '/api/exam/start', {}, { token })).data;
  const bank = EXAM_BY_ID.t3;
  assert.equal(st.items.length, bank.items.length, 'ученик получил столько заданий, сколько собрал движок');
  assert.ok(st.items.every((it) => it.topic !== 'j08'), 'все задания из тем уроков 1–11: вопросы темы «JS 12–13» ждут четвёртого тестирования');
  const layout = JSON.parse((await db.get('SELECT layout FROM exam_attempts WHERE token = ?', [token])).layout);
  assert.equal(layout.bank, 't3');
  const answers = Object.fromEntries(layout.items.map((e) => [e.id, correctAnswer(e, bank)]));
  assert.equal((await call('PUT', '/api/exam/answers', { answers, rev: 1 }, { token })).status, 200);
  const done = await call('POST', '/api/exam/finish', {}, { token });
  assert.equal(done.status, 200, JSON.stringify(done.data));
  const view = (await call('GET', `/api/teacher/sessions/${s.id}`)).data;
  const mine = view.attempts.find((a) => /Асанова/.test(a.fullName));
  assert.equal(mine.percent, 100);
  assert.equal(view.bank.questions, bankStats(bank).questions, 'в отчёте учителя цифры этого тестирования, а не всего раздела');
});

test('сборное тестирование 2 открывается после HTML&CSS и Git; в попытке задания обоих разделов', async () => {
  const g = (await call('POST', '/api/teacher/groups', { title: 'Тестирование Git', students: 'Васильев Олег Петрович', position: 'js/01' })).data;
  const made = await call('POST', '/api/teacher/sessions', { groupId: g.id, block: 't2', variants: true });
  assert.equal(made.status, 200, JSON.stringify(made.data));
  const db = await getDb();
  const pin = (await db.get('SELECT pin FROM students WHERE group_id = ?', [g.id])).pin;
  const token = (await call('POST', '/api/exam/join', { code: made.data.code, lastName: 'Васильев', firstName: 'Олег', middleName: 'Петрович', confirm: true, device: 'kit-dev-2', pin })).data.token;
  const st = (await call('POST', '/api/exam/start', {}, { token })).data;
  const topics = new Set(st.items.map((it) => it.topic));
  assert.ok(['t14', 't15', 't16', 't17'].every((t) => topics.has(t)), 'все четыре темы Git');
  assert.ok([...topics].some((t) => /^t0\d|^t1[0-3]/.test(t)), 'и темы HTML&CSS');
  assert.equal(st.items.length, EXAM_BY_ID.t2.items.length, 'у варианта столько же заданий');
  // группа, которая не прошла Git, второе тестирование открыть не может
  const g2 = (await call('POST', '/api/teacher/groups', { title: 'Рано для Git', students: 'Гришина Нина Олеговна', position: 'git/02' })).data;
  const no = await call('POST', '/api/teacher/sessions', { groupId: g2.id, block: 't2' });
  assert.equal(no.status, 409);
  assert.match(no.data.error, /Git & GitHub 1 из 4/);
});

// 26.11 (Кирилл: «чтобы учитывалось тестирование… после него пара уроков с повторением плохо усвоенных навыков была и прям написано было
// у группы, какой процент по этим навыкам был… всё с одного источника»): docs/SCENARIOS.md, docs/STANDARD.md 2.12
test('итог тестирования идёт в навыки: вопрос привязан к навыку курса; урок повторения считает проценты группы по тестированию', async () => {
  const { pack } = await import('../../server/services/learn.js');
  const P = await pack();
  // всё из одного источника: в составе тестирования нет вопросов на дополнительные навыки и на навыки следующих уроков
  const order = new Map(P.roadmap.filter((p) => p.kind === 'lesson').map((p, i) => [p.lesson, i]));
  const byId = new Map(P.pool.map((e) => [e.id, e]));
  for (const b of KIT) {
    const limit = Math.max(...[...P.exams[b.id].lessons, ...P.exams[b.id].again].map((l) => order.get(l)));
    const taken = b.items.map((it) => P.pool.find((e) => e.id.endsWith(':' + it.id)));
    assert.ok(taken.every((e) => e?.skills?.length), `${b.id}: у каждого задания есть навык`);
    assert.ok(taken.every((e) => e.skills.every((id) => !P.skills[id].extra && order.get(P.skills[id].lesson) <= limit)), `${b.id}: только обязательные навыки пройденных уроков`);
  }
  assert.ok(byId.get('html:p1-profile').skills.includes('html.link.blank') && !EXAM_BY_ID.t1.items.some((it) => it.id === 'p1-profile'), 'задача с критерием на дополнительный навык осталась в запасе');

  const g = (await call('POST', '/api/teacher/groups', { title: 'Итог в навыки', students: 'Жумабаев Эрлан Маратович\nИсаева Мээрим Кубановна\nКасымов Данияр Русланович', position: 'js/13' })).data;
  const s = (await call('POST', '/api/teacher/sessions', { groupId: g.id, block: 't3' })).data;
  const db = await getDb(), bank = EXAM_BY_ID.t3;
  const strict = P.pool.find((e) => e.id === 'js:j02-strict'); // вопрос про ===: навык «Строгое равенство»
  assert.deepEqual(strict.skills, ['js.strict']);
  const write = async (lastName, firstName, middleName, spoil) => {
    const pin = (await db.get('SELECT pin FROM students WHERE group_id = ? AND last_name = ?', [g.id, lastName])).pin;
    const token = (await call('POST', '/api/exam/join', { code: s.code, lastName, firstName, middleName, confirm: true, device: 'kit-' + lastName, pin })).data.token;
    await call('POST', '/api/exam/start', {}, { token });
    const layout = JSON.parse((await db.get('SELECT layout FROM exam_attempts WHERE token = ?', [token])).layout);
    const answers = Object.fromEntries(layout.items.map((e) => [e.id, correctAnswer(e, bank)]));
    spoil(answers, layout);
    await call('PUT', '/api/exam/answers', { answers, rev: 1 }, { token });
    assert.equal((await call('POST', '/api/exam/finish', {}, { token })).status, 200);
  };
  const wrong = (answers, layout) => { const e = layout.items.find((x) => x.id === 'j02-strict'); answers[e.id] = (correctAnswer(e, bank) + 1) % e.perm.length; };
  await write('Жумабаев', 'Эрлан', 'Маратович', wrong);                                   // ошибся в вопросе про ===
  await write('Исаева', 'Мээрим', 'Кубановна', (answers) => { delete answers['j02-strict']; }); // не успела ответить: в навык не идёт
  // третий ученик тестирование не писал
  const r = (await call('GET', `/api/teacher/groups/${g.id}/kit/review/t3`)).data;
  assert.deepEqual([r.source, r.wrote, r.students], ['exam', 2, 3], 'проценты по итогам тестирования; писали двое из трёх');
  assert.deepEqual([r.weak, r.presentation.blocks[0].skill, r.presentation.blocks[0].percent], [1, 'js.strict', 0], 'слабый навык один: тот, где ошиблись; пропущенный вопрос не считается ошибкой');
  assert.ok(r.asked > 20, 'по остальным навыкам тестирования у группы есть ответы, и они сданы');
});
