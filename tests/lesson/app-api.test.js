// Приложения (App Store, Google Play) и LMS на другом адресе — docs/APP-API.md, SPEC.md 7.12:
// вход устройства ключом вместо cookie сайта, ошибки с кодом, «обновите приложение», доступ с других адресов, договор о полях.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import { getDb } from '../../server/db.js';
import * as staff from '../../server/services/staff.js';
import { hhmm } from '../../server/services/attendance.js';

// запрос приложения: ключ устройства в заголовке, cookie сайта нет
const app = (token, extra = {}) => ({ authorization: 'Bearer ' + token, cookie: '', ...extra });
const baseOf = (server) => 'http://localhost:' + server.address().port;

// группа с прошедшим уроком и расписанием (как в tests/lesson/cabinet.test.js) и личная ссылка первого ученика
async function setup(call) {
  await call('POST', '/api/teacher/login', { password: 'secret' });
  const g = (await call('POST', '/api/teacher/groups', { title: 'Приложение-' + Math.random().toString(36).slice(2, 6), position: 'js/14', students: 'Асанова Алина\nБеков Тимур' })).data;
  await call('PUT', `/api/teacher/groups/${g.id}/schedule`, { schedule: [1, 2, 3, 4, 5, 6, 7].map((d) => ({ d, t: hhmm(Date.now() + 3 * 3600_000) })) });
  const db = await getDb();
  await db.run('UPDATE group_lessons SET at = ? WHERE group_id = ?', [Date.now() - 10 * 864e5, g.id]);
  const room = (await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id })).data;
  const at = Date.now() - 26 * 3600_000;
  await db.run('INSERT INTO class_meetings (id, room_code, group_id, lesson_id, started_at, ended_at, last_teacher_at) VALUES (?, ?, ?, ?, ?, ?, ?)', ['app-' + g.id, room.code, g.id, 'js/14', at, at + 80 * 60_000, at + 80 * 60_000]);
  await call('POST', `/api/teacher/groups/${g.id}/lessons/js/14/recording`, { part: 1, url: 'https://youtu.be/AAAAAAAAAAA' });
  const link = (await call('POST', `/api/teacher/students/${g.students[0].id}/report-link`, {})).data;
  return { g, st: g.students[0], link };
}

test('ученик с телефона: вошёл по личной ссылке один раз — кабинет по ключу устройства, секрета в адресе нет; «Выйти» закрывает вход', async () => {
  const { call, server } = await startServer();
  try {
    const { st, link } = await setup(call);
    // приложение получило ссылку целиком (QR, переход по ссылке из WhatsApp) — отдаёт её как есть
    const r = await call('POST', '/api/app/v1/auth/student', { link: 'https://metalabs-platform.vercel.app' + link.path, device: 'phone-1', label: 'iPhone 15 · iOS 19 · 1.0.0' }, { cookie: '' });
    assert.equal(r.status, 200, JSON.stringify(r.data));
    assert.match(r.data.token, /^[A-Za-z0-9_-]{43}$/, 'ключ устройства — 32 случайных байта');
    assert.ok(r.data.expiresAt > Date.now() + 100 * 864e5, 'ученику не нужно входить заново каждый день');
    assert.deepEqual(r.data.student, { id: st.id, name: 'Асанова Алина' });
    const db = await getDb();
    const rows = await db.all('SELECT * FROM app_sessions');
    assert.equal(rows.length, 1);
    assert.ok(!JSON.stringify(rows).includes(r.data.token) && !JSON.stringify(rows).includes(link.token), 'в базе — только отпечаток ключа; личной ссылки там нет');
    assert.equal(rows[0].label, 'iPhone 15 · iOS 19 · 1.0.0');

    const cab = await call('GET', '/api/app/v1/me/cabinet', undefined, app(r.data.token));
    assert.equal(cab.status, 200, JSON.stringify(cab.data));
    assert.equal(cab.data.student.name, 'Асанова Алина');
    assert.deepEqual(cab.data, (await call('GET', `/api/me/${link.token}/cabinet`, undefined, { cookie: '' })).data, 'тот же кабинет, что на сайте');
    assert.equal((await call('GET', '/api/app/v1/me', undefined, app(r.data.token))).data.name, 'Асанова Алина', 'личная страница');
    assert.equal((await call('POST', '/api/app/v1/me/goal', { goal: 'Купить дом' }, app(r.data.token))).data.goal, 'Купить дом', 'действия кабинета — тоже по ключу');
    // телефон запомнен за учеником: на уроке код ученика не спросят
    assert.equal((await db.get('SELECT student_id FROM student_devices WHERE device = ?', ['phone-1'])).student_id, st.id);

    // только код ссылки (вставил вручную) — тоже вход; чужой ключ и запрос без ключа — нет
    assert.equal((await call('POST', '/api/app/v1/auth/student', { link: link.token }, { cookie: '' })).status, 200);
    const none = await call('GET', '/api/app/v1/me/cabinet', undefined, { cookie: '' });
    assert.deepEqual([none.status, none.data.code], [401, 'unauthorized']);
    assert.equal((await call('GET', '/api/app/v1/me/cabinet', undefined, app('x'.repeat(43)))).status, 401);
    const bad = await call('POST', '/api/app/v1/auth/student', { link: 'https://metalabs-platform.vercel.app/me/?k=' + 'z'.repeat(22) }, { cookie: '' });
    assert.deepEqual([bad.status, bad.data.code, bad.data.field], [401, 'unauthorized', 'link']);

    assert.equal((await call('DELETE', '/api/app/v1/auth/session', undefined, app(r.data.token))).status, 200);
    assert.equal((await call('GET', '/api/app/v1/me/cabinet', undefined, app(r.data.token))).status, 401, 'после «Выйти» ключ не действует');
  } finally { server.close(); }
});

