// Тренажёр Git (29.11, Кирилл: «сделай, чтобы результаты тренажёра записывались за учеником»; web/gitsim): страница присылает,
// сколько шагов задания сделано. Ученика узнаём по личной ссылке кабинета (сохранена на устройстве) или по ссылке урока группы
// и устройству — как отметку на уроке. Счёт только растёт: «Начать заново» на странице сделанное не стирает.
import { getDb } from '../db.js';
import { HttpError } from '../http.js';
import { studentOf } from './cabinet.js';
import { whoOnLesson } from './attendance.js';

const MISSIONS = { 'git/01': 10, 'git/02': 6, 'git/03': 8, 'git/04': 6 };

async function save(db, studentId, body, now) {
  const mission = String(body.mission || ''), total = MISSIONS[mission], done = Math.round(Number(body.done));
  if (!total) throw new HttpError(400, 'Нет такого задания', { field: 'mission' });
  if (!Number.isInteger(done) || done < 0 || done > total) throw new HttpError(400, 'Неверный счёт шагов', { field: 'done' });
  const had = await db.get('SELECT done, completed_at FROM gitsim_progress WHERE student_id = ? AND mission = ?', [studentId, mission]);
  const best = Math.max(done, Number(had?.done) || 0), completed = had?.completed_at || (best === total ? now : null);
  if (had) await db.run('UPDATE gitsim_progress SET done = ?, total = ?, completed_at = ?, updated_at = ? WHERE student_id = ? AND mission = ?', [best, total, completed, now, studentId, mission]);
  else await db.run('INSERT INTO gitsim_progress (student_id, mission, done, total, completed_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)', [studentId, mission, best, total, completed, now]);
  return { mission, done: best, total, completed: !!completed };
}
// из кабинета (личная ссылка)
export async function saveByToken(token, body = {}, now = Date.now()) {
  const st = await studentOf(token);
  return save(await getDb(), st.id, body, now);
}
// со слайда практики урока группы (код урока и устройство)
export async function saveByLesson(code, body = {}, ip, now = Date.now()) {
  const { db, who } = await whoOnLesson(code, body, ip, now);
  if (!who?.studentId) throw new HttpError(409, 'Записывается за учеником группы: откройте тренажёр из кабинета или по ссылке урока');
  return save(db, who.studentId, body, now);
}
// карточка ученика у преподавателя и «Профиль» ученика
export async function ofStudent(db, studentId) {
  const rows = await db.all('SELECT mission, done, total, completed_at, updated_at FROM gitsim_progress WHERE student_id = ? ORDER BY mission', [studentId]);
  return rows.map((r) => ({ mission: r.mission, done: Number(r.done), total: Number(r.total), completed: !!r.completed_at, at: Number(r.updated_at) }));
}
