// Проект урока прямо на слайде (02.01, docs/PRACTICE.md §1б): части, которые печатают на время. Первая часть: команды терминала с нуля
// (start.js), дальше код по шагам проекта. Сам набор, время и доска класса в движке: course/engine/engine.js, typeView
import { highlight, fileLang } from '/app/core.js';
import { wanted } from '/project/parts.js';
import { loadProject, painter, saveZip } from '/project/page.js';
import { shower } from '/project/show.js';
import { startOf } from '/project/start.js';

// строки кода в цвете без отступов: подсветка всего куска сразу, иначе правило CSS или тег на две строки теряет цвет
function rowsOf(code, lang) {
  const box = document.createElement('div'), tint = [];
  box.innerHTML = highlight(code, lang);
  const walk = (node, cls) => node.childNodes.forEach((n) => (n.nodeType === 3 ? [...n.data].forEach(() => tint.push(cls)) : walk(n, n.getAttribute?.('class') || cls)));
  walk(box, '');
  let pos = 0;
  return code.split('\n').map((line) => {
    const chars = [...line].map((ch, i) => [ch, tint[pos + i] || '']); pos += line.length + 1;
    return chars.slice(line.length - line.trimStart().length);
  });
}
const trimAll = (t) => { const lines = t.split('\n').map((l) => l.trimEnd()).filter(Boolean), pad = Math.min(...lines.map((l) => l.length - l.trimStart().length)); return lines.map((l) => l.slice(pad)).join('\n'); };

// before: что вставить в рамку перед страницей проекта (клавиши слайдов). → всё, что нужно слайду
export async function loadParts(lesson, before) {
  const pj = await loadProject(lesson), { P, parsed } = pj, cmds = startOf(P, parsed), paint = painter(parsed), byStep = {};
  for (const [file, parts] of Object.entries(parsed)) for (const p of parts) if (p.step) byStep[p.step] = { file, code: p.text };
  const item = (x, lang) => { const code = trimAll(x.code); return { ...x, code, lang, rows: rowsOf(code, lang), sec: Math.min(300, Math.max(30, Math.ceil(wanted(code).length / 1.3 / 15) * 15)) }; }; // ~80 знаков в минуту: темп новичка
  const steps = P.steps.map((s, i) => ({ ...s, ...byStep[i + 1] }));
  const items = [
    ...(cmds.length ? [item({ step: 0, title: 'Начинаем с нуля', why: 'Проект начинается в терминале. В VS Code он открывается через меню Terminal, New Terminal.', file: 'Терминал', code: cmds.map((c) => c[0]).join('\n'),
      cmds: cmds.map(([c, why]) => ({ code: highlight(c, 'bash'), why: paint(why) })) }, 'bash')] : []),
    ...steps.map((s, i) => item({ ...s, step: i + 1, why: paint(s.why, s.file), use: s.use ? paint(s.use, s.file) : '', try: paint(s.try, s.file), file: s.file === P.shell ? 'Терминал' : s.file }, fileLang(s.file))),
  ];
  return { title: P.title, steps: steps.length, items, show: shower(pj, steps, before), save: () => saveZip(P, parsed),
    open: paint((P.open || 'Распакуйте и откройте index.html: проект работает и без интернета.').replace(/^Скачайте(,| и) распакуйте/, 'Распакуйте')), own: paint(P.own || '') };
}
