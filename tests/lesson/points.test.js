// Рейтинг группы: за что очки и почему их нельзя накрутить (27.12, SPEC.md §7.39; docs/SCENARIOS.md «Рейтинг группы»).
// Кирилл: «Рейтинг группы ученику сделать, что бы он видел, на каком он месте, и что бы очки и за тесты можно было получать,
// и за решение доп задач, и за написание»
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import { getDb } from '../../server/db.js';
import { pointsOf, ratingOf, rhythm, weekly } from '../../server/services/points.js';
import * as groups from '../../server/services/groups.js';
import { weekStart } from '../../engine/kit/index.js';

const T = Date.UTC(2026, 9, 5, 6), MIN = 60_000, DAY = 864e5;
const HELD = new Map([['js/14', 1], ['js/13', 1], ['js/12', 1], ['js/11', 1]]);
const sum = (rows, held = HELD) => { const by = {}; for (const e of pointsOf(rows, held)) by[e.kind] = (by[e.kind] || 0) + e.n; return by; };
const auto = (done, total) => JSON.stringify({ done, total });

test('очки: тест, домашнее вовремя и позже, доп. задание; пересдача добавляет только разницу', () => {
  const quiz = (id, percent, at) => ({ lesson_id: id, percent, at });
  assert.deepEqual(sum({ tests: [quiz('js/14', 67, T), quiz('js/14', 100, T + MIN), quiz('js/14', 100, T + 2 * MIN)] }), { test: 12 }, '7 за первую попытку и 5 за все верные, один раз');
  assert.deepEqual(sum({ tests: [quiz('js/20', 100, T)] }), {}, 'урок, до которого группа не дошла, очков не даёт');
  assert.deepEqual(sum({ tests: ['js/11', 'js/12', 'js/13', 'js/14'].map((id, i) => quiz(id, 100, T + i)) }), { test: 45 }, 'не больше трёх тестов в день');
  const hw = (done, late, at) => ({ lesson_id: 'js/14', part: 'homework', auto: auto(done, 10), grade: 5, graded_role: 'auto', late, at });
  assert.deepEqual(sum({ works: [hw(10, 0, T)] }), { homework: 30 });
  assert.deepEqual(sum({ works: [hw(10, 1, T)] }), { homework: 20 }, 'позже срока: без десяти за «вовремя»');
  assert.deepEqual(sum({ works: [hw(1, 0, T)] }), { homework: 3 }, 'за срок столько же, сколько сделано: десятая часть');
  assert.deepEqual(sum({ works: [hw(5, 0, T), hw(10, 0, T + MIN), hw(3, 0, T + 2 * MIN)] }), { homework: 30 }, 'исправил: разница; хуже: очки не пропадают');
  assert.deepEqual(sum({ works: [hw(5, 0, T), hw(10, 1, T + DAY)] }), { homework: 25 }, 'половину сдал в срок (15), вторую позже (ещё 10): было 20, доделывать не имело смысла');
  assert.deepEqual(sum({ works: [{ lesson_id: 'js/14', part: 'joint', auto: auto(1, 10), grade: 5, graded_role: 'teacher', at: T }] }), { joint: 10 }, 'человек поправил оценку: очки по ней');
  assert.deepEqual(sum({ solo: [{ lesson_id: 'js/14', done: 1, total: 3, at: T }, { lesson_id: 'js/14', done: 3, total: 3, at: T + MIN }] }), { solo: 15 });
});

// 02.01.2027: предел был у каждого вида свой (20 + 10 + 9), и за месяц практики выходило больше, чем за уроки
test('предел на день: тренажёр, печать и батлы вместе до 10 очков', () => {
  const a = (i, how, at = T) => ({ item_id: 'x' + i, how, at: at + i }), many = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  assert.deepEqual(sum({ answers: [a(1, 'pick'), a(1, 'pick'), a(2, 'write')] }), { train: 4 }, 'одно упражнение за день один раз; написать код 3');
  assert.deepEqual(sum({ answers: many(50, (i) => a(i, 'write')) }), { train: 10 });
  assert.deepEqual(sum({ typing: many(9, (i) => ({ at: T + i })).concat({ at: T + DAY }) }), { typing: 12 }, '10 за день и 2 на следующий');
  assert.deepEqual(sum({ answers: many(5, (i) => a(i, 'pick')), typing: many(2, (i) => ({ at: T + 100 + i })), wins: many(3, (i) => ({ at: T + 200 + i })) }), { train: 5, typing: 4, battle: 1 }, 'вместе 10, в порядке времени');
});

test('место за неделю: накопивший старые уроки не обгоняет того, кто занимается каждый урок', () => {
  const day = weekStart(T) + 2 * DAY, held = new Map([['js/14', day - DAY], ...['js/10', 'js/11', 'js/12', 'js/13'].map((id, i) => [id, day - (20 + i) * DAY])]);
  const hw = (lesson, late = 0) => ({ lesson_id: lesson, part: 'homework', auto: auto(10, 10), grade: 5, graded_role: 'auto', late, at: day });
  const score = (rows) => weekly(pointsOf(rows, held)).reduce((s, x) => s + x.n, 0), old = ['js/10', 'js/11', 'js/12', 'js/13'];
  assert.equal(score({ works: old.map((id) => hw(id, 1)) }), 40, 'четыре старых домашних: 80 очков, в место недели 40');
  assert.equal(score({ works: [hw('js/14'), ...old.map((id) => hw(id, 1))] }), 70, 'свежий урок сверх предела');
  assert.equal(score({ works: [hw('js/13', 0)] }), 30, 'сдано в срок (каникулы были длинные): предел ни при чём');
  assert.equal(pointsOf({ works: old.map((id) => hw(id, 1)) }, held).reduce((s, x) => s + x.n, 0), 80, 'за весь курс и в счёт группы идут все');
});

