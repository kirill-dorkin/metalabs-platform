// История обучения ученика (24.12, Кирилл: «История обучения ученика должна быть… перевод, повторное обучение, заморозка ( с причинами
// и со сроком ), отчисленный и пропавший»). Журнал study_events: строки не удаляются и не правятся. Пишут его там, где это происходит:
// перевод (merge.js moveStudent, и из CRM), уход и возврат (groups.js updateStudent), повторное обучение (merge.js restudy), объединение групп (merge.js).
// С 26.12 у перевода, возврата и повторного обучения причина обязательна (MOVE, BACK, RESTUDY в web/app/validate.js); не человек — SYSTEM
// Срок заморозки: после даты ученик сам не возвращается, менеджер видит «срок заморозки вышел» (overdue) и решает сам
import crypto from 'node:crypto';
import { getDb } from '../db.js';

export const KINDS = { move: 'Перевод', restudy: 'Повторное обучение', freeze: 'Заморозка', unfreeze: 'Разморозка', expel: 'Отчислен(а)', lost: 'Пропал(а)', return: 'Возвращён(а) в группу' };
export const CRM = { id: 'crm', name: 'CRM', role: 'crm' };

// вид события по причине ухода из группы (LEAVE в web/app/validate.js)
export const leaveKind = (reason) => (reason === 'freeze' ? 'freeze' : reason === 'silent' ? 'lost' : 'expel');

// 26.12: названия групп пишутся в момент события: группу потом переименовывают (CRM, «Связать с прежней группой»), а в истории было «Fullstack-15 → Fullstack-15»
export async function add(db, e, now = Date.now()) {
  const by = e.by || null;
  const title = async (id) => (id ? (await db.get('SELECT title FROM study_groups WHERE id = ?', [id]))?.title || null : null);
  await db.run(`INSERT INTO study_events (id, student_id, kind, from_group, to_group, reason, note, since, until, other_student, by_uid, by_name, by_role, at, from_title, to_title)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  [crypto.randomBytes(9).toString('base64url'), e.studentId, e.kind, e.from || null, e.to || null, e.reason || null, e.note || null,
    e.since || null, e.until || null, e.other || null, by ? String(by.id) : null, by ? String(by.name || 'Сотрудник') : null, by ? String(by.role || '') : null, now,
    e.fromTitle ?? await title(e.from), e.toTitle ?? await title(e.to)]);
}

// Лента ученика, свежие сверху. Повторное обучение — новая запись ученика: лента общая для прежней и новой.
// Переводы до 24.12 (student_moves) и уход до 24.12 (students.left_*) тоже показываются, чтобы лента не начиналась с пустого
export async function list(studentId) {
  const db = await getDb();
  const ids = new Set([String(studentId)]);
  for (let i = 0, n = 0; i < 5 && n !== ids.size; i++) {
    n = ids.size;
    const q = [...ids].map(() => '?').join(', ');
    const rows = await db.all(`SELECT student_id, other_student FROM study_events WHERE kind = 'restudy' AND (student_id IN (${q}) OR other_student IN (${q}))`, [...ids, ...ids]);
    for (const r of rows) { ids.add(r.student_id); ids.add(r.other_student); }
  }
  const q = [...ids].map(() => '?').join(', ');
  const ev = (await db.all(`SELECT * FROM study_events WHERE student_id IN (${q})`, [...ids])).map((r) => ({
    kind: r.kind, studentId: r.student_id, other: r.other_student || '', from: r.from_group, to: r.to_group, reason: r.reason || '', note: r.note || '',
    since: Number(r.since) || 0, until: Number(r.until) || 0, by: r.by_name || '', role: r.by_role || '', at: Number(r.at), fromTitle: r.from_title || '', toTitle: r.to_title || '' }));
  const seen = new Set(ev.map((e) => e.studentId + e.at)); // перевод из student_moves в тот же миг, что строка журнала, — та же история (объединение групп)
  for (const m of await db.all(`SELECT student_id, from_group, to_group, at FROM student_moves WHERE student_id IN (${q})`, [...ids]))
    if (!seen.has(m.student_id + Number(m.at))) ev.push({ kind: 'move', studentId: m.student_id, from: m.from_group, to: m.to_group, reason: '', note: '', since: 0, until: 0, by: '', role: '', at: Number(m.at) });
  for (const s of await db.all(`SELECT id, group_id, left_reason, left_note, left_at FROM students WHERE archived = 1 AND left_at IS NOT NULL AND id IN (${q})`, [...ids]))
    if (!ev.some((e) => e.studentId === s.id && e.at >= Number(s.left_at)) && s.left_reason !== 'done')
      ev.push({ kind: leaveKind(s.left_reason), studentId: s.id, from: s.group_id, to: null, reason: s.left_reason === 'freeze' ? '' : s.left_reason || '', note: s.left_note || '', since: 0, until: 0, by: '', role: '', at: Number(s.left_at) });
  const gids = [...new Set(ev.flatMap((e) => [e.from, e.to]).filter(Boolean))];
  const titles = gids.length ? Object.fromEntries((await db.all(`SELECT id, title FROM study_groups WHERE id IN (${gids.map(() => '?').join(', ')})`, gids)).map((g) => [g.id, g.title])) : {};
  return ev.sort((a, b) => b.at - a.at).map((e) => ({ ...e, fromTitle: e.fromTitle || titles[e.from] || '', toTitle: e.toTitle || titles[e.to] || '' }));
}

// Когда ученика не было в группе (заморозка, отчислен, пропал) и он потом вернулся: Map ученик → [[с, по]]. Занятия и долги этих дней
// не его (27.12: вернувшийся с заморозки сразу попадал в «не ходит»). Ушёл и не вернулся — его и так нет в списке группы
export async function awayOf(db, ids) {
  const out = new Map(), open = new Map();
  if (!ids.length) return out;
  const rows = await db.all(`SELECT student_id, kind, at FROM study_events WHERE kind IN ('freeze', 'expel', 'lost', 'unfreeze', 'return') AND student_id IN (${ids.map(() => '?').join(', ')}) ORDER BY at`, ids);
  for (const r of rows) {
    const id = r.student_id;
    if (!['unfreeze', 'return'].includes(r.kind)) { if (!open.has(id)) open.set(id, Number(r.at)); continue; }
    if (open.has(id)) { out.set(id, [...(out.get(id) || []), [open.get(id), Number(r.at)]]); open.delete(id); }
  }
  return out;
}

// Заморожены, и срок вышел: последняя заморозка ученика с датой «до», которая уже наступила (менеджеру: «Ученики»)
export async function overdue(now = Date.now()) {
  const db = await getDb();
  const rows = await db.all(`SELECT s.id, s.full_name, s.group_id, e.until FROM students s JOIN study_events e ON e.student_id = s.id AND e.kind = 'freeze'
    WHERE s.archived = 1 AND s.left_reason = 'freeze' AND e.until IS NOT NULL AND e.until <= ?
      AND e.at = (SELECT MAX(at) FROM study_events x WHERE x.student_id = s.id AND x.kind = 'freeze')`, [now]);
  return rows.map((r) => ({ id: r.id, fullName: r.full_name, groupId: r.group_id, until: Number(r.until) })).sort((a, b) => a.until - b.until);
}

export const frozenNow = async (id) => !!(await (await getDb()).get("SELECT 1 AS x FROM students WHERE id = ? AND archived = 1 AND left_reason = 'freeze'", [String(id)]));
