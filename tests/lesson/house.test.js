// Дом ученика (24.11, docs/UX.md §5ч, docs/SCENARIOS.md «Кабинет ученика: дом»): 200 этапов стройки;
// этап растёт от шагов ученика (был на уроке, сдал тест, сдал ДЗ), не падает; своя цель; ступени дохода по пройденным блокам.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import * as att from '../../server/services/attendance.js';
import { getDb } from '../../server/db.js';
import { houseOf, incomeOf, STAGES as OF, KINDS } from '../../server/services/house.js';
import { program, ORDER } from '../../server/services/program.js';
import { STAGES, TOTAL, houseSvg, stageName } from '../../web/app/house.js';
import { GOALS, goalOf, pickHtml } from '../../web/app/goals.js';

const SCHOOL = '77.88.1.10';

test('рисунок дома: ровно 200 этапов, у каждого подпись, каждый этап меняет картинку', () => {
  assert.equal(TOTAL, 200); assert.equal(OF, 200, 'сервер и рисунок считают одинаково');
  assert.equal(STAGES.length, 200);
  assert.ok(STAGES.every((s) => s.name && s.name.length > 3), 'подписи есть');
  assert.equal(new Set(STAGES.map((s) => s.name)).size, 200, 'подписи не повторяются');
  const picture = (n) => houseSvg(n).replace(/aria-label="[^"]*"/, '');
  let prev = '';
  for (let n = 1; n <= 200; n++) {
    const svg = picture(n);
    assert.notEqual(svg, prev, `этап ${n} («${stageName(n)}») ничего не меняет на рисунке`);
    assert.ok(!/NaN|undefined|Infinity/.test(svg), `этап ${n}: кривые числа в рисунке`);
    prev = svg;
  }
  assert.match(houseSvg(1), /h-ghost/, 'с первого этапа виден пунктир будущего дома — цель');
  assert.ok(!/h-ghost/.test(houseSvg(200)), 'у готового дома пунктира нет');
  assert.match(houseSvg(50), /aria-label="Дом: этап 50 из 200\./, 'рисунок подписан для экранного диктора');
  // стройка проигрывается только для новых этапов
  assert.ok(!/h-new/.test(houseSvg(50)), 'без «с какого этапа» — без движения');
  assert.match(houseSvg(50, { from: 47 }), /h-new/, 'новые детали помечены');
  assert.equal(houseSvg(0), houseSvg(1), 'этап меньше первого — первый'); assert.equal(houseSvg(999), houseSvg(200));
});

// 24.11, Кирилл: «помимо дома — визуализировать другие цели» (docs/UX.md §5э)
test('картинки цели: дом, машина, вершина — у каждой 200 этапов, каждый этап меняет рисунок; сервер знает те же картинки', () => {
  assert.deepEqual(Object.keys(GOALS), KINDS, 'страница и сервер знают одни и те же картинки');
  for (const [kind, g] of Object.entries(GOALS)) {
    const { scene } = g;
    assert.equal(scene.stages.length, 200, kind);
    assert.equal(new Set(scene.stages.map((x) => x.name)).size, 200, kind + ': подписи не повторяются');
    let prev = '';
    for (let n = 1; n <= 200; n++) {
      const svg = scene.svg(n).replace(/aria-label="[^"]*"/, '');
      assert.notEqual(svg, prev, `${kind}: этап ${n} («${scene.name(n)}») ничего не меняет на рисунке`);
      assert.ok(!/NaN|undefined|Infinity/.test(svg), `${kind}: этап ${n}: кривые числа в рисунке`);
      prev = svg;
    }
    assert.match(scene.svg(1), /h-ghost/, kind + ': с первого этапа пунктиром видно, к чему идём');
    assert.ok(!/h-ghost/.test(scene.svg(200)), kind + ': на последнем этапе пунктира нет');
    assert.ok(scene.svg(50).includes(`aria-label="${scene.what}: этап 50 из 200.`), kind + ': рисунок подписан для экранного диктора');
    assert.ok(['title', 'built', 'mine', 'later', 'past', 'done', 'look', 'how'].every((w) => g[w]), kind + ': слова для страницы');
  }
  assert.equal(goalOf('yacht'), GOALS.house, 'неизвестная картинка — дом');
  assert.equal((pickHtml('car').match(/type="radio"/g) || []).length, 3, 'в выборе — три картинки');
  assert.match(pickHtml('car'), /value="car" checked/, 'выбранная отмечена');
});

// программа группы, как её отдаёт program(): направления с уроками; source 'start' — пройдено до платформы
const fake = (lessons) => ({ tracks: [{ id: 'js', lessons }] });
const L = (n, done = false, source = null) => ({ id: 'js/' + String(n).padStart(2, '0'), done, source });

test('этап дома: новый ученик — участок уже есть; пройденное до платформы засчитано; без тестов и ДЗ дом не достроить', () => {
  const course = Array.from({ length: 50 }, (_, i) => L(i + 1));
  const hw = () => 5; // у каждого урока ДЗ из 5 шагов
  assert.equal(houseOf(fake(course), [], hw).stage, 2, 'ничего не сделано — участок и табличка (начатое доводят чаще)');

  const half = course.map((l, i) => (i < 25 ? { ...l, done: true, source: 'start' } : l));
  const mid = houseOf(fake(half), [], hw).stage;
  assert.ok(mid > 110 && mid < 140, 'группа прошла половину курса до платформы — дом построен на две трети (до готового нужно три шага из четырёх): ' + mid);

  const all = course.map((l) => ({ ...l, done: true, source: 'meeting' }));
  const row = (l, x) => ({ lessonId: l.id, att: { status: 'present' }, test: null, practice: null, ...x });
  const onlyCame = houseOf(fake(all), all.map((l) => row(l)), hw).stage;
  assert.ok(onlyCame > 60 && onlyCame < 90, 'только ходил, без тестов и ДЗ — около трети дома: ' + onlyCame);
  const everything = houseOf(fake(all), all.map((l) => row(l, { test: { passed: true }, practice: { homework: { best: 5 } } })), hw).stage;
  assert.equal(everything, 200, 'всё сделано — дом готов');
  const nineOfTen = houseOf(fake(all), all.map((l, i) => row(l, { test: { passed: true }, practice: { homework: { best: i < 37 ? 5 : 0 } } })), hw).stage;
  assert.equal(nineOfTen, 200, 'несколько несданных ДЗ не делают цель недостижимой');
});

// 27.12: проверку получили домашние React, Node и Nest, шагов стало больше, и сданный тест перестал двигать дом
test('шаг — это этап: на настоящем курсе каждый шаг меняет картинку цели', async () => {
  const ids = ORDER.map((l) => l.id || l), p = { tracks: [{ lessons: ids.map((id) => ({ id, done: false, source: '' })) }] };
  const { steps } = houseOf(p, []), total = Object.values(steps).reduce((n, s) => n + 1 + (s.test !== null) + (s.hw !== null), 0);
  assert.ok(total > 200, String(total));
  assert.ok(198 / (0.77 * total) > 0.95, 'шагов стало больше: пересчитать NEED в house.js, сейчас ' + total);
});

test('этап дома: пропустил урок — шага нет; сдал тест позже — урок и тест засчитаны; ДЗ считается долей шагов', () => {
  const course = [L(1, true, 'meeting'), L(2, true, 'meeting'), L(3), L(4)];
  const s = (rows) => houseOf(fake(course), rows, (id) => (id === 'js/01' ? 4 : 0)).steps;
  assert.deepEqual(s([{ lessonId: 'js/01', att: { status: 'absent' }, test: null }])['js/01'], { lesson: 0, test: 0, hw: 0 });
  assert.deepEqual(s([{ lessonId: 'js/01', att: { status: 'absent' }, test: { passed: true } }])['js/01'], { lesson: 1, test: 1, hw: 0 }, 'не был, но прошёл урок сам');
  assert.deepEqual(s([{ lessonId: 'js/01', att: { status: 'excused' }, test: { passed: false } }])['js/01'], { lesson: 0, test: 0, hw: 0 });
  assert.deepEqual(s([{ lessonId: 'js/01', att: { status: 'partial' }, test: null, practice: { homework: { best: 3 } } }])['js/01'], { lesson: 1, test: 0, hw: 0.75 });
  assert.deepEqual(s([])['js/02'], { lesson: 1, test: 0, hw: null }, 'урок группы без записи о присутствии (вели без трансляции) — урок засчитан; ДЗ без автопроверки не считается');
  assert.deepEqual(s([])['js/03'], { lesson: 0, test: 0, hw: null }, 'урок ещё не проходили');
});

async function lesson(call) {
  await call('POST', '/api/teacher/login', { password: 'secret' });
  const g = (await call('POST', '/api/teacher/groups', { title: 'Дом-' + Math.random().toString(36).slice(2, 6), students: 'Асанова Алина\nБеков Тимур', position: 'js/14' })).data;
  const code = (await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id })).data.code;
  const link = async (i) => (await call('POST', `/api/teacher/students/${g.students[i].id}/report-link`, {})).data.token;
  const tokens = [await link(0), await link(1)];
  return { g, code, tokens };
}
const cabinet = async (call, token) => (await call('GET', `/api/me/${token}/cabinet`, undefined, { cookie: '' })).data;
async function passTest(call, code, s, dev) {
  await call('POST', `/api/live/${code}/beat`, { device: dev, pin: s.pin, visible: true }); // устройство узнаёт ученика
  const t = (await call('POST', '/api/lesson/start', { lessonId: 'js/14', g: code, device: dev })).data.token;
  const st = (await call('GET', '/api/lesson/state', undefined, { 'x-attempt-token': t })).data;
  const pick = { q1: 'null', q2: 'NodeList' };
  for (const q of st.questions) await call('PUT', '/api/lesson/answer', { id: q.id, choice: q.id === 'q3' ? ['forEach', 'length'].map((x) => q.options.indexOf(x)) : [q.options.indexOf(pick[q.id])] }, { 'x-attempt-token': t });
  await call('POST', '/api/lesson/finish', undefined, { 'x-attempt-token': t });
}

