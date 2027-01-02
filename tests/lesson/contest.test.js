// Группа месяца: средние очки ученика за месяц, приз лучшей группе (02.01.2027, SPEC.md §7.41; docs/SCENARIOS.md «Группа месяца»).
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

test('счёт группы это среднее на ученика; новичок и тестовая группа не в счёте; итог месяца больше не меняется; приз в делах', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const db = await getDb(), make = async (title, n) => (await call('POST', '/api/teacher/groups', { title, position: 'js/14', students: Array.from({ length: n }, (_, i) => `Фамилия${'абвгдежз'[i]} Имя`).join('\n') })).data;
    const small = await make('Месяц-16', 3), big = await make('Месяц-17', 6), few = await make('Месяц-18', 2), test1 = await make('Месяц-Т', 3);
    await db.run('UPDATE students SET created_at = ?', [JAN - 40 * DAY]);
    await db.run('UPDATE study_groups SET is_test = 1 WHERE id = ?', [test1.id]);
    let n = 0;
    const type = async (st, k, at) => { for (let j = 0; j < k; j++) await db.run("INSERT INTO speed_results (id, student_id, device, snippet, wpm, accuracy, ms, counted, flagged, at) VALUES (?, ?, 'phone', 'x', 20, 1, 9000, 1, 0, ?)", ['g' + ++n, st.id, at + j]); };
    for (const s of small.students) await type(s, 2, JAN + DAY);      // по 4 очка, всего 12
    for (const s of big.students.slice(0, 4)) await type(s, 4, JAN + DAY); // 32 очка на шестерых: 5,3
    for (const s of [...few.students, ...test1.students]) await type(s, 5, JAN + DAY);
    await type(small.students[0], 5, JAN - DAY); // декабрь не в счёт
    const now = JAN + 5 * DAY, r = await contest.of(small.id, now);
    assert.deepEqual([r.on, r.total, r.place, r.score, r.gap, r.days, r.prize], [true, 2, 2, 4, 1.3, 26, 'пицца с колой']);
    assert.deepEqual(r.top, [{ place: 1, title: 'Месяц-17', score: 5.3, me: false }, { place: 2, title: 'Месяц-16', score: 4, me: true }], 'только названия групп');
    assert.equal((await contest.of(few.id, now)).counted, false, 'двое: группа не в счёте');
    assert.equal(r.last, null, 'за декабрь победителя нет');

    // полчаса счёт берётся готовым, потом обновляется; новичок этого месяца группу вниз не тянет, его очки тоже не в счёте
    await type(small.students[1], 3, JAN + 2 * DAY);
    assert.equal((await contest.of(small.id, now + 60e3)).score, 4);
    await db.run('UPDATE students SET joined_at = ? WHERE id = ?', [JAN + 2 * DAY, big.students[5].id]);
    const later = now + 31 * 60e3, x = await contest.of(small.id, later);
    assert.deepEqual([x.place, x.score], [2, 6], '(4 + 10 + 4) / 3');
    assert.equal(x.top[0].score, 6.4, '32 на пятерых');

    // свой вклад на странице рейтинга: очки за месяц, а не за неделю
    const group = await groups.get(small.id);
    assert.equal((await ratingOf({ group, st: { id: small.students[1].id } }, later, { full: true })).race.mine, 10);

    // февраль: итог января один раз и навсегда
    const feb = FEB + DAY, y = await contest.of(small.id, feb);
    assert.deepEqual(y.last, { month: '2027-01', winners: ['Месяц-17'], place: 2, won: false });
    assert.equal((await contest.of(big.id, feb)).last.won, true);
    await type(small.students[2], 5, JAN + 9 * DAY);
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
    db.all = (sql, ...a) => { if (/FROM study_groups WHERE archived = 0 AND COALESCE/.test(sql)) reads++; return real.call(db, sql, ...a); };
    try { const at = contest.startOf('2028-03') + DAY; await db.run("UPDATE group_months SET final = 1 WHERE group_id = ''"); await Promise.all([1, 2, 3].map(() => contest.of('x', at))); } finally { db.all = real; }
    assert.equal(reads, 2, 'этот месяц и прошлый, каждый один раз');
  } finally { server.close(); }
});
