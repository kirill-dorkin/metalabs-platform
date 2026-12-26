// Иностранные номера (26.12, Кирилл: «Есть ученики, которые учиться из-за рубежа или просто номер использовали иностранный.
// Надо и такие ситуации обрабатывать корректно»). Логин — полный номер с кодом страны; кыргызские местные записи как раньше;
// старые аккаунты с логином 996 + последние 9 цифр входят по-прежнему.
// Сценарий: docs/SCENARIOS.md «Ученик с иностранным номером входит по номеру и 0000»
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { startServer } from './helpers.js';
import { getDb } from '../../server/db.js';
import { hash } from '../../server/services/staff.js';
import * as crm from '../../server/services/crm-events.js';
import { phoneDigits, samePhone } from '../../web/app/validate.js';
import { findStudents } from '../../web/app/find-student.js';

const ev = (id, code, name, phone) => ({ id, type: 'student.sale', at: '2026-12-26T10:00:00Z', code, name, phone, status: 'paid', reason: null });

test('номер в полный вид: кыргызские местные, +, 00, 8 у России', () => {
  assert.equal(phoneDigits('0555 123 456'), '996555123456');
  assert.equal(phoneDigits('555 123 456'), '996555123456');
  assert.equal(phoneDigits('+996 0555 123 456'), '996555123456');
  assert.equal(phoneDigits('+7 916 123-45-67'), '79161234567');
  assert.equal(phoneDigits('8 916 123 45 67'), '79161234567');
  assert.equal(phoneDigits('00998 90 123 45 67'), '998901234567');
  assert.equal(phoneDigits('+1 (415) 555-0134'), '14155550134');
  assert.equal(phoneDigits('asel.k'), null);
  assert.equal(phoneDigits('12345'), null);
  assert.ok(samePhone('79161234567', '9161234567'), 'без кода страны — тот же номер');
  assert.ok(!samePhone('996555123450', '79555123450'), 'последние 9 цифр совпали, страны разные — разные номера');
});

test('вход по иностранному номеру: Россия, Узбекистан, США; свой номер не попадает в чужой кыргызский с теми же 9 цифрами', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    await crm.apply('students', 'student.sale', ev(9801, 'Fo1Ru1', 'Иванова Мария', '+7 916 123-45-67'));
    await crm.apply('students', 'student.sale', ev(9802, 'Fo2Uz2', 'Каримов Алишер', '+998 90 123 45 67'));
    await crm.apply('students', 'student.sale', ev(9803, 'Fo3Us3', 'Смит Джон', '+1 (415) 555-0134'));
    // кыргызский и российский номера с одинаковыми последними 9 цифрами — разные ученики
    await crm.apply('students', 'student.sale', ev(9804, 'Fo4Kg4', 'Асанов Нурлан', '0555 123 450'));
    await crm.apply('students', 'student.sale', ev(9805, 'Fo5Ru5', 'Петров Олег', '+7 955 512-34-50'));

    const login = async (l, password = '0000') => call('POST', '/api/account/login', { login: l, password });
    const loginOf = async (a) => (await call('POST', '/api/account/state', { a })).data.login;

    const ru = await login('+7 916 123 45 67');
    assert.equal(ru.status, 200, JSON.stringify(ru.data));
    assert.equal(await loginOf(ru.data.a), '79161234567', 'логин — полный номер с кодом страны, не 996…');
    assert.equal((await login('89161234567')).status, 200, 'российская запись с 8 — тот же номер');
    assert.equal((await login('9161234567')).status, 200, 'без кода страны — тот же номер, он однозначен');

    const uz = await login('+998901234567');
    assert.equal(uz.status, 200, JSON.stringify(uz.data));
    assert.equal(await loginOf(uz.data.a), '998901234567');
    const us = await login('+1 415 555 0134');
    assert.equal(us.status, 200, JSON.stringify(us.data));
    assert.equal(await loginOf(us.data.a), '14155550134');

    const kg = await login('0555123450');
    assert.equal(kg.status, 200, JSON.stringify(kg.data));
    assert.equal(await loginOf(kg.data.a), '996555123450');
    const ru2 = await login('+79555123450');
    assert.equal(ru2.status, 200, JSON.stringify(ru2.data));
    assert.equal(await loginOf(ru2.data.a), '79555123450', 'свой аккаунт, а не кыргызский с теми же 9 цифрами');
    assert.notEqual(ru2.data.a, kg.data.a);
    // кыргызский ученик задал пароль: российский номер с теми же 9 цифрами его не открывает
    const kgOwn = (await call('POST', '/api/account/password', { a: kg.data.a, password: 'nurlan-2026' })).data.a;
    assert.ok(kgOwn);
    assert.equal((await login('+79555123450', 'nurlan-2026')).status, 401);
    assert.equal((await login('+996 555 123 450', 'nurlan-2026')).status, 200);

    // номера нет в CRM
    assert.equal((await login('+44 20 7946 0958')).status, 401);
  } finally { server.close(); }
});

