// Сотрудники со своим входом (23.11, docs/TZ.md §1): учитель, руководитель обучения, менеджер (пробные уроки и поиск учеников),
// саппорт группы — не роль, а место преподавателя в группе (23.12, SPEC.md §7.36). Владелец — общий пароль TEACHER_PASSWORD (id 'root').
// Пароль хранится только отпечатком scrypt с солью; сам пароль показывается один раз — при создании или сбросе.
import crypto from 'node:crypto';
import { promisify } from 'node:util';
import { getDb } from '../db.js';
import { HttpError } from '../http.js';

const scrypt = promisify(crypto.scrypt);
// 24.12 client — менеджер по работе с клиентами (Кирилл: «Менеджер и менеджер по работе с клиентами - разные роли»): «С кем связаться», server/services/clients.js
export const ROLES = ['teacher', 'head', 'manager', 'client'];
// 23.12, Кирилл: «Пусть будет преподаватель роль, а у группы как основной преподаватель или как саппорт» — роли «саппорт» больше нет;
// старые строки с role = 'support' (22.12) и старые клиенты читаются как преподаватель, данные не переписываем
const roleOf = (r) => (r === 'support' ? 'teacher' : r);
const LOGIN_RE = /^[a-z0-9._-]{3,32}$/;
const ABC = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // без похожих: l/1, O/0

export const normLogin = (s) => String(s || '').trim().toLowerCase();

export async function hash(password) {
  const salt = crypto.randomBytes(16);
  const h = await scrypt(String(password), salt, 32);
  return `scrypt$${salt.toString('base64url')}$${h.toString('base64url')}`;
}
export async function verify(password, stored) {
  const [kind, salt, want] = String(stored || '').split('$');
  if (kind !== 'scrypt' || !salt || !want) return false;
  const h = await scrypt(String(password || ''), Buffer.from(salt, 'base64url'), 32);
  const w = Buffer.from(want, 'base64url');
  return w.length === h.length && crypto.timingSafeEqual(h, w);
}
// для неизвестного логина — та же работа, что для известного: время ответа не подсказывает, есть ли такой логин
const DUMMY = hash('dummy-password-for-timing');

const newPassword = () => Array.from(crypto.randomBytes(10), (b) => ABC[b % ABC.length]).join('');
const row2 = (r) => ({ id: r.id, name: r.name, login: r.login, role: roleOf(r.role), active: !!Number(r.active), createdAt: Number(r.created_at), lastLoginAt: r.last_login_at ? Number(r.last_login_at) : null });
// версия пароля в метке входа: новый пароль — другая версия — старые входы закрываются сами (не сам отпечаток, а его хэш)
const ver = (passHash) => crypto.createHash('sha256').update(String(passHash)).digest('base64url').slice(0, 10);

export async function create({ name, login, role }) {
  const n = String(name || '').trim(), l = normLogin(login), r = roleOf(String(role || 'teacher'));
  if (!n) throw new HttpError(400, 'Имя сотрудника', { field: 'name' });
  if (!LOGIN_RE.test(l)) throw new HttpError(400, 'Логин: 3–32 латинские буквы, цифры, точка, дефис', { field: 'login' });
  if (!ROLES.includes(r)) throw new HttpError(400, 'Неизвестная роль', { field: 'role' });
  const db = await getDb();
  if (await db.get('SELECT id FROM staff WHERE login = ?', [l])) throw new HttpError(409, 'Такой логин уже есть', { field: 'login' });
  const id = crypto.randomBytes(9).toString('base64url'), password = newPassword();
  await db.run('INSERT INTO staff (id, name, login, role, pass_hash, active, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)', [id, n, l, r, await hash(password), Date.now()]);
  return { id, name: n, login: l, role: r, password };
}

export async function list() {
  return (await (await getDb()).all('SELECT * FROM staff ORDER BY created_at')).map(row2);
}

