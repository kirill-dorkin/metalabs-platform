// Пробный на уроке глазами учителя (26.11, Кирилл: «Пробные надо ещё продумать»; docs/SCENARIOS.md «Пробный урок», docs/UX.md §5з10).
// Менеджер записал человека на пару группы → учитель открывает «Сегодня» и в строке своей пары видит, кто придёт на пробный
// и пришёл ли. Учитель видит пробных только своих групп и без телефона: связывается с человеком менеджер.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import * as staff from '../../server/services/staff.js';
import { getDb } from '../../server/db.js';

test('учитель видит пробных сегодня только своих групп, без телефона; отменённых нет; менеджеру этот ответ закрыт', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' }); // владелец
    const t = await staff.create({ name: 'Учитель Пробных', login: 'trial-t', role: 'teacher' });
    const mine = (await call('POST', '/api/teacher/groups', { title: 'Своя 15', position: 'ts/01', students: 'Асанова Алина' })).data;
    const other = (await call('POST', '/api/teacher/groups', { title: 'Чужая 16', position: 'js/14', students: 'Беков Тимур' })).data;
    for (const g of [mine, other]) await call('PUT', `/api/teacher/groups/${g.id}/schedule`, { schedule: [1, 2, 3, 4, 5, 6, 7].map((d) => ({ d, t: '19:00' })) });
    await call('PUT', `/api/teacher/groups/${mine.id}/teacher`, { teacherId: t.id });
    const slot = async (g) => (await call('GET', '/api/manager/slots')).data.find((s) => s.groupId === g.id);
    const book = async (g, fullName, phone) => (await call('POST', '/api/manager/trials', { fullName, phone, groupId: g.id, at: (await slot(g)).at })).data;
    const a = await book(mine, 'Сыдыков Айбек', '0700123456');
    const b = await book(mine, 'Орлова Мира', '0555987654');
    const c = await book(other, 'Чужой Пробный', '0777111222');
    // пары записаны на ближайшее занятие; урок учителя сегодня — через 5 минут (тест не зависит от того, в котором часу его запускают)
    const soon = Date.now() + 5 * 60_000;
    await (await getDb()).run('UPDATE trials SET at = ?', [soon]);
    await call('POST', `/api/manager/trials/${b.id}/cancel`, {});

    // владелец видит всех, кроме отменённых
    const all = (await call('GET', '/api/teacher/trials/today')).data;
    assert.deepEqual(all.map((x) => x.name).sort(), ['Сыдыков Айбек', 'Чужой Пробный'], 'отменённая запись не показывается');

    await call('POST', '/api/teacher/logout');
    await call('POST', '/api/teacher/login', { login: 'trial-t', password: t.password });
    const list = (await call('GET', '/api/teacher/trials/today')).data;
    assert.deepEqual(list, [{ groupId: mine.id, at: soon, name: 'Сыдыков Айбек', state: 'wait', live: false, minutes: null }],
      'учитель видит только свою группу; ни телефона, ни заметки менеджера');
    assert.ok(!JSON.stringify(list).includes('700123456') && !JSON.stringify(list).includes(c.id), 'телефона и чужой записи в ответе нет');
    assert.ok(a.id);

    // менеджер работает с пробными в своём кабинете; кабинет учителя ему закрыт
    await call('POST', '/api/teacher/logout');
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const m = await staff.create({ name: 'Менеджер Пробных', login: 'trial-m', role: 'manager' });
    await call('POST', '/api/teacher/logout');
    await call('POST', '/api/teacher/login', { login: 'trial-m', password: m.password });
    assert.equal((await call('GET', '/api/teacher/trials/today')).status, 403);
  } finally { server.close(); }
});
