// Даты группы, каникулы и аудитория (26.12, Кирилл: «Занятия пусть привязываются к датам. В случае отмены, переноса, каникул и так далее
// надо, что бы дата алгоритмически смещалась…»; «выходные с 31 по 3 включительно и 4 уже учимся снова, 30 тоже учимся»;
// «Надо фактически указать, в какой аудитории занимается группа вместе с графиком»). Сценарий: docs/SCENARIOS.md «Каникулы и даты группы»
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import * as groups from '../../server/services/groups.js';
import { program, ORDER } from '../../server/services/program.js';
import * as sessions from '../../server/services/sessions.js';
import * as settings from '../../server/services/settings.js';

// понедельник 28.12.2026, 10:00 по Бишкеку (UTC+6)
const NOW = Date.UTC(2026, 11, 28, 4, 0);
const at19 = (y, m, d) => Date.UTC(y, m - 1, d, 13, 0); // 19:00 по Бишкеку
const SLOT = (days, t) => [...days].map((d) => ({ d: Number(d), t }));

function client(base) {
  let cookie = '';
  return async (method, path, body) => {
    const r = await fetch(base + path, { method, headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { cookie } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
    const set = r.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0];
    return { status: r.status, data: await r.json().catch(() => null) };
  };
}
async function manager(owner, base) {
  const acc = (await owner('POST', '/api/teacher/staff', { name: 'Менеджер Дат', login: 'dates-m-' + Math.random().toString(36).slice(2, 6), role: 'manager' })).data;
  const mgr = client(base);
  await mgr('POST', '/api/teacher/login', { login: acc.login, password: acc.password });
  return mgr;
}

test('каникулы 31.12–03.01: 30-го и 4-го учимся, между ними пар нет; уроки и окончание сдвигаются; отмена тоже сдвигает', async () => {
  const { call: owner, server } = await startServer();
  try {
    await owner('POST', '/api/teacher/login', { password: 'secret' });
    await settings.setHolidays([{ from: '2026-12-31', to: '2027-01-03', title: 'Новый год' }]);
    const last3 = ORDER[ORDER.length - 3].id; // до конца курса три урока
    const g = (await owner('POST', '/api/teacher/groups', { title: 'Даты-' + Math.random().toString(36).slice(2, 6), position: last3, students: 'Асанова Алина' })).data;
    await owner('PUT', `/api/teacher/groups/${g.id}/schedule`, { schedule: SLOT('135', '19:00') });
    const grp = await groups.get(g.id), p = await program(g.id, NOW);
    const plan = await sessions.plan(grp, p, NOW);
    assert.deepEqual(plan.slice(0, 3).map((x) => x.at), [at19(2026, 12, 28), at19(2026, 12, 30), at19(2027, 1, 4)], 'пн 28, ср 30, пятница 1 января — каникулы, дальше пн 4');
    assert.deepEqual(plan.slice(0, 3).map((x) => x.lessonId), ORDER.slice(-3).map((l) => l.id), 'уроки идут подряд, ни один не пропал');
    let d = await sessions.dates(grp, p, NOW);
    assert.deepEqual([d.next.at, d.end, d.left], [at19(2026, 12, 28), at19(2027, 1, 4), 3], 'окончание — пара с последним уроком');
    // отменили ближайшую пару: последний урок уходит на среду 6 января
    await sessions.cancel(g.id, at19(2026, 12, 28), NOW);
    d = await sessions.dates(grp, p, NOW);
    assert.deepEqual([d.next.at, d.end], [at19(2026, 12, 30), at19(2027, 1, 6)], 'отмена сдвинула окончание на следующую пару');
    // каникулы длиннее (по 4-е): ещё на пару позже
    await settings.setHolidays([{ from: '2026-12-31', to: '2027-01-04' }]);
    assert.equal((await sessions.dates(grp, p, NOW)).end, at19(2027, 1, 8), 'каникулы по 4-е включительно: окончание в пятницу 8-го');
    await settings.setHolidays([]);
    assert.equal((await sessions.dates(grp, p, NOW)).end, at19(2027, 1, 4), 'без каникул (отмена 28-го осталась): ср 30, пт 1, пн 4');
  } finally { await settings.setHolidays([{ from: '2026-12-31', to: '2027-01-03', title: 'Новый год' }]); server.close(); }
});

test('каникулы задаёт менеджер: список у всех групп, ошибки до записи, учителю закрыто; даты групп в списке и на странице группы', async () => {
  const { call: owner, server } = await startServer();
  const base = `http://localhost:${server.address().port}`;
  try {
    await owner('POST', '/api/teacher/login', { password: 'secret' });
    await settings.setHolidays(settings.HOLIDAYS); // startServer их убирает
    const mgr = await manager(owner, base);
    const t = (await owner('POST', '/api/teacher/staff', { name: 'Учитель Дат', login: 'dates-t-' + Math.random().toString(36).slice(2, 6), role: 'teacher' })).data;
    const teacher = client(base);
    await teacher('POST', '/api/teacher/login', { login: t.login, password: t.password });
    assert.equal((await teacher('GET', '/api/manager/holidays')).status, 403, 'учителю каникулы не задавать');
    const had = (await mgr('GET', '/api/manager/holidays')).data.list;
    assert.ok(had.some((x) => x.from === '2026-12-31' && x.to === '2027-01-03'), 'новогодние каникулы есть сразу');
    assert.equal((await mgr('PUT', '/api/manager/holidays', { list: [{ from: '2027-03-10', to: '2027-03-01' }] })).status, 400, 'конец раньше начала');
    assert.equal((await mgr('PUT', '/api/manager/holidays', { list: [{ from: 'завтра' }] })).status, 400, 'дата — ГГГГ-ММ-ДД');
    const put = await mgr('PUT', '/api/manager/holidays', { list: [...had, { from: '2027-03-21', to: '2027-03-21', title: 'Нооруз' }] });
    assert.equal(put.status, 200, JSON.stringify(put.data));
    assert.deepEqual(put.data.list.map((x) => x.from), [...had.map((x) => x.from), '2027-03-21'], 'по порядку дат');

    const made = await mgr('POST', '/api/manager/groups', { title: 'Даты в списке', position: 'html/01', schedule: SLOT('246', '19:00'), room: '2' });
    assert.equal(made.status, 200, JSON.stringify(made.data));
    await mgr('PATCH', `/api/manager/groups/${made.data.id}`, { startsOn: '2026-12-01' });
    const row = (await mgr('GET', '/api/manager/groups')).data.groups.find((x) => x.id === made.data.id);
    assert.equal(row.room, '2', 'аудитория в строке');
    assert.equal(row.dates.start, Date.parse('2026-12-01T00:00:00+06:00'), 'старт');
    assert.ok(row.dates.next > Date.now() && row.dates.end > row.dates.next, 'ближайшее занятие и окончание');
    const page = (await mgr('GET', `/api/manager/groups/${made.data.id}`)).data;
    assert.deepEqual([page.room, page.dates.end], [row.room, row.dates.end], 'на странице группы те же даты');
    await mgr('PUT', '/api/manager/holidays', { list: had });
  } finally { server.close(); }
});

test('аудитория вместе с расписанием: занятую другой группой не выбрать, связанная группа сидит там же, номер виден в «Подменах»', async () => {
  const { call: owner, server } = await startServer();
  const base = `http://localhost:${server.address().port}`;
  try {
    await owner('POST', '/api/teacher/login', { password: 'secret' });
    const mgr = await manager(owner, base);
    const sfx = Math.random().toString(36).slice(2, 6), mk = async (title) => (await mgr('POST', '/api/manager/groups', { title: title + sfx, position: 'html/01' })).data.id;
    const [a, b, c] = [await mk('Ауд-А'), await mk('Ауд-Б'), await mk('Ауд-В')];
    const sch = SLOT('135', '17:00');
    // в смене могли стоять группы из других тестов этого же сервера: освобождаем её для проверки
    for (const x of await groups.list()) if (![a, b, c].includes(x.id) && x.schedule.length === 3 && x.schedule.every((y) => y.t === '17:00' && [1, 3, 5].includes(y.d))) await groups.setSchedule(x.id, []);
    assert.equal((await mgr('PUT', `/api/manager/groups/${a}/schedule`, { schedule: sch, room: '1' })).status, 200);
    const taken = await mgr('PUT', `/api/manager/groups/${b}/schedule`, { schedule: sch, room: '1' });
    assert.equal(taken.status, 409, 'аудитория 1 занята');
    assert.match(taken.data.error, new RegExp('Ауд-А' + sfx), 'сказано, кем занята');
    assert.equal((await mgr('PUT', `/api/manager/groups/${b}/schedule`, { schedule: sch, room: '3' })).status, 400, 'нет такой аудитории');
    assert.equal((await mgr('PUT', `/api/manager/groups/${b}/schedule`, { schedule: sch, room: '2' })).status, 200, 'вторая свободна');
    const s = (await mgr('GET', `/api/manager/groups/${c}`)).data.slots.find((x) => x.id === '135-17:00');
    assert.deepEqual(s.rooms.map((r) => [r.id, r.free, r.by]), [['1', false, 'Ауд-А' + sfx], ['2', false, 'Ауд-Б' + sfx]], 'обе заняты, видно кем');
    // связанная с А группа сидит в той же аудитории: это не конфликт, номер ставится обеим
    await mgr('PATCH', `/api/manager/groups/${c}`, { jointWith: a });
    const joint = await mgr('PUT', `/api/manager/groups/${c}/schedule`, { schedule: sch, room: '1' });
    assert.equal(joint.status, 200, JSON.stringify(joint.data));
    // сменили смену без выбора аудитории — номер снят: в другой смене аудитория могла быть занята
    await mgr('PUT', `/api/manager/groups/${b}/schedule`, { schedule: SLOT('246', '17:00') });
    assert.equal((await groups.get(b)).room, null, 'другая смена — аудиторию выбирают заново');
    await mgr('PUT', `/api/manager/groups/${b}/schedule`, { schedule: [] });
    const subs = (await mgr('GET', '/api/manager/subs')).data.sessions.filter((x) => x.groupId === a);
    assert.ok(subs.length && subs.every((x) => x.room === '1'), 'в «Подменах» аудитория группы');
  } finally { server.close(); }
});
