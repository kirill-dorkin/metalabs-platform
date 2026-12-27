// Группы из CRM (24.12, протокол CRM «Синхронизация групп» v1; Кирилл прислал файл LMS-groups.md: «Да, щас подключай»).
// Канал /groups читает тот же короткий сеанс, что и /students с /payments (crm-events.js sync): у канала своя позиция.
// CRM → LMS: карточка группы (название, архив, учитель и саппорт) и состав по кодам учеников.
// LMS → CRM: менеджер создал группу, переименовал, убрал в архив или вернул, сменил учителя или саппорта — команда с подтверждением.
// Ключ группы — постоянный UUID CRM (study_groups.crm_id); названия могут повторяться.
// Сотрудники CRM и LMS разные: связь staff.crm_id ставится сама по имени (одно совпадение) или когда менеджер сам выбирает учителя
// группе, у которой в CRM указан ещё не связанный сотрудник. Не связан — учителя в LMS не трогаем, менеджер видит имя из CRM.
// Шаги события не в одной транзакции (перевод и постановка в группу — свои транзакции), но каждый повторяем без вреда:
// событие помечается обработанным в конце, после сбоя оно придёт снова и доделается.
import crypto from 'node:crypto';
import { getDb } from '../db.js';
import * as groups from './groups.js';
import { notify, phoneOf } from './notices.js';
import { CRM } from './history.js';
import { HttpError } from '../http.js';
import { nameKey, nameWords } from './lesson.js';

export const TYPES = ['group.snapshot', 'group.created', 'group.updated', 'group.deleted', 'group.restored', 'group.members'];
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CODE_RE = /^[A-Za-z0-9]{6}$/;

export function check(name, ev) {
  const bad = (why) => { throw new Error(`CRM groups: событие ${ev?.id ?? '?'} отклонено: ${why}`); };
  if (!ev || typeof ev !== 'object') bad('не объект');
  if (!Number.isSafeInteger(ev.id) || ev.id < 0) bad('id');
  if (ev.type !== name || !TYPES.includes(ev.type)) bad('type');
  const g = ev.group;
  if (!g || !UUID_RE.test(g.id || '')) bad('group.id');
  if (typeof g.name !== 'string' || !g.name.trim()) bad('group.name');
  if (!Number.isSafeInteger(g.revision) || g.revision < 1) bad('group.revision');
  if (!Array.isArray(g.studentCodes) || g.studentCodes.some((c) => !CODE_RE.test(c))) bad('group.studentCodes');
  if (typeof g.archived !== 'boolean') bad('group.archived');
}

// Сотрудник LMS для сотрудника CRM: уже связан, или одно совпадение по имени среди преподавателей (имя CRM — «Айбек» или «Айбек Т.»)
async function staffFor(db, crmId, crmName) {
  if (!crmId) return null;
  const linked = await db.get('SELECT id FROM staff WHERE crm_id = ? AND active = 1', [crmId]);
  if (linked) return linked.id;
  const n = String(crmName || '').trim().toLowerCase().replace(/\s+/g, ' ');
  if (!n) return null;
  const same = (await db.all("SELECT id, name FROM staff WHERE active = 1 AND role IN ('teacher', 'support') AND crm_id IS NULL"))
    .filter((s) => { const m = s.name.trim().toLowerCase().replace(/\s+/g, ' '); return m === n || m.startsWith(n + ' ') || m.endsWith(' ' + n); });
  if (same.length !== 1) return null;
  await db.run('UPDATE staff SET crm_id = ? WHERE id = ?', [crmId, same[0].id]);
  return same[0].id;
}

// Группы, влитые в другую на платформе (merge.js; отменённые не считаем): CRM о слиянии не знает и присылает их как прежде. Без этого
// любое событие о влитой группе доставало её из архива и забирало учеников обратно (27.12)
export async function mergedInto(db) {
  const to = new Map((await db.all('SELECT from_group, into_group FROM group_merges WHERE undone_at IS NULL ORDER BY at')).map((m) => [m.from_group, m.into_group]));
  return (id) => { const seen = new Set(); while (to.has(id) && !seen.has(id)) { seen.add(id); id = to.get(id); } return id; };
}

