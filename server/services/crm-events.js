// Приём событий CRM (21.12, ТЗ «Коды студентов, доступ и напоминания об оплате»; разбор: docs/code/06b-lyudi-kabinety.md §6б.9а).
// CRM — главный учёт людей и денег: присылает по коду ученика этап оплаты (prepayment / paid), блокировку и напоминания.
// Платформа только применяет: блокировку сама по датам не считает, людей по имени и телефону не склеивает.
//
// Vercel не держит постоянное соединение, поэтому сеанс короткий: подключиться с сохранённой позиции, принять всё новое,
// отключиться, когда события перестали идти (ТЗ §6: «при каждом следующем подключении передавай последнюю позицию»).
// Сеанс запускают вход ученика и кабинет менеджера (sync), не чаще раза в минуту на весь сайт (замок в crm_cursor).
import { getDb } from '../db.js';
import { notify, phoneOf } from './notices.js';
import * as crmGroups from './crm-groups.js';

export const URL_BASE = 'https://api.metalabs.kg';
export const PATH = '/student-events/socket.io';
export const CHANNELS = ['students', 'payments', 'groups']; // groups: crm-groups.js (24.12)
const CODE_RE = /^[A-Za-z0-9]{6}$/;
const STUDENT_TYPES = ['student.prepayment', 'student.sale', 'student.prepayment.blocked', 'student.sale.blocked', 'student.unblocked'];
const PAYMENT_TYPES = ['payment.reminder', 'payment.overdue'];
const REASONS = ['prepayment_unpaid', 'payment_overdue', 'payment_cancelled'];
export const REASON_TEXT = {
  prepayment_unpaid: 'после предоплаты не оформлена оплата курса',
  payment_overdue: 'просрочена оплата',
  payment_cancelled: 'платежи отменены',
};
// Актуальность после долгого отключения (ТЗ §6: «проверь актуальность напоминаний перед доставкой»): менеджер видит напоминания
// за последние REMIND_DAYS дней и только последнее по каждому взносу; сигнал в колокольчик — только о событии не старше SIGNAL_DAYS
export const REMIND_DAYS = 14, SIGNAL_DAYS = 3;
export const IDLE_MS = 2500, MAX_MS = 20_000, EVERY_MS = 60_000;

export const token = () => {
  const t = (process.env.STUDENT_EVENTS_TOKEN || '').trim();
  return t.length >= 32 && t.length <= 512 ? t : '';
};
export const validCode = (c) => typeof c === 'string' && CODE_RE.test(c);

// Структура события по ТЗ §2–4; плохое событие останавливает канал (позиция не двигается)
export function check(channel, name, ev) {
  const bad = (why) => { throw new Error(`CRM ${channel}: событие ${ev?.id ?? '?'} отклонено: ${why}`); };
  if (!ev || typeof ev !== 'object') bad('не объект');
  if (!Number.isSafeInteger(ev.id) || ev.id < 0) bad('id');
  if (ev.type !== name) bad('type не совпадает с именем события');
  if (!(channel === 'students' ? STUDENT_TYPES : PAYMENT_TYPES).includes(ev.type)) bad('неизвестный type');
  if (!validCode(ev.code)) bad('code');
  if (typeof ev.at !== 'string' || Number.isNaN(Date.parse(ev.at))) bad('at');
  if (ev.phone != null && typeof ev.phone !== 'string') bad('phone');
  if (channel === 'students') {
    if (ev.type.endsWith('.blocked') ? !REASONS.includes(ev.reason) : ev.reason != null) bad('reason');
  } else {
    const p = ev.payment;
    if (!Number.isSafeInteger(ev.days) || ev.days < (ev.type === 'payment.overdue' ? 1 : 0) || ev.days > 365) bad('days');
    if (typeof ev.text !== 'string' || !p || typeof p.title !== 'string' || typeof p.amount !== 'number' || !/^\d{4}-\d{2}-\d{2}$/.test(p.due || '')) bad('payment');
  }
}

export async function cursor(channel, db) {
  const r = await (db || await getDb()).get('SELECT since FROM crm_cursor WHERE channel = ?', [channel]);
  if (!r) return null;
  const n = Number(r.since);
  // повреждённая позиция: остановиться, а не начать с конца истории и пропустить события (ТЗ §6)
  if (!Number.isSafeInteger(n) || n < 0) throw new Error(`CRM ${channel}: повреждена позиция чтения`);
  return n;
}
const saveCursor = (db, channel, since) => db.run('INSERT INTO crm_cursor (channel, since) VALUES (?, ?) ON CONFLICT(channel) DO UPDATE SET since = excluded.since', [channel, since]);

