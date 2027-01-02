// Доп. занятие ученику (24.12, Кирилл: «Сделать назначение доп. занятий через менеджера ученику и его подтверждение так же через менеджера»).
// Менеджер в карточке ученика назначает: когда, кто ведёт, аудитория или онлайн, что отработать. Проверка: преподаватель в это время
// не ведёт группу, подмену или другое доп. занятие; в аудитории есть место (их две, группы занимают их на пару). После занятия менеджер
// отмечает: прошло, не пришёл, перенесено (новая строка с новым временем), отменено. Строки не удаляются: это и история в карточке.
// На посещаемость группы, удержание и оплату учителя (retention.js) доп. занятия не влияют: те таблицы их не читают.
import crypto from 'node:crypto';
import { getDb } from '../db.js';
import { HttpError } from '../http.js';
import * as groups from './groups.js';
import * as staff from './staff.js';
import * as sessions from './sessions.js';
import * as settings from './settings.js';
import { localAt, TZ } from './attendance.js';
import { notify } from './notices.js';

const MIN = 60_000, PAIR = 90 * MIN;
export const LEN = 60 * MIN; // shortcut: доп. занятие всегда час; понадобится другая длина — столбец minutes и поле в форме
const PLACES = { room: 'в аудитории', online: 'онлайн' };
const MARKS = ['done', 'absent', 'moved', 'cancelled'];
const CAN_TEACH = ['teacher', 'head'];
const when = (at) => new Date(at).toLocaleString('ru-RU', { timeZone: TZ(), weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
const overlaps = (a, aLen, b, bLen) => a < b + bLen && b < a + aLen;

export const teachers = async () => (await staff.list()).filter((s) => s.active && CAN_TEACH.includes(s.role)).map((s) => ({ id: s.id, name: s.name }));

// «2026-12-25» и «15:00» по местному времени школы → момент
function atOf(date, time) {
  const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(date || ''));
  if (!d) throw new HttpError(400, 'Укажите дату занятия', { field: 'date' });
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(String(time || ''))) throw new HttpError(400, 'Время начала — ЧЧ:ММ, например 15:00', { field: 'time' });
  return localAt(Date.UTC(+d[1], +d[2] - 1, +d[3], 12), time);
}

// занят ли преподаватель и есть ли место в аудитории: занятия групп (с переносами), подмены, другие доп. занятия
// st — ученик: в это время у него нет ни пары своей группы, ни другого доп. занятия (27.12)
export async function check(at, teacherId, place, exceptId = '', st = null) {
  const db = await getDb();
  let rooms = 0;
  const seen = new Set(); // группы, которые учатся вместе, — одна аудитория (27.12)
  for (const g of await groups.list({ noTest: true })) {
    const s = (await sessions.plan(g, null, at - PAIR, 1)).find((x) => overlaps(x.at, PAIR, at, LEN));
    if (!s) continue;
    if (!seen.has(g.jointWith)) rooms++;
    seen.add(g.id);
    if (g.teacherId === teacherId || g.supportId === teacherId) throw new HttpError(409, `Преподаватель в это время ведёт группу «${g.title}»`, { field: 'teacherId' });
  }
  const sub = await db.get("SELECT group_id FROM substitutions WHERE teacher_id = ? AND status = 'accepted' AND at > ? AND at < ?", [teacherId, at - PAIR, at + LEN]);
  if (sub) throw new HttpError(409, 'Преподаватель в это время подменяет другого учителя', { field: 'teacherId' });
  for (const x of await db.all("SELECT teacher_id, place FROM extra_lessons WHERE status = 'planned' AND id <> ? AND at > ? AND at < ?", [exceptId, at - LEN, at + LEN])) {
    if (x.teacher_id === teacherId) throw new HttpError(409, 'У преподавателя в это время другое доп. занятие', { field: 'teacherId' });
    if (x.place === 'room') rooms++;
  }
  if (place === 'room' && rooms >= groups.ROOMS) throw new HttpError(409, 'В это время обе аудитории заняты: выберите другое время или онлайн', { field: 'place' });
  if (st) {
    const g = Number(st.archived) ? null : await groups.find(st.group_id);
    if (g && !g.archived && (await sessions.plan(g, null, at - PAIR, 1)).some((x) => overlaps(x.at, PAIR, at, LEN))) throw new HttpError(409, 'В это время у ученика занятие его группы', { field: 'time' });
    if (await db.get("SELECT id FROM extra_lessons WHERE student_id = ? AND status = 'planned' AND id <> ? AND at > ? AND at < ?", [st.id, exceptId, at - LEN, at + LEN])) throw new HttpError(409, 'У ученика в это время другое доп. занятие', { field: 'time' });
  }
}

