// «Отойти» на уроке (29.11, Кирилл: «не просто пауза и таймер, а конкретно, что отошёл»): ученик нажал → у преподавателя «Отошли: …» →
// телефон уснул на 10 минут → «Я здесь» → минуты засчитаны, без «связь прерывалась», в отметке «отходил 1 раз, 10 мин».
// Без «Отойти» тот же сон телефона — пропуск (связь прерывалась).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import * as att from '../../server/services/attendance.js';

const MIN = 60_000;

test('отошёл на 10 минут: время засчитано, преподаватель видит, в отметке «отходил»', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Отошли', students: 'Асанова Алина\nБеков Тимур', position: 'js/14' })).data;
    const st = Object.fromEntries(g.students.map((s) => [s.lastName, s]));
    await call('PATCH', `/api/teacher/students/${st['Асанова'].id}`, { mode: 'online' });
    await call('PATCH', `/api/teacher/students/${st['Беков'].id}`, { mode: 'online' });
    const code = (await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id })).data.code;
    assert.equal((await call('POST', `/api/live/${code}/away`, { device: 'd-a', pin: st['Асанова'].pin, on: true })).status, 409, 'урок не идёт');
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } }, { 'x-real-ip': '10.0.0.1' });
    const t0 = Date.now();
    const beat = (device, pin, at) => att.beat(code, { device, pin, visible: true }, '93.1.1.1', at);
    for (let t = 0; t <= 10 * MIN; t += 30_000) { await beat('d-a', st['Асанова'].pin, t0 + t); await beat('d-b', st['Беков'].pin, t0 + t); await att.teacherSeen(code, '10.0.0.1', t0 + t); }
    // Асанова нажала «Отойти»; преподаватель видит её в «Отошли»
    const r = await att.away(code, { device: 'd-a', on: true }, '93.1.1.1', t0 + 10 * MIN);
    assert.equal(r.away, true);
    const q = (await call('GET', `/api/live/${code}/questions`)).data;
    assert.deepEqual(q.away.map((x) => x.name), ['Асанова Алина']);
    // у обоих телефон уснул на 10 минут (сигналов нет), пульт работает
    for (let t = 10 * MIN; t <= 20 * MIN; t += 60_000) await att.teacherSeen(code, '10.0.0.1', t0 + t);
    await beat('d-a', st['Асанова'].pin, t0 + 20 * MIN); // «Я здесь»: сначала сигнал, потом «вернулся»
    await att.away(code, { device: 'd-a', on: false }, '93.1.1.1', t0 + 20 * MIN + 1000);
    await beat('d-b', st['Беков'].pin, t0 + 20 * MIN);
    assert.deepEqual((await call('GET', `/api/live/${code}/questions`)).data.away, [], 'вернулась — в «Отошли» нет');
    for (let t = 20 * MIN + 30_000; t <= 30 * MIN; t += 30_000) { await beat('d-a', st['Асанова'].pin, t0 + t); await beat('d-b', st['Беков'].pin, t0 + t); await att.teacherSeen(code, '10.0.0.1', t0 + t); }
    const cell = async (s) => (await call('GET', `/api/teacher/students/${s.id}/report`)).data.attendance.meetings[0].cell;
    const a = await cell(st['Асанова']), b = await cell(st['Беков']);
    assert.ok(a.minutes >= 29, 'Асанова: 30 минут, отошла с предупреждением — засчитано: ' + a.minutes);
    assert.ok(a.evidence.some((e) => /отходил 1 раз, 10 мин/.test(e)), a.evidence.join(' | '));
    assert.ok(b.minutes <= 21, 'Беков: без «Отойти» — связь прерывалась: ' + b.minutes);
  } finally { server.close(); }
});
