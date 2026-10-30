// Один вход учителя на всю платформу: cookie ml_teacher действует и в /quiz, и в /exam.
import crypto from 'node:crypto';

const COOKIE = 'ml_teacher';
const TTL_MS = 12 * 3600_000;

export const DEFAULT_PASSWORD = 'teacher';
export const teacherPassword = () => process.env.TEACHER_PASSWORD || DEFAULT_PASSWORD;
export const usingDefaultPassword = () => !process.env.TEACHER_PASSWORD;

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

const attemptsByIp = new Map();
export function checkPassword(password, ip) {
  const key = ip || 'x';
  const rec = attemptsByIp.get(key) || { n: 0, until: 0 };
  if (rec.until > Date.now()) return { ok: false, locked: true };
  const ok = safeEqual(password || '', teacherPassword());
  if (!ok) {
    rec.n++;
    if (rec.n >= 6) { rec.until = Date.now() + 60_000; rec.n = 0; }
    attemptsByIp.set(key, rec);
  } else attemptsByIp.delete(key);
  return { ok };
}

export function issueCookie(res, secure) {
  const exp = String(Date.now() + TTL_MS);
  const value = `${exp}.${sign(exp)}`;
  res.setHeader('Set-Cookie', `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${TTL_MS / 1000}${secure ? '; Secure' : ''}`);
}

export function clearCookie(res) {
  res.setHeader('Set-Cookie', `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
}

export function isTeacher(req) {
  const v = parseCookies(req.headers.cookie || '')[COOKIE];
  if (!v) return false;
  const [exp, sig] = v.split('.');
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  return safeEqual(sig, sign(exp));
}

export function requireTeacher(req, res, next) {
  if (isTeacher(req)) return next();
  res.status(401).json({ error: 'Требуется вход преподавателя' });
}
