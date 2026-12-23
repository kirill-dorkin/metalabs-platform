// Свои входы и роли (23.11, docs/TZ.md §0, §1, §3.0): сотрудники, учитель у группы, учитель видит только свои группы
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import { getDb } from '../../server/db.js';

test('таблица сотрудников и учитель у группы', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const db = await getDb();
    await db.run('INSERT INTO staff (id, name, login, role, pass_hash, active, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)', ['s1', 'Учитель Один', 'one', 'teacher', 'x', 1]);
    assert.equal((await db.get('SELECT role FROM staff WHERE login = ?', ['one'])).role, 'teacher');
    const g = (await call('POST', '/api/teacher/groups', { title: 'С учителем', students: 'Асанова Алина' })).data;
    await db.run('UPDATE study_groups SET teacher_id = ? WHERE id = ?', ['s1', g.id]);
    assert.equal((await db.get('SELECT teacher_id FROM study_groups WHERE id = ?', [g.id])).teacher_id, 's1');
  } finally { server.close(); }
});

// ───────── Task 2: вход сотрудника своим логином
import * as staff from '../../server/services/staff.js';
import { helperKey } from '../../server/auth.js';

test('вход сотрудника: имя и роль в /me; неверный логин и неверный пароль — одинаковый ответ; отключённый — выход', async () => {
  const { call, server } = await startServer();
  try {
    const t = await staff.create({ name: 'Айбек Учитель', login: 'Aibek', role: 'teacher' });
    assert.match(t.password, /^\S{10}$/, 'пароль 10 знаков — показывается один раз');
    const db = await getDb();
    assert.ok(!(await db.get('SELECT pass_hash FROM staff WHERE id = ?', [t.id])).pass_hash.includes(t.password), 'в базе — только отпечаток');
    const bad1 = await call('POST', '/api/teacher/login', { login: 'aibek', password: 'не тот' });
    const bad2 = await call('POST', '/api/teacher/login', { login: 'нет-такого', password: 'не тот' });
    assert.equal(bad1.status, 401); assert.deepEqual(bad1.data, bad2.data, 'не подсказываем, что логин есть');
    const ok = await call('POST', '/api/teacher/login', { login: ' AIBEK ', password: t.password });
    assert.equal(ok.status, 200);
    const me = (await call('GET', '/api/teacher/me')).data;
    assert.deepEqual([me.teacher, me.user.name, me.user.role], [true, 'Айбек Учитель', 'teacher']);
    await staff.setActive(t.id, false);
    assert.equal((await call('GET', '/api/teacher/groups')).status, 401, 'отключили — вход закрыт сразу');
  } finally { server.close(); }
});

test('общий пароль — вход владельца; ключ помощника владельца — тоже владелец', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    assert.equal((await call('GET', '/api/teacher/me')).data.user.role, 'owner');
    const old = await call('GET', '/api/teacher/me', undefined, { cookie: 'ml_teacher=' + helperKey() });
    assert.equal(old.data.user.role, 'owner');
  } finally { server.close(); }
});

test('подбор пароля сотрудника: после 5 ошибок — 429', async () => {
  const { call, server } = await startServer();
  try {
    await staff.create({ name: 'Подбор', login: 'brute', role: 'teacher' });
    let last;
    for (let i = 0; i < 6; i++) last = await call('POST', '/api/teacher/login', { login: 'brute', password: 'x' + i }, { 'x-forwarded-for': '10.9.9.9' });
    assert.equal(last.status, 429);
  } finally { server.close(); }
});

