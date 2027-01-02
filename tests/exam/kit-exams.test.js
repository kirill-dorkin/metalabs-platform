// Тестирования курса (SPEC.md §7.25). 28.11, Кирилл: «Надо, что бы из тестов на каждом уроке и из задач собирался тест… буквально было
// только то, что проходили и было рандомным… на каждый вопрос дается по 2 минуты и 2 задания любых, по теме, что были у них на
// практике… тест длится 80 минут, это будет 30 вопросов и 2 задание… на задание 10 мин».
// Сценарий: группа прошла первые 12 уроков JavaScript → преподаватель создаёт «Тестирование 3» → каждый ученик получает свои
// 30 вопросов из тестов уроков 1–12 и 2 задачи на код → итог по урокам и в навыки (урок повторения считает по нему проценты).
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
const { sampleLayout, gradeAttempt, publicItem } = await import('../../engine/exam.js');
const { loadBank } = await import('../../engine/lessons.js');
const { pack } = await import('../../server/services/learn.js');
const { runPractice } = await import('../../engine/practice.js');
await kitExamsReady();
const KIT = ['t1', 't2', 't3', 't4', 't5', 't6', 't7'].map((id) => EXAM_BY_ID[id]);
const P = await pack();
const order = new Map(P.roadmap.filter((p) => p.kind === 'lesson').map((p, i) => [p.lesson, i]));
for (const s of P.stretch || []) s.lessons.forEach((l, i) => order.set(l, order.get(s.after) + (i + 1) / 100));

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
const kinds = (b, layout) => layout.items.map((e) => b.itemById[e.id]);

test('семь тестирований: 80 минут — 30 вопросов по 2 минуты и 2 задачи по 10; вопросы — тесты уроков тестирования, задачи — по пройденным урокам', () => {
  assert.equal(KIT.filter(Boolean).length, 7);
  const quiz = loadBank().byId;
  for (const b of KIT) {
    assert.equal(b.kit, true, b.id);
    assert.equal(b.duration, 80, b.id);
    assert.deepEqual([b.sample.questions, b.sample.questionMin, b.sample.tasks, b.sample.taskMin], [30, 2, 2, 10], b.id + ': правило из паспорта курса');
    const scope = new Set([...b.sample.fresh, ...b.sample.again]);
    assert.ok(b.active.length >= 30, `${b.id}: вопросов в запасе ${b.active.length}`);
    for (const q of b.active) {
      assert.ok(scope.has(q.topic), `${b.id}: вопрос ${q.id} из урока вне тестирования`);
      assert.deepEqual([q.points, q.minutes], [1, 2], `${b.id}: вопрос ${q.id} — 1 балл, 2 минуты`);
      // 28.11 единая система (SPEC.md §7.26): вопрос тестирования — упражнение тренажёра своего урока: тот же id, текст и навык
      const it = P.items[q.id];
      assert.ok(it, `${b.id}: ${q.id} — упражнение тренажёра`);
      assert.deepEqual([it.text, it.skill, it.lesson], [q.text, q.skill, q.topic], `${b.id}: ${q.id} — тот же вопрос, что в тренажёре`);
      assert.ok(!P.skills[it.skill].extra, `${b.id}: ${q.id} — не дополнительный навык (его проходят не все группы)`);
    }
    // вопросы тестов уроков в тренажёре — в запасе тестирования; прежние «урок:вопрос» только для старых попыток
    const ids = new Set(b.active.map((q) => q.id));
    for (const l of scope) for (const x of quiz[l]?.questions || []) if (P.items[`${l}#${x.id}`] && !P.skills[P.items[`${l}#${x.id}`].skill].extra && ['choice', 'multi'].includes(P.items[`${l}#${x.id}`].type)) assert.ok(ids.has(`${l}#${x.id}`), `${b.id}: вопрос теста урока ${l}#${x.id} в запасе`);
    assert.ok(b.questions.filter((q) => /^[a-z]+\/\d{2}:/.test(q.id)).every((q) => q.reserve && q.retired), `${b.id}: «урок:вопрос» — только для старых попыток`);
    const limit = Math.max(...[...scope].map((l) => order.get(l)));
    assert.ok(b.practice.length >= 2, `${b.id}: задач на код ${b.practice.length}, нужно хотя бы 2`);
    for (const t of b.practice) {
      assert.deepEqual([t.points, t.minutes], [5, 10], `${b.id}: задача ${t.id} — 5 баллов, 10 минут`);
      assert.ok([...t.lessons, ...t.needs].every((l) => order.get(l) <= limit), `${b.id}: задача ${t.id} только на уроки до тестирования`);
      assert.ok(t.lessons.some((l) => scope.has(l)) || t.needs.some((l) => scope.has(l)), `${b.id}: задача ${t.id} по урокам тестирования`);
      assert.ok(b.solutions[t.id], `${b.id}: у задачи ${t.id} есть эталон`);
    }
    assert.ok(b.topics.every((t) => scope.has(t.id)), b.id + ': темы итогов — уроки тестирования');
  }
  assert.deepEqual(EXAM_BY_ID.t1.needs, { start: 2, html: 13 });
  assert.deepEqual(EXAM_BY_ID.t3.needs, { js: 12 });
  assert.deepEqual(EXAM_BY_ID.t5.needs, { ts: 6, js: 24 });
  assert.equal(EXAM_BY_ID.t3.lessons, 'JavaScript 1–12');
  assert.equal(EXAM_BY_ID.t2.lessons, 'Git 1–4 + повторение: HTML&CSS');
  assert.deepEqual(EXAM_BY_ID.t3.practice.map((t) => t.id).sort(), ['l1-delivery', 'l2-guests', 'l3-stock'], 'у JavaScript 1–12 свои задачи: в банке раздела задач только на уроки 1–11 нет');
});

