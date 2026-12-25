// Уведомления на телефон из приложения учеников (30.11, SPEC.md §7.28, docs/research/app-battles-2026-11.md).
// Меньше значит лучше: Pinterest убрал 6–24% уведомлений и получил +11–31% нажатий; Duolingo выигрывает сменой текстов, а не числом.
// Правила (decide — чистая функция, её проверяют тесты):
//   напоминание о задании дня: ≤ 1 в день, только если задание не сделано, в выбранное учеником время, не в день урока;
//   все автоматические вместе ≤ 4 в неделю; тихо 21:00–08:00 по Бишкеку; первая неделя курса без напоминаний;
//   молчит 7+ дней — приглашение без упрёка не чаще раза в неделю; молчит 30+ дней — уведомления прекращаются;
//   вызов на батл — только если ученик сам включил, ≤ 1 в день; тексты по кругу, один текст не чаще раза в неделю.
// Доставка: сервис уведомлений Expo (согласован 30.11); ключ не нужен, ключи Apple и Google хранит Expo.
import { getDb } from '../db.js';
import { HttpError, parseJson as parse } from '../http.js';
import { studentOf } from './cabinet.js';
import { callName } from './groups.js';

const TZ_HOURS = 6, DAY = 864e5;
export const QUIET = [21, 8];          // с 21:00 до 08:00 тишина
export const WEEK_MAX = 4;             // автоматических в неделю
export const SILENT_INVITE = 7, SILENT_STOP = 30; // дней без занятий
const local = (ms) => new Date(ms + TZ_HOURS * 3600e3);
const dayOf = (ms) => local(ms).toISOString().slice(0, 10);
const weekdayOf = (ms) => local(ms).getUTCDay() || 7; // 1 понедельник … 7 воскресенье
const minutesOf = (ms) => { const d = local(ms); return d.getUTCHours() * 60 + d.getUTCMinutes(); };
const hm = (s) => { const m = /^(\d\d):(\d\d)$/.exec(String(s || '')); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };

// Тексты: без упрёков и без «вы потеряли»; {name} — имя ученика
export const TEXTS = {
  daily: [
    'Пять минут на прошлые темы: вспомнить легче, чем кажется',
    '{name}, задание дня ждёт: пара упражнений по пройденному',
    'Повторить пройденное: сегодня несколько коротких вопросов',
    'Короткая тренировка: проверьте, что помните с прошлого урока',
    'Пара минут на код: задание дня готово',
    'Вспомнить сегодня — значит помнить через неделю. Задание дня ждёт',
    '{name}, есть минутка? Несколько упражнений по прошлым темам',
    'Задание дня: собрать код, найти ошибку, угадать вывод',
  ],
  invite: [
    '{name}, давно не виделись в тренировке. Начнём с одного упражнения?',
    'Вернуться легко: одно упражнение по последней теме',
    'Темы ждут повторения. Пять минут, и вы снова в форме',
  ],
  battle: ['{name}, вас вызвали на батл: 5 вопросов по пройденному, сутки на игру'],
};

// Что отправить сейчас этому ученику (или null). s: { name, prefs, sent: [{kind, text, at}], lastActive, doneToday,
// lessonToday, firstWeek, battleWaiting }
export function decide(s, now) {
  const m = minutesOf(now);
  if (m >= QUIET[0] * 60 || m < QUIET[1] * 60) return null;
  if (s.prefs.paused_until && now < s.prefs.paused_until) return null;
  const silent = s.lastActive ? Math.floor((now - s.lastActive) / DAY) : Infinity;
  if (silent >= SILENT_STOP) return null; // месяц без занятий: не надоедаем, об этом узнаёт преподаватель
  const today = dayOf(now);
  const sentToday = (kind) => s.sent.some((x) => x.kind === kind && dayOf(x.at) === today);
  const week = s.sent.filter((x) => x.kind !== 'battle' && now - x.at < 7 * DAY);
  const pick = (kind) => {
    const used = new Set(s.sent.filter((x) => now - x.at < 7 * DAY).map((x) => x.text));
    const list = TEXTS[kind].filter((t) => !used.has(t));
    const text = (list.length ? list : TEXTS[kind])[Math.floor(now / DAY) % (list.length || TEXTS[kind].length)];
    return { kind, text, body: text.replace('{name}', s.name) };
  };
  // вызов на батл — по событию, вне недельного лимита, но не чаще раза в день
  if (s.battleWaiting && s.prefs.battles && !sentToday('battle')) return pick('battle');
  if (week.length >= WEEK_MAX || s.firstWeek) return null;
  if (silent >= SILENT_INVITE) return s.sent.some((x) => x.kind === 'invite' && now - x.at < 7 * DAY) ? null : pick('invite');
  const at = hm(s.prefs.remind_at);
  if (at === null || m < at || s.doneToday || s.lessonToday || sentToday('daily')) return null;
  return pick('daily');
}

