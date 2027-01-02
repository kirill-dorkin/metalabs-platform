// Объединение групп (решение преподавателя 14.11.2026: в CRM компании этого нет — делаем у себя).
// Была 14 группа, через месяц стартовала 15, потом их объединили: ученики одной группы переходят в другую целиком.
//   • ученики — со всей историей (тесты, навыки, практика по ученику), устройствами и кодами (совпал код — новый, преподавателю — список);
//   • прошлые занятия не переписываются: занятия старой группы — с её учениками, в новой группе ученики считаются с момента объединения;
//   • продолжает выбранная группа: её программа и расписание (следующий урок можно задать сразу); ссылки уроков старой группы
//     (уже вставленные в CRM) ведут в объединённую; старая группа — в архиве с пометкой; объединение можно отменить.
import crypto from 'node:crypto';
import { getDb } from '../db.js';
import { HttpError } from '../http.js';
import * as groups from './groups.js';
import * as program from './program.js';
import * as history from './history.js';
import { assertApart, tellClash } from './extra.js';
import { mergedInto } from './crm-groups.js';
import { checkFreeze, checkWhy, MOVE, RESTUDY, SYSTEM } from '../../web/app/validate.js';
import { canon } from '../../engine/lessons.js';

const MAX_STUDENTS = 80;
const newPin = () => String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');

async function pair(intoId, fromId) {
  if (!intoId || !fromId || intoId === fromId) throw new HttpError(400, 'Выберите другую группу');
  const into = await groups.get(intoId, { withArchived: true });
  const from = await groups.get(fromId, { withArchived: true });
  if (into.archived || from.archived) throw new HttpError(409, 'Группа в архиве — сначала верните её из архива');
  const names = new Set(into.students.map((s) => s.key));
  const dupes = from.students.filter((s) => names.has(s.key)).map((s) => s.fullName);
  const taken = new Set([...into.students, ...(into.archivedStudents || [])].map((s) => s.pin));
  const newCodes = [...from.students, ...(from.archivedStudents || [])].filter((s) => taken.has(s.pin)).map((s) => s.fullName);
  return { into, from, dupes, newCodes, total: into.count + from.count };
}

// Открытые итоговые тестирования группы: заново сопоставить «кто из списка сдавал» (список учеников изменился)
async function relinkExams(groupId) {
  try { const exam = await import('./exam.js'); await exam.syncGroupRoster(await groups.get(groupId, { withArchived: true })); } catch { /* итоговых нет */ }
}

// У обеих групп уже есть ссылка на один и тот же урок (ссылки создают заранее и вставляют в CRM) — после объединения
// урок один: ссылки склеиваются. Главная — та, по которой идёт трансляция, иначе ссылка продолжающей группы;
// остальные ведут в неё (ученики обеих групп попадают в одну трансляцию). Возвращает [[ссылка, куда ведёт], …].
async function sameLessonLinks(db, intoId, fromId, now) {
  const rows = await db.all('SELECT code, lesson_id, status, updated_at, created_at, group_id FROM live_rooms WHERE group_id IN (?, ?) AND alias_of IS NULL ORDER BY created_at DESC', [intoId, fromId]);
  const live = (r) => (r.status === 'live' || r.status === 'free') && now - Number(r.updated_at) < 6 * 3600_000;
  const byLesson = new Map();
  for (const r of rows) { const k = canon(r.lesson_id); if (!byLesson.has(k)) byLesson.set(k, []); byLesson.get(k).push(r); }
  const out = [];
  for (const list of byLesson.values()) {
    if (list.length < 2) continue;
    const main = list.find((r) => live(r) && r.group_id === intoId) || list.find(live) || list.find((r) => r.group_id === intoId) || list[0];
    for (const r of list) if (r !== main) out.push([r.code, main.code]);
  }
  return out;
}

// Что будет: сколько учеников перейдёт, у кого сменится код, что мешает
export async function preview(intoId, fromId) {
  const { into, from, dupes, newCodes, total } = await pair(intoId, fromId);
  const problems = [];
  if (dupes.length) problems.push(`Есть в обеих группах: ${dupes.join(', ')}. Уберите лишнего из одной группы («Ещё» → «Убрать из группы») и объедините снова.`);
  if (total > MAX_STUDENTS) problems.push(`Вместе ${total} учеников — больше ${MAX_STUDENTS}.`);
  return { into: { id: into.id, title: into.title, count: into.count }, from: { id: from.id, title: from.title, count: from.count }, total, newCodes, problems, ok: !problems.length };
}