// 08.12: ученик знает свой код с урока, а личной ссылки у него на телефоне может не быть (web/me/enter.js, docs/UX.md §5я)
test('ученик без ссылки: вошёл в приложение кодом ученика, как на уроке; подбор кода через приложение считается вместе с сайтом', async () => {
  const { call, server } = await startServer();
  try {
    const { g, st } = await setup(call);
    const r = await call('POST', '/api/app/v1/auth/student', { code: st.pin.slice(0, 3) + ' ' + st.pin.slice(3), device: 'phone-code' }, { cookie: '' });
    assert.equal(r.status, 200, JSON.stringify(r.data));
    assert.deepEqual(r.data.student, { id: st.id, name: 'Асанова Алина' });
    assert.ok(!JSON.stringify(r.data).includes('"k"'), 'ключ личной ссылки приложению не отдаём: ему хватает ключа устройства');
    assert.equal((await call('GET', '/api/app/v1/me/cabinet', undefined, app(r.data.token))).status, 200);
    assert.equal((await (await getDb()).get('SELECT student_id FROM student_devices WHERE device = ?', ['phone-code'])).student_id, st.id, 'телефон запомнен: на уроке код не спросят');

    const other = g.students[1];
    const wrong = st.pin === '000000' ? '000001' : '000000';
    const bad = await call('POST', '/api/app/v1/auth/student', { code: wrong, lastName: 'Асанова' }, { cookie: '' });
    assert.deepEqual([bad.status, bad.data.field, bad.data.token], [401, 'code', undefined]);
    for (let i = 0; i < 4; i++) await call('POST', '/api/app/v1/auth/student', { code: wrong, lastName: 'Асанова' }, { cookie: '' });
    const site = await call('POST', '/api/enter/code', { lastName: 'Асанова', code: st.pin }, { cookie: '' });
    assert.equal(site.status, 429, 'пять неверных через приложение — и на сайте по этой фамилии ждать 15 минут');
    assert.equal((await call('POST', '/api/app/v1/auth/student', { code: other.pin, lastName: 'Беков' }, { cookie: '' })).status, 200, 'другого ученика это не задело');
  } finally { server.close(); }
});

