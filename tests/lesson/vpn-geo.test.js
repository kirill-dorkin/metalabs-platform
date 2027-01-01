// 14.11 (урок): ученик в классе с включённым VPN отметился «онлайн». VPN подменяет адрес, но не часовой пояс телефона
// и не его местоположение: 1) распознаём VPN (Бишкек по часам, запрос «из Германии») — ученику «выключите VPN», преподавателю пометка;
// 2) «Я в классе» — местоположение телефона рядом с ноутбуком преподавателя → «в классе». Координаты ученика не храним.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import { getDb } from '../../server/db.js';
import { looksVpn, nearClass } from '../../server/services/attendance.js';

const SCHOOL = '77.88.1.10', VPN = '185.220.1.5';
const CLASS = { lat: 42.8746, lon: 74.5698 };
const shift = (m) => ({ lat: CLASS.lat + m / 111_000, lon: CLASS.lon }); // m метров к северу

test('правила: VPN по часовому поясу и стране; «рядом с классом» с учётом погрешности', () => {
  assert.equal(looksVpn('Asia/Bishkek', 'DE'), true);
  assert.equal(looksVpn('Asia/Bishkek', 'KG'), false);
  assert.equal(looksVpn('Europe/Berlin', 'DE'), false, 'живёт не по Бишкеку — не судим');
  assert.equal(looksVpn('Asia/Bishkek', ''), false, 'страна неизвестна (локально) — не судим');
  assert.equal(nearClass(60, 30, 20), true);
  assert.equal(nearClass(400, 30, 20), false);
  assert.equal(nearClass(200, 90, 60), true, 'в здании погрешность большая — порог шире');
  assert.equal(nearClass(50, 2000, 20), false, 'слишком грубое местоположение не засчитываем');
});

