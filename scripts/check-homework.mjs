// Домашнее задание против программы (docs/PRACTICE.md §2): node scripts/check-homework.mjs [js/05 …]. Сколько кода пишет ученик
// (строки эталона, которых нет в заготовке, до метки «БОНУС») и сколько шагов с «Как», сверяется с ступенью урока
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const C = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'course');
export const PLAN = JSON.parse(fs.readFileSync(path.join(C, 'scripts', 'practice-plan.json'), 'utf8'));
const CODE = /\.(html|css|js|ts|tsx|prisma|ya?ml)$|(^|\/)(Dockerfile|\.dockerignore)$/;
const files = (d, pre = '') => (fs.existsSync(path.join(d, pre)) ? fs.readdirSync(path.join(d, pre), { withFileTypes: true }).flatMap((e) => (e.name === 'node_modules' ? [] : e.isDirectory() ? files(d, pre + e.name + '/') : CODE.test(e.name) ? [pre + e.name] : [])) : []);
const noBonus = (t) => t.split(/^.*БОНУС.*$/m)[0];

export function homework(id) {
  const M = path.join(C, id, 'materials', 'homework'), T = path.join(C, id, 'teacher'), dir = path.join(T, 'homework-solution'), read = (f) => (fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '');
  const pairs = fs.existsSync(dir) ? files(dir).map((f) => [read(path.join(M, f)), read(path.join(dir, f))]) : [[read(path.join(M, 'script.js')), read(dir + '.js')]];
  let write = 0;
  for (const [start, end] of pairs) {
    const have = new Map(); for (const l of start.split('\n')) have.set(l.trim(), (have.get(l.trim()) || 0) + 1);
    for (const l of noBonus(end).split('\n').map((x) => x.trim())) { if (!l || /^(\/\/|\/\*|\*|<!--)/.test(l)) continue; if (have.get(l)) have.set(l, have.get(l) - 1); else write += l.length; }
  }
  const spec = files(M).map((f) => noBonus(read(path.join(M, f)))).join('\n') + noBonus(read(path.join(M, 'TASK.md')));
  const steps = spec.split(/──\s*ШАГ\s+\d+|^#+\s*Шаг\s+\d+/m).slice(1);
  return { write, steps: steps.length, how: steps.filter((s) => /Как:/.test(s)).length };
}

export function rules(id) {
  const p = PLAN[id], h = homework(id), bad = [];
  if (p.write && (h.write < p.write * 0.7 || h.write > p.write * 1.3)) bad.push(`писать ${h.write} знаков, по программе около ${p.write} (±30%)`);
  if (p.level === 1 && h.how < h.steps) bad.push(`ступень 1: «Как» у каждого шага, а есть у ${h.how} из ${h.steps}`);
  if (p.level === 2 && (!h.how || h.how > Math.ceil(h.steps / 2))) bad.push(`ступень 2: «Как» у новой темы, от 1 до ${Math.ceil(h.steps / 2)} шагов, а есть у ${h.how}`);
  if (p.level >= 3 && h.how) bad.push(`ступень ${p.level}: «Как» не нужно, а есть у ${h.how} шагов`);
  return { ...h, level: p.level, plan: p.write, bad };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(PLAN).filter((id) => !PLAN[id].hackathon && !id.startsWith('git/'));
  let fail = 0;
  for (const id of ids) { const r = rules(id); if (r.bad.length) fail++; console.log(`${r.bad.length ? '✗' : '✓'} ${id} · ступень ${r.level} · шагов ${r.steps}, с «Как» ${r.how}, писать ${r.write} из ${r.plan}${r.bad.map((b) => '\n   ' + b).join('')}`); }
  console.log(`не по программе: ${fail} из ${ids.length}`);
  process.exit(fail ? 1 : 0);
}