// Объединить: from влить в into
export async function merge(intoId, fromId, { title, position, schedule } = {}, now = Date.now()) {
  const { into, from, dupes, total } = await pair(intoId, fromId);
  if (dupes.length) throw new HttpError(409, `Есть в обеих группах: ${dupes.join(', ')}. Уберите лишнего из одной группы и объедините снова.`);
  if (total > MAX_STUDENTS) throw new HttpError(409, `Вместе ${total} учеников — больше ${MAX_STUDENTS}.`);
  // новое расписание проверит setSchedule, он же вернёт всё назад
  if (!(Array.isArray(schedule) && schedule.length)) await assertApart([into], { kids: from.students.map((s) => s.id) });
  const db = await getDb();
  // целиком или никак (28.11): ошибка в конце (например, неверное расписание) или обрыв функции не оставят учеников в двух группах
  const r = await db.tx(() => mergeRows(db, into, from, { title, position, schedule }, now)).catch((e) => { groups.forgetGroup(into.id); groups.forgetGroup(from.id); throw e; });
  await relinkExams(into.id);
  return { ...r, group: await groups.get(into.id) };
}

async function mergeRows(db, into, from, { title, position, schedule }, now) {
  const taken = new Set([...into.students, ...(into.archivedStudents || [])].map((s) => s.pin));
  const moving = [...from.students, ...(from.archivedStudents || [])];
  const newCodes = [];
  for (const s of moving) {
    let pin = s.pin;
    if (taken.has(pin)) { do pin = newPin(); while (taken.has(pin)); newCodes.push({ id: s.id, name: s.fullName, pin }); }
    taken.add(pin);
    await db.run('INSERT INTO student_moves (student_id, from_group, to_group, from_since, at) VALUES (?, ?, ?, ?, ?)', [s.id, from.id, into.id, s.joinedAt || s.createdAt || 0, now]);
    await db.run('UPDATE students SET group_id = ?, joined_at = ?, pin = ? WHERE id = ?', [into.id, now, pin, s.id]);
    await db.run('UPDATE student_devices SET group_id = ? WHERE student_id = ?', [into.id, s.id]);
    await history.add(db, { studentId: s.id, kind: 'move', from: from.id, to: into.id, reason: 'merge' }, now); // 26.12: в истории причина, а не «перевод» без слов
  }
  // ссылки уроков старой группы (могли уже уйти в CRM) — в объединённую группу
  const rooms = (await db.all('SELECT code FROM live_rooms WHERE group_id = ?', [from.id])).map((r) => r.code);
  const aliases = await sameLessonLinks(db, into.id, from.id, now);
  if (rooms.length) await db.run(`UPDATE live_rooms SET group_id = ? WHERE code IN (${rooms.map(() => '?').join(', ')})`, [into.id, ...rooms]);
  for (const [code, to] of aliases) await db.run('UPDATE live_rooms SET alias_of = ? WHERE code = ?', [to, code]);
  // итоговые тестирования влитой группы, которые ещё не закреплены (не закрыты), — тоже в объединённую: иначе в них нет учеников
  const sessions = (await db.all('SELECT id FROM exam_sessions WHERE group_id = ? AND roster_frozen = 0', [from.id])).map((r) => r.id);
  if (sessions.length) await db.run(`UPDATE exam_sessions SET group_id = ? WHERE id IN (${sessions.map(() => '?').join(', ')})`, [into.id, ...sessions]);
  await db.run('UPDATE study_groups SET archived = 1 WHERE id = ?', [from.id]);
  const t = String(title || '').trim();
  if (t && t !== into.title) await groups.update(into.id, { title: t });
  const id = crypto.randomBytes(6).toString('base64url');
  await db.run('INSERT INTO group_merges (id, from_group, into_group, at, students, rooms, undone_at, sessions, aliases) VALUES (?, ?, ?, ?, ?, ?, NULL, ?, ?)',
    [id, from.id, into.id, now, JSON.stringify(moving.map((s) => s.id)), JSON.stringify(rooms), JSON.stringify(sessions), JSON.stringify(aliases.map(([code]) => code))]);
  groups.forgetGroup(into.id); groups.forgetGroup(from.id);
  if (position) await program.setPosition(into.id, position, now);
  if (Array.isArray(schedule) && schedule.length) await groups.setSchedule(into.id, schedule); // вместе — новое время (например, 19:00)
  return { id, moved: moving.length, newCodes };
}

