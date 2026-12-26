// Вопросы учеников на уроке (решение преподавателя 14.11.2026): онлайн-ученики слушают голос в Meet, а слайды и всё остальное —
// на платформе. «У меня вопрос» на странице урока → очередь у преподавателя (на презентации и втором экране).
// Договорил часть темы — «Слушаю» (ученик видит «говорите в Meet»), потом «Ответил». Один открытый вопрос у ученика.
import crypto from 'node:crypto';
import { HttpError } from '../http.js';
import { studentOn, openMeetingOf, knocks } from './attendance.js';

const OPEN = "('wait', 'now')";
const clean = (t) => String(t ?? '').replace(/\s+/g, ' ').trim().slice(0, 200) || null;
const rowsOf = (db, meetingId) => db.all(`SELECT * FROM lesson_questions WHERE meeting_id = ? AND status IN ${OPEN} ORDER BY created_at`, [meetingId]);

// у обоих есть запись ученика — сравниваем её: у тёзок двух групп фамилия и имя одинаковые (27.12)
const isMine = (r, who) => (who.studentId && r.student_id ? r.student_id === who.studentId : r.name_key === who.key);

function stateFor(rows, who) {
  const mine = rows.find((r) => isMine(r, who));
  if (!mine) return { status: 'none' };
  const waiting = rows.filter((r) => r.status === 'wait');
  return { status: mine.status, place: mine.status === 'wait' ? waiting.indexOf(mine) + 1 : 0, text: mine.text || null };
}

// Ученик: поднять руку (повторно — обновить текст)
export async function ask(code, body, ip, now = Date.now()) {
  const { db, m, who } = await studentOn(code, body, ip, now);
  const had = (await rowsOf(db, m.id)).find((r) => isMine(r, who));
  if (had) { if (clean(body.text)) await db.run('UPDATE lesson_questions SET text = ? WHERE id = ?', [clean(body.text), had.id]); }
  else await db.run('INSERT INTO lesson_questions (id, meeting_id, name_key, full_name, student_id, text, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [crypto.randomBytes(8).toString('base64url'), m.id, who.key, who.guestId ? who.name + ' (гость)' : who.name, who.studentId, clean(body.text), 'wait', now]);
  return stateFor(await rowsOf(db, m.id), who);
}

// Ученик: что с моим вопросом (в очереди N-й / преподаватель слушает / нет вопроса)
export async function mine(code, body, ip, now = Date.now()) {
  let r;
  try { r = await studentOn(code, body, ip, now); } catch (e) { if (e.status === 409) return { status: 'none' }; throw e; }
  return stateFor(await rowsOf(r.db, r.m.id), r.who);
}

// Ученик: «Вопрос снят»
export async function cancel(code, body, ip, now = Date.now()) {
  const { db, m, who } = await studentOn(code, body, ip, now);
  await db.run(`UPDATE lesson_questions SET status = 'cancel', done_at = ? WHERE meeting_id = ? AND status IN ${OPEN} AND (name_key = ? OR (student_id IS NOT NULL AND student_id = ?))`, [now, m.id, who.key, who.studentId]);
  return { status: 'none' };
}

// Преподаватель: очередь на идущем уроке
export async function list(code, now = Date.now()) {
  const { db, m } = await openMeetingOf(code, now);
  if (!m) return { live: false, items: [] };
  const rows = await rowsOf(db, m.id);
  const done = await db.get("SELECT COUNT(*) AS n FROM lesson_questions WHERE meeting_id = ? AND status = 'done'", [m.id]);
  // кто сейчас отошёл (кнопка «Отошёл» у ученика, attendance.away): показывается в том же окне у преподавателя
  const away = await db.all('SELECT full_name, away_at FROM attendance WHERE meeting_id = ? AND away_at IS NOT NULL ORDER BY away_at', [m.id]);
  // гости не в сети класса просят впустить (24.12): «Впустить» у преподавателя рядом с вопросами
  const asks = await knocks(db, m.id);
  return { live: true, answered: Number(done.n), items: rows.map((r) => ({ id: r.id, name: r.full_name, text: r.text || null, status: r.status, at: Number(r.created_at) })),
    away: away.map((r) => ({ name: r.full_name, since: Number(r.away_at) })), knocks: asks.map((r) => ({ guestId: r.guest_id, name: r.name, at: Number(r.asked_at) })) };
}

// Преподаватель: «Слушаю» (предыдущий, кого слушали, — отвечен) или «Ответил»
export async function setStatus(code, id, status, now = Date.now()) {
  if (status !== 'now' && status !== 'done') throw new HttpError(400, 'Неизвестное действие');
  const { db, m } = await openMeetingOf(code, now);
  if (!m) throw new HttpError(409, 'Урок сейчас не идёт');
  const q = await db.get(`SELECT * FROM lesson_questions WHERE id = ? AND meeting_id = ? AND status IN ${OPEN}`, [String(id || ''), m.id]);
  if (!q) throw new HttpError(404, 'Вопрос уже закрыт');
  if (status === 'now') {
    await db.run("UPDATE lesson_questions SET status = 'done', done_at = ? WHERE meeting_id = ? AND status = 'now' AND id <> ?", [now, m.id, q.id]);
    await db.run("UPDATE lesson_questions SET status = 'now', called_at = ? WHERE id = ?", [now, q.id]);
  } else await db.run("UPDATE lesson_questions SET status = 'done', done_at = ? WHERE id = ?", [now, q.id]);
  return list(code, now);
}
