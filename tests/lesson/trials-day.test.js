// Пробные по-настоящему (27.12): два за день, ссылка разослана утром, гость открыл заранее и не пришёл, пришёл не на своё
// время, коллега открыл ссылку гостей, перенос. Время задаётся вручную: 20 декабря, часы Бишкека.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import * as T from '../../server/services/trials.js';
import * as live from '../../server/services/live.js';
import * as staff from '../../server/services/staff.js';
import { getDb } from '../../server/db.js';

const H = 3600e3, D = 24 * H, bish = (d, h) => Date.UTC(2026, 11, d, h - 6);
const owner = { id: 'root', role: 'owner' };

test('Пробные за день: показы не сливаются, «пришёл» только у пришедших, перенос доходит до преподавателя', async () => {
  const { call, server } = await startServer(), db = await getDb();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const mk = async (name, login) => ({ ...(await staff.create({ name, login, role: 'teacher' })), role: 'teacher' });
    const A = await mk('Айдай Учитель', 'tda'), B = await mk('Бакыт Учитель', 'tdb');
    const wipe = async () => { for (const t of ['trial_guests', 'trial_signups', 'trial_teachers', 'live_rooms', 'notices']) await db.run('DELETE FROM ' + t); };
    const set = (c, o) => db.run(`UPDATE live_rooms SET ${Object.keys(o).map((k) => k + ' = ?').join(', ')} WHERE code = ?`, [...Object.values(o), c]);
    const came = async (c, device, name, contact, at) => T.guest(await db.get('SELECT * FROM live_rooms WHERE code = ?', [c]), { device, name, contact }, at);
    const room = async (user, o) => { const { code } = await live.create('free/01', {}, 'ready', null, user.id); await set(code, o); return code; };
    const sign = (id, name, phone, at) => ({ id, name, phone, at });
    const list = async (now) => (await T.list(owner, now)).trials;

    // 16:00 закончился, вкладка жила до 17:20; в 18:00 второй пробный — новая ссылка
    const first = await room(A, { status: 'live', created_at: bish(20, 16) - H / 6, started_at: bish(20, 16), updated_at: bish(20, 17) + H / 3 });
    assert.equal((await T.start(A, bish(20, 17))).code, first, 'посреди урока — тот же показ');
    assert.notEqual((await T.start(A, bish(20, 18))).code, first, 'второй пробный за день — отдельный показ');

    // ссылку отправили в 13:00, урок в 18:00
    await wipe();
    const link = await room(A, { created_at: bish(20, 13), updated_at: bish(20, 13) });
    assert.equal((await T.start(A, bish(20, 18))).code, link, 'разосланная днём ссылка работает вечером');

    // открыл за два часа и не пришёл; открыл назавтра; пришёл за 50 минут; опоздал
    await wipe();
    await T.saveSignups([['a', 'Рано Роман', '0700123401'], ['b', 'Поздно Полина', '0700123402'], ['c', 'Скоро Света', '0700123403'], ['d', 'Опоздал Олег', '0700123404']].map((x) => sign(...x, bish(20, 18))), bish(19, 12));
    const c = await room(A, { created_at: bish(20, 15), updated_at: bish(20, 19) });
    await came(c, 'd1', 'Рано Роман', '0700123401', bish(20, 16));
    await came(c, 'd3', 'Скоро Света', '0700123403', bish(20, 18) - 50 * 60_000);
    await set(c, { status: 'live', started_at: bish(20, 18) });
    await came(c, 'd4', 'Опоздал Олег', '0700123404', bish(20, 18) + 40 * 60_000);
    await came(c, 'd2', 'Поздно Полина', '0700123402', bish(21, 12));
    const res = Object.fromEntries((await T.results(bish(19, 0), bish(21, 13))).signups.map((x) => [x.id, x.came]));
    assert.deepEqual(res, { a: false, b: false, c: true, d: true });
    assert.equal(await T.count(c), 2);

    // один из записанных на 18:00 пришёл в 15:00: пробный 18:00 всё равно проведён
    await wipe();
    await T.saveSignups([sign('a', 'Рано Роман', '0700123401', bish(20, 18)), sign('b', 'Вовремя Вера', '0700123402', bish(20, 18)), sign('c', 'Дневной Денис', '0700123403', bish(20, 15))], bish(19, 12));
    const day = await room(A, { status: 'live', created_at: bish(20, 15), started_at: bish(20, 15), updated_at: bish(20, 16) });
    const eve = await room(B, { status: 'live', created_at: bish(20, 18), started_at: bish(20, 18), updated_at: bish(20, 19) });
    await came(day, 'd1', 'Рано Роман', '0700123401', bish(20, 15)); await came(day, 'd3', 'Дневной Денис', '0700123403', bish(20, 15)); await came(eve, 'd2', 'Вовремя Вера', '0700123402', bish(20, 18));
    assert.deepEqual((await list(bish(20, 22))).map((x) => [x.at, x.held]).sort((x, y) => x[0] - y[0]), [[bish(20, 15), true], [bish(20, 18), true]]);

    // коллега открыл ссылку гостей: слайды чужого показа не листает
    await wipe();
    const mine = (await T.start(A)).code;
    await live.go(mine, { slide: 20 });
    await call('POST', '/api/teacher/login', { login: 'tdb', password: B.password });
    assert.equal((await call('PUT', '/api/live/' + mine, { state: { slide: 2 } })).status, 404);
    assert.equal((await call('GET', `/api/live/${mine}/trial-guests`)).status, 404, 'для этой ссылки он гость');
    await call('POST', '/api/teacher/login', { login: 'tda', password: A.password });
    assert.equal((await call('GET', `/api/live/${mine}/trial-guests`)).status, 200);

    // перенос на занятое время: прежний преподаватель узнаёт
    await wipe();
    const now = Date.now(), t1 = now + D, t2 = now + 2 * D;
    await T.saveSignups([sign('a', 'Аа', '0700123401', t1), sign('b', 'Бб', '0700123402', t2)]);
    await T.assign(owner, t1, A.id); await T.assign(owner, t2, B.id); await db.run('DELETE FROM notices');
    await T.saveSignups([sign('a', 'Аа', '0700123401', t2)]);
    assert.deepEqual((await db.all('SELECT to_uid FROM notices')).map((x) => x.to_uid), [A.id]);
    assert.equal(Number((await db.get('SELECT COUNT(*) AS n FROM trial_teachers')).n), 1);
    // вчера не пришёл, CRM дала новую дату: вчерашний преподаватель сам не назначается
    await wipe();
    await T.saveSignups([sign('a', 'Аа', '0700123401', now - D)]);
    await db.run('INSERT INTO trial_teachers (at, teacher_id, set_by, updated_at) VALUES (?, ?, ?, ?)', [now - D, A.id, 'root', now]);
    await T.saveSignups([sign('a', 'Аа', '0700123401', t2)]);
    assert.equal((await list(now)).find((x) => x.at === t2).teacherId, null);
  } finally { server.close(); }
});