// Отменить: ученики (кто ещё в объединённой группе) — обратно, ссылки — обратно, старая группа — из архива.
// Занятия, которые прошли вместе, остаются в истории объединённой группы — с этими учениками.
export async function undo(mergeId, now = Date.now()) {
  const db = await getDb();
  const m = await db.get('SELECT * FROM group_merges WHERE id = ?', [String(mergeId || '')]);
  if (!m) throw new HttpError(404, 'Объединение не найдено');
  if (m.undone_at) throw new HttpError(409, 'Объединение уже отменено');
  const from = await groups.find(m.from_group, { withArchived: true }), kids = JSON.parse(m.students || '[]');
  if (from) await assertApart([from], { kids: (await groups.get(m.into_group, { withArchived: true })).students.map((s) => s.id).filter((id) => kids.includes(id)) });
  const r = await db.tx(() => undoRows(db, m, now)).catch((e) => { groups.forgetGroup(m.into_group); groups.forgetGroup(m.from_group); throw e; });
  await relinkExams(m.into_group); await relinkExams(m.from_group);
  return r;
}

async function undoRows(db, m, now) {
  const ids = JSON.parse(m.students || '[]');
  const back = ids.length ? await db.all(`SELECT * FROM students WHERE group_id = ? AND id IN (${ids.map(() => '?').join(', ')})`, [m.into_group, ...ids]) : [];
  for (const s of back) {
    await db.run('INSERT INTO student_moves (student_id, from_group, to_group, from_since, at) VALUES (?, ?, ?, ?, ?)', [s.id, m.into_group, m.from_group, Number(s.joined_at) || Number(m.at), now]);
    await db.run('UPDATE students SET group_id = ?, joined_at = ? WHERE id = ?', [m.from_group, now, s.id]);
    await db.run('UPDATE student_devices SET group_id = ? WHERE student_id = ?', [m.from_group, s.id]);
    await history.add(db, { studentId: s.id, kind: 'move', from: m.into_group, to: m.from_group, reason: 'unmerge' }, now);
  }
  const rooms = JSON.parse(m.rooms || '[]');
  const aliases = JSON.parse(m.aliases || '[]');
  if (aliases.length) await db.run(`UPDATE live_rooms SET alias_of = NULL WHERE code IN (${aliases.map(() => '?').join(', ')})`, aliases);
  if (rooms.length) await db.run(`UPDATE live_rooms SET group_id = ? WHERE group_id = ? AND code IN (${rooms.map(() => '?').join(', ')})`, [m.from_group, m.into_group, ...rooms]);
  const sessions = JSON.parse(m.sessions || '[]');
  if (sessions.length) await db.run(`UPDATE exam_sessions SET group_id = ? WHERE group_id = ? AND roster_frozen = 0 AND id IN (${sessions.map(() => '?').join(', ')})`, [m.from_group, m.into_group, ...sessions]);
  await db.run('UPDATE study_groups SET archived = 0 WHERE id = ?', [m.from_group]);
  await db.run('UPDATE group_merges SET undone_at = ? WHERE id = ?', [now, m.id]);
  groups.forgetGroup(m.into_group); groups.forgetGroup(m.from_group);
  return { ok: true, back: back.length, from: m.from_group, into: m.into_group };
}

// Для страницы группы: во что влита (архивная) и что в неё влито
export async function mergesOf(groupId) {
  const db = await getDb();
  let rows = [];
  try { rows = await db.all('SELECT * FROM group_merges WHERE (from_group = ? OR into_group = ?) AND undone_at IS NULL ORDER BY at DESC', [groupId, groupId]); } catch { return { into: null, from: [] }; }
  const title = async (id) => { const g = await groups.find(id, { withArchived: true }); return g ? g.title : 'группа'; };
  const intoRow = rows.find((r) => r.from_group === groupId);
  return {
    into: intoRow ? { id: intoRow.id, group: intoRow.into_group, title: await title(intoRow.into_group), at: Number(intoRow.at) } : null,
    from: await Promise.all(rows.filter((r) => r.into_group === groupId).map(async (r) => ({ id: r.id, group: r.from_group, title: await title(r.from_group), at: Number(r.at), students: JSON.parse(r.students || '[]').length }))),
  };
}

