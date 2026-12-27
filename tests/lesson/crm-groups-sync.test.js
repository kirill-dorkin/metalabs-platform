// Группы из CRM (24.12, протокол CRM «Синхронизация групп» v1; Кирилл: «Да, щас подключай»).
// Сценарий: docs/SCENARIOS.md «Группы, учитель и состав приходят из CRM»
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import { getDb } from '../../server/db.js';
import * as crm from '../../server/services/crm-events.js';
import * as crmGroups from '../../server/services/crm-groups.js';
import * as staff from '../../server/services/staff.js';

const G1 = '8730278e-5813-44ca-98cc-8dda8f560013', G2 = '11111111-2222-4333-8444-555555555555';
const M1 = '0edb021d-4c2c-402b-8fb0-9cd415d4eba2', M2 = '0edb021d-4c2c-402b-8fb0-9cd415d4eba3';
const sale = (id, code, name) => ({ id, type: 'student.sale', at: '2026-12-24T10:00:00Z', code, name, phone: null, status: 'paid', reason: null });
const ev = (id, type, g) => ({ id, type, at: '2026-12-24T11:00:00Z', source: 'crm', requestId: null,
  group: { revision: 1, course: 'JS', startsOn: '2026-12-01', endsOn: null, note: '', archived: false, mentorId: null, mentor: null, supportId: null, support: null, studentCodes: [], ...g } });

