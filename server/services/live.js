// Трансляция урока: преподаватель листает презентацию — у учеников по ссылке ?live=<код> слайды и ответы идут следом.
// В комнате хранится только последнее состояние экрана преподавателя: номер слайда и что на нём открыто.
// Режим: live — ученики следуют за преподавателем; free — самостоятельная работа (листают сами, с пояснениями); closed — конец.
import crypto from 'node:crypto';
import { getDb } from '../db.js';
import { HttpError } from '../http.js';
import * as groups from './groups.js';

const TTL_MS = 6 * 3600_000; // через 6 часов без обновлений трансляция считается законченной
// htmlx/NN — второе занятие урока HTML&CSS у растянутой группы (server/services/program.js, SECOND)
// free/01 — пробный урок по презентации ml-free (28.11, server/services/trials.js)
const LESSON_RE = /^(start|html|git|js|ts|react|node|nest|htmlx|plus|free)\/\d{2}$/;
// Git вынесен из HTML&CSS в свой курс: старые ссылки групп (html/14–17) — те же уроки git/01–04
const LEGACY = { 'html/14': 'git/01', 'html/15': 'git/02', 'html/16': 'git/03', 'html/17': 'git/04' };
const canon = (id) => LEGACY[id] || id;
// Код ссылки: новые — 8 знаков (ссылка группы живёт всегда, подобрать нельзя); старые 4-значные ещё открываются
const CODE_RE = /^(\d{4}|[a-z0-9]{8})$/;
const CODE_ABC = 'abcdefghjkmnpqrstuvwxyz23456789';
const MAX_STATE = 64 * 1024;

// Статус комнаты: ready — ссылка создана, урок не начался; live — объяснение (ученики следуют);
// free — практика (листают сами); closed — трансляция окончена, ссылка работает как урок «сам».
const MODES = new Set(['live', 'free']);
const phase = (row, now = Date.now()) => (!row ? null : row.status === 'ready' ? 'ready' : MODES.has(row.status) && now - Number(row.updated_at) < TTL_MS ? row.status : 'closed');
const checkCode = (code) => { if (!CODE_RE.test(String(code))) throw new HttpError(404, 'Ссылка не найдена'); return String(code); };
const checkLesson = (id) => { if (!LESSON_RE.test(String(id))) throw new HttpError(400, 'Неизвестный урок'); return String(id); };

function packState(state) {
  const text = JSON.stringify(state ?? {});
  if (text.length > MAX_STATE) throw new HttpError(413, 'Слишком большое состояние');
  return text;
}
// Ссылка влитой группы на тот же урок (объединение групп) указывает на ссылку объединённой — идём по цепочке (группу могли объединять дважды)
export async function followAlias(db, row, cols = '*') {
  for (let i = 0; row?.alias_of && i < 5; i++) {
    const to = await db.get(`SELECT ${cols} FROM live_rooms WHERE code = ?`, [row.alias_of]);
    if (!to) break;
    row = to;
  }
  return row;
}
async function getRoom(code) {
  const c = checkCode(code), db = await getDb();
  let row = await db.get('SELECT * FROM live_rooms WHERE code = ?', [c]);
  if (!row) throw new HttpError(404, 'Ссылка не найдена');
  row = await followAlias(db, row); // ссылка влитой группы на тот же урок — ссылка объединённой: одна трансляция для всех
  return { c: row.code, db, row };
}

