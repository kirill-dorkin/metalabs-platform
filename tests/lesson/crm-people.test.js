// Чей номер, чья запись, чья группа (27.12, ночная проверка): CRM меняет номер, приходит брат с тем же номером, тёзка, группы объединены
// на платформе, а CRM о них ещё пишет. Сценарий: docs/SCENARIOS.md «Номер телефона перешёл другому ученику»
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import { getDb } from '../../server/db.js';
import * as crm from '../../server/services/crm-events.js';
import * as merge from '../../server/services/merge.js';
import * as retention from '../../server/services/retention.js';
import * as trials from '../../server/services/trials.js';
import * as staff from '../../server/services/staff.js';

let n = 7000;
const sale = (code, name, phone) => crm.apply('students', 'student.sale', { id: ++n, type: 'student.sale', at: new Date().toISOString(), code, name, phone, status: 'paid', reason: null });
const G = (i) => 'bbbbbbbb-4444-4555-8666-00000000000' + i;
const grp = (i, name, studentCodes, at = Date.now(), x = {}) => crm.apply('groups', 'group.members', { id: ++n, type: 'group.members', at: new Date(at).toISOString(),
  group: { id: G(i), name, studentCodes, revision: 1, course: 'JS', startsOn: '2026-12-01', endsOn: null, note: '', archived: false, mentorId: null, mentor: null, supportId: null, support: null, ...x } });
const seated = async () => (await (await getDb()).all('SELECT s.full_name AS name, g.title FROM students s JOIN study_groups g ON g.id = s.group_id WHERE s.archived = 0 ORDER BY g.title, s.full_name')).map((x) => `${x.title}: ${x.name}`);
const sid = async (code) => (await (await getDb()).get('SELECT COALESCE(a.student_id, c.student_id) AS id FROM crm_codes c LEFT JOIN student_accounts a ON a.crm_code = c.code WHERE c.code = ?', [code])).id;
const run = (name, fn) => test(name, async () => {
  const { call, server } = await startServer();
  const login = (l, password = '0000') => call('POST', '/api/account/login', { login: l, password });
  const who = async (r) => (r.status === 200 ? (await call('POST', '/api/account/state', { a: r.data.a })).data.name : r.status);
  try { await call('POST', '/api/teacher/login', { password: 'secret' }); await fn({ call, login, who }); } finally { server.close(); }
});

run('номер в CRM перешёл другому ученику: каждый входит в свой кабинет, даже если логин запомнен со старым номером', async ({ call, login, who }) => {
  await sale('Nm1Aa1', 'Асанова Алина', '0555 100 001'); await sale('Nm2Bb2', 'Беков Борис', '0555 100 009');
  await grp(1, 'Номера', ['Nm1Aa1', 'Nm2Bb2']); await crm.seatAll();
  const a = (await login('0555100001')).data.a;
  assert.equal(await who({ status: 200, data: { a } }), 'Асанова Алина');
  await sale('Nm1Aa1', 'Асанова Алина', '0555 100 002'); await sale('Nm2Bb2', 'Беков Борис', '0555 100 001');
  assert.equal(await who(await login('0555100001')), 'Беков Борис');
  assert.equal(await who(await login('0555100002')), 'Асанова Алина');
  const db = await getDb();
  assert.match((await db.get('SELECT phone FROM students WHERE id = ?', [await sid('Nm1Aa1')])).phone, /100 002/, 'в карточке новый номер');
  // обмен до 27.12 логин не менял: старый логин с чужим номером всё равно не открывает чужой кабинет
  await db.run("UPDATE student_accounts SET email = 'x' WHERE crm_code = 'Nm2Bb2'"); await db.run("UPDATE student_accounts SET email = '996555100001' WHERE crm_code = 'Nm1Aa1'"); await db.run("DELETE FROM student_accounts WHERE crm_code = 'Nm2Bb2'");
  assert.equal(await who(await login('0555100001')), 'Беков Борис');
  assert.equal(await who(await login('0555100002')), 'Асанова Алина');
  // занять чужой номер логином нельзя
  assert.equal((await call('POST', '/api/account/register', { login: '996555100009', password: 'chuzhoy-1' })).status, 400);
});

run('брат с тем же номером не попадает в кабинет сестры; два нажатия «Войти» сразу — один аккаунт', async ({ login }) => {
  await sale('Br1Aa1', 'Асанова Алина', '0555 200 001');
  const two = await Promise.all([login('0555200001'), login('0555200001')]);
  assert.deepEqual(two.map((r) => r.status), [200, 200]); assert.equal(two[0].data.a, two[1].data.a);
  await sale('Br2Bb2', 'Асанов Борис', '0555 200 001');
  const r = await login('0555200001');
  assert.equal(r.status, 409); assert.match(r.data.error, /несколько учеников/);
});

run('тёзки: у каждого своя запись; перевод в группу, где тёзка со своим кодом, проходит', async ({ login, who }) => {
  await sale('Tz1Aa1', 'Асанов Айбек', '0555 300 001'); await sale('Tz2Bb2', 'Асанов Айбек', '0555 300 002');
  await grp(3, 'Тёзки-1', ['Tz1Aa1']); await crm.seatAll();
  await login('0555300002');
  await grp(3, 'Тёзки-1', ['Tz1Aa1', 'Tz2Bb2']); await crm.seatAll();
  assert.notEqual(await sid('Tz1Aa1'), await sid('Tz2Bb2'));
  assert.equal(await who(await login('0555300001')), 'Асанов Айбек');
  await sale('Tz3Cc3', 'Асанов Айбек', '0555 300 003');
  await grp(4, 'Тёзки-2', ['Tz3Cc3']); await crm.seatAll();
  await grp(4, 'Тёзки-2', ['Tz3Cc3', 'Tz1Aa1']); await crm.seatAll();
  assert.deepEqual((await seated()).filter((x) => /^Тёзки-2/.test(x)), ['Тёзки-2: Асанов Айбек', 'Тёзки-2: Асанов Айбек-В']);
});

