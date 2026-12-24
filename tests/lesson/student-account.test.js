// Аккаунт ученика (21.12, Кирилл: «пусть они регистрируются через lms, а уже статусы оплат и так далее только по коду,
// чтобы они аккаунт могли активировать»; «чтобы у учеников все презентации и материалы были открыты»).
// Сценарий: docs/SCENARIOS.md «Ученик регистрируется и активирует аккаунт кодом из CRM»
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import { getDb } from '../../server/db.js';
import * as staff from '../../server/services/staff.js';
import * as crm from '../../server/services/crm-events.js';
import * as groups from '../../server/services/groups.js';

const ev = (id, type, code, extra = {}) => ({ id, type, at: '2026-12-21T10:00:00Z', code, name: 'Ученик', phone: null, status: 'paid', reason: null, ...extra });

test('нынешний ученик: регистрация, код CRM, старый код переносит прогресс; блокировка закрывает кабинет; все презентации открыты', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Группа А', position: 'js/14', students: 'Асанова Алина' })).data;
    const st = g.students[0];
    await call('POST', '/api/teacher/logout');
    await crm.apply('students', 'student.sale', ev(1001, 'student.sale', 'Ab3xZ9'));

    const bad = await call('POST', '/api/account/register', { name: 'Асанова Алина', login: 'не логин', password: '12345678' });
    assert.equal(bad.status, 400);
    assert.equal(bad.data.field, 'login');
    for (const x of ['ab', 'a'.repeat(33), 'alina@mail.com', 'алина']) assert.equal((await call('POST', '/api/account/register', { login: x, password: '12345678' })).status, 400, 'неверный логин: ' + x);
    const { a } = (await call('POST', '/api/account/register', { name: 'Асанова Алина', login: 'Alina.K_1', password: 'secret-123' })).data;
    assert.equal((await call('POST', '/api/account/register', { name: 'Кто-то', login: 'alina.k_1', password: 'secret-123' })).status, 409, 'один логин — один аккаунт (без учёта больших букв)');
    assert.equal((await call('POST', '/api/account/state', { a })).data.step, 'code');
    // регистр кода важен (ТЗ §2)
    assert.equal((await call('POST', '/api/account/activate', { a, code: 'AB3XZ9' })).status, 400);
    const s1 = (await call('POST', '/api/account/activate', { a, code: 'Ab3xZ9' })).data;
    assert.equal(s1.step, 'group', 'без старого кода — ждёт группу');
    const s2 = (await call('POST', '/api/account/activate', { a, oldCode: st.pin, device: 'dev-1' })).data;
    assert.equal(s2.step, 'ready');
    const k = s2.k;
    assert.equal(k, (await (await getDb()).get('SELECT report_token FROM students WHERE id = ?', [st.id])).report_token, 'кабинет той же записи: прогресс сохранён');
    assert.ok((await (await getDb()).get('SELECT 1 AS x FROM student_devices WHERE student_id = ? AND device = ?', [st.id, 'dev-1'])), 'устройство запомнено для урока');
    // вход по логину и паролю (23.12, Кирилл: «Пусть будет не почта а просто логин пароль»)
    assert.equal((await call('POST', '/api/account/login', { login: 'alina.k_1', password: 'wrong-pass' })).status, 401);
    const a2 = (await call('POST', '/api/account/login', { login: ' ALINA.k_1 ', password: 'secret-123' })).data.a;
    assert.equal((await call('POST', '/api/account/state', { a: a2 })).data.k, k);
    // тот же код CRM на другой аккаунт не переносится
    const other = (await call('POST', '/api/account/register', { name: 'Другой Ученик', login: 'drugoi', password: 'secret-123' })).data.a;
    assert.equal((await call('POST', '/api/account/activate', { a: other, code: 'Ab3xZ9' })).status, 400);

    // все презентации программы открыты: у непройденного урока — ссылка «сам» без группы
    const cab = (await call('GET', `/api/me/${k}/cabinet`)).data;
    const lesson = cab.blocks.flatMap((b) => b.lessons).find((l) => !l.done);
    assert.ok(lesson?.path?.includes('/open/'), 'у непройденного урока есть ссылка');
    const open = await fetch(`http://localhost:${server.address().port}${lesson.path}`, { redirect: 'manual' });
    assert.equal(open.status, 302);
    const code = new URL(open.headers.get('location'), 'http://x').searchParams.get('live');
    const room = await (await getDb()).get('SELECT group_id, status FROM live_rooms WHERE code = ?', [code]);
    assert.deepEqual([room.group_id, room.status], [null, 'closed'], 'не трансляция группы: посещаемость не затронута');

    // блокировка CRM закрывает кабинет, разблокировка открывает; прогресс цел
    await crm.apply('students', 'student.sale.blocked', ev(1002, 'student.sale.blocked', 'Ab3xZ9', { status: 'blocked', reason: 'payment_overdue' }));
    const blocked = await call('GET', `/api/me/${k}/cabinet`);
    assert.equal(blocked.status, 403);
    assert.match(blocked.data.error, /просрочена оплата/);
    assert.equal((await call('POST', '/api/account/state', { a: a2 })).data.step, 'blocked');
    await crm.apply('students', 'student.unblocked', ev(1003, 'student.unblocked', 'Ab3xZ9'));
    assert.equal((await call('GET', `/api/me/${k}/cabinet`)).status, 200);
  } finally { server.close(); }
});