test('ученик с VPN: пометка, «выключите VPN»; «Я в классе» местоположением — далеко нет, рядом да', async () => {
  const { call, server } = await startServer();
  const base = `http://localhost:${server.address().port}`;
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Группа VPN-гео', students: '', position: 'js/21' })).data;
    const code = (await call('POST', `/api/live/create`, { lesson: 'js/21', group: g.id })).data.code;
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } }, { 'x-real-ip': SCHOOL });
    const beat = (body, ip, country) => call('POST', `/api/live/${code}/beat`, { visible: true, ...body }, { 'x-real-ip': ip, ...(country ? { 'x-vercel-ip-country': country } : {}) });

    // 1) VPN: часы Бишкека, запрос «из Германии»; место класса ещё неизвестно — местоположение не спрашиваем
    let b = (await beat({ device: 'v1', name: 'Асанова Алина', tz: 'Asia/Bishkek' }, VPN, 'DE')).data;
    assert.equal(b.place, 'online'); assert.equal(b.vpn, true); assert.equal(b.askPlace, false);
    const one = (await beat({ device: 'k1', name: 'Беков Тимур', tz: 'Asia/Bishkek' }, SCHOOL, 'KG')).data;
    assert.equal(one.place, 'class'); assert.equal(one.vpn, false, 'в Wi-Fi класса — не VPN');
    let m = (await call('GET', `/api/teacher/lessons/js/21/attendance?group=${g.id}`)).data[0];
    let a = m.students.find((s) => s.name === 'Асанова Алина');
    assert.equal(a.vpn, true); assert.ok(a.evidence.includes('через VPN')); assert.equal(m.placeKnown, false);

    // 2) место класса — только преподаватель; ученику после этого предлагается «Где вы?»
    assert.equal((await fetch(`${base}/api/live/${code}/place`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...CLASS, acc: 25 }) })).status, 401);
    assert.equal((await call('POST', `/api/live/${code}/place`, { ...CLASS, acc: 25 })).data.ok, true);
    b = (await beat({ device: 'v1', name: 'Асанова Алина', tz: 'Asia/Bishkek' }, VPN, 'DE')).data;
    assert.equal(b.askPlace, true);

    // далеко (1 км) — не «в классе», расстояние видно преподавателю; координаты не сохраняются
    let r = (await call('POST', `/api/live/${code}/locate`, { device: 'v1', name: 'Асанова Алина', ...shift(1000), acc: 20 })).data;
    assert.equal(r.inClass, false); assert.ok(r.distance > 900 && r.distance < 1100);
    // рядом (60 м) — «в классе»
    r = (await call('POST', `/api/live/${code}/locate`, { device: 'v1', name: 'Асанова Алина', ...shift(60), acc: 30 })).data;
    assert.equal(r.inClass, true);
    m = (await call('GET', `/api/teacher/lessons/js/21/attendance?group=${g.id}`)).data[0];
    a = m.students.find((s) => s.name === 'Асанова Алина');
    assert.equal(a.place, 'class'); assert.equal(a.way, 'geo');
    assert.ok(a.evidence.some((e) => /местоположение .*~6\d м/.test(e)), a.evidence.join(' | '));
    assert.ok(!a.flags.includes('net'), 'местоположение — не «спорно»');
    assert.equal(m.placeKnown, true); assert.equal(m.totals.inClass, 2);
    const row = await (await getDb()).get("SELECT * FROM attendance WHERE full_name = 'Асанова Алина'");
    assert.ok(!JSON.stringify(row).includes('42.87'), 'координат ученика в базе нет');
    b = (await beat({ device: 'v1', name: 'Асанова Алина', tz: 'Asia/Bishkek' }, VPN, 'DE')).data;
    assert.equal(b.place, 'class'); assert.equal(b.askPlace, false, 'отмечен — больше не спрашиваем');

    // 02.01: окно обещает «выключите VPN, отметка поправится сама», а журнал считал большинство сигналов: 40 минут с VPN и 30 без него это «онлайн»
    for (let i = 0; i < 3; i++) await beat({ device: 'v2', name: 'Осмонов Данияр', tz: 'Asia/Bishkek' }, VPN, 'DE');
    await beat({ device: 'v2', name: 'Осмонов Данияр', tz: 'Asia/Bishkek' }, SCHOOL, 'KG');
    a = (await call('GET', `/api/teacher/lessons/js/21/attendance?group=${g.id}`)).data[0].students.find((s) => s.name === 'Осмонов Данияр');
    assert.equal(a.place, 'class', 'журнал говорит то же, что плашка');

    // мусор вместо координат — понятная ошибка
    assert.equal((await call('POST', `/api/live/${code}/locate`, { device: 'v1', name: 'Асанова Алина', lat: 'x', lon: 1, acc: 1 })).status, 400);
  } finally { server.close(); }
});

test('ученик, который учится онлайн (по списку группы), местоположение не спрашиваем', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Группа онлайн-ученик', students: 'Иванова Дарина', position: 'js/21' })).data;
    const st = g.students[0];
    await call('PATCH', `/api/teacher/students/${st.id}`, { mode: 'online' });
    const code = (await call('POST', `/api/live/create`, { lesson: 'js/21', group: g.id })).data.code;
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } }, { 'x-real-ip': SCHOOL });
    await call('POST', `/api/live/${code}/place`, { ...CLASS, acc: 25 });
    const b = (await call('POST', `/api/live/${code}/beat`, { device: 'd', pin: st.pin, visible: true, tz: 'Asia/Bishkek' }, { 'x-real-ip': '95.1.2.3', 'x-vercel-ip-country': 'KG' })).data;
    assert.equal(b.place, 'online');
    const away = (await call('POST', `/api/live/${code}/beat`, { device: 'd', visible: true, tz: 'Asia/Bishkek' }, { 'x-real-ip': VPN, 'x-vercel-ip-country': 'DE' })).data;
    assert.equal(away.vpn, false, 'и выключить VPN, чтобы попасть «в класс», не просим (02.01)');
    const mode = (await call('GET', `/api/teacher/groups/${g.id}`)).data.group.students[0].mode;
    if (mode === 'online') assert.equal(b.askPlace, false); else assert.fail('режим «онлайн» не сохранился: ' + mode);
  } finally { server.close(); }
});