// 28.11 (известная проблема с 24.11): ошибки считались по адресу — 5 неверных паролей из Wi-Fi школы закрывали вход всем с этого адреса,
// ученик мог закрыть вход преподавателю. Теперь — по адресу и логину: закрыт только тот вход, который подбирали
test('подбор пароля из Wi-Fi школы закрывает только подбираемый вход: учитель со своим логином входит с того же адреса', async () => {
  const { call, server } = await startServer();
  try {
    const t = await staff.create({ name: 'Учитель В Классе', login: 'class-t', role: 'teacher' });
    const SCHOOL = { 'x-forwarded-for': '10.7.7.7' };
    for (let i = 0; i < 6; i++) await call('POST', '/api/teacher/login', { password: 'угадай' + i }, SCHOOL); // общий пароль
    for (let i = 0; i < 6; i++) await call('POST', '/api/teacher/login', { login: 'nobody', password: 'x' + i }, SCHOOL);
    assert.equal((await call('POST', '/api/teacher/login', { password: 'secret' }, SCHOOL)).status, 429, 'подбираемый вход закрыт');
    assert.equal((await call('POST', '/api/teacher/login', { login: 'class-t', password: t.password }, SCHOOL)).status, 200, 'учитель входит');
  } finally { server.close(); }
});

// ───────── Task 3: учитель видит только свои группы (сервер, а не только экран)
test('учитель видит только свои группы: списки, «Сегодня», дела, ученики; чужая группа и её ученик — 404; назначать — нельзя', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' }); // владелец
    const t = await staff.create({ name: 'Учитель Свой', login: 'own-t', role: 'teacher' });
    const mine = (await call('POST', '/api/teacher/groups', { title: 'Моя группа', position: 'js/14', students: 'Асанова Алина' })).data;
    const other = (await call('POST', '/api/teacher/groups', { title: 'Чужая группа', position: 'js/14', students: 'Беков Тимур' })).data;
    assert.equal((await call('PUT', `/api/teacher/groups/${mine.id}/teacher`, { teacherId: t.id })).status, 200, 'владелец назначает');
    await call('POST', '/api/teacher/logout');
    await call('POST', '/api/teacher/login', { login: 'own-t', password: t.password });
    const ids = (await call('GET', '/api/teacher/groups')).data.map((g) => g.id);
    assert.ok(ids.includes(mine.id) && !ids.includes(other.id), 'список групп — только свои');
    assert.ok(!(await call('GET', '/api/teacher/groups-board')).data.list.some((g) => g.id === other.id), '«Сегодня» — только свои');
    assert.ok(!(await call('GET', '/api/teacher/todo')).data.some((x) => x.group === other.id), 'дела — только свои');
    assert.equal((await call('GET', `/api/teacher/groups/${other.id}`)).status, 404, 'чужая группа — как будто её нет');
    assert.equal((await call('GET', `/api/teacher/students/${other.students[0].id}/report`)).status, 404, 'чужой ученик — 404');
    assert.equal((await call('GET', `/api/teacher/groups/${mine.id}`)).status, 200, 'своя — открывается');
    assert.equal((await call('PUT', `/api/teacher/groups/${mine.id}/teacher`, { teacherId: null })).status, 403, 'учитель не назначает');
    // настройки группы — у руководителя: учитель не переименовывает, не архивирует, не меняет расписание, не объединяет (сервер, не только экран)
    assert.equal((await call('PATCH', `/api/teacher/groups/${mine.id}`, { title: 'Взлом' })).status, 403);
    assert.equal((await call('PUT', `/api/teacher/groups/${mine.id}/schedule`, { schedule: [] })).status, 403);
    assert.equal((await call('POST', `/api/teacher/groups/${mine.id}/merge`, { from: other.id })).status, 403);
    assert.equal((await call('GET', '/api/teacher/staff')).status, 403, 'сотрудников учитель не видит');
    // 27.11 (Кирилл по снимку кнопки «Новая группа»: «Учитель не должен иметь возможность создавать группу»): группы заводят руководитель и владелец
    assert.equal((await call('POST', '/api/teacher/groups', { title: 'Своя новая', position: 'js/14', students: 'Касымов Арсен' })).status, 403, 'учитель не создаёт группу');
    assert.ok(!(await call('GET', '/api/teacher/groups?archived=1')).data.some((g) => g.title === 'Своя новая'), 'группа не появилась');
  } finally { server.close(); }
});

