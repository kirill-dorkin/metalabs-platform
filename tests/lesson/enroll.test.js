// Анкета ученика по WhatsApp (запрос преподавателя 15.11): личная ссылка → ученик сам вписывает данные → сразу в группе, с кодом,
// телефон привязан. Сценарии — как на самом деле: группа без списка, трансляция уже идёт, часть класса анкету ещё не заполнила.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import { normalizePhone, parseBirth, checkEnroll } from '../../web/app/validate.js';
import { parseInvites } from '../../server/services/enroll.js';

const NOW = new Date('2026-11-15T12:00:00Z');
const OK = { lastName: 'Курманов', firstName: 'Дөөлөтбек', middleName: 'Асанович', mode: 'class', birth: '01.02.2005', phone: '+996 704 932 742', consent: true, aim: 'job', chose: ['program'] };
const tokenOf = (list, name) => list.find((i) => i.name === name).token;

test('правила анкеты: номера, даты, ФИО, родитель — ошибки и предупреждения', () => {
  // номера: разные записи → цифры с кодом страны
  for (const [raw, want] of [['+996 555 123 456', '996555123456'], ['0555123456', '996555123456'], ['555 123 456', '996555123456'], ['+996 0555 123 456', '996555123456'],
    ['+7 925 799-61-80', '79257996180'], ['8 925 799 61 80', '79257996180'], ['+44 7352 180119', '447352180119']]) assert.equal(normalizePhone(raw).digits, want, raw);
  for (const bad of ['', '12345', '+996 155 123 456', '+996 555 123 4567', 'нет', '+996 555 000 000', '+996 555 123 456 789']) assert.ok(normalizePhone(bad).error, 'ошибка: ' + bad);
  // даты
  assert.deepEqual(parseBirth('5.3.2009', NOW), { iso: '2009-03-05', age: 17 });
  assert.equal(parseBirth('2009-03-05', NOW).iso, '2009-03-05');
  for (const bad of ['31.02.2009', '01.13.2009', '01.01.2030', '01.01.2023', '2009', 'вчера']) assert.ok(parseBirth(bad, NOW).error, 'ошибка: ' + bad);
  // ФИО: регистр, латиница-двойник, «уулу», мусор, совпадение фамилии и имени
  const v = checkEnroll({ ...OK, lastName: 'курманбек УУЛУ', firstName: 'дөөлөтбек' }, { now: NOW });
  assert.deepEqual(v.errors, {}); assert.equal(v.value.lastName, 'Курманбек уулу'); assert.equal(v.value.firstName, 'Дөөлөтбек');
  assert.equal(checkEnroll({ ...OK, lastName: 'Aсанова' }, { now: NOW }).value.lastName, 'Асанова', 'латинская A → русская');
  assert.ok(checkEnroll({ ...OK, lastName: 'Фамилия' }, { now: NOW }).errors.lastName);
  assert.ok(checkEnroll({ ...OK, lastName: 'Курманов1' }, { now: NOW }).errors.lastName);
  assert.ok(checkEnroll({ ...OK, lastName: 'Дөөлөтбек' }, { now: NOW }).errors.lastName, 'фамилия = имя');
  assert.ok(checkEnroll({ ...OK, mode: '' }, { now: NOW }).errors.mode);
  // отчество обязательно (15.11), кроме фамилии вида «… уулу» / «… кызы»
  assert.ok(checkEnroll({ ...OK, middleName: '' }, { now: NOW }).errors.middleName, 'без отчества — нельзя');
  assert.equal(checkEnroll({ ...OK, lastName: 'Курманбек уулу', middleName: '' }, { now: NOW }).errors.middleName, undefined, '«уулу» — отчество уже в фамилии');
  assert.ok(checkEnroll({ ...OK, consent: false }, { now: NOW }).errors.consent);
  // перепутал фамилию и имя: фамилия — это имя из контактов преподавателя → предупреждение, не ошибка
  const sw = checkEnroll({ ...OK, lastName: 'Даулет', firstName: 'Курманов' }, { hint: 'Даулет', now: NOW });
  assert.deepEqual(sw.errors, {}); assert.ok(sw.warnings.lastName);
  assert.ok(checkEnroll({ ...OK, lastName: 'Алина', firstName: 'Асанова' }, { now: NOW }).warnings.lastName, 'фамилия в поле имени');
  // младше 18: нужен родитель; номер родителя не равен своему; «нет своего WhatsApp» — только младше 18
  const kid = { ...OK, birth: '05.03.2010' };
  const k1 = checkEnroll(kid, { now: NOW });
  assert.ok(k1.minor && k1.errors.parentName && k1.errors.parentPhone);
  assert.ok(checkEnroll({ ...kid, parentName: 'Мээрим', parentPhone: kid.phone }, { now: NOW }).errors.parentPhone, 'тот же номер');
  const k2 = checkEnroll({ ...kid, noPhone: true, parentName: 'Мээрим', parentPhone: '0999 16 68 38' }, { now: NOW });
  assert.deepEqual(k2.errors, {}); assert.equal(k2.value.phone, undefined); assert.equal(k2.value.parentPhone, '996999166838');
  assert.ok(checkEnroll({ ...OK, noPhone: true }, { now: NOW }).errors.phone, 'взрослому без номера нельзя');
  assert.ok(checkEnroll({ ...OK, birth: '01.01.1960' }, { now: NOW }).warnings.birth, '66 лет — проверить год');
});

