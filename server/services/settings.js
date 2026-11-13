// Настройки платформы, которые меняет преподаватель (кабинет → База).
// Два разных понятия: «присутствовал» (на занятии — пороги посещаемости) и «прошёл урок» (тест урока не ниже порога, в любое время).
// Пороги — не догма: после настоящих уроков их подстраивают под группу.
import { getDb } from '../db.js';
import { HttpError } from '../http.js';

export const DEFAULTS = {
  presentPercent: 75, // онлайн: был не меньше этой доли занятия — «был», меньше — «частично»
  lateMin: 10,        // пришёл позже начала на столько минут — «опоздал»; ушёл раньше конца на столько — «ушёл раньше»
  passPercent: 70,    // урок пройден: лучший результат теста урока не ниже этого
};
const LIMITS = { presentPercent: [10, 100], lateMin: [1, 60], passPercent: [10, 100] };

let cached = null, at = 0;

export async function attendance() {
  if (cached && Date.now() - at < 60_000) return cached;
  try {
    const row = await (await getDb()).get("SELECT value FROM settings WHERE key = 'attendance'");
    cached = { ...DEFAULTS, ...(row ? JSON.parse(row.value) : {}) };
  } catch { cached = { ...DEFAULTS }; }
  at = Date.now();
  return cached;
}

export async function setAttendance(patch) {
  const next = { ...(await attendance()) };
  for (const [k, [lo, hi]] of Object.entries(LIMITS)) {
    if (patch[k] === undefined) continue;
    const v = Math.round(Number(patch[k]));
    if (!Number.isFinite(v) || v < lo || v > hi) throw new HttpError(400, `Значение должно быть от ${lo} до ${hi}`, { field: k });
    next[k] = v;
  }
  const db = await getDb();
  const had = await db.get("SELECT key FROM settings WHERE key = 'attendance'");
  if (had) await db.run("UPDATE settings SET value = ? WHERE key = 'attendance'", [JSON.stringify(next)]);
  else await db.run("INSERT INTO settings (key, value) VALUES ('attendance', ?)", [JSON.stringify(next)]);
  cached = next; at = Date.now();
  return next;
}