test('старый аккаунт с логином 996 + 9 цифр иностранного номера входит полным номером; старый кыргызский — как раньше', async () => {
  const { call, server } = await startServer();
  try {
    await crm.apply('students', 'student.sale', ev(9811, 'Ol1Ru1', 'Сидорова Анна', '+7 916 777 88 99'));
    const db = await getDb(), now = Date.now();
    // так их создавал вход до 26.12: '996' + последние 9 цифр
    await db.run('INSERT INTO student_accounts (id, email, name, pass_hash, token, crm_code, pass_default, created_at, last_login_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)',
      [crypto.randomUUID(), '996167778899', 'Сидорова Анна', await hash('anna-2026'), crypto.randomBytes(24).toString('base64url'), 'Ol1Ru1', now, now]);
    const login = async (l, password) => call('POST', '/api/account/login', { login: l, password });
    assert.equal((await login('+7 916 777 88 99', 'anna-2026')).status, 200, 'полный номер находит старый аккаунт');
    assert.equal((await login('89167778899', 'anna-2026')).status, 200);
    assert.equal((await login('+7 916 777 88 99', '0000')).status, 401, 'второй аккаунт с 0000 не создаётся');
    assert.equal((await db.get('SELECT COUNT(*) AS n FROM student_accounts WHERE crm_code = ?', ['Ol1Ru1'])).n, 1);
    // у Кыргызстана другие первые цифры — старый аккаунт российского номера ему не достаётся
    assert.equal((await login('0167 778 899', 'anna-2026')).status, 401);
  } finally { server.close(); }
});

test('родитель с иностранным номером: новый вход и старый аккаунт 996…', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/manager/groups', { title: 'Группа И', position: 'js/14' })).data;
    await crm.apply('students', 'student.sale', ev(9821, 'Pf1Rn1', 'Каримова Лола', '0700 400 500'));
    await crm.apply('students', 'student.sale', ev(9822, 'Pf2Rn2', 'Орлов Иван', '0700 400 600'));
    const ids = {};
    for (const code of ['Pf1Rn1', 'Pf2Rn2']) ids[code] = (await call('POST', `/api/manager/accounts/codes/${code}/place`, { groupId: g.id })).data.studentId;
    const db = await getDb();
    await db.run('UPDATE students SET parent_phone = ? WHERE id = ?', ['+998 93 000 11 22', ids.Pf1Rn1]);
    await db.run('UPDATE students SET parent_phone = ? WHERE id = ?', ['+7 905 111 22 33', ids.Pf2Rn2]);

    const first = await call('POST', '/api/account/login', { login: '+998 93 000 11 22', password: '0000' });
    assert.equal(first.status, 200, JSON.stringify(first.data));
    const p = (await call('POST', '/api/parent/password', { p: first.data.p, password: 'lola-mama-2026' })).data.p;
    const st = (await call('POST', '/api/parent/state', { p })).data;
    assert.equal(st.phone, '998930001122');
    assert.deepEqual(st.children.map((c) => c.name), ['Каримова Лола']);

    // старый аккаунт родителя (до 26.12): phone = 996 + последние 9 цифр
    const now = Date.now();
    await db.run('INSERT INTO parent_accounts (id, phone, pass_hash, token, pass_default, created_at, last_login_at) VALUES (?, ?, ?, ?, 0, ?, ?)',
      [crypto.randomUUID(), '996051112233', await hash('orlov-papa-2026'), crypto.randomBytes(24).toString('base64url'), now, now]);
    const old = await call('POST', '/api/account/login', { login: '+7 905 111-22-33', password: 'orlov-papa-2026' });
    assert.equal(old.status, 200, JSON.stringify(old.data));
    assert.deepEqual((await call('POST', '/api/parent/state', { p: old.data.p })).data.children.map((c) => c.name), ['Орлов Иван']);
  } finally { server.close(); }
});

