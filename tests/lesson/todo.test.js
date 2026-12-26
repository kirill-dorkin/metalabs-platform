// «Дела» на «Сегодня» (20.11): по всем группам одним списком, у каждого дела кнопка; сделали — дело уходит
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import { getDb } from '../../server/db.js';

test('дела: нет места в программе, нет расписания — и уходят, когда сделаны; ни саппорта, ни анкеты, ни латиницы, ни гостей', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Дела-15', position: 'js/14', students: 'Асанова Алина\nTokhtarov Nurlan' })).data;
    const raw = (await call('POST', '/api/teacher/groups', { title: 'Дела-без-места', students: '' })).data;
    const todo = async () => (await call('GET', '/api/teacher/todo')).data;
    const kinds = async (id) => (await todo()).filter((x) => x.group === id).map((x) => x.kind);

    assert.deepEqual(await kinds(raw.id), ['program'], 'без места в программе — только «указать»');
    assert.ok((await kinds(g.id)).includes('schedule'), 'нет расписания');
    await call('PUT', `/api/teacher/groups/${g.id}/schedule`, { schedule: [{ d: 2, t: '19:00' }] });
    assert.ok(!(await kinds(g.id)).includes('schedule'), 'задали — дело ушло');

    // 28.11 (Кирилл: «теперь не надо никуда данные и прочее перекидывать и записывать и отправлять»; docs/UX.md §5з23):
    // занятие прошло, анкеты разосланы и не заполнены, имя латиницей — дел «саппорту», «анкета», «латиница», «гости» нет:
    // посещаемость CRM забирает сама, люди живут в CRM
    const code = (await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id })).data.code;
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } });
    const db = await getDb();
    await db.run('UPDATE class_meetings SET started_at = started_at - ? WHERE room_code = ? AND ended_at IS NULL', [40 * 60_000, code]);
    await call('POST', `/api/live/${code}/stop`, {});
    await call('POST', `/api/teacher/groups/${g.id}/invites`, { list: 'Даулет +996 704 932 742\nБилал 0509 208 079' });
    const left = (await todo()).filter((x) => x.group === g.id).map((x) => x.kind);
    assert.ok(!left.some((k) => ['support', 'anketa', 'latin', 'guests'].includes(k)), 'пересылки и записи данных в делах нет: ' + left.join(', '));
    assert.equal((await call('GET', '/api/teacher/todo', undefined, { cookie: '' })).status, 401, 'без входа — нельзя');
  } finally { server.close(); }
});

// 22.11 (docs/TZ.md 3.5): урок прошёл без записи — дело «Добавьте запись урока»; запись или «записи нет» — дело уходит
test('дела: «Добавьте запись урока» после урока без записи; добавили или «записи нет» — дела нет', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Запись-дело', position: 'js/14', students: 'Асанова Алина' })).data;
    await call('PUT', `/api/teacher/groups/${g.id}/schedule`, { schedule: [{ d: 2, t: '19:00' }] });
    const db = await getDb();
    const st = Date.now() - 3 * 3600_000;
    await db.run('INSERT INTO class_meetings (id, room_code, group_id, lesson_id, started_at, ended_at, last_teacher_at) VALUES (?, ?, ?, ?, ?, ?, ?)', ['td-rec', 'TDREC', g.id, 'js/14', st, st + 80 * 60_000, st + 80 * 60_000]);
    const mine = async () => (await call('GET', '/api/teacher/todo')).data.filter((x) => x.group === g.id);
    const rec = (await mine()).find((x) => x.kind === 'record');
    assert.ok(rec, 'дело есть');
    assert.match(rec.text, /^Добавьте запись урока: JavaScript #14/);
    assert.equal(rec.href, `/teacher/l/js/14?g=${g.id}&tab=after`);
    const order = (await mine()).map((x) => x.kind);
    assert.ok(order.indexOf('record') < order.indexOf('care') || !order.includes('care'), 'после «саппорту», перед «вниманием»');
    await call('POST', `/api/teacher/groups/${g.id}/lessons/js/14/recording`, { none: true });
    assert.ok(!(await mine()).some((x) => x.kind === 'record'), '«записи нет» — дело ушло');
  } finally { server.close(); }
});