// Карточка: найти группу по crm_id; нет — связать с группой LMS того же названия, которую ещё не связали (созданной менеджером до
// подключения, как «15 группа»); иначе завести новую
async function card(db, g, now) {
  let r = await db.get('SELECT id, title, teacher_id, support_id, crm_revision FROM study_groups WHERE crm_id = ?', [g.id]);
  const title = g.name.trim().replace(/\s+/g, ' ').slice(0, 120);
  if (!r) {
    r = (await db.all('SELECT id, title, teacher_id, support_id, crm_revision FROM study_groups WHERE crm_id IS NULL AND archived = 0 AND (is_test IS NULL OR is_test = 0)'))
      .find((x) => x.title.trim().toLowerCase() === title.toLowerCase());
    // название другое («JS 15» и «15 группа»), но ученики этой группы CRM уже сидят в одной группе LMS без связи — это она
    if (!r && g.studentCodes.length) {
      const q = g.studentCodes.map(() => '?').join(', ');
      const ids = (await db.all(`SELECT DISTINCT s.group_id FROM students s WHERE s.archived = 0 AND s.id IN (
        SELECT a.student_id FROM student_accounts a WHERE a.crm_code IN (${q}) UNION SELECT c.student_id FROM crm_codes c WHERE c.code IN (${q}))`, [...g.studentCodes, ...g.studentCodes])).map((x) => x.group_id);
      if (ids.length === 1) r = await db.get('SELECT id, title, teacher_id, support_id, crm_revision FROM study_groups WHERE id = ? AND crm_id IS NULL AND (is_test IS NULL OR is_test = 0)', [ids[0]]);
    }
    if (r) await db.run('UPDATE study_groups SET crm_id = ? WHERE id = ?', [g.id, r.id]);
    else {
      r = { id: crypto.randomUUID(), title, teacher_id: null, support_id: null, crm_revision: 0 };
      await db.run('INSERT INTO study_groups (id, title, roster, created_at, archived, crm_id) VALUES (?, ?, ?, ?, ?, ?)', [r.id, title, '[]', now, g.archived ? 1 : 0, g.id]);
      if (!g.archived) await notify({ id: `crm-new-group:${g.id}`, kind: 'pay', title: 'Новая группа из CRM: урок и расписание', text: `Группа «${title}» пришла из CRM. Укажите, на каком уроке группа, и её расписание: без этого у её учеников «0 уроков пройдено» и «занятие не запланировано».`, href: `/manager/#/groups/${r.id}`, at: now, to: 'managers', group: r.id }, db);
    }
  }
  if (Number(r.crm_revision) > g.revision) return r.id; // старая карточка (ответ команды пришёл раньше события) — не откатывать
  const teacher = (await staffFor(db, g.mentorId, g.mentor)) || r.teacher_id; // CRM без учителя или он не связан — оставить того, что в LMS
  let support = (await staffFor(db, g.supportId, g.support)) || r.support_id;
  if (support === teacher) support = r.support_id === teacher ? null : r.support_id;
  const started = g.startsOn ? Date.parse(g.startsOn + 'T00:00:00+06:00') : null;
  await db.run(`UPDATE study_groups SET title = ?, archived = ?, teacher_id = ?, support_id = ?, crm_revision = ?, crm_mentor = ?, crm_support = ?,
    started_at = COALESCE(started_at, ?) WHERE id = ?`,
  [title, g.archived || (await mergedInto(db))(r.id) !== r.id ? 1 : 0, teacher, support, g.revision, g.mentorId ? JSON.stringify({ id: g.mentorId, name: g.mentor || '' }) : null,
    g.supportId ? JSON.stringify({ id: g.supportId, name: g.support || '' }) : null, Number.isFinite(started) ? started : null, r.id]);
  groups.forgetGroup(r.id);
  return r.id;
}

// Состав: запомнить, в какой группе CRM каждый код (crm_members), убранных из этой группы — сигнал менеджеру
async function members(db, g, groupId, ev, now) {
  const before = (await db.all('SELECT code FROM crm_members WHERE group_crm = ?', [g.id])).map((r) => r.code);
  const keep = new Set(g.studentCodes), at = Math.min(Date.parse(ev.at) || now, now); // время решения в CRM, а не доставки: опоздавшее событие не отменяет заморозку (27.12)
  for (const c of g.studentCodes) await db.run('INSERT INTO crm_members (code, group_crm, at) VALUES (?, ?, ?) ON CONFLICT(code) DO UPDATE SET group_crm = excluded.group_crm, at = CASE WHEN crm_members.group_crm = excluded.group_crm THEN crm_members.at ELSE excluded.at END', [c, g.id, at]); // at — когда CRM поставила в эту группу; повтор того же состава время не двигает (seat)
  for (const c of before.filter((x) => !keep.has(x))) {
    const moved = await db.get('SELECT group_crm FROM crm_members WHERE code = ?', [c]);
    if (moved?.group_crm !== g.id) continue; // перевели: новая группа уже записала код
    await db.run('DELETE FROM crm_members WHERE code = ?', [c]);
    // ушёл ли и почему, решает менеджер (от этого зависит удержание и зарплата учителя), сами не отчисляем
    const who = await db.get('SELECT name FROM crm_codes WHERE code = ?', [c]);
    await notify({ id: `crm-left:${ev.id}:${c}`, kind: 'pay', title: 'CRM: убран(а) из группы', text: `${who?.name || 'Ученик'} (${await phoneOf(db, c)}) убран(а) в CRM из группы «${g.name}». Если ушёл или заморозил, отметьте это в LMS: «Отчислить» с причиной.`, href: '/manager/students', at: now, to: 'managers', group: groupId }, db);
  }
}

