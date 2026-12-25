// Перенос итоговых тестов из старой базы ml-program в общую базу платформы.
// Старая база: таблицы sessions и attempts (адрес — EXAM_SOURCE_DATABASE_URL, для тестов — EXAM_SOURCE_SQLITE).
// Новая база: exam_sessions и exam_attempts. Копирование — «вставить или обновить» по id:
// можно запускать повторно, ничего не удаляется ни в старой, ни в новой базе.
import { getDb, TABLES } from '../db.js';

// Что НЕ попадает в копию базы платформы и почему (01.12). Копия скачивается файлом на ноутбук и дальше живёт
// без защиты сайта, поэтому в ней только то, что нельзя получить заново: данные учеников и школы.
//   true: таблица не выгружается совсем; список: таблица выгружается без этих столбцов.
// Всё остальное из схемы (server/db.js, TABLES) выгружается целиком, новая таблица попадает в копию сама.
// Коды учеников (students.pin), личные ссылки и ключи уведомлений телефонов остаются: это данные учеников,
// без них после восстановления каждому пришлось бы выдавать новый код и ссылку.
const BACKUP_SKIP = {
  rate_limits: true, // счётчики защиты от подбора кода: живут минуты, после восстановления начинаются с нуля
  login_attempts: true, // неудачные входы сотрудников (адрес и логин): такие же счётчики
  app_sessions: true, // входы приложений и устройств: после восстановления каждый просто входит заново
  staff: ['pass_hash'], // сотрудники в копии есть, отпечатка пароля нет: по нему пароль можно подбирать без сайта. После восстановления новый пароль выдаёт владелец
};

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

// Резервная копия. which = 'source': старая база (две таблицы итоговых тестов). which = 'target': база платформы,
// все таблицы схемы, кроме перечисленного в BACKUP_SKIP. Только чтение, в базе ничего не меняется.
// shortcut: таблицы читаются по очереди, без общего снимка: если копию снимают во время урока, строка этой секунды
// может попасть в одну таблицу и не попасть в соседнюю. Точный снимок делается средствами самой базы (Neon)
export async function backup(which) {
  const dump = { createdAt: new Date().toISOString(), which, tables: {} };
  if (which === 'source') {
    if (!sourceConfigured()) throw Object.assign(new Error('Не задан EXAM_SOURCE_DATABASE_URL'), { status: 400 });
    const src = await openSource();
    try { for (const [from] of PAIRS) dump.tables[from] = await src.all(`SELECT * FROM ${from}`); } finally { await src.close(); }
  } else {
    const db = await getDb();
    // один снимок (26.12, известная проблема с 01.12): все таблицы читаются в одной транзакции; в PostgreSQL REPEATABLE READ —
    // строка, записанная во время скачивания, не попадёт в одну таблицу без соседней. На SQLite (только ноутбук) одно подключение
    await db.tx(async () => {
      if (db.kind === 'postgres') await db.run('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY');
      for (const t of TABLES) {
        const skip = BACKUP_SKIP[t];
        if (skip === true) continue;
        const rows = await db.all(`SELECT * FROM ${t}`);
        if (skip) for (const row of rows) for (const col of skip) delete row[col];
        dump.tables[t] = rows;
      }
    });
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
