// Посещаемость — полностью автоматически, без отметок преподавателя.
//
// Занятие (class_meetings) начинается, когда преподаватель запускает трансляцию по ссылке группы («Вести урок»),
// и заканчивается кнопкой «Завершить» (или через 6 часов без действий). Адрес сети, из которой ведётся урок, —
// адрес пульта преподавателя (обновляется при каждом слайде).
//
// Ученик открывает ту же ссылку группы (из CRM), один раз выбирает себя из списка — и страница урока раз в 30 секунд
// сообщает «я здесь» (+ видна ли вкладка). Из этих сигналов:
//   • где он: из той же сети, что пульт, — в классе; иначе — онлайн. У ученика есть формат обучения (очно / онлайн):
//     онлайн у онлайн-ученика — обычное занятие, у очного — «онлайн вместо очного» (по обстоятельствам);
//   • сколько минут был на уроке и сколько из них смотрел (вкладка на экране), сколько раз выпадал;
//   • когда пришёл и ушёл → «опоздал», «ушёл раньше».
// «Отпросился» — ученик сам нажимает «Не смогу быть» на странице ожидания урока и пишет причину.
// Кто из списка группы не появился и не отпросился — «не был».
import crypto from 'node:crypto';
import qrcode from 'qrcode-generator';
import { getDb } from '../db.js';
import { HttpError } from '../http.js';
import * as groups from './groups.js';
import { nameKey, capitalize } from './lesson.js';

export const BEAT_MS = 30_000;          // как часто страница ученика сообщает «я здесь»
const GAP_MS = 2.5 * BEAT_MS;           // сигнал позже этого — был разрыв (минуты не засчитываются)
const MEETING_TTL = 6 * 3600_000;       // занятие без действий преподавателя закрывается само
export const LATE_MS = 10 * 60_000;     // пришёл позже — «опоздал»; ушёл раньше конца на столько — «ушёл раньше»
export const PRESENT_SHARE = 0.75;      // онлайн: был не меньше 75% занятия — «был», меньше — «частично»
const CODE_RE = /^[a-z0-9]{8}$/;

// ───────── QR «в классе»: код меняется каждые 30 секунд — получить его можно, только глядя на экран преподавателя
export const QR_STEP_MS = 30_000;
const qrSecret = () => crypto.createHash('sha256').update('qr:' + (process.env.SESSION_SECRET || process.env.TEACHER_PASSWORD || 'teacher')).digest();
const qrToken = (code, step) => crypto.createHmac('sha256', qrSecret()).update(code + ':' + step).digest('base64url').slice(0, 12);
const qrValid = (code, t, now) => {
  const step = Math.floor(now / QR_STEP_MS);
  return [step, step - 1].some((s) => { const a = Buffer.from(qrToken(code, s)), b = Buffer.from(String(t || '')); return a.length === b.length && crypto.timingSafeEqual(a, b); });
};

const ipKey = (ip) => String(ip || '').trim().slice(0, 64);

async function roomOf(code) {
  if (!CODE_RE.test(String(code || ''))) throw new HttpError(404, 'Ссылка не найдена');
  const db = await getDb();
  const room = await db.get('SELECT code, lesson_id, group_id, status FROM live_rooms WHERE code = ?', [String(code)]);
  if (!room) throw new HttpError(404, 'Ссылка не найдена');
  return { db, room };
}

// Идущее занятие ссылки: не закрыто и преподаватель был активен в последние 6 часов
async function openMeeting(db, code, now) {
  const m = await db.get('SELECT * FROM class_meetings WHERE room_code = ? AND ended_at IS NULL ORDER BY started_at DESC', [code]);
  if (!m) return null;
  if (now - Number(m.last_teacher_at) > MEETING_TTL) {
    await db.run('UPDATE class_meetings SET ended_at = ? WHERE id = ?', [Number(m.last_teacher_at), m.id]);
    return null;
  }
  return m;
}