// Событие канала groups (crm-events.js apply его сюда отдаёт)
export async function apply(name, ev, now = Date.now()) {
  check(name, ev);
  const db = await getDb();
  if (await db.get('SELECT 1 AS x FROM crm_events WHERE id = ?', [ev.id])) return false;
  const id = await card(db, ev.group, now);
  await members(db, ev.group, id, ev, now);
  await db.tx(async () => {
    await db.run('INSERT INTO crm_events (id, channel, type, code, at, body, got_at) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO NOTHING', [ev.id, 'groups', ev.type, ev.group.id, ev.at || '', JSON.stringify(ev), now]);
    const pos = await db.get("SELECT since FROM crm_cursor WHERE channel = 'groups'");
    if (!pos || ev.id > Number(pos.since)) await db.run("INSERT INTO crm_cursor (channel, since) VALUES ('groups', ?) ON CONFLICT(channel) DO UPDATE SET since = excluded.since", [ev.id]);
  });
  return true;
}

// Один человек (25.12): те же слова в любом порядке («Айбек Токтогулов» и «Токтогулов Айбек») или то же без отчества.
// Одно слово — не ответ: «Алина» и «Асанова Алина» могут быть разными людьми
const PATRO = new Set(['уулу', 'кызы', 'улы', 'кизи']);
export function samePerson(a, b) {
  const [x, y] = [nameWords(a), nameWords(b)].sort((p, q) => p.length - q.length);
  if (x.length < 2) return false;
  if (x.length === y.length) return x.join(' ') === y.join(' ');
  return x.length === 2 && !x.some((w) => PATRO.has(w)) && x.every((w) => y.includes(w));
}

// Всё, что ученик сделал под второй записью, — на прежнюю. Ничего не удаляется: строка, для которой у прежней уже есть своя
// (тот же урок, тот же опрос), остаётся при архивной записи
const BY_ID = ['quiz_attempts', 'exam_attempts', 'self_answers', 'poll_events', 'lesson_questions', 'practice_attempts', 'kit_answers', 'extra_lessons',
  'typing_results', 'typing_live', 'away_log', 'speed_results', 'push_tokens', 'push_log', 'work_submissions', 'student_contacts', 'study_events', 'attendance_marks', 'enroll_invites', 'student_reviews', 'work_questions'];
const BY_KEY = { poll_answers: ['meeting_id', 'slide', 'round'], lesson_prep: ['group_id', 'lesson_id'], gitsim_progress: ['mission'], battle_plays: ['duel_id'], student_devices: ['device'] };
export async function joinInto(db, from, into, note, now) {
  await db.tx(async () => {
    for (const t of BY_ID) await db.run(`UPDATE ${t} SET student_id = ? WHERE student_id = ?`, [into.id, from.id]);
    for (const [t, keys] of Object.entries(BY_KEY)) await db.run(`UPDATE ${t} SET student_id = ? WHERE student_id = ? AND NOT EXISTS (SELECT 1 FROM ${t} o WHERE o.student_id = ? AND ${keys.map((k) => `o.${k} = ${t}.${k}`).join(' AND ')})`, [into.id, from.id, into.id]);
    // посещаемость: занятие, где уже есть прежняя запись (по ученику или имени), не трогаем
    await db.run('UPDATE attendance SET student_id = ?, name_key = ? WHERE student_id = ? AND NOT EXISTS (SELECT 1 FROM attendance o WHERE o.meeting_id = attendance.meeting_id AND (o.student_id = ? OR (o.name_key = ? AND o.name_key <> attendance.name_key)))',
      [into.id, into.name_key, from.id, into.id, into.name_key]);
    for (const c of ['a_id', 'b_id']) await db.run(`UPDATE battle_duels SET ${c} = ? WHERE ${c} = ? AND ${c === 'a_id' ? 'b_id' : 'a_id'} <> ?`, [into.id, from.id, into.id]);
    await db.run('UPDATE student_devices SET group_id = ? WHERE student_id = ?', [into.group_id, into.id]);
    // вход, код CRM, телефон и выбранный формат
    await db.run('UPDATE student_accounts SET student_id = ? WHERE student_id = ?', [into.id, from.id]);
    await db.run('UPDATE crm_codes SET student_id = ? WHERE student_id = ?', [into.id, from.id]);
    const f = await db.get('SELECT phone, study_mode, mode_set FROM students WHERE id = ?', [from.id]);
    if (f.phone) await db.run("UPDATE students SET phone = ? WHERE id = ? AND (phone IS NULL OR phone = '')", [f.phone, into.id]);
    if (Number(f.mode_set)) await db.run('UPDATE students SET study_mode = ?, mode_set = 1 WHERE id = ? AND mode_set = 0', [f.study_mode, into.id]);
    await db.run('UPDATE students SET archived = 0 WHERE id = ?', [into.id]);
    // причина «Добавлен по ошибке»: двойник не ушедший ученик, удержание и оплату учителя не меняет (retention.js)
    await db.run("UPDATE students SET archived = 1, left_reason = 'mistake', left_note = ?, left_at = ? WHERE id = ?", [note, now, from.id]);
  });
}

