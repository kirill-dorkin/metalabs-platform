// Кабинет родителя (24.12, Кирилл: «Акк для родителя. Там должно быть - посещения, оплата, успеваемость»). Только чтение.
// Вход на той же странице, что у ученика: номер телефона и 0000, потом свой пароль. Номер ищется среди телефонов родителей
// из анкеты (students.parent_phone, полный номер с кодом страны, как у ученика: accounts.pick). Дети — все ученики с этим номером родителя: переключатель между ними.
// Номер ученика важнее: accounts.login сначала ищет ученика (аккаунт или CRM) и приходит сюда, только если ученика с этим номером нет.
// Счётчики подбора пароля — те же, что у ученика (accounts.login): эта часть только отвечает «подошло» или null.
import crypto from 'node:crypto';
import { getDb } from '../db.js';
import { HttpError } from '../http.js';
import { hash, verify } from './staff.js';
import * as crmEvents from './crm-events.js';
import { cabinet } from './cabinet.js';
import { reportLink } from './summary.js';
import { pick, FIRST_PASSWORD, newPassword, loginKey, RESET_MS } from './accounts.js';
import { clear } from '../limits.js';
import { phoneDigits, samePhone } from '../../web/app/validate.js';

const newToken = () => crypto.randomBytes(24).toString('base64url');

const withKids = async (db, archived = 0) => (await db.all("SELECT id, full_name, parent_phone, left_reason FROM students WHERE archived = ? AND parent_phone IS NOT NULL AND parent_phone <> '' ORDER BY full_name", [archived]))
  .map((s) => ({ ...s, num: phoneDigits(s.parent_phone) }));
// номер аккаунта родителя. До 26.12 любой номер хранился как '996' + последние 9 цифр: если такого кыргызского номера
// в анкетах нет, настоящий — тот иностранный с этими 9 цифрами, если он один
async function realPhone(db, phone) {
  const all = await withKids(db);
  if (!phone.startsWith('996') || all.some((s) => samePhone(s.num, phone))) return phone;
  const old = [...new Set(all.map((s) => s.num).filter((d) => d && d.slice(-9) === phone.slice(3)))];
  return old.length === 1 ? old[0] : phone;
}
// дети родителя: ученики в группе (убранные из группы не показываются), номер родителя в любой записи (+996 555…, 0555…, +7 …)
async function kids(db, phone) {
  return pick(await withKids(db), await realPhone(db, phone), (s) => s.num);
}
// аккаунт родителя по номеру (полному или без кода страны); несколько подходят — не угадываем
async function account(db, phone) {
  const rows = await db.all('SELECT id, token, pass_hash, phone FROM parent_accounts WHERE phone LIKE ?', ['%' + phone.slice(-9)]);
  const real = new Map(await Promise.all(rows.map(async (r) => [r.id, await realPhone(db, r.phone)])));
  const hit = pick(rows, phone, (r) => real.get(r.id));
  return hit.length === 1 ? hit[0] : null;
}
// номер знаком как родительский: есть аккаунт родителя или дети с этим номером
export const knows = async (db, phone) => !!(await account(db, phone)) || (await kids(db, phone)).length > 0;

// { p } — ключ родителя на устройстве; null — не подошло (счёт неверных попыток ведёт accounts.login)
export async function login(db, phone, password, now = Date.now()) {
  const r = await account(db, phone);
  if (r) {
    if (!(await verify(password, r.pass_hash))) return null;
    await db.run('UPDATE parent_accounts SET last_login_at = ? WHERE id = ?', [now, r.id]);
    return { p: r.token };
  }
  const list = String(password) === FIRST_PASSWORD ? await kids(db, phone) : [];
  // под номером дети с разными полными номерами (запись без кода страны) — не угадываем
  if (!list.length || new Set(list.map((s) => s.num)).size > 1) return null;
  // аккаунт с этим номером уже есть, но не нашёлся однозначно (старый '996' + 9 цифр): второй не заводим
  const num = list[0].num;
  if (await db.get('SELECT 1 AS x FROM parent_accounts WHERE phone IN (?, ?)', [num, '996' + num.slice(-9)])) throw new HttpError(409, 'По этому номеру уже есть аккаунт, напишите менеджеру.', { field: 'login' });
  const token = newToken();
  await db.run('INSERT INTO parent_accounts (id, phone, pass_hash, token, pass_default, created_at, last_login_at) VALUES (?, ?, ?, ?, 1, ?, ?)',
    [crypto.randomUUID(), num, await hash(FIRST_PASSWORD), token, now, now]);
  return { p: token };
}

async function need(p) {
  const r = typeof p === 'string' && p.length >= 20 ? await (await getDb()).get('SELECT * FROM parent_accounts WHERE token = ?', [p]) : null;
  if (!r) throw new HttpError(401, 'Войдите заново');
  return r;
}

