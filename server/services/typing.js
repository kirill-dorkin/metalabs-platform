// «Печатаем код» (29.11, Кирилл: «напечатайте код за столько-то времени, и чтобы всё фиксировалось»; course/engine/engine.js typeView).
// Ученик по ссылке урока группы присылает результат набора; ответ — его прошлый результат (средний за прошлый урок), чтобы видеть рост.
// Только свой: с другими учениками не сравниваем. Преподаватель видит, сколько уже напечатали этот код на занятии.
import crypto from 'node:crypto';
import { HttpError } from '../http.js';
import { getDb } from '../db.js';
import { whoOnLesson, meetingOf } from './attendance.js';

const H = 3600_000;
const int = (v, min, max) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : NaN; };

export async function save(code, body = {}, ip, now = Date.now()) {
  const { db, room, who, meeting } = await whoOnLesson(code, body, ip, now);
  if (!who) throw new HttpError(409, 'Результат записывается по ссылке урока группы');
  const item = int(body.item, 0, 20), total = int(body.of, 1, 2000), chars = int(body.chars, 0, 2000), errors = int(body.errors, 0, 5000), ms = int(body.ms, 1000, 30 * 60_000);
  if ([item, total, chars, errors, ms].some(Number.isNaN) || chars > total) throw new HttpError(400, 'Неверный результат');
  const cpm = Math.min(1500, Math.round(chars / (ms / 60_000))); // больше 1500 знаков в минуту руками не набрать — вставка
  const hash = crypto.createHash('sha1').update(String(body.code || '')).digest('hex').slice(0, 16);
  // прошлый раз — средний результат на последнем другом уроке (или раньше на этом, если других не было)
  const prevRows = await db.all('SELECT lesson_id, cpm, at FROM typing_results WHERE (student_id = ? OR (student_id IS NULL AND name_key = ?)) AND chars > 0 ORDER BY at DESC LIMIT 40', [who.studentId || '', who.key]);
  const other = prevRows.filter((r) => r.lesson_id !== room.lesson_id), base = other.length ? other.filter((r) => r.lesson_id === other[0].lesson_id) : prevRows;
  const prev = base.length ? Math.round(base.reduce((a, r) => a + Number(r.cpm), 0) / base.length) : null;
  if (body.run) await liveRow(db, room, who, body, item, { chars, total, errors, cpm, done: 1, prev }, now);

  await db.run(`INSERT INTO typing_results (id, room_code, meeting_id, lesson_id, student_id, name_key, item, code_hash, chars, total, errors, ms, cpm, done, at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [crypto.randomBytes(8).toString('base64url'), room.code, meeting?.id || null, room.lesson_id, who.studentId || null, who.key, item, hash, chars, total, errors, ms, cpm, body.done ? 1 : 0, now]);
  return { cpm, prev };
}

// преподаватель: сколько учеников напечатали код номер item на этом уроке за последние 3 часа и средняя скорость
export async function count(code, item, now = Date.now()) {
  const db = await getDb();
  const rows = await db.all('SELECT name_key, cpm FROM typing_results WHERE room_code = ? AND item = ? AND at > ? ORDER BY at DESC', [String(code || '').slice(0, 12), int(item, 0, 20) || 0, now - 3 * H]);
  const last = [...new Map(rows.map((r) => [r.name_key, r])).values()].filter((r) => Number(r.cpm) > 0);
  return { done: new Set(rows.map((r) => r.name_key)).size, cpm: last.length ? Math.round(last.reduce((a, r) => a + Number(r.cpm), 0) / last.length) : null };
}

// кабинет ученика: скорость по урокам (средняя за урок), от старых к новым — виден рост
export async function history(db, studentId) {
  const rows = await db.all('SELECT lesson_id, AVG(cpm) AS cpm, MIN(at) AS at, COUNT(*) AS n FROM typing_results WHERE student_id = ? AND chars > 0 GROUP BY lesson_id ORDER BY MIN(at)', [studentId]);
  return rows.map((r) => ({ lessonId: r.lesson_id, cpm: Math.round(Number(r.cpm)), at: Number(r.at), n: Number(r.n) }));
}

// ───────── Ход набора на трансляции (30.11, Кирилл: «учителю не нужно печатать… показывать прогресс учеников на этом слайде»).
// Ученик, пока печатает, раз в 2 секунды присылает, сколько знаков набрал верно; преподаватель видит всех присутствующих: кто ещё
// не начал, у кого сколько набрано, кто закончил. Порядок — по алфавиту, без мест: соревнование только с собой (как в батле группы).
const PRESENT_MS = 90_000; // присутствует — страница урока открыта (сигнал «я здесь» за 90 секунд), как в голосовании
const runOf = (v) => String(v || '').replace(/[^\w-]/g, '').slice(0, 24);
async function liveRow(db, room, who, body, item, r, now) {
  const run = runOf(body.run);
  if (!run) return;
  // точность — доля верных нажатий: набрано верно / (верно + каждое неверное нажатие, даже исправленное)
  const acc = r.chars + r.errors ? Math.round((r.chars / (r.chars + r.errors)) * 100) : null;
  await db.run(`INSERT INTO typing_live (id, room_code, run, item, name_key, name, student_id, chars, total, errors, cpm, done, at, acc, prev)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT (id) DO UPDATE SET chars = excluded.chars, total = excluded.total, errors = excluded.errors, cpm = excluded.cpm, done = excluded.done, at = excluded.at, acc = excluded.acc, prev = excluded.prev
    WHERE typing_live.done = 0`, // итог не перезаписывается поздним «ходом»
  [[room.code, run, item, who.key].join(':').slice(0, 200), room.code, run, item, who.key, String(who.name || '').slice(0, 80), who.studentId || null, r.chars, r.total, r.errors, r.cpm, r.done ? 1 : 0, now, acc, r.prev ?? null]);
}

export async function progress(code, body = {}, ip, now = Date.now()) {
  const { db, room, who } = await whoOnLesson(code, body, ip, now);
  if (!who) throw new HttpError(409, 'Ход набора записывается по ссылке урока группы');
  const item = int(body.item, 0, 20), total = int(body.of, 1, 2000), chars = int(body.chars, 0, 2000), errors = int(body.errors, 0, 5000), ms = int(body.ms, 0, 30 * 60_000);
  if ([item, total, chars, errors, ms].some(Number.isNaN) || chars > total || !runOf(body.run)) throw new HttpError(400, 'Неверный ход набора');
  const cpm = ms >= 3000 ? Math.min(1500, Math.round(chars / (ms / 60_000))) : 0; // первые секунды скорость скачет — не показываем
  await liveRow(db, room, who, body, item, { chars, total, errors, cpm, done: 0 }, now);
  return { ok: true };
}

// преподаватель: все присутствующие и их ход набора кода item в запуске run
export async function board(code, item, run, now = Date.now()) {
  const { db, room, meeting } = await meetingOf(code, now);
  const rows = await db.all('SELECT name_key, name, student_id, chars, total, errors, cpm, done, acc, prev FROM typing_live WHERE room_code = ? AND run = ? AND item = ?', [room.code, runOf(run), int(item, 0, 20) || 0]);
  const num = (v) => (v === null || v === undefined ? null : Number(v));
  const by = new Map(rows.map((r) => [r.name_key, { name: r.name, chars: Number(r.chars), of: Number(r.total), errors: Number(r.errors), cpm: Number(r.cpm), done: !!Number(r.done), started: true, acc: num(r.acc), prev: num(r.prev) }]));
  if (meeting) {
    const here = await db.all('SELECT name_key, full_name FROM attendance WHERE meeting_id = ? AND guest_id IS NULL AND last_seen >= ?', [meeting.id, now - PRESENT_MS]);
    for (const h of here) if (!by.has(h.name_key)) by.set(h.name_key, { name: h.full_name || '', chars: 0, of: 0, errors: 0, cpm: 0, done: false, started: false, acc: null, prev: null });
  }
  const list = [...by.values()].filter((x) => x.name).sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  const fin = list.filter((x) => x.done && x.cpm > 0);
  const avg = (xs) => (xs.length ? Math.round(xs.reduce((a, v) => a + v, 0) / xs.length) : null);
  const was = fin.filter((x) => x.prev); // у кого есть прошлый результат: итог класса — рост, а не места
  return { students: list, done: list.filter((x) => x.done).length, typing: list.filter((x) => x.started && !x.done).length,
    cpm: avg(fin.map((x) => x.cpm)), acc: avg(fin.filter((x) => x.acc !== null).map((x) => x.acc)),
    better: was.filter((x) => x.cpm > x.prev).length, compared: was.length };
}
