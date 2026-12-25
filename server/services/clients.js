// «С кем связаться» — главный экран менеджера по работе с клиентами (24.12, роль client; Кирилл: «Именно по этой роли надо, что бы
// приходили "надо связаться". ( Это студенты, которые не ходят 2 и более занятий подряд ). + есть договора… Если не подписали, тоже
// надо список с кем связаться и ОБЯЗАТЕЛЬНО надо, что бы было это делать комфортно Айшооле»).
// Список считается заново при каждом открытии: кто пропустил 2+ занятия подряд сейчас (пришёл или отпросился — ушёл из списка сам)
// и чей договор CRM отметила неподписанным. Отметка «Связался» с итогом — строка student_contacts (contacts.js): ученик уходит
// из списка, пока не пропустит новое занятие; «не отвечает» возвращает его через день. Данных — только для связи: имя, группа,
// причина, телефоны ученика и родителя.
import { getDb } from '../db.js';
import { HttpError } from '../http.js';
import * as contacts from './contacts.js';
import { callName } from './groups.js';
import { absentRuns } from './notices.js';
import { TZ } from './attendance.js';

const DAY = 86_400_000;
const today = (ms) => new Date(ms).toLocaleDateString('en-CA', { timeZone: TZ() });

// подряд пропущенные в конце: [{ startedAt, status }] по времени → последние занятия со статусом absent
export function missedRun(list) {
  let n = 0;
  while (n < list.length && list[list.length - 1 - n].status === 'absent') n++;
  return list.slice(list.length - n);
}

// причина закрыта отметкой: связались после последнего пропуска; «не отвечает» — только на сутки
export const handled = (c, since, now) => !!c && c.at >= since && !(c.outcome === 'no_answer' && now - c.at >= DAY);

export async function board(user, now = Date.now()) {
  const db = await getDb();
  const why = new Map(); // id ученика → { missed: [даты], contract: true }
  for (const r of await absentRuns(now)) {
    const run = missedRun(r.list);
    if (run.length >= 2) why.set(r.s.studentId, { missed: run.map((x) => x.startedAt) });
  }
  // договор: только явное «не подписан» от CRM (0); пусто — CRM ещё не сообщала. Ученик CRM без места в группе — не в списке:
  // shortcut: отметка «связался» привязана к ученику группы; понадобится звонить и тем, кто без группы — отметку по коду CRM
  for (const { sid } of await db.all(`SELECT COALESCE(c.student_id, a.student_id) AS sid FROM crm_codes c
      LEFT JOIN student_accounts a ON a.crm_code = c.code WHERE c.contract_signed = 0`)) {
    if (sid) why.set(sid, { ...why.get(sid), contract: true });
  }
  const ids = [...why.keys()];
  const studs = ids.length ? await db.all(`SELECT s.id, s.full_name, s.first_name, s.phone, s.parent_name, s.parent_phone, g.title
    FROM students s JOIN study_groups g ON g.id = s.group_id WHERE s.archived = 0 AND g.archived = 0 AND s.id IN (${ids.map(() => '?').join(', ')})`, ids) : [];
  const last = await contacts.latest(ids, now);
  const todo = studs.map((s) => {
    const w = why.get(s.id), c = last[s.id] || null;
    if (handled(c, w.missed ? w.missed.at(-1) : 0, now)) return null;
    return { id: s.id, name: s.full_name, firstName: callName(s.full_name), group: s.title, phone: s.phone || null, parentName: s.parent_name || null, parentPhone: s.parent_phone || null,
      missed: w.missed || [], contract: !!w.contract, ...(c?.outcome === 'no_answer' ? { noAnswerAt: c.at } : {}) };
  }).filter(Boolean).sort((a, b) => b.missed.length - a.missed.length || a.name.localeCompare(b.name, 'ru'));
  // «Сделано сегодня»: отметки с итогом этого сотрудника за сегодняшний день (время Бишкека)
  const mine = await db.all(`SELECT c.student_id, c.outcome, c.note, c.at, s.full_name, g.title FROM student_contacts c
    JOIN students s ON s.id = c.student_id JOIN study_groups g ON g.id = s.group_id
    WHERE c.by_uid = ? AND c.outcome IS NOT NULL AND c.at >= ? ORDER BY c.at DESC`, [String(user.id), now - 2 * DAY]);
  const done = mine.filter((r) => today(Number(r.at)) === today(now))
    .map((r) => ({ id: r.student_id, name: r.full_name, group: r.title, outcome: r.outcome, outcomeText: contacts.OUTCOMES[r.outcome] || '', note: r.note || '', at: Number(r.at) }));
  return { todo, done, outcomes: contacts.OUTCOMES };
}

// «Связался» с итогом: итог обязателен, у «другое» — и заметка (иначе непонятно, что было)
export async function contact(studentId, user, { outcome, note } = {}, now = Date.now()) {
  if (!contacts.OUTCOMES[outcome]) throw new HttpError(400, 'Выберите, чем закончился разговор', { field: 'outcome' });
  if (outcome === 'other' && !String(note ?? '').trim()) throw new HttpError(400, 'Напишите коротко, о чём договорились', { field: 'note' });
  return contacts.mark(studentId, user, note, now, outcome);
}
