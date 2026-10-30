// Хранилище. Без DATABASE_URL — локальный файл SQLite (встроенный node:sqlite).
// С DATABASE_URL (postgres://…) — PostgreSQL, например Neon/Supabase для Vercel.
import fs from 'node:fs';
import path from 'node:path';

const SCHEMA = (big) => [
  `CREATE TABLE IF NOT EXISTS exam_sessions (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    code TEXT NOT NULL UNIQUE,
    status TEXT NOT NULL,
    duration_min INTEGER NOT NULL,
    roster TEXT NOT NULL,
    created_at ${big} NOT NULL,
    closed_at ${big}
  )`,
  `CREATE TABLE IF NOT EXISTS exam_attempts (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL,
    token TEXT NOT NULL UNIQUE,
    device TEXT,
    last_name TEXT NOT NULL,
    first_name TEXT NOT NULL,
    middle_name TEXT,
    full_name TEXT NOT NULL,
    name_key TEXT NOT NULL,
    roster_name TEXT,
    status TEXT NOT NULL,
    created_at ${big} NOT NULL,
    started_at ${big},
    deadline_at ${big},
    finished_at ${big},
    finish_reason TEXT,
    layout TEXT NOT NULL,
    answers TEXT NOT NULL,
    answers_rev ${big} NOT NULL DEFAULT 0,
    overrides TEXT NOT NULL,
    result TEXT,
    percent REAL,
    blur_count INTEGER NOT NULL DEFAULT 0,
    blur_ms ${big} NOT NULL DEFAULT 0,
    paste_count INTEGER NOT NULL DEFAULT 0,
    events TEXT NOT NULL,
    allow_relogin INTEGER NOT NULL DEFAULT 0,
    last_seen ${big},
    ip TEXT,
    ua TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS exam_attempts_session ON exam_attempts(session_id)`,
  `CREATE INDEX IF NOT EXISTS exam_attempts_name ON exam_attempts(session_id, name_key)`,
];

// Безопасные миграции: только добавляют колонки, существующие данные не трогают
const MIGRATIONS = [
  ['exam_sessions', 'review_open', 'INTEGER NOT NULL DEFAULT 0'],
  ['exam_sessions', 'review_answers', 'INTEGER NOT NULL DEFAULT 1'],
];

let dbPromise = null;

export function getDb() {
  if (!dbPromise) dbPromise = process.env.DATABASE_URL ? openPostgres(process.env.DATABASE_URL) : openSqlite();
  return dbPromise;
}

async function openSqlite() {
  const { DatabaseSync } = await import('node:sqlite');
  const file = process.env.SQLITE_PATH || path.resolve('data', 'ml-program.sqlite');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;');
  for (const sql of SCHEMA('INTEGER')) db.exec(sql);
  for (const [table, col, type] of MIGRATIONS) {
    const cols = db.prepare(`PRAGMA table_info(${table})`).all().map((c) => c.name);
    if (!cols.includes(col)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${type}`);
  }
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
  pg.types.setTypeParser(20, (v) => Number(v)); // BIGINT → number
  pg.types.setTypeParser(1700, (v) => Number(v)); // NUMERIC → number
  const pool = new pg.Pool({
    connectionString: url,
    max: Number(process.env.PG_POOL_MAX || 3),
    ssl: /sslmode=disable|localhost|127\.0\.0\.1/.test(url) ? false : { rejectUnauthorized: false },
  });
  for (const sql of SCHEMA('BIGINT')) await pool.query(sql);
  for (const [table, col, type] of MIGRATIONS) await pool.query(`ALTER TABLE ${table} ADD COLUMN IF NOT EXISTS ${col} ${type}`);
  const conv = (sql) => { let i = 0; return sql.replace(/\?/g, () => `$${++i}`); };
  return {
    kind: 'postgres',
    async all(sql, params = []) { return (await pool.query(conv(sql), params)).rows; },
    async get(sql, params = []) { return (await pool.query(conv(sql), params)).rows[0]; },
    async run(sql, params = []) { const r = await pool.query(conv(sql), params); return { changes: r.rowCount }; },
  };
}