// Совместные группы (26.12, урок 14 и 15: учитель вёл по одной ссылке, вторая группа весь урок видела «Урок скоро начнётся»).
// Ссылки готовятся заранее каждой группе, поэтому у пары на один урок бывает две: были до связи или появились одновременно.
// Одна главная (идёт эфир → было занятие → старше), вторая ведёт в неё; ссылку, по которой уже было занятие, не трогаем
export async function pairRooms(group, lessonId = null, now = Date.now()) {
  if (!group?.jointWith) return 0;
  const db = await getDb(), by = new Map();
  const rows = await db.all(`SELECT r.code, r.lesson_id, r.status, r.updated_at, r.created_at, r.group_id, (SELECT MAX(m.started_at) FROM class_meetings m WHERE m.room_code = r.code) AS met
    FROM live_rooms r WHERE r.group_id IN (?, ?) AND r.alias_of IS NULL`, [group.id, group.jointWith]);
  for (const r of rows) { const k = canon(r.lesson_id); if (!lessonId || k === canon(lessonId)) by.set(k, [...(by.get(k) || []), r]); }
  const on = (r) => (MODES.has(phase(r, now)) ? 1 : 0);
  let n = 0;
  for (const list of by.values()) {
    const [main, ...rest] = list.sort((a, b) => on(b) - on(a) || Number(b.met || 0) - Number(a.met || 0) || Number(a.created_at) - Number(b.created_at) || (a.code < b.code ? -1 : 1));
    for (const r of rest) if (r.group_id !== main.group_id && !r.met && !on(r)) { await db.run('UPDATE live_rooms SET alias_of = ? WHERE code = ?', [main.code, r.code]); n++; }
  }
  return n;
}
// группы больше не вместе: у каждой снова своя ссылка (склейка влитой группы — внутри одной группы, её не трогаем)
export async function unpairRooms(groupIds) {
  const q = groupIds.map(() => '?').join(', ');
  await (await getDb()).run(`UPDATE live_rooms SET alias_of = NULL WHERE group_id IN (${q}) AND alias_of IS NOT NULL
    AND EXISTS (SELECT 1 FROM live_rooms m WHERE m.code = live_rooms.alias_of AND m.group_id <> live_rooms.group_id)`, groupIds);
}

// Ссылка для группы: создаётся заранее (до урока), коды никогда не повторяются.
// С группой — одна ссылка на урок: повторный запрос возвращает уже созданную. teacherId — кто ведёт (показ пробного урока)
export async function create(lessonId, state, status = 'ready', groupId = null, teacherId = null) {
  const id = checkLesson(lessonId);
  const db = await getDb();
  const group = groupId ? await groups.get(groupId) : null;
  if (group) {
    const ids = [id, ...Object.keys(LEGACY).filter((k) => LEGACY[k] === id)];
    // совместные занятия (25.12): у группы-партнёра ссылка на этот урок уже есть — она и общая, одна трансляция на две группы
    const own = [group.id, ...(group.jointWith ? [group.jointWith] : [])];
    await pairRooms(group, id);
    const had = await db.get(`SELECT code, status, group_id FROM live_rooms WHERE group_id IN (${own.map(() => '?').join(', ')}) AND alias_of IS NULL AND lesson_id IN (${ids.map(() => '?').join(', ')}) ORDER BY group_id = ? DESC, created_at DESC`, [...own, ...ids, group.id]);
    if (had) return { code: had.code, lesson: id, mode: had.status, group: had.group_id, existed: true };
  }
  const now = Date.now(), text = packState(state);
  for (let i = 0; i < 40; i++) {
    const code = Array.from(crypto.randomBytes(8), (b) => CODE_ABC[b % CODE_ABC.length]).join('');
    if (await db.get('SELECT code FROM live_rooms WHERE code = ?', [code])) continue;
    await db.run('INSERT INTO live_rooms (code, lesson_id, status, state, version, created_at, updated_at, group_id, teacher_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', [code, id, status, text, 1, now, now, group?.id ?? null, teacherId]);
    // ссылки обеим группам готовят одновременно (кабинет учителя): если партнёр успел создать свою, остаётся одна
    if (group?.jointWith && await pairRooms(group, id)) { const m = await getRoom(code); return { code: m.c, lesson: id, mode: m.row.status, group: m.row.group_id }; }
    return { code, lesson: id, mode: status, group: group?.id ?? null };
  }
  throw new HttpError(503, 'Нет свободного кода, попробуйте ещё раз');
}

// «Трансляция» без готовой ссылки — создать ссылку и сразу начать
export const start = (lessonId, state) => create(lessonId, state, 'live');

