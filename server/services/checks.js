// Проверка посещаемости саппортом (22.12, SPEC.md §7.35; Кирилл: «у саппорта что бы отображалось что вот какие студенты были
// на уроке и он проверял и подтверждал правильно ли работает система на всякий случай»).
// По каждому прошедшему уроку своих групп саппорт видит, кого система посчитала пришедшим, опоздавшим, ушедшим раньше, не пришедшим.
// «Всё верно» — строка в attendance_checks; ошибку он исправляет обычной ручной отметкой (attendance.mark: автор и «что было» пишутся),
// поэтому исправление сразу идёт в журнал, статистику, «Требуют внимания» и сигналы менеджеру — отдельного пути у него нет.
import crypto from 'node:crypto';
import { getDb } from '../db.js';
import { HttpError } from '../http.js';
import * as groups from './groups.js';
import { groupAttendance, LESSON_MIN } from './attendance.js';
import { lessonName } from './program.js';

export const CHECK_DAYS = 14; // уроки за две недели: старше — уже не проверить по памяти
const ROLE_WORD = { support: 'саппорт', teacher: 'учитель', head: 'руководитель', owner: 'владелец', manager: 'менеджер' };
// что было до исправления / что стало (attendance_marks.status и was): словами для саппорта и менеджера
export const MARK_WORD = { class: 'в классе', online: 'онлайн', absent: 'не был', excused: 'отпросился', partial: 'был частично', auto: 'как решила система' };
const word = (v) => MARK_WORD[String(v || '').replace(/:manual$/, '')] || '—';

// «Всё верно» по уроку. Урок, который ещё идёт, подтверждать нельзя: не все пришли, кто-то ещё уйдёт раньше
// groupId — чей список он смотрел: у урока двух групп каждую проверяют отдельно (27.12)
export async function confirm(meetingId, user, now = Date.now(), groupId = null) {
  const db = await getDb();
  const m = await db.get('SELECT id, group_id, joint_group FROM class_meetings WHERE id = ?', [String(meetingId)]);
  if (!m) throw new HttpError(404, 'Занятие не найдено');
  const g = await groups.find(groupId && groupId === m.joint_group ? m.joint_group : m.group_id);
  const view = g && (await groupAttendance(g, now)).meetings.find((x) => x.id === m.id);
  if (!view) throw new HttpError(404, 'Занятие не найдено');
  if (view.live) throw new HttpError(409, 'Урок ещё идёт: подтвердить посещаемость можно после его окончания');
  const prev = await db.get('SELECT at FROM attendance_checks WHERE meeting_id = ? AND (group_id IS NULL OR group_id = ?) ORDER BY at DESC LIMIT 1', [m.id, g.id]);
  // сколько учеников он исправил на этом уроке с прошлой проверки — по исправлениям видно, где система ошибается
  // только ученики этой группы: у пары групп исправления второй — её (27.12)
  const fixes = (await db.all('SELECT DISTINCT student_id FROM attendance_marks WHERE meeting_id = ? AND by_uid = ? AND at > ?', [m.id, user.id, Number(prev?.at || 0)])).filter((r) => view.cells['s:' + r.student_id]).length;
  const row = { id: crypto.randomUUID(), meeting_id: m.id, by_uid: user.id, by_name: user.name || '', by_role: user.role, fixes, at: now, group_id: g.id };
  await db.run('INSERT INTO attendance_checks (id, meeting_id, by_uid, by_name, by_role, fixes, at, group_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', Object.values(row));
  return { ok: true, check: checkView(row) };
}

const checkView = (r) => ({ by: r.by_name, role: r.by_role, roleWord: ROLE_WORD[r.by_role] || '', fixes: Number(r.fixes || 0), at: Number(r.at) });

