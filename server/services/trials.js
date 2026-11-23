// Пробные уроки (23.11, Кирилл: «менеджер легко записывает человека буквально на завтра»; docs/SCENARIOS.md, «Пробный урок»).
// Пробный — это занятие группы по её расписанию (те же пары, что в «Занятиях»: отмены и переносы учтены). Отдельной группы
// «пробных» не нужно; если пробные идут отдельно — заводится группа с расписанием, и её пары появляются здесь сами.
// «Пришёл» — не отметка менеджера: человек на уроке сканирует QR «Для гостей», вписывает имя и телефон — и смотрит урок
// с телефона; по телефону (или фамилии и имени) он находится здесь, с минутами на уроке.
import crypto from 'node:crypto';
import { getDb } from '../db.js';
import { HttpError } from '../http.js';
import * as groups from './groups.js';
import * as staff from './staff.js';
import * as sessions from './sessions.js';
import { program, lessonTitle } from './program.js';
import { nameProblem, capitalize, nameKey } from './lesson.js';
import { normalizePhone } from '../../web/app/validate.js';

const H = 3600_000, DAY = 24 * H;
const PAIR_MIN = 90;
export const SLOT_DAYS = 7;          // записать можно на неделю вперёд — дальше расписание чаще меняется
const LIST_BACK = 14 * DAY;          // в списке — записи за 2 недели назад (пришёл / не пришёл)
const tail = (p) => String(p || '').replace(/\D/g, '').slice(-9); // сравнение телефонов: последние 9 цифр (+996 / 0 / без кода)

// Пары всех групп на неделю вперёд: когда, группа, преподаватель, урок, сколько уже записано
export async function slots(now = Date.now(), days = SLOT_DAYS) {
  const [gs, people] = await Promise.all([groups.list(), staff.list()]);
  const names = Object.fromEntries(people.map((s) => [s.id, s.name]));
  const db = await getDb();
  const booked = await db.all('SELECT group_id, at, COUNT(*) AS n FROM trials WHERE cancelled_at IS NULL AND at > ? GROUP BY group_id, at', [now]);
  const count = new Map(booked.map((b) => [b.group_id + ':' + Number(b.at), Number(b.n)]));
  const out = [];
  for (const g of gs.filter((x) => (x.schedule || []).length)) {
    const p = await program(g.id, now);
    for (const s of await sessions.plan(g, p, now, days)) {
      out.push({ groupId: g.id, group: g.title, teacher: names[g.teacherId] || null, at: s.at, moved: s.moved,
        lessonId: s.lessonId, title: s.lessonId ? lessonTitle(s.lessonId) : null, students: g.count, booked: count.get(g.id + ':' + s.at) || 0 });
    }
  }
  return out.sort((a, b) => a.at - b.at || a.group.localeCompare(b.group, 'ru', { numeric: true }));
}

async function slotOf(groupId, at, now) {
  const s = (await slots(now)).find((x) => x.groupId === String(groupId || '') && x.at === Number(at));
  if (!s) throw new HttpError(400, 'Такого занятия нет в расписании на неделю — выберите из списка', { field: 'slot' });
  return s;
}

function person({ fullName, phone }) {
  const problem = nameProblem(fullName);
  if (problem) throw new HttpError(400, problem, { field: 'fullName' });
  const p = normalizePhone(phone);
  if (p.error) throw new HttpError(400, p.error, { field: 'phone' });
  return { name: capitalize(fullName).slice(0, 80), phone: p.digits };
}