// ───────── Преподаватель (вызывается из трансляции)
// Начал трансляцию — занятие начинается (или продолжается, если уже идёт)
export async function teacherStart(code, ip, now = Date.now()) {
  const { db, room } = await roomOf(code);
  if (!room.group_id) return null; // ссылка без группы — посещаемость не ведём
  const m = await openMeeting(db, room.code, now);
  if (m) { await db.run('UPDATE class_meetings SET last_teacher_at = ?, teacher_ip = ? WHERE id = ?', [now, ipKey(ip), m.id]); return m.id; }
  const id = crypto.randomBytes(8).toString('base64url');
  await db.run('INSERT INTO class_meetings (id, room_code, group_id, lesson_id, started_at, ended_at, last_teacher_at, teacher_ip) VALUES (?, ?, ?, ?, ?, NULL, ?, ?)',
    [id, room.code, room.group_id, room.lesson_id, now, now, ipKey(ip)]);
  return id;
}

// Слайд переключили — преподаватель здесь, адрес сети класса обновился
export async function teacherSeen(code, ip, now = Date.now()) {
  const { db, room } = await roomOf(code);
  const m = await openMeeting(db, room.code, now);
  if (m) await db.run('UPDATE class_meetings SET last_teacher_at = ?, teacher_ip = ? WHERE id = ?', [now, ipKey(ip), m.id]);
}

export async function teacherStop(code, now = Date.now()) {
  const { db, room } = await roomOf(code);
  const m = await openMeeting(db, room.code, now);
  if (m) await db.run('UPDATE class_meetings SET ended_at = ? WHERE id = ?', [now, m.id]);
}

// ───────── Ученик
// Кто в группе (чтобы ученик выбрал себя) и идёт ли занятие
export async function who(code) {
  const { room } = await roomOf(code);
  const g = room.group_id ? await groups.find(room.group_id) : null;
  if (!g) return { group: null };
  return { group: { id: g.id, title: g.title, students: groups.pickList(g) } };
}

// Кто прислал: ученик группы (studentId из «кто вы?») — или, если список группы пуст, фамилия и имя вводом
async function studentOf(room, { studentId, name }) {
  const g = await groups.find(room.group_id);
  if (g && g.students.length) {
    const st = groups.studentFor(g, studentId ? String(studentId) : null, studentId ? null : capitalize(name));
    if (!st) throw new HttpError(400, 'Выберите себя из списка группы', { field: 'name' });
    return { name: st.fullName, key: st.key, studentId: st.id };
  }
  const n = capitalize(name);
  if (n.split(' ').length < 2) throw new HttpError(400, 'Напишите фамилию и имя', { field: 'name' });
  return { name: n, key: nameKey(n), studentId: null };
}

// «Я здесь»: раз в 30 секунд, пока страница урока открыта. visible — вкладка на экране.
export async function beat(code, { name, studentId, device, visible }, ip, now = Date.now()) {
  const { db, room } = await roomOf(code);
  if (!room.group_id) return { tracking: false };
  const who = await studentOf(room, { studentId, name });
  const m = await openMeeting(db, room.code, now);
  if (!m) return { tracking: false, next: BEAT_MS }; // урок ещё не начался — ждём
  const key = who.key, n = who.name;
  const inClass = !!m.teacher_ip && ipKey(ip) === m.teacher_ip;
  const vis = visible === false ? 0 : 1;
  const row = await db.get('SELECT * FROM attendance WHERE meeting_id = ? AND name_key = ?', [m.id, key]);
  if (!row) {
    await db.run(`INSERT INTO attendance (meeting_id, name_key, full_name, device, first_seen, last_seen, online_ms, visible_ms, gaps, class_beats, online_beats, student_id)
      VALUES (?, ?, ?, ?, ?, ?, 0, 0, 0, ?, ?, ?)`, [m.id, key, n, String(device || '').slice(0, 80), now, now, inClass ? 1 : 0, inClass ? 0 : 1, who.studentId]);
  } else {
    const d = now - Number(row.last_seen);
    const add = d > 0 && d <= GAP_MS ? d : 0;
    await db.run(`UPDATE attendance SET last_seen = ?, online_ms = online_ms + ?, visible_ms = visible_ms + ?, gaps = gaps + ?,
      class_beats = class_beats + ?, online_beats = online_beats + ? WHERE meeting_id = ? AND name_key = ?`,
    [now, add, vis ? add : 0, d > GAP_MS ? 1 : 0, inClass ? 1 : 0, inClass ? 0 : 1, m.id, key]);
  }
  return { tracking: true, next: BEAT_MS, place: inClass ? 'class' : 'online' };
}