// Двойники в группах CRM (25.12): до правки порядка имени CRM заводила «Айбек Токтогулов» рядом с прежним «Токтогулов Айбек».
// Склеиваются сами, только когда сомнений нет: в одной группе ровно две такие записи, и вход или код CRM есть только у одной
export async function joinTwins(now = Date.now()) {
  const db = await getDb();
  await db.run("UPDATE students SET left_reason = 'mistake' WHERE left_reason = 'dup'"); // двойники от «Связать» до 25.12 считались в удержании ушедшими
  const rows = await db.all(`SELECT s.id, s.group_id, s.full_name, s.name_key, g.title, CASE WHEN EXISTS (SELECT 1 FROM student_accounts a WHERE a.student_id = s.id)
    OR EXISTS (SELECT 1 FROM crm_codes c WHERE c.student_id = s.id) THEN 1 ELSE 0 END AS linked
    FROM students s JOIN study_groups g ON g.id = s.group_id WHERE s.archived = 0 AND g.archived = 0 AND g.crm_id IS NOT NULL`);
  const out = [];
  for (const from of rows.filter((x) => Number(x.linked))) {
    const same = rows.filter((x) => x.group_id === from.group_id && x.id !== from.id && samePerson(x.full_name, from.full_name));
    if (same.length !== 1 || Number(same[0].linked)) continue;
    const into = same[0];
    if (rows.filter((x) => x.group_id === into.group_id && x.id !== into.id && samePerson(x.full_name, into.full_name)).length !== 1) continue;
    await joinInto(db, from, into, 'та же запись, что «' + into.full_name + '»', now);
    groups.forgetGroup(into.group_id);
    out.push({ from: from.id, into: into.id });
    await notify({ id: `crm-join:${from.id}`, kind: 'pay', title: 'Две записи ученика объединены', text: `${into.full_name}, ${into.title}: CRM завела вторую запись «${from.full_name}». Теперь это одна запись, прогресс сохранён.`, href: '/manager/students/' + into.id, at: now, to: 'managers', group: into.group_id }, db);
  }
  for (const id of new Set(out.map((x) => rows.find((r) => r.id === x.into).group_id))) {
    try { const exam = await import('./exam.js'); await exam.syncGroupRoster(await groups.get(id)); } catch (e) { console.error('join roster', e.message); }
  }
  return out;
}

// Фамилия ученику, который стоит в группе под одним именем: сам написал в кабинете или её дописала CRM.
// Прежняя запись с этим именем («Асанова Алина» без кода) — та же, если в новом имени есть имя из CRM
export async function setName(studentId, p, now = Date.now()) {
  const db = await getDb();
  const st = await db.get('SELECT id, group_id, first_name, last_name FROM students WHERE id = ?', [studentId]);
  if (!st || st.last_name) return;
  const full = groups.fullOf(p);
  const twin = (await db.all(`SELECT s.id, s.group_id, s.full_name, s.name_key FROM students s WHERE s.group_id = ? AND s.id <> ? AND s.archived = 0
    AND NOT EXISTS (SELECT 1 FROM student_accounts a WHERE a.student_id = s.id) AND NOT EXISTS (SELECT 1 FROM crm_codes c WHERE c.student_id = s.id)`, [st.group_id, st.id]))
    .filter((x) => samePerson(x.full_name, full));
  if (twin.length === 1 && nameWords(full).includes(nameWords(st.first_name)[0])) {
    await joinInto(db, st, twin[0], 'та же запись, что «' + twin[0].full_name + '»', now);
    groups.forgetGroup(st.group_id);
  } else await groups.updateStudent(st.id, p, now, { by: CRM });
  try { const exam = await import('./exam.js'); await exam.syncGroupRoster(await groups.get(st.group_id)); } catch (e) { console.error('name roster', e.message); }
}

