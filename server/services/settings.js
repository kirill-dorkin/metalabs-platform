// Настройки платформы, которые меняет преподаватель (кабинет → База).
// Два разных понятия: «присутствовал» (на занятии — пороги посещаемости) и «прошёл урок» (тест урока не ниже порога, в любое время).
// Пороги — не догма: после настоящих уроков их подстраивают под группу.
import { getDb } from '../db.js';
import { HttpError } from '../http.js';
import * as scope from '../scope.js';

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

// Каникулы школы (26.12, Кирилл: «Например новый год и у нас выходные с 31 по 3 включительно и 4 уже учимся снова, 30 тоже учимся»).
// Периоды «с даты по дату» включительно, по местному дню школы. В эти дни пар нет: занятия, уроки и дата окончания сдвигаются
// (sessions.js plan). Задаёт менеджер или руководитель на странице «Группы». Пока список не сохраняли — новогодние каникулы
export const HOLIDAYS = [{ from: '2026-12-31', to: '2027-01-03', title: 'Новый год' }];
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
let hol = null, holAt = 0;
export async function holidays() {
  if (hol && Date.now() - holAt < 60_000) return hol;
  try {
    const row = await (await getDb()).get("SELECT value FROM settings WHERE key = 'holidays'");
    hol = row ? JSON.parse(row.value) : HOLIDAYS;
  } catch { hol = HOLIDAYS; }
  holAt = Date.now();
  return hol;
}
export async function setHolidays(list) {
  if (!Array.isArray(list) || list.length > 40) throw new HttpError(400, 'Каникулы — список периодов', { field: 'holidays' });
  const clean = list.map((x) => ({ from: String(x?.from || ''), to: String(x?.to || x?.from || ''), title: String(x?.title || '').replace(/\s+/g, ' ').trim().slice(0, 40) }));
  for (const x of clean) {
    if (!DAY_RE.test(x.from) || !DAY_RE.test(x.to) || !Date.parse(x.from) || !Date.parse(x.to)) throw new HttpError(400, 'Укажите даты начала и конца каникул', { field: 'holidays' });
    if (x.to < x.from) throw new HttpError(400, 'Конец каникул раньше начала', { field: 'holidays' });
    if (Date.parse(x.to) - Date.parse(x.from) > 92 * 864e5) throw new HttpError(400, 'Каникулы не длиннее трёх месяцев', { field: 'holidays' });
  }
  clean.sort((a, b) => a.from.localeCompare(b.from));
  for (let i = clean.length - 1; i > 0; i--) if (clean[i].from === clean[i - 1].from && clean[i].to === clean[i - 1].to) clean.splice(i, 1); // двойное нажатие
  // каникулы сняли: пары этих дней возвращаются и могут встать на доп. занятие (02.01)
  const was = await holidays(), { list: all } = await import('./groups.js');
  await (await import('./extra.js')).assertApart(await scope.run({ groupIds: null }, () => all({ noTest: true })), { hol: clean, on: (t) => isOff(was, t) && !isOff(clean, t), field: 'holidays' });
  const db = await getDb(), v = JSON.stringify(clean);
  if (await db.get("SELECT key FROM settings WHERE key = 'holidays'")) await db.run("UPDATE settings SET value = ? WHERE key = 'holidays'", [v]);
  else await db.run("INSERT INTO settings (key, value) VALUES ('holidays', ?)", [v]);
  hol = clean; holAt = Date.now();
  await (await import('./sessions.js')).syncSubs(); // занятие попало на каникулы — подмена не нужна
  return clean;
}
// местный день школы «ГГГГ-ММ-ДД» (en-CA пишет дату именно так)
const DAY_FMT = new Map();
export const dayOf = (ms) => { const tz = process.env.APP_TZ || 'Asia/Bishkek'; let f = DAY_FMT.get(tz); if (!f) DAY_FMT.set(tz, (f = new Intl.DateTimeFormat('en-CA', { timeZone: tz }))); return f.format(new Date(ms)); };
// момент ms попадает в каникулы из списка
export const isOff = (list, ms) => { const d = dayOf(ms); return list.some((x) => x.from <= d && d <= x.to); };
