// Новая пустая база (24.12, Кирилл: «Есть дофига свободных токенов. Надо дорабатывать платформу»): ошибки, найденные проверкой
// пути «регистрация → код CRM → менеджер ставит в группу». Сценарий: docs/SCENARIOS.md «Ученик регистрируется и активирует аккаунт кодом из CRM»
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { startServer } from './helpers.js';
import { getDb } from '../../server/db.js';
import * as crm from '../../server/services/crm-events.js';
import * as acc from '../../server/services/accounts.js';
import * as crmApi from '../../server/services/crm.js';

const ev = (id, code, name, extra = {}) => ({ id, type: 'student.sale', at: '2026-12-24T10:00:00Z', code, name, phone: null, status: 'paid', reason: null, ...extra });
const accountOf = async (a) => (await getDb()).get('SELECT * FROM student_accounts WHERE token = ?', [a]);
const SLOT = [{ d: 1, t: '17:00' }, { d: 3, t: '17:00' }, { d: 5, t: '17:00' }];

test('класс за одним Wi-Fi: чужие неверные коды и пароли не закрывают вход и активацию остальным; 25 регистраций за минуту', async () => {
  const ip = '10.9.9.9';
  // 40 учеников с одного адреса ошиблись в коде по разу (раньше после 30 закрывалось всем на 15 минут)
  for (let i = 0; i < 40; i++) {
    const { a } = await acc.register({ login: 'wifi' + i, password: 'secret-123' });
    await assert.rejects(acc.activate(a, { code: 'Zz' + String(i).padStart(4, '0') }, ip), /Такого кода нет/);
  }
  await crm.apply('students', 'student.sale', ev(9001, 'Wf1Fi2', 'Асанов Бек'));
  const { a } = await acc.register({ login: 'wifi-ok', password: 'secret-123' });
  assert.equal((await acc.activate(a, { code: 'Wf1Fi2' }, ip)).step, 'group', 'верный код проходит');
  // и пароль: 40 неверных входов с адреса (раньше после 32 закрывалось всем)
  for (let i = 0; i < 40; i++) await assert.rejects(acc.login({ login: 'wifi' + i, password: 'wrong-pass' }, ip), /не подошли/);
  assert.ok((await acc.login({ login: 'wifi-ok', password: 'secret-123' }, ip)).a, 'верный пароль проходит');
  // свой счётчик у аккаунта остаётся: 10 неверных кодов одного аккаунта — пауза
  const { a: x } = await acc.register({ login: 'wifi-brute', password: 'secret-123' });
  for (let i = 0; i < 10; i++) await assert.rejects(acc.activate(x, { code: 'Yy' + String(i).padStart(4, '0') }, '10.1.1.1'));
  await assert.rejects(acc.activate(x, { code: 'Wf1Fi2' }, '10.1.1.1'), /Подождите 15 минут/);

  const { call, server } = await startServer();
  try {
    for (let i = 0; i < 25; i++) assert.equal((await call('POST', '/api/account/register', { login: 'reg' + i, password: 'secret-123' })).status, 200, 'регистрация ' + i);
  } finally { server.close(); }
});

test('код выдали только что, CRM ещё не забрана (забирали меньше минуты назад): сайт забирает заново, код подходит сразу', async () => {
  process.env.STUDENT_EVENTS_TOKEN = 'x'.repeat(40);
  try {
    const fresh = ev(9101, 'Nw1Sy2', 'Касымов Эрлан');
    const io = (events) => (url, opts) => {
      const s = new EventEmitter(); let any;
      s.onAny = (fn) => { any = fn; }; s.disconnect = () => {};
      s.connect = () => setTimeout(() => { s.emit('ready', { since: opts.auth.since ?? 0 }); for (const e of url.endsWith('students') ? events : []) any?.(e.type, e); }, 5);
      return s;
    };
    await crm.sync({ connect: io([]) }); // кто-то только что забрал: следующие полминуты sync() пропускает
    const { a } = await acc.register({ login: 'fresh', password: 'secret-123' });
    const s = await acc.activate(a, { code: 'Nw1Sy2' }, '10.2.2.2', Date.now(), { connect: io([fresh]) });
    assert.equal(s.step, 'group');
  } finally { delete process.env.STUDENT_EVENTS_TOKEN; }
});

