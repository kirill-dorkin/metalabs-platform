// Пробные уроки (23.11, Кирилл: «менеджер легко записывает человека буквально на завтра»; docs/SCENARIOS.md, «Пробный урок»).
// Пробный — это занятие группы по её расписанию (те же пары, что в «Занятиях»: отмены и переносы учтены). Отдельной группы
// «пробных» не нужно; если пробные идут отдельно — заводится группа с расписанием, и её пары появляются здесь сами.
// «Пришёл» — не отметка менеджера: человек на уроке сканирует QR «Для гостей», вписывает имя и телефон — и смотрит урок
// с телефона; по телефону (или фамилии и имени) он находится здесь: когда пришёл, когда ушёл, сколько минут.
// 24.11 (docs/UX.md §5ц): человек может записаться сам по ссылке /trial/ (selfBook); у менеджера — «Сегодня» с делами (today).
import crypto from 'node:crypto';
import { getDb } from '../db.js';
import { HttpError } from '../http.js';
import * as groups from './groups.js';
import * as staff from './staff.js';
import * as scope from '../scope.js';
import * as sessions from './sessions.js';
import { program, lessonTitle } from './program.js';
import { nameProblem, capitalize, nameKey } from './lesson.js';
import { normalizePhone } from '../../web/app/validate.js';

const H = 3600_000, DAY = 24 * H;
const PAIR_MIN = 90;
export const SLOT_DAYS = 7;          // записать можно на неделю вперёд — дальше расписание чаще меняется
const LIST_BACK = 14 * DAY;          // в списке — записи за 2 недели назад (пришёл / не пришёл)
const LIVE_GAP = 3 * 60_000;         // гость «на уроке», если сигнал с телефона был за последние 3 минуты
const FOLLOW_BACK = 7 * DAY;         // «написать после урока» — неделю, дальше дело уже не свежее
const dayKey = (t) => new Date(t).toLocaleDateString('sv-SE', { timeZone: process.env.APP_TZ || 'Asia/Bishkek' }); // 2026-11-24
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

