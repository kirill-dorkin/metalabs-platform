// Вход ученика в кабинет без личной ссылки (24.11, docs/UX.md §5ю, docs/SCENARIOS.md «Вход ученика в кабинет»):
// 1) устройство, с которого ученик уже вводил код на уроке, узнаётся само; 2) на новом устройстве — фамилия и код ученика.
// Код один на группу и короткий (6 цифр), поэтому отдельно проверяется подбор: по фамилии, по устройству, по адресу и общий предохранитель.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import { getDb } from '../../server/db.js';
import * as enter from '../../server/services/enter.js';

const DAY = 864e5;
let n = 0;
async function setup(call, students = 'Асанова Алина\nБеков Тимур') {
  await call('POST', '/api/teacher/login', { password: 'secret' });
  const g = (await call('POST', '/api/teacher/groups', { title: 'Вход-' + (++n) + '-' + Math.random().toString(36).slice(2, 6), position: 'js/14', students })).data;
  const code = (await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id })).data.code;
  await call('POST', '/api/teacher/logout');
  return { g, code, st: Object.fromEntries(g.students.map((s) => [s.lastName, s])) };
}
const anon = { cookie: '' };
// Адрес /api/enter/code закрыт 27.12; проверка кода осталась внутри (accounts.activate), её и проверяем
const byCode = (body) => enter.byCode(body, '127.0.0.1').then((data) => ({ status: 200, data }), (e) => ({ status: e.status, data: { error: e.message, field: e.field } }));

test('свой телефон: ученик вводил код на уроке — страница входа узнаёт устройство и открывает его кабинет без ссылки', async () => {
  const { call, server } = await startServer();
  try {
    const { g, code, st } = await setup(call);
    // на уроке: код ученика один раз, устройство запомнено
    assert.equal((await call('POST', `/api/live/${code}/beat`, { device: 'phone-alina', pin: st['Асанова'].pin, visible: true })).data.name, 'Асанова Алина');
    const r = await call('POST', '/api/enter/device', { device: 'phone-alina' }, anon);
    assert.equal(r.status, 200);
    assert.equal(r.data.who.length, 1, 'устройство знакомо: один ученик');
    const me = r.data.who[0];
    assert.deepEqual({ name: me.name, firstName: me.firstName, group: me.group }, { name: 'Асанова Алина', firstName: 'Алина', group: g.title });
    const c = await call('GET', `/api/me/${me.k}/cabinet`, undefined, anon);
    assert.equal(c.status, 200); assert.equal(c.data.student.name, 'Асанова Алина', 'ключ из ответа открывает кабинет этого ученика');
    // чужое или новое устройство ничего не узнаёт — и ничьих имён не получает
    assert.deepEqual((await call('POST', '/api/enter/device', { device: 'phone-stranger' }, anon)).data, { who: [] });
    assert.deepEqual((await call('POST', '/api/enter/device', {}, anon)).data, { who: [] });
  } finally { server.close(); }
});

test('ноутбук дома: фамилия и код ученика открывают кабинет; устройство запомнено — на уроке код больше не спросят', async () => {
  const { call, server } = await startServer();
  try {
    const { code, st } = await setup(call, 'Асанова Алина\nБеков Тимур\nСемёнов Пётр');
    const r = await byCode({ lastName: 'Беков', code: st['Беков'].pin, device: 'laptop-timur' });
    assert.equal(r.status, 200);
    assert.equal(r.data.name, 'Беков Тимур'); assert.equal(r.data.firstName, 'Тимур');
    assert.equal((await call('GET', `/api/me/${r.data.k}/cabinet`, undefined, anon)).data.student.name, 'Беков Тимур');
    assert.deepEqual((await call('GET', `/api/live/${code}/who?device=laptop-timur`)).data.me, { name: 'Беков Тимур' }, 'на уроке это устройство уже знакомо');
    assert.equal((await call('POST', '/api/enter/device', { device: 'laptop-timur' }, anon)).data.who[0].name, 'Беков Тимур', 'и страница входа его узнаёт');
    // как пишут люди: регистр, лишние пробелы, фамилия вместе с именем, «е» вместо «ё», код с пробелом
    const pin = st['Семёнов'].pin;
    for (const lastName of ['семенов', '  СЕМЁНОВ ', 'Семенов Петр']) {
      const x = await byCode({ lastName, code: pin.slice(0, 3) + ' ' + pin.slice(3) });
      assert.equal(x.status, 200, `«${lastName}» — тот же ученик`); assert.equal(x.data.name, 'Семёнов Пётр');
    }
  } finally { server.close(); }
});

