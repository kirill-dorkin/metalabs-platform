// Ученики по всей платформе: тесты после уроков и итоговые тесты блоков в одной таблице.
// Один ученик = одни фамилия и имя (без регистра, ё = е). Отчество в итоговом тесте не мешает сопоставлению.
import { getDb } from '../db.js';
import { studentsTable as lessonTable } from './lesson.js';
import { EXAMS } from '../../engine/banks/index.js';

const personKey = (nameKey) => String(nameKey || '').split(' ').slice(0, 2).join(' ');
const sinceOf = (since) => Math.max(0, Number(since) || 0);

export async function studentsTable(since) {
  const table = await lessonTable(since);
  const db = await getDb();
  const rows = await db.all(
    `SELECT a.name_key, a.full_name, a.percent, s.block FROM exam_attempts a JOIN exam_sessions s ON s.id = a.session_id
     WHERE a.status = 'submitted' AND a.created_at >= ? ORDER BY a.created_at`, [sinceOf(since)]);
  if (!rows.length) return table;

  const byKey = new Map(table.rows.map((r) => [personKey(r.key), r]));
  const blocks = new Set();
  for (const r of rows) {
    const block = r.block || 'b1';
    blocks.add(block);
    const k = personKey(r.name_key);
    let p = byKey.get(k);
    if (!p) { p = { key: k, name: r.full_name.split(' ').slice(0, 2).join(' '), cells: {}, avg: null }; byKey.set(k, p); table.rows.push(p); }
    const id = 'exam:' + block;
    const c = p.cells[id] || { best: 0, tries: 0, exam: true };
    c.best = Math.max(c.best, Math.round(r.percent ?? 0));
    c.tries++;
    p.cells[id] = c;
  }
  for (const b of EXAMS) if (blocks.has(b.id)) table.columns.push({ id: 'exam:' + b.id, title: `Итоговый тест блока ${b.block}`, exam: true });
  table.rows.sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  return table;
}
