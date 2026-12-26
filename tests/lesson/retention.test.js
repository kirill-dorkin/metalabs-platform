// Менеджер (29.11, Кирилл): пробные — записанные из CRM и кто фактически пришёл; перевод ученика между группами; удержание новых
// учеников и оплата учителя (40 000 → 50 000 с 4-го месяца, пока осталось больше половины); отчисление — только с причиной.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import { groupRetention, addMonths, PAY } from '../../server/services/retention.js';
import { getDb } from '../../server/db.js';

const DAY = 864e5;
const START = Date.UTC(2026, 0, 10) - 6 * 3600_000; // 10 января, полночь по Бишкеку
const kid = (id, o = {}) => ({ id, fullName: id, joinedAt: START, from: null, leftAt: null, leftReason: '', movedOutAt: null, ...o });

test('правило оплаты: новые — первый месяц, переведённые из ранних групп не в счёте, заморозка — в пользу учителя', () => {
  assert.equal(addMonths(Date.UTC(2026, 0, 31) - 6 * 3600_000, 1), Date.UTC(2026, 1, 28) - 6 * 3600_000, '31 января + месяц = 28 февраля');
  // 20 записались к старту, ещё 10 дописались за первый месяц; один из ранней группы, один пришёл после первого месяца
  const people = [
    ...Array.from({ length: 20 }, (_, i) => kid('s' + i)),
    ...Array.from({ length: 10 }, (_, i) => kid('d' + i, { joinedAt: START + 20 * DAY })),
    kid('old', { from: { group: 'g14', start: START - 60 * DAY } }),
    kid('late', { joinedAt: addMonths(START, 1) + DAY }),
    kid('oops', { leftAt: START + DAY, leftReason: 'mistake' }),
  ];
  // за 4 месяца: 12 ушли, 2 перевелись в другие группы, 2 заморозили → осталось 14 + 2 из 30 = 53%
  for (let i = 0; i < 12; i++) Object.assign(people[i], { leftAt: START + 50 * DAY, leftReason: 'time' });
  people[12].movedOutAt = START + 60 * DAY; people[13].movedOutAt = START + 60 * DAY;
  Object.assign(people[14], { leftAt: START + 70 * DAY, leftReason: 'freeze' }); Object.assign(people[15], { leftAt: START + 70 * DAY, leftReason: 'freeze' });
  let r = groupRetention(START, people, addMonths(START, 4) + DAY);
  assert.equal(r.cohort, 30, 'новые: 20 + 10');
  assert.deepEqual([r.transferred.map((p) => p.id), r.late.map((p) => p.id)], [['old'], ['late']]);
  assert.equal(r.kept, 16);
  assert.deepEqual(r.months.map((m) => m.pay), [PAY.base, PAY.base, PAY.base, PAY.raised, PAY.raised], 'с 4-го месяца 50 000');
  assert.equal(r.month, 5); assert.equal(r.pay, PAY.raised);
  // в 6-м месяце ушли ещё двое: 14 из 30, меньше половины — обычная оплата, и обратно не повышается
  Object.assign(people[16], { leftAt: addMonths(START, 5) + DAY, leftReason: 'money' }); Object.assign(people[17], { leftAt: addMonths(START, 5) + DAY, leftReason: 'hard' });
  r = groupRetention(START, people, addMonths(START, 6) + DAY);
  assert.deepEqual(r.months.map((m) => m.pay).slice(3), [PAY.raised, PAY.raised, PAY.base, PAY.base]);
  // ровно половина — не «больше 50%»
  const half = Array.from({ length: 10 }, (_, i) => kid('h' + i, i < 5 ? { leftAt: START + DAY, leftReason: 'time' } : {}));
  assert.equal(groupRetention(START, half, addMonths(START, 3) + DAY).months[3].pay, PAY.base);
});