// ───────── устройство ученика: ключ уведомлений и настройки
const TOKEN = /^(ExponentPushToken|ExpoPushToken)\[[\w-]{10,}\]$/;
export async function register(token, { pushToken, platform } = {}, now = Date.now()) {
  const st = await studentOf(token);
  if (!TOKEN.test(String(pushToken || ''))) throw new HttpError(400, 'Нет ключа уведомлений', { field: 'pushToken' });
  const db = await getDb();
  await db.run(`INSERT INTO push_tokens (token, student_id, platform, created_at, updated_at) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT (token) DO UPDATE SET student_id = excluded.student_id, platform = excluded.platform, updated_at = excluded.updated_at`,
  [pushToken, st.id, platform === 'ios' ? 'ios' : 'android', now, now]);
  return prefs(token);
}
export async function unregister(token, pushToken) {
  const st = await studentOf(token);
  await (await getDb()).run('DELETE FROM push_tokens WHERE token = ? AND student_id = ?', [String(pushToken || ''), st.id]);
  return { ok: true };
}
const DEFAULTS = { remind_at: null, battles: 0, paused_until: null };
async function prefsRow(db, studentId) {
  const r = await db.get('SELECT * FROM push_prefs WHERE student_id = ?', [studentId]);
  return r ? { remind_at: r.remind_at, battles: Number(r.battles), paused_until: r.paused_until == null ? null : Number(r.paused_until) } : { ...DEFAULTS };
}
export async function prefs(token) {
  const st = await studentOf(token), db = await getDb();
  const p = await prefsRow(db, st.id);
  const devices = Number((await db.get('SELECT COUNT(*) AS n FROM push_tokens WHERE student_id = ?', [st.id])).n);
  return { remindAt: p.remind_at, battles: !!p.battles, pausedUntil: p.paused_until, devices };
}
// remindAt: «ЧЧ:ММ» или null (не напоминать); battles: вызовы на батл; pause: true — пауза на неделю, false — снять
export async function setPrefs(token, body = {}, now = Date.now()) {
  const st = await studentOf(token), db = await getDb();
  const p = await prefsRow(db, st.id);
  if ('remindAt' in body) {
    const v = body.remindAt === null ? null : String(body.remindAt);
    if (v !== null && (hm(v) === null || hm(v) < QUIET[1] * 60 || hm(v) >= QUIET[0] * 60)) throw new HttpError(400, 'Время напоминания с 08:00 до 21:00', { field: 'remindAt' });
    p.remind_at = v;
  }
  if ('battles' in body) p.battles = body.battles ? 1 : 0;
  if ('pause' in body) p.paused_until = body.pause ? now + 7 * DAY : null;
  await db.run(`INSERT INTO push_prefs (student_id, remind_at, battles, paused_until, updated_at) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT (student_id) DO UPDATE SET remind_at = excluded.remind_at, battles = excluded.battles, paused_until = excluded.paused_until, updated_at = excluded.updated_at`,
  [st.id, p.remind_at, p.battles, p.paused_until, now]);
  return prefs(token);
}