// ───────── Перевести одного ученика в другую группу (29.11, Кирилл: «менеджер мог переводить ученика между группами»).
// Как при объединении: история (тесты, навыки, практика, прошлые занятия в старой группе) остаётся при ученике, устройства — тоже;
// код сохраняется, если в новой группе такого нет. Для удержания (retention.js): в старой группе — слился, в новой — переведённый.
// why (26.12): причина из MOVE от менеджера, обязательна; { system } — меняет не человек (SYSTEM: связь групп с CRM); перевод из CRM — 'crm'
export async function moveStudent(studentId, toGroupId, now = Date.now(), by = null, why = {}) {
  const db = await getDb();
  const s = await db.get('SELECT * FROM students WHERE id = ?', [String(studentId || '')]);
  if (!s) throw new HttpError(404, 'Ученик не найден');
  const W = by?.role === 'crm' ? { reason: 'crm', note: '' } : SYSTEM[why.system] ? { reason: why.system, note: '' } : checkWhy(MOVE, why);
  if (W.error) throw new HttpError(400, W.error, { field: 'reason' });
  if (Number(s.archived)) throw new HttpError(409, 'Ученик убран из группы: сначала верните его');
  if (s.group_id === toGroupId) throw new HttpError(400, 'Ученик уже в этой группе', { field: 'groupId' });
  const into = await groups.get(String(toGroupId || ''), { withArchived: true });
  if (into.archived) throw new HttpError(409, 'Группа в архиве: выберите другую', { field: 'groupId' });
  if (into.students.some((x) => x.key === s.name_key)) throw new HttpError(409, `В группе «${into.title}» уже есть ${s.full_name}`, { field: 'groupId' });
  if (into.count >= MAX_STUDENTS) throw new HttpError(409, `В группе «${into.title}» уже ${MAX_STUDENTS} учеников`, { field: 'groupId' });
  // 26.12: группа в CRM решает всё (crm-groups.js seat): перевод мимо CRM следующий обмен вернул бы обратно — «туда-обратно» в истории
  if (W.reason !== 'crm' && !SYSTEM[W.reason]) {
    const c = await crmGroupOf(db, s.id);
    if (c && c.id !== into.id) throw new HttpError(409, `В CRM ученик в группе «${c.title}». Переведите его в CRM: LMS переставит сама`, { field: 'groupId' });
  }
  const auto = W.reason === 'crm' || !!SYSTEM[W.reason];
  if (!auto) await assertApart([into], { kids: [s.id], field: 'groupId' });
  const taken = new Set([...into.students, ...(into.archivedStudents || [])].map((x) => x.pin));
  let pin = s.pin;
  while (taken.has(pin)) pin = newPin();
  await db.tx(async () => {
    await db.run('INSERT INTO student_moves (student_id, from_group, to_group, from_since, at) VALUES (?, ?, ?, ?, ?)', [s.id, s.group_id, into.id, Number(s.joined_at) || Number(s.created_at) || 0, now]);
    await db.run('UPDATE students SET group_id = ?, joined_at = ?, pin = ? WHERE id = ?', [into.id, now, pin, s.id]);
    await db.run('UPDATE student_devices SET group_id = ? WHERE student_id = ?', [into.id, s.id]);
    await history.add(db, { studentId: s.id, kind: 'move', from: s.group_id, to: into.id, reason: W.reason, note: W.note, by }, now);
  }).finally(() => { groups.forgetGroup(into.id); groups.forgetGroup(s.group_id); });
  await relinkExams(into.id); await relinkExams(s.group_id);
  if (auto) await tellClash(s.id, into);
  return { ok: true, from: s.group_id, into: into.id, title: into.title, newPin: pin !== s.pin ? pin : null };
}

// группа CRM, в которой ученик по составу CRM (crm_members), если она есть в LMS и не в архиве: туда его поставит seat
async function crmGroupOf(db, studentId) {
  const r = await db.get(`SELECT g.id FROM crm_members m JOIN study_groups g ON g.crm_id = m.group_crm JOIN crm_codes c ON c.code = m.code
    LEFT JOIN student_accounts a ON a.crm_code = m.code WHERE COALESCE(a.student_id, c.student_id) = ? LIMIT 1`, [studentId]);
  return r && db.get('SELECT id, title FROM study_groups WHERE id = ? AND archived = 0', [(await mergedInto(db))(r.id)]); // влитая группа — это объединённая (27.12)
}

// ───────── Заморозка (24.12, Кирилл: «заморозка ( с причинами и со сроком )»): уход из группы с причиной freeze (для удержания —
// в пользу учителя, retention.js), причина заморозки и срок — в истории обучения. Разморозка — обычный возврат в группу
export async function freeze(studentId, body, by = null, now = Date.now()) {
  const db = await getDb();
  const s = await db.get('SELECT id, group_id, archived, left_reason FROM students WHERE id = ?', [String(studentId || '')]);
  if (!s) throw new HttpError(404, 'Ученик не найден');
  const again = Number(s.archived) && s.left_reason === 'freeze'; // уже заморожен: новый срок (продление) — новой строкой в истории
  if (Number(s.archived) && !again) throw new HttpError(409, 'Ученик уже не в группе: сначала верните его');
  const F = checkFreeze(body, now);
  if (F.error) throw new HttpError(400, F.error, { field: !F.why || (F.why === 'other' && !F.note) ? 'why' : 'until' });
  const st = await groups.updateStudent(s.id, { archived: true, leftReason: 'freeze', leftNote: F.note }, now, { by, why: F.why, until: F.until });
  if (again) await history.add(db, { studentId: s.id, kind: 'freeze', from: s.group_id, reason: F.why, note: F.note, since: now, until: F.until, by }, now);
  return st;
}