function client(base) {
  let cookie = '';
  return async (method, path, body, headers = {}) => {
    const r = await fetch(base + path, { method, headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { cookie } : {}), ...headers }, body: body !== undefined ? JSON.stringify(body) : undefined });
    const set = r.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0];
    return { status: r.status, data: await r.json().catch(() => null) };
  };
}

test('сценарий менеджера: перевод между группами, отчисление с причиной, удержание; пробный: записанные из CRM и кто пришёл', async () => {
  const { call: owner, server } = await startServer();
  const base = `http://localhost:${server.address().port}`;
  const [mgr, teacher, guest, crm] = [client(base), client(base), client(base), client(base)];
  const KEY = 'k'.repeat(32), saved = process.env.CRM_API_KEY;
  process.env.CRM_API_KEY = KEY;
  const C = { authorization: 'Bearer ' + KEY };
  try {
    await owner('POST', '/api/teacher/login', { password: 'secret' });
    const acc = {};
    for (const [login, name, role] of [['nur', 'Нур Учитель', 'teacher'], ['aigerim', 'Айгерим', 'manager']]) acc[login] = (await owner('POST', '/api/teacher/staff', { name, login, role })).data;
    await mgr('POST', '/api/teacher/login', { login: 'aigerim', password: acc.aigerim.password });
    await teacher('POST', '/api/teacher/login', { login: 'nur', password: acc.nur.password });
    const g14 = (await owner('POST', '/api/teacher/groups', { title: 'Группа 14', students: 'Ранов Ринат', position: 'js/14' })).data;
    const g15 = (await owner('POST', '/api/teacher/groups', { title: 'Группа 15', students: 'Асанова Алина\nБеков Тимур\nКимов Олег\nЛеонов Лев', position: 'js/14' })).data;
    const db = await getDb();
    await db.run('UPDATE study_groups SET teacher_id = ? WHERE id = ?', [acc.nur.id, g15.id]);
    // 14 стартовала на месяц раньше 15
    assert.equal((await mgr('PUT', `/api/manager/groups/${g14.id}/start`, { date: '2026-10-01' })).status, 200);
    assert.equal((await mgr('PUT', `/api/manager/groups/${g15.id}/start`, { date: '2026-11-01' })).status, 200);
    assert.equal((await mgr('PUT', `/api/manager/groups/${g15.id}/start`, { date: '2026-02-31' })).status, 400, 'нет такой даты');
    assert.equal((await teacher('GET', '/api/manager/retention')).status, 403, 'учителю удержание не открыто');

    // перевод: Ринат из ранней 14 → в 15 (у 15 он не новый); Лев из 15 → в 14 (у 15 слился)
    const rinat = g14.students[0], lev = g15.students.find((s) => s.lastName === 'Леонов');
    const mv = await mgr('POST', `/api/manager/students/${rinat.id}/move`, { groupId: g15.id, reason: 'time' });
    assert.equal(mv.status, 200, JSON.stringify(mv.data)); assert.equal(mv.data.title, 'Группа 15');
    assert.equal((await mgr('POST', `/api/manager/students/${rinat.id}/move`, { groupId: g15.id, reason: 'time' })).status, 400, 'уже там');
    await mgr('POST', `/api/manager/students/${lev.id}/move`, { groupId: g14.id, reason: 'time' });
    assert.equal((await owner('GET', `/api/teacher/groups/${g15.id}/students`)).data.students.length, 4);

    // отчисление: без причины нельзя; Беков ушёл (нет времени), Кимов заморозил
    const bek = g15.students.find((s) => s.lastName === 'Беков'), kim = g15.students.find((s) => s.lastName === 'Кимов');
    assert.equal((await mgr('PATCH', `/api/manager/students/${bek.id}`, { archived: true })).status, 400);
    assert.equal((await mgr('PATCH', `/api/manager/students/${bek.id}`, { archived: true, leftReason: 'time' })).status, 200);
    assert.equal((await mgr('PATCH', `/api/manager/students/${kim.id}`, { archived: true, leftReason: 'freeze', leftNote: 'операция' })).status, 200);
    assert.equal((await mgr('GET', `/api/manager/students/${kim.id}`)).data.student.leftReason, 'freeze');
    assert.ok((await mgr('POST', `/api/manager/students/${bek.id}/report-link`)).data.path.startsWith('/me/?k='), 'ссылка спросить ученика');

    // удержание 15: новые — Асанова, Беков, Кимов, Леонов (Ринат переведён из ранней); осталось: Асанова и Кимов (заморозка) = 2 из 4
    const r = (await mgr('GET', '/api/manager/retention')).data.groups.find((g) => g.id === g15.id);
    assert.equal(r.teacher, 'Нур Учитель'); assert.equal(r.startSource, 'set');
    assert.equal(r.cohort, 4); assert.equal(r.kept, 2);
    assert.deepEqual(r.transferred.map((p) => p.fullName), ['Ранов Ринат']);
    assert.deepEqual(Object.fromEntries(r.people.map((p) => [p.fullName.split(' ')[0], p.status])), { Асанова: 'in', Беков: 'left', Кимов: 'frozen', Леонов: 'moved' });
    // у 14 Леонов пришёл из более поздней группы и после первого месяца 14 — не в счёте как новый
    const r14 = (await mgr('GET', '/api/manager/retention')).data.groups.find((g) => g.id === g14.id);
    assert.deepEqual(r14.people.map((p) => [p.fullName, p.status]), [['Ранов Ринат', 'moved']]);

    // пробный: учитель провёл показ, пришли двое; CRM прислала троих записанных (один пришёл), один пришёл без записи
    const { code } = (await teacher('POST', '/api/teacher/trial')).data;
    await guest('POST', `/api/live/${code}/guest`, { device: 'a', name: 'Сыдыков Айбек', contact: '0700 123 456', qr: true });
    await guest('POST', `/api/live/${code}/guest`, { device: 'b', name: 'Орлова Мира', contact: '0555 987 654', qr: true });
    const now = Date.now();
    assert.equal((await crm('PUT', '/api/crm/v1/trials/signups', { signups: [{ id: 'c1', name: 'Сыдыков Айбек', phone: '+996700123456', at: now }] })).status, 401, 'без ключа нельзя');
    assert.equal((await crm('PUT', '/api/crm/v1/trials/signups', { signups: [{ id: 'c1', name: 'Сыдыков', phone: '12', at: now }] }, C)).status, 400, 'кривой телефон');
    const put = await crm('PUT', '/api/crm/v1/trials/signups', { signups: [
      { id: 'c1', name: 'Сыдыков Айбек', phone: '+996700123456', at: now },
      { id: 'c2', name: 'Пропал Пётр', phone: '0777 000 111', at: now - 2 * DAY },
      { id: 'c3', name: 'Завтра Зарина', phone: '0777 000 222', at: now + DAY },
    ] }, C);
    assert.deepEqual(put.data, { saved: 3 });
    const res = (await crm('GET', '/api/crm/v1/trials?since=' + (now - 5 * DAY), undefined, C)).data;
    assert.deepEqual(Object.fromEntries(res.signups.map((x) => [x.id, x.came])), { c1: true, c2: false, c3: null });
    const sh = res.shows.find((x) => x.code === code);
    assert.equal(sh.came, 2); assert.deepEqual(sh.walkIns.map((x) => x.name), ['Орлова Мира'], 'без записи');
    // менеджер видит записанных у показа и тех, у кого показа не было; учитель — только записанных на свой показ, без телефонов
    const m = (await mgr('GET', '/api/manager/trials')).data;
    assert.deepEqual(m.signups.map((x) => [x.id, x.show === code, x.came]), [['c2', false, false], ['c1', true, true], ['c3', false, null]]);
    assert.ok(m.signups.every((x) => x.phone));
    const t = (await teacher('GET', '/api/teacher/trials')).data;
    assert.deepEqual(t.signups.map((x) => [x.id, x.phone]), [['c1', undefined]]);

    // 26.12 (Кирилл: «Создают его в CRM и приходит он из CRM. В LMS просто надо выбрать, кто его проведёт и посмотреть, сколько пришло»):
    // пробные списком — время из CRM, записались N, пришли K; без имён. Кто проводит — выбирает менеджер, учителю уведомление
    const tr = (await mgr('GET', '/api/manager/trials')).data;
    assert.equal(tr.canAssign, true);
    assert.deepEqual(tr.trials.map((x) => [x.at - now, x.signed, x.came, x.held, x.over]), [[DAY, 1, 0, false, false], [0, 1, 2, true, true], [-2 * DAY, 1, 0, false, true]], 'впереди сверху; пришли — гости показа, вместе с пришедшими без записи');
    assert.ok(tr.trials.every((x) => !('name' in x) && !('guests' in x)), 'имён в списке пробных нет');
    const nur = tr.teachers.find((x) => x.name === 'Нур Учитель');
    assert.ok(nur && !tr.teachers.some((x) => x.name === 'Айгерим'), 'выбрать можно преподавателя, не менеджера');
    assert.equal((await mgr('PUT', `/api/manager/trials/${now + 5}/teacher`, { teacherId: nur.id })).status, 404, 'время не из CRM — нельзя');
    assert.equal((await teacher('PUT', `/api/manager/trials/${now + DAY}/teacher`, { teacherId: nur.id })).status, 403, 'учитель сам себе не назначает');
    assert.equal((await mgr('PUT', `/api/manager/trials/${now + DAY}/teacher`, { teacherId: nur.id })).status, 200);
    assert.equal((await mgr('GET', '/api/manager/trials')).data.trials[0].teacher, 'Нур Учитель');
    const tt = (await teacher('GET', '/api/teacher/trials')).data;
    assert.equal(tt.canAssign, false);
    assert.deepEqual(tt.trials.map((x) => x.at - now), [DAY, 0], 'учителю — назначенный ему и проведённый им');
    assert.ok((await teacher('GET', '/api/teacher/notices')).data.items.some((x) => x.kind === 'trial' && /Записались: 1/.test(x.text)), 'учителю пришло уведомление');
  } finally { if (saved === undefined) delete process.env.CRM_API_KEY; else process.env.CRM_API_KEY = saved; server.close(); }
});

