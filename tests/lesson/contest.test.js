// Группа месяца: доля от возможного, поправка на размер, приз лучшей группе (02.01.2027, SPEC.md §7.41, §7.42; docs/SCENARIOS.md «Группа месяца»).
// Кирилл: «рейтинг должен быть ученика в группе и группы среди групп. Самой лучшей группе в конце месяца будет пицца с колой»
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import { getDb } from '../../server/db.js';
import * as contest from '../../server/services/contest.js';
import { ratingOf } from '../../server/services/points.js';
import * as todo from '../../server/services/todo.js';
import * as groups from '../../server/services/groups.js';

const DAY = 864e5, JAN = contest.startOf('2027-01'), FEB = contest.startOf('2027-02');

test('месяц по Бишкеку; места: у равных одно, без очков места нет', () => {
  assert.equal(contest.monthOf(Date.parse('2027-01-31T17:59:00Z')), '2027-01');
  assert.equal(contest.monthOf(Date.parse('2027-01-31T18:00:00Z')), '2027-02', '00:00 по Бишкеку');
  const p = contest.places([{ title: '18', score: 5 }, { title: '9', score: 7.5 }, { title: '16', score: 7.5 }, { title: '20', score: 0 }]);
  assert.deepEqual(p.map((x) => [x.title, x.place]), [['9', 1], ['16', 1], ['18', 3]]);
});

// Кирилл 02.01: «5 людям в группе легче скооперироваться… максимально справедливо». Ученики одинаковой силы: выигрывать должны поровну
test('поправка на размер: группа из 5 выигрывает не чаще группы из 20', () => {
  let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648, norm = () => Math.sqrt(-2 * Math.log(rnd() || 1e-9)) * Math.cos(6.2831853 * rnd());
  const sizes = [5, 7, 9, 12, 15, 20], fair = sizes.map(() => 0), plain = sizes.map(() => 0), N = 6000;
  for (let m = 0; m < N; m++) {
    const rows = sizes.map((people) => { let t = 0; for (let i = 0; i < people; i++) t += Math.max(0, Math.min(100, 55 + norm() * 28)); return { people, avg: t / people }; }), got = contest.scores(rows).rows;
    fair[got.indexOf(got.reduce((a, b) => (b.score > a.score ? b : a)))]++; plain[rows.indexOf(rows.reduce((a, b) => (b.avg > a.avg ? b : a)))]++;
  }
  assert.ok(plain[0] / plain[5] > 1.8, `без поправки маленькая выигрывала бы вдвое чаще: ${plain}`);
  assert.ok(fair.every((w) => w / N > 0.12 && w / N < 0.21), `с поправкой примерно поровну (по 1/6): ${fair.map((w) => (w / N).toFixed(2))}`);
});