test('сценарий: ученик был на уроке — дом вырос; сдал тест — вырос ещё; пропустивший догоняет тестом; дом не уменьшается', async () => {
  const { call, server } = await startServer();
  try {
    const { g, code, tokens } = await lesson(call);
    const [A, B] = g.students;
    const before = await cabinet(call, tokens[0]);
    assert.equal(before.house.of, 200);
    assert.ok(before.house.stage > 60, 'группа пришла на платформу с JavaScript #14: пройденное засчитано, дом уже строится: ' + before.house.stage);
    assert.equal((await cabinet(call, tokens[1])).house.stage, before.house.stage, 'у одногруппника старт тот же');

    // урок идёт: Асанова в классе, Беков не пришёл
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } }, { 'x-real-ip': SCHOOL });
    const db = await getDb();
    const m = await db.get('SELECT * FROM class_meetings WHERE room_code = ?', [code]);
    await att.beat(code, { device: 'house-a', pin: A.pin, visible: true }, SCHOOL, Number(m.started_at) + 1000);
    await call('POST', `/api/live/${code}/stop`, {});
    // урок шёл 20 минут: короче 15 не занятие (27.12)
    await db.run('UPDATE class_meetings SET started_at = started_at - 1200000 WHERE id = ?', [m.id]); await db.run('UPDATE attendance SET first_seen = first_seen - 1200000 WHERE meeting_id = ?', [m.id]);
    const came = await cabinet(call, tokens[0]);
    assert.equal(came.house.stage, before.house.stage + 1, 'был на уроке — плюс этап');
    const row = came.lessons.find((l) => l.lessonId === 'js/14');
    assert.deepEqual(row.steps, { lesson: 1, test: 0, hw: 0 }, 'у урока видно, какие шаги сделаны');
    assert.equal((await cabinet(call, tokens[1])).house.stage, before.house.stage, 'не пришёл — дом не вырос');

    await passTest(call, code, A, 'house-a');
    const tested = await cabinet(call, tokens[0]);
    assert.equal(tested.house.stage, came.house.stage + 1, 'сдал тест — ещё этап');
    assert.equal(tested.lessons.find((l) => l.lessonId === 'js/14').steps.test, 1);

    await passTest(call, code, B, 'house-b');
    assert.equal((await cabinet(call, tokens[1])).house.stage, before.house.stage + 2, 'пропустил, но сдал тест — засчитаны и урок, и тест');

    // преподаватель передвинул место группы назад (ошибся или поправил): дом ученика не «сносится»
    await call('POST', `/api/teacher/groups/${g.id}/program`, { position: 'html/05' });
    assert.ok(houseOf(await program(g.id), []).stage < tested.house.stage, 'по расчёту этап стал меньше');
    assert.equal((await cabinet(call, tokens[0])).house.stage, tested.house.stage, 'ученик видит прежний этап');
  } finally { server.close(); }
});