for (const b of KIT) {
  test(`${b.id}: у каждого свой набор — 30 вопросов поровну с уроков и 2 задачи; 100% за верные ответы, 0 за пустые; ответы не утекают`, () => {
    const sets = new Set();
    for (const seed of ['s1', 's2', 's3', 's4', 's5', 's6']) {
      const layout = sampleLayout(b, seed), items = kinds(b, layout);
      const qs = items.filter((x) => x.type !== 'code'), ts = items.filter((x) => x.type === 'code');
      assert.equal(qs.length, 30, `${b.id}: вопросов`);
      assert.equal(ts.length, 2, `${b.id}: задач`);
      assert.equal(new Set(layout.items.map((e) => e.id)).size, 32, `${b.id}: без повторов`);
      // поровну с уроков: с новых уроков тестирования разница не больше одного вопроса
      const per = b.sample.fresh.filter((l) => b.active.some((q) => q.topic === l)).map((l) => qs.filter((q) => q.topic === l).length);
      if (per.length <= 20) assert.ok(Math.max(...per) - Math.min(...per) <= 1, `${b.id}: вопросы по урокам ${per.join(',')}`);
      // порядок по урокам
      const at = qs.map((q) => [...b.sample.fresh, ...b.sample.again].indexOf(q.topic));
      assert.deepEqual(at, [...at].sort((x, y) => x - y), `${b.id}: вопросы по порядку уроков`);
      const answers = Object.fromEntries(layout.items.map((e) => [e.id, correctAnswer(e, b)]));
      const r = gradeAttempt(b, layout, answers);
      assert.deepEqual([r.max, r.percent], [40, 100], `${b.id}: 30 баллов за вопросы и 10 за задачи`);
      assert.equal(gradeAttempt(b, layout, {}).total, 0);
      const pub = JSON.stringify(layout.items.map((e, i) => publicItem(b, e, i)));
      assert.ok(!pub.includes('"correct"') && !pub.includes('"explain"') && !pub.includes('solution'), `${b.id}: ответы не утекают`);
      sets.add(layout.items.map((e) => e.id).sort().join());
    }
    assert.equal(sets.size, 6, `${b.id}: у шести учеников шесть разных наборов`);
  });
}