test('счёт месяца: доля от возможного, среднее, поправка; новичок, заморозка и тестовая группа не в счёте; итог не меняется; приз в делах', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const db = await getDb(); let n = 0;
    const make = async (title, k) => {
      const g = (await call('POST', '/api/teacher/groups', { title, position: 'js/14', students: Array.from({ length: k }, (_, i) => `Фамилия${'абвгдежз'[i]} Имя`).join('\n') })).data;
      await db.run('UPDATE group_lessons SET at = ? WHERE group_id = ?', [JAN - 30 * DAY, g.id]);
      return g;
    };
    const meet = async (g, lesson, at) => { await db.run("INSERT INTO class_meetings (id, room_code, group_id, lesson_id, started_at, ended_at, last_teacher_at, paused_ms, end_reason) VALUES (?, ?, ?, ?, ?, ?, ?, 0, 'stop')", ['cm' + ++n, 'cr' + n, g.id, lesson, at, at + 90 * 60e3, at + 90 * 60e3]); groups.forgetGroup(g.id); };
    const small = await make('Месяц-16', 3), big = await make('Месяц-17', 6), few = await make('Месяц-18', 2), test1 = await make('Месяц-Т', 3), idle = await make('Месяц-19', 3);
    await db.run('UPDATE students SET created_at = ?', [JAN - 40 * DAY]);
    await db.run('UPDATE study_groups SET is_test = 1 WHERE id = ?', [test1.id]);
    const first = JAN + DAY, due = JAN + 3 * DAY; // урок 2 января, следующий 4-го: в этот момент прошёл срок домашнего
    for (const g of [small, big, few, test1]) { await meet(g, 'js/14', first); await meet(g, 'js/15', due); }
    const work = (st, part, at, late = 0) => db.run("INSERT INTO work_submissions (id, student_id, group_id, lesson_id, part, files, size, hash, data, auto, status, grade, graded_role, late, created_at) VALUES (?, ?, 'g', 'js/14', ?, '[]', 1, 'h', '', '{\"done\":10,\"total\":10}', 'graded', 5, 'auto', ?, ?)", ['cw' + ++n, st.id, part, late, at]);
    const type = async (st, k, at) => { for (let j = 0; j < k; j++) await db.run("INSERT INTO speed_results (id, student_id, device, snippet, wpm, accuracy, ms, counted, flagged, at) VALUES (?, ?, 'phone', 'x', 20, 1, 9000, 1, 0, ?)", ['g' + ++n, st.id, at + j]); };
    for (const s of small.students) await work(s, 'homework', first + DAY / 2);
    for (const s of big.students.slice(0, 4)) { await work(s, 'homework', first + DAY / 2); await work(s, 'joint', first + DAY / 2); await type(s, 50, first + DAY / 2); }
    for (const s of [...few.students, ...test1.students]) await work(s, 'homework', first + DAY / 2);

    // до срока домашнего места ни у кого нет, и это не ноль
    const early = await contest.of(small.id, due - DAY / 2);
    assert.deepEqual([early.on, early.counted, early.place, early.total], [true, true, null, 3]);

    // 5 января: возможно 70 за урок и 10 за каждый из четырёх прошедших дней
    const now = JAN + 4 * DAY + 3600e3, r = await contest.of(small.id, now);
    // маленькая: 30 из 110 у каждого = 27,3. Большая: четверо (30 + 10 + 10) из 110 = 45,5, двое ничего: среднее 30,3. Всего среднее (3 × 27,3 + 6 × 30,3) / 9 = 29,3
    assert.deepEqual(r.how, { extra: 5, mean: 29.3, people: 3, avg: 27.3 });
    assert.deepEqual(r.top, [{ place: 1, title: 'Месяц-17', score: 29.8, people: 6, avg: 30.3, me: false }, { place: 2, title: 'Месяц-16', score: 28.6, people: 3, avg: 27.3, me: true }], 'только названия групп; (3 × 27,3 + 5 × 29,3) / 8 = 28,6');
    assert.deepEqual([r.on, r.total, r.place, r.score, r.gap, r.days, r.prize], [true, 3, 2, 28.6, 1.2, 27, 'пицца с колой']);
    assert.equal((await contest.of(few.id, now)).counted, false, 'двое: группа не в счёте');
    assert.equal((await contest.of(idle.id, now)).place, null, 'уроков в месяце не было: в счёте, но без места');
    assert.equal(r.last, null, 'за декабрь победителя нет');

    // свой результат на странице рейтинга: те же числа, что в формуле
    const group = await groups.get(small.id), mine = (await ratingOf({ group, st: { id: small.students[1].id } }, now, { full: true })).race.mine;
    assert.deepEqual(mine, { lessons: 1, work: 30, workMax: 70, practice: 0, practiceMax: 40, result: 27.3 });

    // полчаса счёт берётся готовым, потом обновляется; новичок этого месяца группу вниз не тянет
    await work(small.students[1], 'joint', now, 1);
    assert.equal((await contest.of(small.id, now + 60e3)).score, 28.6);
    await db.run('UPDATE students SET joined_at = ? WHERE id = ?', [JAN + 2 * DAY, big.students[5].id]); groups.forgetGroup(big.id);
    const x = await contest.of(small.id, now + 31 * 60e3);
    assert.equal(x.how.avg, 30.3, '(27,3 + 36,4 + 27,3) / 3');
    assert.deepEqual([x.top[0].people, x.top[0].avg], [5, 36.4], '4 × 45,5 на пятерых');
    // заморозка: уроки и дни без ученика не в счёт
    const st = { id: 'x', joinedAt: JAN - 40 * DAY, away: [[JAN - DAY, JAN + 2 * DAY]] }, one = [{ id: 'js/14', date: first, due, max: 70 }];
    assert.equal(contest.personal(st, [], one, '2027-01', now), null, 'единственный урок прошёл без него');
    assert.equal(contest.personal({ ...st, away: [[JAN + 3.5 * DAY, JAN + 4 * DAY]] }, [], one, '2027-01', JAN + 5 * DAY).practiceMax, 40);

    // февраль: итог января один раз и навсегда
    const feb = FEB + DAY, y = await contest.of(small.id, feb);
    assert.deepEqual(y.last, { month: '2027-01', winners: ['Месяц-17'], place: 2, won: false });
    assert.equal((await contest.of(big.id, feb)).last.won, true);
    for (const s of small.students) await type(s, 5, JAN + 9 * DAY);
    await db.run('UPDATE study_groups SET archived = 1 WHERE id = ?', [big.id]);
    assert.deepEqual((await contest.of(small.id, feb + 3 * DAY)).last.winners, ['Месяц-17'], 'победитель не меняется задним числом');
    await db.run('UPDATE study_groups SET archived = 0 WHERE id = ?', [big.id]);
    groups.forgetGroup(big.id);
    assert.ok((await todo.list(feb)).some((d) => d.kind === 'prize' && d.groupTitle === 'Месяц-17' && /за январь.*пицца с колой/i.test(d.text)));
    assert.ok((await todo.manager(feb)).some((d) => d.kind === 'prize'));
    assert.ok(!(await todo.list(FEB + 8 * DAY)).some((d) => d.kind === 'prize'), 'через неделю дело уходит');
  } finally { server.close(); }
});

test('счёт месяца считает один сервер из двух, а не оба', async () => {
  const { server } = await startServer();
  try {
    const db = await getDb(), real = db.all; let reads = 0;
    db.all = (sql, ...a) => { if (/SELECT id FROM study_groups WHERE archived = 0 AND COALESCE/.test(sql)) reads++; return real.call(db, sql, ...a); };
    try { const at = contest.startOf('2028-03') + DAY; await db.run("UPDATE group_months SET final = 1 WHERE group_id = ''"); await Promise.all([1, 2, 3].map(() => contest.of('x', at))); } finally { db.all = real; }
    assert.equal(reads, 2, 'этот месяц и прошлый, каждый один раз');
  } finally { server.close(); }
});