test('группа CRM связывается с группой LMS того же названия, учитель — по имени, ученики встают по кодам, перевод и «убран» — менеджеру', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const t1 = await staff.create({ name: 'Айбек Токтогулов', login: 'aibek.t', role: 'teacher' });
    const t2 = await staff.create({ name: 'Нурлан Саппортов', login: 'nurlan.s', role: 'teacher' });
    const g15 = (await call('POST', '/api/manager/groups', { title: '15 группа', position: 'js/14' })).data;

    await crm.apply('students', 'student.sale', sale(9501, 'Cg1Aa1', 'Асанова Бермет'));
    await crm.apply('students', 'student.sale', sale(9502, 'Cg2Bb2', 'Касымов Эмир'));
    await crm.apply('students', 'student.sale', sale(9503, 'Cg3Cc3', 'Алина')); // в CRM только имя — ставит менеджер

    // первая загрузка: «15 группа» уже есть в LMS — связывается, а не задваивается; учитель «Айбек» — одно совпадение по имени
    await crm.apply('groups', 'group.snapshot', ev(9601, 'group.snapshot', { id: G1, name: '15 группа', mentorId: M1, mentor: 'Айбек', supportId: M2, support: 'Неизвестный', studentCodes: ['Cg1Aa1', 'Cg2Bb2', 'Cg3Cc3', 'Cg9Zz9'] }));
    await crm.apply('groups', 'group.created', ev(9602, 'group.created', { id: G2, name: '16 группа' }));
    const db = await getDb();
    const linked = await db.get('SELECT id, teacher_id, support_id, crm_revision FROM study_groups WHERE crm_id = ?', [G1]);
    assert.equal(linked.id, g15.id, 'та же группа, что создал менеджер');
    assert.equal(linked.teacher_id, t1.id, 'учитель из CRM по имени');
    assert.equal(linked.support_id, null, 'саппорт CRM не найден в LMS — не трогаем');
    assert.ok(await db.get('SELECT id FROM study_groups WHERE crm_id = ?', [G2]), 'новая группа из CRM заведена');

    const seated = await crm.seatAll();
    assert.equal(seated.placed, 3);
    assert.deepEqual(seated.skipped, [], 'без фамилии — под одним именем (25.12); код Cg9Zz9 ещё не пришёл из /students');
    const roster = (await call('GET', '/api/manager/groups/' + g15.id)).data;
    assert.deepEqual(roster.students.map((x) => x.fullName).sort(), ['Алина', 'Асанова Бермет', 'Касымов Эмир']);
    assert.equal(roster.crmSupport, 'Неизвестный', 'менеджер видит саппорта из CRM, которого нет в LMS');
    assert.equal((await crm.seatAll()).placed, 0, 'повтор ничего не меняет');

    // менеджер сам ставит саппорта: связь сотрудника CRM с ним запоминается
    assert.equal((await call('PUT', `/api/manager/groups/${g15.id}/support`, { supportId: t2.id })).status, 200);
    assert.equal((await db.get('SELECT crm_id FROM staff WHERE id = ?', [t2.id])).crm_id, M2);

    // перевод в CRM: Эмир теперь в 16 группе; Бермет убрали из 15 без перевода — сигнал менеджеру, сами не отчисляем
    await crm.apply('groups', 'group.members', ev(9603, 'group.members', { id: G2, name: '16 группа', studentCodes: ['Cg2Bb2'] }));
    await crm.apply('groups', 'group.members', ev(9604, 'group.members', { id: G1, name: '15 группа', mentorId: M1, mentor: 'Айбек', studentCodes: [] }));
    assert.equal((await crm.seatAll()).moved, 1);
    const g16 = await db.get('SELECT id FROM study_groups WHERE crm_id = ?', [G2]);
    assert.equal((await db.get("SELECT group_id FROM students WHERE full_name = 'Касымов Эмир'")).group_id, g16.id, 'переведён, история при нём');
    assert.equal(Number((await db.get("SELECT archived FROM students WHERE full_name = 'Асанова Бермет'")).archived), 0, 'не отчислена сама');
    const notes = await db.all("SELECT id, text FROM notices WHERE id LIKE 'crm-left:%'");
    assert.equal(notes.length, 3, 'убраны трое (Эмира перевели — о нём нет)');
    assert.ok(notes.some((n) => /Cg1Aa1/.test(n.id)) && !notes.some((n) => /Cg2Bb2/.test(n.id)) && !notes.some((n) => /код C/.test(n.text)));

    // переименование в CRM, старая версия после новой не откатывает, архив
    await crm.apply('groups', 'group.updated', ev(9605, 'group.updated', { id: G1, name: '15 группа вечер', revision: 3 }));
    await crm.apply('groups', 'group.updated', ev(9606, 'group.updated', { id: G1, name: 'Старое имя', revision: 2 }));
    assert.equal((await db.get('SELECT title FROM study_groups WHERE id = ?', [g15.id])).title, '15 группа вечер');
    // группа LMS с другим названием, где уже сидят ученики группы CRM, — связывается с ней, учеников не переводят
    const g18 = (await call('POST', '/api/manager/groups', { title: '18 группа', position: 'js/14' })).data;
    await crm.apply('students', 'student.sale', sale(9504, 'Cg4Dd4', 'Орозова Айым'));
    assert.equal((await call('POST', '/api/manager/accounts/codes/Cg4Dd4/place', { groupId: g18.id })).status, 200);
    await crm.apply('groups', 'group.created', ev(9610, 'group.created', { id: '33333333-4444-4555-8666-777777777777', name: 'JS 18', studentCodes: ['Cg4Dd4'] }));
    assert.equal((await db.get('SELECT crm_id, title FROM study_groups WHERE id = ?', [g18.id])).title, 'JS 18', 'та же группа, название из CRM');
    assert.equal((await crm.seatAll()).moved, 0);
    await crm.apply('groups', 'group.deleted', ev(9611, 'group.deleted', { id: G2, name: '16 группа', revision: 2, archived: true, studentCodes: ['Cg2Bb2'] }));
    assert.equal(Number((await db.get('SELECT archived FROM study_groups WHERE id = ?', [g16.id])).archived), 1);
    assert.equal(await crm.cursor('groups'), 9611);
    assert.equal(await crm.apply('groups', 'group.deleted', ev(9611, 'group.deleted', { id: G2, name: '16 группа', archived: true })), false, 'повтор события');
    await assert.rejects(crm.apply('groups', 'group.updated', ev(9608, 'group.updated', { id: 'не-uuid', name: 'x' })), /group.id/);
  } finally { server.close(); }
});

