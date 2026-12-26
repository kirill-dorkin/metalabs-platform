// 27.12: база сама закрывает подключения (Neon засыпает, обновляется). Раньше от этого падал весь сервер
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './helpers.js'; // TEST_DATABASE_URL → DATABASE_URL
import { getDb } from '../../server/db.js';

test('база закрыла подключения: сервер жив, следующий запрос проходит; посреди транзакции — ошибка, а не падение', { skip: !process.env.TEST_DATABASE_URL && 'только PostgreSQL (npm run test:pg)' }, async () => {
  const { default: pg } = await import('pg');
  const db = await getDb();
  const admin = new pg.Client(process.env.TEST_DATABASE_URL);
  await admin.connect();
  const kill = async () => { await admin.query('SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = current_database() AND pid <> pg_backend_pid()'); await new Promise((r) => setTimeout(r, 200)); };
  try {
    await db.get('SELECT 1 AS x');
    await kill();
    assert.equal((await db.get('SELECT 2 AS x')).x, 2);
    await assert.rejects(db.tx(async () => { await db.get('SELECT 3 AS x'); await kill(); await db.get('SELECT 4 AS x'); }));
    assert.equal((await db.get('SELECT 5 AS x')).x, 5, 'оборванное подключение в пул не вернулось');
  } finally { await admin.end(); }
});