test('список для рассылки: строки из контактов и таблиц', () => {
  assert.deepEqual(parseInvites('Даулет ML 14 группа;+996704932742\n14,Билал,0509 208 079\n\nМарат +7 925 799-61-80'),
    [{ name: 'Даулет', phone: '996704932742' }, { name: 'Билал', phone: '996509208079' }, { name: 'Марат', phone: '79257996180' }]);
  assert.throws(() => parseInvites('Даулет\nБилал 0509208079'), /строка 1: нет номера/);
  assert.throws(() => parseInvites('Даулет +996 155 123 456'), /строка 1/);
  assert.throws(() => parseInvites('+996704932742'), /нет имени/);
});

test('сценарий: урок группы без списка идёт, один ученик заполняет анкету с телефона — остальные не застревают на «введите код»', async () => {
  const { call, server } = await startServer();
  const base = `http://localhost:${server.address().port}`;
  const pub = async (method, path, body) => { const r = await fetch(base + path, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined }); return { status: r.status, data: await r.json() }; };
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: '15 группа', students: '', position: 'js/14' })).data;
    // трансляция уже идёт; двое отмечаются, вписав фамилию и имя (списка ещё нет)
    const code = (await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id })).data.code;
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } });
    assert.equal((await pub('POST', `/api/live/${code}/beat`, { device: 'phone-d', name: 'Курманов Дөөлөтбек', visible: true })).status, 200);
    assert.equal((await pub('POST', `/api/live/${code}/beat`, { device: 'phone-z', name: 'Асанова Зулайка', visible: true })).status, 200);

    // преподаватель вставляет номера из контактов
    const created = (await call('POST', `/api/teacher/groups/${g.id}/invites`, { list: 'Даулет ML 14 группа +996 704 932 742\nЗулайка +996 995 016 116\nБилал 0509 208 079' })).data;
    assert.equal(created.added, 3);
    assert.equal((await call('POST', `/api/teacher/groups/${g.id}/invites`, { list: 'Даулет +996704932742' })).data.skipped, 1, 'повторно не добавляется');
    const tD = tokenOf(created.invites, 'Даулет');
    assert.match(tD, /^[A-Za-z0-9_-]{22}$/);
    await call('POST', `/api/teacher/invites/${tD}/sent`, { what: 'send' });

    // ученик открывает ссылку с телефона: видит группу и своё имя из контактов, но не список группы
    const o = await pub('GET', `/api/anketa/${tD}`);
    assert.equal(o.status, 200);
    assert.equal(o.data.group, '15 группа'); assert.equal(o.data.hint, 'Даулет'); assert.equal(o.data.done, false);
    const raw = JSON.stringify(o.data);
    for (const bad of ['Зулайка', '995016116', '509208079', 'Асанова']) assert.ok(!raw.includes(bad), 'чужого не видно: ' + bad);

    // ошибки — по полям, сервер проверяет сам (браузеру не доверяем)
    const e1 = await pub('POST', `/api/anketa/${tD}`, { lastName: 'К', firstName: '', birth: '31.02.2005', phone: '123', device: 'phone-d' });
    assert.equal(e1.status, 400);
    for (const f of ['lastName', 'firstName', 'mode', 'birth', 'phone', 'consent']) assert.ok(e1.data.errors[f], 'ошибка поля ' + f);
    // перепутал фамилию и имя → просим подтвердить; подтвердил другое (поменял местами) — принято
    const w = await pub('POST', `/api/anketa/${tD}`, { ...OK, lastName: 'Даулет', firstName: 'Курманов', device: 'phone-d' });
    assert.equal(w.status, 409); assert.equal(w.data.needConfirm, true); assert.ok(w.data.warnings.lastName);
    const d = await pub('POST', `/api/anketa/${tD}`, { ...OK, lastName: ' курманов ', device: 'phone-d' });
    assert.equal(d.status, 200);
    assert.equal(d.data.done, true); assert.equal(d.data.fullName, 'Курманов Дөөлөтбек Асанович'); assert.match(d.data.pin, /^\d{6}$/);
    assert.match(d.data.cabinet, /^\/me\/\?k=[A-Za-z0-9_-]{16,}$/, '23.11: после анкеты — ссылка на кабинет ученика');

    // ученик в группе — с номером и датой рождения; в кабинете анкета «заполнил»
    const full = (await call('GET', `/api/teacher/groups/${g.id}/students`)).data;
    assert.equal(full.count, 1);
    const st = full.students[0];
    assert.equal(st.phone, '996704932742'); assert.equal(st.birthDate, '2005-02-01'); assert.equal(st.pin, d.data.pin); assert.equal(st.devices, 1, 'телефон привязан');
    const inv = (await call('GET', `/api/teacher/groups/${g.id}/invites`)).data;
    assert.equal(inv.find((i) => i.token === tD).student.fullName, 'Курманов Дөөлөтбек Асанович');
    assert.ok(inv.find((i) => i.token === tD).openedAt && inv.find((i) => i.token === tD).sentAt);

    // урок идёт дальше: его телефон узнаётся без кода; остальные (анкету ещё не заполнили) — код ученика или «Я гость»
    // (16.11, Кирилл: имени вместо кода больше нет — вписывали что попало, и ученики из списка оставались «не был»)
    const who = (await pub('GET', `/api/live/${code}/who?device=phone-d`)).data;
    assert.equal(who.me.name, 'Курманов Дөөлөтбек Асанович');
    assert.equal(who.group.needCode, true, 'в группе со списком — код или гость');
    assert.equal((await pub('POST', `/api/live/${code}/beat`, { device: 'phone-d', visible: true })).status, 200);
    assert.equal((await pub('POST', `/api/live/${code}/beat`, { device: 'phone-z', name: 'Асанова Зулайка', visible: true })).status, 401, 'имени вместо кода нет');
    const zg = await pub('POST', `/api/live/${code}/guest`, { device: 'phone-z', name: 'Асанова Зулайка' });
    assert.equal(zg.status, 200, 'без анкеты — гостем: ' + JSON.stringify(zg.data)); assert.equal(zg.data.anketa, true);
    assert.equal((await pub('POST', `/api/live/${code}/beat`, { device: 'phone-z', visible: true })).data.guest, true);
    // посещаемость: Курманов — одна строка, за учеником (утренняя по имени и новая по телефону не раздвоились)
    const att = (await call('GET', `/api/live/${code}/attendance`)).data;
    const rows = att.students.filter((s) => /Курманов/.test(s.name));
    assert.equal(rows.length, 1, JSON.stringify(att.students.map((s) => s.name)));

    // правка по той же ссылке: код тот же, фамилия новая
    const fix = await pub('POST', `/api/anketa/${tD}`, { ...OK, lastName: 'Курманбек уулу', device: 'phone-d' });
    assert.equal(fix.status, 200); assert.equal(fix.data.pin, d.data.pin); assert.equal(fix.data.fullName, 'Курманбек уулу Дөөлөтбек Асанович');
    assert.equal((await call('GET', `/api/teacher/groups/${g.id}/students`)).data.count, 1, 'не создан второй ученик');

    // вторая анкета с теми же фамилией и именем — нельзя
    const tZ = tokenOf(created.invites, 'Зулайка');
    const clash = await pub('POST', `/api/anketa/${tZ}`, { ...OK, lastName: 'Курманбек уулу', phone: '+996 995 016 116', device: 'phone-z' });
    assert.equal(clash.status, 409); assert.match(clash.data.error, /уже есть ученик/);

    // Зулайке нет 18: нужен родитель; своего WhatsApp нет — номер, на который пришло, был мамин
    const z1 = await pub('POST', `/api/anketa/${tZ}`, { lastName: 'Асанова', firstName: 'Зулайка', middleName: 'Бакытовна', mode: 'online', birth: '10.10.2010', noPhone: true, parentName: 'Мээрим', parentPhone: '+996 995 016 116', consent: true, aim: 'job', chose: ['program'], device: 'phone-z' });
    assert.equal(z1.status, 200, JSON.stringify(z1.data));
    const zst = (await call('GET', `/api/teacher/groups/${g.id}/students`)).data.students.find((s) => s.firstName === 'Зулайка');
    assert.equal(zst.phone, ''); assert.equal(zst.parentPhone, '996995016116'); assert.equal(zst.mode, 'online');
    // анкета заполнена на том же телефоне — урок, где она была гостем, теперь её
    const att2 = (await call('GET', `/api/live/${code}/attendance`)).data;
    assert.ok(att2.students.some((s) => /Асанова Зулайка/.test(s.name) && s.status === 'present'), JSON.stringify(att2.students));
    assert.equal(att2.guests, 0);

    // CSV для преподавателя — с номерами; Билал ещё не заполнил
    const csv = (await call('GET', `/api/teacher/groups/${g.id}/anketa.csv`)).data;
    assert.match(csv, /Курманбек уулу Дөөлөтбек/); assert.match(csv, /\+996 704 932 742/); assert.match(csv, /Билал/);

    // Билал перестал ходить — преподаватель убирает ссылку: анкеты закончились → снова только по коду
    const tB = tokenOf(created.invites, 'Билал');
    assert.equal((await call('DELETE', `/api/teacher/invites/${tB}`)).status, 200);
    assert.equal((await pub('GET', `/api/anketa/${tB}`)).status, 410);
    // (кэш группы на 30 секунд — сигнал «новое устройство» берёт свежую группу через who)
    const who2 = (await pub('GET', `/api/live/${code}/who?device=phone-x`)).data;
    assert.equal(who2.group.needCode, true, 'все заполнили — нужен код');
  } finally { server.close(); }
});