// Записывает менеджер (by — кто) или человек сам по ссылке (self). Записанный менеджером — уже подтверждён: менеджер с ним говорил
export async function create(body = {}, by = null, now = Date.now(), { self = false } = {}) {
  const who = person(body);
  const s = await slotOf(body.groupId, body.at, now);
  const db = await getDb();
  const same = await db.get('SELECT id FROM trials WHERE cancelled_at IS NULL AND group_id = ? AND at = ? AND phone = ?', [s.groupId, s.at, who.phone]);
  if (same) throw new HttpError(409, self ? 'Вы уже записаны на это занятие' : 'Этот человек уже записан на это занятие', { field: 'phone' });
  if (self) {
    // время чужой записи не показываем: по телефону любой узнал бы, когда человек придёт
    const ahead = await db.get('SELECT id FROM trials WHERE cancelled_at IS NULL AND phone = ? AND at > ?', [who.phone, now]);
    if (ahead) throw new HttpError(409, 'Вы уже записаны на пробный урок. Если время не подходит, скажите менеджеру: он напишет вам в WhatsApp', { field: 'phone' });
  }
  const id = crypto.randomBytes(8).toString('base64url');
  const note = String(body.note || '').replace(/\s+/g, ' ').trim().slice(0, 300) || null;
  await db.run('INSERT INTO trials (id, full_name, phone, group_id, at, lesson_id, note, created_by, created_at, source, confirmed_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [id, who.name, who.phone, s.groupId, s.at, s.lessonId, note, by, now, self ? 'self' : null, self ? null : now]);
  return (await list(now)).trials.find((t) => t.id === id);
}

// Ссылка для записи /trial/ (без входа): те же занятия, что у менеджера, но без внутренних данных — без названия группы,
// преподавателя и числа записанных. key — отпечаток «группа и время»: им человек выбирает занятие, а номер группы наружу не уходит
// shortcut: от мусорных записей — только лимит 10 в минуту с адреса (server/api.js) и проверка имени; пойдёт мусор — добавить проверку «не робот»
const slotKey = (s) => crypto.createHash('sha256').update(s.groupId + '|' + s.at).digest('base64url').slice(0, 16);
export async function publicSlots(now = Date.now()) {
  return (await slots(now)).map((s) => ({ key: slotKey(s), at: s.at, title: s.title }));
}
export async function selfBook(body = {}, now = Date.now()) {
  const s = (await slots(now)).find((x) => slotKey(x) === String(body.slot || ''));
  if (!s) throw new HttpError(400, 'Это время уже недоступно — выберите другое', { field: 'slot' });
  const t = await create({ fullName: body.fullName, phone: body.phone, groupId: s.groupId, at: s.at }, null, now, { self: true });
  return { ok: true, fullName: t.fullName, at: t.at, title: t.title };
}

// Дело менеджера сделано (или «Вернуть»): confirm — подтвердил запись, remind — напомнил, follow — написал после урока
const MARK = { confirm: 'confirmed_at', remind: 'reminded_at', follow: 'followed_at' };
export async function mark(id, kind, on = true, now = Date.now()) {
  const col = MARK[kind];
  if (!col) throw new HttpError(400, 'Неизвестное дело');
  const r = await (await getDb()).run(`UPDATE trials SET ${col} = ? WHERE id = ?`, [on ? now : null, String(id)]);
  if (!r.changes) throw new HttpError(404, 'Запись не найдена');
  return { ok: true };
}
export async function markGuest(id, on = true, now = Date.now()) {
  const r = await (await getDb()).run('UPDATE lesson_guests SET followed_at = ? WHERE id = ?', [on ? now : null, String(id)]);
  if (!r.changes) throw new HttpError(404, 'Гость не найден');
  return { ok: true };
}

// Перенести на другое занятие (не смог прийти — «запишите на четверг»): та же запись, новое время
export async function move(id, body = {}, now = Date.now()) {
  const db = await getDb();
  const t = await db.get('SELECT * FROM trials WHERE id = ?', [String(id)]);
  if (!t) throw new HttpError(404, 'Запись не найдена');
  const s = await slotOf(body.groupId, body.at, now);
  // новое время — напомнить и написать после урока снова
  await db.run('UPDATE trials SET group_id = ?, at = ?, lesson_id = ?, cancelled_at = NULL, reminded_at = NULL, followed_at = NULL WHERE id = ?', [s.groupId, s.at, s.lessonId, t.id]);
  return (await list(now)).trials.find((x) => x.id === t.id);
}

export async function cancel(id, on = true, now = Date.now()) {
  const r = await (await getDb()).run('UPDATE trials SET cancelled_at = ? WHERE id = ?', [on ? now : null, String(id)]);
  if (!r.changes) throw new HttpError(404, 'Запись не найдена');
  return { ok: true };
}

// Визиты гостей уроков за период: гость (имя, телефон, группа) и его занятия — когда пришёл и ушёл, минуты, в классе или онлайн;
// live — занятие идёт и телефон гостя на связи (сигнал за последние 3 минуты)
async function guestVisits(db, from, now) {
  const rows = await db.all(`SELECT g.id AS gid, g.name, g.contact, g.group_id, g.student_id, g.followed_at, a.online_ms, a.class_beats, a.online_beats, a.first_seen, a.last_seen,
      m.started_at, m.ended_at, m.lesson_id, m.group_id AS mgroup
    FROM lesson_guests g JOIN attendance a ON (a.guest_id = g.id OR (g.student_id IS NOT NULL AND a.student_id = g.student_id)) JOIN class_meetings m ON m.id = a.meeting_id
    WHERE m.started_at > ? AND m.group_id = g.group_id ORDER BY m.started_at`, [from]);
  return rows.map((r) => ({ guestId: r.gid, name: r.name, contact: r.contact || '', groupId: r.group_id, studentId: r.student_id || null, at: Number(r.started_at), lessonId: r.lesson_id,
    minutes: Math.round(Number(r.online_ms) / 60_000), place: Number(r.class_beats) >= Number(r.online_beats) ? 'class' : 'online',
    from: Number(r.first_seen), to: Number(r.last_seen), live: r.ended_at == null && now - Number(r.last_seen) < LIVE_GAP, followedAt: r.followed_at == null ? null : Number(r.followed_at) }));
}

// Записи (2 недели назад и вперёд) с состоянием и гости, пришедшие без записи
export async function list(now = Date.now()) {
  const db = await getDb();
  const from = now - LIST_BACK;
  const [rows, gs, people, visits] = await Promise.all([
    db.all('SELECT * FROM trials WHERE at > ? ORDER BY at', [from]),
    groups.list({ archived: true }), staff.list(), guestVisits(db, from - DAY, now),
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
      at, lessonId: v?.lessonId || r.lesson_id, title: (v?.lessonId || r.lesson_id) ? lessonTitle(v?.lessonId || r.lesson_id) : null, note: r.note || '', by: names[r.created_by] || (r.created_by === 'root' ? 'Владелец' : null),
      self: r.source === 'self', createdAt: Number(r.created_at), state, ...stamps(r),
      visit: v ? { minutes: v.minutes, place: v.place, studentId: v.studentId, from: v.from, to: v.to, live: v.live } : null };
  });
  // пришли посмотреть без записи — менеджеру: с кем связаться (один раз на гостя, последний визит)
  const walk = new Map();
  for (const v of visits) if (v.at > from && !used.has(v.guestId + ':' + v.at) && !v.studentId) walk.set(v.guestId, v);
  const walkIns = [...walk.values()]
    .map((v) => ({ id: v.guestId, name: v.name, contact: v.contact, phone: tail(v.contact).length === 9 ? (normalizePhone(v.contact).digits || '') : '', groupId: v.groupId, group: gOf[v.groupId]?.title || '',
      at: v.at, lessonId: v.lessonId, title: v.lessonId ? lessonTitle(v.lessonId) : null, minutes: v.minutes, place: v.place, from: v.from, to: v.to, live: v.live, followedAt: v.followedAt }))
    .sort((a, b) => b.at - a.at);
  return { trials, walkIns, now };
}

