// Автопроверка Node и Nest: разбор кода без выполнения (engine/code-check.js) по проверкам урока
// teacher/<part>-static.js, собранным в engine/static-checks.json (scripts/export-static.mjs).
// Ответ того же вида, что у practice.grade: шаги ✓ / ✗ / «не проверяем», у первого несделанного: чего не хватает.
import fs from 'node:fs';
import { canon } from '../../engine/lessons.js';
import { loadParser, runStatic, fillIn } from '../../engine/code-check.js';

let CHECKS = null;
export function staticChecks() {
  if (!CHECKS) try { CHECKS = JSON.parse(fs.readFileSync(new URL('../../engine/static-checks.json', import.meta.url), 'utf8')); } catch { CHECKS = {}; }
  return CHECKS;
}
export const availableStatic = (lessonId) => staticChecks()[canon(lessonId)] || {};

export async function gradeStatic(lessonId, part, files) {
  const t = availableStatic(lessonId)[part];
  await loadParser();
  const full = fillIn(files, t), got = runStatic(full.files, t.check);
  const none = (note) => ({ steps: t.steps.map((s) => ({ n: s.n, title: s.title, state: s.checked ? 'bad' : 'skip' })), done: 0, total: t.steps.filter((s) => s.checked).length, first: null, notes: [note], empty: true });
  // урок Docker по выбору: работа это Dockerfile или compose.yaml, своих .ts в ней может не быть
  if (!got.files.length && !Object.keys(files).some((f) => /(^|\/)Dockerfile$|\.ya?ml$/i.test(f))) return none('Не нашли файлов с кодом (.ts): откройте папку src и выберите файлы из неё или сожмите папку задания в .zip без node_modules');
  const lack = () => none(`Не хватает ${full.lack.length > 1 ? 'файлов' : 'файла'} ${full.lack.join(', ')}. Пришлите все файлы, которые вы писали, или сожмите папку задания в .zip без node_modules`);
  if (t.files.some((f) => /\.prisma$/.test(f)) && !Object.keys(files).some((f) => /\.prisma$/i.test(f))) got.notes.push('В работе нет файла schema.prisma. Пришлите всю папку задания архивом .zip: в ней папки src и prisma');
  const missing = (n) => got.steps.get(n).filter((x) => x.ok === false).map((x) => x.label);
  const steps = t.steps.map((s) => ({ n: s.n, title: s.title, state: !s.checked || got.steps.get(s.n).every((x) => x.ok === null) ? 'skip' : missing(s.n).length ? 'bad' : 'ok' }));
  const bad = steps.find((s) => s.state === 'bad');
  // файла задания нет, и из-за этого что-то не засчитано: просим файл, а не ставим оценку
  if (bad && full.lack.length) return lack();
  const st = bad && t.steps.find((s) => s.n === bad.n);
  return {
    steps, done: steps.filter((s) => s.state === 'ok').length, total: steps.filter((s) => s.state !== 'skip').length,
    first: st ? { n: st.n, title: st.title, what: st.what, file: st.file, labels: missing(st.n), expected: [], mine: [], more: { how: st.how, hint: st.hint, see: st.see } } : null,
    notes: got.notes.slice(0, 6),
  };
}
