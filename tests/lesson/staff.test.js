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