export async function byId(id) {
  const r = await (await getDb()).get('SELECT * FROM staff WHERE id = ?', [String(id || '')]);
  return r ? row2(r) : null;
}

// вход: логин и пароль → сотрудник или null (одинаково для «нет логина» и «не тот пароль»)
export async function check(login, password) {
  const db = await getDb();
  const r = await db.get('SELECT * FROM staff WHERE login = ?', [normLogin(login)]);
  const ok = await verify(password, r ? r.pass_hash : await DUMMY);
  if (!r || !ok || !Number(r.active)) return null;
  await db.run('UPDATE staff SET last_login_at = ? WHERE id = ?', [Date.now(), r.id]);
  return { ...row2(r), uid: r.id + '~' + ver(r.pass_hash) };
}

export async function setActive(id, on) {
  const db = await getDb();
  const r = await db.run('UPDATE staff SET active = ? WHERE id = ?', [on ? 1 : 0, String(id)]);
  if (!r.changes) throw new HttpError(404, 'Сотрудник не найден');
  forget(String(id));
  return byId(id);
}

// исправить имя и роль (23.12, Кирилл: «Надо, что бы я мог и роль менять а то я неправильно добавил и ничего не могу исправить»).
// Преподаватель, который ведёт группы или в них саппорт, другим сотрудником не становится, пока менеджер не снимет его с групп:
// иначе группа осталась бы с человеком, которому кабинет преподавателя закрыт (менеджер) или не нужен (руководитель)
export async function update(id, { name, role }) {
  const cur = await byId(id);
  if (!cur) throw new HttpError(404, 'Сотрудник не найден');
  const n = name === undefined ? cur.name : String(name || '').trim(), r = role === undefined ? cur.role : roleOf(String(role || ''));
  if (!n) throw new HttpError(400, 'Имя сотрудника', { field: 'name' });
  if (!ROLES.includes(r)) throw new HttpError(400, 'Неизвестная роль', { field: 'role' });
  const db = await getDb();
  if (cur.role === 'teacher' && r !== 'teacher') {
    const busy = await db.all('SELECT title FROM study_groups WHERE (teacher_id = ? OR support_id = ?) AND archived = 0 ORDER BY title', [cur.id, cur.id]);
    if (busy.length) throw new HttpError(400, `Сначала снимите его с групп (у менеджера в «Группах»): ${busy.map((x) => x.title).join(', ')}`, { field: 'role' });
  }
  await db.run('UPDATE staff SET name = ?, role = ? WHERE id = ?', [n, r, cur.id]);
  forget(cur.id);
  return byId(cur.id);
}

export async function resetPassword(id) {
  const password = newPassword();
  const r = await (await getDb()).run('UPDATE staff SET pass_hash = ? WHERE id = ?', [await hash(password), String(id)]);
  if (!r.changes) throw new HttpError(404, 'Сотрудник не найден');
  forget(String(id));
  return { password };
}

// кто вошёл: на каждый запрос — из базы с коротким запоминанием (отключённый теряет вход в течение 15 секунд на других копиях сервера)
const CACHE = new Map();
const TTL = 15_000;
export function forget(id) { CACHE.delete(id); }
// uid из метки входа — «id~версия пароля»; не та версия (пароль сменили) или отключён — null
export async function active(uid) {
  const [id, v] = String(uid).split('~');
  let c = CACHE.get(id);
  if (!c || Date.now() - c.at >= TTL || v !== c.ver) { // другая версия пароля: его могли сменить через другую копию сервера (27.12)
    const r = await (await getDb()).get('SELECT * FROM staff WHERE id = ?', [id]);
    c = { at: Date.now(), user: r && Number(r.active) ? { id: r.id, role: roleOf(r.role), name: r.name } : null, ver: r ? ver(r.pass_hash) : null };
    CACHE.set(id, c);
  }
  return c.user && v === c.ver ? c.user : null;
}