test('ритм недели: день засчитан с 5 очков, бонус за 3, 5 и 7 дней, не обязательно подряд; новая неделя с нуля', () => {
  const mon = weekStart(T), ev = (d, n, kind = 'typing') => ({ kind, at: mon + d * DAY + 3600e3, n }), got = (list) => rhythm(list).map((x) => x.n);
  assert.deepEqual(got([ev(0, 5), ev(2, 4), ev(2, 1, 'solo'), ev(5, 10)]), [5], 'три дня с пропусками; день складывается из любой учёбы');
  assert.deepEqual(got([ev(0, 5), ev(1, 5), ev(2, 4)]), [], 'четыре очка: день не засчитан');
  assert.deepEqual(got([0, 1, 2, 3, 4, 5, 6].map((d) => ev(d, 5))), [5, 10, 15]);
  assert.deepEqual(got([ev(5, 5), ev(6, 5), ev(7, 5), ev(8, 5)]), [], 'две недели по два дня');
  assert.equal(weekly([0, 1, 2].map((d) => ev(d, 5))).reduce((s, x) => s + x.n, 0), 20, 'бонус входит в очки недели');
});

test('страница рейтинга: место, соседи, до места выше, прошлая неделя; отказ от участия; группа из двоих', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Рейтинг-1', position: 'js/14', students: 'Асанова Алина\nБеков Тимур\nВасильев Олег\nГришина Нина\nДжумаев Эрик' })).data;
    const db = await getDb(), monday = weekStart(T + 2 * DAY), now = monday + 3 * DAY;
    let n = 0;
    const type = (i, at, k) => Promise.all(Array.from({ length: k }, (_, j) => db.run("INSERT INTO speed_results (id, student_id, device, snippet, wpm, accuracy, ms, counted, flagged, at) VALUES (?, ?, 'phone', 'x', 20, 1, 9000, 1, 0, ?)", ['p' + ++n, g.students[i].id, at + j])));
    for (const [i, k] of [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]]) await type(i, monday + i * MIN, k);
    for (const i of [0, 1, 2]) await type(i, monday - 3 * DAY + i * MIN, 3 - i); // прошлая неделя: Алина первая
    // вставленное (не засчитано) очков не даёт
    await db.run("INSERT INTO speed_results (id, student_id, device, snippet, wpm, accuracy, ms, counted, flagged, at) VALUES ('bad', ?, 'phone', 'x', 900, 1, 9000, 0, 1, ?)", [g.students[0].id, monday]);
    const group = await groups.get(g.id), of = (i, full = true) => ratingOf({ group, st: { id: g.students[i].id } }, now, { full });
    const r = await of(0);
    assert.deepEqual([r.on, r.place, r.total, r.score, r.gap], [true, 5, 5, 2, 2], 'пятое место, до четвёртого два очка');
    assert.deepEqual([r.top.length, r.near.map((x) => x.place)], [3, [4, 5]], 'первые трое и сосед, без всего списка');
    assert.deepEqual([r.mine.score, r.mine.total, r.mine.by.typing], [2, 8, 2]);
    assert.deepEqual([r.last.place, r.last.total], [1, 3]);
    assert.ok(!('mine' in await of(0, false)), 'для тренажёра и батлов коротко');
    // ученик отказался: остальные его не видят, свои очки он видит
    const token = (await call('POST', `/api/teacher/students/${g.students[4].id}/report-link`, {})).data.token;
    await call('POST', `/api/me/${token}/learn/rating`, { on: false });
    const out = await of(4);
    assert.deepEqual([out.on, out.out, out.mine.score], [false, true, 10]);
    assert.ok((await of(0)).top.every((x) => x.name !== 'Эрик Д.'));
    assert.equal((await call('GET', `/api/me/${token}/rating`)).data.out, true, 'адрес страницы');
  } finally { server.close(); }
});

// 27.12: за весь курс у группы это тысячи сдач; на каждое открытие кабинета их читали все (7 МБ, класс разом занимал сервер на 4 секунды)
test('рейтинг не читает прошлые уроки, но исправленная старая работа даёт только разницу', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Рейтинг-2', position: 'js/14', students: 'Асанова Алина\nБеков Тимур\nВасильев Олег' })).data;
    const db = await getDb(), monday = weekStart(T + 2 * DAY), now = monday + 3 * DAY, old = monday - 30 * DAY;
    let n = 0;
    const work = (i, lesson, done, at) => db.run("INSERT INTO work_submissions (id, student_id, group_id, lesson_id, part, files, size, hash, data, auto, status, grade, graded_role, created_at) VALUES (?, ?, ?, ?, 'joint', '[]', 1, 'h', '', ?, 'graded', 5, 'auto', ?)", ['rw' + ++n, g.students[i].id, g.id, lesson, auto(done, 10), at]);
    for (const i of [0, 1, 2]) { await work(i, 'js/14', 4, old); await work(i, 'js/12', 10, old); await work(i, 'js/14', 10 - i, monday + i * MIN); }
    const group = await groups.get(g.id), real = db.all, read = [];
    db.all = async (sql, ...a) => { const rows = await real.call(db, sql, ...a); if (/FROM work_submissions/.test(sql)) read.push(...rows); return rows; };
    let r;
    try { r = await ratingOf({ group, st: { id: g.students[1].id } }, now); } finally { db.all = real; }
    assert.deepEqual(r.top.map((x) => x.score), [6, 5, 4], 'было 4 из 10 месяц назад, стало 10, 9 и 8: только разница');
    assert.deepEqual([...new Set(read.map((x) => x.lesson_id))], ['js/14'], 'урок, который на неделе не трогали, не читается');
  } finally { server.close(); }
});
