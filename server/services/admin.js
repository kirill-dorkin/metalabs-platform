// Перенос итоговых тестов из старой базы ml-program в общую базу платформы.
// Старая база: таблицы sessions и attempts (адрес — EXAM_SOURCE_DATABASE_URL, для тестов — EXAM_SOURCE_SQLITE).
// Новая база: exam_sessions и exam_attempts. Копирование — «вставить или обновить» по id:
// можно запускать повторно, ничего не удаляется ни в старой, ни в новой базе.
import { getDb } from '../db.js';

const PAIRS = [['sessions', 'exam_sessions'], ['attempts', 'exam_attempts']];

export const sourceConfigured = () => !!(process.env.EXAM_SOURCE_DATABASE_URL || process.env.EXAM_SOURCE_SQLITE);

async function openSource() {
  if (process.env.EXAM_SOURCE_SQLITE) {
    const { DatabaseSync } = await import('node:sqlite');
    const db = new DatabaseSync(process.env.EXAM_SOURCE_SQLITE, { readOnly: true });
    return { all: async (sql) => db.prepare(sql).all().map((r) => ({ ...r })), close: async () => db.close() };
  }
  const pg = (await import('pg')).default;
  pg.types.setTypeParser(20, (v) => Number(v));
  pg.types.setTypeParser(1700, (v) => Number(v));
  const url = process.env.EXAM_SOURCE_DATABASE_URL;
  const pool = new pg.Pool({ connectionString: url, max: 2, ssl: /sslmode=disable|localhost|127\.0\.0\.1/.test(url) ? false : { rejectUnauthorized: false } });
  return { all: async (sql) => (await pool.query(sql)).rows, close: () => pool.end() };
}

async function columnsOf(db, table) {
  if (db.kind === 'sqlite') return (await db.all(`PRAGMA table_info(${table})`)).map((c) => c.name);
  return (await db.all('SELECT column_name FROM information_schema.columns WHERE table_name = ?', [table])).map((c) => c.column_name);
}

// Сколько строк в старой и новой базе — для кабинета перед переносом
export async function status() {
  const db = await getDb();
  const target = {};
  for (const [, to] of PAIRS) target[to] = Number((await db.get(`SELECT COUNT(*) AS n FROM ${to}`)).n);
  target.quiz_attempts = Number((await db.get('SELECT COUNT(*) AS n FROM quiz_attempts')).n);
  const out = { sourceConfigured: sourceConfigured(), target, source: null };
  if (out.sourceConfigured) {
    const src = await openSource();
    try {
      out.source = {};
      for (const [from] of PAIRS) out.source[from] = Number((await src.all(`SELECT COUNT(*) AS n FROM ${from}`))[0].n);
    } finally { await src.close(); }
  }
  return out;
}

// Полная выгрузка таблиц (резервная копия): which = 'source' — старая база, 'target' — общая
export async function backup(which) {
  const dump = { createdAt: new Date().toISOString(), which, tables: {} };
  if (which === 'source') {
    if (!sourceConfigured()) throw Object.assign(new Error('Не задан EXAM_SOURCE_DATABASE_URL'), { status: 400 });
    const src = await openSource();
    try { for (const [from] of PAIRS) dump.tables[from] = await src.all(`SELECT * FROM ${from}`); } finally { await src.close(); }
  } else {
    const db = await getDb();
    for (const [, to] of PAIRS) dump.tables[to] = await db.all(`SELECT * FROM ${to}`);
    dump.tables.quiz_attempts = await db.all('SELECT * FROM quiz_attempts');
    // группы и наборы «возврата» — без них копия неполная (ссылки уроков live_rooms — служебные, их можно создать заново)
    for (const t of ['study_groups', 'quiz_reviews']) dump.tables[t] = await db.all(`SELECT * FROM ${t}`);
  }
  return dump;
}

// Вставить или обновить все строки старой базы в новые таблицы
export async function syncFromSource() {
  if (!sourceConfigured()) throw Object.assign(new Error('Не задан EXAM_SOURCE_DATABASE_URL'), { status: 400 });
  const db = await getDb();
  const src = await openSource();
  const copied = {};
  try {
    for (const [from, to] of PAIRS) {
      const allowed = new Set(await columnsOf(db, to));
      const rows = await src.all(`SELECT * FROM ${from}`);
      for (const row of rows) {
        const cols = Object.keys(row).filter((c) => allowed.has(c));
        const marks = cols.map(() => '?').join(', ');
        const updates = cols.filter((c) => c !== 'id').map((c) => `${c} = excluded.${c}`).join(', ');
        await db.run(`INSERT INTO ${to} (${cols.join(', ')}) VALUES (${marks}) ON CONFLICT (id) DO UPDATE SET ${updates}`, cols.map((c) => row[c]));
      }
      copied[to] = rows.length;
    }
  } finally { await src.close(); }
  return { copied, ...(await status()) };
}
