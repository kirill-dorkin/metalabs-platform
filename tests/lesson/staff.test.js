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

test('общий пароль — вход владельца; старая метка входа (без id) — тоже владелец', async () => {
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
