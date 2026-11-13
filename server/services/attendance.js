// Посещаемость — автоматически, без отметок преподавателя.
//
// Занятие (class_meetings) начинается, когда преподаватель запускает трансляцию по ссылке группы («Вести урок»),
// и заканчивается кнопкой «Завершить». Пульт преподавателя сообщает о себе при каждом слайде и раз в минуту.
// Если пульт молчит дольше 5 минут (закрыли вкладку, ноутбук уснул), занятие считается законченным в момент
// последнего действия преподавателя; вернулся в течение часа — занятие продолжается, пауза в длительность не идёт.
//
// Ученик открывает ссылку группы, один раз на этом устройстве вводит свой код ученика — и страница урока раз в 30 секунд
// сообщает «я здесь» (+ видна ли вкладка). Из этих сигналов:
//   • где он: отметился по QR с экрана в классе — или сигналы из той же сети, что пульт (IPv4 — тот же адрес,
//     IPv6 — та же сеть /64, до 5 адресов пульта за занятие), — «в классе»; иначе — «онлайн»;
//     у ученика с форматом «очно» онлайн — «онлайн вместо очного»;
//   • сколько минут урок был открыт у ученика и сколько из них был на экране, сколько раз прерывалась связь
//     (это показывает, что страница была открыта, — не то, что ученик слушал);
//   • когда пришёл и ушёл → «опоздал», «ушёл раньше».
// «Отпросился» — ученик сам по ссылке группы до урока. Кто из группы не появился и не отпросился — «не был».
// Пороги («был» — не меньше N% занятия, опоздание — позже M минут) — в настройках (кабинет → База).
import crypto from 'node:crypto';
import qrcode from 'qrcode-generator';
import { getDb } from '../db.js';
import { HttpError } from '../http.js';
import * as groups from './groups.js';
import * as settings from './settings.js';
import { nameKey, capitalize } from './lesson.js';

export const BEAT_MS = 30_000;          // как часто страница ученика сообщает «я здесь»
const GAP_MS = 2.5 * BEAT_MS;           // сигнал позже этого — связь прерывалась (эти минуты не засчитываются)
export const IDLE_MS = 5 * 60_000;      // пульт молчит дольше — занятие закончилось (в момент последнего действия)
const REOPEN_MS = 60 * 60_000;          // преподаватель вернулся в течение часа — то же занятие продолжается
const CODE_RE = /^[a-z0-9]{8}$/;

// ───────── QR «в классе»: код меняется каждые 30 секунд — получить его можно, только глядя на экран преподавателя
export const QR_STEP_MS = 30_000;
const qrSecret = () => crypto.createHash('sha256').update('qr:' + (process.env.SESSION_SECRET || process.env.TEACHER_PASSWORD || 'teacher')).digest();
const qrToken = (code, step) => crypto.createHmac('sha256', qrSecret()).update(code + ':' + step).digest('base64url').slice(0, 12);
const qrValid = (code, t, now) => {
  const step = Math.floor(now / QR_STEP_MS);
  return [step, step - 1].some((s) => { const a = Buffer.from(qrToken(code, s)), b = Buffer.from(String(t || '')); return a.length === b.length && crypto.timingSafeEqual(a, b); });
};

// ───────── Сеть класса: адрес IPv4 целиком, IPv6 — первые 4 группы (/64: у одной сети меняются последние)
export function netOf(ip) {
  const s = String(ip || '').trim().replace(/^::ffff:/, '');
  if (!s) return '';
  if (s.includes(':')) return s.split(':').slice(0, 4).join(':').toLowerCase();
  return s;
}
// сети пульта за занятие (у занятий до этой версии — один адрес teacher_ip)
const nets = (m) => { try { const l = JSON.parse(m.teacher_ips || '[]'); return l.length ? l : m.teacher_ip ? [netOf(m.teacher_ip)] : []; } catch { return []; } };
const withNet = (list, ip) => { const n = netOf(ip); return !n || list.includes(n) ? list : [...list, n].slice(-5); };

// ───────── Ссылка и её занятие — одним запросом
async function roomOf(code) {
  if (!CODE_RE.test(String(code || ''))) throw new HttpError(404, 'Ссылка не найдена');
  const db = await getDb();
  const room = await db.get('SELECT code, lesson_id, group_id, status FROM live_rooms WHERE code = ?', [String(code)]);
  if (!room) throw new HttpError(404, 'Ссылка не найдена');
  return { db, room };
}
const lastMeeting = (db, code) => db.get('SELECT * FROM class_meetings WHERE room_code = ? ORDER BY started_at DESC LIMIT 1', [code]);

