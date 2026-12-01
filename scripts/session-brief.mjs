#!/usr/bin/env node
// Хук Claude Code (SessionStart): в начало каждой сессии — docs/STATUS.md, последние записи журнала работ и текущая ветка/незакоммиченное.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const sh = (args) => { try { return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; } };
let status = '';
try { status = fs.readFileSync(path.join(ROOT, 'docs', 'STATUS.md'), 'utf8'); } catch { status = '(docs/STATUS.md не найден)'; }
const git = `Ветка: ${sh(['rev-parse', '--abbrev-ref', 'HEAD'])}. Последний коммит: ${sh(['log', '-1', '--format=%h %s (%cr)'])}.\nНезакоммичено:\n${sh(['status', '--short']) || '— ничего'}`;
// 28.11: целиком STATUS.md (200+ КБ) не помещается, а одна строка «Обновлено» занимала весь лимит — главное не доходило.
// Теперь у каждого раздела своя доля: известные проблемы — первой строкой пункта, «Ждёт Кирилла» и «Сейчас в работе» — заголовком пункта
const LIMIT = 9500;
const cut = (l, n) => (l.length > n ? l.slice(0, n) + '…' : l);
const parts = status.split(/\n(?=## )/);
const items = (name) => (parts.find((x) => x.startsWith('## ' + name)) || '').split('\n').filter((l) => /^- /.test(l) || (/^\| /.test(l) && !/^\| Что \|/.test(l)));
// заголовок пункта: жирное в начале пункта (первой ячейки таблицы), иначе текст до первой скобки
const title = (l) => { const first = l.replace(/^[-|]\s*/, '').split(' | ')[0]; return '- ' + cut((/^\*\*(.+?)\*\*/.exec(first) || [, first.split(' (')[0]])[1], 110); };
function block(name, budget, show) {
  const out = [], all = items(name);
  let used = 0;
  for (const l of all) { const x = show(l); if (used + x.length > budget) break; out.push(x); used += x.length + 1; }
  if (out.length < all.length) out.push(`… ещё ${all.length - out.length} — в docs/STATUS.md`);
  return `## ${name} (${all.length})\n${out.join('\n')}`;
}
// 01.12: последние записи журнала работ — что делали до этой сессии (по файлам, не по памяти)
let journal = '';
try {
  const dir = path.join(ROOT, 'docs', 'journal');
  const last = fs.readdirSync(dir).filter((f) => /^\d{4}-\d{2}-\d{2}.*\.md$/.test(f)).sort().slice(-5).reverse();
  journal = '## Последние записи журнала работ (docs/journal/)\n' + last.map((f) => '- ' + cut((/^# (.+)$/m.exec(fs.readFileSync(path.join(dir, f), 'utf8')) || [, f])[1], 140) + ' → ' + f).join('\n');
} catch { /* журнала ещё нет */ }
const text = ['Состояние проекта (docs/STATUS.md; здесь — по строке на пункт, полностью — в файле). Сверяйся с ним, а не с памятью. Как устроен код: docs/code/ (разбор по главам, указатель docs/code/files.md). Карта всех документов: docs/README.md.',
  block('Известные проблемы', 4200, (l) => cut(l, 200)), block('Сейчас в работе', 1500, title), block('Ждёт Кирилла', 2200, title), journal, git].filter(Boolean).join('\n\n');
process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: text.slice(0, LIMIT) } }));
