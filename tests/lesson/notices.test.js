// Уведомления (21.11, Кирилл: «как почта — ментор опоздал два раза подряд, предупреждение пришло; обновление»; docs/UX.md §5и)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import { getDb } from '../../server/db.js';
import { lateTwice, LATE_MIN } from '../../server/services/notices.js';
import { hhmm } from '../../server/services/attendance.js';

const M = 60_000, DAY = 86_400_000;
const at = (slot, late) => ({ slot, startedAt: slot + late * M });

test('опоздание: два раза подряд позже 20 минут — одно уведомление на серию; вовремя — серия обрывается', () => {
  assert.equal(LATE_MIN, 20);
  assert.deepEqual(lateTwice([at(0, 25), at(DAY, 10)]), [], '20 минут и меньше — не опоздание');
  assert.deepEqual(lateTwice([at(0, 25), at(DAY, 20)]), [], 'ровно 20 — ещё не опоздание');
  const two = lateTwice([at(0, 25), at(DAY, 30)]);
  assert.equal(two.length, 1); assert.equal(two[0].cur.slot, DAY); assert.equal(two[0].prev.slot, 0);
  assert.equal(lateTwice([at(0, 25), at(DAY, 30), at(2 * DAY, 40)]).length, 1, 'три подряд — одно уведомление, не два');
  assert.equal(lateTwice([at(0, 25), at(DAY, 30), at(2 * DAY, 0), at(3 * DAY, 25), at(4 * DAY, 25)]).length, 2, 'после урока вовремя — новая серия');
  assert.deepEqual(lateTwice([at(0, 25), { slot: null, startedAt: DAY }, at(2 * DAY, 25)]).length, 1, 'урок вне расписания не обрывает и не считается');
});

test('колокольчик: опоздания и обновление приходят один раз, «прочитано» — после открытия; проверочная трансляция — не урок', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Опоздания-15', position: 'js/14', students: 'Асанова Алина' })).data;
    // пара — в полдень по Бишкеку 3 дня назад: «опоздал на 25 минут» не переходит через полночь (раньше тест падал после ~23:35)
    const now = Date.now(), H6 = 6 * 3600_000, base = Math.floor((now - 3 * DAY + H6) / DAY) * DAY - H6 + 12 * 3600_000;
    await call('PUT', `/api/teacher/groups/${g.id}/schedule`, { schedule: [1, 2, 3, 4, 5, 6, 7].map((d) => ({ d, t: hhmm(base) })) });
    const db = await getDb();
    const meet = (id, start, min) => db.run('INSERT INTO class_meetings (id, room_code, group_id, lesson_id, started_at, ended_at, last_teacher_at) VALUES (?, ?, ?, ?, ?, ?, ?)', [id, 'r-' + id, g.id, 'js/13', start, start + min * M, start + min * M]);
    await meet('late1', base + 25 * M, 80);
    await meet('check', base + DAY + 25 * M, 3); // проверка на 3 минуты — не урок, серию не обрывает
    await meet('late2', base + DAY + 26 * M, 80);
    const get = async () => (await call('GET', '/api/teacher/notices')).data;
    let n = await get();
    const late = n.items.filter((x) => x.kind === 'late');
    assert.equal(late.length, 1, 'одно уведомление об опоздании');
    assert.match(late[0].text, /Опоздания-15/); assert.match(late[0].text, new RegExp('вместо ' + hhmm(base)));
    assert.equal(late[0].href, `/teacher/#/l/js/13?g=${g.id}`);
    assert.ok(n.items.some((x) => x.kind === 'update'), 'обновление платформы');
    assert.equal(n.unread, n.items.length, 'всё новое — непрочитано');
    n = await get();
    assert.equal(n.items.filter((x) => x.kind === 'late').length, 1, 'повторный запрос — без повторов');
    await call('POST', '/api/teacher/notices/read', {});
    n = await get();
    assert.equal(n.unread, 0); assert.ok(n.items.every((x) => x.read));
    assert.equal((await call('GET', '/api/teacher/notices', undefined, { cookie: '' })).status, 401, 'без входа — нельзя');
  } finally { server.close(); }
});