// ready: позиции ещё нет — запомнить стартовую (для payments это и есть «не слать старые напоминания», ТЗ §6 п.2)
export async function ready(channel, since) {
  if (!Number.isSafeInteger(since) || since < 0) throw new Error(`CRM ${channel}: некорректный ready`);
  const db = await getDb();
  if ((await cursor(channel, db)) == null) await saveCursor(db, channel, since);
}

// Одно событие: в одной транзакции результат, отметка «id обработан» и новая позиция канала (ТЗ §6)
export async function apply(channel, name, ev, now = Date.now()) {
  if (channel === 'groups') return crmGroups.apply(name, ev, now);
  check(channel, name, ev);
  const db = await getDb();
  return db.tx(async () => {
    if (await db.get('SELECT 1 AS x FROM crm_events WHERE id = ?', [ev.id])) return false;
    if (channel === 'students') {
      const cur = await db.get('SELECT stage, blocked, reason, phone FROM crm_codes WHERE code = ?', [ev.code]);
      let stage = cur?.stage, blocked = cur?.blocked ? 1 : 0, reason = cur?.reason ?? null;
      if (ev.type === 'student.prepayment') stage = stage || 'prepayment';
      else if (ev.type === 'student.sale') stage = 'paid'; // блокировка CRM остаётся до student.unblocked
      else if (ev.type === 'student.unblocked') { blocked = 0; reason = null; stage = ev.status === 'paid' ? 'paid' : 'prepayment'; }
      else { blocked = 1; reason = ev.reason; stage = ev.type === 'student.sale.blocked' ? 'paid' : (stage || 'prepayment'); }
      await db.run(`INSERT INTO crm_codes (code, name, phone, stage, blocked, reason, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(code) DO UPDATE SET name = excluded.name, phone = excluded.phone, stage = excluded.stage, blocked = excluded.blocked, reason = excluded.reason, updated_at = excluded.updated_at`,
      [ev.code, ev.name ?? null, ev.phone === undefined ? cur?.phone ?? null : ev.phone, stage, blocked, reason, now]); // поля нет в событии — номер прежний
      if (cur?.phone && ev.phone) await (await import('./accounts.js')).renumber(db, ev.code, cur.phone, ev.phone);
    }
    await db.run('INSERT INTO crm_events (id, channel, type, code, at, body, got_at) VALUES (?, ?, ?, ?, ?, ?, ?)', [ev.id, channel, ev.type, ev.code, ev.at, JSON.stringify(ev), now]);
    await paySignal(db, ev, now);
    const pos = await cursor(channel, db);
    if (pos == null || ev.id > pos) await saveCursor(db, channel, ev.id);
    return true;
  });
}

// Сигнал менеджеру «не платит» (21.12, Кирилл: «чтобы менеджеру приходило … оплату не вносит»): блокировка из CRM — сразу;
// просрочка взноса — один раз на взнос (CRM может напоминать о нём несколько дней подряд). Колокольчик менеджеров (to = 'managers')
async function paySignal(db, ev, now) {
  const blocked = ev.type.endsWith('.blocked');
  if (!blocked && ev.type !== 'payment.overdue') return;
  if (Date.parse(ev.at) < now - SIGNAL_DAYS * 86_400_000) return; // догоняем историю после перерыва: доступ применён, а старое в колокольчик не несём
  const st = await db.get(`SELECT s.id, s.full_name, g.title FROM students s JOIN study_groups g ON g.id = s.group_id
    WHERE s.id = COALESCE((SELECT student_id FROM student_accounts WHERE crm_code = ?), (SELECT student_id FROM crm_codes WHERE code = ?))`, [ev.code, ev.code]);
  const who = st ? `${st.full_name}, ${st.title}` : `${ev.name || 'Ученик'} (${await phoneOf(db, ev.code)}, ещё не в группе)`;
  const href = st ? `/manager/students/${st.id}` : null;
  if (blocked) {
    await notify({ id: `crm:${ev.id}`, kind: 'pay', title: 'Не платит: доступ закрыт', text: `${who}: ${REASON_TEXT[ev.reason]}. Кабинет ученика закрыт, пока CRM не снимет блокировку.`, href, at: now, to: 'managers' }, db);
  } else {
    const p = ev.payment;
    await notify({ id: `overdue:${ev.code}:${p.due}:${p.title}`, kind: 'pay', title: 'Не платит: просрочка', text: `${who}: ${p.title}, ${p.amount.toLocaleString('ru-RU')} сом, срок ${p.due.split('-').reverse().join('.')}.`, href, at: now, to: 'managers' }, db);
  }
}