test('только то, что группа прошла: вопросы и задачи — с пройденных уроков; повторение прошлого раздела — треть вопросов', () => {
  const t1 = EXAM_BY_ID.t1;
  const five = new Set(['start/01', 'start/02', 'html/01', 'html/02', 'html/03', 'html/04', 'html/05']);
  const items = kinds(t1, sampleLayout(t1, 'five', { passed: five }));
  assert.equal(items.filter((x) => x.type !== 'code').length, 30);
  assert.ok(items.every((x) => (x.type === 'code' ? [...x.lessons, ...x.needs] : [x.topic]).every((l) => five.has(l))), 'ничего с непройденных уроков');
  assert.deepEqual(items.filter((x) => x.type === 'code').map((x) => x.id), ['p1-profile'], 'задача одна: другие требуют непройденных уроков');
  // растянутая группа: уроки второго месяца в её тестировании, у обычной группы их нет
  const usual = new Set([...order.keys()].filter((l) => order.get(l) <= order.get('html/13')));
  const stretched = new Set([...usual, ...P.stretch[0].lessons]);
  assert.ok(!kinds(t1, sampleLayout(t1, 'u', { passed: usual })).some((x) => x.topic.startsWith('htmlx/')), 'обычная группа: без второго месяца');
  assert.ok(kinds(t1, sampleLayout(t1, 'x', { passed: stretched })).some((x) => x.topic.startsWith('htmlx/')), 'растянутая: и второй месяц');
  // сборное «Git + повторение HTML&CSS»: 20 вопросов Git, 10 HTML&CSS
  const t2 = EXAM_BY_ID.t2, qs = kinds(t2, sampleLayout(t2, 'mix')).filter((x) => x.type !== 'code');
  assert.deepEqual([qs.filter((q) => q.topic.startsWith('git/')).length, qs.filter((q) => !q.topic.startsWith('git/')).length], [20, 10]);
});

