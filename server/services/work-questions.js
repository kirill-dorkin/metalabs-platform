// Вопрос ученика к заданию (27.12, Кирилл: «оценка и проверка будут автоматическими полностью. А ученику, что бы предлагалось задать вопрос,
// который вместе с заданием пришел бы саппорту и саппорт уже на этот вопрос что бы к заданию отвечал»; docs/UX.md §5з74).
// Ученик пишет вопрос на странице урока, у самостоятельного или домашнего. Саппорт и учитель группы видят его рядом с последней сданной
// работой и отвечают; ответ приходит на ту же страницу и в колокольчик, пока ученик не открыл урок. Строки не удаляются
import crypto from 'node:crypto';
import { getDb } from '../db.js';
import { HttpError } from '../http.js';
import { canon } from '../../engine/lessons.js';
import * as groups from './groups.js';
import { lessonName } from './program.js';
import { studentOf } from './cabinet.js';
import { WORK_PARTS, PART_NAME, lessonWork, latestId } from './work.js';

const MAX = 1000;
function textOf(v, empty) {
  const t = String(v ?? '').replace(/\r\n?/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  if (!t) throw new HttpError(400, empty, { field: 'text' });
  if (t.length > MAX) throw new HttpError(400, `Не длиннее ${MAX} знаков`, { field: 'text' });
  return t;
}
const out = (r) => ({ id: r.id, lessonId: r.lesson_id, part: r.part, text: r.text, at: Number(r.at),
  reply: r.reply ? { text: r.reply, by: r.reply_by_name || '', at: Number(r.reply_at), seen: !!r.reply_seen_at } : null });

// вопросы ученика по порядку; lessonId — только этого урока
export async function ofStudent(studentId, lessonId = null) {
  return (await (await getDb()).all(`SELECT * FROM work_questions WHERE student_id = ?${lessonId ? ' AND lesson_id = ?' : ''} ORDER BY at, id`,
    lessonId ? [studentId, canon(lessonId)] : [studentId])).map(out);
}
// ответы, которые ученик ещё не видел (колокольчик кабинета)
export const answersOf = async (studentId) => (await ofStudent(studentId)).filter((x) => x.reply && !x.reply.seen)
  .map((x) => ({ lessonId: x.lessonId, name: lessonName(x.lessonId), text: x.reply.text }));

export async function ask(token, lessonId, part, body = {}, now = Date.now()) {
  const st = await studentOf(token);
  if (!WORK_PARTS.includes(part)) throw new HttpError(400, 'Вопрос задают к самостоятельному или домашнему заданию');
  const id = canon(lessonId), text = textOf(body.text, 'Напишите, что не получается');
  const w = await lessonWork(token, id);
  if (Number(st.archived)) throw new HttpError(409, st.left_reason === 'freeze' ? 'Обучение заморожено: вопрос можно задать после разморозки. Напишите менеджеру.' : 'Вы больше не учитесь в этой группе. Напишите менеджеру.', { reason: 'left' });
  if (!w[part]) throw new HttpError(404, 'У этого урока нет такого задания');
  if (w[part].locked) throw new HttpError(403, 'Домашнее задание откроется после теста урока', { reason: 'test' });
  const db = await getDb();
  // нажали дважды: тот же вопрос без ответа второй раз не встаёт
  const same = await db.get('SELECT id FROM work_questions WHERE student_id = ? AND lesson_id = ? AND part = ? AND text = ? AND reply IS NULL', [st.id, id, part, text]);
  if (!same) await db.run('INSERT INTO work_questions (id, student_id, lesson_id, part, text, at) VALUES (?, ?, ?, ?, ?, ?)', [crypto.randomBytes(9).toString('base64url'), st.id, id, part, text, now]);
  return { ok: true, questions: (await ofStudent(st.id, id)).filter((x) => x.part === part) };
}
// ученик открыл урок: ответы прочитаны
export async function seen(token, lessonId, now = Date.now()) {
  const st = await studentOf(token);
  await (await getDb()).run('UPDATE work_questions SET reply_seen_at = ? WHERE student_id = ? AND lesson_id = ? AND reply IS NOT NULL AND reply_seen_at IS NULL', [now, st.id, canon(lessonId)]);
  return { ok: true };
}

// ───────── саппорт и учитель: свои группы (groups.list ограничен областью сотрудника, server/scope.js)
// Вопросы без ответа, старые сверху. Убранные из группы не попадают
export async function open() {
  const people = new Map((await groups.list()).flatMap((g) => g.students.map((s) => [s.id, { name: s.fullName, group: g.title }])));
  if (!people.size) return [];
  const rows = await (await getDb()).all('SELECT * FROM work_questions WHERE reply IS NULL ORDER BY at, id');
  return rows.filter((r) => people.has(r.student_id)).map((r) => ({ ...out(r), studentId: r.student_id, ...people.get(r.student_id), lesson: lessonName(r.lesson_id), partName: PART_NAME[r.part] }));
}
async function rowOf(id) {
  const r = await (await getDb()).get('SELECT * FROM work_questions WHERE id = ?', [String(id || '')]);
  if (!r) throw new HttpError(404, 'Вопрос не найден');
  return r;
}
// один вопрос: что спрашивал раньше по этому заданию и последняя сданная работа (может быть новее вопроса)
export async function view(id) {
  const r = await rowOf(id);
  const st = await (await getDb()).get('SELECT s.full_name, g.title FROM students s LEFT JOIN study_groups g ON g.id = s.group_id WHERE s.id = ?', [r.student_id]);
  return { ...out(r), studentId: r.student_id, name: st?.full_name || '', group: st?.title || '', lesson: lessonName(r.lesson_id), partName: PART_NAME[r.part],
    earlier: (await ofStudent(r.student_id, r.lesson_id)).filter((x) => x.part === r.part && x.id !== r.id && x.reply), workId: await latestId(r.student_id, r.lesson_id, r.part) };
}
// seen — время ответа, который видел сотрудник (0, если ответа не было): второй ответ не стирает чужой молча
export async function reply(user, id, body = {}, now = Date.now()) {
  const text = textOf(body.text, 'Напишите ответ'), r = await rowOf(id);
  const ch = await (await getDb()).run('UPDATE work_questions SET reply = ?, reply_by = ?, reply_by_name = ?, reply_at = ?, reply_seen_at = NULL WHERE id = ? AND COALESCE(reply_at, 0) = ?',
    [text, user?.id || null, user?.name || null, now, r.id, Number(body.seen) || 0]);
  if (!ch.changes) throw new HttpError(409, `На этот вопрос уже ответил(а) ${(await rowOf(id)).reply_by_name || 'другой сотрудник'}`, { reason: 'answered' });
  return view(r.id);
}
