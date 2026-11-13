// Ограничение частоты в базе — общее для всех копий сервера на Vercel (счётчик в памяти одной копии ничего не защищал).
// limit(ключ, сколько, окно) → true, если ещё можно; false — лимит исчерпан до конца окна.
// Если база недоступна — пропускаем (не блокируем учеников из-за сбоя), но считаем в памяти этой копии.
import { getDb } from './db.js';
import { clientIp } from './http.js';

const memory = new Map();

export async function limit(key, max, windowMs, now = Date.now()) {
  const k = String(key).slice(0, 200);
  try {
    const db = await getDb();
    const row = await db.get('SELECT hits, window_start FROM rate_limits WHERE key = ?', [k]);
    if (!row || now - Number(row.window_start) >= windowMs) {
      if (row) await db.run('UPDATE rate_limits SET hits = 1, window_start = ? WHERE key = ?', [now, k]);
      else await db.run('INSERT INTO rate_limits (key, hits, window_start) VALUES (?, 1, ?) ON CONFLICT (key) DO UPDATE SET hits = 1, window_start = excluded.window_start', [k, now]);
      return true;
    }
    if (Number(row.hits) >= max) return false;
    await db.run('UPDATE rate_limits SET hits = hits + 1 WHERE key = ?', [k]);
    return true;
  } catch {
    const rec = memory.get(k) || { n: 0, at: now };
    if (now - rec.at >= windowMs) Object.assign(rec, { n: 0, at: now });
    memory.set(k, rec);
    return ++rec.n <= max;
  }
}

// Исчерпан ли лимит — не считая эту попытку (для «считать только неверные коды»)
export async function exhausted(key, max, windowMs, now = Date.now()) {
  try {
    const row = await (await getDb()).get('SELECT hits, window_start FROM rate_limits WHERE key = ?', [String(key).slice(0, 200)]);
    return !!row && now - Number(row.window_start) < windowMs && Number(row.hits) >= max;
  } catch { const rec = memory.get(String(key).slice(0, 200)); return !!rec && now - rec.at < windowMs && rec.n >= max; }
}

// Сброс счётчика (верный код — неудачные попытки больше не считаются)
export async function clear(key) {
  try { await (await getDb()).run('UPDATE rate_limits SET hits = 0 WHERE key = ?', [String(key).slice(0, 200)]); } catch { /* не важно */ }
}

// Посредник Express: не больше perMinute запросов в минуту с одного адреса на эту точку
export const rateLimit = (name, perMinute) => async (req, res, next) => {
  if (await limit(`rl:${name}:${clientIp(req)}`, perMinute, 60_000)) return next();
  res.status(429).json({ error: 'Слишком много попыток. Подождите минуту.' });
};