// Идущее занятие: не закончено и пульт был активен в последние 5 минут
async function openMeeting(db, code, now) {
  const m = await lastMeeting(db, code);
  if (!m || m.ended_at) return null;
  if (now - Number(m.last_teacher_at) > IDLE_MS) {
    await db.run("UPDATE class_meetings SET ended_at = ?, end_reason = 'idle' WHERE id = ? AND ended_at IS NULL", [Number(m.last_teacher_at), m.id]);
    return null;
  }
  return m;
}

// Занятие для показа: когда закончилось (или «сейчас», если идёт) и идёт ли
function effective(m, now) {
  const last = Number(m.last_teacher_at);
  const idle = !m.ended_at && now - last > IDLE_MS;
  const end = m.ended_at ? Number(m.ended_at) : idle ? last : now;
  return { ...m, end, live: !m.ended_at && !idle, active: Math.max(60_000, end - Number(m.started_at) - Number(m.paused_ms || 0)) };
}

// ───────── Преподаватель (пульт трансляции)
// start — «Вести урок»: если занятия нет — начать. Иначе (слайд, сигнал раз в минуту) — только продлить идущее.
async function teacherActive(code, ip, now, start) {
  const { db, room } = await roomOf(code);
  if (!room.group_id) return null; // ссылка без группы — посещаемость не ведём
  const m = await lastMeeting(db, room.code);
  const last = m ? Number(m.last_teacher_at) : 0;
  if (m && !m.ended_at && now - last <= IDLE_MS) {
    await db.run('UPDATE class_meetings SET last_teacher_at = ?, teacher_ips = ? WHERE id = ?', [now, JSON.stringify(withNet(nets(m), ip)), m.id]);
    return m.id;
  }
  // пульт молчал (вкладку закрыли, ноутбук уснул) и вернулся в течение часа — продолжаем то же занятие, пауза не в счёт
  const pausedSince = m && (m.ended_at ? (m.end_reason === 'idle' ? Number(m.ended_at) : null) : last);
  if (m && pausedSince !== null && now - pausedSince <= REOPEN_MS) {
    await db.run('UPDATE class_meetings SET ended_at = NULL, end_reason = NULL, paused_ms = paused_ms + ?, last_teacher_at = ?, teacher_ips = ? WHERE id = ?',
      [Math.max(0, now - pausedSince), now, JSON.stringify(withNet(nets(m), ip)), m.id]);
    // время по слайдам: пауза с момента, когда пульт замолчал (эти минуты ни одному слайду не засчитываются)
    await db.run('INSERT INTO slide_log (meeting_id, at, slide, step) VALUES (?, ?, -1, 0)', [m.id, pausedSince]);
    return m.id;
  }
  if (!start) return null;
  if (m && !m.ended_at) await db.run("UPDATE class_meetings SET ended_at = ?, end_reason = 'idle' WHERE id = ?", [last, m.id]);
  const id = crypto.randomBytes(8).toString('base64url');
  await db.run('INSERT INTO class_meetings (id, room_code, group_id, lesson_id, started_at, ended_at, last_teacher_at, teacher_ip, teacher_ips, paused_ms) VALUES (?, ?, ?, ?, ?, NULL, ?, ?, ?, 0)',
    [id, room.code, room.group_id, room.lesson_id, now, now, netOf(ip), JSON.stringify(withNet([], ip))]);
  return id;
}
export const teacherStart = (code, ip, now = Date.now()) => teacherActive(code, ip, now, true);
export const teacherSeen = (code, ip, now = Date.now()) => teacherActive(code, ip, now, false);

export async function teacherStop(code, now = Date.now()) {
  const { db, room } = await roomOf(code);
  const m = await openMeeting(db, room.code, now);
  if (m) await db.run("UPDATE class_meetings SET ended_at = ?, end_reason = 'stop' WHERE id = ?", [now, m.id]);
}

// ───────── Ученик
// Что показать ученику о ссылке: название группы, нужен ли код; если это устройство уже привязано — кто он
export async function who(code, device) {
  const { room } = await roomOf(code);
  const g = room.group_id ? await groups.find(room.group_id, { cached: true }) : null;
  if (!g) return { group: null };
  let me = null;
  if (device && g.students.length) { try { const st = await groups.identify(g, { device }, null); me = { name: st.fullName }; } catch { me = null; } }
  return { group: groups.publicInfo(g), me };
}