// Расставить учеников по группам CRM (после каждого сеанса: код мог прийти в /students позже, чем состав в /groups).
// Только тех, кто не там: перевод (moveStudent, история остаётся при ученике), возврат убранного, новая запись по коду (placeCode).
// Группа в CRM решает всё (26.12, Кирилл: «Если например ученик в CRM: Fullstack-18, то у нас он в той же должен быть!»): похожее имя
// в группе больше не повод ждать менеджера. В CRM одно имя — ставим под ним, фамилию спросит кабинет (setName тогда и склеит с прежней
// записью без кода); полный тёзка другого ученика встаёт с буквой: «Адилет-Б» (freeName)
export async function seat({ moveStudent, placeCode, addStudent }) {
  const db = await getDb();
  const all = await db.all(`SELECT m.code, m.at, g.id AS group_id, c.name, c.student_id AS crm_student, a.student_id AS acc_student
    FROM crm_members m JOIN study_groups g ON g.crm_id = m.group_crm JOIN crm_codes c ON c.code = m.code
    LEFT JOIN student_accounts a ON a.crm_code = m.code`);
  const into = await mergedInto(db), open = new Set((await db.all('SELECT id FROM study_groups WHERE archived = 0')).map((x) => x.id));
  const rows = all.map((r) => ({ ...r, group_id: into(r.group_id) })).filter((r) => open.has(r.group_id));
  const out = { placed: 0, moved: 0, skipped: [] };
  for (const r of rows) {
    const sid = r.acc_student || r.crm_student;
    const st = sid ? await db.get('SELECT id, group_id, archived, last_name, left_at, name_key, full_name FROM students WHERE id = ?', [sid]) : null;
    try {
      // 27.12: побеждает более позднее решение. Менеджер заморозил, отчислил или записал заново уже после того, как CRM поставила
      // ученика в эту группу, — обмен не откатывает (раньше заморозка держалась до ближайшего сеанса). В CRM добавили или перевели снова — возвращаем
      if (st && Number(st.archived) && Number(st.left_at) >= Number(r.at)) continue;
      if (st && st.group_id !== r.group_id && await restudied(db, st.id, r.group_id, r.at)) continue;
      const full = groups.parseName(r.name || '');
      if (st && !st.last_name && full && !Number(st.archived)) { await setName(st.id, full); continue; } // CRM дописала фамилию; место проверит следующий сеанс
      if (st && st.group_id === r.group_id) {
        if (Number(st.archived)) { await groups.updateStudent(st.id, { archived: false }, Date.now(), { by: CRM, backReason: 'crm' }); out.placed++; }
        continue;
      }
      if (st) {
        // в новой группе уже есть такие фамилия и имя (27.12: перевод молча не случался). Другой ученик со своим кодом — встаёт с буквой,
        // как новичок; запись без кода может быть им же — решает менеджер
        const twin = await db.get(`SELECT s.id, CASE WHEN EXISTS (SELECT 1 FROM student_accounts a WHERE a.student_id = s.id) OR EXISTS (SELECT 1 FROM crm_codes c WHERE c.student_id = s.id) THEN 1 ELSE 0 END AS linked
          FROM students s WHERE s.group_id = ? AND s.name_key = ? AND s.archived = 0`, [r.group_id, st.name_key]);
        const p = twin && groups.parseName(st.full_name);
        if (twin && (!Number(twin.linked) || !p)) {
          await notify({ id: `crm-twin:${r.code}:${r.group_id}`, kind: 'pay', title: 'CRM: не получилось перевести', text: `${st.full_name} (${await phoneOf(db, r.code)}): в CRM ученик в другой группе, но там уже есть запись с такими же фамилией и именем. Проверьте, один ли это человек.`, href: `/manager/groups/${r.group_id}`, at: Date.now(), to: 'managers' }, db);
          out.skipped.push({ code: r.code, why: 'в новой группе тёзка без кода' });
          continue;
        }
        if (Number(st.archived)) await groups.updateStudent(st.id, { archived: false }, Date.now(), { by: CRM, backReason: 'crm' });
        if (twin) await groups.updateStudent(st.id, groups.parseName(await freeName(db, r.group_id, p, st.group_id)), Date.now(), { by: CRM });
        await moveStudent(st.id, r.group_id, Date.now(), CRM); out.moved++;
        await db.run('UPDATE crm_codes SET student_id = ? WHERE code = ?', [st.id, r.code]);
        continue;
      }
      try { await placeCode(r.code, r.group_id, addStudent, undefined, { single: true }); }
      catch (e) {
        if (e.status !== 409 || !full) throw e;
        await placeCode(r.code, r.group_id, addStudent, await freeName(db, r.group_id, full), { single: true }); // в группе тёзка с другим кодом
      }
      out.placed++;
    } catch (e) { out.skipped.push({ code: r.code, why: e.message }); }
  }
  out.joined = (await joinTwins()).length;
  return out;
}

