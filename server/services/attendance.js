// Посещаемость — автоматически, без отметок преподавателя.
//
// Занятие (class_meetings) начинается, когда преподаватель запускает трансляцию по ссылке группы («Начать трансляцию»),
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
import { limit, exhausted } from '../limits.js';
import { HttpError } from '../http.js';
import * as groups from './groups.js';
import * as scope from '../scope.js';
import * as trials from './trials.js';
import { followAlias } from './live.js';
import * as settings from './settings.js';
import { changes as changesOf } from './sessions.js';
import { nameKey, capitalize, nameProblem, lessons as quizLessons } from './lesson.js';
import { toRussian } from './latin.js';
import { normalizePhone } from '../../web/app/validate.js';

export const BEAT_MS = 30_000;          // как часто страница ученика сообщает «я здесь»
const HIDDEN_MS = 20 * 60_000;         // страница в фоне (ученик в приложении Meet) — до стольких минут паузы засчитываются
const GAP_MS = 2.5 * BEAT_MS;           // сигнал позже этого — связь прерывалась (эти минуты не засчитываются)
export const IDLE_MS = 5 * 60_000;      // пульт молчит дольше — занятие закончилось (в момент последнего действия)
const REOPEN_MS = 60 * 60_000;          // преподаватель вернулся в течение часа — то же занятие продолжается
const CODE_RE = /^[a-z0-9]{8}$/;

// ───────── QR «в классе»: код меняется каждые 30 секунд — получить его можно, только глядя на экран преподавателя
export const QR_STEP_MS = 30_000;
const qrSecret = () => crypto.createHash('sha256').update('qr:' + (process.env.SESSION_SECRET || process.env.TEACHER_PASSWORD || 'teacher')).digest();
const qrToken = (code, step) => crypto.createHmac('sha256', qrSecret()).update(code + ':' + step).digest('base64url').slice(0, 12);
// Код класса для ноутбука (QR с ноутбука не отсканировать): 4 цифры, видны только на экране в классе, меняются вместе с QR
export const classCode = (code, step) => String(crypto.createHmac('sha256', qrSecret()).update('cc:' + code + ':' + step).digest().readUInt32BE(0) % 10000).padStart(4, '0');
const ccValid = (code, cc, now) => {
  const step = Math.floor(now / QR_STEP_MS);
  return /^\d{4}$/.test(String(cc || '')) && [step, step - 1].some((s2) => classCode(code, s2) === String(cc));
};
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
// ───────── VPN ученика (решение преподавателя 14.11): VPN подменяет адрес, и ученик в классе выглядит «онлайн».
// Часовой пояс телефона VPN не меняет: телефон живёт по времени Бишкека, а запрос пришёл из другой страны
// (страну сообщает Vercel, заголовок x-vercel-ip-country) — почти наверняка VPN. Ученику — «выключите VPN», преподавателю — пометка.
const TZ_COUNTRY = { 'Asia/Bishkek': 'KG' };
export const looksVpn = (tz, country) => !!(TZ_COUNTRY[String(tz || '')] && country && String(country).toUpperCase() !== TZ_COUNTRY[String(tz)]);

// ───────── «В классе» по местоположению: точка класса — где ноутбук преподавателя на этом занятии.
// У ученика храним только расстояние (geo_m), координаты — нет. Порог: 120 м + погрешности (не больше 100 м ученика и 80 м пульта)
const EARTH_M = 6_371_000;
export function distanceM(a, b) {
  const r = (x) => (x * Math.PI) / 180;
  const dLat = r(b.lat - a.lat), dLon = r(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_M * Math.asin(Math.min(1, Math.sqrt(h)));
}
export const nearClass = (dist, accStudent, accTeacher) => accStudent <= 500 && dist <= 120 + Math.min(accStudent, 100) + Math.min(accTeacher, 80);
const pointOf = (b) => {
  const lat = Number(b?.lat), lon = Number(b?.lon), acc = Number(b?.acc);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180 || !Number.isFinite(acc) || acc <= 0) throw new HttpError(400, 'Не удалось определить местоположение', { field: 'geo' });
  return { lat, lon, acc: Math.round(acc) };
};
const placeOf = (m) => { try { const p = JSON.parse(m.place || 'null'); return p && Number.isFinite(p.lat) ? p : null; } catch { return null; } };

// ───────── Сеть класса (Wi-Fi): пульт преподавателя в классе — его адрес и есть сеть класса. Запоминаем:
// сеть, в которой пульт был на 2+ занятиях, — доверенная (у школы может быть несколько адресов; преподаватель зашёл из дома — 1 раз, не в счёт)
let trustedCache = { at: 0, set: new Set() };
export async function classNets(db, now = Date.now()) {
  if (now - trustedCache.at < 60_000) return trustedCache.set;
  const rows = await db.all("SELECT net FROM class_networks WHERE status = 'yes' OR (status = 'auto' AND meetings >= 2)");
  trustedCache = { at: now, set: new Set(rows.map((r) => r.net)) };
  return trustedCache.set;
}
async function learnNet(db, net, now) {
  if (!net) return;
  await db.run(`INSERT INTO class_networks (net, meetings, first_seen, last_seen, status) VALUES (?, 1, ?, ?, 'auto')
    ON CONFLICT (net) DO UPDATE SET meetings = class_networks.meetings + 1, last_seen = excluded.last_seen`, [net, now, now]);
  trustedCache.at = 0;
}
export async function networks() {
  const db = await getDb();
  return (await db.all('SELECT * FROM class_networks ORDER BY last_seen DESC')).map((r) => ({ net: r.net, meetings: Number(r.meetings), firstSeen: Number(r.first_seen), lastSeen: Number(r.last_seen), status: r.status, trusted: r.status === 'yes' || (r.status === 'auto' && Number(r.meetings) >= 2) }));
}
export async function setNetwork(net, status) {
  if (!['yes', 'no', 'auto'].includes(status)) throw new HttpError(400, 'Неизвестное значение');
  const db = await getDb();
  await db.run('UPDATE class_networks SET status = ? WHERE net = ?', [status, String(net)]);
  trustedCache.at = 0;
  return networks();
}

// сети пульта за занятие (у занятий до этой версии — один адрес teacher_ip)
const nets = (m) => { try { const l = JSON.parse(m.teacher_ips || '[]'); return l.length ? l : m.teacher_ip ? [netOf(m.teacher_ip)] : []; } catch { return []; } };
const withNet = (list, ip) => { const n = netOf(ip); return !n || list.includes(n) ? list : [...list, n].slice(-5); };