test('действие менеджера уходит в CRM командой с версией; ответ CRM обновляет версию; ошибка CRM не отменяет действие в LMS', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const G = '22222222-3333-4444-8555-666666666666';
    await crm.apply('groups', 'group.created', ev(9701, 'group.created', { id: G, name: '17 группа', revision: 5 }));
    const db = await getDb();
    const gid = (await db.get('SELECT id FROM study_groups WHERE crm_id = ?', [G])).id;
    await db.run("UPDATE study_groups SET title = '17 группа утро' WHERE id = ?", [gid]);
    const sent = [];
    const fake = (reply) => ({ tok: 'x'.repeat(40), base: 'https://crm.test', path: '/p', connect: (url) => {
      const h = {};
      const s = { on: (n, f) => { h[n] = f; }, removeAllListeners() {}, disconnect() {}, connect: () => setTimeout(() => h.ready?.({ since: 0 }), 1),
        timeout: () => ({ emitWithAck: async (type, cmd) => { sent.push({ url, type, cmd }); return reply(cmd); } }) };
      return s;
    } });
    const ok = await crmGroups.push(gid, 'title', fake((cmd) => ({ ok: true, requestId: cmd.requestId, group: { id: G, revision: 6 } })));
    assert.deepEqual(ok, { ok: true });
    assert.equal(sent[0].url, 'https://crm.test/groups');
    assert.equal(sent[0].type, 'group.update');
    assert.deepEqual([sent[0].cmd.groupId, sent[0].cmd.revision, sent[0].cmd.fields], [G, 5, { name: '17 группа утро' }]);
    assert.match(sent[0].cmd.requestId, /^[0-9a-f-]{36}$/);
    assert.equal(Number((await db.get('SELECT crm_revision FROM study_groups WHERE id = ?', [gid])).crm_revision), 6);
    const bad = await crmGroups.push(gid, 'archive', fake(() => ({ ok: false, code: 'conflict', message: 'Группа уже изменена другим сотрудником. Обновите страницу.' })));
    assert.equal(bad.ok, false);
    assert.match(bad.error, /изменена/);
    assert.equal(sent[1].type, 'group.restore', 'группа не в архиве — команда «вернуть»');
    // без токена в CRM ничего не уходит
    assert.equal(await crmGroups.push(gid, 'title', null), null);
  } finally { server.close(); }
});

// Кирилл 24.12: «что бы ученики могли спокойно сразу войти и их не просило связаться с менеджером для назначения группы»
test('ученик вошёл по телефону и 0000 до прихода группы: группа из CRM сажает его сама, без «напишите менеджеру»', async () => {
  const { server } = await startServer();
  try {
    const acc = await import('../../server/services/accounts.js');
    await crm.apply('students', 'student.sale', { ...sale(9801, 'Sg1Ph2', 'Бекова Айжан'), phone: '0555 777 888' });
    const { a } = await acc.login({ login: '0555777888', password: '0000' }, '10.9.9.1');
    assert.equal((await acc.state(a)).step, 'group', 'группы ещё нет');
    await crm.apply('groups', 'group.snapshot', ev(9802, 'group.snapshot', { id: '44444444-5555-4666-8777-888888888888', name: '19 группа', studentCodes: ['Sg1Ph2'] }));
    assert.equal((await crm.seatAll()).placed, 1);
    assert.equal((await acc.state(a)).step, 'ready', 'сразу кабинет с уроками');
  } finally { server.close(); }
});

// 24.12, Кирилл: «разные группы на разных стадиях»; «Да, сделай подсказку»: новая группа из CRM без места в программе — менеджер видит
// «укажите урок» и сигнал, выбирает урок в карточке группы
test('новая группа из CRM без места в программе: «укажите урок» и сигнал менеджеру; урок выбран — подсказка уходит', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const G = '55555555-6666-4777-8888-999999999999';
    await crm.apply('groups', 'group.created', ev(9901, 'group.created', { id: G, name: '20 группа' }));
    const db = await getDb();
    const gid = (await db.get('SELECT id FROM study_groups WHERE crm_id = ?', [G])).id;
    assert.equal((await call('GET', '/api/manager/groups/' + gid)).data.unplaced, true);
    assert.ok((await call('GET', '/api/manager/groups')).data.groups.find((g) => g.id === gid).unplaced);
    assert.ok(await db.get("SELECT id FROM notices WHERE id = ?", ['crm-new-group:' + G]), 'сигнал менеджеру');
    assert.equal((await call('PATCH', '/api/manager/groups/' + gid, { position: 'нет-такого' })).status, 400);
    assert.equal((await call('PATCH', '/api/manager/groups/' + gid, { position: 'js/10' })).status, 200);
    assert.equal((await call('GET', '/api/manager/groups/' + gid)).data.unplaced, false);
    const made = (await call('POST', '/api/manager/groups', { title: 'Своя', position: 'js/14' })).data;
    assert.equal((await call('GET', '/api/manager/groups/' + made.id)).data.unplaced, false, 'группа, заведённая с уроком');
  } finally { server.close(); }
});