// Уроки групп саппорта за CHECK_DAYS: pending — не проверены (спорные первыми, потом новые), done — проверены, live — идут сейчас.
// У урока — каждый ученик словами (как решила система), исправления (кто, что было, что стало, почему) и новички
export async function overview(list, now = Date.now()) {
  const db = await getDb();
  const since = now - CHECK_DAYS * 864e5, out = [];
  for (const g0 of list) {
    const g = await groups.find(g0.id);
    if (!g) continue;
    const att = await groupAttendance(g, now);
    const all = att.meetings.filter((m) => m.live || m.minutes >= LESSON_MIN); // короче — не урок (проверка дома, не тот урок)
    const seen = new Set(); // ученики, у которых уже был урок в группе: кто впервые — новичок (система могла не узнать его устройство)
    const names = new Map([...g.students, ...(g.movedOut || [])].map((s) => [s.id, s.fullName]));
    for (const [i, m] of all.entries()) {
      const keys = Object.keys(m.cells);
      if (m.startedAt >= since) {
        const students = keys.filter((k) => k.startsWith('s:')).map((k) => {
          const c = m.cells[k], id = k.slice(2);
          return { studentId: id, name: names.get(id) || 'Ученик', status: c.status, place: c.place, late: c.late, lateMin: c.lateMin, left: c.left, manual: c.manual,
            disputed: !!(c.flags?.length && !c.manual), flags: c.flags || [], reason: c.reason, newcomer: i > 0 && !seen.has(k) };
        }).sort((a, b) => b.disputed - a.disputed || a.name.localeCompare(b.name, 'ru'));
        out.push({ meetingId: m.id, lessonId: m.lessonId, lesson: lessonName(m.lessonId), groupId: g.id, group: g.title, startedAt: m.startedAt, endedAt: m.endedAt,
          live: !!m.live, disputed: m.disputed || 0, outside: keys.filter((k) => !k.startsWith('s:') && !m.cells[k].known).length, students }); // outside: вписали имя сами, не из списка группы
      }
      for (const k of keys) seen.add(k);
    }
  }
  const ids = out.map((x) => x.meetingId);
  const q = (sql) => (ids.length ? db.all(sql.replace('$IDS', ids.map(() => '?').join(', ')), ids) : []);
  const checks = await q('SELECT * FROM attendance_checks WHERE meeting_id IN ($IDS) ORDER BY at');
  const marks = await q('SELECT * FROM attendance_marks WHERE meeting_id IN ($IDS) AND by_uid IS NOT NULL ORDER BY at');
  for (const x of out) {
    const c = checks.filter((r) => r.meeting_id === x.meetingId && (!r.group_id || r.group_id === x.groupId)).pop();
    x.check = c ? checkView(c) : null;
    // исправления людьми (последнее по ученику): что было → что стало, кто и почему
    const last = new Map();
    for (const r of marks.filter((r) => r.meeting_id === x.meetingId && x.students.some((s) => s.studentId === r.student_id))) last.set(r.student_id, r);
    x.fixes = [...last.values()].map((r) => ({ studentId: r.student_id, name: x.students.find((s) => s.studentId === r.student_id)?.name || 'Ученик',
      was: word(r.was), now: word(r.status), reason: r.reason || '', by: r.by_name || '', roleWord: ROLE_WORD[r.by_role] || '', at: Number(r.at) }));
    // исправили после «Всё верно» — проверить ещё раз
    x.changed = !!(c && [...last.values()].some((r) => Number(r.at) > Number(c.at)));
  }
  return order(out);
}

// порядок для саппорта: идущие уроки — сверху справкой; не проверенные — спорные первыми, потом свежие; проверенные — свежие сверху
export function order(list) {
  const todo = (x) => !x.live && (!x.check || x.changed);
  return {
    live: list.filter((x) => x.live),
    pending: list.filter(todo).sort((a, b) => b.disputed - a.disputed || b.startedAt - a.startedAt),
    done: list.filter((x) => !x.live && !todo(x)).sort((a, b) => b.startedAt - a.startedAt),
  };
}

// Сигнал менеджеру «не ходит» по уроку, который потом исправили вручную (был, отпросился): какая отметка у ученика на занятии сейчас.
// pairs [{ studentId, meetingId }] → { 'ученик:занятие': { now, by, roleWord, at } } — только исправленные «был» или «отпросился»
export async function fixedMarks(pairs) {
  if (!pairs.length) return {};
  const db = await getDb();
  const rows = await db.all(`SELECT * FROM attendance_marks WHERE meeting_id IN (${pairs.map(() => '?').join(', ')}) ORDER BY at`, pairs.map((p) => p.meetingId));
  const last = new Map();
  for (const r of rows) last.set(r.student_id + ':' + r.meeting_id, r);
  const out = {};
  for (const p of pairs) {
    const r = last.get(p.studentId + ':' + p.meetingId);
    if (r && r.status !== 'absent' && r.status !== 'auto') out[p.studentId + ':' + p.meetingId] = { now: word(r.status), by: r.by_name || '', roleWord: ROLE_WORD[r.by_role] || '', at: Number(r.at) };
  }
  return out;
}