// Кто прислал: ученик группы (по устройству или коду) — или, если список группы пуст, фамилия и имя вводом
async function studentOf(room, { name, pin, device }, ip) {
  const g = await groups.find(room.group_id, { cached: true });
  if (g && g.students.length) {
    const st = await groups.identify(g, { device, pin }, ip);
    return { name: st.fullName, key: st.key, studentId: st.id, mode: st.mode };
  }
  const n = capitalize(name);
  if (n.split(' ').length < 2) throw new HttpError(400, 'Напишите фамилию и имя', { field: 'name' });
  return { name: n, key: nameKey(n), studentId: null, mode: 'class' };
}

// Строка ученика на занятии — по записи ученика (если ФИО исправили, строка та же), иначе по фамилии и имени
const rowOf = (db, meetingId, who) => (who.studentId
  ? db.get('SELECT * FROM attendance WHERE meeting_id = ? AND (student_id = ? OR (student_id IS NULL AND name_key = ?))', [meetingId, who.studentId, who.key])
  : db.get('SELECT * FROM attendance WHERE meeting_id = ? AND name_key = ?', [meetingId, who.key]));

// «Я здесь»: раз в 30 секунд, пока страница урока открыта. visible — вкладка на экране.
export async function beat(code, body, ip, now = Date.now()) {
  const { db, room } = await roomOf(code);
  if (!room.group_id) return { tracking: false };
  const who = await studentOf(room, body, ip);
  const m = await openMeeting(db, room.code, now);
  if (!m) return { tracking: false, next: BEAT_MS, name: who.name }; // урок ещё не начался (или закончился)
  const inClass = nets(m).includes(netOf(ip));
  const vis = body.visible === false ? 0 : 1;
  const row = await rowOf(db, m.id, who);
  if (!row) {
    await db.run(`INSERT INTO attendance (meeting_id, name_key, full_name, device, first_seen, last_seen, online_ms, visible_ms, gaps, class_beats, online_beats, student_id)
      VALUES (?, ?, ?, ?, ?, ?, 0, 0, 0, ?, ?, ?)`, [m.id, who.key, who.name, String(body.device || '').slice(0, 80), now, now, inClass ? 1 : 0, inClass ? 0 : 1, who.studentId]);
  } else {
    const d = now - Number(row.last_seen);
    const add = d > 0 && d <= GAP_MS ? d : 0;
    await db.run(`UPDATE attendance SET last_seen = ?, online_ms = online_ms + ?, visible_ms = visible_ms + ?, gaps = gaps + ?,
      class_beats = class_beats + ?, online_beats = online_beats + ?, student_id = COALESCE(student_id, ?) WHERE meeting_id = ? AND name_key = ?`,
    [Math.max(now, Number(row.last_seen)), add, vis ? add : 0, d > GAP_MS ? 1 : 0, inClass ? 1 : 0, inClass ? 0 : 1, who.studentId, m.id, row.name_key]);
  }
  return { tracking: true, next: BEAT_MS, place: inClass ? 'class' : 'online', name: who.name };
}

// «Не смогу быть на уроке» — заранее, по ссылке группы; причина — одной строкой
export async function excuse(code, body, ip, now = Date.now()) {
  const { db, room } = await roomOf(code);
  if (!room.group_id) throw new HttpError(400, 'Эта ссылка без группы');
  const who = await studentOf(room, body, ip);
  const r = String(body.reason || '').replace(/\s+/g, ' ').trim().slice(0, 200);
  if (r.length < 3) throw new HttpError(400, 'Напишите причину', { field: 'reason' });
  // повторно — новая причина вместо старой (строки не удаляются)
  const had = await db.get('SELECT name_key FROM attendance_excuses WHERE room_code = ? AND (name_key = ? OR (student_id IS NOT NULL AND student_id = ?))', [room.code, who.key, who.studentId]);
  if (had) await db.run('UPDATE attendance_excuses SET full_name = ?, reason = ?, created_at = ?, student_id = ? WHERE room_code = ? AND name_key = ?', [who.name, r, now, who.studentId, room.code, had.name_key]);
  else await db.run('INSERT INTO attendance_excuses (room_code, name_key, full_name, reason, created_at, student_id) VALUES (?, ?, ?, ?, ?, ?)', [room.code, who.key, who.name, r, now, who.studentId]);
  return { ok: true, name: who.name };
}