test('сценарий: ученик записал свою цель — она на месте при следующем входе; длинное обрезается, пустое стирает', async () => {
  const { call, server } = await startServer();
  try {
    const { tokens } = await lesson(call);
    assert.equal((await cabinet(call, tokens[0])).student.goal, '', 'цели пока нет');
    const r = await call('POST', `/api/me/${tokens[0]}/goal`, { goal: '  Купить дом   родителям ' }, { cookie: '' });
    assert.equal(r.status, 200, JSON.stringify(r.data));
    assert.equal((await cabinet(call, tokens[0])).student.goal, 'Купить дом родителям');
    assert.equal((await cabinet(call, tokens[1])).student.goal, '', 'цель — только у этого ученика');
    await call('POST', `/api/me/${tokens[0]}/goal`, { goal: 'я'.repeat(300) }, { cookie: '' });
    assert.equal((await cabinet(call, tokens[0])).student.goal.length, 80);
    await call('POST', `/api/me/${tokens[0]}/goal`, { goal: '   ' }, { cookie: '' });
    assert.equal((await cabinet(call, tokens[0])).student.goal, '');
    assert.equal((await call('POST', '/api/me/not-a-token-at-all-xxxx/goal', { goal: 'x' }, { cookie: '' })).status, 404);
  } finally { server.close(); }
});