test('тестирование 3 открывается после 12 уроков JavaScript; ученик получает свои 30 вопросов уроков 1–12 и 2 задачи, проходит его целиком', async () => {
  await call('POST', '/api/teacher/login', { password: 'secret-pass' });
  const list = (await call('GET', '/api/teacher/exams')).data;
  assert.deepEqual(list.filter((b) => b.kit).map((b) => b.id), ['t1', 't2', 't3', 't4', 't5', 't6', 't7']);
  assert.deepEqual(list.find((b) => b.id === 't3').sample, { questions: 30, tasks: 2, pool: EXAM_BY_ID.t3.active.length, taskPool: 3 }, 'учителю — правило и запас');
  const g = (await call('POST', '/api/teacher/groups', { title: 'Тестирование JS', students: 'Асанова Алина Бакытовна\nБеков Тимур Азаматович', position: 'js/13' })).data;
  assert.equal((await call('POST', '/api/teacher/sessions', { groupId: g.id, block: 'js' })).status, 409, 'полный тест раздела: только после всех 24 уроков');
  const early = await call('POST', '/api/teacher/sessions', { groupId: g.id, block: 't4' });
  assert.equal(early.status, 409);
  assert.match(early.data.error, /JavaScript 12 из 24/);
  const made = await call('POST', '/api/teacher/sessions', { groupId: g.id, block: 't3' });
  assert.equal(made.status, 200, JSON.stringify(made.data));
  const s = made.data;
  assert.equal(s.durationMin, 80);

  const db = await getDb(), bank = EXAM_BY_ID.t3;
  const enter = async (lastName, firstName, middleName) => {
    const pin = (await db.get('SELECT pin FROM students WHERE group_id = ? AND last_name = ?', [g.id, lastName])).pin;
    const join = await call('POST', '/api/exam/join', { code: s.code, lastName, firstName, middleName, confirm: true, device: 'kit-' + lastName, pin });
    assert.equal(join.status, 200, JSON.stringify(join.data));
    const st = (await call('POST', '/api/exam/start', {}, { token: join.data.token })).data;
    const layout = JSON.parse((await db.get('SELECT layout FROM exam_attempts WHERE token = ?', [join.data.token])).layout);
    return { token: join.data.token, st, layout };
  };
  const a = await enter('Асанова', 'Алина', 'Бакытовна'), b = await enter('Беков', 'Тимур', 'Азаматович');
  assert.equal(a.st.items.length, 32, '30 вопросов и 2 задачи');
  assert.ok(a.st.items.every((it) => order.get(it.topic) <= order.get('js/12')), 'всё с уроков 1–12');
  assert.equal(a.st.items.filter((it) => it.type === 'code').length, 2);
  assert.notDeepEqual(a.layout.items.map((e) => e.id).sort(), b.layout.items.map((e) => e.id).sort(), 'у соседа другой набор');
  const answers = Object.fromEntries(a.layout.items.map((e) => [e.id, correctAnswer(e, bank)]));
  assert.equal((await call('PUT', '/api/exam/answers', { answers, rev: 1 }, { token: a.token })).status, 200);
  assert.equal((await call('POST', '/api/exam/finish', {}, { token: a.token })).status, 200);
  const view = (await call('GET', `/api/teacher/sessions/${s.id}`)).data;
  assert.equal(view.attempts.find((x) => /Асанова/.test(x.fullName)).percent, 100);
  // отчёт и таблица: правило тестирования (30 вопросов и 2 задачи, 40 баллов), а не размер запаса; баллы заданий свои
  const pdf = await fetch(`${base}/api/teacher/sessions/${s.id}/report.pdf`, { headers: { Cookie: cookie } });
  assert.equal(pdf.status, 200);
  assert.ok((await pdf.arrayBuffer()).byteLength > 2000, 'PDF собран');
  const csv = await (await fetch(`${base}/api/teacher/sessions/${s.id}/export.csv`, { headers: { Cookie: cookie } })).text();
  assert.ok(csv.includes('Асанова') && csv.includes('(из 5)') && csv.includes('(из 1)'), 'в таблице у задачи 5 баллов, у вопроса 1');
});

test('задачи на код: ненаписанная функция снимает только свой критерий; условие в тексте задачи, а не в редакторе (02.01)', () => {
  const ok = (p, code) => Object.fromEntries(runPractice(p, code).results.map((x) => [x.id, x.ok]));
  const without = (code, fn) => code.replace(new RegExp('(function|const) ' + fn + '\\b'), '$1 skipped_' + fn);
  const task = (id) => EXAM_BY_ID[id === 'p1-cart' ? 'b3' : id.startsWith('p') ? 'b2' : 't3'], T = (id) => [task(id).itemById[id], task(id).solutions[id]];
  for (const [id, fn, lost] of [['l2-guests', 'countLong', 'long'], ['l2-guests', 'unique', 'unique,pure'], ['p1-receipt', 'receiptLine', 'text'], ['p2-grades', 'failing', 'failing'], ['p1-cart', 'changeQty', 'qty']]) {
    const [p, code] = T(id), cut = without(code, fn);
    assert.notEqual(cut, code, id + ': в решении есть ' + fn);
    assert.equal(Object.entries(ok(p, cut)).filter(([, v]) => !v).map(([k]) => k).join(), lost, id + ' без ' + fn);
  }
  const [guests, code] = T('l2-guests');
  assert.equal(ok(guests, code.replace('const result = [];', "const result = []; list.push('x');")).pure, false, 'меняет массив: не засчитано');
  for (const id of ['l1-delivery', 'l2-guests', 'l3-stock']) { const [p] = T(id); assert.match(p.text, /\n3\. /, id); assert.doesNotMatch(p.starter, / — /, id); }
});

