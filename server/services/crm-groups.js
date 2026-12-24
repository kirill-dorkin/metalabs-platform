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
import { notify } from './notices.js';
import { CRM } from './history.js';
import { HttpError } from '../http.js';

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
  [title, g.archived ? 1 : 0, teacher, support, g.revision, g.mentorId ? JSON.stringify({ id: g.mentorId, name: g.mentor || '' }) : null,
    g.supportId ? JSON.stringify({ id: g.supportId, name: g.support || '' }) : null, Number.isFinite(started) ? started : null, r.id]);
  groups.forgetGroup(r.id);
  return r.id;
}

// Состав: запомнить, в какой группе CRM каждый код (crm_members), убранных из этой группы — сигнал менеджеру
async function members(db, g, groupId, ev, now) {
  const before = (await db.all('SELECT code FROM crm_members WHERE group_crm = ?', [g.id])).map((r) => r.code);
  const keep = new Set(g.studentCodes);
  for (const c of g.studentCodes) await db.run('INSERT INTO crm_members (code, group_crm, at) VALUES (?, ?, ?) ON CONFLICT(code) DO UPDATE SET group_crm = excluded.group_crm, at = excluded.at', [c, g.id, now]);
  for (const c of before.filter((x) => !keep.has(x))) {
    const moved = await db.get('SELECT group_crm FROM crm_members WHERE code = ?', [c]);
    if (moved?.group_crm !== g.id) continue; // перевели: новая группа уже записала код
    await db.run('DELETE FROM crm_members WHERE code = ?', [c]);
    // ушёл ли и почему, решает менеджер (от этого зависит удержание и зарплата учителя), сами не отчисляем
    const who = await db.get('SELECT name FROM crm_codes WHERE code = ?', [c]);
    await notify({ id: `crm-left:${ev.id}:${c}`, kind: 'pay', title: 'CRM: убран(а) из группы', text: `${who?.name || 'Ученик'} (код ${c}) убран(а) в CRM из группы «${g.name}». Если ушёл или заморозил, отметьте это в LMS: «Отчислить» с причиной.`, href: '/manager/students', at: now, to: 'managers', group: groupId }, db);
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

// Расставить учеников по группам CRM (после каждого сеанса: код мог прийти в /students позже, чем состав в /groups).
// Только тех, кто не там: перевод (moveStudent, история остаётся при ученике), возврат убранного, новая запись по коду (placeCode).
// В CRM только имя без фамилии — пропуск: такого ставит менеджер, вписав фамилию (codes() покажет «без группы»)
export async function seat({ moveStudent, placeCode, addStudent }) {
  const db = await getDb();
  const rows = await db.all(`SELECT m.code, g.id AS group_id, c.student_id AS crm_student, a.student_id AS acc_student
    FROM crm_members m JOIN study_groups g ON g.crm_id = m.group_crm JOIN crm_codes c ON c.code = m.code
    LEFT JOIN student_accounts a ON a.crm_code = m.code WHERE g.archived = 0`);
  const out = { placed: 0, moved: 0, skipped: [] };
  for (const r of rows) {
    const sid = r.acc_student || r.crm_student;
    const st = sid ? await db.get('SELECT id, group_id, archived FROM students WHERE id = ?', [sid]) : null;
    try {
      if (st && st.group_id === r.group_id) {
        if (Number(st.archived)) { await groups.updateStudent(st.id, { archived: false }, Date.now(), { by: CRM }); out.placed++; }
        continue;
      }
      if (st) {
        if (Number(st.archived)) await groups.updateStudent(st.id, { archived: false }, Date.now(), { by: CRM });
        await moveStudent(st.id, r.group_id, Date.now(), CRM); out.moved++;
        await db.run('UPDATE crm_codes SET student_id = ? WHERE code = ?', [st.id, r.code]);
        continue;
      }
      await placeCode(r.code, r.group_id, addStudent); out.placed++;
    } catch (e) { out.skipped.push({ code: r.code, why: e.message }); }
  }
  return out;
}

// Запись ученика по имени в группу (как «В группу» у менеджера: api.js addOne) — для placeCode
export async function addStudent(gid, name) {
  const exam = await import('./exam.js');
  const before = new Set((await groups.get(gid, { withArchived: true })).students.map((x) => x.id));
  const g = await groups.addStudents(gid, { students: name });
  await exam.syncGroupRoster(g);
  const { nameKey } = await import('./lesson.js');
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
    if (!twin) { await moveStudent(x.id, old.id, now); out.moved++; continue; }
    // тот же человек: вход, код CRM и устройства — на прежнюю запись с прогрессом; новая запись в архив
    await db.run('UPDATE student_accounts SET student_id = ? WHERE student_id = ?', [twin.id, x.id]);
    await db.run('UPDATE crm_codes SET student_id = ? WHERE student_id = ?', [twin.id, x.id]);
    await db.run('UPDATE student_devices SET student_id = ?, group_id = ? WHERE student_id = ?', [twin.id, old.id, x.id]);
    const ph = await db.get('SELECT phone FROM students WHERE id = ?', [x.id]);
    if (ph?.phone) await db.run(`UPDATE students SET phone = ? WHERE id = ? AND (phone IS NULL OR phone = '')`, [ph.phone, twin.id]);
    if (twin.archived) await groups.updateStudent(twin.id, { archived: false });
    await db.run("UPDATE students SET archived = 1, left_reason = 'dup', left_note = ?, left_at = ? WHERE id = ?", ['та же запись, что в группе «' + old.title + '»', now, x.id]);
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
  for (const id of inA) await moveStudent(id, b.id, now);
  for (const id of inB) await moveStudent(id, a.id, now);
  // дата старта — тоже группы CRM (startsOn), а не записи
  const set = 'UPDATE study_groups SET crm_id = ?, crm_revision = ?, crm_mentor = ?, crm_support = ?, title = ?, teacher_id = ?, support_id = ?, started_at = ? WHERE id = ?';
  await db.run(set, [b.crm_id, b.crm_revision, b.crm_mentor, b.crm_support, b.title, b.teacher_id, b.support_id, b.started_at, a.id]);
  await db.run(set, [a.crm_id, a.crm_revision, a.crm_mentor, a.crm_support, a.title, a.teacher_id, a.support_id, a.started_at, b.id]);
  groups.forgetGroup(a.id); groups.forgetGroup(b.id);
  return { a: a.id, b: b.id, movedToB: inA.length, movedToA: inB.length };
}