test('анкета: ученик уже был в списке — та же запись и код; убранный из группы не возвращается сам; объединение групп; чужие ссылки', async () => {
  const { call, server } = await startServer();
  const base = `http://localhost:${server.address().port}`;
  const pub = async (method, path, body) => { const r = await fetch(base + path, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined }); return { status: r.status, data: await r.json() }; };
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    // ученик внесён списком раньше — анкета дополняет его запись (не создаёт второго)
    const g = (await call('POST', '/api/teacher/groups', { title: '16 группа', students: 'Курманов Дөөлөтбек', position: 'js/14' })).data;
    const before = g.students[0];
    const list = (await call('POST', `/api/teacher/groups/${g.id}/invites`, { list: 'Даулет +996704932742' })).data.invites;
    const r = await pub('POST', `/api/anketa/${list[0].token}`, { ...OK, device: 'dev-1' });
    assert.equal(r.status, 200);
    assert.equal(r.data.pin, before.pin, 'код прежний');
    const after = (await call('GET', `/api/teacher/groups/${g.id}/students`)).data;
    assert.equal(after.count, 1); assert.equal(after.students[0].id, before.id); assert.equal(after.students[0].phone, '996704932742');

    // преподаватель убрал ученика — правка по ссылке не возвращает его в группу
    await call('PATCH', `/api/teacher/students/${before.id}`, { archived: true, leftReason: 'time' });
    assert.equal((await pub('POST', `/api/anketa/${list[0].token}`, { ...OK, device: 'dev-1' })).status, 410);

    // объединение: ссылка группы 14, а 14 влили в 15 — ученик попадает в 15
    const g14 = (await call('POST', '/api/teacher/groups', { title: 'Группа 14 (объединение)', students: 'Иванов Пётр', position: 'js/14' })).data;
    const g15 = (await call('POST', '/api/teacher/groups', { title: 'Группа 15 (объединение)', students: 'Петров Иван', position: 'js/14' })).data;
    const inv14 = (await call('POST', `/api/teacher/groups/${g14.id}/invites`, { list: 'Асель +996 550 655 850' })).data.invites[0];
    assert.equal((await call('POST', `/api/teacher/groups/${g15.id}/merge`, { from: g14.id })).status, 200);
    assert.equal((await pub('GET', `/api/anketa/${inv14.token}`)).data.group, 'Группа 15 (объединение)');
    const a = await pub('POST', `/api/anketa/${inv14.token}`, { ...OK, lastName: 'Асанова', firstName: 'Асель', phone: '+996 550 655 850', device: 'dev-a' });
    assert.equal(a.status, 200);
    assert.ok((await call('GET', `/api/teacher/groups/${g15.id}/students`)).data.students.some((s) => s.fullName === 'Асанова Асель Асанович'));

    // чужие и подобранные ссылки; кабинет — только с входом
    assert.equal((await pub('GET', '/api/anketa/AAAAAAAAAAAAAAAAAAAAAA')).status, 404);
    assert.equal((await pub('GET', '/api/anketa/short')).status, 404);
    assert.equal((await fetch(`${base}/api/teacher/groups/${g.id}/invites`)).status, 401);
    assert.equal((await fetch(`${base}/api/teacher/groups/${g.id}/anketa.csv`)).status, 401);
  } finally { server.close(); }
});