// 26.11 (Кирилл: «чтобы учитывалось тестирование… после него пара уроков с повторением плохо усвоенных навыков… всё с одного
// источника»): ответ тестирования идёт в навык вопроса теста урока; урок повторения считает проценты группы по тестированию
test('итог тестирования идёт в навыки: вопрос теста урока — в свой навык, критерий задачи — в свой; урок повторения считает по тестированию', async () => {
  const g = (await call('POST', '/api/teacher/groups', { title: 'Итог в навыки', students: 'Жумабаев Эрлан Маратович\nИсаева Мээрим Кубановна\nКасымов Данияр Русланович', position: 'js/13' })).data;
  const s = (await call('POST', '/api/teacher/sessions', { groupId: g.id, block: 't3' })).data;
  const db = await getDb(), bank = EXAM_BY_ID.t3;
  const write = async (lastName, firstName, middleName, spoil) => {
    const pin = (await db.get('SELECT pin FROM students WHERE group_id = ? AND last_name = ?', [g.id, lastName])).pin;
    const token = (await call('POST', '/api/exam/join', { code: s.code, lastName, firstName, middleName, confirm: true, device: 'kit-' + lastName, pin })).data.token;
    await call('POST', '/api/exam/start', {}, { token });
    const layout = JSON.parse((await db.get('SELECT layout FROM exam_attempts WHERE token = ?', [token])).layout);
    const answers = Object.fromEntries(layout.items.map((e) => [e.id, correctAnswer(e, bank)]));
    spoil(answers, layout);
    await call('PUT', '/api/exam/answers', { answers, rev: 1 }, { token });
    assert.equal((await call('POST', '/api/exam/finish', {}, { token })).status, 200);
    return layout;
  };
  // навык, вопросы на который ошибся первый ученик: все его вопросы на этот навык — с неверным ответом
  let skill = null;
  await write('Жумабаев', 'Эрлан', 'Маратович', (answers, layout) => {
    const q = layout.items.map((e) => bank.itemById[e.id]).find((x) => x.type !== 'code' && x.skill);
    skill = q.skill;
    for (const e of layout.items) {
      const x = bank.itemById[e.id];
      if (x.skill === skill) answers[e.id] = x.type === 'single' ? (correctAnswer(e, bank) + 1) % e.perm.length : [e.perm.findIndex((orig) => !x.correct.includes(orig))];
    }
  });
  // второй ученик на вопросы этого навыка не ответил: «не успел» не значит «не знает»
  await write('Исаева', 'Мээрим', 'Кубановна', (answers, layout) => { for (const e of layout.items) if (bank.itemById[e.id].skill === skill) delete answers[e.id]; });
  const r = (await call('GET', `/api/teacher/groups/${g.id}/kit/review/t3`)).data;
  assert.deepEqual([r.source, r.wrote, r.students], ['exam', 2, 3], 'проценты по итогам тестирования; писали двое из трёх');
  const weak = r.presentation.blocks.find((x) => x.skill === skill) || r.later.find((x) => x.skill === skill);
  assert.ok(weak && weak.percent === 0, `слабый навык — тот, где ошиблись (${skill})`);
  assert.ok(r.asked > 20, 'по навыкам тестирования у группы есть ответы');
});

// 02.01 (находки 140, 144): «Чек в кафе» в тестировании 4 подписан «урок undefined»; один код с одним ответом под двумя формулировками в одном варианте
test('у каждого задания варианта назван урок; одинаковых вопросов в варианте нет', () => {
  for (const b of KIT) for (let n = 0; n < 200; n++) {
    const layout = sampleLayout(b, `same-${n}`), seen = new Set();
    layout.items.forEach((e, i) => {
      const it = publicItem(b, e, i), q = b.itemById[e.id];
      assert.ok(it.lesson && it.topicTitle, `${b.id}: ${e.id} без урока`);
      if (q.type === 'code' || !q.code) return;
      const key = [q.topic, q.code.trim(), ...[].concat(q.correct).map((k) => q.options[k])].join('|');
      assert.ok(!seen.has(key), `${b.id}: ${e.id} повторяет другой вопрос варианта`);
      seen.add(key);
    });
  }
});
