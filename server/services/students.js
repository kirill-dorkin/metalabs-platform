// Ученики по всей платформе: тесты после уроков и итоговые тесты блоков в одной таблице.
// С группой — журнал группы: строка на каждого ученика группы (ФИО, формат обучения), к нему сходятся его попытки
// (по student_id, у старых — по фамилии и имени). Без группы — все, кто проходил, по фамилии и имени.
import { getDb } from '../db.js';
import { studentsTable as lessonTable, lessons } from './lesson.js';
import { EXAMS } from '../../engine/banks/index.js';
import * as groups from './groups.js';
import { canon } from '../../engine/lessons.js';
import * as settings from './settings.js';
import { lateOf } from './exam.js';

const personKey = (nameKey) => String(nameKey || '').split(' ').slice(0, 2).join(' ');
const sinceOf = (since) => Math.max(0, Number(since) || 0);
const avg = (xs) => (xs.length ? Math.round(xs.reduce((s, x) => s + x, 0) / xs.length) : null);
const examTitle = (b) => `Итоговый тест «${b.title}»`;

export async function studentsTable(since, group = null) {
  if (group) return groupJournal(group, since);
  const table = await lessonTable(since);
  const db = await getDb();
  const rows = await db.all(
    `SELECT a.name_key, a.full_name, a.percent, s.block FROM exam_attempts a JOIN exam_sessions s ON s.id = a.session_id
     WHERE a.status = 'submitted' AND a.created_at >= ? ORDER BY a.created_at`, [sinceOf(since)]);
  const byKey = new Map(table.rows.map((r) => [personKey(r.key), r]));
  const blocks = new Set();
  for (const r of rows) {
    const block = r.block || 'b1';
    blocks.add(block);
    const k = personKey(r.name_key);
    let p = byKey.get(k);
    if (!p) { p = { key: k, name: r.full_name, cells: {}, avg: null }; byKey.set(k, p); table.rows.push(p); }
    const id = 'exam:' + block;
    const c = p.cells[id] || { best: 0, tries: 0, exam: true };
    c.best = Math.max(c.best, Math.round(r.percent ?? 0));
    c.tries++;
    p.cells[id] = c;
  }
  for (const b of EXAMS) if (blocks.has(b.id)) table.columns.push({ id: 'exam:' + b.id, title: examTitle(b), exam: true });
  table.rows.sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  return table;
}

// Журнал группы: ученики × (уроки с результатами + итоговые тесты)
async function groupJournal(group, since) {
  const db = await getDb();
  const inGroup = groups.matcher(group);
  const people = new Map(group.students.map((s) => [s.id, { key: 's:' + s.id, studentId: s.id, name: s.fullName, mode: s.mode, inRoster: true, cells: {} }]));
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
  const quiz = (await db.all(`SELECT lesson_id, name_key, full_name, percent, group_id, student_id FROM quiz_attempts
      WHERE status = 'done' AND created_at >= ? AND lesson_id NOT LIKE 'review/%'
        AND (group_id = ? OR student_id IN (${inList(ids)}) OR (group_id IS NULL AND student_id IS NULL AND name_key IN (${inList(keys)})))
      ORDER BY created_at`, [sinceOf(since), group.id, ...ids, ...keys]))
    .filter((r) => inGroup(r.group_id, r.name_key, r.student_id));
  const lessonCols = new Set();
  for (const r of quiz) { const id = canon(r.lesson_id); lessonCols.add(id); put(rowFor(r.student_id, r.name_key, r.full_name), id, r.percent); }

  // ФИО в итоговом — с отчеством: «фамилия имя» или «фамилия имя …»
  const likes = keys.map(() => '(a.name_key = ? OR a.name_key LIKE ?)').join(' OR ') || '0 = 1';
  const exams = (await db.all(
    `SELECT a.name_key, a.full_name, a.percent, a.student_id, a.started_at, s.block, s.group_id, s.created_at AS opened_at FROM exam_attempts a JOIN exam_sessions s ON s.id = a.session_id
     WHERE a.status = 'submitted' AND a.created_at >= ?
       AND (s.group_id = ? OR a.student_id IN (${inList(ids)}) OR (s.group_id IS NULL AND (${likes})))
     ORDER BY a.created_at`, [sinceOf(since), group.id, ...ids, ...keys.flatMap((k) => [k, k + ' %'])]))
    .filter((r) => inGroup(r.group_id, personKey(r.name_key), r.student_id));
  const blocks = new Set();
  for (const r of exams) { const b = r.block || 'b1'; blocks.add(b); put(rowFor(r.student_id, personKey(r.name_key), r.full_name), 'exam:' + b, r.percent, true, lateOf(r.started_at, r.opened_at)); }

  const all = lessons();
  const order = Object.fromEntries(all.map((l, i) => [l.id, i]));
  const titles = Object.fromEntries(all.map((l) => [l.id, l.title]));
  const columns = [...lessonCols].sort((a, b) => (order[a] ?? 999) - (order[b] ?? 999)).map((id) => ({ id, title: titles[id] || id }));
  for (const b of EXAMS) if (blocks.has(b.id)) columns.push({ id: 'exam:' + b.id, title: examTitle(b), exam: true });
  // «прошёл урок» — лучший результат теста урока не ниже порога (в любое время: на занятии или потом сам)
  const { passPercent } = await settings.attendance();
  const lessonIds = columns.filter((c) => !c.exam).map((c) => c.id);
  const rows = [...people.values()].map((p) => {
    for (const [k, c] of Object.entries(p.cells)) if (!k.startsWith('exam:')) c.passed = c.best >= passPercent;
    return {
      ...p, avg: avg(Object.entries(p.cells).filter(([k]) => !k.startsWith('exam:')).map(([, c]) => c.best)),
      passed: lessonIds.filter((id) => p.cells[id]?.passed).length, lessons: lessonIds.length,
    };
  }).sort((a, b) => (a.inRoster === b.inRoster ? a.name.localeCompare(b.name, 'ru') : a.inRoster ? -1 : 1));
  return { columns, rows, passPercent };
}
