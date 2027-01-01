// Шпаргалка урока (materials/SUMMARY.md) читаемой страницей: /view/?l=js/13&p=summary (02.01: файл открывался сырым текстом, на телефоне не прочитать).
// Не общий разбор Markdown: только то, что пишет course/scripts/build.mjs, то есть «## раздел», «- пункт», «1. пункт» и таблица словаря из четырёх столбцов.
import { esc, highlight, detectLang } from '/app/core.js';

const LANG = { html: 'css', htmlx: 'css', git: 'bash' }; // язык короткого кусочка, по которому его самого не узнать
const text = (s, track) => s.split(/`([^`]+)`/).map((p, i) => {
  if (!(i % 2)) return esc(p);
  const l = detectLang(p);
  return `<code>${highlight(p, l === 'mixed' ? 'html' : l === 'text' ? LANG[track] || 'js' : l)}</code>`;
}).join('');

export function sheetHtml(md, track) {
  let out = '', tag = '';
  const inside = (t) => { if (t === tag) return; out += (tag && `</${tag}>`) + (t && `<${t}>`); tag = t; };
  for (const l of md.split('\n')) {
    const h = l.match(/^## (.*)/), li = l.match(/^(?:-|(\d+)\.) (.*)/);
    if (h) { inside(''); out += `<h2>${text(h[1], track)}</h2>`; } else if (li) { inside(li[1] ? 'ol' : 'ul'); out += `<li>${text(li[2], track)}</li>`; } else if (l.startsWith('| ')) {
      const cell = tag === 'table' ? 'td' : 'th', [a, b, c, ...code] = l.slice(2, -2).split(' | '); // в последнем столбце код, в нём бывает свой « | »
      inside('table');
      out += `<tr>${[a, b, c, code.join(' | ')].map((x) => `<${cell}>${text(x, track)}</${cell}>`).join('')}</tr>`;
    }
  }
  inside('');
  return out;
}
