// Трансляция урока: преподаватель листает презентацию — у учеников по ссылке ?live=<код> слайды и ответы идут следом.
// В комнате хранится только последнее состояние экрана преподавателя: номер слайда и что на нём открыто.
// Режим: live — ученики следуют за преподавателем; free — самостоятельная работа (листают сами, с пояснениями); closed — конец.
import crypto from 'node:crypto';
import { getDb } from '../db.js';
import { HttpError } from '../http.js';

const TTL_MS = 6 * 3600_000; // через 6 часов без обновлений трансляция считается законченной
const LESSON_RE = /^(html|js|ts|react|node|nest)\/\d{2}$/;
const CODE_RE = /^\d{4}$/;
const MAX_STATE = 64 * 1024;

const MODES = new Set(['live', 'free']);
const alive = (row, now = Date.now()) => row && MODES.has(row.status) && now - Number(row.updated_at) < TTL_MS;
const checkCode = (code) => { if (!CODE_RE.test(String(code))) throw new HttpError(404, 'Трансляция не найдена'); return String(code); };

function packState(state) {
  const text = JSON.stringify(state ?? {});
  if (text.length > MAX_STATE) throw new HttpError(413, 'Слишком большое состояние');
  return text;
}

export async function start(lessonId, state) {
  if (!LESSON_RE.test(String(lessonId))) throw new HttpError(400, 'Неизвестный урок');
  const db = await getDb();
  const now = Date.now(), text = packState(state);
  for (let i = 0; i < 40; i++) {
    const code = String(crypto.randomInt(1000, 10000));
    const row = await db.get('SELECT * FROM live_rooms WHERE code = ?', [code]);
    if (alive(row, now)) continue;
    if (row) await db.run('UPDATE live_rooms SET lesson_id = ?, status = ?, state = ?, version = ?, created_at = ?, updated_at = ? WHERE code = ?', [lessonId, 'live', text, 1, now, now, code]);
    else await db.run('INSERT INTO live_rooms (code, lesson_id, status, state, version, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)', [code, lessonId, 'live', text, 1, now, now]);
    return { code, lesson: lessonId };
  }
  throw new HttpError(503, 'Нет свободного кода, попробуйте ещё раз');
}

export async function push(code, state) {
  const c = checkCode(code), db = await getDb();
  const row = await db.get('SELECT * FROM live_rooms WHERE code = ?', [c]);
  if (!alive(row)) throw new HttpError(404, 'Трансляция закончилась');
  await db.run('UPDATE live_rooms SET state = ?, version = version + 1, updated_at = ? WHERE code = ?', [packState(state), Date.now(), c]);
  return { ok: true, version: Number(row.version) + 1 };
}

export async function setMode(code, mode) {
  if (!MODES.has(mode)) throw new HttpError(400, 'Неизвестный режим');
  const c = checkCode(code), db = await getDb();
  const row = await db.get('SELECT * FROM live_rooms WHERE code = ?', [c]);
  if (!alive(row)) throw new HttpError(404, 'Трансляция закончилась');
  await db.run('UPDATE live_rooms SET status = ?, version = version + 1, updated_at = ? WHERE code = ?', [mode, Date.now(), c]);
  return { ok: true, mode };
}

export async function stop(code) {
  const c = checkCode(code), db = await getDb();
  await db.run('UPDATE live_rooms SET status = ?, updated_at = ? WHERE code = ?', ['closed', Date.now(), c]);
  return { ok: true };
}

export async function view(code) {
  const c = checkCode(code), db = await getDb();
  const row = await db.get('SELECT * FROM live_rooms WHERE code = ?', [c]);
  if (!alive(row)) throw new HttpError(404, 'Трансляция закончилась');
  let state = {};
  try { state = JSON.parse(row.state); } catch { /* пустое состояние */ }
  return { code: c, lesson: row.lesson_id, mode: row.status, version: Number(row.version), state };
}

// ───────── Мгновенная доставка через Ably (переменная ABLY_API_KEY в Vercel).
// Ключ не уходит в браузер: сервер подписывает «заявку на токен» с правами только на канал этой трансляции.
// Преподаватель может отправлять, ученик — только получать. Без ключа — 503, презентация работает опросом.
// Тариф Ably по ученикам требует имя подключения (clientId): преподаватель — teacher, ученик — постоянный номер его браузера.
export async function ablyTokenRequest(code, role, cid) {
  const key = process.env.ABLY_API_KEY || '';
  const at = key.indexOf(':');
  if (at < 1) throw new HttpError(503, 'Мгновенная трансляция не настроена');
  const c = checkCode(code), db = await getDb();
  const row = await db.get('SELECT * FROM live_rooms WHERE code = ?', [c]);
  if (!alive(row)) throw new HttpError(404, 'Трансляция закончилась');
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