// Менеджер записал ученика на курс заново из этой группы после того, как CRM поставила его в неё; повторов может быть несколько подряд
async function restudied(db, id, groupId, at) {
  for (let k = 0; id && k < 10; k++) {
    const e = await db.get("SELECT from_group, other_student, at FROM study_events WHERE student_id = ? AND kind = 'restudy' ORDER BY at DESC LIMIT 1", [id]);
    if (!e || Number(e.at) < Number(at)) return false;
    if (e.from_group === groupId) return true;
    id = e.other_student;
  }
  return false;
}

// Имя, которого в группе ещё нет: посещаемость и тесты различают учеников группы по двум первым словам. «Нурбек уулу Азамат» рядом
// с «Нурбек уулу Эмиром» — «Азамат Нурбек уулу»; полный тёзка — с буквой, как в школе. Не цифра: nameKey цифры выбрасывает
async function freeName(db, groupId, p, from = groupId) { // from — прежняя группа: имя меняется ещё в ней
  const full = groups.fullOf(p), rest = [p.firstName, p.middleName].filter(Boolean).join(' ').split(' ');
  const rows = await db.all('SELECT full_name, name_key FROM students WHERE group_id IN (?, ?)', [groupId, from]);
  const turned = [rest.at(-1), p.lastName, ...rest.slice(0, -1)].join(' ');
  const names = [...(rows.some((x) => samePerson(x.full_name, full)) ? [] : [turned]), ...[...'БВГДЕЖ'].map((l) => groups.fullOf({ ...p, firstName: `${p.firstName}-${l}` }))];
  const free = names.find((n) => !rows.some((x) => x.name_key === nameKey(n)));
  if (!free) throw new HttpError(409, `В группе слишком много тёзок «${full}»`);
  return free;
}

// Запись ученика по имени в группу (как «В группу» у менеджера: api.js addOne) — для placeCode
export async function addStudent(gid, name) {
  const exam = await import('./exam.js');
  if (!groups.parseName(name)) { const st = await groups.addSingle(gid, name); await exam.syncGroupRoster(await groups.get(gid)); return st; }
  const before = new Set((await groups.get(gid, { withArchived: true })).students.map((x) => x.id));
  const g = await groups.addStudents(gid, { students: name });
  await exam.syncGroupRoster(g);
  return g.students.find((x) => !before.has(x.id)) || g.students.find((x) => x.key === nameKey(name));
}

// ───────── Команды LMS → CRM. Сеанс на одну команду: подключиться, дождаться ready, отправить с подтверждением, отключиться.
// connect — io из socket.io-client (в тестах подмена). Ошибка CRM не отменяет действие в LMS: менеджер видит её текстом
export async function send(type, groupId, { fields, revision } = {}, { connect, tok, base, path } = {}) {
  const command = { requestId: crypto.randomUUID(), groupId, ...(revision != null ? { revision } : {}), ...(fields ? { fields } : {}) };
  return new Promise((resolve) => {
    const s = connect(`${base}/groups`, { path, transports: ['websocket'], auth: { token: tok }, autoConnect: false, reconnection: false, timeout: 10_000 });
    let done = false;
    const finish = (r) => { if (done) return; done = true; clearTimeout(cap); s.removeAllListeners?.(); s.disconnect?.(); resolve(r); };
    const cap = setTimeout(() => finish({ ok: false, code: 'timeout', message: 'CRM не ответила за 15 секунд' }), 15_000);
    s.on('connect_error', (e) => finish({ ok: false, code: 'connect', message: e.message }));
    s.on('ready', async () => {
      try { finish(await s.timeout(10_000).emitWithAck(type, command)); } catch (e) { finish({ ok: false, code: 'timeout', message: e.message }); }
    });
    s.connect?.();
  });
}