// 22.12, Кирилл: «надо привязывать учителей к определённым группам и что бы мог менеджер увидеть сколько людей ушло и осталось
// от этого же зп учителя зависит». Менеджер сам ставит учителя группе (раньше только владелец и руководитель); в «Удержании» —
// сколько ушло, и зарплата каждого учителя по всем его группам за этот месяц
test('менеджер привязывает учителя к группе; в удержании видно, сколько ушло; денег учителя не видит никто', async () => {
  const { call: owner, server } = await startServer();
  const base = `http://localhost:${server.address().port}`;
  const [mgr, teacher] = [client(base), client(base)];
  try {
    await owner('POST', '/api/teacher/login', { password: 'secret' });
    const acc = {};
    for (const [login, name, role] of [['nur', 'Нур Учитель', 'teacher'], ['aida', 'Аида Учитель', 'teacher'], ['aigerim', 'Айгерим', 'manager']]) acc[login] = (await owner('POST', '/api/teacher/staff', { name, login: login + '-t2', role })).data; // свои логины: база общая с тестом выше
    await mgr('POST', '/api/teacher/login', { login: 'aigerim-t2', password: acc.aigerim.password });
    await teacher('POST', '/api/teacher/login', { login: 'nur-t2', password: acc.nur.password });
    const g1 = (await owner('POST', '/api/teacher/groups', { title: 'Группа 1', students: 'Асанова Алина\nБеков Тимур', position: 'js/14' })).data;
    const g2 = (await owner('POST', '/api/teacher/groups', { title: 'Группа 2', students: 'Кимов Олег', position: 'js/14' })).data;

    assert.equal((await teacher('PUT', `/api/manager/groups/${g1.id}/teacher`, { teacherId: acc.nur.id })).status, 403, 'учитель сам себе группы не берёт');
    assert.equal((await mgr('PUT', `/api/manager/groups/${g1.id}/teacher`, { teacherId: acc.aigerim.id })).status, 400, 'вести группу может только учитель');
    for (const g of [g1, g2]) assert.equal((await mgr('PUT', `/api/manager/groups/${g.id}/teacher`, { teacherId: acc.nur.id })).status, 200);
    assert.deepEqual((await teacher('GET', '/api/teacher/groups')).data.map((g) => g.title).sort(), ['Группа 1', 'Группа 2'], 'учитель видит свои группы');

    const bek = g1.students.find((s) => s.lastName === 'Беков');
    await mgr('PATCH', `/api/manager/students/${bek.id}`, { archived: true, leftReason: 'time' });
    const d = (await mgr('GET', '/api/manager/retention')).data;
    const r1 = d.groups.find((g) => g.id === g1.id);
    assert.deepEqual([r1.teacherId, r1.cohort, r1.kept, r1.left], [acc.nur.id, 2, 1, 1], 'сколько осталось и ушло');
    assert.ok(d.teachers.some((t) => t.id === acc.aida.id) && !d.teachers.some((t) => t.id === acc.aigerim.id), 'выбор — только учителя');
    const nur = d.byTeacher.find((t) => t.id === acc.nur.id);
    assert.deepEqual([nur.groups, nur.cohort, nur.kept, nur.left], [2, 3, 2, 1], 'статистика учителя по всем его группам');
    // 25.12, Кирилл: «Не надо у менеджера писать, сколько должен получиться учитель денег. Только аналитику и статистику»
    assert.doesNotMatch(JSON.stringify(d), /"pay"|:(40000|50000)\b/, 'менеджеру денег нет и в ответе сервера');
    const own = (await owner('GET', '/api/manager/retention')).data;
    assert.doesNotMatch(JSON.stringify(own), /"pay"|:(40000|50000)\b/, 'владельцу тоже только статистика (25.12)');
    assert.deepEqual(own.byTeacher.find((t) => t.id === acc.nur.id), nur, 'владелец видит то же, что менеджер');

    assert.equal((await mgr('PUT', `/api/manager/groups/${g2.id}/teacher`, { teacherId: null })).status, 200, 'снять учителя');
    assert.equal((await mgr('GET', '/api/manager/retention')).data.byTeacher.find((t) => t.id === acc.nur.id).groups, 1);
  } finally { server.close(); }
});

