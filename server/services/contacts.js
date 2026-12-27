// «Связался» (22.12, SPEC.md §7.35; Кирилл: «чтобы они связывались. Либо они, либо менеджер»): саппорт, учитель или менеджер отмечает,
// что связался с учеником или родителем (по поводу пропусков, несданных работ). Отметку видят все, кто видит ученика: второй не звонит
// о том же. Отметка свежая FRESH_DAYS дней — дальше ученик снова «без связи», если причина осталась.
import crypto from 'node:crypto';
import { getDb } from '../db.js';
import { HttpError } from '../http.js';

export const FRESH_DAYS = 14;
const NOTE_MAX = 300;
export const ROLE_WORD = { support: 'саппорт', teacher: 'учитель', manager: 'менеджер', head: 'руководитель', owner: 'владелец', client: 'менеджер по клиентам' };
// итог связи (24.12, менеджер по работе с клиентами, server/services/clients.js): «не отвечает» — ученик снова в «С кем связаться» через день
export const OUTCOMES = { coming: 'дозвонился, придёт', sick: 'заболел', freeze: 'хочет заморозку', no_answer: 'не отвечает', other: 'другое' };

const view = (r) => ({ by: r.by_name, role: r.by_role, roleWord: ROLE_WORD[r.by_role] || '', note: r.note || '', at: Number(r.at),
  ...(r.outcome ? { outcome: r.outcome, outcomeText: OUTCOMES[r.outcome] || '' } : {}) });

// outcome — ключ OUTCOMES или null (отметка без итога, как у учителя и саппорта)
export async function mark(studentId, user, note, now = Date.now(), outcome = null) {
  if (outcome !== null && !OUTCOMES[outcome]) throw new HttpError(400, 'Неизвестный итог', { field: 'outcome' });
  const db = await getDb();
  const st = await db.get('SELECT id FROM students WHERE id = ?', [String(studentId || '')]);
  if (!st) throw new HttpError(404, 'Ученик не найден');
  const text = String(note ?? '').replace(/\s+/g, ' ').trim();
  if (text.length > NOTE_MAX) throw new HttpError(400, `Заметка — до ${NOTE_MAX} знаков`, { field: 'note' });
  // ответ потерялся, запрос ушёл второй раз: та же отметка за минуту не задваивается
  const twin = await db.get(`SELECT id FROM student_contacts WHERE student_id = ? AND by_uid = ? AND at > ? AND COALESCE(note, '') = ? AND COALESCE(outcome, '') = ?`, [st.id, String(user.id), now - 60_000, text, outcome || '']);
  if (!twin) await db.run('INSERT INTO student_contacts (id, student_id, by_uid, by_name, by_role, note, at, outcome) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [crypto.randomBytes(9).toString('base64url'), st.id, String(user.id), String(user.name || 'Сотрудник'), String(user.role || ''), text || null, now, outcome]);
  return { contact: (await latest([st.id], now))[st.id] || null, history: await history(st.id) };
}

// последняя свежая отметка по каждому ученику → { id ученика: { by, role, roleWord, note, at } }
export async function latest(studentIds, now = Date.now()) {
  if (!studentIds.length) return {};
  const rows = await (await getDb()).all(`SELECT student_id, by_name, by_role, note, at, outcome FROM student_contacts WHERE at >= ? AND student_id IN (${studentIds.map(() => '?').join(', ')}) ORDER BY at`,
    [now - FRESH_DAYS * 864e5, ...studentIds]);
  return Object.fromEntries(rows.map((r) => [r.student_id, view(r)]));
}

// все отметки ученика, свежие сверху (карточка ученика)
export async function history(studentId) {
  return (await (await getDb()).all('SELECT by_name, by_role, note, at, outcome FROM student_contacts WHERE student_id = ? ORDER BY at DESC LIMIT 20', [String(studentId)])).map(view);
}