// «Не смогу быть на уроке» — заранее, по ссылке группы; причина — одной строкой
export async function excuse(code, { name, studentId, reason }, now = Date.now()) {
  const { db, room } = await roomOf(code);
  if (!room.group_id) throw new HttpError(400, 'Эта ссылка без группы');
  const who = await studentOf(room, { studentId, name });
  const n = who.name;
  const r = String(reason || '').replace(/\s+/g, ' ').trim().slice(0, 200);
  if (r.length < 3) throw new HttpError(400, 'Напишите причину', { field: 'reason' });
  const key = who.key;
  // повторно — новая причина вместо старой (строки не удаляются)
  const had = await db.get('SELECT name_key FROM attendance_excuses WHERE room_code = ? AND name_key = ?', [room.code, key]);
  if (had) await db.run('UPDATE attendance_excuses SET full_name = ?, reason = ?, created_at = ? WHERE room_code = ? AND name_key = ?', [n, r, now, room.code, key]);
  else await db.run('INSERT INTO attendance_excuses (room_code, name_key, full_name, reason, created_at) VALUES (?, ?, ?, ?, ?)', [room.code, key, n, r, now]);
  return { ok: true, name: n };
}

// ───────── Итоги
// Статус ученика на занятии (считается при показе — пороги можно менять без пересчёта базы)
// mode — формат обучения ученика (class / online): онлайн у очного — «онлайн вместо очного»
export function statusOf(row, meeting, excuseRow, now = Date.now(), mode = 'class') {
  const start = Number(meeting.started_at);
  const end = meeting.ended_at ? Number(meeting.ended_at) : now;
  const dur = Math.max(60_000, end - start);
  if (!row) return { status: excuseRow ? 'excused' : 'absent', reason: excuseRow?.reason || null };
  // в классе: отметился по QR с экрана — или «я здесь» шли из той же сети, что пульт преподавателя
  const place = row.checkin_at || Number(row.class_beats) >= Number(row.online_beats) ? 'class' : 'online';
  const minutes = Math.round(Number(row.online_ms) / 60_000);
  const late = Number(row.first_seen) - start > LATE_MS;
  const left = !!meeting.ended_at && end - Number(row.last_seen) > LATE_MS;
  // в классе: был — и всё (сколько смотрел в телефон, не важно); онлайн — по доле времени
  const share = Number(row.online_ms) / dur;
  const status = place === 'class' || share >= PRESENT_SHARE ? 'present' : 'partial';
  return {
    status, place, minutes, instead: place === 'online' && mode === 'class', watched: Number(row.online_ms) ? Math.round((Number(row.visible_ms) / Number(row.online_ms)) * 100) : null,
    late, lateMin: late ? Math.round((Number(row.first_seen) - start) / 60_000) : 0, left, gaps: Number(row.gaps),
    firstSeen: Number(row.first_seen), lastSeen: Number(row.last_seen), qr: !!row.checkin_at,
  };
}