export async function state(p) {
  const r = await need(p);
  // 25.12: с 0000 (общий для всех) — ни имён, ни данных детей, пока родитель не задаст свой пароль
  const db = await getDb(), phone = await realPhone(db, r.phone);
  if (Number(r.pass_default)) return { phone, newPassword: true, children: [] };
  const list = await kids(db, phone);
  // убран из группы (27.12): страница говорит об этом прямо, а не «проверьте номер в анкете»
  const away = pick(await withKids(db, 1), phone, (s) => s.num).filter((s) => !['mistake', 'moved'].includes(s.left_reason) && !list.some((k) => k.full_name === s.full_name));
  return { phone, newPassword: false, children: list.map((s) => ({ id: s.id, name: s.full_name })), away: away.map((s) => ({ name: s.full_name, frozen: s.left_reason === 'freeze', done: s.left_reason === 'done' })) };
}

// свой пароль вместо 0000, как у ученика (accounts.setPassword): новый ключ закрывает входы, сделанные с 0000
export async function setPassword(p, { password } = {}) {
  const r = await need(p);
  if (!Number(r.pass_default)) throw new HttpError(403, 'Пароль уже задан. Новый пароль даёт менеджер.');
  const pw = newPassword(password), token = newToken();
  await (await getDb()).run('UPDATE parent_accounts SET pass_hash = ?, token = ?, pass_default = 0 WHERE id = ? AND pass_default = 1', [await hash(pw), token, r.id]);
  return { p: token };
}

// Один ребёнок: оплата из CRM, посещения и успеваемость (то же главное, что в кабинете ученика). Чужой ребёнок — 404, как несуществующий
export async function child(p, id, now = Date.now()) {
  const r = await need(p), db = await getDb();
  if (Number(r.pass_default)) throw new HttpError(403, 'Сначала задайте свой пароль');
  const st = (await kids(db, r.phone)).find((s) => s.id === String(id || ''));
  if (!st) throw new HttpError(404, 'Ученик не найден');
  const { group_id: groupId } = await db.get('SELECT group_id FROM students WHERE id = ?', [st.id]);
  const payment = await crmEvents.paymentOf(st.id, now);
  const out = { name: st.full_name, payment, group: null, progress: null, grades: [], lessons: [] };
  if (!groupId) return out;
  const cab = await cabinet((await reportLink(st.id)).token, now, { visit: false }); // visit: false — вход родителя не считается днём ученика
  const path = cab.blocks.flatMap((b) => b.lessons), before = new Set(path.filter((l) => l.before).map((l) => l.id)); // прошли до прихода ребёнка
  const away = new Set(path.filter((l) => l.away).map((l) => l.id)); // или пока он был на заморозке
  return {
    ...out, group: cab.student.group,
    progress: { attendance: cab.progress.attendance, passed: cab.progress.passed, lessons: cab.progress.lessons, passPercent: cab.progress.passPercent },
    grades: cab.grades.modules.map((m) => ({ title: m.title, mark: m.mark, done: m.done, due: m.due, allDone: m.allDone })),
    lessons: cab.lessons.map((l) => ({ lessonId: l.lessonId, name: l.name, title: l.title, date: l.date, live: !!l.live, before: before.has(l.lessonId), away: away.has(l.lessonId), att: l.att, work: l.work,
      homework: l.homework ? { done: l.homework.done, total: l.homework.total } : null })),
  };
}

// Забыл пароль (27.12): сайт отвечал «новый даёт менеджер», а дать его менеджеру было нечем. Ссылка на 3 дня, та же страница /me/?reset=…
export const hasAccount = async (parentPhone) => { const d = phoneDigits(parentPhone); return !!d && !!(await account(await getDb(), d)); };
export async function resetLink(studentId, now = Date.now()) {
  const db = await getDb(), st = await db.get('SELECT parent_phone FROM students WHERE id = ?', [String(studentId)]), d = phoneDigits(st?.parent_phone);
  const r = d && await account(db, d);
  if (!r) throw new HttpError(404, 'Родитель ещё не входил: первый вход по номеру телефона и паролю 0000');
  const t = newToken();
  await db.run('UPDATE parent_accounts SET reset_token = ?, reset_until = ? WHERE id = ?', [t, now + RESET_MS, r.id]);
  return { path: `/me/?reset=${t}` };
}
// { p } — новый ключ; прежние входы закрываются. null — такой ссылки у родителей нет или она устарела
export async function reset(token, password, now = Date.now()) {
  const db = await getDb(), r = await db.get('SELECT id, phone, reset_until FROM parent_accounts WHERE reset_token = ?', [token]);
  if (!r || Number(r.reset_until) < now) return null;
  const pw = newPassword(password), p = newToken();
  await db.run('UPDATE parent_accounts SET pass_hash = ?, token = ?, pass_default = 0, reset_token = NULL, reset_until = NULL, last_login_at = ? WHERE id = ?', [await hash(pw), p, now, r.id]);
  await clear(loginKey(r.phone));
  return { p };
}
