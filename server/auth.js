// Один вход учителя на всю платформу: cookie ml_teacher действует и в /quiz, и в /exam.
// Приложение на телефоне вместо cookie предъявляет ключ устройства (server/services/access.js, docs/APP-API.md).
import crypto from 'node:crypto';
import { getDb } from './db.js';
import * as staff from './services/staff.js';
import * as access from './services/access.js';

const COOKIE = 'ml_teacher';
const TTL_MS = 12 * 3600_000;

export const DEFAULT_PASSWORD = 'teacher';
export const teacherPassword = () => process.env.TEACHER_PASSWORD || DEFAULT_PASSWORD;
export const usingDefaultPassword = () => !process.env.TEACHER_PASSWORD;
// Без SESSION_SECRET ключ подписи cookie выводится из пароля: работает, но при утечке пароля нельзя «сбросить» входы отдельно
export const usingDerivedSecret = () => !process.env.SESSION_SECRET;

const secret = () => process.env.SESSION_SECRET || crypto.createHash('sha256').update(`ml:${teacherPassword()}`).digest('hex');
const sign = (v) => crypto.createHmac('sha256', secret()).update(v).digest('base64url');

function safeEqual(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

export function parseCookies(header = '') {
  const out = {};
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

// Подбор пароля: неудачные попытки считаются В БАЗЕ — на Vercel много копий функции, и счётчик в памяти одной копии ничего
// не защищал. Счёт — по адресу и логину (28.11): 5 ошибок за 15 минут → этот вход с этого адреса закрыт на 15 минут.
// По одному адресу было нельзя: весь класс выходит через один Wi-Fi школы, и ученик закрывал вход преподавателю.
export const LOGIN_MAX_FAILS = 5;
export const LOGIN_WINDOW_MS = 15 * 60_000;
export const LOGIN_LOCK_MS = 15 * 60_000;
const memory = new Map(); // запасной счётчик, если базы нет

async function loadRec(ip) {
  try {
    const db = await getDb();
    const r = await db.get('SELECT fails, window_start, locked_until FROM login_attempts WHERE ip = ?', [ip]);
    return { db, rec: r ? { fails: Number(r.fails), windowStart: Number(r.window_start), lockedUntil: Number(r.locked_until) } : null };
  } catch { return { db: null, rec: memory.get(ip) || null }; }
}
async function saveRec(db, ip, rec, exists) {
  if (!db) { if (rec) memory.set(ip, rec); else memory.delete(ip); return; }
  if (!rec) await db.run('DELETE FROM login_attempts WHERE ip = ?', [ip]);
  else if (exists) await db.run('UPDATE login_attempts SET fails = ?, window_start = ?, locked_until = ? WHERE ip = ?', [rec.fails, rec.windowStart, rec.lockedUntil, ip]);
  else await db.run('INSERT INTO login_attempts (ip, fails, window_start, locked_until) VALUES (?, ?, ?, ?)', [ip, rec.fails, rec.windowStart, rec.lockedUntil]);
}

// → { ok, uid } или { ok: false, locked: true, retryAfter: секунд }. Без логина — общий пароль (владелец, uid 'root');
// с логином — сотрудник (docs/TZ.md §1). Ошибки общего пароля — по адресу, сотрудника — по адресу и логину
export async function checkPassword(password, ip, now = Date.now(), login = '') {
  const who = staff.normLogin(login).slice(0, 32);
  const key = String(ip || 'x').slice(0, 64) + (who ? '|' + who : '');
  const { db, rec } = await loadRec(key);
  if (rec && rec.lockedUntil > now) return { ok: false, locked: true, retryAfter: Math.ceil((rec.lockedUntil - now) / 1000) };
  let uid = null;
  if (String(login || '').trim()) { const u = await staff.check(login, password); uid = u ? u.uid : null; }
  else if (safeEqual(password || '', teacherPassword())) uid = 'root';
  if (uid) { if (rec) await saveRec(db, key, null, true); return { ok: true, uid }; }
  const fresh = !rec || now - rec.windowStart > LOGIN_WINDOW_MS;
  const next = { fails: fresh ? 1 : rec.fails + 1, windowStart: fresh ? now : rec.windowStart, lockedUntil: 0 };
  if (next.fails >= LOGIN_MAX_FAILS) next.lockedUntil = now + LOGIN_LOCK_MS;
  await saveRec(db, key, next, !!rec);
  return next.lockedUntil ? { ok: false, locked: true, retryAfter: Math.ceil(LOGIN_LOCK_MS / 1000) } : { ok: false };
}

// метка входа: «срок.кто.подпись» (кто — «id~версия пароля» сотрудника или root)
const stamp = (uid, ttl, now = Date.now()) => { const exp = String(now + ttl); return `${exp}.${uid}.${sign(exp + '.' + uid)}`; };
export function issueCookie(res, secure, uid = 'root') {
  res.setHeader('Set-Cookie', `${COOKIE}=${stamp(uid, TTL_MS)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${TTL_MS / 1000}${secure ? '; Secure' : ''}`);
}

// Ключ для помощника рассылки на ноутбуке (15.11): та же метка, что у входа в кабинет, на 6 часов — вставляется в окно помощника
// вместо пароля (в браузере пароль подставляет Chrome; в Терминале его набирают с русской раскладкой).
// Ключ — вход ТОГО, кто его взял (24.11): раньше в ключе не было «кто», и ключ учителя открывал кабинет с правами владельца
export const HELPER_TTL_MS = 6 * 3600_000;
export const helperKey = (uid = 'root', now = Date.now()) => stamp(uid, HELPER_TTL_MS, now);

export function clearCookie(res) {
  res.setHeader('Set-Cookie', `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
}

function readCookie(req) {
  const [exp, uid, sig, more] = String(parseCookies(req.headers.cookie || '')[COOKIE] || '').split('.');
  return exp && uid && sig && more === undefined && Number(exp) >= Date.now() && safeEqual(sig, sign(exp + '.' + uid)) ? uid : null;
}
// вошёл ли сотрудник, который ведёт уроки (видит ответы в презентации) — с проверкой по базе; менеджер — нет (23.11: только пробные и ученики)
export const isTeacher = async (req) => { const u = await currentUser(req).catch(() => null); return !!u && u.role !== 'manager' && u.role !== 'client'; };

// владелец в ключе устройства — с версией общего пароля: сменили TEACHER_PASSWORD — телефоны владельца вышли (cookie живёт 12 часов, ключ — месяц).
// Версия — подпись секретом сервера, а не просто хэш: по записи в базе пароль владельца не подобрать
export const ownerUid = () => 'root~' + sign('owner:' + teacherPassword()).slice(0, 10);
// uid из метки входа → { id, role, name } или null; сотрудника отключили или сменили пароль — null (staff.active)
export async function userOf(uid) {
  if (!uid) return null;
  return uid === 'root' || uid === ownerUid() ? { id: 'root', role: 'owner', name: 'Владелец' } : staff.active(uid);
}

// кто вошёл. Вход — ключ устройства (приложение) или cookie кабинета; прислали ключ — входим только им: негодный ключ не прикрывается cookie
export async function currentUser(req) {
  const key = access.bearer(req);
  req.authUid = key ? await access.find(key).then((s) => (s && s.kind === 'staff' ? s.subject : null)) : readCookie(req);
  return userOf(req.authUid);
}

export async function requireTeacher(req, res, next) {
  const u = await currentUser(req).catch(() => null);
  if (u && (u.role === 'manager' || u.role === 'client')) return res.status(403).json({ error: 'Нет доступа' }); // менеджер — только /api/manager, по клиентам — /api/clients
  if (u) { req.user = u; return next(); }
  res.status(401).json({ error: 'Требуется вход преподавателя' });
}
// любой вошедший сотрудник (кабинет менеджера: менеджер, руководитель, владелец — requireRole дальше)
export async function requireStaff(req, res, next) {
  const u = await currentUser(req).catch(() => null);
  if (u) { req.user = u; return next(); }
  res.status(401).json({ error: 'Требуется вход' });
}

// только для ролей: requireRole('head', 'owner')
export const requireRole = (...roles) => (req, res, next) => (req.user && roles.includes(req.user.role) ? next() : res.status(403).json({ error: 'Нет доступа' }));