async function meetingView(db, m, group, now) {
  const rows = await db.all('SELECT * FROM attendance WHERE meeting_id = ?', [m.id]);
  const excuses = await db.all('SELECT * FROM attendance_excuses WHERE room_code = ?', [m.room_code]);
  const byKey = new Map(rows.map((r) => [r.name_key, r]));
  const exKey = new Map(excuses.map((e) => [e.name_key, e]));
  const list = group ? group.students : [];
  const ids = new Set(list.map((s) => s.id)), keys = new Set(list.map((s) => s.key));
  const byId = new Map(rows.filter((r) => r.student_id).map((r) => [r.student_id, r]));
  const people = [
    ...list.map((s) => ({ name: s.fullName, key: s.key, studentId: s.id, mode: s.mode, inRoster: true })),
    ...rows.filter((r) => !(r.student_id && ids.has(r.student_id)) && !keys.has(r.name_key)).map((r) => ({ name: r.full_name, key: r.name_key, studentId: null, mode: 'class', inRoster: false })),
  ];
  const students = people.map((p) => ({ ...p, ...statusOf((p.studentId && byId.get(p.studentId)) || byKey.get(p.key), m, exKey.get(p.key), now, p.mode) }))
    .sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  const count = (f) => students.filter(f).length;
  const end = m.ended_at ? Number(m.ended_at) : now;
  return {
    id: m.id, lessonId: m.lesson_id, groupId: m.group_id, startedAt: Number(m.started_at), endedAt: m.ended_at ? Number(m.ended_at) : null,
    live: !m.ended_at, minutes: Math.round((end - Number(m.started_at)) / 60_000),
    totals: {
      roster: list.length, here: count((s) => s.status === 'present' || s.status === 'partial'),
      inClass: count((s) => s.place === 'class'), online: count((s) => s.place === 'online'), instead: count((s) => s.instead),
      excused: count((s) => s.status === 'excused'), absent: count((s) => s.status === 'absent' && s.inRoster), late: count((s) => s.late),
    },
    students,
  };
}

// Занятия урока для группы (свежие сверху) — для страницы урока
export async function lessonMeetings(lessonId, groupId, now = Date.now()) {
  const db = await getDb();
  const group = groupId ? await groups.find(groupId) : null;
  const ids = [lessonId, ...(lessonId.startsWith('git/') ? ['html/' + (13 + Number(lessonId.slice(4)))] : [])];
  const ms = await db.all(`SELECT * FROM class_meetings WHERE lesson_id IN (${ids.map(() => '?').join(', ')})${groupId ? ' AND group_id = ?' : ''} ORDER BY started_at DESC LIMIT 10`,
    groupId ? [...ids, groupId] : ids);
  const out = [];
  for (const m of ms) {
    if (!m.ended_at && now - Number(m.last_teacher_at) > MEETING_TTL) m.ended_at = Number(m.last_teacher_at);
    out.push(await meetingView(db, m, group || await groups.find(m.group_id), now));
  }
  return out;
}

// Журнал группы: занятия по датам и посещаемость каждого
export async function groupAttendance(group, now = Date.now()) {
  const db = await getDb();
  const ms = await db.all('SELECT * FROM class_meetings WHERE group_id = ? ORDER BY started_at', [group.id]);
  const meetings = [];
  for (const m of ms) {
    if (!m.ended_at && now - Number(m.last_teacher_at) > MEETING_TTL) m.ended_at = Number(m.last_teacher_at);
    meetings.push(await meetingView(db, m, group, now));
  }
  // по ученику: сколько занятий был / частично / отпросился / не был
  const per = new Map();
  const keyOf = (s) => (s.studentId ? 's:' + s.studentId : 'n:' + s.key);
  for (const m of meetings) for (const s of m.live ? [] : m.students) { // идущее занятие в итоги не идёт — ещё не все пришли
    const p = per.get(keyOf(s)) || { present: 0, partial: 0, excused: 0, absent: 0, streak: 0 };
    p[s.status]++;
    p.streak = s.status === 'absent' ? p.streak + 1 : 0; // пропуски подряд (по последним занятиям)
    per.set(keyOf(s), p);
  }
  return {
    meetings: meetings.map((m) => ({ id: m.id, lessonId: m.lessonId, startedAt: m.startedAt, live: m.live, minutes: m.minutes, cells: Object.fromEntries(m.students.map((s) => [keyOf(s), { status: s.status, place: s.place || null, minutes: s.minutes ?? null, late: !!s.late, lateMin: s.lateMin || 0, instead: !!s.instead, reason: s.reason || null }])) })),
    perStudent: Object.fromEntries([...per.entries()].map(([k, p]) => {
      const counted = p.present + p.partial + p.absent; // «отпросился» не портит посещаемость
      return [k, { ...p, percent: counted ? Math.round(((p.present + p.partial * 0.5) / counted) * 100) : null }];
    })),
  };
}