// Начать (или продолжить) трансляцию по ссылке группы — из любого статуса
export async function go(code, state) {
  const { c, db, row } = await getRoom(code), now = Date.now();
  // 27.12: урок уже ведут с другого ноутбука, а здесь презентация открыта заранее: не отбрасываем класс на её слайд, она переходит к ним
  // Только пока его правда ведут (QUIET_MS, как liveOf): незаконченная репетиция дома не должна начинать урок с середины
  const m = MODES.has(row.status) && await db.get('SELECT MAX(last_teacher_at) AS pulse FROM class_meetings WHERE room_code = ? AND ended_at IS NULL', [c]);
  if (m && now - Math.max(Number(row.updated_at), Number(m.pulse) || 0) < QUIET_MS) {
    let was = {}; try { was = JSON.parse(row.state) || {}; } catch { /* пустое состояние */ }
    if (was.tab && state?.tab && was.tab !== state.tab) return { ok: true, code: c, mode: row.status, other: was };
  }
  // started_at — минута первого «Начать урок» по этой ссылке; повторное начало (после «Закончить» или перезагрузки) её не меняет
  await db.run('UPDATE live_rooms SET status = ?, state = ?, version = version + 1, updated_at = ?, started_at = COALESCE(started_at, ?) WHERE code = ?', ['live', packState(state), now, now, c]);
  return { ok: true, code: c, mode: 'live' };
}

// base — номер последнего состояния, которое знает этот ноутбук. На сервере новее и от другого (tab): не затираем, возвращаем его (27.12)
export async function push(code, state, base) {
  const { c, db, row } = await getRoom(code);
  if (!MODES.has(row.status)) throw new HttpError(404, 'Трансляция закончилась');
  if (Number.isFinite(base)) {
    let was = {}; try { was = JSON.parse(row.state) || {}; } catch { /* пустое состояние */ }
    // свой прежний слайд, опоздавший в пути, не затирает более новый
    if (was.tab && was.tab === state?.tab && Number(was.seq) > Number(state.seq)) return { ok: true, version: Number(row.version) };
    if (was.tab && was.tab !== state?.tab && Number(was.seq) > base) return { ok: true, version: Number(row.version), other: was };
  }
  await db.run('UPDATE live_rooms SET state = ?, version = version + 1, updated_at = ? WHERE code = ?', [packState(state), Date.now(), c]);
  return { ok: true, version: Number(row.version) + 1 };
}

export async function setMode(code, mode) {
  if (!MODES.has(mode)) throw new HttpError(400, 'Неизвестный режим');
  const { c, db, row } = await getRoom(code);
  if (!MODES.has(row.status)) throw new HttpError(404, 'Трансляция закончилась');
  await db.run('UPDATE live_rooms SET status = ?, version = version + 1, updated_at = ? WHERE code = ?', [mode, Date.now(), c]);
  return { ok: true, mode };
}

export async function stop(code) {
  const { c, db } = await getRoom(code);
  await db.run('UPDATE live_rooms SET status = ?, version = version + 1, updated_at = ? WHERE code = ?', ['closed', Date.now(), c]);
  return { ok: true };
}

export async function view(code) {
  const { c, db, row: raw } = await getRoom(code);
  const row = raw.status === 'ready' ? await closeIfPassed(db, raw) : raw;
  let state = {};
  try { state = JSON.parse(row.state); } catch { /* пустое состояние */ }
  return { code: c, lesson: canon(row.lesson_id), mode: phase(row), version: Number(row.version), state };
}

// Ссылки урока для преподавателя (страница урока): последние сверху
export async function rooms(lessonId) {
  const id = checkLesson(lessonId), db = await getDb();
  const ids = [id, ...Object.keys(LEGACY).filter((k) => LEGACY[k] === id)];
  const rows = await db.all(`SELECT * FROM live_rooms WHERE alias_of IS NULL AND lesson_id IN (${ids.map(() => '?').join(', ')}) ORDER BY created_at DESC LIMIT 60`, ids);
  const out = rows.map((r) => ({ code: r.code, mode: phase(r), created: Number(r.created_at), updated: Number(r.updated_at), group: r.group_id || null }));
  // совместные группы (26.12): ссылка записана на одну из двух, показываем её и второй — иначе у неё «Подготовить урок» без конца
  const mates = new Map((await db.all('SELECT id, joint_with FROM study_groups WHERE joint_with IS NOT NULL')).map((g) => [g.id, g.joint_with]));
  const has = new Set(out.map((r) => r.group));
  for (const r of [...out]) { const m = r.group && mates.get(r.group); if (m && !has.has(m)) { has.add(m); out.push({ ...r, group: m }); } }
  return out;
}