// Доп. занятие и пара группы у одного человека в одну минуту (02.01). Одна проверка на всё, что меняет расписание или состав: новое расписание
// и старт, каникулы, перевод и объединение, возврат в группу, группа из архива, связь двух групп (перенос и возврат занятия: sessions.js assertFree).
// list — группы, какими они станут; kids — только эти ученики, будто они уже в этих группах; hol — каникулы, какими станут; on(at) — какие дни смотреть
async function clashes(list, { kids = null, hol = null, on = () => true } = {}) {
  const now = Date.now(), days = hol || await settings.holidays(), out = [];
  const rows = await (await getDb()).all("SELECT e.at, e.teacher_id, e.student_id, s.full_name, s.group_id, s.archived FROM extra_lessons e JOIN students s ON s.id = e.student_id WHERE e.status = 'planned' AND e.at > ? ORDER BY e.at", [now]);
  for (const e of rows) for (const g of list) {
    const at = Number(e.at), kid = kids ? kids.includes(e.student_id) : !Number(e.archived) && e.group_id === g.id;
    if (!kid && (kids || !g.teacherId || g.teacherId !== e.teacher_id) || !on(at)) continue;
    if ((await sessions.around(g, at, days)).some((t) => overlaps(t, PAIR, at, LEN))) out.push({ kid, at, studentId: e.student_id, name: e.full_name, title: g.title });
  }
  return out;
}
// человек решает сам: отказ называет, что мешает и что сделать
export async function assertApart(list, opts = {}) {
  const [x] = await clashes(list, opts);
  if (x) throw new HttpError(409, `${when(x.at)} ${x.kid ? 'у ученика' : 'у преподавателя группы'} доп. занятие${x.kid ? '' : ' с учеником'}: ${x.name}. В это же время пара группы «${x.title}». Сначала перенесите или отмените доп. занятие в карточке ученика у менеджера`, { field: opts.field });
}
// решает не человек (CRM, связь групп): не мешаем, но менеджер узнаёт
export async function tellClash(studentId, g) {
  for (const x of await clashes([g], { kids: [studentId] })) await notify({ id: `extraclash:${studentId}:${x.at}:${g.id}`, kind: 'extra', title: 'Доп. занятие на время пары', text: `${x.name}, ${when(x.at)}: в это же время пара группы «${g.title}». Перенесите или отмените доп. занятие`, href: '/manager/students/' + studentId, to: 'managers' });
}

async function names() { return Object.fromEntries((await staff.list()).map((s) => [s.id, s.name])); }
const view = (r, n) => ({
  id: r.id, studentId: r.student_id, at: Number(r.at), minutes: LEN / MIN, teacher: { id: r.teacher_id, name: n[r.teacher_id] || '' }, place: r.place,
  topic: r.topic, note: r.note || '', status: r.status, movedTo: r.moved_to ? Number(r.moved_to_at) : null,
  createdBy: r.created_by_name || n[r.created_by] || '', createdAt: Number(r.created_at), markedBy: r.marked_by_name || '', markedAt: r.marked_at ? Number(r.marked_at) : null,
});
const line = (r, studentName) => `${studentName}, ${when(Number(r.at))}, ${PLACES[r.place]}. ${r.topic}`;

const row = (user, st, b, at, now) => ({
  id: crypto.randomBytes(9).toString('base64url'), student_id: st.id, at, teacher_id: b.teacherId, place: b.place, topic: b.topic, note: b.note,
  status: 'planned', moved_to: null, moved_to_at: null, created_by: user.id, created_by_name: user.name || null, created_at: now, marked_by_name: null, marked_at: null,
});
async function insert(db, r) {
  await db.run(`INSERT INTO extra_lessons (${Object.keys(r).join(', ')}) VALUES (${Object.keys(r).map(() => '?').join(', ')})`, Object.values(r));
  return r;
}