// 28.11 (известная проблема с 24.11): анкета писала ученика, ссылку анкеты и телефон по очереди без транзакции — сбой посередине
// оставлял ученика в группе без привязанной анкеты. Теперь — целиком или никак
test('анкета: сбой базы посередине — ученик не появился, анкету можно отправить ещё раз', async () => {
  const { call, server } = await startServer();
  const base = `http://localhost:${server.address().port}`;
  const pub = async (method, path, body) => { const r = await fetch(base + path, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined }); return { status: r.status, data: await r.json() }; };
  try {
    const { getDb } = await import('../../server/db.js');
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Анкета целиком', students: '', position: 'js/14' })).data;
    const tok = (await call('POST', `/api/teacher/groups/${g.id}/invites`, { list: 'Даулет +996 704 932 742' })).data.invites[0].token;
    const db = await getDb(), run = db.run;
    db.run = async (sql, p) => { if (/^UPDATE enroll_invites SET student_id/.test(sql)) throw new Error('сбой базы'); return run(sql, p); };
    try { assert.equal((await pub('POST', `/api/anketa/${tok}`, { ...OK, device: 'dev-x' })).status, 500); } finally { db.run = run; }
    assert.equal((await db.get('SELECT COUNT(*) AS n FROM students WHERE group_id = ?', [g.id])).n, 0, 'ученик не записан наполовину');
    assert.equal((await pub('POST', `/api/anketa/${tok}`, { ...OK, device: 'dev-x' })).status, 200, 'повторная отправка проходит');
    assert.equal((await db.get('SELECT COUNT(*) AS n FROM students WHERE group_id = ?', [g.id])).n, 1);
  } finally { server.close(); }
});