test('телефон потерян: преподаватель выдал новую личную ссылку — входы по старой закрылись сами', async () => {
  const { call, server } = await startServer();
  try {
    const { st, link } = await setup(call);
    const old = (await call('POST', '/api/app/v1/auth/student', { link: link.token }, { cookie: '' })).data.token;
    assert.equal((await call('GET', '/api/app/v1/me/cabinet', undefined, app(old))).status, 200);
    const fresh = (await call('POST', `/api/teacher/students/${st.id}/report-link`, { renew: true })).data;
    assert.equal((await call('GET', '/api/app/v1/me/cabinet', undefined, app(old))).status, 401, 'старый телефон больше не входит');
    const again = (await call('POST', '/api/app/v1/auth/student', { link: fresh.token }, { cookie: '' })).data.token;
    assert.equal((await call('GET', '/api/app/v1/me/cabinet', undefined, app(again))).status, 200, 'по новой ссылке — входит');
  } finally { server.close(); }
});

test('сотрудник с телефона: логин и пароль один раз — кабинет по ключу устройства со своей ролью; сменили пароль или отключили — вход закрыт', async () => {
  const { call, server } = await startServer();
  try {
    const { link } = await setup(call);
    await call('POST', '/api/teacher/logout');
    const t = await staff.create({ name: 'Айбек Учитель', login: 'app-teacher', role: 'teacher' });
    const m = await staff.create({ name: 'Алия Менеджер', login: 'app-manager', role: 'manager' });

    const bad = await call('POST', '/api/app/v1/auth/staff', { login: 'app-teacher', password: 'не тот' }, { cookie: '', 'x-forwarded-for': '10.7.0.1' });
    assert.deepEqual([bad.status, bad.data.code], [401, 'unauthorized']);
    const r = await call('POST', '/api/app/v1/auth/staff', { login: 'app-teacher', password: t.password, label: 'Pixel 9 · Android 16 · 1.0.0' }, { cookie: '' });
    assert.equal(r.status, 200, JSON.stringify(r.data));
    assert.deepEqual(r.data.user, { id: t.id, role: 'teacher', name: 'Айбек Учитель' });
    assert.ok(r.data.expiresAt > Date.now() + 20 * 864e5, 'сотруднику не нужно входить каждые 12 часов');
    // весь кабинет — тем же ключом, без cookie
    assert.equal((await call('GET', '/api/teacher/groups', undefined, app(r.data.token))).status, 200);
    // 23.12 (SPEC.md §7.36): у преподавателя ещё его группы — где основной и где саппорт
    assert.deepEqual((await call('GET', '/api/teacher/me', undefined, app(r.data.token))).data.user, { id: t.id, role: 'teacher', name: 'Айбек Учитель', teachGroups: [], supportGroups: [] });
    assert.equal((await call('GET', '/api/teacher/staff', undefined, app(r.data.token))).status, 403, 'права — по роли, как на сайте');

    const mt = (await call('POST', '/api/app/v1/auth/staff', { login: 'app-manager', password: m.password }, { cookie: '' })).data.token;
    assert.equal((await call('GET', '/api/manager/trials', undefined, app(mt))).status, 200);
    assert.equal((await call('GET', '/api/teacher/groups', undefined, app(mt))).status, 403, 'менеджеру кабинет преподавателя закрыт');

    const owner = await call('POST', '/api/app/v1/auth/staff', { password: 'secret' }, { cookie: '' });
    assert.equal(owner.data.user.role, 'owner', 'общий пароль — владелец');
    assert.equal((await call('GET', '/api/teacher/staff', undefined, app(owner.data.token))).status, 200);

    // ключ ученика — не вход сотрудника, и наоборот
    const st = (await call('POST', '/api/app/v1/auth/student', { link: link.token }, { cookie: '' })).data.token;
    assert.equal((await call('GET', '/api/teacher/groups', undefined, app(st))).status, 401);
    assert.equal((await call('GET', '/api/app/v1/me/cabinet', undefined, app(r.data.token))).status, 401);
    // негодный ключ не прикрывается cookie владельца: что прислали, тем и входим
    await call('POST', '/api/teacher/login', { password: 'secret' });
    assert.equal((await call('GET', '/api/teacher/groups', undefined, { authorization: 'Bearer ' + 'x'.repeat(43) })).status, 401);

    await staff.resetPassword(t.id);
    assert.equal((await call('GET', '/api/teacher/groups', undefined, app(r.data.token))).status, 401, 'пароль сменили — телефон вышел');
    await staff.setActive(m.id, false);
    assert.equal((await call('GET', '/api/manager/trials', undefined, app(mt))).status, 401, 'отключили — телефон вышел');
    assert.equal((await call('DELETE', '/api/app/v1/auth/session', undefined, app(owner.data.token))).status, 200);
    assert.equal((await call('GET', '/api/teacher/staff', undefined, app(owner.data.token))).status, 401);
  } finally { server.close(); }
});