// 26.12 (Кирилл: «Надо Сегодня, что бы у всех ролей было. Это всё, что нужно сделать сегодня»): у менеджера — дела из его разделов
test('«Сегодня» менеджера: занятие без учителя и группа без расписания — дела; назначили учителя и расписание — ушли; учителю нельзя', async () => {
  const { call, server } = await startServer();
  const staff = await import('../../server/services/staff.js');
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const t = await staff.create({ name: 'Айбек Учитель', login: 'aibek-mt', role: 'teacher' });
    const m = await staff.create({ name: 'Мээрим Менеджер', login: 'meerim-mt', role: 'manager' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Без учителя', position: 'js/14', students: 'Асанова Алина' })).data;
    await call('PUT', `/api/teacher/groups/${g.id}/schedule`, { schedule: [1, 2, 3, 4, 5, 6, 7].map((d) => ({ d, t: '12:00' })) });
    const raw = (await call('POST', '/api/teacher/groups', { title: 'Без расписания', position: 'js/14', students: '' })).data;
    const raw2 = (await call('POST', '/api/teacher/groups', { title: 'Тоже без расписания', position: 'js/14', students: '' })).data;
    await call('POST', '/api/teacher/logout');
    await call('POST', '/api/teacher/login', { login: 'meerim-mt', password: m.password });
    const todo = async () => (await call('GET', '/api/manager/todo')).data;
    const subs = (await todo()).filter((x) => x.kind === 'sub' && x.groupTitle === 'Без учителя'); // группы соседних тестов файла в пн и вт тоже без учителя
    assert.ok(subs.length >= 1 && subs.length <= 2, 'занятия без учителя — только сегодня и завтра, а не на неделю: ' + subs.length);
    assert.ok(subs.every((x) => x.href === '/manager/subs' && x.title === 'Занятие без учителя' && /^(Сегодня|Завтра), 12:00 · Без учителя/.test(x.text)), 'ведёт в «Подмены»: когда и какая группа');
    // две группы без расписания — одна строка с названиями, а не одна фраза дважды; ведёт в «Группы»
    const many = (await todo()).filter((x) => x.kind === 'setup' && /Без расписания/.test(x.text));
    assert.equal(many.length, 1); assert.match(many[0].title, /^Нет расписания: \d+ групп/); assert.match(many[0].text, /Тоже без расписания/); assert.equal(many[0].href, '/manager/groups');
    // оплата ведёт сразу к напоминаниям (?to=pay), а не на верх общего списка
    assert.ok(!(await todo()).some((x) => x.kind === 'pay' && x.href !== '/manager/students?to=pay'));
    // без группы: оплатили в CRM, а в группе их нет — одно дело с именами, ведёт сразу к ним; доступ закрыт — не в счёте
    const db = await getDb();
    for (const [code, name, blocked] of [['NG1', 'Алина Асанова', 0], ['NG2', 'Тимур Беков', 0], ['NG3', 'Закрытый Доступ', 1], ['NG4', 'Мира Орлова', 0], ['NG5', 'Нур Касымов', 0]]) await db.run('INSERT INTO crm_codes (code, name, stage, blocked, updated_at) VALUES (?, ?, ?, ?, ?)', [code, name, 'paid', blocked, Date.now()]);
    const ng = (await todo()).find((x) => x.kind === 'group');
    assert.deepEqual([ng.title, ng.text, ng.href], ['Без группы: 4', 'Алина Асанова, Мира Орлова, Нур Касымов и ещё 1', '/manager/students?group=none']);
    await db.run("DELETE FROM crm_codes WHERE code LIKE 'NG%'"); // только данные этого теста
    await call('PUT', `/api/manager/groups/${g.id}/teacher`, { teacherId: t.id });
    await call('PUT', `/api/manager/groups/${raw.id}/teacher`, { teacherId: t.id }); // 27.12: иначе в вс, вт и чт завтра у неё пара без учителя и тест падал
    const put = await call('PUT', `/api/manager/groups/${raw.id}/schedule`, { schedule: [{ d: 1, t: '17:00' }, { d: 3, t: '17:00' }, { d: 5, t: '17:00' }], room: '1' }); assert.equal(put.status, 200, JSON.stringify(put.data));
    await call('PUT', `/api/manager/groups/${raw2.id}/schedule`, { schedule: [{ d: 2, t: '17:00' }, { d: 4, t: '17:00' }, { d: 6, t: '17:00' }], room: '1' }); // 26.12: аудитория вместе с расписанием
    assert.deepEqual((await todo()).filter((x) => ['Без учителя', 'Без расписания'].includes(x.groupTitle) || (x.kind === 'setup' && /расписани/.test(x.title + x.text))), [], 'сделали — дел нет'); // у «Тоже без расписания» теперь дело подмены: учителя нет
    await call('POST', '/api/teacher/logout');
    await call('POST', '/api/teacher/login', { login: 'aibek-mt', password: t.password });
    assert.equal((await call('GET', '/api/manager/todo')).status, 403, 'учителю — нет');
  } finally { server.close(); }
});