// проверка полей формы: всё, что приходит от менеджера, до записи
async function fields(body, now) {
  const at = atOf(body.date, body.time);
  if (at <= now) throw new HttpError(400, 'Это время уже прошло', { field: 'date' });
  const t = await staff.byId(String(body.teacherId || ''));
  if (!t || !t.active || !CAN_TEACH.includes(t.role)) throw new HttpError(400, 'Выберите преподавателя', { field: 'teacherId' });
  const place = body.place === 'online' ? 'online' : body.place === 'room' ? 'room' : null;
  if (!place) throw new HttpError(400, 'Аудитория или онлайн', { field: 'place' });
  const topic = String(body.topic || '').trim().slice(0, 200), note = String(body.note || '').trim().slice(0, 500) || null;
  if (!topic) throw new HttpError(400, 'Напишите, что отработать на занятии', { field: 'topic' });
  return { at, b: { teacherId: t.id, place, topic, note } };
}

async function studentOf(db, id) {
  const st = await db.get('SELECT id, full_name, group_id, archived, left_reason FROM students WHERE id = ?', [String(id || '')]);
  if (!st) throw new HttpError(404, 'Ученик не найден');
  return st;
}

// менеджер назначил; преподавателю приходит в колокольчик
export async function create(user, studentId, body = {}, now = Date.now()) {
  const db = await getDb(), st = await studentOf(db, studentId);
  const { at, b } = await fields(body, now);
  if (Number(st.archived) && st.left_reason !== 'freeze') throw new HttpError(409, 'Ученик уже не учится: сначала верните его в группу');
  // ответ потерялся, запрос ушёл второй раз: то же занятие уже назначено
  const twin = await db.get("SELECT * FROM extra_lessons WHERE student_id = ? AND teacher_id = ? AND at = ? AND topic = ? AND created_by = ? AND status = 'planned'", [st.id, b.teacherId, at, b.topic, user.id]);
  if (twin) return view(twin, await names());
  await check(at, b.teacherId, b.place, '', st);
  const r = await insert(db, row(user, st, b, at, now));
  await notify({ id: `extra:${r.id}`, kind: 'extra', title: 'Доп. занятие', text: line(r, st.full_name) + (r.note ? `. ${r.note}` : ''), at: now, to: r.teacher_id });
  return view(r, await names());
}

// отметка менеджера: прошло (done), не пришёл (absent) — только после начала; перенесено (moved, с новыми date и time), отменено (cancelled)
export async function mark(user, id, body = {}, now = Date.now()) {
  const db = await getDb();
  const r = await db.get('SELECT * FROM extra_lessons WHERE id = ?', [String(id || '')]);
  if (!r) throw new HttpError(404, 'Доп. занятие не найдено');
  const status = String(body.status || '');
  if (!MARKS.includes(status)) throw new HttpError(400, 'Неизвестная отметка', { field: 'status' });
  if (r.status !== 'planned') throw new HttpError(409, 'Это занятие уже отмечено');
  if ((status === 'done' || status === 'absent') && Number(r.at) > now) throw new HttpError(400, 'Занятие ещё не началось: отметить можно после него');
  const st = await studentOf(db, r.student_id);
  let next = null;
  if (status === 'moved') {
    const { at, b } = await fields({ teacherId: r.teacher_id, place: r.place, topic: r.topic, note: r.note, ...body }, now);
    await check(at, b.teacherId, b.place, r.id, st);
    next = row(user, st, b, at, now);
  }
  const ch = await db.run("UPDATE extra_lessons SET status = ?, moved_to = ?, moved_to_at = ?, marked_by_name = ?, marked_at = ? WHERE id = ? AND status = 'planned'",
    [status, next?.id || null, next?.at || null, user.name || null, now, r.id]);
  if (!ch.changes) throw new HttpError(409, 'Это занятие уже отмечено');
  if (next) await insert(db, next); // после отметки старого: два менеджера разом не создадут два переноса
  if (status === 'moved') await notify({ id: `extramove:${r.id}`, kind: 'extra', title: 'Доп. занятие перенесено', text: line(next, st.full_name), at: now, to: next.teacher_id });
  if (status === 'cancelled') await notify({ id: `extracancel:${r.id}`, kind: 'extra', title: 'Доп. занятие отменено', text: line(r, st.full_name), at: now, to: r.teacher_id });
  return { ok: true, ...(next ? { next: view(next, await names()) } : {}) };
}