test('неверная фамилия или неверный код: отказ один и тот же — по ответу не понять, что именно не подошло', async () => {
  const { call, server } = await startServer();
  try {
    const { st } = await setup(call);
    const wrong = st['Асанова'].pin === '000000' ? '000001' : '000000';
    const a = await byCode({ lastName: 'Асанова', code: wrong, device: 'd1' });       // фамилия есть, код не тот
    const b = await byCode({ lastName: 'Нетакова', code: st['Асанова'].pin, device: 'd2' }); // код есть, фамилия не та
    const c = await byCode({ lastName: 'Асанова', code: st['Беков'].pin, device: 'd3' });     // код одноклассника
    for (const r of [a, b, c]) { assert.equal(r.status, 401); assert.equal(r.data.field, 'code'); assert.equal(r.data.k, undefined); }
    assert.equal(a.data.error, b.data.error); assert.equal(a.data.error, c.data.error);
    // опечатки в форме — не попытки входа: подсказка у своего поля, счётчик подбора не растёт
    for (let i = 0; i < 12; i++) assert.equal((await byCode({ lastName: 'Беков', code: '12345', device: 'd4' })).data.field, 'code', 'в коде 6 цифр');
    assert.equal((await byCode({ lastName: 'Беков', code: st['Беков'].pin, device: 'd4' })).status, 200, 'после опечаток в форме вход открыт');
  } finally { server.close(); }
});

test('ученик в архиве не входит ни по коду, ни по знакомому устройству; сёстры на одном телефоне видят обе фамилии', async () => {
  const { call, server } = await startServer();
  try {
    const a = await setup(call, 'Асанова Алина\nБеков Тимур'), b = await setup(call, 'Асанова Айжан\nКим Виктор');
    // один телефон на двоих: каждая вводила свой код на уроке своей группы
    await call('POST', `/api/live/${a.code}/beat`, { device: 'family-phone', pin: a.st['Асанова'].pin, visible: true });
    await call('POST', `/api/live/${b.code}/beat`, { device: 'family-phone', pin: b.st['Асанова'].pin, visible: true });
    const who = (await call('POST', '/api/enter/device', { device: 'family-phone' }, anon)).data.who;
    assert.deepEqual(who.map((x) => x.name).sort(), ['Асанова Айжан', 'Асанова Алина']);
    assert.notEqual(who[0].k, who[1].k, 'у каждой свой кабинет');
    // одна фамилия, разные коды: код решает, чей кабинет
    assert.equal((await byCode({ lastName: 'Асанова', code: b.st['Асанова'].pin })).data.name, 'Асанова Айжан');
    // ученика убрали в архив
    await (await getDb()).run('UPDATE students SET archived = 1 WHERE id = ?', [a.st['Асанова'].id]);
    assert.deepEqual((await call('POST', '/api/enter/device', { device: 'family-phone' }, anon)).data.who.map((x) => x.name), ['Асанова Айжан']);
    assert.equal((await byCode({ lastName: 'Асанова', code: a.st['Асанова'].pin })).status, 401);
  } finally { server.close(); }
});