// Какой урок группы идёт прямо сейчас (25.12), любой: не только следующий по программе. Группе из CRM место в программе могли ещё не
// указать, учитель мог повторять пройденное, у совместных групп эфир идёт по ссылке партнёра. Идёт — статус «эфир» и пульт жив:
// забытая незаконченная трансляция через 5 минут молчания уже не «урок идёт»
const QUIET_MS = 5 * 60_000; // как IDLE_MS в attendance.js (он сам берёт этот файл)
export async function liveOf(groupIds, now = Date.now()) {
  const db = await getDb();
  const rows = await db.all(`SELECT r.code, r.lesson_id, r.status, r.updated_at, (SELECT MAX(m.last_teacher_at) FROM class_meetings m WHERE m.room_code = r.code AND m.ended_at IS NULL) AS pulse
    FROM live_rooms r WHERE r.alias_of IS NULL AND r.status IN ('live', 'free') AND r.group_id IN (${groupIds.map(() => '?').join(', ')}) ORDER BY r.updated_at DESC`, groupIds);
  const x = rows.find((r) => MODES.has(phase(r, now)) && now - Math.max(Number(r.updated_at), Number(r.pulse) || 0) < QUIET_MS);
  return x ? { code: x.code, lessonId: canon(x.lesson_id) } : null;
}

// Пройденный урок группы (16.11): ссылка на него не ждёт трансляцию — урок открыт «сам». Проверку даёт program.js
// (здесь — без обратного импорта); ссылка, созданная, пока урок был следующим, закрывается при первом открытии.
let passedCheck = null;
export const setPassedCheck = (fn) => { passedCheck = fn; };
async function closeIfPassed(db, row) {
  if (!row || row.status !== 'ready' || !row.group_id || !passedCheck) return row;
  if (!(await passedCheck(row.group_id, canon(row.lesson_id)))) return row;
  await db.run("UPDATE live_rooms SET status = 'closed', version = version + 1, updated_at = ? WHERE code = ? AND status = 'ready'", [Date.now(), row.code]);
  return { ...row, status: 'closed' };
}
// Ссылки группы на пройденные уроки: есть — та же (ждущая трансляцию — открыть «сам»), нет — новая сразу «сам»
export async function passedRooms(groupId, lessonIds) {
  const db = await getDb();
  const out = new Map();
  if (!lessonIds.length) return out;
  const ids = [...lessonIds, ...Object.keys(LEGACY).filter((k) => lessonIds.includes(LEGACY[k]))];
  const rows = await db.all(`SELECT code, lesson_id, status, created_at FROM live_rooms WHERE group_id = ? AND alias_of IS NULL AND lesson_id IN (${ids.map(() => '?').join(', ')}) ORDER BY created_at DESC`, [groupId, ...ids]);
  for (const r of rows) if (!out.has(canon(r.lesson_id))) out.set(canon(r.lesson_id), r);
  const ready = [...out.values()].filter((r) => r.status === 'ready').map((r) => r.code);
  if (ready.length) await db.run(`UPDATE live_rooms SET status = 'closed', version = version + 1, updated_at = ? WHERE code IN (${ready.map(() => '?').join(', ')}) AND status = 'ready'`, [Date.now(), ...ready]);
  for (const id of lessonIds) if (!out.has(id)) { const c = await create(id, undefined, 'closed', groupId); out.set(id, { code: c.code, lesson_id: id, status: 'closed' }); }
  return out;
}

