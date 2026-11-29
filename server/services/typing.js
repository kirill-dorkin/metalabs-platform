// «Печатаем код» (29.11, Кирилл: «напечатайте код за столько-то времени, и чтобы всё фиксировалось»; course/engine/engine.js typeView).
// Ученик по ссылке урока группы присылает результат набора; ответ — его прошлый результат (средний за прошлый урок), чтобы видеть рост.
// Только свой: с другими учениками не сравниваем. Преподаватель видит, сколько уже напечатали этот код на занятии.
import crypto from 'node:crypto';
import { HttpError } from '../http.js';
import { getDb } from '../db.js';
import { whoOnLesson } from './attendance.js';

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