// 25.12, Кирилл: «Ученики пришли, но распределились будто криво»; «прогресс … по тем что я в lms создавал просто названия друие у групп были».
// Группа CRM с другим названием завелась новой и пустой, ученики встали в неё новыми записями. Менеджер связывает её с прежней группой LMS
test('группа CRM с другим названием: менеджер связывает её с прежней группой LMS — прогресс, вход и код CRM у прежней записи', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const old = (await call('POST', '/api/manager/groups', { title: 'Группа 15 вечер', position: 'js/10' })).data;
    await call('POST', `/api/teacher/groups/${old.id}/students`, { students: 'Асанова Бермет\nКасымов Эмир' });
    const G = '66666666-7777-4888-8999-aaaaaaaaaaaa';
    await crm.apply('students', 'student.sale', { ...sale(9951, 'Lk1Aa1', 'Бермет Асанова'), phone: '0555 111 951' });
    await crm.apply('students', 'student.sale', sale(9952, 'Lk2Bb2', 'Новикова Ая'));
    await crm.apply('groups', 'group.snapshot', ev(9953, 'group.snapshot', { id: G, name: 'Fullstack-15', studentCodes: ['Lk1Aa1', 'Lk2Bb2'] }));
    const db = await getDb();
    const neu = (await db.get('SELECT id FROM study_groups WHERE crm_id = ?', [G])).id;
    assert.notEqual(neu, old.id, 'названия разные, учеников с кодами в прежней группе нет: завелась новая');
    await crm.seatAll();
    const acc = await import('../../server/services/accounts.js');
    const { a } = await acc.login({ login: '0555111951', password: '0000' }, '10.9.9.2');
    const oldBermet = (await db.get("SELECT id FROM students WHERE group_id = ? AND full_name = 'Асанова Бермет'", [old.id])).id;
    // подсказка: прежняя группа первой, совпало одно имя
    const m = (await call('GET', `/api/manager/groups/${neu}/lms-match`)).data.groups;
    assert.equal(m[0].id, old.id); assert.equal(m[0].same, 1);
    const r = (await call('POST', `/api/manager/groups/${neu}/link`, { groupId: old.id })).data;
    assert.deepEqual([r.id, r.moved, r.joined], [old.id, 1, 1]);
    const g = await db.get('SELECT title, crm_id FROM study_groups WHERE id = ?', [old.id]);
    assert.deepEqual([g.title, g.crm_id], ['Fullstack-15', G], 'прежняя группа связана с CRM');
    assert.equal(Number((await db.get('SELECT archived FROM study_groups WHERE id = ?', [neu])).archived), 1);
    assert.equal((await db.get("SELECT student_id FROM crm_codes WHERE code = 'Lk1Aa1'")).student_id, oldBermet, 'код CRM у прежней записи');
    assert.equal((await db.get('SELECT student_id FROM student_accounts WHERE token = ?', [a])).student_id, oldBermet, 'вход у прежней записи');
    assert.equal((await acc.state(a)).step, 'ready');
    const roster = (await call('GET', '/api/manager/groups/' + old.id)).data.students.map((x) => x.fullName).sort();
    assert.deepEqual(roster, ['Асанова Бермет', 'Касымов Эмир', 'Новикова Ая']);
    assert.equal((await call('GET', '/api/manager/groups/' + old.id)).data.unplaced, false, 'урок группы сохранён');
    const again = await crm.seatAll();
    assert.deepEqual([again.placed, again.moved], [0, 0], 'обмен с CRM больше ничего не двигает');
    assert.equal((await call('POST', `/api/manager/groups/${old.id}/link`, { groupId: neu })).status, 400, 'повторно нельзя');
  } finally { server.close(); }
});