test('телефон потерян: преподаватель выдал новую ссылку — старое устройство не узнаётся ни на входе, ни на уроке; ученик входит по фамилии и коду', async () => {
  const { call, server } = await startServer();
  try {
    const { code, st } = await setup(call);
    const alina = st['Асанова'];
    await call('POST', `/api/live/${code}/beat`, { device: 'lost-phone', pin: alina.pin, visible: true });
    const old = (await call('POST', '/api/enter/device', { device: 'lost-phone' }, anon)).data.who[0].k;
    // преподаватель: «Новая ссылка (старая перестанет работать)»
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const fresh = (await call('POST', `/api/teacher/students/${alina.id}/report-link`, { renew: true })).data.token;
    await call('POST', '/api/teacher/logout');
    assert.notEqual(fresh, old);
    assert.equal((await call('GET', `/api/me/${old}/cabinet`, undefined, anon)).status, 404, 'старый ключ кабинет не открывает');
    assert.deepEqual((await call('POST', '/api/enter/device', { device: 'lost-phone' }, anon)).data, { who: [] }, 'потерянный телефон страница входа больше не узнаёт');
    assert.equal((await call('GET', `/api/live/${code}/who?device=lost-phone`)).data.me, null, 'и на уроке он снова спросит код');
    // сам ученик на новом телефоне: фамилия и код — ключ уже новый, ссылку пересылать не нужно
    const r = await byCode({ lastName: 'Асанова', code: alina.pin, device: 'new-phone' });
    assert.equal(r.data.k, fresh);
    // одноклассника это не задело; обычное «показать ссылку» устройств не забывает
    await call('POST', `/api/live/${code}/beat`, { device: 'bek-phone', pin: st['Беков'].pin, visible: true });
    await call('POST', '/api/teacher/login', { password: 'secret' });
    await call('POST', `/api/teacher/students/${st['Беков'].id}/report-link`, {});
    await call('POST', '/api/teacher/logout');
    assert.equal((await call('POST', '/api/enter/device', { device: 'bek-phone' }, anon)).data.who[0].name, 'Беков Тимур');
  } finally { server.close(); }
});

// дальше время сдвинуто вперёд (у каждого теста своё окно): счётчики подбора общие на весь файл
test('подбор кода к одной фамилии: пять неверных — вход по ней закрыт на 15 минут даже с верным кодом и с другого устройства', async () => {
  const { call, server } = await startServer();
  try {
    const { st } = await setup(call);
    const t0 = Date.now() + 10 * DAY, pin = st['Асанова'].pin; // своё окно времени: счётчики других тестов не мешают
    const bad = (i) => String((Number(pin) + 1 + i) % 1e6).padStart(6, '0');
    for (let i = 0; i < enter.TRIES.name; i++) {
      await assert.rejects(enter.byCode({ lastName: 'Асанова', code: bad(i), device: 'dev-' + i }, '10.0.0.' + i, t0 + i), (e) => e.status === 401, 'попытка ' + (i + 1));
    }
    await assert.rejects(enter.byCode({ lastName: 'асанова', code: pin, device: 'dev-own' }, '10.9.9.9', t0 + 60_000), (e) => e.status === 429, 'закрыто: и с верным кодом, и с другого устройства и адреса');
    assert.equal((await enter.byCode({ lastName: 'Беков', code: st['Беков'].pin, device: 'dev-bek' }, '10.9.9.9', t0 + 60_000)).name, 'Беков Тимур', 'одноклассник входит');
    assert.equal((await enter.byCode({ lastName: 'Асанова', code: pin, device: 'dev-own' }, '10.9.9.9', t0 + enter.WINDOW + 1000)).name, 'Асанова Алина', 'через 15 минут вход открыт');
    // верный вход сбрасывает счёт неверных: четыре опечатки сегодня не складываются с четырьмя завтра
    const t1 = t0 + DAY;
    for (let i = 0; i < 4; i++) await assert.rejects(enter.byCode({ lastName: 'Асанова', code: bad(i), device: 'dev-own' }, '10.9.9.9', t1 + i), (e) => e.status === 401);
    await enter.byCode({ lastName: 'Асанова', code: pin, device: 'dev-own' }, '10.9.9.9', t1 + 10);
    for (let i = 0; i < 4; i++) await assert.rejects(enter.byCode({ lastName: 'Асанова', code: bad(i), device: 'dev-own' }, '10.9.9.9', t1 + 20 + i), (e) => e.status === 401, 'после верного входа счёт начат заново');
  } finally { server.close(); }
});