// «Не вы?» — отвязать это устройство от ученика (следующий вход — снова по коду)
export async function forgetDevice(code, device) {
  const { room } = await roomOf(code);
  if (room.group_id) await groups.unbind(await groups.find(room.group_id, { cached: true }), device);
  return { ok: true };
}

// ───────── Итоги
// Статус ученика на занятии (считается при показе — пороги из настроек можно менять без пересчёта базы).
// mode — формат обучения ученика (class / online): онлайн у очного — «онлайн вместо очного».
export function statusOf(row, meeting, excuseRow, now = Date.now(), mode = 'class', cfg = settings.DEFAULTS) {
  const m = meeting.active ? meeting : effective(meeting, now);
  const start = Number(m.started_at);
  const lateMs = cfg.lateMin * 60_000;
  if (!row) return { status: excuseRow ? 'excused' : 'absent', reason: excuseRow?.reason || null };
  // в классе: отметился по QR с экрана — или «я здесь» шли из той же сети, что пульт преподавателя
  const place = row.checkin_at || Number(row.class_beats) >= Number(row.online_beats) ? 'class' : 'online';
  const minutes = Math.round(Number(row.online_ms) / 60_000);
  const late = Number(row.first_seen) - start > lateMs;
  // «ушёл раньше» — только онлайн: время в классе не измеряем (телефон после QR-отметки молчит — это не уход)
  const left = place === 'online' && !m.live && m.end - Number(row.last_seen) > lateMs;
  // в классе: был — и всё; онлайн — по доле занятия, когда урок был открыт у ученика
  const share = Number(row.online_ms) / m.active;
  const status = place === 'class' || share * 100 >= cfg.presentPercent ? 'present' : 'partial';
  return {
    status, place, minutes, instead: place === 'online' && mode === 'class', watched: Number(row.online_ms) ? Math.round((Number(row.visible_ms) / Number(row.online_ms)) * 100) : null,
    late, lateMin: late ? Math.round((Number(row.first_seen) - start) / 60_000) : 0, left, gaps: Number(row.gaps),
    firstSeen: Number(row.first_seen), lastSeen: Number(row.last_seen), qr: !!row.checkin_at,
  };
}

// Несколько занятий — двумя запросами (все строки посещаемости и все «отпросился» сразу)
async function meetingsView(db, meetings, groupOf, now) {
  if (!meetings.length) return [];
  const cfg = await settings.attendance();
  const ids = meetings.map((m) => m.id), rooms = [...new Set(meetings.map((m) => m.room_code))];
  const rows = await db.all(`SELECT * FROM attendance WHERE meeting_id IN (${ids.map(() => '?').join(', ')})`, ids);
  const excuses = await db.all(`SELECT * FROM attendance_excuses WHERE room_code IN (${rooms.map(() => '?').join(', ')})`, rooms);
  return meetings.map((raw) => {
    const m = effective(raw, now);
    const group = groupOf(m.group_id);
    const list = group ? group.students : [];
    const mine = rows.filter((r) => r.meeting_id === m.id);
    const ex = excuses.filter((e) => e.room_code === m.room_code);
    const ids2 = new Set(list.map((s) => s.id)), keys = new Set(list.map((s) => s.key));
    const pick = (arr, s) => arr.find((r) => r.student_id === s.id) || arr.find((r) => !r.student_id && r.name_key === s.key);
    const people = [
      ...list.map((s) => ({ name: s.fullName, key: s.key, studentId: s.id, mode: s.mode, inRoster: true, row: pick(mine, s), ex: pick(ex, s) })),
      ...mine.filter((r) => !(r.student_id && ids2.has(r.student_id)) && !(!r.student_id && keys.has(r.name_key)))
        .map((r) => ({ name: r.full_name, key: r.name_key, studentId: null, mode: 'class', inRoster: false, row: r, ex: null })),
    ];
    const students = people.map(({ row, ex: e, ...p }) => ({ ...p, ...statusOf(row, m, e, now, p.mode, cfg) })).sort((a, b) => a.name.localeCompare(b.name, 'ru'));
    const count = (f) => students.filter(f).length;
    return {
      id: m.id, lessonId: m.lesson_id, groupId: m.group_id, startedAt: Number(m.started_at), endedAt: m.live ? null : m.end,
      live: m.live, minutes: Math.round(m.active / 60_000),
      totals: {
        roster: list.length, here: count((s) => s.status === 'present' || s.status === 'partial'),
        inClass: count((s) => s.place === 'class'), online: count((s) => s.place === 'online'), instead: count((s) => s.instead),
        excused: count((s) => s.status === 'excused'), absent: count((s) => s.status === 'absent' && s.inRoster), late: count((s) => s.late),
      },
      students,
    };
  });
}