// 25.12, по списку групп Кирилла: «18 группа» (Git #1, 0 учеников) и «Fullstack-18» (10 учеников, урок не задан). Прежнюю группу LMS
// по названию связала пробная группа CRM, ученики ушли в настоящую группу CRM. Связать можно и такую (связана, но пустая)
test('прежняя группа связана с пробной группой CRM и пуста: связать можно, пробная связь уходит архивной группе и не заводится заново', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const old = (await call('POST', '/api/manager/groups', { title: '28 группа', position: 'git/01' })).data;
    await call('POST', `/api/teacher/groups/${old.id}/students`, { students: 'Осмонов Тимур' });
    const db = await getDb();
    const tim = (await db.get("SELECT id FROM students WHERE group_id = ? AND full_name = 'Осмонов Тимур'", [old.id])).id;
    const JUNK = '77777777-8888-4999-8aaa-bbbbbbbbbbbb', REAL = '88888888-9999-4aaa-8bbb-cccccccccccc';
    await crm.apply('groups', 'group.snapshot', ev(9961, 'group.snapshot', { id: JUNK, name: '28 группа', studentCodes: [] }));
    assert.equal((await db.get('SELECT crm_id FROM study_groups WHERE id = ?', [old.id])).crm_id, JUNK, 'связалась по названию с пробной');
    await crm.apply('students', 'student.sale', sale(9962, 'Tm1Os1', 'Тимур Осмонов'));
    await db.run("UPDATE crm_codes SET student_id = ? WHERE code = 'Tm1Os1'", [tim]);
    await crm.apply('groups', 'group.snapshot', ev(9963, 'group.snapshot', { id: REAL, name: 'Fullstack-28', studentCodes: ['Tm1Os1'] }));
    await crm.seatAll();
    const neu = (await db.get('SELECT id FROM study_groups WHERE crm_id = ?', [REAL])).id;
    assert.equal((await db.get('SELECT group_id FROM students WHERE id = ?', [tim])).group_id, neu, 'ученик ушёл в настоящую группу CRM');
    const m = (await call('GET', `/api/manager/groups/${neu}/lms-match`)).data.groups;
    assert.ok(m.some((x) => x.id === old.id), 'пустая связанная прежняя группа в подсказке');
    const r = await call('POST', `/api/manager/groups/${neu}/link`, { groupId: old.id });
    assert.equal(r.status, 200, JSON.stringify(r.data));
    assert.equal((await db.get('SELECT crm_id FROM study_groups WHERE id = ?', [old.id])).crm_id, REAL);
    assert.deepEqual(await db.get('SELECT crm_id, archived FROM study_groups WHERE id = ?', [neu]).then((x) => [x.crm_id, Number(x.archived)]), [JUNK, 1]);
    assert.equal((await db.get('SELECT group_id FROM students WHERE id = ?', [tim])).group_id, old.id);
    const before = (await db.get('SELECT COUNT(*) AS n FROM study_groups')).n;
    await crm.apply('groups', 'group.snapshot', ev(9964, 'group.snapshot', { id: JUNK, name: '28 группа', studentCodes: [] }));
    assert.equal((await db.get('SELECT COUNT(*) AS n FROM study_groups')).n, before, 'пробная группа CRM не завела новую');
    // связанная и с учениками — нельзя
    const other = (await db.get('SELECT id FROM study_groups WHERE crm_id = ?', [REAL])).id;
    await crm.apply('groups', 'group.snapshot', ev(9965, 'group.snapshot', { id: '99999999-aaaa-4bbb-8ccc-dddddddddddd', name: 'Fullstack-29', studentCodes: [] }));
    const n29 = (await db.get("SELECT id FROM study_groups WHERE title = 'Fullstack-29'")).id;
    assert.equal((await call('POST', `/api/manager/groups/${n29}/link`, { groupId: other })).status, 400);
  } finally { server.close(); }
});

// 25.12, Кирилл: «вт-чт-сб 19:00 у 15 группы» — прежнюю «15 группу» связали с Fullstack-14 вместо Fullstack-15. Обмен местами:
// связь, название, учителя и ученики меняются, уроки и расписание остаются при записи. И «19 пока отображать не надо, … как запланированая»
test('перепутанные группы CRM меняются местами; запланированная группа не видна учителю до старта', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const db = await getDb();
    const A = 'a1111111-1111-4111-8111-111111111111', B = 'b2222222-2222-4222-8222-222222222222';
    const old = (await call('POST', '/api/manager/groups', { title: 'Fullstack-34', position: 'react/03' })).data;
    await crm.apply('students', 'student.sale', sale(9971, 'Sw1Aa1', 'Иванов Олег'));
    await crm.apply('groups', 'group.snapshot', ev(9972, 'group.snapshot', { id: A, name: 'Fullstack-34', studentCodes: ['Sw1Aa1'] }));
    await crm.apply('groups', 'group.snapshot', ev(9973, 'group.snapshot', { id: B, name: 'Fullstack-35', studentCodes: [] }));
    await crm.seatAll();
    const other = (await db.get('SELECT id FROM study_groups WHERE crm_id = ?', [B])).id;
    assert.equal((await db.get('SELECT crm_id FROM study_groups WHERE id = ?', [old.id])).crm_id, A);
    await db.run('UPDATE study_groups SET started_at = ? WHERE id = ?', [111, old.id]);
    await db.run('UPDATE study_groups SET started_at = ? WHERE id = ?', [222, other]);
    const r = await call('POST', `/api/manager/groups/${old.id}/swap`, { groupId: other });
    assert.equal(r.status, 200, JSON.stringify(r.data));
    const g1 = (await call('GET', '/api/manager/groups/' + old.id)).data, g2 = (await call('GET', '/api/manager/groups/' + other)).data;
    assert.deepEqual([g1.title, g1.students.length, g1.unplaced], ['Fullstack-35', 0, false], 'история осталась при записи, связь Fullstack-35');
    assert.deepEqual([g2.title, g2.students.map((s) => s.fullName)], ['Fullstack-34', ['Иванов Олег']]);
    assert.equal((await db.get('SELECT crm_id FROM study_groups WHERE id = ?', [old.id])).crm_id, B);
    assert.deepEqual([Number((await db.get('SELECT started_at FROM study_groups WHERE id = ?', [old.id])).started_at), Number((await db.get('SELECT started_at FROM study_groups WHERE id = ?', [other])).started_at)], [222, 111], 'дата старта переходит с группой CRM');
    await crm.seatAll();
    assert.equal((await call('GET', '/api/manager/groups/' + other)).data.students.length, 1, 'обмен с CRM ученика не двигает');
    // запланированная
    const day = new Date(Date.now() + 10 * 86400_000 + 6 * 3600_000).toISOString().slice(0, 10);
    assert.equal((await call('PATCH', '/api/manager/groups/' + other, { startsOn: day })).status, 200);
    assert.equal((await call('GET', '/api/manager/groups/' + other)).data.planned, true);
    assert.ok(!(await call('GET', '/api/teacher/groups')).data.some((g) => g.id === other), 'учителю не видна');
    const board = (await call('GET', '/api/teacher/groups-board?since=0')).data;
    assert.ok(!board.list.some((g) => g.id === other), 'и на доске групп');
    assert.ok((await call('GET', '/api/teacher/groups')).data.some((g) => g.id === old.id));
  } finally { server.close(); }
});