test('подбор по разным фамилиям: адрес закрывается после 30 неверных, а общий предохранитель — после 60 по всей школе', async () => {
  const { call, server } = await startServer();
  try {
    const { st } = await setup(call);
    const ok = (ip, device, now) => enter.byCode({ lastName: 'Беков', code: st['Беков'].pin, device }, ip, now);
    // один адрес перебирает фамилии и устройства
    const t0 = Date.now() + 20 * DAY;
    for (let i = 0; i < enter.TRIES.ip; i++) await assert.rejects(enter.byCode({ lastName: 'Фамилия' + 'абвгдежзик'[i % 10] + 'лмнопрстуф'[Math.floor(i / 10)], code: '111111', device: 'x-' + i }, '85.1.1.1', t0 + i), (e) => e.status === 401);
    await assert.rejects(ok('85.1.1.1', 'bek-1', t0 + 100), (e) => e.status === 429, 'с этого адреса вход закрыт');
    assert.equal((await ok('85.2.2.2', 'bek-1', t0 + 100)).name, 'Беков Тимур', 'с другого адреса ученик входит');
    // много адресов сразу: общий счёт неверных по школе
    const t1 = Date.now() + 30 * DAY;
    for (let i = 0; i < enter.TRIES.all; i++) await assert.rejects(enter.byCode({ lastName: 'Чужой' + 'абвгдежзик'[i % 10] + 'лмнопрстуф'[Math.floor(i / 10) % 10], code: '222222', device: 'y-' + i }, '91.0.' + Math.floor(i / 200) + '.' + (i % 200), t1 + i), (e) => e.status === 401);
    await assert.rejects(ok('77.7.7.7', 'bek-2', t1 + 1000), (e) => e.status === 429 && /личн/i.test(e.message), 'вход по коду временно закрыт для всех, ученику сказано про личную ссылку');
    assert.equal((await call('POST', '/api/enter/device', { device: 'bek-1' }, anon)).data.who[0]?.name, 'Беков Тимур', 'знакомое устройство при этом входит');
    assert.equal((await ok('77.7.7.7', 'bek-2', t1 + enter.ALL_WINDOW + 1000)).name, 'Беков Тимур', 'через час вход по коду открыт');
  } finally { server.close(); }
});

// Общий экран входа (docs/UX.md §5я): одного кода хватает; фамилию спрашивают, только когда код совпал у двух учеников
const fresh = async () => (await getDb()).run("DELETE FROM rate_limits WHERE key LIKE 'enter:%'"); // счётчики подбора общие на весь файл
test('только код: шесть цифр открывают кабинет; неверный код считается попыткой подбора; устройство запомнено', async () => {
  const { call, server } = await startServer();
  try {
    await fresh();
    const { st } = await setup(call, 'Асанова Алина\nБеков Тимур');
    const pin = st['Беков'].pin;
    const r = await byCode({ code: pin, device: 'only-code-1' });
    assert.equal(r.status, 200);
    assert.equal(r.data.name, 'Беков Тимур');
    assert.equal((await call('GET', `/api/me/${r.data.k}/cabinet`, undefined, anon)).status, 200, 'ключ открывает кабинет');
    assert.equal((await call('POST', '/api/enter/device', { device: 'only-code-1' }, anon)).data.who[0].name, 'Беков Тимур', 'устройство запомнено');
    const taken = new Set((await (await getDb()).all('SELECT pin FROM students')).map((x) => x.pin));
    let wrong = 100000; while (taken.has(String(wrong))) wrong++;
    const bad = await byCode({ code: String(wrong), device: 'only-code-2' });
    assert.deepEqual([bad.status, bad.data.field], [401, 'code']);
    assert.match(bad.data.error, /^Код не подошёл/);
    for (let i = 1; i < enter.TRIES.device; i++) await byCode({ code: String(wrong), device: 'only-code-2' });
    assert.equal((await byCode({ code: pin, device: 'only-code-2' })).status, 429, 'с устройства после неверных попыток не входит и верный код');
  } finally { server.close(); }
});

