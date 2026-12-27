// «Печатаем код» (29.11, Кирилл: «напечатайте код за столько-то времени, и чтобы всё фиксировалось»; course/engine/engine.js typeView).
// Ученик по ссылке урока группы присылает результат набора; ответ — его прошлый результат (средний за прошлый урок), чтобы видеть рост.
// Только свой: с другими учениками не сравниваем. Преподаватель видит, сколько уже напечатали этот код на занятии.
import crypto from 'node:crypto';
import { HttpError } from '../http.js';
import { getDb } from '../db.js';
import { whoOnLesson, meetingOf } from './attendance.js';

const H = 3600_000;
const MAX_CPM = 900; // 15 знаков в секунду: код с символами так не печатают даже чемпионы — значит, вставка или подмена
const int = (v, min, max) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : NaN; };
// Точность (01.12; работа от 30.11, Кирилл: «доработай как надо, продуманно»): доля верных нажатий — набрано верно из всех нажатий,
// исправленная ошибка тоже нажатие. Не хранится: считается из того, что уже записано (верные знаки и ошибки).
// Зачем: скорость без точности приучает печатать с ошибками
export const accuracy = (chars, errors) => (chars + errors ? Math.round((chars / (chars + errors)) * 100) : null);

export async function save(code, body = {}, ip, now = Date.now()) {
  const { db, room, who, meeting } = await whoOnLesson(code, body, ip, now);
  if (!who) throw new HttpError(409, 'Результат записывается по ссылке урока группы');
  const item = int(body.item, 0, 20), total = int(body.of, 1, 2000), chars = int(body.chars, 0, 2000), errors = int(body.errors, 0, 5000), ms = int(body.ms, 1000, 30 * 60_000);
  if ([item, total, chars, errors, ms].some(Number.isNaN) || chars > total) throw new HttpError(400, 'Неверный результат');
  const cpm = Math.round(chars / (ms / 60_000));
  if (cpm > MAX_CPM) throw new HttpError(400, 'Так быстро код руками не набрать — результат не записан');
  // гость (24.12, Кирилл: «скорость печати… ни на что не влияла»): печатает как все, видит свою скорость, но не записывается
  if (who.guestId) return { cpm, prev: null, guest: true };
  const hash = crypto.createHash('sha1').update(String(body.code || '')).digest('hex').slice(0, 16);
  // телефон прислал тот же итог ещё раз: ответ потерялся при обрыве (27.12) — второй строки нет
  const again = body.run && await db.get('SELECT l.prev FROM typing_live l JOIN typing_results r ON r.room_code = l.room_code AND r.item = l.item AND r.name_key = l.name_key AND r.ms = ? AND r.chars = ? WHERE l.id = ? AND l.done = 1',
    [ms, chars, [room.code, runOf(body.run), item, who.key].join(':').slice(0, 200)]);
  if (again) return { cpm, prev: again.prev ?? null };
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
  const rows = await db.all("SELECT name_key, cpm FROM typing_results WHERE room_code = ? AND item = ? AND at > ? AND name_key NOT LIKE 'guest:%' ORDER BY at DESC", [String(code || '').slice(0, 12), int(item, 0, 20) || 0, now - 3 * H]);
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
  // prev — прошлый результат ученика, известен только в момент итога (save): пока идёт набор, он пустой
  await db.run(`INSERT INTO typing_live (id, room_code, run, item, name_key, name, student_id, chars, total, errors, cpm, done, at, prev)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT (id) DO UPDATE SET chars = excluded.chars, total = excluded.total, errors = excluded.errors, cpm = excluded.cpm, done = excluded.done, at = excluded.at, prev = excluded.prev
    WHERE typing_live.done = 0`, // итог не перезаписывается поздним «ходом»
  [[room.code, run, item, who.key].join(':').slice(0, 200), room.code, run, item, who.key, String(who.name || '').slice(0, 80), who.studentId || null, r.chars, r.total, r.errors, r.cpm, r.done ? 1 : 0, now, r.prev ?? null]);
}

export async function progress(code, body = {}, ip, now = Date.now()) {
  const { db, room, who } = await whoOnLesson(code, body, ip, now);
  if (!who) throw new HttpError(409, 'Ход набора записывается по ссылке урока группы');
  const item = int(body.item, 0, 20), total = int(body.of, 1, 2000), chars = int(body.chars, 0, 2000), errors = int(body.errors, 0, 5000), ms = int(body.ms, 0, 30 * 60_000);
  if ([item, total, chars, errors, ms].some(Number.isNaN) || chars > total || !runOf(body.run)) throw new HttpError(400, 'Неверный ход набора');
  const cpm = ms >= 3000 ? Math.min(1500, Math.round(chars / (ms / 60_000))) : 0; // первые секунды скорость скачет — не показываем
  if (who.guestId) return { ok: true, guest: true }; // гость: не на доске класса и не в средней скорости
  await liveRow(db, room, who, body, item, { chars, total, errors, cpm, done: 0 }, now);
  return { ok: true };
}

// преподаватель: все присутствующие и их ход набора кода item в запуске run
export async function board(code, item, run, now = Date.now()) {
  const { db, room, meeting } = await meetingOf(code, now);
  const rows = await db.all('SELECT name_key, name, student_id, chars, total, errors, cpm, done, prev FROM typing_live WHERE room_code = ? AND run = ? AND item = ?', [room.code, runOf(run), int(item, 0, 20) || 0]);
  const by = new Map(rows.map((r) => [r.name_key, { name: r.name, chars: Number(r.chars), of: Number(r.total), errors: Number(r.errors), cpm: Number(r.cpm), done: !!Number(r.done), started: true,
    acc: accuracy(Number(r.chars), Number(r.errors)), prev: r.prev === null || r.prev === undefined ? null : Number(r.prev) }]));
  if (meeting) {
    const here = await db.all('SELECT name_key, full_name FROM attendance WHERE meeting_id = ? AND guest_id IS NULL AND last_seen >= ?', [meeting.id, now - PRESENT_MS]);
    for (const h of here) if (!by.has(h.name_key)) by.set(h.name_key, { name: h.full_name || '', chars: 0, of: 0, errors: 0, cpm: 0, done: false, started: false, acc: null, prev: null });
  }
  const list = [...by.values()].filter((x) => x.name).sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  const fin = list.filter((x) => x.done && x.cpm > 0);
  const avg = (xs) => (xs.length ? Math.round(xs.reduce((a, v) => a + v, 0) / xs.length) : null);
  // итог класса — рост, а не места: сколько из тех, у кого есть прошлый результат, напечатали быстрее него. Сравнение только с собой
  const was = fin.filter((x) => x.prev);
  return { students: list, done: list.filter((x) => x.done).length, typing: list.filter((x) => x.started && !x.done).length,
    cpm: avg(fin.map((x) => x.cpm)), acc: avg(fin.filter((x) => x.acc !== null).map((x) => x.acc)),
    better: was.filter((x) => x.cpm > x.prev).length, compared: was.length };
}