test('менеджер: тот же человек с другим порядком слов не задваивается; без фамилии менеджер дописывает её; телефон из CRM у ученика', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const g = (await call('POST', '/api/manager/groups', { title: 'Группа П', position: 'js/14', students: 'Петров Пётр' })).data;
    // CRM пишет «Пётр Петров» (имя первым)
    await crm.apply('students', 'student.sale', ev(9201, 'Pt1Pt2', 'Пётр Петров', { phone: '+996 555 12-34-56' }));
    const { a } = await acc.register({ login: 'petr', password: 'secret-123' });
    assert.equal((await acc.activate(a, { code: 'Pt1Pt2' }, '10.3.3.3')).step, 'group');
    const id = (await accountOf(a)).id;
    assert.equal((await call('POST', `/api/manager/accounts/${id}/place`, { groupId: g.id })).status, 200);
    const after = (await call('GET', '/api/manager/groups/' + g.id)).data;
    assert.equal(after.students.length, 1, 'второй ученик не появился');
    assert.equal((await accountOf(a)).student_id, after.students[0].id, 'аккаунт связан с записью «Петров Пётр»');
    const st = await (await getDb()).get('SELECT phone FROM students WHERE id = ?', [after.students[0].id]);
    assert.equal(st.phone, '+996 555 12-34-56', 'телефон из CRM дошёл до ученика: кнопки WhatsApp есть');

    // в CRM только имя: в «Ждут группу» это видно, менеджер вписывает фамилию при постановке
    await crm.apply('students', 'student.sale', ev(9202, 'Ab1Ek2', 'Айбек'));
    const { a: b } = await acc.register({ login: 'aibek', password: 'secret-123' });
    await acc.activate(b, { code: 'Ab1Ek2' }, '10.3.3.4');
    const w = (await call('GET', '/api/manager/accounts/waiting')).data.list.find((x) => x.code === 'Ab1Ek2');
    assert.equal(w.needsName, true);
    const bad = await call('POST', `/api/manager/accounts/${w.id}/place`, { groupId: g.id });
    assert.equal(bad.status, 400);
    assert.equal(bad.data.field, 'name');
    assert.doesNotMatch(bad.data.error, /строка 1/);
    assert.equal((await call('POST', `/api/manager/accounts/${w.id}/place`, { groupId: g.id, name: 'Асанов Айбек' })).status, 200);
    assert.ok((await call('GET', '/api/manager/groups/' + g.id)).data.students.some((x) => x.fullName === 'Асанов Айбек'));

    // аккаунт уже связан с учеником (прежний код), активирует код CRM позже: телефон тоже доходит
    const g2 = (await call('GET', '/api/manager/groups/' + (await call('POST', '/api/manager/groups', { title: 'Группа Т', position: 'js/14', students: 'Тен Алия' })).data.id)).data;
    await crm.apply('students', 'student.sale', ev(9203, 'Tn1Al2', 'Алия Тен', { phone: '+996700111222' }));
    const { a: c } = await acc.register({ login: 'aliya', password: 'secret-123' });
    await (await getDb()).run('UPDATE student_accounts SET student_id = ? WHERE token = ?', [g2.students[0].id, c]);
    await acc.activate(c, { code: 'Tn1Al2' }, '10.3.3.5');
    assert.equal((await (await getDb()).get('SELECT phone FROM students WHERE id = ?', [g2.students[0].id])).phone, '+996700111222');
  } finally { server.close(); }
});

test('аудитории: группу из архива не вернуть в занятую смену; руководитель не ставит третью группу в смену', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const mk = async (title, schedule) => (await call('POST', '/api/manager/groups', { title, position: 'js/14', ...(schedule ? { schedule } : {}) })).data;
    const A = await mk('Ауд А', SLOT);
    await mk('Ауд Б', SLOT);
    assert.equal((await call('PATCH', '/api/manager/groups/' + A.id, { archived: true })).status, 200);
    await mk('Ауд В', SLOT); // место А свободно
    const back = await call('PATCH', '/api/manager/groups/' + A.id, { archived: false });
    assert.equal(back.status, 409, 'вернуть А — третья группа в две аудитории');
    const D = await mk('Ауд Г');
    assert.equal((await call('PUT', `/api/teacher/groups/${D.id}/schedule`, { schedule: SLOT })).status, 409, 'руководитель тоже');
    assert.equal((await call('PUT', `/api/teacher/groups/${D.id}/schedule`, { schedule: [{ d: 2, t: '10:00' }] })).status, 200, 'своё время вне смен — можно, как и раньше');
  } finally { server.close(); }
});

test('тестовая группа преподавателя не видна менеджеру и CRM, поставить в неё нельзя', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const t = (await call('POST', '/api/teacher/test-student')).data;
    const testId = (await (await getDb()).get('SELECT id FROM study_groups WHERE is_test = 1')).id;
    await call('POST', '/api/manager/groups', { title: 'Настоящая', position: 'js/14' });
    assert.ok(t.code);
    assert.ok(!(await call('GET', '/api/manager/groups')).data.groups.some((g) => g.id === testId), '«Группы»');
    assert.ok(!(await call('GET', '/api/manager/people')).data.groups.some((g) => g.id === testId), '«Ученики» и список для «Поставить в группу»');
    assert.ok(!(await call('GET', '/api/manager/retention')).data.groups.some((g) => g.id === testId), '«Удержание»');
    assert.ok(!(await crmApi.groupsList()).groups.some((g) => g.id === testId), 'группы для CRM');
    assert.ok((await call('GET', '/api/teacher/groups')).data.some((g) => g.id === testId), 'у преподавателя она есть');
    await crm.apply('students', 'student.sale', ev(9301, 'Ts1Gr2', 'Иванова Асель'));
    const { a } = await acc.register({ login: 'asel-t', password: 'secret-123' });
    await acc.activate(a, { code: 'Ts1Gr2' }, '10.4.4.4');
    assert.equal((await call('POST', `/api/manager/accounts/${(await accountOf(a)).id}/place`, { groupId: testId })).status, 404);
  } finally { server.close(); }
});