// Какие поля CRM на самом деле присылает об ученике (26.12, Кирилл: «Проверь, приходит ли с CRM возраст учеников»): только названия
// полей, без значений; видно в /api/health?crm=1. По последним 300 событиям
export async function studentFields() {
  const rows = await (await getDb()).all("SELECT body FROM crm_events WHERE channel = 'students' ORDER BY id DESC LIMIT 300");
  return [...new Set(rows.flatMap((r) => Object.entries(JSON.parse(r.body)).flatMap(([k, v]) => [k, ...(v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v).map((x) => k + '.' + x) : [])])))].sort();
}

// Состояние кода для активации и входа: null — CRM такого кода не присылала
export async function codeState(code) {
  if (!validCode(code)) return null;
  const r = await (await getDb()).get('SELECT code, name, stage, blocked, reason FROM crm_codes WHERE code = ?', [code]);
  return r ? { code: r.code, name: r.name, stage: r.stage, blocked: !!r.blocked, reason: r.reason } : null;
}

// Напоминания об оплате (последние) — для менеджера: доставку решает человек, событие доставку не подтверждает (ТЗ §4)
export async function reminders({ limit = 100, now = Date.now() } = {}) {
  const rows = await (await getDb()).all(`SELECT e.id, e.type, e.code, e.at, e.body, s.id AS student_id, s.archived, s.left_reason FROM crm_events e LEFT JOIN crm_codes c ON c.code = e.code
    LEFT JOIN student_accounts a ON a.crm_code = e.code LEFT JOIN students s ON s.id = COALESCE(a.student_id, c.student_id) WHERE e.channel = 'payments' AND e.got_at >= ? ORDER BY e.id DESC LIMIT 500`, [now - REMIND_DAYS * 86_400_000]);
  const seen = new Set(), out = [];
  for (const r of rows) {
    const b = JSON.parse(r.body), key = r.code + '\n' + b.payment.title; // по одному взносу — только последнее: после переноса срока прежнее уже неправда
    if (Date.parse(r.at) < now - REMIND_DAYS * 86_400_000 || seen.has(key)) continue;
    seen.add(key);
    out.push({ id: Number(r.id), code: r.code, at: r.at, overdue: r.type === 'payment.overdue', days: b.days, text: b.text, payment: b.payment, name: b.name, studentId: r.student_id || null, gone: !!Number(r.archived) && r.left_reason !== 'freeze' });
  }
  return out.sort((a, b) => b.overdue - a.overdue).slice(0, limit); // просроченные первыми: предел их не отрежет
}

// Оплата одного ученика: этап и блокировка из CRM, взносы с суммой и сроком из напоминаний. Кабинет ученика («Профиль») и родителя
// код CRM: через аккаунт ученика или запись, которую менеджер поставил в группу по коду. Нет кода — null
export async function paymentOf(studentId, now = Date.now()) {
  const c = await (await getDb()).get(`SELECT code, stage, blocked, reason FROM crm_codes WHERE student_id = ? OR code = (SELECT crm_code FROM student_accounts WHERE student_id = ?)`, [studentId, studentId]);
  if (!c) return null;
  return {
    stage: c.stage || null, blocked: !!c.blocked, reason: c.blocked ? REASON_TEXT[c.reason] || 'доступ приостановлен' : null,
    reminders: (await reminders({ now })).filter((x) => x.code === c.code).map((x) => ({ overdue: x.overdue, title: x.payment.title, amount: x.payment.amount, due: x.payment.due })),
  };
}

// ───────── Сеанс чтения ─────────
// Один канал: подключиться с позиции, события по очереди, выйти, когда тихо IDLE_MS (конца истории CRM не сообщает) или прошло MAX_MS.
// connect(url, opts) — io из socket.io-client; в тестах подменяется
export function readChannel(channel, { connect, tok, since, idle = IDLE_MS, max = MAX_MS }) {
  return new Promise((resolve) => {
    const auth = { token: tok };
    if (since != null) auth.since = since; else if (channel !== 'payments') auth.since = 0; // группы и коды — с начала истории
    const s = connect(`${URL_BASE}/${channel}`, { path: PATH, transports: ['websocket'], auth, autoConnect: false, reconnection: false, timeout: 10_000 });
    let queue = Promise.resolve(), n = 0, done = false, quiet;
    const finish = (error) => {
      if (done) return; done = true;
      clearTimeout(quiet); clearTimeout(cap);
      s.removeAllListeners?.(); s.disconnect?.();
      resolve({ channel, events: n, error: error ? String(error.message || error) : null });
    };
    const cap = setTimeout(() => queue.then(() => finish()), max);
    const rest = () => { clearTimeout(quiet); quiet = setTimeout(() => queue.then(() => finish()), idle); };
    // ready и события — в одной очереди канала (ТЗ §6); ошибка останавливает канал, позиция не двигается дальше успешного
    const push = (fn) => { queue = queue.then(() => (done ? null : fn())).catch(finish); rest(); };
    s.on('connect_error', (e) => finish(e));
    s.on('disconnect', () => queue.then(() => finish()));
    s.on('ready', (p) => push(() => ready(channel, p?.since)));
    s.onAny?.((name, ev) => { if (name !== 'ready') push(async () => { await apply(channel, name, ev); n++; }); });
    s.connect?.();
  });
}