// ───────── Повторное обучение (24.12, Кирилл: «когда полностью всё прошел, закончил курс, получил сертификат и хочет заново пройти»).
// Новая запись ученика в новой группе: курс с нуля, новый код. Прежняя запись (тесты, посещаемость, прогресс) остаётся как была,
// уходит в архив с причиной «Закончил(а) курс» (для удержания учителя — в его пользу, retention.js). Аккаунт и код CRM переходят
// на новую запись. Лента истории общая для обеих (history.js list)
export async function restudy(studentId, toGroupId, by = null, now = Date.now(), why = {}) {
  const db = await getDb();
  const s = await db.get('SELECT * FROM students WHERE id = ?', [String(studentId || '')]);
  if (!s) throw new HttpError(404, 'Ученик не найден');
  const W = checkWhy(RESTUDY, why); // 26.12: причина обязательна
  if (W.error) throw new HttpError(400, W.error, { field: 'reason' });
  if (s.group_id === toGroupId) throw new HttpError(400, 'Выберите новую группу: в прежней остаётся пройденный курс', { field: 'groupId' });
  const into = await groups.get(String(toGroupId || ''), { withArchived: true });
  if (into.archived) throw new HttpError(409, 'Группа в архиве: выберите другую', { field: 'groupId' });
  if ([...into.students, ...(into.archivedStudents || [])].some((x) => x.key === s.name_key)) throw new HttpError(409, `В группе «${into.title}» уже есть ${s.full_name}`, { field: 'groupId' });
  if (into.count >= MAX_STUDENTS) throw new HttpError(409, `В группе «${into.title}» уже ${MAX_STUDENTS} учеников`, { field: 'groupId' });
  const taken = new Set([...into.students, ...(into.archivedStudents || [])].map((x) => x.pin));
  let pin; do pin = newPin(); while (taken.has(pin));
  const id = groups.uid();
  await db.tx(async () => {
    await db.run(`INSERT INTO students (id, group_id, last_name, first_name, middle_name, full_name, name_key, study_mode, archived, created_at, joined_at, pin,
      phone, birth_date, parent_name, parent_phone, enrolled_at, aim, chose, chose_note, mode_set)
      SELECT ?, ?, last_name, first_name, middle_name, full_name, name_key, study_mode, 0, ?, ?, ?, phone, birth_date, parent_name, parent_phone, enrolled_at, aim, chose, chose_note, mode_set
      FROM students WHERE id = ?`, [id, into.id, now, now, pin, s.id]);
    if (!Number(s.archived)) await db.run("UPDATE students SET archived = 1, left_reason = 'done', left_note = NULL, left_at = ? WHERE id = ?", [now, s.id]);
    await db.run('UPDATE student_accounts SET student_id = ? WHERE student_id = ?', [id, s.id]);
    await db.run('UPDATE crm_codes SET student_id = ? WHERE student_id = ?', [id, s.id]);
    await db.run('UPDATE student_reviews SET student_id = ? WHERE student_id = ?', [id, s.id]); // отзыв и ответ на него — в кабинете, где ученик теперь (27.12)
    // личная ссылка и входы (телефон, приложение) ведут в новую запись: раньше ученик открывал кабинет, где курс закончен (02.01)
    await db.run('UPDATE students SET report_token = NULL WHERE id = ?', [s.id]);
    await db.run('UPDATE students SET report_token = ? WHERE id = ?', [s.report_token || null, id]);
    await db.run("UPDATE app_sessions SET subject = replace(subject, ?, ?) WHERE kind = 'student' AND subject LIKE ?", [s.id, id, s.id + '~%']);
    await history.add(db, { studentId: id, kind: 'restudy', from: s.group_id, to: into.id, other: s.id, reason: W.reason, note: W.note, by }, now);
  }).finally(() => { groups.forgetGroup(into.id); groups.forgetGroup(s.group_id); });
  await groups.forgetDevices(s.id);
  await relinkExams(into.id); await relinkExams(s.group_id);
  return { ok: true, id, into: into.id, title: into.title, pin };
}
