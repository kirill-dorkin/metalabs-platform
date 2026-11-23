// Один вход учителя на всю платформу: cookie ml_teacher действует и в /quiz, и в /exam.
import crypto from 'node:crypto';
import { getDb } from './db.js';
import * as staff from './services/staff.js';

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

// Подбор пароля: неудачные попытки считаются по адресу В БАЗЕ — на Vercel много копий функции,
// и счётчик в памяти одной копии ничего не защищал. 5 ошибок за 15 минут → вход с этого адреса закрыт на 15 минут.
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
// с логином — сотрудник (docs/TZ.md §1). Ошибки считаются по адресу одинаково для обоих способов
export async function checkPassword(password, ip, now = Date.now(), login = '') {
  const key = String(ip || 'x').slice(0, 64);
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

// метка входа: «срок.кто.подпись» (кто — «id~версия пароля» сотрудника или root); старая «срок.подпись» — вход владельца
export function issueCookie(res, secure, uid = 'root') {
  const exp = String(Date.now() + TTL_MS);
  const value = `${exp}.${uid}.${sign(exp + '.' + uid)}`;
  res.setHeader('Set-Cookie', `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${TTL_MS / 1000}${secure ? '; Secure' : ''}`);
}

// Ключ для помощника рассылки на ноутбуке (15.11): та же подпись, что у входа в кабинет, на 6 часов — вставляется в окно помощника
// вместо пароля (в браузере пароль подставляет Chrome; в Терминале его набирают с русской раскладкой)
export const HELPER_TTL_MS = 6 * 3600_000;
export function helperKey(now = Date.now()) { const exp = String(now + HELPER_TTL_MS); return `${exp}.${sign(exp)}`; }

export function clearCookie(res) {
  res.setHeader('Set-Cookie', `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
}

function readCookie(req) {
  const v = parseCookies(req.headers.cookie || '')[COOKIE];
  if (!v) return null;
  const parts = v.split('.');
  if (parts.length === 2) { const [exp, sig] = parts; return exp && sig && Number(exp) >= Date.now() && safeEqual(sig, sign(exp)) ? 'root' : null; }
  if (parts.length === 3) { const [exp, uid, sig] = parts; return exp && uid && sig && Number(exp) >= Date.now() && safeEqual(sig, sign(exp + '.' + uid)) ? uid : null; }
  return null;
}
// вошёл ли сотрудник, который ведёт уроки (видит ответы в презентации) — с проверкой по базе; менеджер — нет (23.11: только пробные и ученики)
export const isTeacher = async (req) => { const u = await currentUser(req).catch(() => null); return !!u && u.role !== 'manager'; };

// кто вошёл: { id, role, name } или null; сотрудника отключили — null (staff.active)
export async function currentUser(req) {
  const uid = readCookie(req);
  if (!uid) return null;
  if (uid === 'root') return { id: 'root', role: 'owner', name: 'Владелец' };
  return staff.active(uid);
}

export async function requireTeacher(req, res, next) {
  const u = await currentUser(req).catch(() => null);
  if (u && u.role === 'manager') return res.status(403).json({ error: 'Нет доступа' }); // менеджер — только /api/manager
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