test('только код, а он совпал у двух учеников из разных групп: никого не впускаем, просим фамилию; с фамилией входит свой', async () => {
  const { call, server } = await startServer();
  try {
    await fresh();
    const a = await setup(call, 'Асанова Алина'), b = await setup(call, 'Беков Тимур');
    const pin = a.st['Асанова'].pin;
    await (await getDb()).run('UPDATE students SET pin = ? WHERE id = ?', [pin, b.st['Беков'].id]);
    const r = await byCode({ code: pin, device: 'twin-1' });
    assert.deepEqual([r.status, r.data.field, r.data.k], [409, 'lastName', undefined]);
    const ok = await byCode({ code: pin, lastName: 'беков', device: 'twin-1' });
    assert.deepEqual([ok.status, ok.data.name], [200, 'Беков Тимур']);
  } finally { server.close(); }
});

// 02.12 (Кирилл: «нужен код ученика для меня сделай для тестов. Что бы я мог заходить и смотреть как всё у ученика вылядит.
// Пусть код будет 000000 тестового профиля для меня»; docs/UX.md §5з45): пункт «Тестовый ученик» в меню профиля преподавателя
// Позже в тот же день: «Тестовые ученики тоже нужны для проверки работы батлов»: в группе четверо с кодами 000000–000003,
// за каждого можно войти по коду и сыграть батл между ними
test('тестовые ученики преподавателя: своя группа из четверых, коды 000000–000003 открывают их кабинеты, батл между ними идёт; повтор ничего не создаёт и возвращает коды', async () => {
  const { call, server } = await startServer();
  try {
    assert.equal((await call('POST', '/api/teacher/test-student')).status, 401, 'без входа преподавателя нельзя');
    assert.equal((await call('POST', '/api/teacher/login', { password: 'secret' })).status, 200);
    // группа с таким же названием и настоящим учеником (кто-то завёл её сам): её не трогаем, код её ученика не меняем
    const real = (await call('POST', '/api/teacher/groups', { title: 'Тестовая группа', students: 'Асанова Алина' })).data;
    assert.equal((await call('POST', '/api/teacher/test-student')).status, 409, 'название занято настоящей группой: отказ, а не чужая группа');
    assert.equal((await call('GET', '/api/teacher/groups')).data.find((x) => x.id === real.id).students[0].pin, real.students[0].pin, 'код настоящего ученика прежний');
    assert.equal((await call('PATCH', '/api/teacher/groups/' + real.id, { title: 'Пробная группа учителя' })).status, 200);
    const t = (await call('POST', '/api/teacher/test-student')).data;
    assert.deepEqual([t.code, t.group, t.name, t.created], ['000000', 'Тестовая группа', 'Тестов Ученик', true]);
    assert.equal(t.path, '/me/?k=' + t.token);
    const g = (await call('GET', '/api/teacher/groups')).data.find((x) => x.title === 'Тестовая группа');
    assert.equal(g.students.length, 4, 'в группе четверо: есть с кем играть, и рейтингу недели хватает участников');
    for (const [body, url] of [[{ code: '000000', device: 'x1' }, '/api/enter/code'], [{ code: '000000', device: 'x1' }, '/api/app/v1/auth/student']]) {
      const x = await call('POST', url, body, anon); // 27.12: шесть цифр снаружи ничего не открывают
      assert.ok(x.status >= 400 && x.status < 500 && !x.data?.k && !x.data?.token, url + ' ' + x.status);
    }
    assert.ok(t.students.every((x) => /^\/me\/\?k=/.test(x.path)) && new Set(t.students.map((x) => x.path)).size === 4, 'у каждого своя ссылка');
    assert.deepEqual(t.students.map(({ name, code }) => ({ name, code })), [{ name: 'Тестов Ученик', code: '000000' }, { name: 'Тестова Соседка', code: '000001' }, { name: 'Тестов Третий', code: '000002' }, { name: 'Тестова Четвёртая', code: '000003' }], 'ответ называет всех четверых и их коды');
    const me = g.students.find((s) => s.pin === '000000');
    assert.equal(me.fullName, 'Тестов Ученик');
    // с телефона: только код, без фамилии
    const e = (await byCode({ code: '000000', device: 'test-phone-1' })).data;
    assert.equal(e.k, t.token, 'код 000000 открывает кабинет тестового ученика');
    // у группы есть пройденные уроки: батлы открыты, соперник есть
    const b = (await call('GET', `/api/me/${t.token}/battles`)).data;
    assert.deepEqual([b.open, b.opponents.length], [true, 3]);
    // батл между тестовыми учениками: за соперника входим его кодом, вызов у него виден
    const k2 = (await byCode({ code: '000001', device: 'test-phone-b' })).data.k;
    assert.notEqual(k2, t.token, 'код 000001 открывает другого ученика');
    const rival = g.students.find((s) => s.pin === '000001');
    assert.equal(rival.fullName, 'Тестова Соседка');
    const duel = await call('POST', `/api/me/${t.token}/battles`, { opponent: rival.id });
    assert.equal(duel.status, 200, JSON.stringify(duel.data));
    assert.deepEqual((await call('GET', `/api/me/${k2}/battles/incoming`)).data.map((d) => [d.id, d.opponent.name]), [[duel.data.id, 'Ученик Т.']], 'у соперника вызов от первого тестового ученика');
    for (const code of ['000002', '000003']) assert.equal((await byCode({ code, device: 'test-phone-' + code })).status, 200, 'вход кодом ' + code);
    // повторное нажатие: та же группа и тот же ученик
    const again = (await call('POST', '/api/teacher/test-student')).data;
    assert.deepEqual([again.created, again.token], [false, t.token]);
    assert.equal((await call('GET', '/api/teacher/groups')).data.filter((x) => x.title === 'Тестовая группа').length, 1);
    // код сменили кнопкой «Выдать новый код»: пункт меню возвращает 000000
    const st = (await call('PATCH', '/api/teacher/students/' + me.id, { newCode: true })).data;
    if (st.pin !== '000000') assert.equal((await byCode({ code: '000000', device: 'test-phone-2' })).status, 401, 'старый код не работает');
    await call('POST', '/api/teacher/test-student');
    assert.equal((await byCode({ code: '000000', device: 'test-phone-3' })).data.k, t.token);
    // код 000000 получает только сам тестовый ученик: если его убрали из группы, он добавляется заново, код соседки не меняется
    const other = g.students.find((s) => s.id !== me.id);
    await call('PATCH', '/api/teacher/students/' + me.id, { archived: true, leftReason: 'other', leftNote: 'проверка' });
    const back = (await call('POST', '/api/teacher/test-student')).data;
    const g2 = (await call('GET', '/api/teacher/groups')).data.find((x) => x.title === 'Тестовая группа');
    assert.equal(g2.students.find((s) => s.id === other.id).pin, other.pin, 'код другого ученика группы не тронут');
    assert.equal(g2.students.filter((s) => s.pin === '000000').length, 1);
    assert.notEqual(back.token, t.token, 'новый тестовый ученик, а не чужой');
  } finally {
    await server.close();
  }
});
