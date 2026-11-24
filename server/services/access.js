// Вход приложений и устройств (24.11, docs/APP-API.md, SPEC.md 7.12): телефон входит один раз и дальше предъявляет ключ устройства
// в заголовке «Authorization: Bearer …» — вместо cookie сайта (сотрудник) и секрета в адресе (ученик).
// Ключ — 32 случайных байта, в базе только его отпечаток. Срок двигается, пока ключом пользуются.
// Отзыв сам собой, как у cookie кабинета: в subject — версия пароля сотрудника или личной ссылки ученика; сменили — ключ не подходит.
import crypto from 'node:crypto';
import { getDb } from '../db.js';
import { HttpError } from '../http.js';
import { bindDevice } from './groups.js';

const DAY = 864e5;
// сколько ключ живёт без использования: сотрудник видит данные всех учеников — срок короче
export const TTL = { staff: 30 * DAY, student: 180 * DAY };
const TOUCH_MS = 3600_000; // срок двигаем не чаще раза в час: без записи в базу на каждый запрос
const LINK_RE = /^[A-Za-z0-9_-]{16,64}$/;
const sha = (s) => crypto.createHash('sha256').update(String(s)).digest('base64url');
const ver = (secret) => sha(secret).slice(0, 10);
const short = (s, n) => String(s ?? '').trim().slice(0, n) || null;

export const bearer = (req) => /^Bearer\s+(\S+)$/i.exec(String(req.headers.authorization || ''))?.[1] || '';

// новый ключ устройства; label — подпись для людей («iPhone 15 · iOS 19 · 1.0.0»), device — номер устройства из страниц урока
export async function issue(kind, subject, { device, label } = {}, now = Date.now()) {
  const token = crypto.randomBytes(32).toString('base64url'), expiresAt = now + TTL[kind];
  const db = await getDb();
  await db.run('DELETE FROM app_sessions WHERE expires_at < ?', [now]); // истёкшие ключи — служебные записи, не данные учеников
  await db.run('INSERT INTO app_sessions (token_hash, kind, subject, device, label, created_at, last_seen, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [sha(token), kind, subject, short(device, 80), short(label, 120), now, now, expiresAt]);
  return { token, expiresAt };
}

// действующий вход по ключу: { kind, subject } или null
export async function find(token, now = Date.now()) {
  if (!token) return null;
  const db = await getDb(), hash = sha(token);
  const s = await db.get('SELECT kind, subject, last_seen, expires_at FROM app_sessions WHERE token_hash = ?', [hash]);
  if (!s || Number(s.expires_at) < now) return null;
  if (now - Number(s.last_seen) > TOUCH_MS) await db.run('UPDATE app_sessions SET last_seen = ?, expires_at = ? WHERE token_hash = ?', [now, now + TTL[s.kind], hash]);
  return s;
}

// «Выйти» на этом устройстве
export async function revoke(token) {
  if (token) await (await getDb()).run('DELETE FROM app_sessions WHERE token_hash = ?', [sha(token)]);
}

// Ученик: личная ссылка (целиком — из QR или перехода по ссылке — или только её код) → ключ устройства
export async function studentSignIn(link, meta = {}, now = Date.now()) {
  const raw = String(link || '').trim();
  const k = /[?&#]k=([A-Za-z0-9_-]+)/.exec(raw)?.[1] || raw;
  const st = LINK_RE.test(k) ? await (await getDb()).get('SELECT id, group_id, full_name FROM students WHERE report_token = ?', [k]) : null;
  if (!st) throw new HttpError(401, 'Ссылка не подошла — попросите у преподавателя новую', { field: 'link' });
  // телефон запоминается за учеником, как после ввода кода на уроке: на занятии код не спросят
  if (meta.device) await bindDevice(st.id, st.group_id, meta.device, now);
  return { ...(await issue('student', st.id + '~' + ver(k), meta, now)), student: { id: st.id, name: st.full_name } };
}

// Ученик по ключу устройства: { id, token — его личная ссылка } или 401 (ключа нет, истёк, ссылку ученика заменили)
export async function student(req, now = Date.now()) {
  const s = await find(bearer(req), now);
  const [id, v] = s && s.kind === 'student' ? s.subject.split('~') : [];
  const r = id ? await (await getDb()).get('SELECT report_token FROM students WHERE id = ?', [id]) : null;
  if (!r?.report_token || ver(r.report_token) !== v) throw new HttpError(401, 'Войдите в приложение заново');
  return { id, token: r.report_token };
}