const num = (x) => (x == null ? null : Number(x));
const stamps = (r) => ({ confirmedAt: num(r.confirmed_at), remindedAt: num(r.reminded_at), followedAt: num(r.followed_at) });

// «Сегодня» менеджера (docs/UX.md §5ц): дела по порядку срочности и пробные сегодня с живым состоянием.
// Дела: записался сам — подтвердить; пришёл без записи или был на пробном — написать после урока (свежая заявка — первой);
// не пришёл — предложить другое время; пробный завтра (или сегодня, записан раньше) — напомнить. Сделанное уходит из списка.
// Гость без телефона в дела не попадает (написать некуда) — он виден в «Пробные сегодня» и в «Пришли посмотреть без записи»
export async function today(now = Date.now()) {
  const { trials, walkIns } = await list(now);
  const d0 = dayKey(now), d1 = dayKey(now + DAY), fresh = (at) => at > now - FOLLOW_BACK;
  const todo = [
    ...trials.filter((t) => t.self && !t.confirmedAt && t.state === 'wait').map((t) => ({ kind: 'confirm', ...t })),
    ...walkIns.filter((w) => w.phone && !(w.followedAt > w.at) && !w.live && fresh(w.at)).map((w) => ({ kind: 'walkin', ...w, fullName: w.name })),
    ...trials.filter((t) => t.state === 'came' && !t.followedAt && !t.visit.live && fresh(t.at)).map((t) => ({ kind: 'after', ...t })),
    ...trials.filter((t) => t.state === 'missed' && !t.followedAt && fresh(t.at)).map((t) => ({ kind: 'missed', ...t })),
    ...trials.filter((t) => t.state === 'wait' && t.at > now && !t.remindedAt && (t.self ? t.confirmedAt : true) && dayKey(t.at) <= d1 && dayKey(t.createdAt) < d0).map((t) => ({ kind: 'remind', ...t })),
  ];
  const day = [
    ...trials.filter((t) => t.state !== 'cancelled' && dayKey(t.at) === d0).map((t) => ({ type: 'trial', ...t })),
    ...walkIns.filter((w) => dayKey(w.at) === d0).map((w) => ({ type: 'walkin', ...w, fullName: w.name })),
  ].sort((a, b) => a.at - b.at);
  return { now, todo, today: day };
}

// Пробные на парах сегодня глазами учителя (26.11, docs/UX.md §5з10): кто придёт и пришёл ли; только группы, которые он видит.
// Телефона и заметки нет: с человеком связывается менеджер, учителю нужно имя, чтобы встретить и вовлечь
export async function forTeacher(now = Date.now()) {
  const { trials } = await list(now);
  const d0 = dayKey(now);
  return trials.filter((t) => t.state !== 'cancelled' && dayKey(t.at) === d0 && scope.allowed(t.groupId))
    .map((t) => ({ groupId: t.groupId, at: t.at, name: t.fullName, state: t.state, live: !!t.visit?.live, minutes: t.visit ? t.visit.minutes : null }));
}