// ───────── Время по местному часовому поясу (объяснения статуса, расписание группы)
export const TZ = () => process.env.APP_TZ || 'Asia/Bishkek';
// 22.11 скорость: создать Intl.DateTimeFormat — дорого (~десятки мкс), а tzParts зовётся тысячи раз на запрос («Дела», «Группы»):
// 1,8 из 2 с замера уходили сюда. Один форматтер на пояс и вид
const FMT = new Map();
const fmtOf = (loc, opts) => { const k = loc + TZ() + JSON.stringify(opts); let f = FMT.get(k); if (!f) FMT.set(k, (f = new Intl.DateTimeFormat(loc, { ...opts, timeZone: TZ() }))); return f; };
export const hhmm = (ms) => fmtOf('ru-RU', { hour: '2-digit', minute: '2-digit' }).format(new Date(ms));
function tzParts(ms) {
  const p = Object.fromEntries(fmtOf('en-GB', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short', hourCycle: 'h23' }).formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
  return { y: +p.year, mo: +p.month, d: +p.day, h: +p.hour, mi: +p.minute, wd: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(p.weekday) + 1 };
}
// момент «день dayMs (местный), время hh:mm» в UTC
export function localAt(dayMs, t) {
  const p = tzParts(dayMs), [h, mi] = String(t).split(':').map(Number);
  const guess = Date.UTC(p.y, p.mo - 1, p.d, h, mi);
  const q = tzParts(guess);
  return guess - (Date.UTC(q.y, q.mo - 1, q.d, q.h, q.mi) - guess);
}
// Расписание группы: [{ d: 1…7 (пн…вс), t: 'ЧЧ:ММ' }] — начало пары ближе всего к началу трансляции (± 90 мин)
// changes — отмены и переносы группы (sessions.changes): пара стоит там, куда её перенесли (27.12: иначе «опоздание» на час)
export function scheduledStart(schedule, at, changes = []) {
  if (!Array.isArray(schedule) || !schedule.length) return null;
  const wd = tzParts(at).wd;
  let best = null;
  for (const c of changes) if (c.kind === 'move' && Math.abs(c.to - at) <= 90 * 60_000 && (best === null || Math.abs(c.to - at) < Math.abs(best - at))) best = c.to;
  for (const x of schedule) {
    if (Number(x.d) !== wd) continue;
    const t = localAt(at, x.t);
    if (changes.some((c) => c.slot === t)) continue;
    if (Math.abs(t - at) <= 90 * 60_000 && (best === null || Math.abs(t - at) < Math.abs(best - at))) best = t;
  }
  return best;
}
// с какого дня теста урока на занятии нет (27.12, Кирилл: «тест по уроку был не в презентации, а только для открытия дз»)
let TEST_HOME_SINCE = Date.UTC(2026, 11, 28) - 6 * 3600_000; // 28.12.2026, полночь по Бишкеку
export const setTestHomeSince = (t) => { TEST_HOME_SINCE = t; }; // для тестов

// Пары по расписанию за период [from, to) — для «нет данных: трансляции не было»
export function scheduledSlots(schedule, from, to) {
  if (!Array.isArray(schedule) || !schedule.length) return [];
  const out = [];
  for (let day = from - 24 * 3600_000; day < to + 24 * 3600_000; day += 24 * 3600_000) {
    const wd = tzParts(day).wd;
    for (const x of schedule) if (Number(x.d) === wd) { const t = localAt(day, x.t); if (t >= from && t < to && !out.includes(t)) out.push(t); }
  }
  return out.sort((a, b) => a - b);
}

// ───────── Ссылка и её занятие — одним запросом
async function roomOf(code) {
  if (!CODE_RE.test(String(code || ''))) throw new HttpError(404, 'Ссылка не найдена');
  const db = await getDb();
  let room = await db.get('SELECT code, lesson_id, group_id, status, alias_of FROM live_rooms WHERE code = ?', [String(code)]);
  if (!room) throw new HttpError(404, 'Ссылка не найдена');
  room = await followAlias(db, room, 'code, lesson_id, group_id, status, alias_of'); // ссылка влитой группы на тот же урок — занятие объединённой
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
// start — «Начать трансляцию»: если занятия нет — начать. Иначе (слайд, сигнал раз в минуту) — только продлить идущее.
async function teacherActive(code, ip, now, start) {
  const { db, room } = await roomOf(code);
  if (!room.group_id) return null; // ссылка без группы — посещаемость не ведём
  const m = await lastMeeting(db, room.code);
  const last = m ? Number(m.last_teacher_at) : 0;
  if (m && !m.ended_at && now - last <= IDLE_MS) {
    if (!nets(m).includes(netOf(ip))) await learnNet(db, netOf(ip), now); // новая сеть пульта на этом занятии
    await db.run('UPDATE class_meetings SET last_teacher_at = ?, teacher_ips = ? WHERE id = ?', [now, JSON.stringify(withNet(nets(m), ip)), m.id]);
    return m.id;
  }
  // пульт молчал (вкладку закрыли, ноутбук уснул) и вернулся в течение часа — продолжаем то же занятие, пауза не в счёт
  // нажали «Закончить урок» случайно и сразу продолжили (27.12): тоже то же занятие, а не второе с лишним «не был»
  const oops = start && m && m.end_reason === 'stop' && now >= Number(m.ended_at) && now - Number(m.ended_at) <= 10 * 60_000;
  const pausedSince = m && (m.ended_at ? (m.end_reason === 'idle' || oops ? Number(m.ended_at) : null) : last);
  if (m && pausedSince !== null && now - pausedSince <= REOPEN_MS) {
    // last_teacher_at = прежнему: ноутбук проснулся и прислал два сигнала сразу — паузу вычитает только первый (27.12)
    const r = await db.run('UPDATE class_meetings SET ended_at = NULL, end_reason = NULL, paused_ms = paused_ms + ?, last_teacher_at = ?, teacher_ips = ? WHERE id = ? AND last_teacher_at = ?',
      [Math.max(0, now - pausedSince), now, JSON.stringify(withNet(nets(m), ip)), m.id, last]);
    if (!r.changes) return m.id;
    // время по слайдам: пауза с момента, когда пульт замолчал (эти минуты ни одному слайду не засчитываются)
    await db.run('INSERT INTO slide_log (meeting_id, at, slide, step) VALUES (?, ?, -1, 0)', [m.id, pausedSince]);
    return m.id;
  }
  if (!start) return null;
  if (m && !m.ended_at) await db.run("UPDATE class_meetings SET ended_at = ?, end_reason = 'idle' WHERE id = ?", [last, m.id]);
  const id = crypto.randomBytes(8).toString('base64url');
  const joint = (await groups.find(room.group_id, { cached: true }))?.jointWith || null; // совместное занятие (25.12): и группе-партнёру
  await db.run('INSERT INTO class_meetings (id, room_code, group_id, lesson_id, started_at, ended_at, last_teacher_at, teacher_ip, teacher_ips, paused_ms, joint_group) VALUES (?, ?, ?, ?, ?, NULL, ?, ?, ?, 0, ?)',
    [id, room.code, room.group_id, room.lesson_id, now, now, netOf(ip), JSON.stringify(withNet([], ip)), joint]);
  await learnNet(db, netOf(ip), now);
  return id;
}
export const teacherStart = (code, ip, now = Date.now()) => teacherActive(code, ip, now, true);
export const teacherSeen = (code, ip, now = Date.now()) => teacherActive(code, ip, now, false);

// 26.12: урок идёт 5 минут, а из группы его не открыл ни один ученик — названия таких групп (пульт предупреждает учителя).
// У совместного занятия каждая группа отдельно: 26.12 одна из двух весь урок ждала на своей ссылке, и учитель этого не видел
const NOBODY_MS = 5 * 60_000;
export async function nobody(meetingId, now = Date.now()) {
  if (!meetingId) return [];
  const db = await getDb(), m = await db.get('SELECT group_id, joint_group, started_at FROM class_meetings WHERE id = ?', [meetingId]);
  if (!m || now - Number(m.started_at) < NOBODY_MS) return [];
  const came = new Set((await db.all('SELECT student_id FROM attendance WHERE meeting_id = ?', [meetingId])).map((r) => r.student_id));
  const out = [];
  for (const id of [m.group_id, m.joint_group].filter(Boolean)) {
    const g = await groups.find(id, { cached: true });
    if (g?.students.length && !g.students.some((s) => came.has(s.id))) out.push(g.title);
  }
  return out;
}

export async function teacherStop(code, now = Date.now()) {
  const { db, room } = await roomOf(code);
  const m = await openMeeting(db, room.code, now);
  if (m) await db.run("UPDATE class_meetings SET ended_at = ?, end_reason = 'stop' WHERE id = ?", [now, m.id]);
}

// ───────── Ученик
// Что показать ученику о ссылке: название группы, нужен ли код; если это устройство уже привязано — кто он
export async function who(code, device) {
  const { room } = await roomOf(code);
  if (trials.isTrial(room)) return trials.who(room, device); // показ пробного урока (28.11): все — гости
  const g = room.group_id ? await groups.find(room.group_id, { cached: true }) : null;
  if (!g) return { group: null };
  let me = null;
  if (device && groups.hasRoster(g)) { // и в переходном режиме: телефон, привязанный анкетой, узнаётся
    try { const st = await groups.identify(g, { device }, null); me = { name: st.fullName }; }
    catch { const gs = await guestOf(g.id, device); me = gs ? { name: gs.name, guest: true } : null; }
  }
  // на уроке у группы со списком — только код ученика или «Я гость» (16.11): вписать имя вместо кода нельзя, даже пока анкета не у всех
  return { group: { ...groups.publicInfo(g), needCode: groups.hasRoster(g) }, me };
}

// Кто прислал: ученик группы (по устройству или коду), гость — или, если список группы пуст, фамилия и имя вводом
async function studentOf(room, { name, pin, device }, ip) {
  const g = await groups.find(room.group_id, { cached: true });
  if (groups.hasRoster(g)) {
    try {
      const st = await groups.identify(g, { device, pin }, ip);
      // ввёл код на телефоне, где был гостем, — уроки, где был гостем, теперь его
      if (pin && device) { const gs = await guestOf(g.id, device); if (gs) await linkGuest(gs, st); }
      return { name: st.fullName, key: st.key, studentId: st.id, mode: st.mode };
    } catch (e) {
      // устройство гостя этой группы (пришёл посмотреть или ещё без анкеты) — не ученик, но урок смотрит
      const guest = !pin && device ? await guestOf(g.id, device) : null;
      if (guest) return { name: guest.name, key: 'guest:' + guest.id, studentId: null, guestId: guest.id, mode: 'class' };
      throw e; // 16.11: в группе со списком — код ученика или «Я гость», имени вместо кода нет
    }
  }
  const problem = nameProblem(name);
  if (problem) throw new HttpError(400, problem, { field: 'name' });
  const n = capitalize(name);
  return { name: n, key: nameKey(n), studentId: null, mode: 'class' };
}

// ───────── Гости урока: «Я гость, пришёл посмотреть» — имя и, по желанию, контакт; устройство запоминается
async function guestOf(groupId, device) {
  const db = await getDb();
  return db.get('SELECT * FROM lesson_guests WHERE group_id = ? AND device = ? AND student_id IS NULL ORDER BY created_at DESC LIMIT 1', [groupId, String(device).slice(0, 80)]);
}
// Похожий ученик из списка: опечатка, порядок слов, без отчества (matchName) — и латиница с обеих сторон (toRussian)
const ru = (s) => (/[A-Za-z]/.test(s) ? toRussian(s) : s);
const similarStudent = (students, name) => {
  const hit = groups.matchName(students.map((s) => ({ id: s.id, fullName: ru(s.fullName) })), ru(name));
  return hit && students.find((s) => s.id === hit.id);
};
export async function guest(code, { device, name, contact, notMe, qr }, now = Date.now()) {
  const { db, room } = await roomOf(code);
  if (trials.isTrial(room)) return trials.guest(room, { device, name, contact }, now);
  if (!room.group_id) throw new HttpError(400, 'Эта ссылка без группы');
  const dev = String(device || '').trim().slice(0, 80);
  if (!dev) throw new HttpError(400, 'Нет номера устройства — обновите страницу', { field: 'device' });
  const g = await groups.find(room.group_id, { cached: true });
  // 19.11, Кирилл: гость с ФИО, похожим на ученика из списка, — «Возможно, это вы: Фамилия Имя?»; «Да» — код ученика,
  // «Нет» (notMe) — гостем. Показываем только фамилию и имя (без отчества и кода); по имени урок ученику не засчитывается
  const st = !notMe && g && g.students.length ? similarStudent(g.students, String(name ?? '')) : null;
  if (st) throw new HttpError(409, 'Похоже, вы ученик этой группы — войдите номером телефона и паролем кабинета.',
    { field: 'name', needCode: true, maybe: st.fullName.split(' ').slice(0, 2).join(' ') });
  const problem = nameProblem(name); // 16.11: гость — тоже фамилия и имя, без «типо» и «побыстрее»
  if (problem) throw new HttpError(400, problem, { field: 'name' });
  const n = capitalize(name).slice(0, 80);
  // по QR «Для гостей» (23.11) телефон обязателен: по нему менеджер узнаёт, что пришёл записанный на пробный
  const ph = qr ? normalizePhone(contact) : null;
  if (ph?.error) throw new HttpError(400, ph.error, { field: 'contact' });
  const c = ph ? ph.digits : String(contact || '').replace(/\s+/g, ' ').trim().slice(0, 80) || null;
  const had = await guestOf(room.group_id, dev);
  if (had) await db.run('UPDATE lesson_guests SET name = ?, contact = COALESCE(?, contact) WHERE id = ?', [n, c, had.id]);
  else await db.run('INSERT INTO lesson_guests (id, group_id, device, name, contact, created_at) VALUES (?, ?, ?, ?, ?, ?)', [crypto.randomBytes(8).toString('base64url'), room.group_id, dev, n, c, now]);
  // анкета у группы не у всех — гостю подсказать: заполните анкету на этом телефоне, и уроки гостем засчитаются вам
  return { ok: true, name: n, guest: true, anketa: !!(g && g.pendingInvites > 0) };
}

// QR «Для гостей» (23.11): ссылка урока группы с guest=1 — телефон открывает урок и сразу спрашивает имя и телефон гостя.
// Код не меняется (это не отметка «в классе»), показывать можно на проекторе. Сколько гостей уже на занятии — для преподавателя
export async function guestQr(code, base, now = Date.now()) {
  const { db, room } = await roomOf(code);
  if (!room.group_id) throw new HttpError(400, 'QR для гостей — для ссылки группы'); // пробный урок с 24.12 без QR: короткая ссылка /p/код
  const url = `${base}/${room.lesson_id}/?live=${room.code}&guest=1`;
  const q = qrcode(0, 'M');
  q.addData(url);
  q.make();
  const svg = q.createSvgTag({ cellSize: 8, margin: 4, scalable: true });
  const m = await openMeeting(db, room.code, now);
  const guests = m ? Number((await db.get('SELECT COUNT(*) AS n FROM attendance WHERE meeting_id = ? AND guest_id IS NOT NULL', [m.id])).n) : 0;
  return { url, svg, guests, live: !!m };
}

// Гость оказался учеником группы: занятия, где он был гостем, — ученика (кроме тех, где у ученика уже есть строка)
async function linkGuest(guest, st) {
  const db = await getDb();
  await db.run('UPDATE lesson_guests SET student_id = ? WHERE id = ?', [st.id, guest.id]);
  await db.run(`UPDATE attendance SET student_id = ?, guest_id = NULL WHERE guest_id = ? AND meeting_id NOT IN (SELECT meeting_id FROM attendance WHERE student_id = ?)`, [st.id, guest.id, st.id]);
  // тест урока, пройденный гостем (24.12: попытка гостя без группы, ключ «guest:…»), теперь его
  await db.run('UPDATE quiz_attempts SET student_id = ?, group_id = ?, name_key = ?, full_name = ? WHERE name_key = ? AND student_id IS NULL', [st.id, guest.group_id, st.key || nameKey(st.fullName), st.fullName, 'guest:' + guest.id]);
  // телефон гостя здесь к ученику не привязываем (27.12): гостем под его именем мог назваться любой, а знакомый телефон открывает кабинет
  groups.forgetGroup(guest.group_id);
}
// Ученик заполнил анкету: гость этой группы с того же телефона или с теми же фамилией и именем — это он
export async function guestsToStudent(groupId, studentId, device) {
  const db = await getDb();
  const g = await groups.find(groupId);
  const st = g && g.students.find((x) => x.id === studentId);
  if (!st) return 0;
  const open = await db.all('SELECT * FROM lesson_guests WHERE group_id = ? AND student_id IS NULL', [groupId]);
  const dev = String(device || '').trim().slice(0, 80);
  const mine = open.filter((x) => (dev && x.device === dev) || groups.matchName([st], x.name)?.id === st.id);
  for (const x of mine) await linkGuest(x, st);
  return mine.length;
}
// Строка ученика на занятии — по записи ученика (если ФИО исправили, строка та же), иначе по фамилии и имени
const rowOf = (db, meetingId, who) => (who.studentId
  ? db.get('SELECT * FROM attendance WHERE meeting_id = ? AND (student_id = ? OR (student_id IS NULL AND name_key = ?))', [meetingId, who.studentId, who.key])
  : db.get('SELECT * FROM attendance WHERE meeting_id = ? AND name_key = ?', [meetingId, who.key]));

// ключ новой строки: у тёзки из группы-партнёра на этом занятии строка с такими фамилией и именем уже есть (27.12: второй получал ошибку на каждый сигнал)
const freeKey = async (db, meetingId, who) => (who.studentId && await db.get('SELECT 1 AS x FROM attendance WHERE meeting_id = ? AND name_key = ?', [meetingId, who.key]) ? `${who.key}#${who.studentId}` : who.key);

// «Перерыв» ученика (29.11, Кирилл: «не просто пауза и таймер, а конкретно, что отошёл… ученики могли себе ставить, не на таймер, а просто
// перерыв начали, и фиксируется, насколько отходил»): ученик нажал — у него экран «Перерыв» со временем, у преподавателя «На перерыве: …»;
// «Я здесь» — время прибавляется к away_ms; каждый перерыв — строкой away_log (после урока: что прошло без него)
export async function away(code, body, ip, now = Date.now()) {
  const { db, room } = await roomOf(code);
  if (!room.group_id) return { away: false };
  const who = await studentOf(room, body, ip);
  const m = await openMeeting(db, room.code, now);
  if (!m) throw new HttpError(409, 'Урок сейчас не идёт');
  const row = await rowOf(db, m.id, who);
  if (!row) throw new HttpError(409, 'Сначала отметьтесь на уроке');
  const on = body.on !== false, since = Number(row.away_at) || 0;
  if (on && !since) {
    await db.run('UPDATE attendance SET away_at = ? WHERE meeting_id = ? AND name_key = ?', [now, m.id, row.name_key]);
    await db.run('INSERT INTO away_log (meeting_id, name_key, student_id, started_at, ended_at) VALUES (?, ?, ?, ?, NULL)', [m.id, row.name_key, who.studentId || null, now]);
  }
  if (!on && since) {
    await db.run('UPDATE attendance SET away_at = NULL, away_ms = away_ms + ?, away_n = away_n + 1 WHERE meeting_id = ? AND name_key = ?', [Math.max(0, now - since), m.id, row.name_key]);
    await db.run('UPDATE away_log SET ended_at = ? WHERE meeting_id = ? AND name_key = ? AND ended_at IS NULL', [now, m.id, row.name_key]);
  }
  return { away: on, since: on ? since || now : 0 };
}

// для записи действий ученика на уроке (server/services/typing.js): кто он по ссылке урока и идёт ли занятие
export async function whoOnLesson(code, body, ip, now = Date.now()) {
  const { db, room } = await roomOf(code);
  if (!room.group_id) return { db, room, who: null, meeting: null };
  const meeting = await openMeeting(db, room.code, now);
  // группа без списка узнаёт ученика по имени, а презентация присылает только устройство («Печатаем код», 26.12: урок 24.12 —
  // 19 отказов «Напишите фамилию и имя» за 2 секунды). Имя — из отметки этого устройства на занятии, как у голосования (polls.voterOf)
  let b = body || {};
  if (!b.name && b.device && meeting) {
    const r = await db.get('SELECT full_name FROM attendance WHERE meeting_id = ? AND device = ? AND student_id IS NULL AND guest_id IS NULL ORDER BY last_seen DESC LIMIT 1', [meeting.id, String(b.device).slice(0, 80)]);
    if (r) b = { ...b, name: r.full_name };
  }
  return { db, room, who: await studentOf(room, b, ip), meeting };
}

// «Я здесь»: раз в 30 секунд, пока страница урока открыта. visible — вкладка на экране.
export async function beat(code, body, ip, now = Date.now(), geo = {}) {
  const { db, room } = await roomOf(code);
  if (trials.isTrial(room)) return trials.beat(room, body, now);
  if (!room.group_id) return { tracking: false };
  const who = await studentOf(room, body, ip);
  const m = await openMeeting(db, room.code, now);
  if (!m) { // урок ещё не начался (или закончился). Урок включён, а пульт замолчал: ученику не «скоро начнётся», а «прервался» (02.01)
    const last = ['live', 'free'].includes(room.status) && await lastMeeting(db, room.code);
    const halt = last && last.end_reason === 'idle' ? (now - Number(last.ended_at) <= REOPEN_MS ? 'paused' : 'over') : '';
    return { tracking: false, next: BEAT_MS, name: who.name, halt };
  }
  const net = netOf(ip);
  let inClass = nets(m).includes(net) || (await classNets(db, now)).has(net); // Wi-Fi класса — «в классе»
  // у Wi-Fi школы бывает несколько внешних адресов: трое учеников занятия с одного адреса из того же блока, что адрес пульта
  // (первые три числа), — это сеть класса, а не дома (у операторов связи общий адрес бывает, но не рядом с адресом школы)
  if (!inClass && net && who.studentId && !net.includes(':')) {
    const block = (x) => String(x).split('.').slice(0, 3).join('.');
    if (nets(m).some((t) => block(t) === block(net))) {
      const r = await db.get('SELECT COUNT(*) AS n FROM attendance WHERE meeting_id = ? AND last_net = ? AND student_id IS NOT NULL AND student_id <> ?', [m.id, net, who.studentId]);
      if (Number(r.n) >= 2) {
        await db.run('UPDATE class_meetings SET teacher_ips = ? WHERE id = ?', [JSON.stringify(withNet(nets(m), ip)), m.id]);
        await learnNet(db, net, now);
        inClass = true;
      }
    }
  }
  const row = await rowOf(db, m.id, who);
  // гость (24.12, Кирилл): «гость мог открыть урок только, если он на том же wifi, что и учитель»; не в сети класса — только если учитель впустил.
  // Впущен или был в классе на этом занятии (строка есть) — дальше как в классе, даже если телефон сменил сеть
  if (who.guestId && !row && !inClass) {
    const k = await db.get('SELECT answer FROM guest_knocks WHERE meeting_id = ? AND guest_id = ?', [m.id, who.guestId]);
    if (k?.answer !== 'let') return { tracking: false, next: BEAT_MS, name: who.name, guest: true, locked: true, asked: k ? k.answer || 'wait' : null };
  }
  const vis = body.visible === false ? 0 : 1;
  const vpn = !inClass && looksVpn(body.tz, geo.country) ? 1 : 0;
  if (!row) {
    const key = await freeKey(db, m.id, who);
    await db.run(`INSERT INTO attendance (meeting_id, name_key, full_name, device, first_seen, last_seen, online_ms, visible_ms, gaps, class_beats, online_beats, student_id, guest_id)
      VALUES (?, ?, ?, ?, ?, ?, 0, 0, 0, ?, ?, ?, ?)`, [m.id, key, who.name, String(body.device || '').slice(0, 80), now, now, inClass ? 1 : 0, inClass ? 0 : 1, who.studentId, who.guestId || null]);
    await db.run('UPDATE attendance SET last_hidden = ?, last_net = ?, last_vpn = ? WHERE meeting_id = ? AND name_key = ?', [vis ? 0 : 1, net, vpn, m.id, key]);
  } else {
    const d = now - Number(row.last_seen);
    // пауза после ухода страницы в фон (на телефоне ученик переключился в приложение Meet — браузер засыпает)
    // и возвращение в течение 20 минут — смотрел урок в Meet: засчитываем. Закрыл и не вернулся — нет
    // «Отошёл» (нажал сам) — так же: телефон мог уснуть, но ученик предупредил; вернулся в течение 20 минут — время засчитано
    const away = d > GAP_MS && (Number(row.last_hidden) === 1 || Number(row.away_at) > 0) && d <= HIDDEN_MS;
    const add = d > 0 && (d <= GAP_MS || away) ? d : 0;
    // в обязательной части (до практики) — отдельно: онлайн-присутствие считается по ней
    const pAt = Number(m.practice_at || 0);
    const main = !pAt ? add : Math.max(0, Math.min(add, pAt - Number(row.last_seen)));
    // выключил VPN и оказался в сети класса: сигналы через VPN были из класса. Окно про VPN обещает «отметка поправится сама», а журнал считал большинство (02.01)
    const wasVpn = inClass && Number(row.last_vpn) === 1 ? Number(row.online_beats) : 0;
    await db.run(`UPDATE attendance SET last_seen = ?, online_ms = online_ms + ?, main_ms = main_ms + ?, visible_ms = visible_ms + ?, gaps = gaps + ?,
      class_beats = class_beats + ?, online_beats = online_beats + ?, student_id = COALESCE(student_id, ?), last_hidden = ?, last_net = ?, last_vpn = ? WHERE meeting_id = ? AND name_key = ?`,
    [Math.max(now, Number(row.last_seen)), add, main, vis && !away ? add : 0, d > GAP_MS && !away ? 1 : 0, (inClass ? 1 : 0) + wasVpn, (inClass ? 0 : 1) - wasVpn, who.studentId, vis ? 0 : 1, net, vpn, m.id, row.name_key]);
  }
  // ученику: отметился ли «в классе» и не идёт ли вторая отметка (тогда страница попросит код с экрана ещё раз)
  const checkedIn = !!row?.checkin_at, check2 = Number(m.check2_at || 0) > 0;
  // не в Wi-Fi класса и не отмечен — предложить подтвердить «в классе» местоположением (если место класса известно; ученику-онлайн — не надо)
  const askPlace = !inClass && !checkedIn && !who.guestId && who.mode === 'class' && !!placeOf(m); // онлайн и гибрид не спрашиваем: гибрид отмечается по факту (сеть класса или QR = очно)
  return { tracking: true, next: BEAT_MS, place: inClass || checkedIn ? 'class' : 'online', name: who.name, guest: !!who.guestId, checkedIn, needCheck2: check2 && checkedIn && !row?.check2_at, vpn: !!vpn && who.mode === 'class', askPlace }; // и про VPN: онлайн и гибрид не просим его выключать, чтобы попасть «в класс»
}

// «Не смогу быть на уроке» — заранее, по ссылке группы; причина — одной строкой
// forAt — на какое занятие (кабинет: ближайшее по расписанию). Причина относится к дню, а не к уроку: урок могли вести два занятия, а в этот
// день учитель мог доводить прошлый урок (27.12). Со страницы урока: идёт — на сегодня, иначе ближайшее занятие, если на нём этот урок
export async function excuse(code, body, ip, now = Date.now(), forAt = 0) {
  const { db, room } = await roomOf(code);
  if (!room.group_id) throw new HttpError(400, 'Эта ссылка без группы');
  const who = await studentOf(room, body, ip);
  if (who.guestId) throw new HttpError(400, 'Отпроситься может только ученик группы');
  const r = String(body.reason || '').replace(/\s+/g, ' ').trim().slice(0, 200);
  if (r.length < 3) throw new HttpError(400, r ? 'Причина слишком короткая: напишите подробнее' : 'Напишите причину', { field: 'reason' });
  if (!forAt) {
    const [{ plan }, { program }] = await Promise.all([import('./sessions.js'), import('./program.js')]);
    const g = await groups.get(room.group_id), live = await openMeeting(db, room.code, now), [s] = live ? [] : await plan(g, await program(g.id, now), now);
    forAt = live ? Number(live.started_at) : s && s.lessonId === room.lesson_id ? s.at : 0;
  }
  const key = forAt && who.studentId ? `${who.key}@${forAt}` : who.key;
  // повторно — новая причина вместо старой (строки не удаляются)
  await db.run(`INSERT INTO attendance_excuses (room_code, name_key, full_name, reason, created_at, student_id, for_at) VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT (room_code, name_key) DO UPDATE SET full_name = EXCLUDED.full_name, reason = EXCLUDED.reason, created_at = EXCLUDED.created_at, student_id = EXCLUDED.student_id, for_at = EXCLUDED.for_at`,
  [room.code, key, who.name, r, now, who.studentId, forAt || null]);
  return { ok: true, name: who.name };
}

// «Не вы?» — отвязать это устройство от ученика (следующий вход — снова по коду)
export async function forgetDevice(code, device) {
  const { room } = await roomOf(code);
  if (trials.isTrial(room)) await trials.forget(room, device);
  if (room.group_id) {
    const g = await groups.find(room.group_id, { cached: true });
    await groups.unbind(g, device);
    if (g?.jointWith) await groups.unbind(await groups.find(g.jointWith, { cached: true }), device); // ученик группы-партнёра (27.12)
  }
  // и гость этого устройства (24.12: до этого «не вы?» у гостя снова узнавал его гостем). Строка гостя остаётся, устройство помечено
  if (room.group_id && device) await (await getDb()).run("UPDATE lesson_guests SET device = 'forgot:' || device WHERE group_id = ? AND device = ? AND student_id IS NULL", [room.group_id, String(device).slice(0, 80)]);
  return { ok: true };
}

// ───────── Итоги
// Статус ученика на занятии (считается при показе — пороги из настроек можно менять без пересчёта базы).
// mode — формат обучения ученика (class / online / hybrid): онлайн у очного — «онлайн вместо очного»; у гибрида онлайн — обычное дело.
export function statusOf(row, meeting, excuseRow, now = Date.now(), mode = 'class', cfg = settings.DEFAULTS, ctx = {}) {
  const m = meeting.active ? meeting : effective(meeting, now);
  // начало урока: более позднее из «начала пары по расписанию» и «начала трансляции» (начали трансляцию позже — раньше неё никто не опоздал)
  const start = Math.max(ctx.ref ?? 0, Number(m.started_at));
  const lateMs = cfg.lateMin * 60_000;
  const evidence = [], flags = [];
  // ручная отметка (исключения: «в классе без устройства», разбор спорного) — сильнее автоматической
  if (ctx.mark && ctx.mark.status !== 'auto') {
    const st = ctx.mark.status;
    evidence.push('отмечено вручную ' + hhmm(Number(ctx.mark.at)) + (ctx.mark.reason ? ': «' + ctx.mark.reason + '»' : ''));
    if (st === 'absent' || st === 'excused') return { status: st, reason: ctx.mark.reason || null, manual: true, evidence, flags };
    const place = st === 'online' ? 'online' : 'class';
    return { status: 'present', place, manual: true, minutes: row ? Math.round(Number(row.online_ms) / 60_000) : 0, instead: place === 'online' && mode === 'class', watched: null, late: false, lateMin: 0, left: false, gaps: 0, qr: !!row?.checkin_at, evidence, flags, reason: ctx.mark.reason || null };
  }
  if (!row) {
    if (excuseRow) evidence.push('отпросился заранее: «' + excuseRow.reason + '»');
    return { status: excuseRow ? 'excused' : 'absent', reason: excuseRow?.reason || null, evidence, flags };
  }
  // в классе: отметился QR или кодом класса — или «я здесь» шли из той же сети, что пульт преподавателя
  const checked = !!row.checkin_at;
  const place = checked || Number(row.class_beats) >= Number(row.online_beats) ? 'class' : 'online';
  if (checked) {
    const net = row.checkin_net || '', teacherNets = ctx.nets || [];
    const sameNet = net && teacherNets.includes(net);
    if (row.checkin_way === 'geo') evidence.push('местоположение ' + hhmm(Number(row.checkin_at)) + (row.geo_m !== null && row.geo_m !== undefined ? `, ~${row.geo_m} м от ноутбука преподавателя` : ''));
    else {
      evidence.push((row.checkin_way === 'code' ? 'код класса ' : 'QR ') + hhmm(Number(row.checkin_at)) + (sameNet ? ', сеть класса' : net && teacherNets.length ? ', другая сеть' : ''));
      if (net && teacherNets.length && !sameNet) flags.push('net'); // отметился «в классе», но не из сети класса — возможно, код переслали
    }
  } else if (place === 'class') evidence.push('сеть класса, без кода');
  if (Number(row.last_vpn) === 1) evidence.push('через VPN');
  else if (!checked && place === 'online' && row.geo_m !== null && row.geo_m !== undefined) evidence.push(`местоположение: ~${row.geo_m} м от класса`);
  const minutes = Math.round(Number(row.online_ms) / 60_000);
  const arrived = checked ? Math.min(Number(row.checkin_at), Number(row.first_seen)) : Number(row.first_seen);
  const late = arrived - start > lateMs;
  // «ушёл раньше»: онлайн — страница закрыта задолго до конца; в классе — не отметился во второй раз
  const pAt = Number(m.practice_at || 0); // конец обязательной части занятия (0 — вся пара обязательная)
  const mainDur = pAt ? Math.max(60_000, pAt - Number(m.started_at) - Number(m.paused_ms || 0)) : 0;
  const check2 = Number(ctx.check2 || 0);
  // в классе ушёл раньше: не отметился во второй раз — или (у урока есть тест) не начал тест урока на занятии
  // и последний раз был на связи больше чем за 20 минут до конца. С 28.12 тест проходят дома, перед домашним заданием: по нему
  // не судим (иначе один прошёл его в классе, и остальные «ушли раньше»), прежние занятия считаются как раньше
  const byTest = Number(m.started_at) < TEST_HOME_SINCE && place === 'class' && !check2 && ctx.hasTest && !m.live && !ctx.tookTest && m.end - Number(row.last_seen) > 20 * 60_000;
  const leftClass = (checked && check2 > 0 && !row.check2_at && arrived < check2) || byTest;
  // онлайн ушёл раньше — только если ушёл до конца обязательной части (после «Отпустить на практику» можно отключаться)
  const left = leftClass || (place === 'online' && (pAt ? pAt - Number(row.last_seen) > lateMs : !m.live && m.end - Number(row.last_seen) > lateMs));
  if (row.check2_at) evidence.push('вторая отметка ' + hhmm(Number(row.check2_at)));
  else if (leftClass && check2) evidence.push('во второй раз не отметился (' + hhmm(check2) + ')');
  else if (byTest) evidence.push('тест урока на занятии не начал, на связи до ' + hhmm(Number(row.last_seen)));
  if (ctx.tookTest && place === 'class') evidence.push('тест урока на занятии ' + hhmm(ctx.tookTest));
  // онлайн: доля обязательной части (до «Отпустить на практику» / слайда «Сам»); практика — необязательна
  const share = pAt ? Number(row.main_ms || 0) / mainDur : Number(row.online_ms) / m.active;
  const watched = Number(row.online_ms) ? Math.round((Number(row.visible_ms) / Number(row.online_ms)) * 100) : null;
  if (minutes && pAt) {
    const mm = Math.round(Number(row.main_ms || 0) / 60_000), pm = Math.max(0, minutes - mm);
    evidence.push(`объяснение: ${mm} из ${Math.round(mainDur / 60_000)} мин` + (pm ? `, практика ${pm} мин (необязательно)` : '') + (watched !== null ? `, на экране ${watched}% времени` : ''));
  } else if (minutes) evidence.push(`страница урока открыта ${minutes} мин` + (watched !== null ? `, на экране ${watched}% времени` : ''));
  if (late) evidence.push(`пришёл ${hhmm(arrived)}, пара с ${hhmm(start)}`);
  const awayMin = Math.round((Number(row.away_ms || 0) + (Number(row.away_at) > 0 ? Math.max(0, Number(row.last_seen) - Number(row.away_at)) : 0)) / 60_000);
  if (Number(row.away_n) > 0 || Number(row.away_at) > 0) evidence.push(`перерыв ${Math.max(1, Number(row.away_n) + (Number(row.away_at) > 0 ? 1 : 0))} раз, ${awayMin} мин`);
  const status = place === 'class' || share * 100 >= cfg.presentPercent ? 'present' : 'partial';
  return {
    status, place, minutes, instead: place === 'online' && mode === 'class', watched,
    late, lateMin: late ? Math.round((arrived - start) / 60_000) : 0, left, leftClass, gaps: Number(row.gaps),
    firstSeen: Number(row.first_seen), lastSeen: Number(row.last_seen), qr: checked, way: row.checkin_way || (checked ? 'qr' : null), vpn: Number(row.last_vpn) === 1, evidence, flags,
  };
}

// Несколько занятий — двумя запросами (все строки посещаемости и все «отпросился» сразу)
// Обмен с CRM (crm.js): занятия, закончившиеся после since, — тот же расчёт, что на странице урока; идущие не отдаём
export async function meetingsEndedSince(since, now = Date.now()) {
  const db = await getDb();
  const ms = await db.all('SELECT * FROM class_meetings WHERE COALESCE(ended_at, last_teacher_at) > ? ORDER BY started_at', [since]);
  const byGroup = new Map();
  await Promise.all([...new Set(ms.flatMap((m) => [m.group_id, m.joint_group]).filter(Boolean))].map(async (gid) => byGroup.set(gid, await groups.find(gid, { withArchived: true }))));
  return (await meetingsView(db, ms, (gid) => byGroup.get(gid) || null, now)).filter((m) => !m.live && m.endedAt > since);
}

// only — глазами одной группы (совместное занятие, 25.12): её ученики; без него — ученики группы занятия и группы-партнёра
async function meetingsView(db, meetings, groupOf, now, only = null) {
  if (!meetings.length) return [];
  const cfg = await settings.attendance();
  const ids = meetings.map((m) => m.id), rooms = [...new Set(meetings.map((m) => m.room_code))];
  const rows = await db.all(`SELECT * FROM attendance WHERE meeting_id IN (${ids.map(() => '?').join(', ')})`, ids);
  // «не смогу быть»: по дню занятия группы (for_at), старые записи — по ссылке урока
  const gids = [...new Set(meetings.flatMap((m) => [m.group_id, m.joint_group]).filter(Boolean))], day = (t) => fmtOf('en-CA', {}).format(new Date(Number(t)));
  const excuses = await db.all(`SELECT e.*, r.group_id FROM attendance_excuses e LEFT JOIN live_rooms r ON r.code = e.room_code
    WHERE e.room_code IN (${rooms.map(() => '?').join(', ')})${gids.length ? ` OR (e.for_at IS NOT NULL AND r.group_id IN (${gids.map(() => '?').join(', ')}))` : ''}`, [...rooms, ...gids]);
  const marks = await db.all(`SELECT * FROM attendance_marks WHERE meeting_id IN (${ids.map(() => '?').join(', ')}) ORDER BY at`, ids);
  // гости: контакт (по желанию гостя) — для преподавателя
  const gIds = [...new Set(rows.filter((r) => r.guest_id).map((r) => r.guest_id))];
  const gInfo = new Map(gIds.length ? (await db.all(`SELECT id, contact FROM lesson_guests WHERE id IN (${gIds.map(() => '?').join(', ')})`, gIds)).map((x) => [x.id, x]) : []);
  const trusted = [...(await classNets(db, now))];
  // тест урока, начатый на занятии (до конца + 15 минут), — ученик был до конца
  const withTest = new Set(quizLessons().map((l) => l.id));
  const lessonIds = [...new Set(meetings.map((x) => x.lesson_id))];
  const sids = [...new Set([...gids.flatMap((id) => { const g = groupOf(id); return g ? [...g.students, ...(g.movedOut || [])].map((s) => s.id) : []; }), ...rows.map((r) => r.student_id).filter(Boolean)])];
  const tries = await db.all(`SELECT student_id, lesson_id, created_at FROM quiz_attempts WHERE student_id IS NOT NULL AND lesson_id IN (${lessonIds.map(() => '?').join(', ')}) AND created_at >= ? AND student_id IN (${sids.map(() => '?').join(', ') || "''"})`,
    [...lessonIds, Math.min(...meetings.map((x) => Number(x.started_at))), ...sids]);
  const triesBy = Map.groupBy(tries, (t) => t.student_id + '|' + t.lesson_id), rowsBy = Map.groupBy(rows, (r) => r.meeting_id), marksBy = Map.groupBy(marks, (x) => x.meeting_id);
  // отмены и переносы групп: опоздание считаем от перенесённого времени (27.12)
  const moved = new Map(await Promise.all([...new Set(meetings.map((x) => only || x.group_id))].map(async (gid) => { const g = groupOf(gid); return [gid, g ? await changesOf(g) : []]; })));
  return meetings.map((raw) => {
    const m = effective(raw, now);
    const own = groupOf(only || m.group_id);
    const mate = !only && m.joint_group ? groupOf(m.joint_group) : null;
    const group = own && mate && mate.id !== own.id ? { ...own, students: [...own.students, ...mate.students], movedOut: [...(own.movedOut || []), ...(mate.movedOut || [])] } : own;
    // ученик, которого вписали в группу после занятия, на нём не «не был» — его тогда ещё не было в списке
    const end0 = m.live ? now : Number(m.end || m.ended_at || m.last_teacher_at || m.started_at);
    const start0 = Number(m.started_at);
    const all = rowsBy.get(m.id) || [];
    const mine = all.filter((r) => !r.guest_id);
    // строка без ученика (вписал фамилию и имя) → ученик из списка: те же два слова, другой порядок, опечатка в букву (16.11)
    const pool = group ? [...group.students, ...(group.movedOut || [])] : [];
    const sidOf = (r) => r.student_id || groups.matchName(pool, r.full_name)?.id || null;
    // …но если он на занятии был (вписал фамилию и имя до анкеты — переходный режим), занятие — его (15.11: «присутствие —»)
    const was = (s) => mine.some((r) => sidOf(r) === s.id);
    const cur = (group ? group.students : []).filter((s) => (!(s.joinedAt || s.createdAt) || (s.joinedAt || s.createdAt) <= end0) && !(s.away || []).some(([a, b]) => a < end0 && b > start0) || was(s));
    // ученики, которые были в группе на этом занятии, а потом перешли (объединение групп)
    const gone = (group && group.movedOut ? group.movedOut : []).filter((s) => s.since <= end0 && s.movedAt > start0 && !cur.some((c) => c.id === s.id) && (!(s.away || []).some(([a, b]) => a < end0 && b > start0) || was(s))); // и не был заморожен в тот день
    const list = [...cur, ...gone.filter((s, i, a) => a.findIndex((x) => x.id === s.id) === i)];
    const guests = all.filter((r) => r.guest_id).map((r) => ({ name: r.full_name, guestId: r.guest_id, contact: gInfo.get(r.guest_id)?.contact || null, minutes: Math.round(Number(r.online_ms) / 60_000), place: Number(r.class_beats) >= Number(r.online_beats) ? 'class' : 'online', firstSeen: Number(r.first_seen) }));
    const ex = excuses.filter((e) => (e.for_at ? [m.group_id, m.joint_group].includes(e.group_id) && day(e.for_at) === day(m.started_at) : e.room_code === m.room_code));
    const ids2 = new Set(list.map((s) => s.id));
    const pick = (arr, s) => arr.find((r) => r.student_id === s.id) || arr.find((r) => !r.student_id && sidOf(r) === s.id);
    const people = [
      ...list.map((s) => ({ name: s.fullName, key: s.key, studentId: s.id, mode: s.mode, inRoster: true, row: pick(mine, s), ex: pick(ex, s) })),
      // ученик другой группы совместного занятия (строка с его записью) — в журнале своей группы, не здесь
      ...mine.filter((r) => !ids2.has(sidOf(r)) && !(m.joint_group && r.student_id))
        // не из списка группы (список пуст или ученик написал имя сам): очно он учится или онлайн — неизвестно, «онлайн вместо очного» не пишем
        .map((r) => ({ name: r.full_name, key: r.name_key, studentId: null, mode: null, inRoster: false, row: r, ex: null })),
    ];
    const ref = scheduledStart(group ? group.schedule : null, Number(m.started_at), moved.get(only || m.group_id));
    // забыли «Закончить урок» (27.12): ноутбук открыт ещё часы, и онлайн-ученики становились «ушёл раньше». Присутствие считаем
    // по длине пары (90 минут), если трансляция шла дольше двух часов
    const cap = Math.max(ref ?? 0, start0) + Number(m.paused_ms || 0) + 90 * 60_000;
    const mj = m.end > cap + 30 * 60_000 ? { ...m, end: cap, active: Math.max(60_000, cap - start0 - Number(m.paused_ms || 0)) } : m;
    const ctx0 = { nets: [...new Set([...nets(m), ...trusted])], ref: ref ?? undefined, check2: Number(m.check2_at || 0), hasTest: withTest.has(m.lesson_id) };
    const testAt = (sid) => { const t = (triesBy.get(sid + '|' + m.lesson_id) || []).find((x) => Number(x.created_at) >= Number(m.started_at) && Number(x.created_at) <= m.end + 15 * 60_000); return t ? Number(t.created_at) : 0; };
    const markOf = (sid) => (sid ? (marksBy.get(m.id) || []).filter((x) => x.student_id === sid).pop() || null : null);
    // тест на занятии проводили, если его начала хотя бы треть учеников, бывших в классе; иначе по тесту «ушёл раньше» не судим
    const inClassIds = people.filter((p) => p.row && (p.row.checkin_at || Number(p.row.class_beats) >= Number(p.row.online_beats))).map((p) => p.studentId).filter(Boolean);
    const testRun = inClassIds.length > 0 && inClassIds.filter((sid) => testAt(sid)).length / inClassIds.length >= 0.3;
    const students = people.map(({ row, ex: e, ...p }) => ({ ...p, ...(!p.studentId && row?.student_id ? { known: true } : {}), ...statusOf(row, mj, e, now, p.mode, cfg, { ...ctx0, hasTest: ctx0.hasTest && testRun, mark: markOf(p.studentId), tookTest: testAt(p.studentId) }) })).sort((a, b) => a.name.localeCompare(b.name, 'ru'));
    const count = (f) => students.filter(f).length;
    // 14.11: ноутбук преподавателя вышел в интернет не через Wi-Fi класса (VPN, мобильный интернет) — и весь класс «онлайн».
    // Трое и больше «онлайн» из одной сети, которой нет у пульта, — почти наверняка Wi-Fi класса: предложить признать его
    const odd = new Map();
    // (и когда VPN выключили посреди урока: сеть уже у пульта, но ранние отметки учеников остались «онлайн»)
    for (const r of mine) if (r.last_net && !r.checkin_at && Number(r.online_beats) > Number(r.class_beats)) odd.set(r.last_net, (odd.get(r.last_net) || 0) + 1);
    const [hintNet, hintN] = [...odd].sort((a, b) => b[1] - a[1])[0] || [];
    const wifiHint = hintN >= 3 ? { net: hintNet, count: hintN } : null;
    return {
      id: m.id, lessonId: m.lesson_id, wifiHint, placeKnown: !!placeOf(m), groupId: m.group_id, startedAt: Number(m.started_at), endedAt: m.live ? null : m.end,
      endReason: m.live ? null : m.end_reason === 'stop' ? 'stop' : 'idle', // «Завершить трансляцию» — или пульт замолчал
      scheduledAt: ref, check2At: Number(m.check2_at || 0) || null, practiceAt: Number(m.practice_at || 0) || null, disputed: students.filter((x) => x.flags?.length && !x.manual).length, guests,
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

// Преподаватель: «Да, это Wi-Fi класса» — сеть учеников занятия признать сетью класса: их сигналы из неё — «в классе»
// (задним числом на этом занятии и дальше), сеть — в «Wi-Fi класса» как подтверждённая
export async function confirmClassNet(meetingId, net, now = Date.now()) {
  const db = await getDb();
  const m = await db.get('SELECT * FROM class_meetings WHERE id = ?', [String(meetingId || '')]);
  if (!m) throw new HttpError(404, 'Занятие не найдено');
  const n = String(net || '');
  const used = n && await db.get('SELECT COUNT(*) AS c FROM attendance WHERE meeting_id = ? AND last_net = ?', [m.id, n]);
  if (!used || !Number(used.c)) throw new HttpError(400, 'С этой сети на занятии никто не отмечался');
  await db.run('UPDATE attendance SET class_beats = class_beats + online_beats, online_beats = 0 WHERE meeting_id = ? AND last_net = ? AND checkin_at IS NULL', [m.id, n]);
  const list = nets(m);
  if (!list.includes(n)) await db.run('UPDATE class_meetings SET teacher_ips = ? WHERE id = ?', [JSON.stringify([...list, n].slice(-6)), m.id]);
  await learnNet(db, n, now);
  await db.run("UPDATE class_networks SET status = 'yes' WHERE net = ?", [n]);
  trustedCache.at = 0;
  return { ok: true, moved: Number(used.c) };
}

// Ученик на идущем занятии (для вопросов — questions.js): кто он и какое занятие
export async function studentOn(code, body, ip, now = Date.now()) {
  const { db, room } = await roomOf(code);
  if (!room.group_id) throw new HttpError(400, 'Эта ссылка без группы');
  const m = await openMeeting(db, room.code, now);
  if (!m) throw new HttpError(409, 'Урок сейчас не идёт');
  const who = await studentOf(room, body, ip);
  if (who.guestId) await guestIn(db, m.id, who);
  return { db, room, m, who };
}

// ───────── Гость на занятии (24.12): урок открыт гостю, если он был в сети класса или учитель впустил (тогда у него есть строка посещаемости)
async function guestIn(db, meetingId, who) {
  if (!(await rowOf(db, meetingId, who))) throw new HttpError(403, 'Гостю урок открывается в Wi-Fi класса или когда учитель впустит', { reason: 'guest-locked' });
}
// для теста урока (lesson.js start): это устройство гостя группы — тест проходит, но попытка не входит в статистику
export const guestByDevice = (groupId, device) => (device ? guestOf(groupId, device) : null);
// для голосования и батла (polls.js, classbattle.js): это устройство гостя, который сейчас на занятии. Его ответ принимается, но не записывается
export async function guestHere(db, meetingId, device) {
  const dev = String(device || '').slice(0, 80);
  return !!dev && !!(await db.get('SELECT 1 AS x FROM attendance WHERE meeting_id = ? AND device = ? AND guest_id IS NOT NULL', [meetingId, dev]));
}
// Гость не в сети класса: «Попросить учителя впустить». Повторная просьба после «не впустил» снова ждёт ответа
export async function knock(code, body, ip, now = Date.now()) {
  const { db, room } = await roomOf(code);
  if (!room.group_id) throw new HttpError(400, 'Эта ссылка без группы');
  const m = await openMeeting(db, room.code, now);
  if (!m) throw new HttpError(409, 'Урок сейчас не идёт');
  const who = await studentOf(room, body, ip);
  if (!who.guestId) throw new HttpError(400, 'Просить впустить нужно только гостю');
  await db.run(`INSERT INTO guest_knocks (meeting_id, guest_id, name, asked_at, answer) VALUES (?, ?, ?, ?, NULL)
    ON CONFLICT (meeting_id, guest_id) DO UPDATE SET name = excluded.name, asked_at = excluded.asked_at, answer = CASE WHEN guest_knocks.answer = 'let' THEN 'let' ELSE NULL END`,
  [m.id, who.guestId, who.name, now]);
  return { asked: 'wait' };
}
// учитель: кто из гостей ждёт (для очереди вопросов на экране урока, questions.list)
export const knocks = (db, meetingId) => db.all('SELECT guest_id, name, asked_at FROM guest_knocks WHERE meeting_id = ? AND answer IS NULL ORDER BY asked_at', [meetingId]);
// учитель: «Впустить» или «Нет»
export async function letGuest(code, { guestId, let: yes }, now = Date.now()) {
  const { db, room } = await roomOf(code);
  const m = await openMeeting(db, room.code, now);
  if (!m) throw new HttpError(409, 'Урок сейчас не идёт');
  const r = await db.run('UPDATE guest_knocks SET answer = ? WHERE meeting_id = ? AND guest_id = ?', [yes === false ? 'no' : 'let', m.id, String(guestId || '')]);
  if (!r.changes) throw new HttpError(404, 'Такой просьбы нет');
  return { ok: true };
}
// Идущее занятие по ссылке (для преподавателя)
export async function openMeetingOf(code, now = Date.now()) {
  const { db, room } = await roomOf(code);
  return { db, room, m: await openMeeting(db, room.code, now) };
}

// Занятия урока для группы (свежие сверху) — для страницы урока
export async function lessonMeetings(lessonId, groupId, now = Date.now()) {
  const db = await getDb();
  const group = groupId ? await groups.find(groupId) : null;
  const ids = [lessonId, ...(lessonId.startsWith('git/') ? ['html/' + (13 + Number(lessonId.slice(4)))] : [])];
  const ms = (await db.all(`SELECT * FROM class_meetings WHERE lesson_id IN (${ids.map(() => '?').join(', ')})${groupId ? ' AND (group_id = ? OR joint_group = ?)' : ''} ORDER BY started_at DESC LIMIT 10`,
    groupId ? [...ids, groupId, groupId] : ids)).filter((m) => scope.allowed(m.group_id) || scope.allowed(m.joint_group)); // учителю — только свои группы
  const others = new Map();
  for (const gid of new Set(ms.flatMap((m) => [m.group_id, m.joint_group]).filter(Boolean))) if (!group || gid !== group.id) others.set(gid, await groups.find(gid));
  // страница урока группы: совместное занятие — в списке только её ученики (её глазами); без группы — ученики обеих
  return meetingsView(db, ms, (gid) => (group && gid === group.id ? group : others.get(gid)), now, group?.id);
}

// Одно занятие целиком: у совместного — ученики обеих групп (второй экран учителя)
export async function meetingView(m, now = Date.now()) {
  const gs = new Map();
  for (const id of [m.group_id, m.joint_group].filter(Boolean)) gs.set(id, await groups.find(id));
  return (await meetingsView(await getDb(), [m], (id) => gs.get(id) || null, now))[0];
}

// Итог по клеткам занятий, от старых к новым: сколько был, пропуски подряд (по последним занятиям) и процент
export function tally(cells) {
  const p = { present: 0, partial: 0, excused: 0, absent: 0, streak: 0 };
  for (const c of cells) { p[c.status]++; p.streak = c.status === 'absent' ? p.streak + 1 : 0; }
  const counted = p.present + p.partial + p.absent; // «отпросился» не портит посещаемость
  return { ...p, percent: counted ? Math.round(((p.present + p.partial * 0.5) / counted) * 100) : null };
}
// Отметка ученика за урок, если занятий по нему было несколько (27.12): показ на пару минут не занятие, из остальных — лучшая
// (был на первом, не пришёл на продолжение: на уроке был). list: [{ live, minutes, cell }]
const RANK = ['present', 'partial', 'excused', 'absent'];
export const isLesson = (m) => m.live || m.minutes >= LESSON_MIN;
export const bestCell = (list) => {
  const best = (l) => l.filter((m) => m.cell).map((m) => m.cell).sort((a, b) => RANK.indexOf(a.status) - RANK.indexOf(b.status))[0] || null;
  const short = best(list); // был только короткий показ: кто пришёл, тот был, а «не был» по нему не ставим
  return best(list.filter(isLesson)) || (short && short.status !== 'absent' ? short : null);
};

// Журнал группы: занятия по датам и посещаемость каждого
// трансляция короче — не урок (как STOP_MIN в program.js: урок проведён — от 15 минут): в посещаемость не идёт
export const LESSON_MIN = 15;
export async function groupAttendance(group, now = Date.now()) {
  const db = await getDb();
  const ms = await db.all('SELECT * FROM class_meetings WHERE group_id = ? OR joint_group = ? ORDER BY started_at', [group.id, group.id]);
  const meetings = await meetingsView(db, ms, () => group, now, group.id);
  // по ученику: сколько занятий был / частично / отпросился / не был
  const per = new Map(); // ученик → его клетки по порядку
  const keyOf = (s) => (s.studentId ? 's:' + s.studentId : 'n:' + s.key);
  // 21.11 («Нужно внимание: 73 из 94»): трансляция короче LESSON_MIN (проверка дома, сначала открыли не тот урок) — не занятие:
  // пропуск всей группе не ставим. Идущее занятие в итоги не идёт — ещё не все пришли
  for (const m of meetings) for (const s of m.live || m.minutes < LESSON_MIN ? [] : m.students) {
    per.set(keyOf(s), [...(per.get(keyOf(s)) || []), s]);
  }
  // пары по расписанию без трансляции за 4 недели (не раньше, чем группа появилась): «нет данных», а не «не был»
  const from = Math.max(now - 28 * 24 * 3600_000, Number(group.createdAt || 0), Number(group.startsAt || 0));
  const hol = await settings.holidays(); // каникулы (26.12): пары не было — и «нет данных» не пишем
  const ch = await changesOf(group), to = now - 90 * 60_000; // отменённого не было, перенесённое ждали в новое время (27.12)
  const nodata = scheduledSlots(group.schedule, from, to).filter((t) => !settings.isOff(hol, t) && !ch.some((c) => c.slot === t))
    .concat(ch.filter((c) => c.kind === 'move' && c.to >= from && c.to < to).map((c) => c.to)).sort((a, b) => a - b)
    .filter((t) => !meetings.some((m) => Math.abs(m.startedAt - t) <= 90 * 60_000 || (m.scheduledAt && m.scheduledAt === t)))
    .map((t) => ({ id: 'nodata:' + t, nodata: true, startedAt: t }));
  return {
    nodata,
    meetings: meetings.map((m) => ({ id: m.id, lessonId: m.lessonId, startedAt: m.startedAt, endedAt: m.endedAt, endReason: m.endReason, scheduledAt: m.scheduledAt, live: m.live, minutes: m.minutes, disputed: m.disputed, cells: Object.fromEntries(m.students.map((s) => [keyOf(s), { ...(s.known ? { known: true } : {}), status: s.status, place: s.place || null, minutes: s.minutes ?? null, late: !!s.late, lateMin: s.lateMin || 0, instead: !!s.instead, reason: s.reason || null, left: !!s.left, manual: !!s.manual, flags: s.flags || [], evidence: s.evidence || [], way: s.way || null }])) })),
    perStudent: Object.fromEntries([...per].map(([k, cells]) => [k, tally(cells)])),
  };
}

// Для экрана преподавателя: QR со ссылкой отметки (код на 30 секунд) и сколько уже отметились.
// base — адрес сайта (https://…). Занятие должно идти: трансляция по ссылке группы.
export async function checkinQr(code, base, now = Date.now()) {
  const { db, room } = await roomOf(code);
  if (!room.group_id) throw new HttpError(400, 'Отметка по QR — для ссылки группы');
  const m = await openMeeting(db, room.code, now);
  if (!m) throw new HttpError(409, 'Сначала начните трансляцию урока для группы — «Начать трансляцию» в презентации');
  const step = Math.floor(now / QR_STEP_MS);
  const url = `${base}/att/?c=${room.code}&t=${qrToken(room.code, step)}`;
  const q = qrcode(0, 'M');
  q.addData(url);
  q.make();
  const g = await groups.find(room.group_id, { cached: true });
  const second = Number(m.check2_at || 0) > 0;
  const checked = Number((await db.get(`SELECT COUNT(*) AS n FROM attendance WHERE meeting_id = ? AND guest_id IS NULL AND ${second ? 'check2_at' : 'checkin_at'} IS NOT NULL`, [m.id])).n);
  // вторая отметка: ждём всех, кто в классе, — и отмеченных Wi-Fi (27.12: считали только отметившихся QR, экран показывал «0 из 0»)
  const expected = second
    ? Number((await db.get('SELECT COUNT(*) AS n FROM attendance WHERE meeting_id = ? AND guest_id IS NULL AND (checkin_at IS NOT NULL OR class_beats >= online_beats)', [m.id])).n)
    : g ? (await groups.withMate(g)).students.filter((s) => s.mode !== 'online').length : 0; // гибрид может прийти в класс
  return { url, svg: q.createSvgTag({ cellSize: 8, margin: 4, scalable: true }), classCode: classCode(room.code, step), refreshIn: (step + 1) * QR_STEP_MS - now, checked, expected, second, group: g?.title || '' };
}

// Конец обязательной части: «Отпустить на практику» на пульте (или слайд «Сам» — см. pace.log). Дальше онлайн может отключиться
export async function practiceStart(code, now = Date.now()) {
  const { db, room } = await roomOf(code);
  const m = await openMeeting(db, room.code, now);
  if (m && !m.practice_at) await db.run('UPDATE class_meetings SET practice_at = ? WHERE id = ? AND practice_at IS NULL', [now, m.id]);
}

// «Вторая отметка» (середина пары): кто отметился в начале, но не во второй раз — «ушёл раньше»
export async function startCheck2(code, now = Date.now()) {
  const { db, room } = await roomOf(code);
  const m = await openMeeting(db, room.code, now);
  if (!m) throw new HttpError(409, 'Сначала начните трансляцию урока для группы — «Начать трансляцию» в презентации');
  if (now - Number(m.started_at) < 10 * 60_000) throw new HttpError(409, 'Вторая отметка — в середине пары, не раньше чем через 10 минут после начала');
  if (!m.check2_at) await db.run('UPDATE class_meetings SET check2_at = ? WHERE id = ?', [now, m.id]);
  return { ok: true, check2At: Number(m.check2_at || now) };
}

// Отметить «в классе» на идущем занятии (QR, код класса или местоположение) — одна строка ученика
async function markIn(db, m, who, dev, way, net, now) {
  // с одного телефона — один ученик за занятие (нельзя отметить друга)
  if (dev) {
    const other = await db.get('SELECT full_name FROM attendance WHERE meeting_id = ? AND checkin_device = ? AND NOT ((name_key = ? AND (student_id IS NULL OR student_id = ?)) OR (student_id IS NOT NULL AND student_id = ?))', [m.id, dev, who.key, who.studentId, who.studentId]);
    if (other) throw new HttpError(409, `С этого телефона уже отметился другой ученик: ${other.full_name}. Скажите преподавателю, он отметит вас сам.`, { field: 'device' });
  }
  const row = await rowOf(db, m.id, who);
  const second = Number(m.check2_at || 0) > 0 && now >= Number(m.check2_at); // идёт вторая отметка
  if (!row) {
    await db.run(`INSERT INTO attendance (meeting_id, name_key, full_name, device, first_seen, last_seen, online_ms, visible_ms, gaps, class_beats, online_beats, student_id, guest_id, checkin_at, checkin_device, checkin_way, checkin_net, check2_at)
      VALUES (?, ?, ?, ?, ?, ?, 0, 0, 0, 1, 0, ?, ?, ?, ?, ?, ?, ?)`, [m.id, await freeKey(db, m.id, who), who.name, dev, now, now, who.studentId, who.guestId || null, now, dev, way, net, second ? now : null]);
  } else if (!row.checkin_at) {
    await db.run('UPDATE attendance SET checkin_at = ?, checkin_device = ?, checkin_way = ?, checkin_net = ?, check2_at = COALESCE(check2_at, ?), student_id = COALESCE(student_id, ?) WHERE meeting_id = ? AND name_key = ?',
      [now, dev, way, net, second ? now : null, who.studentId, m.id, row.name_key]);
  } else if (second && !row.check2_at) {
    await db.run('UPDATE attendance SET check2_at = ? WHERE meeting_id = ? AND name_key = ?', [now, m.id, row.name_key]);
  }
  return { second, arrived: arrivedAt(row, now) };
}
// когда пришёл: как в журнале, по самому раннему следу, а не по последнему скану (02.01: повторный скан писал «с опозданием» вовремя пришедшему)
const arrivedAt = (row, now) => Math.min(Number(row?.checkin_at) || now, Number(row?.first_seen) || now);
async function checkedInReply(room, m, who, second, arrived) {
  const cfg = await settings.attendance();
  const g = await groups.find(room.group_id, { cached: true });
  const start = Math.max(scheduledStart(g?.schedule, Number(m.started_at), g ? await changesOf(g) : []) ?? 0, Number(m.started_at)); // учитель начал позже — не опоздание, как в журнале
  const late = !second && arrived - start > cfg.lateMin * 60_000;
  return { ok: true, name: who.name, second, lessonId: m.lesson_id, lessonUrl: `/${m.lesson_id}/?live=${room.code}`, late, lateMin: late ? Math.round((arrived - start) / 60_000) : 0 };
}

// Ученик отсканировал QR в классе: отмечен «в классе» на идущем занятии (независимо от сети телефона)
export async function checkin(code, body, ip, now = Date.now()) {
  const { db, room } = await roomOf(code);
  if (!room.group_id) throw new HttpError(400, 'Эта ссылка без группы');
  const dev = String(body.device || '').slice(0, 80);
  const way = body.cc !== undefined ? 'code' : 'qr';
  if (way === 'code') {
    // код класса вводят руками: неверные попытки ограничены (подобрать 4 цифры нельзя)
    // из Wi-Fi класса ошибается весь класс сразу: общий предел выше, у телефона те же 5 (27.12)
    const kDev = `cc:${room.code}:${dev || ip}`, kIp = `ccip:${netOf(ip)}`, perNet = (await classNets(db, now)).has(netOf(ip)) ? 200 : 30;
    if (await exhausted(kDev, 5, 10 * 60_000, now) || await exhausted(kIp, perNet, 10 * 60_000, now)) throw new HttpError(429, 'Слишком много неверных кодов. Подождите несколько минут или отсканируйте QR телефоном.', { field: 'cc' });
    if (!ccValid(room.code, String(body.cc).trim(), now)) {
      await limit(kDev, 5, 10 * 60_000, now); await limit(kIp, perNet, 10 * 60_000, now);
      throw new HttpError(400, 'Неверный код. Посмотрите на экран в классе — код меняется каждые 30 секунд.', { field: 'cc' });
    }
  }
  const m = await openMeeting(db, room.code, now);
  if (way === 'qr' && !qrValid(room.code, body.t, now)) {
    // «Назад» или обновление страницы после отметки (02.01): код уже старый, но ученик отмечен, ему это и отвечаем. Новой отметки старый код не даёт
    const me = m && await studentOf(room, { name: body.name, device: dev }, ip).catch(() => null), row = me && await rowOf(db, m.id, me);
    if (!row?.checkin_at || (Number(m.check2_at || 0) > 0 && !row.check2_at)) throw new HttpError(410, 'QR-код устарел — отсканируйте его ещё раз с экрана', { field: 'qr' });
    return checkedInReply(room, m, me, !!row.check2_at, arrivedAt(row, now));
  }
  if (!m) throw new HttpError(409, 'Занятие сейчас не идёт');
  const who = await studentOf(room, body, ip);
  const { second, arrived } = await markIn(db, m, who, dev, way, netOf(ip), now);
  return checkedInReply(room, m, who, second, arrived);
}

// Преподаватель: где класс на этом занятии (местоположение ноутбука). Держим самое точное за последние 30 минут
export async function setClassPlace(code, body, now = Date.now()) {
  const { db, room } = await roomOf(code);
  const m = await openMeeting(db, room.code, now);
  if (!m) return { ok: false, reason: 'no-meeting' };
  const p = pointOf(body);
  if (p.acc > 1000) return { ok: false, reason: 'imprecise' }; // слишком грубо — не точка класса
  const had = placeOf(m);
  if (had && had.acc <= p.acc && now - Number(had.at) < 30 * 60_000) return { ok: true, kept: true };
  await db.run('UPDATE class_meetings SET place = ? WHERE id = ?', [JSON.stringify({ ...p, at: now }), m.id]);
  return { ok: true };
}

// Ученик: «Я в классе» — местоположение телефона рядом с ноутбуком преподавателя → «в классе» (VPN на это не влияет)
export async function locate(code, body, ip, now = Date.now()) {
  const { db, room } = await roomOf(code);
  if (!room.group_id) throw new HttpError(400, 'Эта ссылка без группы');
  const m = await openMeeting(db, room.code, now);
  if (!m) throw new HttpError(409, 'Занятие сейчас не идёт');
  const place = placeOf(m);
  if (!place) throw new HttpError(409, 'Место класса пока неизвестно — попросите преподавателя или отсканируйте QR с экрана', { field: 'geo' });
  const p = pointOf(body);
  const who = await studentOf(room, body, ip);
  const dist = Math.round(distanceM(place, p));
  const inClass = nearClass(dist, p.acc, place.acc);
  if (!inClass) {
    const row = await rowOf(db, m.id, who);
    if (row) await db.run('UPDATE attendance SET geo_m = ? WHERE meeting_id = ? AND name_key = ?', [dist, m.id, row.name_key]);
    return { ok: true, inClass: false, distance: dist, accuracy: p.acc };
  }
  const { second, arrived } = await markIn(db, m, who, String(body.device || '').slice(0, 80), 'geo', netOf(ip), now);
  await db.run('UPDATE attendance SET geo_m = ? WHERE meeting_id = ? AND (name_key = ? OR (student_id IS NOT NULL AND student_id = ?))', [dist, m.id, who.key, who.studentId]);
  return { ...(await checkedInReply(room, m, who, second, arrived)), inClass: true, distance: dist };
}

// Ручная отметка — только исключения: ученик в классе без устройства, разбор спорного. status: class | online | absent | excused | auto
// by — кто ставит (сотрудник из сессии); was — что было у ученика до отметки: по исправлениям видно, где система ошибается (22.12)
export async function mark(meetingId, { studentId, status, reason }, now = Date.now(), by = null) {
  const db = await getDb();
  const m = await db.get('SELECT * FROM class_meetings WHERE id = ?', [String(meetingId)]);
  if (!m) throw new HttpError(404, 'Занятие не найдено');
  let g = await groups.find(m.group_id);
  // совместное занятие (25.12): ученик группы-партнёра — отметка в её журнале
  const has = (x) => !!x && [...x.students, ...(x.movedOut || [])].some((s) => s.id === studentId); // и перешедший потом в другую группу (27.12)
  if (m.joint_group && !has(g)) g = await groups.find(m.joint_group);
  if (!has(g)) throw new HttpError(404, 'Ученика нет в группе');
  if (!['class', 'online', 'absent', 'excused', 'auto'].includes(status)) throw new HttpError(400, 'Неизвестная отметка');
  const why = String(reason || '').replace(/\s+/g, ' ').trim().slice(0, 200);
  if (status !== 'auto' && why.length < 3) throw new HttpError(400, 'Напишите причину — например: «был в классе, сел телефон»', { field: 'reason' });
  const before = (await meetingsView(db, [m], () => g, now, g.id))[0]?.students.find((x) => x.studentId === studentId);
  const was = before ? (before.status === 'present' ? before.place || 'class' : before.status) + (before.manual ? ':manual' : '') : null;
  await db.run('INSERT INTO attendance_marks (meeting_id, student_id, status, reason, at, by_uid, by_name, by_role, was) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [m.id, studentId, status, why || null, now, by?.id || null, by?.name || null, by?.role || null, was]);
  return { ok: true };
}

// ───────── Попытка в режиме «сам» (свой вариант до ответа): сохраняем за учеником; гостей и неизвестные устройства — пропускаем
export async function selfAnswer(code, body, now = Date.now()) {
  const { db, room } = await roomOf(code);
  if (!room.group_id) return { ok: false };
  const g = await groups.find(room.group_id, { cached: true });
  let st = null;
  try { st = groups.hasRoster(g) ? await groups.identify(g, { device: body.device }, null) : null; } catch { st = null; }
  if (!st) return { ok: false };
  const kind = ['guess', 'try', 'bug'].includes(body.kind) ? body.kind : null;
  const slide = Number(body.slide);
  if (!kind || !Number.isInteger(slide) || slide < 0 || slide > 500) throw new HttpError(400, 'Неверная попытка');
  await db.run('INSERT INTO self_answers (id, room_code, student_id, lesson_id, slide, kind, item, text, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [crypto.randomBytes(8).toString('base64url'), room.code, st.id, room.lesson_id, slide, kind, String(body.item ?? '').slice(0, 20), String(body.text || '').slice(0, 2000), now]);
  return { ok: true };
}

// Идущее занятие по ссылке группы (для голосований): { db, room, meeting | null }
export async function meetingOf(code, now = Date.now()) {
  const { db, room } = await roomOf(code);
  const meeting = room.group_id ? await openMeeting(db, room.code, now) : null;
  return { db, room, meeting };
}