// Что отправить в CRM после действия менеджера в LMS. io — { connect, tok, base, path } из crm-events.js; без токена — ничего
export async function push(groupId, what, io) {
  if (!io?.tok) return null;
  const db = await getDb();
  const r = await db.get('SELECT id, title, archived, crm_id, crm_revision, teacher_id, support_id, crm_mentor, crm_support, started_at FROM study_groups WHERE id = ?', [String(groupId)]);
  if (!r || (r.crm_id == null && what !== 'create')) return null;
  const crmOf = async (staffId) => (staffId ? (await db.get('SELECT crm_id FROM staff WHERE id = ?', [staffId]))?.crm_id || undefined : null);
  let reply;
  if (what === 'create') {
    const day = new Date((Number(r.started_at) || Date.now()) + 6 * 3600_000).toISOString().slice(0, 10); // дата по Бишкеку
    const fields = { name: r.title, startsOn: day };
    const m = await crmOf(r.teacher_id), sp = await crmOf(r.support_id);
    if (m) fields.mentorId = m;
    if (sp) fields.supportId = sp;
    const id = crypto.randomUUID();
    reply = await send('group.create', id, { fields }, io);
    if (reply?.ok) await db.run('UPDATE study_groups SET crm_id = ? WHERE id = ?', [id, r.id]);
  } else if (what === 'archive') reply = await send(r.archived ? 'group.delete' : 'group.restore', r.crm_id, { revision: Number(r.crm_revision) }, io);
  else {
    const fields = {};
    if (what === 'title') fields.name = r.title;
    if (what === 'teacher') { const m = await crmOf(r.teacher_id); if (m !== undefined) fields.mentorId = m; }
    if (what === 'support') { const sp = await crmOf(r.support_id); if (sp !== undefined) fields.supportId = sp; }
    if (!Object.keys(fields).length) return null; // сотрудник не связан с CRM: отправлять нечего
    reply = await send('group.update', r.crm_id, { revision: Number(r.crm_revision), fields }, io);
  }
  if (reply?.ok && reply.group?.revision) await db.run('UPDATE study_groups SET crm_revision = ? WHERE id = ? AND (crm_revision IS NULL OR crm_revision < ?)', [reply.group.revision, r.id, reply.group.revision]);
  if (reply && !reply.ok) console.error('CRM groups', what, reply.code, reply.message);
  return reply?.ok ? { ok: true } : { ok: false, error: reply?.message || 'CRM не приняла изменение' };
}

// Менеджер выбрал учителя или саппорта группе, у которой в CRM указан ещё не связанный сотрудник: это и есть связь
export async function learnStaff(groupId, role) {
  const db = await getDb();
  const r = await db.get('SELECT teacher_id, support_id, crm_mentor, crm_support FROM study_groups WHERE id = ?', [String(groupId)]);
  const crm = r && JSON.parse((role === 'support' ? r.crm_support : r.crm_mentor) || 'null');
  const staffId = r && (role === 'support' ? r.support_id : r.teacher_id);
  if (!crm?.id || !staffId) return false;
  if (await db.get('SELECT 1 AS x FROM staff WHERE crm_id = ?', [crm.id])) return false;
  const res = await db.run('UPDATE staff SET crm_id = ? WHERE id = ? AND crm_id IS NULL', [crm.id, staffId]);
  return res.changes > 0;
}


