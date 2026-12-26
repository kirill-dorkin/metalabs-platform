// Автопроверка практики HTML&CSS по файлам ученика (SPEC.md, модуль 12).
// Та же проверка, что у эталона в course/scripts/verify.mjs (teacher/<part>-check.js и помощники text, count, css, hover…),
// только файлы — из архива ученика в памяти, а страница разбирается linkedom. Код ученика не выполняется:
// <script> не запускается, проверка смотрит разметку и вычисленные по CSS значения.
// step(n) в проверке — следующие строки относятся к шагу n ТЗ (без step — к шагу 0, «вся страница»).
import vm from 'node:vm';
import path from 'node:path';
import { parseHTML } from 'linkedom';
import { StyleSheet, sameValue } from './graders/css.js';
import { nestingErrors } from './graders/html.js';

const P = path.posix;
const clean = (t) => String(t ?? '').replace(/\s+/g, ' ').trim();

// files: { 'index.html': '…', 'css/style.css': '…' } — пути от корня проекта
// → { lines: [{ step, text }], notes: ['…'] }; notes — разбор ученику (вложенность тегов, ошибки CSS, нет файла стилей)
export function runMarkup(files, checkSrc, { timeout = 1500 } = {}) {
  const lines = [], notes = [];
  let doc, sheet, here = '', step = 0;
  const has = (rel) => Object.prototype.hasOwnProperty.call(files, rel);
  const load = (rel) => {
    const file = P.normalize(P.join(here, rel)).replace(/^\.\//, '');
    if (!has(file)) { notes.push('Нет файла ' + file); doc = parseHTML('<!DOCTYPE html><html><head></head><body></body></html>').document; sheet = new StyleSheet(''); return; }
    const html = files[file];
    for (const e of nestingErrors(html).slice(0, 5)) notes.push(file + ': ' + e);
    const full = /<html[\s>]/i.test(html) ? html : `<!DOCTYPE html><html><head></head><body>${html}</body></html>`;
    doc = parseHTML(full).document;
    here = P.dirname(file) === '.' ? '' : P.dirname(file);
    let cssText = '';
    for (const l of doc.querySelectorAll('link[rel="stylesheet"]')) {
      const href = String(l.getAttribute('href') || '').split(/[?#]/)[0];
      if (/^([a-z]+:)?\/\//i.test(href)) continue; // внешний адрес (шрифт Google Fonts, HTML&CSS #16): не файл ученика
      const f = P.normalize(P.join(here, href));
      if (has(f)) cssText += files[f] + '\n';
      else notes.push('Не найден файл стилей «' + href + '» — проверьте href в <link>');
    }
    for (const st of doc.querySelectorAll('style')) cssText += st.textContent + '\n';
    sheet = new StyleSheet(cssText);
    for (const e of sheet.errors.slice(0, 5)) notes.push('CSS: ' + e);
  };
  load('index.html');
  const $ = (sel) => doc.querySelector(sel);
  const helpers = {
    get doc() { return doc; },
    log: (...a) => lines.push({ step, text: a.join(' ') }),
    step: (n) => { step = Number(n) || 0; },
    open: (rel) => { here = ''; load(rel); },
    exists: (rel) => {
      if (!rel || /^[a-z]+:/i.test(rel) || rel.startsWith('#')) return false;
      const f = P.normalize(P.join(here, String(rel).split('#')[0]));
      return !f.startsWith('..') && has(f);
    },
    $, $$: (sel) => [...doc.querySelectorAll(sel)],
    text: (sel) => { const el = $(sel); return el ? clean(el.textContent) : '—'; },
    count: (sel) => doc.querySelectorAll(sel).length,
    attr: (sel, name) => { const el = $(sel); return el && el.hasAttribute(name) ? (/^(href|src|action)$/.test(name) ? el.getAttribute(name).replace(/^(\.\/)+(?=.)/, '') : el.getAttribute(name)) : '—'; }, // ./img/a.svg и img/a.svg — один файл
    // кадры анимации: frames('rise') → «from (opacity, transform) · to (opacity, transform)» (HTML&CSS #22)
    frames: (name) => sheet.frames(name),
    css: (sel, prop, width = 1200) => { const el = typeof sel === 'string' ? $(sel) : sel; return (el && sheet.get(el, prop, width)) || '—'; },
    hover: (sel, prop, width = 1200, state = 'hover') => { const el = typeof sel === 'string' ? $(sel) : sel; return (el && sheet.get(el, prop, width, { dynamic: state })) || '—'; },
    all: (sel, prop, width = 1200) => { const el = typeof sel === 'string' ? $(sel) : sel; return el ? sheet.candidates(el, prop, width).map((c) => c.value) : []; },
    notes: () => { const w = doc.createTreeWalker(doc.body, 128), list = []; while (w.nextNode()) { const t = clean(w.currentNode.textContent); if (!/[─═]/.test(t)) list.push(t); } return list; },
    tree: (sel = 'body') => { const out = []; const walk = (el, d) => { out.push('· '.repeat(d) + el.tagName.toLowerCase()); [...el.children].forEach((c) => walk(c, d + 1)); }; const el = $(sel); if (el) walk(el, 0); return out; },
  };
  // по одному оператору: ошибка на странице ученика (нет элемента) роняет только свою строку, остальные шаги проверяются
  const ctx = vm.createContext(helpers);
  const deadline = Date.now() + timeout;
  for (const chunk of statements(checkSrc)) {
    const left = deadline - Date.now();
    if (left <= 0) throw new Error('Проверка выполнялась слишком долго');
    try { new vm.Script(chunk).runInContext(ctx, { timeout: left }); } catch (e) {
      if (/timed out/i.test(String(e && e.message))) throw new Error('Проверка выполнялась слишком долго');
    }
  }
  return { lines, notes: [...new Set(notes)] };
}

// Текст проверки → операторы верхнего уровня (копим строки, пока кусок не станет целым скриптом)
const cache = new Map();
export function statements(src) {
  if (cache.has(src)) return cache.get(src);
  const out = [];
  let cur = '';
  for (const line of String(src).split('\n')) {
    cur += line + '\n';
    if (!cur.trim()) continue;
    try { new vm.Script(cur); out.push(cur); cur = ''; } catch { /* оператор ещё не закончился */ }
  }
  if (cur.trim()) out.push(cur);
  cache.set(src, out);
  return out;
}

// Сравнить вывод ученика с эталоном по шагам: шаг сделан, если все его строки совпали.
// want: [{ step, text }] (эталон, собран при сборке) → [{ n, ok, got: [строки ученика, где не совпало] }]
export function compareSteps(want, got) {
  const byStep = (arr) => arr.reduce((m, l) => ((m[l.step] ||= []).push(l.text), m), {});
  const W = byStep(want), G = byStep(got);
  return Object.keys(W).map(Number).sort((a, b) => a - b).map((n) => {
    const w = W[n], g = G[n] || [];
    const bad = [];
    for (let i = 0; i < Math.max(w.length, g.length); i++) if (w[i] !== g[i] && (g[i] === undefined || w[i] === undefined || sameValue(w[i]) !== sameValue(g[i]))) bad.push({ i, got: g[i] ?? null, label: labelOf(w[i] ?? g[i]) });
    return { n, ok: bad.length === 0, bad };
  });
}
// «кнопка: submit · Записаться» → «кнопка» (что проверялось — без ожидаемого значения)
export function labelOf(line) {
  const s = String(line ?? '');
  const i = s.indexOf(':');
  return i > 0 && i < 60 ? s.slice(0, i) : '';
}
