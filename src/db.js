// Хранилище. Без DATABASE_URL — локальный файл SQLite (встроенный node:sqlite).
// С DATABASE_URL (postgres://…) — PostgreSQL, например Neon для Vercel.
import fs from 'node:fs';
import path from 'node:path';

const SCHEMA = (big) => [
  `CREATE TABLE IF NOT EXISTS groups (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    roster TEXT NOT NULL,
    created_at ${big} NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    group_id TEXT NOT NULL,
    lesson_id TEXT NOT NULL,
    title TEXT NOT NULL,
    code TEXT NOT NULL UNIQUE,
    status TEXT NOT NULL,
    duration_min INTEGER NOT NULL,
    created_at ${big} NOT NULL,
    closed_at ${big}
  )`,
  `CREATE TABLE IF NOT EXISTS attempts (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL,
    token TEXT NOT NULL UNIQUE,
    full_name TEXT NOT NULL,
    name_key TEXT NOT NULL,
    status TEXT NOT NULL,
    created_at ${big} NOT NULL,
    deadline_at ${big} NOT NULL,
    finished_at ${big},
    layout TEXT NOT NULL,
    answers TEXT NOT NULL,
    result TEXT,
    percent REAL
  )`,
  `CREATE INDEX IF NOT EXISTS sessions_group ON sessions(group_id)`,
  `CREATE INDEX IF NOT EXISTS attempts_session ON attempts(session_id)`,
];

let dbPromise = null;

export function getDb() {
  if (!dbPromise) {
    // На Vercel диск только для чтения — без Postgres хранить нечего
    if (!process.env.DATABASE_URL && process.env.VERCEL) return Promise.reject(new Error('На сервере не задан DATABASE_URL — подключите Postgres (Neon).'));
    dbPromise = process.env.DATABASE_URL ? openPostgres(process.env.DATABASE_URL) : openSqlite();
    dbPromise.catch(() => { dbPromise = null; }); // не запоминать неудачное подключение
  }
  return dbPromise;
}

// Для тестов: начать с новой базы
export function resetDbForTests() { dbPromise = null; }

async function openSqlite() {
  const { DatabaseSync } = await import('node:sqlite');
  const file = process.env.SQLITE_PATH || path.resolve('data', 'ml-quiz.sqlite');
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  if (file !== ':memory:') db.exec('PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;');
  for (const sql of SCHEMA('INTEGER')) db.exec(sql);
  const clean = (params) => params.map((p) => (p === undefined ? null : typeof p === 'boolean' ? Number(p) : p));
  return {
    kind: 'sqlite',
    file,
    async all(sql, params = []) { return db.prepare(sql).all(...clean(params)).map((r) => ({ ...r })); },
    async get(sql, params = []) { const r = db.prepare(sql).get(...clean(params)); return r ? { ...r } : undefined; },
    async run(sql, params = []) { const r = db.prepare(sql).run(...clean(params)); return { changes: Number(r.changes) }; },
  };
}

async function openPostgres(url) {
  const pg = (await import('pg')).default;
  pg.types.setTypeParser(20, (v) => Number(v));
  pg.types.setTypeParser(1700, (v) => Number(v));
  const pool = new pg.Pool({
    connectionString: url,
    max: Number(process.env.PG_POOL_MAX || 3),
    ssl: /sslmode=disable|localhost|127\.0\.0\.1/.test(url) ? false : { rejectUnauthorized: false },
  });
  for (const sql of SCHEMA('BIGINT')) await pool.query(sql);
  const conv = (sql) => { let i = 0; return sql.replace(/\?/g, () => `$${++i}`); };
  return {
    kind: 'postgres',
    async all(sql, params = []) { return (await pool.query(conv(sql), params)).rows; },
    async get(sql, params = []) { return (await pool.query(conv(sql), params)).rows[0]; },
    async run(sql, params = []) { const r = await pool.query(conv(sql), params); return { changes: r.rowCount }; },
  };
}