test('новый ученик: менеджер ставит в группу; сброс пароля по ссылке от менеджера; учитель этого не может', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Группа Б', position: 'js/14', students: 'Бекова Айжан' })).data;
    await call('POST', '/api/teacher/logout');
    await crm.apply('students', 'student.prepayment', ev(2001, 'student.prepayment', 'Nw7Kp4', { status: 'prepayment' }));
    const { a } = (await call('POST', '/api/account/register', { name: 'Новый Тимур', login: 'timur', password: 'secret-123' })).data;
    assert.equal((await call('POST', '/api/account/activate', { a, code: 'Nw7Kp4' })).data.step, 'group');

    const t = await staff.create({ name: 'Учитель', login: 'acc-t', role: 'teacher' });
    await call('POST', '/api/teacher/login', { login: 'acc-t', password: t.password });
    assert.equal((await call('GET', '/api/manager/accounts/waiting')).status, 403);
    await call('POST', '/api/teacher/logout');

    const m = await staff.create({ name: 'Менеджер', login: 'acc-m', role: 'manager' });
    await call('POST', '/api/teacher/login', { login: 'acc-m', password: m.password });
    const list = (await call('GET', '/api/manager/accounts/waiting')).data.list;
    const acc = list.find((x) => x.code === 'Nw7Kp4');
    assert.equal(acc.stage, 'prepayment');
    const placed = (await call('POST', `/api/manager/accounts/${acc.id}/place`, { groupId: g.id })).data;
    assert.ok(placed.studentId);
    const card = (await call('GET', `/api/manager/students/${placed.studentId}`)).data;
    assert.deepEqual([card.account.login, card.account.code, card.account.stage], ['timur', 'Nw7Kp4', 'prepayment']);
    const { path } = (await call('POST', `/api/manager/accounts/${acc.id}/reset`)).data;
    await call('POST', '/api/teacher/logout');

    assert.equal((await call('POST', '/api/account/state', { a })).data.step, 'ready', 'после группы кабинет открыт');
    const reset = new URL(path, 'http://x').searchParams.get('reset');
    const a2 = (await call('POST', '/api/account/reset', { reset, password: 'new-pass-1' })).data.a;
    assert.equal((await call('POST', '/api/account/state', { a })).status, 401, 'старый вход закрыт после смены пароля');
    assert.equal((await call('POST', '/api/account/state', { a: a2 })).data.step, 'ready');
    assert.equal((await call('POST', '/api/account/reset', { reset, password: 'new-pass-2' })).status, 410, 'ссылка одноразовая');
    assert.equal((await call('POST', '/api/account/login', { login: 'timur', password: 'new-pass-1' })).status, 200);
  } finally { server.close(); }
});

