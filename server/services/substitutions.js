// Подмена учителя (08.12, docs/TZ.md §3.2 п. 5; Кирилл: «подмену назначает менеджер с согласия учителя. Либо можно высветить учителям
// другим в уведомлениях, что нужно подменить учителя в такой-то группе»; «чтобы это фиксировалось»). Менеджер просит одного учителя
// или всех сразу; учитель отвечает кнопкой в колокольчике; согласился — группа открыта ему на день занятия (server/scope.js через
// groups.idsOfTeacher). Каждая просьба — строка таблицы substitutions: это и есть журнал, строки не удаляются.
import crypto from 'node:crypto';
import { getDb } from '../db.js';
import { HttpError } from '../http.js';
import * as groups from './groups.js';
import * as staff from './staff.js';
import * as sessions from './sessions.js';
import { program, lessonTitle } from './program.js';
import { TZ } from './attendance.js';
import { notify } from './notices.js';

const DAY = 86_400_000;
export const BOARD_DAYS = 7; // менеджеру — занятия на неделю вперёд: подмену ищут на ближайшие дни
const ACTIVE = ['asked', 'accepted'];
const CAN_TEACH = ['teacher', 'head']; // кого можно попросить по имени; общий клич — только учителям (руководитель видит все группы и так)

// конец дня занятия по Бишкеку: группа открыта подменяющему с начала этого дня до его конца
export function dayEnd(at) {
  const d = new Date(at);
  const off = Date.parse(d.toLocaleString('en-US', { timeZone: TZ() })) - Date.parse(d.toLocaleString('en-US', { timeZone: 'UTC' }));
  return Math.floor((at + off) / DAY) * DAY + DAY - off;
}
const when = (at) => new Date(at).toLocaleString('ru-RU', { timeZone: TZ(), weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

// название группы мимо области учителя: подменяющий ещё не видит группу, а в тексте она нужна
const titleOf = async (db, id) => (await db.get('SELECT title FROM study_groups WHERE id = ?', [id]))?.title || '';

async function names() {
  const m = Object.fromEntries((await staff.list()).map((s) => [s.id, s.name]));
  m.root = 'Владелец';
  return m;
}
const who = (n, id) => (id ? { id, name: n[id] || '' } : null);

function view(r, n, groupTitle) {
  return {
    id: r.id, groupId: r.group_id, group: groupTitle ?? null, slot: Number(r.slot_at), at: Number(r.at), lesson: r.lesson_id ? lessonTitle(r.lesson_id) : null,
    status: r.status, fromTeacher: who(n, r.from_teacher), askedTo: r.asked_to || null, askedToName: r.asked_to ? n[r.asked_to] || '' : null,
    teacher: who(n, r.teacher_id), askedBy: r.asked_by_name || n[r.asked_by] || '',
    createdAt: Number(r.created_at), answeredAt: r.answered_at ? Number(r.answered_at) : null, cancelledAt: r.cancelled_at ? Number(r.cancelled_at) : null,
  };
}

const card = (r, title, n) => `${title}, ${when(Number(r.at))}${r.lesson_id ? ', ' + lessonTitle(r.lesson_id) : ''}.` + (r.from_teacher ? ` Учитель группы: ${n[r.from_teacher] || ''}.` : '');

// раздел «Подмены» менеджера: занятия всех групп на неделю (с учителем и просьбой о подмене, если есть), кого можно попросить, журнал
export async function board(now = Date.now()) {
  const db = await getDb(), n = await names();
  const list = (await groups.list()).filter((g) => (g.schedule || []).length);
  const subs = await db.all('SELECT * FROM substitutions WHERE at > ? ORDER BY created_at', [now - 30 * DAY]);
  const last = new Map(); // по занятию — последняя просьба (отказ и отмена тоже видны, пока не попросили снова)
  for (const r of subs) last.set(r.group_id + '|' + r.slot_at, r);
  const title = Object.fromEntries(list.map((g) => [g.id, g.title]));
  const out = [];
  for (const g of list) {
    const plan = await sessions.plan(g, await program(g.id, now), now, BOARD_DAYS);
    for (const s of plan) {
      const r = last.get(g.id + '|' + s.slot);
      out.push({ groupId: g.id, group: g.title, teacher: who(n, g.teacherId), at: s.at, slot: s.slot, lesson: s.lessonId ? lessonTitle(s.lessonId) : null, sub: r ? view(r, n, g.title) : null });
    }
  }
  out.sort((a, b) => a.at - b.at);
  const teachers = (await staff.list()).filter((s) => s.active && CAN_TEACH.includes(s.role)).map((s) => ({ id: s.id, name: s.name }));
  const journal = subs.filter((r) => r.status === 'accepted' && Number(r.at) <= now).reverse().map((r) => view(r, n, title[r.group_id] ?? null));
  return { sessions: out, teachers, journal };
}

// просьба: teacherId — одному по имени; пусто — всем учителям («нужна подмена», берёт первый)
export async function ask(user, { groupId, slot, teacherId } = {}, now = Date.now()) {
  const g = await groups.get(groupId);
  const s = (await sessions.plan(g, await program(g.id, now), now)).find((x) => x.slot === Number(slot));
  if (!s) throw new HttpError(404, 'Такого занятия у группы нет в ближайшие две недели');
  const db = await getDb();
  let to = null;
  if (teacherId) {
    to = await staff.byId(teacherId);
    if (!to || !to.active || !CAN_TEACH.includes(to.role)) throw new HttpError(400, 'Нет такого учителя', { field: 'teacherId' });
    if (to.id === g.teacherId) throw new HttpError(400, 'Это учитель этой группы: попросите другого', { field: 'teacherId' });
  }
  const busy = await db.get(`SELECT id FROM substitutions WHERE group_id = ? AND slot_at = ? AND status IN ('asked', 'accepted')`, [g.id, s.slot]);
  if (busy) throw new HttpError(409, 'На это занятие уже есть просьба о подмене: сначала отмените её');
  const r = {
    id: crypto.randomBytes(9).toString('base64url'), group_id: g.id, slot_at: s.slot, at: s.at, lesson_id: s.lessonId || null, from_teacher: g.teacherId || null,
    asked_to: to ? to.id : null, teacher_id: null, status: 'asked', asked_by: user.id, asked_by_name: user.name || null,
    until_at: dayEnd(s.at), created_at: now, answered_at: null, cancelled_at: null,
  };
  await db.run(`INSERT INTO substitutions (${Object.keys(r).join(', ')}) VALUES (${Object.keys(r).map(() => '?').join(', ')})`, Object.values(r));
  const n = await names();
  const recipients = to ? [to.id] : (await staff.list()).filter((x) => x.active && x.role === 'teacher' && x.id !== g.teacherId).map((x) => x.id);
  for (const uid of recipients) {
    await notify({ id: `sub:${r.id}:${uid}`, kind: 'sub', title: to ? 'Просьба подменить' : 'Нужна подмена', text: card(r, g.title, n), href: null, at: now, to: uid, sub: r.id });
  }
  return view(r, n, g.title);
}

// ответ учителя кнопкой в колокольчике: yes — «Согласен» / «Беру», иначе «Не могу» (только на просьбу по имени)
export async function answer(user, id, yes, now = Date.now()) {
  const db = await getDb();
  const r = await db.get('SELECT * FROM substitutions WHERE id = ?', [String(id || '')]);
  const mine = r && (r.asked_to ? r.asked_to === user.id : user.role === 'teacher' && user.id !== r.from_teacher);
  if (!mine) throw new HttpError(404, 'Просьба не найдена');
  const n = await names(), g = { title: await titleOf(db, r.group_id) };
  const taken = () => (r.status === 'accepted' ? (r.teacher_id === user.id ? 'Вы уже согласились' : `Подмену уже взял(а) ${n[r.teacher_id] || 'другой учитель'}`)
    : r.status === 'cancelled' ? 'Просьбу о подмене отменили' : 'Вы уже ответили');
  if (r.status !== 'asked') throw new HttpError(409, taken());
  if (!yes) {
    if (!r.asked_to) return view(r, n, g.title); // общий клич: «не могу» никого не ждёт — просто не беру
    await db.run("UPDATE substitutions SET status = 'declined', answered_at = ? WHERE id = ? AND status = 'asked'", [now, r.id]);
    await notify({ id: `subno:${r.id}`, kind: 'sub-answer', title: 'Отказ от подмены', text: `${n[user.id] || user.name} не может подменить: ${g.title}, ${when(Number(r.at))}. Попросите другого.`, href: '/manager/subs', at: now, to: r.asked_by });
    return view({ ...r, status: 'declined', answered_at: now }, n, g.title);
  }
  // берёт первый: строку меняет только тот, кто успел, пока она ещё «asked»
  const ch = await db.run("UPDATE substitutions SET status = 'accepted', teacher_id = ?, answered_at = ? WHERE id = ? AND status = 'asked'", [user.id, now, r.id]);
  if (!ch.changes) { Object.assign(r, await db.get('SELECT * FROM substitutions WHERE id = ?', [r.id])); throw new HttpError(409, taken()); }
  const name = n[user.id] || user.name;
  await notify({ id: `subyes:${r.id}`, kind: 'sub-answer', title: 'Согласие на подмену', text: `${g.title}, ${when(Number(r.at))}: ведёт ${name}${r.from_teacher ? ' (учитель группы: ' + (n[r.from_teacher] || '') + ')' : ''}.`, href: '/manager/subs', at: now, to: r.asked_by });
  if (r.from_teacher && r.from_teacher !== r.asked_by) await notify({ id: `subinfo:${r.id}`, kind: 'sub-info', title: 'Вас подменят', text: `${g.title}, ${when(Number(r.at))}: ведёт ${name}.`, href: null, at: now, to: r.from_teacher });
  return view({ ...r, status: 'accepted', teacher_id: user.id, answered_at: now }, n, g.title);
}

// менеджер отменил просьбу (учитель выздоровел, занятие отменили): кого просили или кто согласился — узнаёт; строка остаётся
export async function cancel(user, id, now = Date.now()) {
  const db = await getDb();
  const r = await db.get('SELECT * FROM substitutions WHERE id = ?', [String(id || '')]);
  if (!r) throw new HttpError(404, 'Просьба не найдена');
  if (!ACTIVE.includes(r.status)) throw new HttpError(409, r.status === 'declined' ? 'Учитель уже отказался' : 'Просьбу уже отменили');
  await db.run("UPDATE substitutions SET status = 'cancelled', cancelled_at = ? WHERE id = ?", [now, r.id]);
  const n = await names(), g = { title: await titleOf(db, r.group_id) };
  const tell = r.teacher_id || r.asked_to;
  if (tell) await notify({ id: `subcancel:${r.id}`, kind: 'sub-info', title: 'Подмену отменили', text: `${g.title}, ${when(Number(r.at))}: ${user.name || n[user.id] || 'менеджер'} отменил(а) просьбу.`, href: null, at: now, to: tell });
  return { ok: true };
}