// Для экрана преподавателя: QR со ссылкой отметки (код на 30 секунд) и сколько уже отметились.
// base — адрес сайта (https://…). Занятие должно идти: «Вести урок» по ссылке группы.
export async function checkinQr(code, base, now = Date.now()) {
  const { db, room } = await roomOf(code);
  if (!room.group_id) throw new HttpError(400, 'Отметка по QR — для ссылки группы');
  const m = await openMeeting(db, room.code, now);
  if (!m) throw new HttpError(409, 'Сначала начните трансляцию урока для группы — «Вести урок»');
  const step = Math.floor(now / QR_STEP_MS);
  const url = `${base}/att/?c=${room.code}&t=${qrToken(room.code, step)}`;
  const q = qrcode(0, 'M');
  q.addData(url);
  q.make();
  const g = await groups.find(room.group_id);
  const checked = Number((await db.get('SELECT COUNT(*) AS n FROM attendance WHERE meeting_id = ? AND checkin_at IS NOT NULL', [m.id])).n);
  const expected = g ? g.students.filter((s) => s.mode === 'class').length : 0;
  return { url, svg: q.createSvgTag({ cellSize: 8, margin: 2, scalable: true }), refreshIn: (step + 1) * QR_STEP_MS - now, checked, expected, group: g?.title || '' };
}

// Ученик отсканировал QR в классе: отмечен «в классе» на идущем занятии (независимо от сети телефона)
export async function checkin(code, { studentId, name, t, device }, now = Date.now()) {
  const { db, room } = await roomOf(code);
  if (!room.group_id) throw new HttpError(400, 'Эта ссылка без группы');
  if (!qrValid(room.code, t, now)) throw new HttpError(410, 'QR-код устарел — отсканируйте его ещё раз с экрана', { field: 'qr' });
  const m = await openMeeting(db, room.code, now);
  if (!m) throw new HttpError(409, 'Занятие сейчас не идёт');
  const who = await studentOf(room, { studentId, name });
  const dev = String(device || '').slice(0, 80);
  // с одного телефона — один ученик за занятие (нельзя отметить друга)
  if (dev) {
    const other = await db.get('SELECT full_name FROM attendance WHERE meeting_id = ? AND checkin_device = ? AND name_key <> ?', [m.id, dev, who.key]);
    if (other) throw new HttpError(409, `С этого телефона уже отметился другой ученик: ${other.full_name}`, { field: 'device' });
  }
  const row = await db.get('SELECT * FROM attendance WHERE meeting_id = ? AND name_key = ?', [m.id, who.key]);
  if (!row) {
    await db.run(`INSERT INTO attendance (meeting_id, name_key, full_name, device, first_seen, last_seen, online_ms, visible_ms, gaps, class_beats, online_beats, student_id, checkin_at, checkin_device)
      VALUES (?, ?, ?, ?, ?, ?, 0, 0, 0, 1, 0, ?, ?, ?)`, [m.id, who.key, who.name, dev, now, now, who.studentId, now, dev]);
  } else if (!row.checkin_at) {
    await db.run('UPDATE attendance SET checkin_at = ?, checkin_device = ? WHERE meeting_id = ? AND name_key = ?', [now, dev, m.id, who.key]);
  }
  const late = now - Number(m.started_at) > LATE_MS;
  return { ok: true, name: who.name, lessonId: m.lesson_id, lessonUrl: `/${m.lesson_id}/?live=${room.code}`, late, lateMin: late ? Math.round((now - Number(m.started_at)) / 60_000) : 0 };
}