test('подбор пароля из приложения — та же защита, что на сайте: после 5 ошибок 429 с кодом и временем ожидания', async () => {
  const { call, server } = await startServer();
  try {
    await staff.create({ name: 'Подбор', login: 'app-brute', role: 'teacher' });
    let last;
    for (let i = 0; i < 6; i++) last = await call('POST', '/api/app/v1/auth/staff', { login: 'app-brute', password: 'x' + i }, { cookie: '', 'x-forwarded-for': '10.7.7.7' });
    assert.deepEqual([last.status, last.data.code], [429, 'rate_limited']);
  } finally { server.close(); }
});

test('ошибки — с кодом: приложение отличает «войдите», «нет доступа», «не найдено», «исправьте поле», не разбирая русский текст', async () => {
  const { call, server } = await startServer();
  try {
    const code = async (...a) => { const r = await call(...a); return [r.status, r.data.code]; };
    assert.deepEqual(await code('GET', '/api/teacher/groups', undefined, { cookie: '' }), [401, 'unauthorized']);
    assert.deepEqual(await code('GET', '/api/no-such-route'), [404, 'not_found']);
    assert.deepEqual(await code('GET', '/api/me/not-a-token-at-all-xxxx/cabinet'), [404, 'not_found']);
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const bad = await call('POST', '/api/teacher/staff', { name: '', login: 'x', role: 'teacher' });
    assert.deepEqual([bad.status, bad.data.code, bad.data.field], [400, 'bad_request', 'name'], 'поле с ошибкой — как раньше');
    assert.equal(typeof bad.data.error, 'string', 'текст для человека остаётся');
    const ok = await call('GET', '/api/teacher/groups');
    assert.equal(ok.status, 200); assert.ok(!('code' in ok.data), 'в успешных ответах кода нет');
  } finally { server.close(); }
});

test('старая сборка приложения из магазина: сервер просит обновиться (426), сайт и свежие сборки работают', async () => {
  const { call, server } = await startServer();
  process.env.APP_MIN_IOS = '1.4.0';
  try {
    const ver = (platform, version) => call('GET', '/api/time', undefined, { 'x-app-platform': platform, 'x-app-version': version });
    const old = await ver('ios', '1.3.9');
    assert.deepEqual([old.status, old.data.code, old.data.minVersion], [426, 'app_update_required', '1.4.0']);
    assert.equal((await ver('iOS', '1.4.0')).status, 200);
    assert.equal((await ver('ios', '1.10.0')).status, 200, 'версии сравниваются числами: 1.10 новее 1.4');
    assert.equal((await ver('android', '1.0.0')).status, 200, 'для Android порог не задан');
    assert.equal((await call('GET', '/api/time')).status, 200, 'сайт версию не присылает');
    delete process.env.APP_MIN_IOS;
    assert.equal((await ver('ios', '1.3.9')).status, 200, 'порог не задан — пускаем всех');
  } finally { delete process.env.APP_MIN_IOS; server.close(); }
});