// найдено проверкой безопасности (23.11): новый пароль закрывает старые входы; отключённый не видит заметки преподавателя к слайдам
test('новый пароль — старый вход закрыт; отключённый сотрудник — как ученик и для слайдов', async () => {
  const { call, server } = await startServer();
  try {
    const t = await staff.create({ name: 'Сброс', login: 'reset-me', role: 'teacher' });
    await call('POST', '/api/teacher/login', { login: 'reset-me', password: t.password });
    assert.equal((await call('GET', '/api/teacher/me')).data.teacher, true);
    await staff.resetPassword(t.id);
    staff.forget(t.id);
    assert.equal((await call('GET', '/api/teacher/me')).data.teacher, false, 'после нового пароля старый вход не действует');
    // отключённый: метка входа подписана верно, но isTeacher спрашивает базу
    const { isTeacher, issueCookie } = await import('../../server/auth.js');
    const t2 = await staff.create({ name: 'Отключат', login: 'off-me', role: 'teacher' });
    const u2 = await staff.check('off-me', t2.password);
    let header = '';
    issueCookie({ setHeader: (k, v) => { header = v; } }, false, u2.uid ?? u2.id);
    const req = { headers: { cookie: header.split(';')[0] } };
    assert.equal(await isTeacher(req), true, 'включён — сотрудник');
    await staff.setActive(t2.id, false);
    assert.equal(await isTeacher(req), false, 'отключён — уже не сотрудник (заметки к слайдам не видит)');
  } finally { server.close(); }
});

// 23.12, Кирилл: «Надо, что бы я мог и роль менять а то я неправильно добавил и ничего не могу испраить»
test('исправить имя и роль сотрудника: только руководитель и владелец; роль сразу в силе; преподавателя с группами — сначала снять', async () => {
  const { call, server } = await startServer();
  try {
    await call('POST', '/api/teacher/login', { password: 'secret' });
    const t = (await call('POST', '/api/teacher/staff', { name: 'Ошибкин', login: 'fix-t', role: 'teacher' })).data;
    const h = (await call('POST', '/api/teacher/staff', { name: 'Руководитель', login: 'fix-h', role: 'head' })).data;
    const r = await call('POST', `/api/teacher/staff/${t.id}`, { name: 'Ошибкина Айгуль', role: 'manager' });
    assert.equal(r.status, 200, JSON.stringify(r.data));
    assert.deepEqual([r.data.name, r.data.role], ['Ошибкина Айгуль', 'manager']);
    assert.equal((await call('POST', `/api/teacher/staff/${t.id}`, { role: 'boss' })).status, 400);
    assert.equal((await call('POST', `/api/teacher/staff/${t.id}`, { name: ' ' })).status, 400);
    assert.equal((await call('POST', '/api/teacher/staff/nobody', { name: 'X' })).status, 404);
    // преподаватель у группы: роль не меняется, пока его не сняли
    assert.equal((await call('POST', `/api/teacher/staff/${t.id}`, { role: 'teacher' })).data.role, 'teacher');
    const g = (await call('POST', '/api/teacher/groups', { title: 'Группа Ошибкиной', students: 'Асанова Алина' })).data;
    await call('PUT', `/api/teacher/groups/${g.id}/teacher`, { teacherId: t.id });
    const busy = await call('POST', `/api/teacher/staff/${t.id}`, { role: 'manager' });
    assert.equal(busy.status, 400);
    assert.match(busy.data.error, /Группа Ошибкиной/);
    assert.equal((await call('POST', `/api/teacher/staff/${t.id}`, { name: 'Только имя' })).status, 200, 'имя — можно');
    await call('POST', '/api/teacher/logout');
    // новая роль — сразу: преподаватель, ставший менеджером, в кабинет преподавателя не входит
    await call('POST', '/api/teacher/login', { password: 'secret' });
    await call('PUT', `/api/teacher/groups/${g.id}/teacher`, { teacherId: null });
    assert.equal((await call('POST', `/api/teacher/staff/${t.id}`, { role: 'manager' })).status, 200);
    await call('POST', '/api/teacher/logout');
    await call('POST', '/api/teacher/login', { login: 'fix-t', password: t.password });
    assert.equal((await call('GET', '/api/teacher/groups')).status, 403, 'менеджеру — только кабинет менеджера');
    assert.equal((await call('POST', `/api/teacher/staff/${h.id}`, { role: 'teacher' })).status, 403, 'менять роли — не менеджеру');
  } finally { server.close(); }
});
