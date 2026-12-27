// Батл группы на уроке (SPEC.md §7.28, сценарий в docs/SCENARIOS.md): преподаватель ведёт с проектора, ученики с телефонов.
// Группа против цели 70%; на проекторе доля верных, без имён; очки 800 + 200 × (1 − время/лимит) — только у себя;
// правильный ответ до «Показать ответ» не уходит; засчитан первый ответ; опоздавший не засчитан; чужое устройство не отвечает (гость на занятии отвечает, но не записывается: tests/lesson/guest-lesson.test.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import * as att from '../../server/services/attendance.js';
import * as cb from '../../server/services/classbattle.js';
import * as learn from '../../server/services/learn.js';
import * as kit from '../../engine/kit/index.js';
import { getDb } from '../../server/db.js';

const SCHOOL = '77.88.1.10';

test('батл группы: вопрос без ответа, ответы с телефонов, «Показать ответ», доля верных, итог группы против цели, свои очки', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Батл 17', students: 'Асанова Алина\nБеков Тимур\nИванова Айпери\nКасымов Эрлан', position: 'js/16' })).data;
    const code = (await call('POST', '/api/live/create', { lesson: 'js/16', group: g.id })).data.code;
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } }, { 'x-real-ip': SCHOOL });
    const m = await (await getDb()).get('SELECT * FROM class_meetings WHERE room_code = ?', [code]);
    const t0 = Number(m.started_at);
    for (const [k, s] of g.students.entries()) await att.beat(code, { device: 'd' + k, pin: s.pin, visible: true }, SCHOOL, t0 + 1000);
    await call('POST', `/api/live/${code}/guest`, { device: 'guest', name: 'Усенов Данияр' });

    // ученик не может запустить батл
    assert.equal((await call('POST', `/api/live/${code}/battle`, { action: 'start' }, { cookie: '' })).status, 401);
    let v = await cb.control(code, { action: 'start' }, t0 + 2000);
    assert.equal(v.phase, 'ask'); assert.equal(v.n, 1); assert.equal(v.of, cb.COUNT);
    assert.ok(cb.TYPES.has(v.item.type), 'вопрос с вариантами: ' + v.item.type);
    assert.equal(v.right, undefined, 'правильного ответа на проекторе и телефонах до «Показать ответ» нет');
    assert.equal(JSON.stringify(v).includes('"correct"'), false);
    const P = await learn.pack();
    const rightOf = (id) => kit.grade(P.items[id], null).right;
    const wrongOf = (it) => (it.type === 'multi' ? [it.options[0]] : it.options.find((o) => o !== rightOf(it.id)));

    // вопрос 1: Алина верно быстро, Тимур верно в конце, Айпери неверно, Эрлан не успел; гость не отвечает
    const ans = (k, a, at) => cb.answer(code, { device: 'd' + k, item: v.item.id, answer: a }, at);
    const shown = t0 + 2000;
    await ans(0, rightOf(v.item.id), shown + 1000);
    await ans(0, wrongOf(v.item), shown + 2000); // передумала — засчитан первый ответ
    await ans(1, rightOf(v.item.id), shown + 29_000);
    await ans(2, wrongOf(v.item), shown + 5000);
    await assert.rejects(cb.answer(code, { device: 'd3', item: v.item.id, answer: rightOf(v.item.id) }, shown + 40_000), /Время на вопрос вышло/);
    await assert.rejects(cb.answer(code, { device: 'guest', item: v.item.id, answer: rightOf(v.item.id) }, shown + 3000), /гости на занятии/);
    const mid = await cb.state(code, { device: 'd0' }, shown + 6000);
    assert.equal(mid.answered, 3);
    assert.equal(mid.me.answered, true);
    assert.equal(mid.me.ok, undefined, 'верно или нет — только после «Показать ответ»');

    v = await cb.control(code, { action: 'next' }, shown + 31_000);
    assert.equal(v.phase, 'reveal');
    assert.deepEqual(v.right, rightOf(v.item.id));
    assert.ok(Math.abs(v.share - 2 / 3) < 1e-9, 'верно 2 из 3 ответивших');
    assert.equal(JSON.stringify(v).includes('Асанова'), false, 'на проекторе нет имён');
    const alina = await cb.state(code, { device: 'd0' }, shown + 32_000);
    assert.equal(alina.me.ok, true);
    assert.equal(alina.me.points, cb.points(true, 1000, 30_000));
    assert.equal(cb.points(true, 1000, 30_000), 993); assert.equal(cb.points(true, 29_000, 30_000), 807); assert.equal(cb.points(false, 100, 30_000), 0);
    assert.equal((await cb.state(code, { device: 'd1' }, shown + 32_000)).me.points, 807, 'медленный верный выше любого неверного');

    // остальные вопросы: все верно — итог группы выше цели
    for (let q = 2; q <= cb.COUNT; q++) {
      await att.teacherSeen(code, SCHOOL, t0 + q * 60_000); // пульт преподавателя на связи (на уроке он сообщает о себе сам)
      for (const k of [0, 1, 2, 3]) await att.beat(code, { device: 'd' + k, visible: true }, SCHOOL, t0 + q * 60_000);
      v = await cb.control(code, { action: 'next' }, t0 + q * 60_000);
      assert.equal(v.phase, 'ask'); assert.equal(v.n, q);
      for (const k of [0, 1, 2, 3]) await cb.answer(code, { device: 'd' + k, item: v.item.id, answer: rightOf(v.item.id) }, t0 + q * 60_000 + 3000);
      v = await cb.control(code, { action: 'next' }, t0 + q * 60_000 + 20_000);
      assert.equal(v.phase, 'reveal');
    }
    await att.teacherSeen(code, SCHOOL, t0 + 400_000);
    v = await cb.control(code, { action: 'next' }, t0 + 400_000);
    assert.equal(v.phase, 'done');
    assert.equal(v.result.answers, 3 + 4 * (cb.COUNT - 1));
    assert.equal(v.result.reached, true, 'группа выше цели 70%');
    assert.equal(v.result.byQuestion.length, cb.COUNT);
    const http = await call('GET', `/api/live/${code}/battle?device=d2`, undefined, { cookie: '' });
    assert.equal(http.status, 200);
    assert.equal(http.data.me.right, cb.COUNT - 1, 'Айпери: свои верные видит только она');
    await cb.control(code, { action: 'stop' }, t0 + 401_000);
    assert.equal((await cb.state(code, {}, t0 + 402_000)).on, false);
  } finally { server.close(); }
});

// 27.12: ответ сервера потерялся, браузер сам повторил «Показать ответ»: ответ пропускался, шёл следующий вопрос
test('батл: повтор того же нажатия не перескакивает через ответ', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Батл 18', students: 'Асанова Алина', position: 'js/16' })).data;
    const code = (await call('POST', '/api/live/create', { lesson: 'js/16', group: g.id })).data.code;
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } }, { 'x-real-ip': SCHOOL });
    await cb.control(code, { action: 'start' });
    for (let i = 0; i < 2; i++) { const v = await cb.control(code, { action: 'next', n: 1, phase: 'ask' }); assert.deepEqual([v.n, v.phase], [1, 'reveal']); }
    for (let i = 0; i < 2; i++) { const v = await cb.control(code, { action: 'next', n: 1, phase: 'reveal' }); assert.deepEqual([v.n, v.phase], [2, 'ask']); }
  } finally { server.close(); }
});
