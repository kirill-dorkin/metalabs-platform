// Кабинет родителя (24.12, Кирилл: «Акк для родителя. Там должно быть - посещения, оплата, успеваемость»). Только чтение.
// Вход на той же странице, что у ученика: номер телефона и 0000, потом свой пароль. Номер ищется среди телефонов родителей
// из анкеты (students.parent_phone, последние 9 цифр, как у ученика). Дети — все ученики с этим номером родителя: переключатель между ними.
// Номер ученика важнее: accounts.login сначала ищет ученика (аккаунт или CRM) и приходит сюда, только если ученика с этим номером нет.
// Счётчики подбора пароля — те же, что у ученика (accounts.login): эта часть только отвечает «подошло» или null.
import crypto from 'node:crypto';
import { getDb } from '../db.js';
import { HttpError } from '../http.js';
import { hash, verify } from './staff.js';
import * as crmEvents from './crm-events.js';
import { cabinet } from './cabinet.js';
import { reportLink } from './summary.js';
import { phoneKey, FIRST_PASSWORD, MIN_PASSWORD } from './accounts.js';

const newToken = () => crypto.randomBytes(24).toString('base64url');

// дети родителя: ученики в группе (убранные из группы не показываются), номер родителя в любой записи (+996 555…, 0555…)
async function kids(db, nine) {
  return (await db.all("SELECT id, full_name, parent_phone FROM students WHERE archived = 0 AND parent_phone IS NOT NULL AND parent_phone <> '' ORDER BY full_name"))
    .filter((s) => phoneKey(s.parent_phone) === nine);
}
// номер знаком как родительский: есть аккаунт родителя или дети с этим номером
export const knows = async (db, nine) => !!(await db.get('SELECT 1 AS x FROM parent_accounts WHERE phone = ?', ['996' + nine])) || (await kids(db, nine)).length > 0;

// { p } — ключ родителя на устройстве; null — не подошло (счёт неверных попыток ведёт accounts.login)
export async function login(db, nine, password, now = Date.now()) {
  const phone = '996' + nine;
  const r = await db.get('SELECT id, token, pass_hash FROM parent_accounts WHERE phone = ?', [phone]);
  if (r) {
    if (!(await verify(password, r.pass_hash))) return null;
    await db.run('UPDATE parent_accounts SET last_login_at = ? WHERE id = ?', [now, r.id]);
    return { p: r.token };
  }
  if (String(password) !== FIRST_PASSWORD || !(await kids(db, nine)).length) return null;
  const token = newToken();
  await db.run('INSERT INTO parent_accounts (id, phone, pass_hash, token, pass_default, created_at, last_login_at) VALUES (?, ?, ?, ?, 1, ?, ?)',
    [crypto.randomUUID(), phone, await hash(FIRST_PASSWORD), token, now, now]);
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
  if (Number(r.pass_default)) return { phone: r.phone, newPassword: true, children: [] };
  const list = await kids(await getDb(), r.phone.slice(3));
  return { phone: r.phone, newPassword: false, children: list.map((s) => ({ id: s.id, name: s.full_name })) };
}

// свой пароль вместо 0000, как у ученика (accounts.setPassword): новый ключ закрывает входы, сделанные с 0000
export async function setPassword(p, { password } = {}) {
  const r = await need(p), pw = String(password || '');
  if (!Number(r.pass_default)) throw new HttpError(403, 'Пароль уже задан. Новый пароль даёт менеджер.');
  if (pw.length < MIN_PASSWORD) throw new HttpError(400, `Пароль — не короче ${MIN_PASSWORD} знаков`, { field: 'password' });
  const token = newToken();
  await (await getDb()).run('UPDATE parent_accounts SET pass_hash = ?, token = ?, pass_default = 0 WHERE id = ? AND pass_default = 1', [await hash(pw), token, r.id]);
  return { p: token };
}

// Один ребёнок: оплата из CRM, посещения и успеваемость (то же главное, что в кабинете ученика). Чужой ребёнок — 404, как несуществующий
export async function child(p, id, now = Date.now()) {
  const r = await need(p), db = await getDb();
  if (Number(r.pass_default)) throw new HttpError(403, 'Сначала задайте свой пароль');
  const st = (await kids(db, r.phone.slice(3))).find((s) => s.id === String(id || ''));
  if (!st) throw new HttpError(404, 'Ученик не найден');
  const { group_id: groupId } = await db.get('SELECT group_id FROM students WHERE id = ?', [st.id]);
  // код CRM ребёнка: через его аккаунт или запись, которую менеджер поставил в группу по коду
  const c = await db.get(`SELECT code, stage, blocked, reason FROM crm_codes WHERE student_id = ? OR code = (SELECT crm_code FROM student_accounts WHERE student_id = ?)`, [st.id, st.id]);
  const payment = c ? {
    stage: c.stage || null, blocked: !!c.blocked, reason: c.blocked ? crmEvents.REASON_TEXT[c.reason] || 'доступ приостановлен' : null,
    reminders: (await crmEvents.reminders({ now })).filter((x) => x.code === c.code).map((x) => ({ overdue: x.overdue, title: x.payment.title, amount: x.payment.amount, due: x.payment.due })),
  } : null;
  const out = { name: st.full_name, payment, group: null, progress: null, grades: [], lessons: [] };
  if (!groupId) return out;
  const cab = await cabinet((await reportLink(st.id)).token, now, { visit: false }); // visit: false — вход родителя не считается днём ученика
  return {
    ...out, group: cab.student.group,
    progress: { attendance: cab.progress.attendance, passed: cab.progress.passed, lessons: cab.progress.lessons, passPercent: cab.progress.passPercent },
    grades: cab.grades.modules.map((m) => ({ title: m.title, mark: m.mark, done: m.done, due: m.due, allDone: m.allDone })),
    lessons: cab.lessons.map((l) => ({ lessonId: l.lessonId, name: l.name, title: l.title, date: l.date, live: !!l.live, att: l.att, work: l.work,
      homework: l.homework ? { done: l.homework.done, total: l.homework.total } : null })),
  };
}