run('объединённые на платформе группы: событие CRM о влитой группе их не разъединяет', async () => {
  await sale('Ob1Aa1', 'Баров Ученик', null); await sale('Ob2Bb2', 'Варов Ученик', null); await sale('Ob3Cc3', 'Гаров Ученик', null);
  await grp(5, 'Объед-1', ['Ob1Aa1']); await grp(6, 'Объед-2', ['Ob2Bb2']); await crm.seatAll();
  const id = async (t) => (await (await getDb()).get('SELECT id FROM study_groups WHERE title = ?', [t])).id, two = await id('Объед-2');
  const m = await merge.merge(await id('Объед-1'), two);
  await grp(6, 'Объед-2', ['Ob2Bb2', 'Ob3Cc3'], Date.now(), { revision: 2 }); await crm.seatAll();
  assert.deepEqual((await seated()).filter((x) => /^Объед/.test(x)), ['Объед-1: Баров Ученик', 'Объед-1: Варов Ученик', 'Объед-1: Гаров Ученик']);
  await merge.undo(m.id); await crm.seatAll();
  assert.ok((await seated()).includes('Объед-2: Варов Ученик'), 'объединение отменили: снова своя группа');
});

run('повторное обучение: заморозить можно и в группе с прежней записью; опоздавшее событие CRM не отменяет заморозку; отзыв и ответ остаются у ученика', async ({ call }) => {
  await sale('Pv1Aa1', 'Орозова Айым', null);
  await grp(7, 'Повтор-1', ['Pv1Aa1']); await grp(8, 'Повтор-2', []); await crm.seatAll();
  const db = await getDb(), g2 = (await db.get("SELECT id FROM study_groups WHERE title = 'Повтор-2'")).id, first = await sid('Pv1Aa1');
  await db.run('INSERT INTO student_reviews (id, student_id, group_id, rating, text, at) VALUES (?, ?, ?, ?, ?, ?)', ['rv1', first, g2, 5, 'Нравится', Date.now()]);
  await call('POST', `/api/manager/students/${first}/restudy`, { groupId: g2, reason: 'again' }).then((r) => r.status === 200 || merge.restudy(first, g2, null, Date.now(), { reason: 'other', note: 'заново' }));
  const second = await sid('Pv1Aa1');
  assert.notEqual(second, first);
  assert.equal((await db.get("SELECT student_id FROM student_reviews WHERE id = 'rv1'")).student_id, second);
  await new Promise((r) => setTimeout(r, 5));
  await grp(8, 'Повтор-2', ['Pv1Aa1']); await new Promise((r) => setTimeout(r, 5));
  await grp(7, 'Повтор-1', ['Pv1Aa1']); await crm.seatAll();
  assert.ok((await seated()).includes('Повтор-1: Орозова Айым'));
  await merge.freeze(second, { why: 'other', note: 'уезжает', until: Date.now() + 30 * 864e5 });
  await grp(8, 'Повтор-2', ['Pv1Aa1'], Date.now() - 2 * 3600_000); await crm.seatAll();
  assert.ok(!(await seated()).some((x) => /Орозова/.test(x)), 'событие старше заморозки её не отменяет');
});

run('удержание: перевели по ошибке и вернули — ученик по-прежнему из первого набора', async () => {
  await sale('Ud1Aa1', 'Первый Ученик', null); await sale('Ud2Bb2', 'Второй Ученик', null);
  await grp(1, 'Уд-1', ['Ud1Aa1', 'Ud2Bb2'], Date.now(), { startsOn: new Date().toISOString().slice(0, 10) }); await grp(2, 'Уд-2', []); await crm.seatAll();
  const db = await getDb(), g = async (t) => (await db.get('SELECT id FROM study_groups WHERE title = ?', [t])).id, st = await sid('Ud1Aa1');
  const cohort = async () => { const x = (await retention.overview()).groups.find((y) => y.title === 'Уд-1'); return [x.cohort, x.kept]; };
  const before = await cohort();
  await merge.moveStudent(st, await g('Уд-2'), Date.now(), null, { system: 'crm' }); await new Promise((r) => setTimeout(r, 5));
  await merge.moveStudent(st, await g('Уд-1'), Date.now(), null, { system: 'crm' });
  assert.deepEqual(await cohort(), before);
});

run('два пробных в день: вечерний ещё впереди, «не пришёл» не пишем; пробный перенесли — преподаватель остаётся', async () => {
  const H = 3600_000, noon = Date.UTC(2026, 11, 29, 6), eve = noon + 6 * H, now = noon + 2.5 * H, db = await getDb();
  await trials.saveSignups([{ id: 'tr-e', name: 'Вечерний', phone: '0555400001', at: eve }], noon - 24 * H);
  await db.run('INSERT INTO live_rooms (code, lesson_id, teacher_id, created_at, started_at, state, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)', ['trialnoon1', 'free/01', 'root', noon, noon, '{}', noon]).catch(() => {});
  assert.equal((await trials.signupsWithResult(noon - 24 * H, eve + H, now))[0].came, null);
  const t = await staff.create({ name: 'Пробный Учитель', login: 'cp-tr', role: 'teacher' });
  await trials.assign({ id: 'root' }, eve, t.id, now);
  await trials.saveSignups([{ id: 'tr-e', name: 'Вечерний', phone: '0555400001', at: eve + H }], now);
  assert.equal((await db.get('SELECT teacher_id FROM trial_teachers WHERE at = ?', [eve + H]))?.teacher_id, t.id);
});