// 25.12 (Кирилл: «У меня ученики криво отображены почему нормально ученики из crm не подгружаются?»): в группе ученик записан
// «Фамилия Имя», CRM прислала «Имя Фамилия» — раньше заводилась вторая запись без прогресса, рядом с прежней
test('ученик уже в группе «Фамилия Имя», CRM прислала «Имя Фамилия»: та же запись, а не двойник', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/teacher/groups', { title: 'Порядок имени', position: 'js/14', students: 'Токтогулов Айбек\nАсанова Бермет' })).data;
    const was = g.students.find((s) => s.fullName === 'Токтогулов Айбек');
    await crm.apply('students', 'student.sale', sale(99501, 'Or1Aa1', 'Айбек Токтогулов'));
    await crm.apply('students', 'student.sale', sale(99502, 'Or2Bb2', 'Айбек Токтогулов')); // тёзка с другим кодом: к чужой записи не привязывать
    await crm.apply('groups', 'group.snapshot', ev(99503, 'group.snapshot', { id: '77777777-2222-4333-8444-555555555555', name: 'Порядок имени', studentCodes: ['Or1Aa1'] }));
    await crm.seatAll();
    const db = await getDb();
    const rows = await db.all('SELECT id, full_name FROM students WHERE group_id = ? AND archived = 0', [g.id]);
    assert.deepEqual(rows.map((r) => r.full_name).sort(), ['Асанова Бермет', 'Токтогулов Айбек'], 'двойника нет');
    assert.equal((await db.get('SELECT student_id FROM crm_codes WHERE code = ?', ['Or1Aa1'])).student_id, was.id, 'код у прежней записи: прогресс при ней');
    assert.equal((await call('POST', '/api/manager/accounts/codes/Or2Bb2/place', { groupId: g.id })).status, 409, 'тёзка с другим кодом не склеивается');
  } finally { server.close(); }
});

