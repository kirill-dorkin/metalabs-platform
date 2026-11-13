// Тесты уроков, групп и посещаемости на PostgreSQL: каждый файл — на своей чистой базе (как требует tests/lesson/helpers.js).
// PG_ADMIN_URL — подключение с правом создавать базы (в CI: postgres://postgres:postgres@localhost:5432/postgres).
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import pg from 'pg';

const admin = process.env.PG_ADMIN_URL;
if (!admin) { console.error('Задайте PG_ADMIN_URL'); process.exit(1); }
const files = fs.readdirSync('tests/lesson').filter((f) => f.endsWith('.test.js')).map((f) => 'tests/lesson/' + f);
let failed = 0;
for (const [i, file] of files.entries()) {
  const name = 'mlp_test_' + i;
  const c = new pg.Client({ connectionString: admin });
  await c.connect();
  await c.query(`DROP DATABASE IF EXISTS ${name}`);
  await c.query(`CREATE DATABASE ${name}`);
  await c.end();
  const url = new URL(admin); url.pathname = '/' + name;
  try { execFileSync('node', ['--test', file], { stdio: 'inherit', env: { ...process.env, TEST_DATABASE_URL: url.toString() } }); }
  catch { failed++; }
}
process.exit(failed ? 1 : 0);
