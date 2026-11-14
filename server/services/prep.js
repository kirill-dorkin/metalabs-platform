// Подготовка к уроку (SPEC.md, модуль 9): что сделать до урока (engine/prep.json — из содержания курса при сборке).
// Ученик по ссылке группы до начала урока видит список и нажимает «Всё готово»; преподаватель на странице урока — кто подтвердил.
import fs from 'node:fs';
import { getDb } from '../db.js';
import { HttpError } from '../http.js';
import { canon } from '../../engine/lessons.js';
import * as groups from './groups.js';
import { meetingOf } from './attendance.js';

let PREP = null;
export function itemsFor(lessonId) {
  if (!PREP) { try { PREP = JSON.parse(fs.readFileSync(new URL('../../engine/prep.json', import.meta.url), 'utf8')); } catch { PREP = {}; } }
  return PREP[canon(lessonId)] || [];
}

async function studentOf(code, device) {
  const { db, room } = await meetingOf(code);
  if (!room.group_id) return { db, room, st: null };
  const g = await groups.find(room.group_id, { cached: true });
  let st = null;
  try { st = g && device ? await groups.identify(g, { device }, null) : null; } catch { st = null; }
  return { db, room, st };
}

// Ученик: список и подтвердил ли он
export async function mine(code, device) {
  const { db, room, st } = await studentOf(code, device);
  const items = itemsFor(room.lesson_id);
  if (!items.length) return { items: [] };
  // по ученику, а не по группе: подтвердил до объединения групп — подтверждение остаётся
  const r = st ? await db.get('SELECT at FROM lesson_prep WHERE lesson_id = ? AND student_id = ? ORDER BY at LIMIT 1', [canon(room.lesson_id), st.id]) : null;
  return { items, ready: !!r, at: r ? Number(r.at) : null, known: !!st };
}

// Ученик: «Всё готово»
export async function confirm(code, device, now = Date.now()) {
  const { db, room, st } = await studentOf(code, device);
  if (!st) throw new HttpError(403, 'Сначала войдите своим кодом ученика');
  if (!itemsFor(room.lesson_id).length) return { ok: true };
  await db.run('INSERT INTO lesson_prep (group_id, lesson_id, student_id, at) VALUES (?, ?, ?, ?) ON CONFLICT (group_id, lesson_id, student_id) DO NOTHING', [room.group_id, canon(room.lesson_id), st.id, now]);
  return { ok: true, ready: true };
}

// Преподаватель: подготовка урока для группы
export async function forGroup(lessonId, groupId) {
  const items = itemsFor(lessonId);
  if (!items.length || !groupId) return { items, students: [] };
  const g = await groups.find(groupId);
  if (!g) throw new HttpError(404, 'Группа не найдена');
  const db = await getDb();
  const ids = g.students.map((s) => s.id);
  const rows = ids.length ? await db.all(`SELECT student_id, at FROM lesson_prep WHERE lesson_id = ? AND student_id IN (${ids.map(() => '?').join(', ')}) ORDER BY at DESC`, [canon(lessonId), ...ids]) : [];
  const at = new Map(rows.map((r) => [r.student_id, Number(r.at)])); // по ученику: и подтверждения до объединения групп
  return { items, students: g.students.map((s) => ({ id: s.id, name: [s.lastName, s.firstName].filter(Boolean).join(' '), ready: at.has(s.id), at: at.get(s.id) || null })) };
}