// 25.12 (Кирилл: «Сам можешь проанализировать и все исправить по ученикам?»)
test('двойники, которые CRM уже завела, склеиваются сами: прогресс обеих записей, вход и код у прежней; спорные не трогаются', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const db = await getDb();
    const names = ['Токтогулов Айбек', 'Айбек Токтогулов', 'Нурбек уулу Эмир', 'Иванова Анна', 'Анна Иванова'];
    const g = (await call('POST', '/api/teacher/groups', { title: 'Двойники', position: 'js/14', students: names.join('\n') })).data;
    const id = Object.fromEntries((await db.all('SELECT id, full_name FROM students WHERE group_id = ?', [g.id])).map((s) => [s.full_name, s.id]));
    const [old, twin, emir] = [id['Токтогулов Айбек'], id['Айбек Токтогулов'], id['Нурбек Уулу Эмир']];
    // двойник от прежнего кода: код CRM, телефон, вход, работа под новой записью
    for (const [n, c, name, sid] of [[1, 'Tw1Aa1', 'Айбек Токтогулов', twin], [2, 'Tw2Bb2', 'Нурбек уулу Азамат', null], [3, 'Tw3Cc3', 'Иванова Анна', id['Иванова Анна']], [4, 'Tw4Dd4', 'Анна Иванова', id['Анна Иванова']]]) {
      await crm.apply('students', 'student.sale', { ...sale(99600 + n, c, name), phone: '+99670099960' + n });
      if (sid) await db.run('UPDATE crm_codes SET student_id = ? WHERE code = ?', [sid, c]);
    }
    const { a } = (await call('POST', '/api/account/login', { login: '0700999601', password: '0000' })).data;
    assert.ok(a, 'вход по телефону');
    for (const [st, m] of [[old, 'm1'], [old, 'm2'], [twin, 'm2'], [twin, 'm3']]) await db.run('INSERT INTO gitsim_progress (student_id, mission, done, total, updated_at) VALUES (?, ?, 1, 2, 1)', [st, m]);
    await crm.apply('groups', 'group.snapshot', ev(99610, 'group.snapshot', { id: '88888888-2222-4333-8444-555555555555', name: 'Двойники', studentCodes: ['Tw1Aa1', 'Tw2Bb2', 'Tw3Cc3', 'Tw4Dd4'] }));
    const out = await crm.seatAll();
    assert.equal(out.joined, 1, JSON.stringify(out));
    assert.deepEqual([(await db.get("SELECT student_id FROM crm_codes WHERE code = 'Tw1Aa1'")).student_id, (await db.get('SELECT student_id FROM student_accounts WHERE token = ?', [a])).student_id], [old, old], 'код и вход у прежней записи');
    assert.deepEqual((await db.all('SELECT mission FROM gitsim_progress WHERE student_id = ? ORDER BY mission', [old])).map((x) => x.mission), ['m1', 'm2', 'm3'], 'сделанное под обеими записями вместе');
    const gone = await db.get('SELECT archived, left_reason FROM students WHERE id = ?', [twin]);
    assert.deepEqual([Number(gone.archived), gone.left_reason], [1, 'mistake'], 'двойник в архиве, не удалён и не «ушёл» для удержания');
    assert.equal((await db.get('SELECT phone FROM students WHERE id = ?', [old])).phone, '+996700999601');
    assert.equal(Number((await db.get('SELECT COUNT(*) AS n FROM crm_codes WHERE student_id = ?', [emir])).n), 0, '«Нурбек уулу Азамат» не привязан к «Нурбек уулу Эмир»');
    assert.deepEqual(out.skipped, []);
    assert.equal((await db.get("SELECT s.full_name FROM crm_codes c JOIN students s ON s.id = c.student_id WHERE c.code = 'Tw2Bb2'")).full_name, 'Азамат Нурбек Уулу', '26.12: в группе из CRM сразу, своя запись');
    assert.equal(Number((await db.get('SELECT COUNT(*) AS n FROM crm_codes WHERE student_id = ?', [emir])).n), 0);
    for (const n of ['Иванова Анна', 'Анна Иванова']) assert.equal(Number((await db.get('SELECT archived FROM students WHERE id = ?', [id[n]])).archived), 0, 'у обеих свой код: разные люди');
    assert.equal((await crm.seatAll()).joined, 0, 'повтор ничего не меняет');
  } finally { server.close(); }
});
test('в CRM одно имя: ученик сразу в группе, фамилию спросит кабинет; похожий уже есть — всё равно в группе из CRM', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const db = await getDb();
    const g = (await call('POST', '/api/teacher/groups', { title: 'Одно имя', position: 'js/14', students: 'Асанова Алина\nПетров Пётр' })).data;
    for (const [n, c, name] of [[1, 'On1Aa1', 'Бекзат'], [2, 'On2Bb2', 'Алина'], [3, 'On3Cc3', 'Жылдыз']]) await crm.apply('students', 'student.sale', { ...sale(99700 + n, c, name), phone: '+99670099970' + n });
    await crm.apply('groups', 'group.snapshot', ev(99710, 'group.snapshot', { id: '99999999-2222-4333-8444-555555555555', name: 'Одно имя', studentCodes: ['On1Aa1', 'On2Bb2', 'On3Cc3'] }));
    await crm.seatAll();
    const list = async () => (await db.all('SELECT full_name FROM students WHERE group_id = ? AND archived = 0 ORDER BY full_name', [g.id])).map((x) => x.full_name).sort();
    // 26.12, Кирилл: «Если например ученик в CRM: Fullstack-18, то у нас он в той же должен быть!»
    assert.deepEqual(await list(), ['Алина', 'Асанова Алина', 'Бекзат', 'Жылдыз', 'Петров Пётр']);
    // CRM дописала фамилию: это прежняя «Асанова Алина» — одна запись, код у неё
    await crm.apply('students', 'student.sale', sale(99715, 'On2Bb2', 'Алина Асанова'));
    await crm.seatAll();
    assert.deepEqual(await list(), ['Асанова Алина', 'Бекзат', 'Жылдыз', 'Петров Пётр']);
    assert.equal((await db.get("SELECT student_id FROM crm_codes WHERE code = 'On2Bb2'")).student_id, g.students.find((s) => s.lastName === 'Асанова').id);
    // ученик входит: урок не ждёт, кабинет спрашивает фамилию один раз
    const { a } = (await call('POST', '/api/account/login', { login: '0700999701', password: '0000' })).data;
    const s1 = (await call('POST', '/api/account/state', { a })).data;
    assert.deepEqual([s1.step, s1.needName], ['ready', true]);
    assert.equal((await call('POST', '/api/account/activate', { a, name: 'Бекзат' })).status, 400, 'нужны фамилия и имя');
    const s2 = (await call('POST', '/api/account/activate', { a, name: 'Усенов Бекзат' })).data;
    assert.deepEqual([s2.step, s2.needName, s2.name], ['ready', false, 'Усенов Бекзат']);
    await call('POST', '/api/account/activate', { a, name: 'Чужой Человек' });
    // формат менеджер меняет и без фамилии; CRM дописала фамилию — она появляется и у нас
    const zh = await db.get("SELECT id FROM students WHERE full_name = 'Жылдыз' AND group_id = ?", [g.id]);
    assert.equal((await call('PATCH', '/api/manager/students/' + zh.id, { mode: 'online' })).status, 200);
    await crm.apply('students', 'student.sale', sale(99720, 'On3Cc3', 'Осмонова Жылдыз'));
    await crm.seatAll();
    assert.deepEqual(await list(), ['Асанова Алина', 'Осмонова Жылдыз', 'Петров Пётр', 'Усенов Бекзат'], 'второй раз имя сам ученик не меняет');
  } finally { server.close(); }
});
// 26.12: снимок Кирилла — «Адилет» без группы, «в CRM: Fullstack-18», потому что в группе уже был «Адилет Талантбекович» со своим кодом
test('тёзки из CRM: каждый в своей группе своей записью, повтор ничего не меняет', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const db = await getDb();
    const codes = [['Nm1Aa1', 'Адилет Талантбекович'], ['Nm2Bb2', 'Адилет'], ['Nm3Cc3', 'Адилет'], ['Nm4Dd4', 'Иванов Пётр'], ['Nm5Ee5', 'Иванов Пётр'], ['Nm6Ff6', 'Пётр Иванов']];
    for (const [i, [c, name]] of codes.entries()) await crm.apply('students', 'student.sale', { ...sale(99800 + i, c, name), phone: '+99670099980' + i });
    await crm.apply('groups', 'group.snapshot', ev(99810, 'group.snapshot', { id: 'aaaaaaaa-2222-4333-8444-555555555555', name: 'Тёзки', studentCodes: codes.map(([c]) => c) }));
    const out = await crm.seatAll();
    assert.deepEqual(out.skipped, []);
    const rows = async () => db.all("SELECT s.id, s.full_name, s.name_key, c.code FROM crm_codes c JOIN students s ON s.id = c.student_id JOIN study_groups g ON g.id = s.group_id WHERE c.code LIKE 'Nm%' AND g.title = 'Тёзки' AND s.archived = 0 ORDER BY c.code");
    const was = await rows();
    assert.equal(was.length, 6, JSON.stringify(was));
    assert.equal(new Set(was.map((x) => x.id)).size, 6, 'у каждого кода своя запись');
    assert.equal(new Set(was.map((x) => x.name_key)).size, 6, 'посещаемость их не путает: ' + JSON.stringify(was));
    assert.deepEqual(was.map((x) => x.full_name).filter((n) => /-Б/.test(n)).length >= 2, true);
    await crm.seatAll();
    assert.deepEqual(await rows(), was);
    // второй «Адилет» входит, и кабинет спрашивает у него фамилию
    const { a } = (await call('POST', '/api/account/login', { login: '0700999802', password: '0000' })).data;
    assert.equal((await call('POST', '/api/account/state', { a })).data.needName, true);
    assert.equal((await call('POST', '/api/account/activate', { a, name: 'Усенов Адилет' })).data.name, 'Усенов Адилет');
  } finally { server.close(); }
});