export async function create(body = {}, by = null, now = Date.now()) {
  const who = person(body);
  const s = await slotOf(body.groupId, body.at, now);
  const db = await getDb();
  const same = await db.get('SELECT id FROM trials WHERE cancelled_at IS NULL AND group_id = ? AND at = ? AND phone = ?', [s.groupId, s.at, who.phone]);
  if (same) throw new HttpError(409, 'Этот человек уже записан на это занятие', { field: 'phone' });
  const id = crypto.randomBytes(8).toString('base64url');
  const note = String(body.note || '').replace(/\s+/g, ' ').trim().slice(0, 300) || null;
  await db.run('INSERT INTO trials (id, full_name, phone, group_id, at, lesson_id, note, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [id, who.name, who.phone, s.groupId, s.at, s.lessonId, note, by, now]);
  return (await list(now)).trials.find((t) => t.id === id);
}

// Перенести на другое занятие (не смог прийти — «запишите на четверг»): та же запись, новое время
export async function move(id, body = {}, now = Date.now()) {
  const db = await getDb();
  const t = await db.get('SELECT * FROM trials WHERE id = ?', [String(id)]);
  if (!t) throw new HttpError(404, 'Запись не найдена');
  const s = await slotOf(body.groupId, body.at, now);
  await db.run('UPDATE trials SET group_id = ?, at = ?, lesson_id = ?, cancelled_at = NULL WHERE id = ?', [s.groupId, s.at, s.lessonId, t.id]);
  return (await list(now)).trials.find((x) => x.id === t.id);
}

export async function cancel(id, on = true, now = Date.now()) {
  const r = await (await getDb()).run('UPDATE trials SET cancelled_at = ? WHERE id = ?', [on ? now : null, String(id)]);
  if (!r.changes) throw new HttpError(404, 'Запись не найдена');
  return { ok: true };
}

// Визиты гостей уроков за период: гость (имя, телефон, группа) и его занятия — минуты, в классе или онлайн
async function guestVisits(db, from) {
  const rows = await db.all(`SELECT g.id AS gid, g.name, g.contact, g.group_id, g.student_id, a.online_ms, a.class_beats, a.online_beats, m.started_at, m.lesson_id, m.group_id AS mgroup
    FROM lesson_guests g JOIN attendance a ON (a.guest_id = g.id OR (g.student_id IS NOT NULL AND a.student_id = g.student_id)) JOIN class_meetings m ON m.id = a.meeting_id
    WHERE m.started_at > ? AND m.group_id = g.group_id ORDER BY m.started_at`, [from]);
  return rows.map((r) => ({ guestId: r.gid, name: r.name, contact: r.contact || '', groupId: r.group_id, studentId: r.student_id || null, at: Number(r.started_at), lessonId: r.lesson_id,
    minutes: Math.round(Number(r.online_ms) / 60_000), place: Number(r.class_beats) >= Number(r.online_beats) ? 'class' : 'online' }));
}

// Записи (2 недели назад и вперёд) с состоянием и гости, пришедшие без записи
export async function list(now = Date.now()) {
  const db = await getDb();
  const from = now - LIST_BACK;
  const [rows, gs, people, visits] = await Promise.all([
    db.all('SELECT * FROM trials WHERE at > ? ORDER BY at', [from]),
    groups.list({ archived: true }), staff.list(), guestVisits(db, from - DAY),
  ]);
  const gOf = Object.fromEntries(gs.map((g) => [g.id, g]));
  const names = Object.fromEntries(people.map((s) => [s.id, s.name]));
  const used = new Set();
  const trials = rows.map((r) => {
    const at = Number(r.at);
    // пришёл: гость этой группы с тем же телефоном (или фамилией и именем) на занятии около этого времени
    const v = visits.find((x) => x.groupId === r.group_id && x.at > at - 2 * H && x.at < at + 3 * H
      && ((tail(x.contact).length === 9 && tail(x.contact) === tail(r.phone)) || nameKey(x.name) === nameKey(r.full_name)));
    if (v) used.add(v.guestId + ':' + v.at);
    const state = r.cancelled_at ? 'cancelled' : v ? 'came' : now < at + PAIR_MIN * 60_000 ? 'wait' : 'missed';
    return { id: r.id, fullName: r.full_name, phone: r.phone, groupId: r.group_id, group: gOf[r.group_id]?.title || '', teacher: names[gOf[r.group_id]?.teacherId] || null,
      at, lessonId: r.lesson_id, title: r.lesson_id ? lessonTitle(r.lesson_id) : null, note: r.note || '', by: names[r.created_by] || (r.created_by === 'root' ? 'Владелец' : null),
      createdAt: Number(r.created_at), state, visit: v ? { minutes: v.minutes, place: v.place, studentId: v.studentId } : null };
  });
  // пришли посмотреть без записи — менеджеру: с кем связаться (один раз на гостя, последний визит)
  const walk = new Map();
  for (const v of visits) if (v.at > from && !used.has(v.guestId + ':' + v.at) && !v.studentId) walk.set(v.guestId, v);
  const walkIns = [...walk.values()]
    .map((v) => ({ id: v.guestId, name: v.name, contact: v.contact, phone: tail(v.contact).length === 9 ? (normalizePhone(v.contact).digits || '') : '', groupId: v.groupId, group: gOf[v.groupId]?.title || '',
      at: v.at, lessonId: v.lessonId, title: v.lessonId ? lessonTitle(v.lessonId) : null, minutes: v.minutes, place: v.place }))
    .sort((a, b) => b.at - a.at);
  return { trials, walkIns, now };
}