test('LMS или приложение на другом адресе: сервер отвечает только адресам из списка и никогда не принимает от них cookie', async () => {
  const { server } = await startServer();
  process.env.CORS_ORIGINS = 'https://lms.example, capacitor://localhost';
  try {
    const url = baseOf(server) + '/api/teacher/groups';
    const pre = await fetch(url, { method: 'OPTIONS', headers: { origin: 'capacitor://localhost', 'access-control-request-method': 'GET', 'access-control-request-headers': 'authorization,x-app-version' } });
    assert.equal(pre.status, 204);
    assert.equal(pre.headers.get('access-control-allow-origin'), 'capacitor://localhost');
    assert.match(pre.headers.get('access-control-allow-headers'), /authorization/);
    assert.match(pre.headers.get('access-control-allow-methods'), /DELETE/);
    const real = await fetch(url, { headers: { origin: 'https://lms.example' } });
    assert.equal(real.status, 401, 'сам запрос обрабатывается как обычно');
    assert.equal(real.headers.get('access-control-allow-origin'), 'https://lms.example');
    assert.match(real.headers.get('vary') || '', /Origin/, 'кеш не отдаст ответ для одного адреса другому');
    assert.equal(real.headers.get('access-control-allow-credentials'), null, 'cookie с другого адреса не принимаются — только ключ устройства');
    const alien = await fetch(url, { method: 'OPTIONS', headers: { origin: 'https://evil.example', 'access-control-request-method': 'GET' } });
    assert.equal(alien.headers.get('access-control-allow-origin'), null, 'чужому адресу — ничего');
    delete process.env.CORS_ORIGINS;
    assert.equal((await fetch(url, { headers: { origin: 'https://lms.example' } })).headers.get('access-control-allow-origin'), null, 'список не задан — как раньше, только свой сайт');
  } finally { delete process.env.CORS_ORIGINS; server.close(); }
});

// ───────── Договор с приложением (docs/APP-API.md): сборка из магазина живёт на телефонах годами и читает эти поля.
// Поля можно ДОБАВЛЯТЬ. Убрать, переименовать или сменить тип — нельзя: нужен новый адрес /api/app/v2/…
const CABINET_V1 = {
  student: { name: 'string', firstName: 'string', group: 'string', mode: 'string', schedule: [{ d: 'number', t: 'string' }], goal: 'string' },
  house: { stage: 'number', of: 'number', lessonsDone: 'number', lessonsTotal: 'number' },
  income: { now: 'number', rungs: [{ title: 'string', when: 'string' }], asOf: 'string', source: 'string' },
  next: { at: 'number', lessonId: 'string', name: 'string', title: 'string', path: 'string', live: 'boolean' },
  lessons: [{ lessonId: 'string', name: 'string', title: 'string', date: 'number', live: 'boolean', test: 'string', repeat: 'string', recording: ['string'], homework: { total: 'number', done: 'number', task: 'string' }, cheat: 'string' }],
  progress: { passed: 'number', lessons: 'number', passPercent: 'number', repeat: [] },
};
// чего из договора нет в ответе: список «путь: ждали → пришло»
function broken(got, want, path = '') {
  if (typeof want === 'string') return typeof got === want ? [] : [`${path}: ждали ${want}, пришло ${got === null ? 'null' : typeof got}`];
  if (Array.isArray(want)) return !Array.isArray(got) ? [`${path}: ждали список`] : want.length && got.length ? broken(got[0], want[0], path + '[]') : [];
  if (!got || typeof got !== 'object') return [`${path}: ждали объект`];
  return Object.keys(want).flatMap((k) => broken(got[k], want[k], path ? path + '.' + k : k));
}

test('договор с приложением: поля кабинета ученика и входа не пропадают и не меняют тип', async () => {
  const { call, server } = await startServer();
  try {
    const { link } = await setup(call);
    const s = (await call('POST', '/api/app/v1/auth/student', { link: link.token }, { cookie: '' })).data;
    assert.deepEqual(broken(s, { token: 'string', expiresAt: 'number', student: { id: 'string', name: 'string' } }), []);
    const cab = (await call('GET', '/api/app/v1/me/cabinet', undefined, app(s.token))).data;
    assert.deepEqual(broken(cab, CABINET_V1), [], 'Сборки приложения из магазинов читают эти поля. Верните поле (добавлять новые можно) или сделайте /api/app/v2 — docs/APP-API.md');
    const u = (await call('POST', '/api/app/v1/auth/staff', { password: 'secret' }, { cookie: '' })).data;
    assert.deepEqual(broken(u, { token: 'string', expiresAt: 'number', user: { id: 'string', role: 'string', name: 'string' } }), []);
  } finally { server.close(); }
});
