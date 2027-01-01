// Отзывы учеников (26.12, Кирилл: «Надо сделать отзывы, что бы ученики оставлять могли и менеджерам в категорию обучения вкладку
// для чтения отзывов добавить. Надо сделать, что бы менеджера могли отвечать на отзывы клиентов и им в платформе приходил ответ»).
// Ученик в «Профиле» ставит оценку 1–5 и пишет текст; отзыв запоминает группу и учителя группы на момент отзыва (учителя потом меняют).
// Менеджер, руководитель и владелец читают все отзывы на вкладке «Отзывы» и отвечают; ответ ученик видит под своим отзывом и в колокольчике
// кабинета, пока не открыл «Профиль». «Новый» отзыв — пока его не открыл никто из менеджеров: отзывы одна общая очередь, а не почта каждого.
// Учитель отзывы не читает и не правит (маршруты только у менеджера). Строки не удаляются
import crypto from 'node:crypto';
import { getDb } from '../db.js';
import { HttpError } from '../http.js';
import * as staff from './staff.js';
import { studentOf } from './cabinet.js';

export const MAX_TEXT = 1000;
const clean = (s) => String(s ?? '').replace(/\r\n?/g, '\n').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();

function textOf(v, what) {
  const t = clean(v);
  if (!t) throw new HttpError(400, what === 'reply' ? 'Напишите ответ' : 'Напишите, что понравилось или что мешает', { field: 'text' });
  if (t.length > MAX_TEXT) throw new HttpError(400, `Не длиннее ${MAX_TEXT} знаков`, { field: 'text' });
  return t;
}

const mineOut = (r) => ({ id: r.id, rating: Number(r.rating), text: r.text, at: Number(r.at),
  reply: r.reply ? { text: r.reply, by: r.reply_by_name || '', at: Number(r.reply_at), seen: !!r.reply_seen_at } : null });

// свои отзывы ученика, новые сверху (кабинет: «Профиль» и колокольчик)
export async function ofStudent(studentId) {
  return (await (await getDb()).all('SELECT * FROM student_reviews WHERE student_id = ? ORDER BY at DESC', [studentId])).map(mineOut);
}

export async function add(token, body = {}, now = Date.now()) {
  const st = await studentOf(token);
  const rating = Number(body.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new HttpError(400, 'Поставьте оценку от 1 до 5', { field: 'rating' });
  const text = textOf(body.text);
  const db = await getDb();
  // ответ потерялся, ученик отправил тот же отзыв ещё раз: он уже есть (02.01)
  const last = await db.get('SELECT rating, text FROM student_reviews WHERE student_id = ? ORDER BY at DESC LIMIT 1', [st.id]);
  if (last && Number(last.rating) === rating && last.text === text) return { ok: true, reviews: await ofStudent(st.id) };
  const g = await db.get('SELECT teacher_id FROM study_groups WHERE id = ?', [st.group_id]);
  const id = crypto.randomBytes(9).toString('base64url');
  await db.run('INSERT INTO student_reviews (id, student_id, group_id, teacher_id, rating, text, at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [id, st.id, st.group_id, g?.teacher_id || null, rating, text, now]);
  return { ok: true, reviews: await ofStudent(st.id) };
}

// ученик открыл «Профиль»: ответы прочитаны, колокольчик их больше не показывает
export async function seen(token, now = Date.now()) {
  const st = await studentOf(token);
  await (await getDb()).run('UPDATE student_reviews SET reply_seen_at = ? WHERE student_id = ? AND reply IS NOT NULL AND reply_seen_at IS NULL', [now, st.id]);
  return { ok: true };
}

// вкладка «Отзывы»: все отзывы, новые сверху; группы и учителя для фильтра — только те, что есть в отзывах
export async function list() {
  const db = await getDb();
  const rows = await db.all(`SELECT r.*, s.full_name, g.title FROM student_reviews r LEFT JOIN students s ON s.id = r.student_id
    LEFT JOIN study_groups g ON g.id = r.group_id ORDER BY r.at DESC LIMIT 500`);
  const names = Object.fromEntries((await staff.list()).map((x) => [x.id, x.name]));
  const items = rows.map((r) => ({ ...mineOut(r), read: r.read_at !== null && r.read_at !== undefined,
    student: { id: r.student_id, name: r.full_name || 'Ученик' }, group: { id: r.group_id, title: r.title || 'группа удалена' },
    teacher: r.teacher_id ? { id: r.teacher_id, name: names[r.teacher_id] || 'учитель' } : null }));
  return { unread: items.filter((x) => !x.read).length, items };
}

// until — время самого нового отзыва на экране: пришедший, пока менеджер читал список, остаётся новым
export async function readAll(until, now = Date.now()) {
  await (await getDb()).run('UPDATE student_reviews SET read_at = ? WHERE read_at IS NULL AND at <= ?', [now, Number(until) || 0]);
  return { ok: true };
}

// ответ менеджера; второй ответ заменяет первый (исправить опечатку) и снова приходит ученику как новый
export async function reply(user, id, body = {}, now = Date.now()) {
  const text = textOf(body.text, 'reply');
  const db = await getDb();
  const r = await db.get('SELECT id FROM student_reviews WHERE id = ?', [String(id)]);
  if (!r) throw new HttpError(404, 'Отзыв не найден');
  await db.run('UPDATE student_reviews SET reply = ?, reply_by = ?, reply_by_name = ?, reply_at = ?, reply_seen_at = NULL, read_at = COALESCE(read_at, ?) WHERE id = ?',
    [text, user.id, user.name || null, now, now, r.id]);
  return { ok: true };
}