// 22.12 (ночной проход): нынешний ученик активировал аккаунт без прежнего кода (кода под рукой нет) — попал в «Ждут группу».
// Менеджер ставит его в его же группу: аккаунт связывается с тем, кто там уже есть под этим именем (прогресс сохраняется), второго не заводим.
// Ученик с этим именем уже связан с другим аккаунтом — понятный отказ, группа не меняется
test('менеджер ставит в группу, где ученик уже есть под этим именем: аккаунт связывается с ним, второго нет', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Группа В', position: 'js/14', students: 'Старова Алина\nПетров Данияр' })).data;
    await call('POST', '/api/teacher/logout');
    const alina = g.students.find((x) => x.fullName === 'Старова Алина');
    await crm.apply('students', 'student.sale', ev(3001, 'student.sale', 'Ol9Qd4'));
    await crm.apply('students', 'student.sale', ev(3002, 'student.sale', 'Dv2Wx5'));
    const one = (await call('POST', '/api/account/register', { name: 'старова алина', login: 'alina', password: 'secret-123' })).data.a;
    assert.equal((await call('POST', '/api/account/activate', { a: one, code: 'Ol9Qd4' })).data.step, 'group');
    const two = (await call('POST', '/api/account/register', { name: 'Старова Алина', login: 'alina2', password: 'secret-123' })).data.a;
    assert.equal((await call('POST', '/api/account/activate', { a: two, code: 'Dv2Wx5' })).data.step, 'group');

    const m = await staff.create({ name: 'Менеджер', login: 'acc-m3', role: 'manager' });
    await call('POST', '/api/teacher/login', { login: 'acc-m3', password: m.password });
    const list = (await call('GET', '/api/manager/accounts/waiting')).data.list;
    const r1 = await call('POST', `/api/manager/accounts/${list.find((x) => x.code === 'Ol9Qd4').id}/place`, { groupId: g.id });
    assert.equal(r1.status, 200);
    assert.equal(r1.data.studentId, alina.id, 'связан с той же Алиной: прогресс её');
    const r2 = await call('POST', `/api/manager/accounts/${list.find((x) => x.code === 'Dv2Wx5').id}/place`, { groupId: g.id });
    assert.equal(r2.status, 409);
    assert.match(r2.data.error, /уже есть «Старова Алина» со своим аккаунтом/);
    assert.equal((await groups.get(g.id)).students.length, 2, 'второй Алины в группе нет');
  } finally { server.close(); }
});

// 22.12, Кирилл: «фио же с crm должно прилетать, зачем его при регистрации давать? Оно при активации добавится».
// Регистрация: только логин и пароль (с 23.12; было: почта). Имя приходит из CRM при активации. В CRM только имя без фамилии (по ТЗ name — «отображаемое имя»,
// в примере «Асель»): один шаг «Фамилия и имя», имя из CRM уже вписано. Прежний код ученика: имя из его записи в группе
test('регистрация без ФИО: имя из CRM при активации; без фамилии в CRM — один шаг «Фамилия и имя»; прежний код — имя из группы', async () => {
  const { call, server } = await startServer();
  try {
    await crm.apply('students', 'student.sale', ev(4001, 'student.sale', 'Fn4Ln5', { name: 'Тимуров Бек' }));
    const a1 = (await call('POST', '/api/account/register', { login: 'bek', password: 'secret-123' })).data.a;
    assert.ok(a1, 'регистрация без имени проходит');
    assert.equal((await call('POST', '/api/account/state', { a: a1 })).data.step, 'code');
    const s1 = (await call('POST', '/api/account/activate', { a: a1, code: 'Fn4Ln5' })).data;
    assert.deepEqual([s1.step, s1.name], ['group', 'Тимуров Бек'], 'фамилия и имя из CRM');

    await crm.apply('students', 'student.sale', ev(4002, 'student.sale', 'On1Nm2', { name: 'Асель' }));
    const a2 = (await call('POST', '/api/account/register', { login: 'asel', password: 'secret-123' })).data.a;
    const s2 = (await call('POST', '/api/account/activate', { a: a2, code: 'On1Nm2' })).data;
    assert.deepEqual([s2.step, s2.crmName], ['name', 'Асель'], 'в CRM только имя: спросить фамилию, имя из CRM подставить');
    assert.equal((await call('POST', '/api/account/activate', { a: a2, name: 'Асель' })).status, 400, 'одного имени мало');
    const s3 = (await call('POST', '/api/account/activate', { a: a2, name: 'иванова асель' })).data;
    assert.deepEqual([s3.step, s3.name], ['group', 'Иванова Асель']);

    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Группа Г', position: 'js/14', students: 'Садыкова Нурай' })).data;
    await call('POST', '/api/teacher/logout');
    await crm.apply('students', 'student.sale', ev(4003, 'student.sale', 'Pr7Gr8', { name: 'Нурай' }));
    const a3 = (await call('POST', '/api/account/register', { login: 'nurai', password: 'secret-123' })).data.a;
    const s4 = (await call('POST', '/api/account/activate', { a: a3, code: 'Pr7Gr8', oldCode: g.students[0].pin })).data;
    assert.deepEqual([s4.step, s4.name], ['ready', 'Садыкова Нурай'], 'прежний код: имя из записи в группе, фамилию не спрашиваем');
  } finally { server.close(); }
});

