// Отмена и перенос занятия (27.12): у менеджера, как у учителя; у групп, которые учатся вместе, одно занятие на обе;
// перенести нельзя, если учитель или аудитория заняты. Сценарий: docs/SCENARIOS.md «Менеджер отменяет занятие совместных групп»
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import * as staff from '../../server/services/staff.js';
import * as groups from '../../server/services/groups.js';

const DAY = 864e5, every = (t) => [1, 2, 3, 4, 5, 6, 7].map((d) => ({ d, t }));

test('менеджер отменяет, переносит и возвращает занятие: у пары групп сразу у обеих, учителю приходит уведомление, занятое время нельзя', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const t = await staff.create({ name: 'Айдай Учитель', login: 'sm-t', role: 'teacher' }), t2 = await staff.create({ name: 'Нурлан Учитель', login: 'sm-t2', role: 'teacher' });
    const m = await staff.create({ name: 'Мээрим Менеджер', login: 'sm-m', role: 'manager' });
    const mk = async (title, time, teacher) => {
      const g = (await call('POST', '/api/teacher/groups', { title, position: 'js/14', students: 'Асанова Алина' })).data;
      await call('PUT', `/api/teacher/groups/${g.id}/teacher`, { teacherId: teacher.id });
      await call('PUT', `/api/teacher/groups/${g.id}/schedule`, { schedule: every(time) });
      return g;
    };
    const a = await mk('Пара-А', '19:00', t), b = await mk('Пара-Б', '19:00', t), c = await mk('Другая-В', '12:00', t), d = await mk('Другая-Г', '09:00', t2);
    await groups.setJoint(a.id, b.id);
    const as = async (u, login) => { await call('POST', '/api/teacher/logout'); assert.equal((await call('POST', '/api/teacher/login', { login, password: u.password })).status, 200); };
    const sess = async (id, who = 'manager') => (await call('GET', `/api/${who}/groups/${id}/sessions`)).data;

    await as(m, 'sm-m');
    const s0 = (await sess(a.id)).sessions, slot = s0[1].slot;
    assert.ok(s0.length >= 13);
    assert.equal((await call('POST', `/api/manager/groups/${a.id}/sessions/${slot}/cancel`)).status, 200);
    for (const g of [a, b]) {
      const x = await sess(g.id);
      assert.ok(!x.sessions.some((y) => y.slot === slot), 'отменено у обеих групп');
      assert.deepEqual(x.changes.map((y) => [y.slot, y.kind]), [[slot, 'cancel']]);
    }
    assert.ok((await sess(c.id)).changes.length === 0, 'чужая группа не тронута');

    // вернули со страницы второй группы — вернулось у обеих
    assert.equal((await call('POST', `/api/manager/groups/${b.id}/sessions/${slot}/restore`)).status, 200);
    for (const g of [a, b]) assert.ok((await sess(g.id)).sessions.some((y) => y.slot === slot), 'снова по расписанию у обеих');

    // перенос: на пару другой группы этого же учителя нельзя, на свободное можно
    const at12 = (await sess(c.id)).sessions[2].at;
    let r = await call('POST', `/api/manager/groups/${a.id}/sessions/${slot}/move`, { to: at12 + 30 * 60_000 });
    assert.equal(r.status, 409); assert.match(r.data.error, /преподаватель ведёт «Другая-В»/);
    const to = at12 + 3 * 3600_000; // 15:00: свободно
    assert.equal((await call('POST', `/api/manager/groups/${a.id}/sessions/${slot}/move`, { to })).status, 200);
    for (const g of [a, b]) assert.deepEqual((await sess(g.id)).sessions.filter((y) => y.moved).map((y) => [y.slot, y.at]), [[slot, to]], 'перенесено у обеих, один раз');
    // перенесли ещё раз со страницы второй группы: поправка одна, а не две
    assert.equal((await call('POST', `/api/manager/groups/${b.id}/sessions/${slot}/move`, { to: to + 3600_000 })).status, 200);
    assert.deepEqual((await sess(a.id)).sessions.filter((y) => y.moved).map((y) => y.at), [to + 3600_000]);
    // теперь занято и для других: группа того же учителя сюда не встанет
    const cs = (await sess(c.id)).sessions[4].slot;
    assert.equal((await call('POST', `/api/manager/groups/${c.id}/sessions/${cs}/move`, { to: to + 3600_000 })).status, 409, 'учитель занят перенесённой парой');

    // учитель узнал: отмена, возврат, два переноса; чужому учителю ничего
    await as(t, 'sm-t');
    const mine = (await call('GET', '/api/teacher/notices')).data.items.filter((x) => x.kind === 'session');
    assert.equal(mine.length, 4); assert.ok(mine.every((x) => /Пара-[АБ] и Пара-[АБ]/.test(x.text) && /Мээрим/.test(x.text)));
    // учитель отменил сам — узнал менеджер; группа чужого учителя ему закрыта
    assert.equal((await call('POST', `/api/teacher/groups/${c.id}/sessions/${cs}/cancel`)).status, 200);
    assert.equal((await call('POST', `/api/teacher/groups/${d.id}/sessions/${cs}/cancel`)).status, 404);
    // занятость видит и по чужим группам: аудитория одна на двоих
    await as(t2, 'sm-t2');
    assert.equal((await call('GET', '/api/teacher/notices')).data.items.filter((x) => x.kind === 'session').length, 0, 'чужие отмены не приходят');
    await as(m, 'sm-m');
    const seen = (await call('GET', '/api/manager/notices')).data.items.filter((x) => x.kind === 'session');
    assert.deepEqual(seen.map((x) => [x.title, /Другая-В/.test(x.text), x.href]), [['Занятие отменено', true, '/manager/groups/' + c.id]]);
  } finally { server.close(); }
});

test('перенести в занятую аудиторию нельзя, даже если её заняла группа другого учителя', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const t = await staff.create({ name: 'Асель Учитель', login: 'sr-t', role: 'teacher' }), t2 = await staff.create({ name: 'Бакыт Учитель', login: 'sr-t2', role: 'teacher' });
    const mk = async (title, days, teacher) => {
      const g = (await call('POST', '/api/teacher/groups', { title, position: 'js/14', students: 'Беков Тимур' })).data;
      await call('PUT', `/api/teacher/groups/${g.id}/teacher`, { teacherId: teacher.id });
      await groups.setSchedule(g.id, days.map((d) => ({ d, t: '17:00' })), '2');
      return g;
    };
    const a = await mk('Ауд-А', [1, 3, 5], t), b = await mk('Ауд-Б', [2, 4, 6], t2);
    await call('POST', '/api/teacher/logout');
    await call('POST', '/api/teacher/login', { login: 'sr-t', password: t.password });
    const plan = (await call('GET', `/api/teacher/groups/${a.id}/sessions`)).data.sessions;
    const x = plan.find((y) => y.at + DAY < plan.at(-1).at && new Date(y.at + 6 * 3600_000).getUTCDay() !== 5) || plan[0]; // следующий день — пара «Ауд-Б»
    const r = await call('POST', `/api/teacher/groups/${a.id}/sessions/${x.slot}/move`, { to: x.at + DAY });
    assert.equal(r.status, 409); assert.match(r.data.error, /Аудитория 2 в это время занята: «Ауд-Б»/);
    assert.ok(b.id);
  } finally { server.close(); }
});
