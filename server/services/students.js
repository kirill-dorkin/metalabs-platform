// Журнал группы: тесты после уроков и итоговые тесты блоков в одной таблице — строка на каждого ученика группы
// (ФИО, формат обучения), к нему сходятся его попытки (по student_id, у старых — по фамилии и имени).
import { getDb } from '../db.js';
import { lessons } from './lesson.js';
import { EXAMS } from '../../engine/banks/index.js';
import * as groups from './groups.js';
import { canon } from '../../engine/lessons.js';
import * as settings from './settings.js';
import { lateOf } from './exam.js';
import { heldLessons } from './program.js';

const personKey = (nameKey) => String(nameKey || '').split(' ').slice(0, 2).join(' ');
const sinceOf = (since) => Math.max(0, Number(since) || 0);
const avg = (xs) => (xs.length ? Math.round(xs.reduce((s, x) => s + x, 0) / xs.length) : null);
const examTitle = (b) => `Итоговый тест «${b.title}»`;

// Журнал группы: ученики × (уроки с результатами + итоговые тесты)
export async function studentsTable(since, group) {
  const db = await getDb();
  const inGroup = groups.matcher(group);
  const people = new Map(group.students.map((s) => [s.id, { key: 's:' + s.id, studentId: s.id, name: s.fullName, mode: s.mode, inRoster: true, joined: s.joinedAt || s.createdAt || 0, st: s, cells: {} }]));
  const rowFor = (studentId, nameKey, fullName) => {
    const st = groups.studentFor(group, studentId, nameKey);
    if (st) return people.get(st.id);
    // проходил по ссылке группы, но его нет в списке
    const k = 'n:' + personKey(nameKey);
    if (!people.has(k)) people.set(k, { key: k, name: fullName, mode: null, inRoster: false, cells: {} });
    return people.get(k);
  };
  const put = (row, col, percent, exam, late) => {
    const c = row.cells[col] || { best: 0, tries: 0, ...(exam ? { exam: true } : {}) };
    if (exam && percent >= c.best) c.late = late || null; // «сдал позже · дата» — у лучшей попытки
    c.best = Math.max(c.best, Math.round(percent ?? 0));
    c.tries++;
    row.cells[col] = c;
  };

  // только попытки этой группы: помеченные группой, её учеников, или старые без группы — по фамилии и имени
  const ids = group.students.map((x) => x.id), keys = group.students.map((x) => x.key);
  const inList = (arr) => (arr.length ? arr.map(() => '?').join(', ') : "''");
  const quiz = (await db.all(`SELECT lesson_id, name_key, full_name, percent, group_id, student_id, created_at FROM quiz_attempts
      WHERE status = 'done' AND created_at >= ? AND lesson_id NOT LIKE 'review/%'
        AND (group_id = ? OR student_id IN (${inList(ids)}) OR (group_id IS NULL AND student_id IS NULL AND name_key IN (${inList(keys)})))
      ORDER BY created_at`, [sinceOf(since), group.id, ...ids, ...keys]))
    .filter((r) => inGroup(r.group_id, r.name_key, r.student_id));
  const lessonCols = new Set();
  const held = {}; // когда урок был у группы: дата занятия, а если её нет — первая попытка теста (для итогового — открытие теста)
  const first = (id, at) => { if (Number(at) && !(held[id] <= Number(at))) held[id] = Number(at); };
  for (const r of quiz) { const id = canon(r.lesson_id); lessonCols.add(id); first(id, r.created_at); put(rowFor(r.student_id, r.name_key, r.full_name), id, r.percent); }

  // ФИО в итоговом — с отчеством: «фамилия имя» или «фамилия имя …»
  const likes = keys.map(() => '(a.name_key = ? OR a.name_key LIKE ?)').join(' OR ') || '0 = 1';
  const exams = (await db.all(
    `SELECT a.name_key, a.full_name, a.percent, a.student_id, a.started_at, s.block, s.group_id, s.created_at AS opened_at FROM exam_attempts a JOIN exam_sessions s ON s.id = a.session_id
     WHERE a.status = 'submitted' AND a.created_at >= ?
       AND (s.group_id = ? OR a.student_id IN (${inList(ids)}) OR (s.group_id IS NULL AND (${likes})))
     ORDER BY a.created_at`, [sinceOf(since), group.id, ...ids, ...keys.flatMap((k) => [k, k + ' %'])]))
    .filter((r) => inGroup(r.group_id, personKey(r.name_key), r.student_id));
  const blocks = new Set();
  for (const r of exams) { const b = r.block || 'b1'; blocks.add(b); first('exam:' + b, r.opened_at); put(rowFor(r.student_id, personKey(r.name_key), r.full_name), 'exam:' + b, r.percent, true, lateOf(r.started_at, r.opened_at)); }

  const all = lessons();
  const order = Object.fromEntries(all.map((l, i) => [l.id, i]));
  const titles = Object.fromEntries(all.map((l) => [l.id, l.title]));
  // столбцы — уроки, которые группа проходила (22.12): тест впрок одного ученика не столбец и не долг всем; его попытка остаётся
  // и засчитается, когда группа урок пройдёт
  const held0 = await heldLessons(group.id);
  for (const id of [...lessonCols]) if (!held0.has(id)) lessonCols.delete(id); else held[id] = held0.get(id) || held[id];
  const columns = [...lessonCols].sort((a, b) => (order[a] ?? 999) - (order[b] ?? 999)).map((id) => ({ id, title: titles[id] || id }));
  for (const b of EXAMS) if (blocks.has(b.id)) columns.push({ id: 'exam:' + b.id, title: examTitle(b), exam: true });
  // «прошёл урок» — лучший результат теста урока не ниже порога (в любое время: на занятии или потом сам)
  const { passPercent } = await settings.attendance();
  const lessonIds = columns.filter((c) => !c.exam).map((c) => c.id);
  // 22.12, Кирилл: «статистика пусть с этого момента у них начнётся»: урок до прихода ученика в группу — не долг
  // (сдал его тест потом — в зачёт). Тот же порог «день после урока», что у analytics.owes
  const owes = (p, id) => !!p.cells[id] || !p.st || groups.wasIn(p.st, held[id]);
  const rows = [...people.values()].map(({ st, ...x }) => {
    const p = { ...x, st };
    for (const [k, c] of Object.entries(p.cells)) if (!k.startsWith('exam:')) c.passed = c.best >= passPercent;
    const mine = lessonIds.filter((id) => owes(p, id));
    return {
      ...x, avg: avg(Object.entries(p.cells).filter(([k]) => !k.startsWith('exam:')).map(([, c]) => c.best)),
      passed: mine.filter((id) => p.cells[id]?.passed).length, lessons: mine.length,
      due: columns.filter((c) => owes(p, c.id)).map((c) => c.id),
    };
  }).sort((a, b) => (a.inRoster === b.inRoster ? a.name.localeCompare(b.name, 'ru') : a.inRoster ? -1 : 1));
  return { columns, rows, passPercent };
}