// Занятия урока для группы (свежие сверху) — для страницы урока
export async function lessonMeetings(lessonId, groupId, now = Date.now()) {
  const db = await getDb();
  const group = groupId ? await groups.find(groupId) : null;
  const ids = [lessonId, ...(lessonId.startsWith('git/') ? ['html/' + (13 + Number(lessonId.slice(4)))] : [])];
  const ms = await db.all(`SELECT * FROM class_meetings WHERE lesson_id IN (${ids.map(() => '?').join(', ')})${groupId ? ' AND group_id = ?' : ''} ORDER BY started_at DESC LIMIT 10`,
    groupId ? [...ids, groupId] : ids);
  const others = new Map();
  for (const gid of new Set(ms.map((m) => m.group_id))) if (!group || gid !== group.id) others.set(gid, await groups.find(gid));
  return meetingsView(db, ms, (gid) => (group && gid === group.id ? group : others.get(gid)), now);
}

// Журнал группы: занятия по датам и посещаемость каждого
export async function groupAttendance(group, now = Date.now()) {
  const db = await getDb();
  const ms = await db.all('SELECT * FROM class_meetings WHERE group_id = ? ORDER BY started_at', [group.id]);
  const meetings = await meetingsView(db, ms, () => group, now);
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
  const g = await groups.find(room.group_id, { cached: true });
  const checked = Number((await db.get('SELECT COUNT(*) AS n FROM attendance WHERE meeting_id = ? AND checkin_at IS NOT NULL', [m.id])).n);
  const expected = g ? g.students.filter((s) => s.mode === 'class').length : 0;
  return { url, svg: q.createSvgTag({ cellSize: 8, margin: 4, scalable: true }), refreshIn: (step + 1) * QR_STEP_MS - now, checked, expected, group: g?.title || '' };
}

// Ученик отсканировал QR в классе: отмечен «в классе» на идущем занятии (независимо от сети телефона)
export async function checkin(code, body, ip, now = Date.now()) {
  const { db, room } = await roomOf(code);
  if (!room.group_id) throw new HttpError(400, 'Эта ссылка без группы');
  if (!qrValid(room.code, body.t, now)) throw new HttpError(410, 'QR-код устарел — отсканируйте его ещё раз с экрана', { field: 'qr' });
  const m = await openMeeting(db, room.code, now);
  if (!m) throw new HttpError(409, 'Занятие сейчас не идёт');
  const who = await studentOf(room, body, ip);
  const dev = String(body.device || '').slice(0, 80);
  // с одного телефона — один ученик за занятие (нельзя отметить друга)
  if (dev) {
    const other = await db.get('SELECT full_name FROM attendance WHERE meeting_id = ? AND checkin_device = ? AND NOT (name_key = ? OR (student_id IS NOT NULL AND student_id = ?))', [m.id, dev, who.key, who.studentId]);
    if (other) throw new HttpError(409, `С этого телефона уже отметился другой ученик: ${other.full_name}`, { field: 'device' });
  }
  const row = await rowOf(db, m.id, who);
  if (!row) {
    await db.run(`INSERT INTO attendance (meeting_id, name_key, full_name, device, first_seen, last_seen, online_ms, visible_ms, gaps, class_beats, online_beats, student_id, checkin_at, checkin_device)
      VALUES (?, ?, ?, ?, ?, ?, 0, 0, 0, 1, 0, ?, ?, ?)`, [m.id, who.key, who.name, dev, now, now, who.studentId, now, dev]);
  } else if (!row.checkin_at) {
    await db.run('UPDATE attendance SET checkin_at = ?, checkin_device = ?, student_id = COALESCE(student_id, ?) WHERE meeting_id = ? AND name_key = ?', [now, dev, who.studentId, m.id, row.name_key]);
  }
  const cfg = await settings.attendance();
  const late = now - Number(m.started_at) - Number(m.paused_ms || 0) > cfg.lateMin * 60_000;
  return { ok: true, name: who.name, lessonId: m.lesson_id, lessonUrl: `/${m.lesson_id}/?live=${room.code}`, late, lateMin: late ? Math.round((now - Number(m.started_at)) / 60_000) : 0 };
}