// ───────── рассылка (вызывается по расписанию, например каждые 15 минут; см. server/api.js /cron/push)
async function stateOf(db, st, now) {
  const today = dayOf(now);
  const sent = (await db.all('SELECT kind, text, at FROM push_log WHERE student_id = ? AND at > ?', [st.id, now - 8 * DAY])).map((r) => ({ kind: r.kind, text: r.text, at: Number(r.at) }));
  const lastA = await db.get('SELECT MAX(at) AS at FROM kit_answers WHERE student_id = ?', [st.id]);
  const lastL = await db.get('SELECT MAX(first_seen) AS at FROM attendance WHERE student_id = ?', [st.id]);
  const lastActive = Math.max(Number(lastA?.at) || 0, Number(lastL?.at) || 0) || Number(st.created_at) || null;
  const doneToday = lastA?.at && dayOf(Number(lastA.at)) === today;
  const g = await db.get('SELECT schedule FROM study_groups WHERE id = ?', [st.group_id]);
  const lessonToday = parse(g?.schedule, []).some((x) => Number(x.d) === weekdayOf(now));
  // ознакомительная неделя ученика: был меньше чем на 3 уроках (не по дате добавления: группу заводят заранее)
  const firstWeek = Number((await db.get('SELECT COUNT(*) AS n FROM attendance WHERE student_id = ?', [st.id])).n) < 3;
  const battleWaiting = !!(await db.get("SELECT 1 AS x FROM battle_duels d WHERE d.b_id = ? AND d.status = 'open' AND d.expires_at > ? AND NOT EXISTS (SELECT 1 FROM battle_plays p WHERE p.duel_id = d.id AND p.student_id = d.b_id)", [st.id, now]));
  return { name: callName(st.full_name) || st.first_name, prefs: await prefsRow(db, st.id), sent, lastActive, doneToday: !!doneToday, lessonToday, firstWeek, battleWaiting };
}

export async function sendExpo(messages, fetchImpl = fetch) {
  if (!messages.length) return [];
  const r = await fetchImpl('https://exp.host/--/api/v2/push/send', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(messages) });
  const d = await r.json().catch(() => ({}));
  return Array.isArray(d.data) ? d.data : [];
}

export async function run(now = Date.now(), fetchImpl = fetch) {
  const db = await getDb();
  const rows = await db.all('SELECT t.token, t.student_id FROM push_tokens t JOIN students s ON s.id = t.student_id WHERE s.archived = 0');
  const byStudent = new Map();
  for (const r of rows) byStudent.set(r.student_id, [...(byStudent.get(r.student_id) || []), r.token]);
  const out = [];
  for (const [sid, tokens] of byStudent) {
    const st = await db.get('SELECT id, group_id, first_name, full_name, created_at FROM students WHERE id = ?', [sid]);
    const msg = decide(await stateOf(db, st, now), now);
    if (!msg) continue;
    const tickets = await sendExpo(tokens.map((to) => ({ to, title: 'MetaLabs', body: msg.body, sound: 'default', data: { kind: msg.kind } })), fetchImpl);
    // ключ устройства больше не действует (приложение удалили) — забываем его
    for (const [i, t] of tickets.entries()) if (t?.details?.error === 'DeviceNotRegistered') await db.run('DELETE FROM push_tokens WHERE token = ?', [tokens[i]]);
    await db.run('INSERT INTO push_log (student_id, kind, text, at) VALUES (?, ?, ?, ?)', [sid, msg.kind, msg.text, now]);
    out.push({ student: sid, kind: msg.kind });
  }
  return { sent: out.length, items: out };
}

// ───────── «Попросить удалить мои данные» (кнопка в «Я»): просьба одна на ученика, приходит в «Дела»; сервер сам не удаляет
export async function requestDeletion(token, now = Date.now()) {
  const st = await studentOf(token);
  await (await getDb()).run('INSERT INTO data_requests (student_id, created_at, done_at) VALUES (?, ?, NULL) ON CONFLICT (student_id) DO UPDATE SET created_at = excluded.created_at, done_at = NULL', [st.id, now]);
  return { ok: true };
}
export async function openDeletionRequests() {
  return (await getDb()).all('SELECT r.student_id, r.created_at, s.full_name FROM data_requests r JOIN students s ON s.id = r.student_id WHERE r.done_at IS NULL ORDER BY r.created_at');
}