// ученик ушёл или заморожен: будущие доп. занятия снимаются, преподаватель узнаёт (27.12: ждал того, кто уже не учится)
export async function dropOf(studentId, by = null, now = Date.now()) {
  const db = await getDb();
  for (const r of await db.all("SELECT e.*, s.full_name FROM extra_lessons e JOIN students s ON s.id = e.student_id WHERE e.student_id = ? AND e.status = 'planned' AND e.at > ?", [studentId, now])) {
    await db.run("UPDATE extra_lessons SET status = 'cancelled', marked_by_name = ?, marked_at = ? WHERE id = ?", [by?.name || null, now, r.id]);
    await notify({ id: `extracancel:${r.id}`, kind: 'extra', title: 'Доп. занятие отменено', text: `${line(r, r.full_name)}. Ученик сейчас не учится`, at: now, to: r.teacher_id });
  }
}

// карточка ученика у менеджера: все, новые сверху
export async function ofStudent(studentId) {
  const rows = await (await getDb()).all('SELECT * FROM extra_lessons WHERE student_id = ? ORDER BY at DESC', [studentId]);
  const n = rows.length ? await names() : {};
  return rows.map((r) => view(r, n));
}

// кабинет ученика: назначенные, которые ещё не закончились
export async function upcomingOfStudent(studentId, now = Date.now()) {
  const rows = await (await getDb()).all("SELECT * FROM extra_lessons WHERE student_id = ? AND status = 'planned' AND at > ? ORDER BY at", [studentId, now - LEN]);
  const n = rows.length ? await names() : {};
  return rows.map((r) => { const v = view(r, n); return { at: v.at, minutes: v.minutes, teacher: v.teacher.name, place: v.place, topic: v.topic }; });
}

// кабинет ученика: снятые и перенесённые, время которых ещё не прошло. Раньше строка пропадала без следа (02.01).
// Перенесли дважды — одна строка: с первого времени на последнее; последнее сняли — отменено оно
export async function goneOfStudent(studentId, now = Date.now()) {
  const rows = await (await getDb()).all('SELECT id, at, status, moved_to FROM extra_lessons WHERE student_id = ? ORDER BY at', [studentId]);
  const by = new Map(rows.map((r) => [r.id, r])), on = new Set(rows.filter((r) => r.status === 'planned').map((r) => Number(r.at))), next = new Set(rows.map((r) => r.moved_to).filter(Boolean)), since = now - LEN;
  return rows.filter((r) => !next.has(r.id) && ['moved', 'cancelled'].includes(r.status)).map((first) => {
    let last = first;
    while (last.status === 'moved' && by.has(last.moved_to)) last = by.get(last.moved_to);
    return last.status === 'cancelled' ? { extra: true, slot: Number(last.at), to: null } : { extra: true, slot: Number(first.at), to: Number(last.at) };
  }).filter((x, i, all) => Math.max(x.slot, x.to || 0) > since && x.slot !== x.to
    && (x.to || !on.has(x.slot) && all.findIndex((y) => !y.to && y.slot === x.slot) === i)); // на то же время назначили снова (другой преподаватель): оно не отменено
}

// кабинет преподавателя: его назначенные доп. занятия (с именем ученика)
export async function ofTeacher(uid, now = Date.now()) {
  const rows = await (await getDb()).all("SELECT e.*, s.full_name FROM extra_lessons e JOIN students s ON s.id = e.student_id WHERE e.teacher_id = ? AND e.status = 'planned' AND e.at > ? ORDER BY e.at", [uid, now - LEN]);
  return rows.map((r) => ({ id: r.id, at: Number(r.at), minutes: LEN / MIN, student: r.full_name, place: r.place, topic: r.topic, note: r.note || '' }));
}