// ───────── Связать группу CRM с прежней группой LMS (25.12, Кирилл: «прогресс … по тем что я в lms создавал просто названия друие у групп были»).
// Группа CRM пришла с другим названием, и LMS завела новую пустую: у её учеников нет пройденного. Менеджер выбирает прежнюю группу:
// она получает связь с CRM (название, учитель, версия) и сохраняет уроки и прогресс; ученики новой группы переходят в неё,
// совпавший по имени (порядок слов любой) — тот же человек: вход и код CRM переходят на прежнюю запись, новая уходит в архив с причиной «dup».
// Новая группа — в архив. Подсказка: прежние группы LMS без связи с CRM по числу совпавших имён
const anyOrder = async (s) => (await import('./lesson.js')).nameKey(s).split(' ').sort().join(' ');
export async function candidates(crmGroupId) {
  const db = await getDb();
  const g = await groups.get(crmGroupId);
  const keys = new Set(await Promise.all(g.students.map((x) => anyOrder(x.fullName))));
  const rows = await db.all('SELECT id, title, crm_id FROM study_groups WHERE archived = 0 AND (is_test IS NULL OR is_test = 0) AND id <> ?', [g.id]);
  const out = [];
  for (const r of rows) {
    const o = await groups.get(r.id);
    if (r.crm_id && o.students.length) continue; // связана с CRM и учится — это не прежняя
    let same = 0;
    for (const x of o.students) if (keys.has(await anyOrder(x.fullName))) same++;
    out.push({ id: r.id, title: r.title, students: o.students.length, same });
  }
  return out.sort((a, b) => b.same - a.same || a.title.localeCompare(b.title, 'ru'));
}
export async function linkLms(crmGroupId, lmsGroupId, now = Date.now()) {
  const db = await getDb();
  const neu = await db.get('SELECT * FROM study_groups WHERE id = ?', [String(crmGroupId)]);
  const old = await db.get('SELECT * FROM study_groups WHERE id = ?', [String(lmsGroupId)]);
  if (!neu || !neu.crm_id) throw new HttpError(400, 'Связать можно только группу из CRM');
  if (!old || Number(old.archived) || old.id === neu.id) throw new HttpError(400, 'Выберите прежнюю группу LMS', { field: 'groupId' });
  // 25.12: прежняя группа могла связаться по названию с пробной группой CRM («15 группа» из тестов) и отдать учеников в настоящие группы CRM:
  // такую (связана, но пустая) связать можно; связанную и с учениками — нет, это действующая группа
  if (old.crm_id && (await db.get('SELECT 1 AS x FROM students WHERE group_id = ? AND archived = 0 LIMIT 1', [old.id]))) throw new HttpError(400, 'Эта группа уже связана с CRM и в ней учатся: выберите прежнюю', { field: 'groupId' });
  const { moveStudent } = await import('./merge.js');
  const n = await groups.get(neu.id, { withArchived: true }), o = await groups.get(old.id, { withArchived: true });
  const byKey = new Map();
  for (const x of [...o.students, ...(o.archivedStudents || [])]) byKey.set(await anyOrder(x.fullName), x);
  const out = { moved: 0, joined: 0 };
  for (const x of n.students) {
    const twin = byKey.get(await anyOrder(x.fullName));
    if (!twin) { await moveStudent(x.id, old.id, now, null, { system: 'link' }); out.moved++; continue; } // 26.12: в истории причина, а не «Fullstack-15 → Fullstack-15»
    // тот же человек: вход, код CRM и устройства — на прежнюю запись с прогрессом; новая запись в архив
    if (twin.archived) await groups.updateStudent(twin.id, { archived: false }, now, { backReason: 'link' });
    await joinInto(db, { id: x.id }, { id: twin.id, group_id: old.id, name_key: twin.key }, 'та же запись, что в группе «' + old.title + '»', now); // с 25.12 и сделанное под новой записью
    out.joined++;
  }
  // связь с CRM — у прежней группы; новая в архив и забирает прежнюю связь прежней (пробную группу CRM), чтобы обмен не завёл её заново
  await db.run('UPDATE study_groups SET crm_id = ?, archived = 1 WHERE id = ?', [old.crm_id || null, neu.id]);
  await db.run(`UPDATE study_groups SET crm_id = ?, crm_revision = ?, crm_mentor = ?, crm_support = ?, title = ?,
    teacher_id = COALESCE(?, teacher_id), support_id = COALESCE(?, support_id) WHERE id = ?`,
  [neu.crm_id, neu.crm_revision, neu.crm_mentor, neu.crm_support, neu.title, neu.teacher_id, neu.support_id, old.id]);
  groups.forgetGroup(neu.id); groups.forgetGroup(old.id);
  try { const exam = await import('./exam.js'); await exam.syncGroupRoster(await groups.get(old.id)); } catch (e) { console.error('link roster', e.message); }
  return { ...out, id: old.id };
}

// 25.12: связали не ту пару (две группы CRM, у одной история прежней группы LMS): поменять местами связь с CRM, название, учителей
// и учеников. Уроки, занятия и расписание остаются при записи группы. Повторный обмен возвращает как было
export async function swapLms(aId, bId) {
  const db = await getDb();
  const a = await db.get('SELECT * FROM study_groups WHERE id = ?', [String(aId)]), b = await db.get('SELECT * FROM study_groups WHERE id = ?', [String(bId)]);
  if (!a?.crm_id || !b?.crm_id || Number(a.archived) || Number(b.archived) || a.id === b.id) throw new HttpError(400, 'Выберите другую действующую группу из CRM', { field: 'groupId' });
  const { moveStudent } = await import('./merge.js');
  const inA = (await groups.get(a.id)).students.map((s) => s.id), inB = (await groups.get(b.id)).students.map((s) => s.id);
  const now = Date.now();
  for (const id of inA) await moveStudent(id, b.id, now, null, { system: 'swap' });
  for (const id of inB) await moveStudent(id, a.id, now, null, { system: 'swap' });
  // дата старта — тоже группы CRM (startsOn), а не записи
  const set = 'UPDATE study_groups SET crm_id = ?, crm_revision = ?, crm_mentor = ?, crm_support = ?, title = ?, teacher_id = ?, support_id = ?, started_at = ? WHERE id = ?';
  await db.run(set, [b.crm_id, b.crm_revision, b.crm_mentor, b.crm_support, b.title, b.teacher_id, b.support_id, b.started_at, a.id]);
  await db.run(set, [a.crm_id, a.crm_revision, a.crm_mentor, a.crm_support, a.title, a.teacher_id, a.support_id, a.started_at, b.id]);
  groups.forgetGroup(a.id); groups.forgetGroup(b.id);
  return { a: a.id, b: b.id, movedToB: inA.length, movedToA: inB.length };
}