// 02.01: CRM пишет «Айбек Новиков», анкета «Новиков Айбек»: заводилась вторая запись, вход по номеру вёл в пустую первую
test('анкета и CRM: тот же человек одной записью; «Вы в группе» и вход по номеру говорят одно; телефон узнаётся после «Мой кабинет»', async () => {
  const { call, server } = await startServer();
  try {
    const { getDb } = await import('../../server/db.js'), enroll = await import('../../server/services/enroll.js'), accounts = await import('../../server/services/accounts.js');
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const db = await getDb(), g = (await call('POST', '/api/teacher/groups', { title: 'Анкета из CRM', students: 'Айбек Новиков\nДиана Жумабаева', position: 'js/14' })).data;
    const crm = (code, name, phone, st = null) => db.run("INSERT INTO crm_codes (code, name, phone, stage, updated_at, student_id) VALUES (?, ?, ?, 'paid', ?, ?)", [code, name, phone, Date.now(), st]);
    const id = (w) => g.students.find((s) => s.fullName.includes(w)).id;
    await crm('An1', 'Айбек Новиков', '0700100191', id('Новиков')); await crm('An2', 'Диана Жумабаева', '0700100192', id('Жумабаева')); await crm('An3', 'Бермет Ждущая', '0700100193');
    await enroll.create(g.id, 'Айбек 0700100191\nДиана 0555999888\nБермет 0700100193\nАйзада 0555210302');
    const tok = async (n) => (await db.get('SELECT token FROM enroll_invites WHERE group_id = ? AND hint_name = ?', [g.id, n])).token;
    const fill = async (n, last, phone, device) => enroll.submit(await tok(n), { ...OK, lastName: last, firstName: n, phone, confirm: true }, { device });
    const count = async () => Number((await db.get('SELECT COUNT(*) AS n FROM students WHERE group_id = ?', [g.id])).n);

    const a = await fill('Айбек', 'Новиков', '0700100191', 'a-1');
    assert.equal(await count(), 2, 'второй записи того же человека нет');
    assert.equal((await db.get("SELECT s.enrolled_at FROM crm_codes c JOIN students s ON s.id = c.student_id WHERE c.code = 'An1'")).enrolled_at > 0, true, 'анкета легла в запись из CRM');
    assert.equal(a.login, '+996 700 100 191', 'чем входить на другом устройстве');
    // ссылка пришла не на номер Дианы из CRM: её запись чужой анкетой не занять
    await assert.rejects(fill('Диана', 'Жумабаева', '0555999888', 'd-1'), (e) => e.status === 409 && /0000/.test(e.message));
    // есть в CRM, группы не было: после анкеты вход по номеру открывает эту группу
    await fill('Бермет', 'Ждущая', '0700100193', 'b-1');
    const s = await accounts.state((await accounts.login({ login: '0700100193', password: '0000' }, '10.0.0.9')).a);
    assert.equal(s.step, 'ready', JSON.stringify(s));
    // в CRM нет: номером не войти, и анкета этого не обещает
    assert.equal((await fill('Айзада', 'Асанова', '0555210302', 'z-1')).login, '');
    const zt = await tok('Айзада');
    assert.equal((await enroll.open(zt, { device: 'z-1' })).known, true);
    assert.equal((await enroll.open(zt, { device: 'z-2' })).known, false, 'другой телефон ещё не узнаёт');
    await enroll.claim(zt, 'z-2');
    assert.equal((await enroll.open(zt, { device: 'z-2' })).known, true, '«Мой кабинет» нажат');
  } finally { server.close(); }
});