// 23.12, Кирилл: «у менеджеров что бы ученики именно с crm были с кодами и отдельно без кодов. Чтобы писали насчёт кода
// и код менеджер отправлял для активации» — новая база, всех учеников пересаживают на LMS
test('менеджер видит учеников CRM с кодами (кто ещё не зарегистрировался) и аккаунты без кода; учителю нельзя', async () => {
  const { call, server } = await startServer();
  try {
    await crm.apply('students', 'student.sale', ev(5001, 'student.sale', 'Cd4Ef5', { name: 'Айбек', phone: '+996 555 12-34-56' }));
    await crm.apply('students', 'student.prepayment', ev(5002, 'student.prepayment', 'Gh6Jk7', { name: 'Мээрим', status: 'prepayment' }));
    const a1 = (await call('POST', '/api/account/register', { login: 'aibek', password: 'secret-123' })).data.a;
    await call('POST', '/api/account/activate', { a: a1, code: 'Cd4Ef5', lastName: 'Осмонов' });
    await call('POST', '/api/account/register', { login: 'bez.koda', password: 'secret-123' });
    // 24.12, Кирилл: «список учеников именно с активацией из crm типо оплачено или нет. Если не оплачивает то активация сбрасывается»
    await crm.apply('students', 'student.sale.blocked', ev(5003, 'student.sale.blocked', 'Zx8Cv9', { name: 'Бек', status: 'blocked', reason: 'payment_overdue' }));

    const t = await staff.create({ name: 'Учитель', login: 'codes-t', role: 'teacher' });
    await call('POST', '/api/teacher/login', { login: 'codes-t', password: t.password });
    assert.equal((await call('GET', '/api/manager/accounts/codes')).status, 403);
    await call('POST', '/api/teacher/logout');

    const m = await staff.create({ name: 'Менеджер', login: 'codes-m', role: 'manager' });
    await call('POST', '/api/teacher/login', { login: 'codes-m', password: m.password });
    const d = (await call('GET', '/api/manager/accounts/codes')).data;
    const aib = d.crm.find((x) => x.code === 'Cd4Ef5'), meer = d.crm.find((x) => x.code === 'Gh6Jk7');
    assert.deepEqual([aib.name, aib.phone, aib.login, aib.stage], ['Айбек', '996555123456', 'aibek', 'paid'], 'код активирован: видно, чей логин');
    assert.deepEqual([meer.login, meer.stage], [null, 'prepayment'], 'ещё не зарегистрировался: код надо отправить');
    const bek = d.crm.find((x) => x.code === 'Zx8Cv9');
    assert.deepEqual([bek.blocked, bek.reason, aib.blocked, aib.reason], [true, 'просрочена оплата', false, null], 'не оплатил: менеджер видит, что доступ закрыт и почему');
    const noCode = d.noCode.map((x) => x.login); // в базе могут быть аккаунты соседних тестов этого файла
    assert.ok(noCode.includes('bez.koda') && !noCode.includes('aibek'), 'зарегистрировался без кода: ждёт код от менеджера; активировавший — нет');
  } finally { server.close(); }
});