test('поиск ученика по номеру: местная запись находит полный номер', () => {
  const groups = [{ id: 'g', title: 'Г', students: [{ id: 's1', fullName: 'Асанов Нурлан', phone: '996555123450' }, { id: 's2', fullName: 'Иванова Мария', phone: '79161234567' }] }];
  assert.deepEqual(findStudents(groups, '0555 123').map((x) => x.student.id), ['s1']);
  assert.deepEqual(findStudents(groups, '+7 916').map((x) => x.student.id), ['s2']);
});

test('родитель: при неоднозначном номере вход отказывает, второй аккаунт рядом со старым 996… не создаётся', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/manager/groups', { title: 'Группа Н', position: 'js/14' })).data;
    const codes = ['Nd1Rn1', 'Nd2Rn2', 'Nd3Rn3', 'Nd4Rn4'];
    for (const [i, code] of codes.entries()) await crm.apply('students', 'student.sale', ev(9831 + i, code, ['Алиева Айгуль', 'Бекова Динара', 'Ворошилов Антон', 'Гусейнов Тимур'][i], `0700 40${i} 700`));
    const ids = {};
    for (const code of codes) ids[code] = (await call('POST', `/api/manager/accounts/codes/${code}/place`, { groupId: g.id })).data.studentId;
    const db = await getDb(), now = Date.now();
    const login = (l, password = '0000') => call('POST', '/api/account/login', { login: l, password });
    const parentsOf = async () => (await db.all("SELECT phone FROM parent_accounts WHERE phone LIKE '%052223344' OR phone LIKE '%061112233' ORDER BY phone")).map((r) => r.phone);

    // 1) номер без кода страны подходит к двум разным полным номерам детей — не угадываем, аккаунт не создаётся
    await db.run('UPDATE students SET parent_phone = ? WHERE id = ?', ['+7 905 222 33 44', ids.Nd1Rn1]);
    await db.run('UPDATE students SET parent_phone = ? WHERE id = ?', ['+44 905 222 33 44', ids.Nd2Rn2]);
    assert.equal((await login('9052223344')).status, 401, 'два разных номера под одной записью — отказ');
    assert.deepEqual(await parentsOf(), []);

    // 2) старый аккаунт '996' + 9 цифр, настоящий номер по анкетам не однозначен — 0000 не создаёт второй аккаунт
    await db.run('INSERT INTO parent_accounts (id, phone, pass_hash, token, pass_default, created_at, last_login_at) VALUES (?, ?, ?, ?, 0, ?, ?)',
      [crypto.randomUUID(), '996061112233', await hash('stariy-2026'), crypto.randomBytes(24).toString('base64url'), now, now]);
    await db.run('UPDATE students SET parent_phone = ? WHERE id = ?', ['+7 906 111 22 33', ids.Nd3Rn3]);
    await db.run('UPDATE students SET parent_phone = ? WHERE id = ?', ['+998 06 111 22 33', ids.Nd4Rn4]);
    const r = await login('+7 906 111 22 33');
    assert.equal(r.status, 409, JSON.stringify(r.data));
    assert.match(r.data.error, /уже есть аккаунт/);
    assert.deepEqual(await parentsOf(), ['996061112233'], 'второго аккаунта нет');
  } finally { server.close(); }
});
