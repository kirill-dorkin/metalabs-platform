// Запись урока (22.11, docs/TZ.md 3.5): ссылка YouTube у урока группы, части, «записи нет», запись другой группы.
// Занятия группы (3.2): поправки расписания — отмена и перенос
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';
import { getDb } from '../../server/db.js';

test('таблицы занятий и записей создаются и принимают строки', async () => {
  const { server } = await startServer();
  try {
    const db = await getDb();
    await db.run('INSERT INTO session_changes (group_id, slot_at, kind, to_at, created_at) VALUES (?, ?, ?, ?, ?)', ['g1', 1000, 'move', 2000, 1]);
    await db.run('INSERT INTO lesson_recordings (id, group_id, lesson_id, part, kind, video_id, from_group, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', ['r1', 'g1', 'js/14', 1, 'video', 'dQw4w9WgXcQ', null, 1]);
    assert.equal((await db.get('SELECT to_at FROM session_changes WHERE group_id = ?', ['g1'])).to_at, 2000);
    assert.equal((await db.get('SELECT video_id FROM lesson_recordings WHERE id = ?', ['r1'])).video_id, 'dQw4w9WgXcQ');
  } finally { server.close(); }
});