test('сценарий: ученик выбрал другую картинку цели — она на месте при следующем входе; этап и цель словами не меняются', async () => {
  const { call, server } = await startServer();
  try {
    const { tokens } = await lesson(call);
    const goal = (body) => call('POST', `/api/me/${tokens[0]}/goal`, body, { cookie: '' });
    const before = await cabinet(call, tokens[0]);
    assert.equal(before.student.goalKind, 'house', 'пока не выбирал — дом');
    await goal({ goal: 'Купить машину' });
    const r = await goal({ kind: 'car' });
    assert.equal(r.status, 200, JSON.stringify(r.data)); assert.equal(r.data.kind, 'car');
    const after = await cabinet(call, tokens[0]);
    assert.equal(after.student.goalKind, 'car', 'картинка сохранена');
    assert.equal(after.student.goal, 'Купить машину', 'цель словами осталась: прислали только картинку');
    assert.equal(after.house.stage, before.house.stage, 'этап тот же: смена картинки ничего не отнимает');
    assert.equal((await cabinet(call, tokens[1])).student.goalKind, 'house', 'картинка — только у этого ученика');
    assert.equal((await goal({ kind: 'yacht' })).status, 400, 'такой картинки нет');
    assert.equal((await cabinet(call, tokens[0])).student.goalKind, 'car', 'отказ ничего не поменял');
    assert.equal((await goal({ goal: 'Подняться выше', kind: 'peak' })).data.kind, 'peak');
    let c = await cabinet(call, tokens[0]);
    assert.deepEqual([c.student.goal, c.student.goalKind], ['Подняться выше', 'peak'], 'цель и картинка вместе');
    await goal({ goal: '' });
    c = await cabinet(call, tokens[0]);
    assert.deepEqual([c.student.goal, c.student.goalKind], ['', 'peak'], 'стёрли цель — картинка осталась');
  } finally { server.close(); }
});

test('доход: ступень — по целиком пройденным блокам; у следующей — сколько уроков осталось', async () => {
  const { call, server } = await startServer();
  try {
    const { g, tokens } = await lesson(call);
    const inc = (await cabinet(call, tokens[0])).income;
    assert.ok(inc.rungs.length >= 4 && inc.source && inc.asOf, 'ступени с источником и датой');
    assert.equal(inc.now, 0, 'группа на JavaScript: пройден первый блок (вёрстка и Git)');
    assert.equal(inc.rungs[0].left, 0);
    assert.equal(inc.rungs[1].left, 17, 'до конца блока «JavaScript и TypeScript»: 11 уроков JS и 6 TS');
    const p = await program(g.id);
    assert.equal(incomeOf({ ...p, blocks: p.blocks.map((b) => ({ ...b, done: 0, complete: false })) }).now, -1, 'ни один блок не пройден — ступени ещё нет');
    assert.ok(inc.rungs.every((r) => !/обещ|гарант/i.test(JSON.stringify(r))), 'без обещаний');
    // 24.11: цифры без свежего источника скрыты, пока их не подтвердит Кирилл (docs/STATUS.md, «Ждёт Кирилла»)
    for (const title of ['Стажёр во frontend', 'Junior Fullstack-разработчик']) {
      assert.equal(inc.rungs.find((r) => r.title === title).pay, null, `«${title}»: цифра не подтверждена — ученику её не показываем`);
    }
    assert.ok(inc.rungs.every((r) => r.pay || r.note), 'у ступени без цифры есть пояснение: пустой строки на странице нет');
  } finally { server.close(); }
});
