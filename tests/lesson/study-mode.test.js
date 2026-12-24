// Формат обучения (24.12, Кирилл: «Надо, что бы можно было менеджеру указывать формат обучения ( онлайн/офлайн/гибрид ).
// Пусть это указывает ученик, а менеджер имеет возможность менять формат.»; «дать ученику выбрать формат самому при первом входе считаю нужным»).
// Сценарий: docs/SCENARIOS.md «Ученик сам выбирает формат обучения»
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import * as crm from '../../server/services/crm-events.js';

const SCHOOL = '77.88.1.10', HOME = '95.1.2.3';
const CLASS = { lat: 42.8746, lon: 74.5698 };
const ev = (id, code, name, extra = {}) => ({ id, type: 'student.sale', at: '2026-12-24T10:00:00Z', code, name, phone: null, status: 'paid', reason: null, ...extra });

test('первый вход: свой пароль, потом один раз формат; дальше формат меняет только менеджер', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/manager/groups', { title: 'Группа Ф', position: 'js/14' })).data;
    await crm.apply('students', 'student.sale', ev(9501, 'Fm1Tl2', 'Осмонова Айжан', { phone: '+996 555 000 333' }));
    assert.equal((await call('POST', '/api/manager/accounts/codes/Fm1Tl2/place', { groupId: g.id })).status, 200);

    const a0 = (await call('POST', '/api/account/login', { login: '0555000333', password: '0000' })).data.a;
    const s1 = (await call('POST', '/api/account/state', { a: a0 })).data;
    assert.equal(s1.step, 'ready', 'урок открыт сразу, формат его не держит');
    assert.equal(s1.newPassword, true);
    assert.equal(s1.chooseMode, true, 'формат ещё никто не указал: кабинет спросит');
    const a = (await call('POST', '/api/account/password', { a: a0, password: 'aizhan-2026' })).data.a;

    assert.equal((await call('POST', '/api/account/mode', { a, mode: '' })).status, 400, 'не выбрал — просим выбрать');
    assert.equal((await call('POST', '/api/account/mode', { a, mode: 'toString' })).status, 400, 'чужое слово не формат');
    assert.equal((await call('POST', '/api/account/mode', { a, mode: 'hybrid' })).status, 200);
    assert.equal((await call('POST', '/api/account/state', { a })).data.chooseMode, false, 'второй раз не спрашивает');
    assert.equal((await call('POST', '/api/account/mode', { a, mode: 'online' })).status, 403, 'передумал — через менеджера');

    const id = (await call('GET', `/api/manager/groups/${g.id}`)).data.students[0].id;
    let card = (await call('GET', `/api/manager/students/${id}`)).data.student;
    assert.equal(card.mode, 'hybrid'); assert.equal(card.modeSet, true);
    assert.equal((await call('PATCH', `/api/manager/students/${id}`, { mode: 'offline' })).status, 400, 'неизвестный формат');
    assert.equal((await call('PATCH', `/api/manager/students/${id}`, { mode: 'online' })).status, 200);
    card = (await call('GET', `/api/manager/students/${id}`)).data.student;
    assert.equal(card.mode, 'online');
  } finally { server.close(); }
});

test('гибрид на уроке: из дома — онлайн без вопроса «где вы» и не «вместо очного»; из сети класса — в классе', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Группа гибрид', students: 'Иванова Дарина\nПетров Олег\nСидоров Нурлан', position: 'js/21' })).data;
    const [d, o, n] = ['Иванова Дарина', 'Петров Олег', 'Сидоров Нурлан'].map((x) => g.students.find((s) => s.fullName === x));
    await call('PATCH', `/api/teacher/students/${d.id}`, { mode: 'hybrid' });
    await call('PATCH', `/api/teacher/students/${o.id}`, { mode: 'hybrid' });
    const code = (await call('POST', '/api/live/create', { lesson: 'js/21', group: g.id })).data.code;
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } }, { 'x-real-ip': SCHOOL });
    await call('POST', `/api/live/${code}/place`, { ...CLASS, acc: 25 });
    const beat = (st, dev, ip) => call('POST', `/api/live/${code}/beat`, { device: dev, pin: st.pin, visible: true, tz: 'Asia/Bishkek' }, { 'x-real-ip': ip, 'x-vercel-ip-country': 'KG' });

    const home = (await beat(d, 'd1', HOME)).data;
    assert.equal(home.place, 'online'); assert.equal(home.askPlace, false, 'гибрид не спрашиваем «где вы»');
    assert.equal((await beat(o, 'o1', SCHOOL)).data.place, 'class', 'гибрид в сети класса — в классе');
    assert.equal((await beat(n, 'n1', HOME)).data.askPlace, true, 'очного из дома по-прежнему спрашиваем');

    const m = (await call('GET', `/api/teacher/lessons/js/21/attendance?group=${g.id}`)).data[0];
    const by = (x) => m.students.find((s) => s.studentId === x.id);
    assert.equal(by(d).mode, 'hybrid'); assert.equal(by(d).place, 'online'); assert.equal(by(d).instead, false);
    assert.equal(by(o).place, 'class');
    assert.equal(by(n).instead, true, 'очный из дома — «онлайн вместо очного»');
    // QR класса ждёт всех, кроме онлайн-учеников: гибрид может прийти
    assert.equal((await call('GET', `/api/live/${code}/checkin-qr`)).data.expected, 3);
  } finally { server.close(); }
});