// 26.12, Кирилл: «непонятно менеджеру она зачем… продумай всё профессионально» (docs/UX.md §5з67): кто может уйти, почему уходят,
// порог без денег, группа, начавшая до платформы
test('порог: держится, не держится, рано судить', () => {
  const ten = (gone, at) => Array.from({ length: 10 }, (_, i) => kid('p' + i, i < gone ? { leftAt: at, leftReason: 'time' } : {}));
  const held = (people, m) => groupRetention(START, people, addMonths(START, m) + DAY).held;
  assert.equal(held(ten(9, START + DAY), 2), null, '3-й месяц: рано');
  assert.equal(held(ten(4, START + DAY), 3), true, '6 из 10 на 4-м месяце');
  assert.equal(held(ten(5, START + DAY), 3), false, 'ровно половина не держит');
  assert.equal(held([], 5), null, 'новых нет: судить не о чем');
});

test('«Удержание»: кто может уйти (пропуски, оплата, «Связался»), почему уходят, группа старше платформы', async () => {
  const { call: owner, server } = await startServer();
  const base = `http://localhost:${server.address().port}`, mgr = client(base);
  try {
    await owner('POST', '/api/teacher/login', { password: 'secret' });
    const m = (await owner('POST', '/api/teacher/staff', { name: 'Айгерим', login: 'aigerim-t3', role: 'manager' })).data;
    await mgr('POST', '/api/teacher/login', { login: 'aigerim-t3', password: m.password });
    const g = (await owner('POST', '/api/teacher/groups', { title: 'Риск 1', students: 'Рисков Адил\nХодова Алия\nУшла Нина\nПауза Олег\nДавно Ушёл', position: 'js/14' })).data;
    const id = (n) => g.students.find((s) => s.lastName === n).id;
    const db = await getDb(), now = Date.now();
    await db.run('UPDATE students SET created_at = ? WHERE group_id = ?', [now - 30 * DAY, g.id]);
    const meeting = async (mid, daysAgo, present) => {
      const at = now - daysAgo * DAY;
      await db.run('INSERT INTO class_meetings (id, room_code, group_id, lesson_id, started_at, ended_at, last_teacher_at) VALUES (?, ?, ?, ?, ?, ?, ?)', [mid, 'r-' + mid, g.id, 'js/14', at, at + 80 * 60_000, at + 80 * 60_000]);
      for (const n of present) await db.run('INSERT INTO attendance_marks (meeting_id, student_id, status, reason, at) VALUES (?, ?, ?, ?, ?)', [mid, id(n), 'present', null, at + 60_000]);
    };
    const rest = ['Ходова', 'Ушла', 'Пауза', 'Давно'];
    await meeting('rk1', 4, rest); await meeting('rk2', 2, rest);
    await db.run("INSERT INTO crm_codes (code, name, stage, blocked, reason, updated_at, student_id) VALUES ('Rk1234', 'Адил', 'paid', 1, 'payment_overdue', ?, ?)", [now, id('Рисков')]);
    await mgr('PATCH', `/api/manager/students/${id('Ушла')}`, { archived: true, leftReason: 'hard', leftNote: 'не успевала' });
    await mgr('PATCH', `/api/manager/students/${id('Пауза')}`, { archived: true, leftReason: 'freeze' });
    await mgr('PATCH', `/api/manager/students/${id('Давно')}`, { archived: true, leftReason: 'time' });
    await db.run('UPDATE students SET left_at = ? WHERE id = ?', [now - 120 * DAY, id('Давно')]);

    const get = async () => (await mgr('GET', '/api/manager/retention')).data;
    let d = await get();
    const mine = () => d.risk.list.filter((x) => x.group === 'Риск 1');
    assert.deepEqual(mine().map((x) => [x.name, x.missed.length, x.payment, x.contacted]), [['Рисков Адил', 2, { state: 'blocked', why: 'просрочена оплата' }, false]], 'только тот, кто не ходит; кто ходит, ушёл или заморожен, не здесь');
    assert.deepEqual(d.left.list.filter((x) => x.group === 'Риск 1').map((x) => [x.name, x.reason, x.note]), [['Ушла Нина', 'hard', 'не успевала']], 'без заморозки и без ушедших раньше трёх месяцев');

    await mgr('POST', `/api/manager/students/${id('Рисков')}/contact`, { note: 'придёт' });
    d = await get();
    assert.deepEqual(mine().map((x) => [x.contacted, x.contact.note]), [[true, 'придёт']], 'связались: виден, но уже не ждёт звонка');
    await meeting('rk3', 0.2, rest);
    await db.run('UPDATE student_contacts SET at = ? WHERE student_id = ?', [now - DAY, id('Рисков')]);
    d = await get();
    assert.deepEqual(mine().map((x) => [x.missed.length, x.contacted]), [[3, false]], 'снова не пришёл: связаться ещё раз');

    // группа начала за три месяца до того, как её завели: первый месяц платформа не видела
    assert.equal(d.groups.find((x) => x.id === g.id).early, false);
    const iso = new Date(now - 90 * DAY).toISOString().slice(0, 10);
    await mgr('PUT', `/api/manager/groups/${g.id}/start`, { date: iso });
    const e = (await get()).groups.find((x) => x.id === g.id);
    assert.deepEqual([e.early, e.studying, e.gone], [true, 2, 2]);
  } finally { server.close(); }
});
