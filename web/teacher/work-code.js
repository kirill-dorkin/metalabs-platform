// Код работы для быстрого просмотра (27.12): что ученик написал сам, под каким шагом. Текст задания (комментарии заготовки) убран,
// от него остаётся строка шага; нетронутая заготовка серая, длинная свёрнута. Показ: web/teacher/work.js
import { esc, highlight } from '/app/core.js';

const STEP = /ШАГ\s+(\d+)\s*[·.:—–-]?\s*([^─═]*)/;
const LANG = { html: 'html', htm: 'html', css: 'css', js: 'js', mjs: 'js', ts: 'js', jsx: 'js', tsx: 'js' };
const langOf = (name) => LANG[name.split('.').pop().toLowerCase()] || 'text';

// строки файла → [{ kind: 'step' | 'task' | 'old' | 'own' | 'gap', text, n? }]; start — та же заготовка (null: заготовки нет, всё своё)
export function linesOf(text, start, name = '') {
  const left = new Map();
  for (const l of (start ?? '').split('\n')) { const t = l.trim(); if (t) left.set(t, (left.get(t) || 0) + 1); }
  const js = langOf(name) === 'js';
  let inside = false, prev = 'old';
  return text.split('\n').map((line) => {
    const t = line.trim();
    if (!t) return { kind: 'gap', text: '' };
    const opens = /<!--|\/\*/.test(t), comment = inside || (js && t.startsWith('//')) || /^(<!--|\/\*|\{\/\*)/.test(t);
    if (opens) inside = true;
    if (/-->|\*\//.test(t)) inside = false;
    const given = (left.get(t) || 0) > 0;
    if (given) left.set(t, left.get(t) - 1);
    const m = comment && t.match(STEP);
    if (m) return { kind: 'step', text: m[2].trim(), n: Number(m[1]) };
    if (given && comment) return { kind: 'task', text: line };
    // одинокая скобка есть в любой заготовке: она относится к коду над ней
    const kind = /^[\])};,>/]+$/.test(t) ? prev : given ? 'old' : 'own';
    prev = kind;
    return { kind, text: line };
  });
}
export const ownLines = (f) => linesOf(f.text, f.start, f.name).filter((l) => l.kind === 'own').length;

const FOLD = 8; // нетронутая заготовка длиннее — одной строкой, раскрывается
export function codeHtml(f, states = {}) {
  const lang = langOf(f.name), out = [];
  let run = null;
  const flush = () => {
    if (!run) return;
    while (run.lines.length && !run.lines.at(-1).trim()) run.lines.pop();
    const pre = `<pre class="wk-pre wk-${run.kind}">${highlight(run.lines.join('\n'), lang)}</pre>`;
    if (run.lines.length) out.push(run.kind === 'old' && run.lines.length > FOLD ? `<details class="wk-fold"><summary>Из заготовки: строк ${run.lines.length}</summary>${pre}</details>` : pre);
    run = null;
  };
  for (const l of linesOf(f.text, f.start, f.name)) {
    if (l.kind === 'task') continue;
    if (l.kind === 'step') { flush(); const s = states[l.n]; out.push(`<p class="wk-step" data-step="${l.n}"${s ? ` data-s="${s}"` : ''}>${s === 'ok' ? '✓' : s === 'bad' ? '✗' : ''} Шаг ${l.n}${l.text ? ` · ${esc(l.text.charAt(0) + l.text.slice(1).toLowerCase())}` : ''}</p>`); continue; }
    if (l.kind === 'gap') { if (run?.lines.at(-1)) run.lines.push(''); continue; }
    if (run?.kind !== l.kind) { flush(); run = { kind: l.kind, lines: [] }; }
    run.lines.push(l.text);
  }
  flush();
  return out.join('');
}