// Кому какой урок отдать: преподавателю — полный; ученику — только по ссылке этого урока.
// Пока урок не начался или идёт объяснение — версия без ответов (ответ придёт вместе с нажатием преподавателя).
// Трансляция по собранной движком презентации: её данные хранятся в трансляции (снимок на момент запуска), по ссылке
// трансляции сервер отдаёт её, а не обычную презентацию урока. null — обычная презентация
export async function setDeck(code, deck) {
  const r = await (await getDb()).run('UPDATE live_rooms SET deck = ? WHERE code = ?', [deck ? JSON.stringify(deck) : null, String(code)]);
  if (!r.changes) throw new HttpError(404, 'Трансляция не найдена');
}
export async function deckOf(code) {
  if (!code) return null;
  const row = await (await getDb()).get('SELECT deck FROM live_rooms WHERE code = ?', [String(code)]);
  return row?.deck ? JSON.parse(row.deck) : null;
}

export async function slidesAccess(lessonId, code, teacher) {
  const id = checkLesson(lessonId);
  let room = null;
  if (code) {
    // неверная ссылка — «нет доступа»; база не отвечает (23.12: у Neon кончился лимит) — ошибка дальше: ученику «сервер недоступен», учителю урок без трансляции
    try { const { db, row } = await getRoom(code); if (canon(row.lesson_id) === id) room = await closeIfPassed(db, row); } catch (e) { if (!teacher && !(e instanceof HttpError)) throw e; }
  }
  const mode = room ? phase(room) : null;
  if (teacher) return { variant: 'full', access: { role: 'teacher', code: room ? room.code : null, mode } };
  if (!room) throw new HttpError(403, 'Урок открывается по ссылке от преподавателя');
  // старые 4-значные коды легко перебрать — после трансляции они урок не открывают (ссылки групп — 8 знаков)
  if (/^\d{4}$/.test(room.code) && (mode === 'closed' || mode === 'ready')) throw new HttpError(403, 'Ссылка устарела — попросите у преподавателя новую');
  return { variant: mode === 'ready' || mode === 'live' ? 'live' : 'full', access: { role: 'student', code: room.code, mode } };
}

// ───────── Мгновенная доставка через Ably (переменная ABLY_API_KEY в Vercel).
// Ключ не уходит в браузер: сервер подписывает «заявку на токен» с правами только на канал этой трансляции.
// Преподаватель может отправлять, ученик — только получать. Без ключа — 503, презентация работает опросом.
// Тариф Ably по ученикам требует имя подключения (clientId): преподаватель — teacher, ученик — постоянный номер его браузера.
export async function ablyTokenRequest(code, role, cid) {
  const key = process.env.ABLY_API_KEY || '';
  const at = key.indexOf(':');
  if (at < 1) throw new HttpError(503, 'Мгновенная трансляция не настроена');
  const { c, row } = await getRoom(code);
  if (phase(row) === 'closed') throw new HttpError(404, 'Трансляция закончилась');
  const keyName = key.slice(0, at), secret = key.slice(at + 1);
  if (role !== 'teacher' && !/^[a-z0-9]{8,40}$/.test(String(cid || ''))) throw new HttpError(400, 'Нет номера браузера');
  const clientId = role === 'teacher' ? 'teacher' : 's-' + cid;
  const ops = role === 'teacher' ? ['publish', 'subscribe'] : ['subscribe'];
  const capability = JSON.stringify({ ['live:' + c]: ops });
  const ttl = 4 * 3600_000, timestamp = Date.now(), nonce = crypto.randomBytes(16).toString('hex');
  const text = [keyName, ttl, capability, clientId, timestamp, nonce].map((x) => x + '\n').join('');
  const mac = crypto.createHmac('sha256', secret).update(text, 'utf8').digest('base64');
  return { keyName, ttl, capability, clientId, timestamp, nonce, mac };
}

// Урок и группа ссылки (для проверки программы группы перед началом трансляции)
export async function roomInfo(code) {
  const { row } = await getRoom(code);
  return { lesson: canon(row.lesson_id), group: row.group_id || null, teacher: row.teacher_id || null };
}

// Группа по коду ссылки урока (ученик пришёл к тесту из урока группы): null — ссылка без группы или неверная
export async function groupOfCode(code) {
  if (!CODE_RE.test(String(code || ''))) return null;
  const db = await getDb();
  const row = await followAlias(db, await db.get('SELECT group_id, alias_of FROM live_rooms WHERE code = ?', [String(code)]), 'group_id, alias_of');
  return row?.group_id ? groups.find(row.group_id) : null;
}