// Замок на весь сайт: один сеанс за раз и не чаще EVERY_MS (лимит CRM — 20 подключений на канал)
async function take(now) {
  const db = await getDb();
  await db.run("INSERT INTO crm_cursor (channel, since) VALUES ('lock', 0) ON CONFLICT(channel) DO NOTHING");
  const r = await db.run("UPDATE crm_cursor SET since = ? WHERE channel = 'lock' AND since <= ?", [now + EVERY_MS, now]);
  return r.changes > 0;
}

// Сеанс чтения на весь сайт один и при force (27.12: класс входил первый раз все вместе, две копии сервера читали CRM сразу —
// группа и ученики заводились дважды). Ответ — «освободить», если сеанс наш; null — дождались чужого, он забрал то же самое.
// Срок RUN_MS — на случай, если копию закрыли посреди сеанса
const RUN_MS = 30_000, WAIT_MS = 15_000; // ждём не дольше: запрос ученика живёт 30 секунд
async function oneAtATime() {
  const db = await getDb(), start = Date.now(), until = start + RUN_MS;
  await db.run("INSERT INTO crm_cursor (channel, since) VALUES ('run', 0) ON CONFLICT(channel) DO NOTHING");
  if ((await db.run("UPDATE crm_cursor SET since = ? WHERE channel = 'run' AND since <= ?", [until, start])).changes) {
    return () => db.run("UPDATE crm_cursor SET since = 0 WHERE channel = 'run' AND since = ?", [until]);
  }
  while (Date.now() < start + WAIT_MS && Number((await db.get("SELECT since FROM crm_cursor WHERE channel = 'run'"))?.since) > Date.now()) await new Promise((ok) => setTimeout(ok, 500));
  return null;
}

// ученики по группам CRM (crm-groups.js seat); модули грузятся при вызове: accounts.js сам зависит от этого файла
export async function seatAll() {
  const [{ placeCode }, { moveStudent }] = await Promise.all([import('./accounts.js'), import('./merge.js')]);
  return crmGroups.seat({ moveStudent, placeCode, addStudent: crmGroups.addStudent });
}
// соединение для команд LMS → CRM (crm-groups.js push); без токена — null
export async function commandIo() {
  const tok = token();
  return tok ? { connect: await defaultConnect(), tok, base: URL_BASE, path: PATH } : null;
}

let ioLoader = null;
const defaultConnect = async () => (await (ioLoader ||= import('socket.io-client'))).io;

// Забрать новое из CRM. Без токена на сервере — выключено (ТЗ §1). Ошибки не роняют вход ученика: последнее принятое состояние остаётся
export async function sync({ connect, now = Date.now(), force = false } = {}) {
  const tok = token();
  if (!tok) return { off: true };
  if (!force && !(await take(now))) return { skipped: true };
  const release = await oneAtATime();
  if (!release) return { waited: true };
  try { return await session(connect, tok, now); } finally { await release(); }
}
async function session(connect, tok, now) {
  const io = connect || await defaultConnect();
  // каналы независимы (у каждого своя позиция, ТЗ §6) — читаются одновременно, чтобы вход ученика ждал один сеанс, а не два
  const out = await Promise.all(CHANNELS.map(async (ch) => {
    let since;
    try { since = await cursor(ch); } catch (e) { return { channel: ch, events: 0, error: e.message }; }
    return readChannel(ch, { connect: io, tok, since });
  }));
  for (const r of out) if (r.error) console.error('CRM sync', r.channel, r.error);
  const seated = await seatAll().catch((e) => { console.error('CRM seat', e.message); return null; });
  await import('./group-setup.js').then((m) => m.fill(now)).catch((e) => console.error('group setup', e.message)); // урок и расписание совместным группам (25.12)
  return { channels: out, seated };
}
