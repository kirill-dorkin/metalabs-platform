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
// given: имена файлов заготовки. Их школа раздала сама, поэтому ссылка на такой файл верная, даже если его не прислали (02.01:
// страница «Практика в браузере» картинок не шлёт, и верный путь к фото назывался «не тем»)
// → { lines: [{ step, text, whole?, px?, real? }], notes: ['…'], missing: [страницы заготовки, которых нет в работе] }; notes — разбор ученику
// px — та же строка, где rem, em и var() посчитаны, как в браузере: 1.5rem вместо 24px тоже верно (02.01). text остаётся как написано
// real — та же строка по итогу на странице (StyleSheet.real): inherit, общее правило, тень с лишним нулём, margin: auto вместо space-between.
// С эталоном сверяется его запись: урок про var() и rem требует именно их
export function runMarkup(files, checkSrc, { timeout = 1500, given = [], mode = 'get' } = {}) {
  const lines = [], notes = [], missing = [];
  let doc, sheet, here = '', step = 0;
  const has = (rel) => Object.prototype.hasOwnProperty.call(files, rel);
  const load = (rel) => {
    const file = P.normalize(P.join(here, rel)).replace(/^\.\//, '');
    if (!has(file)) { notes.push('Нет файла ' + file); if (given.includes(file)) missing.push(file); doc = parseHTML('<!DOCTYPE html><html><head></head><body></body></html>').document; sheet = new StyleSheet(''); return; }
    const html = files[file];
    const doctype = /^[ \t]*<!doctype html>/im; // написал страницу внутри комментария с заданием: файл для браузера пустой
    if (doctype.test(html) && !doctype.test(html.replace(/<!--[\s\S]*?(-->|$)/g, ''))) notes.push(file + ': ваш код стоит внутри комментария, браузер его не видит. Перенесите его ниже строки -->');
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
      else { notes.push('Не найден файл стилей «' + href + '» — проверьте href в <link>'); if (given.includes(f)) missing.push(f); }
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
    whole: (name, value) => lines.push({ step, text: name + ': ' + value, whole: true }), // сверка всей страницы: compareSteps
    open: (rel) => { here = ''; load(rel); },
    exists: (rel) => {
      if (!rel || /^[a-z]+:/i.test(rel) || rel.startsWith('#')) return false;
      const f = P.normalize(P.join(here, String(rel).split('#')[0]));
      return !f.startsWith('..') && (has(f) || given.includes(f));
    },
    $, $$: (sel) => [...doc.querySelectorAll(sel)],
    text: (sel) => { const el = $(sel); return el ? clean(el.textContent) : '—'; },
    count: (sel) => doc.querySelectorAll(sel).length,
    attr: (sel, name) => { const el = $(sel); return el && el.hasAttribute(name) ? (/^(href|src|action)$/.test(name) ? el.getAttribute(name).replace(/^(\.\/)+(?=.)/, '') : el.getAttribute(name)) : '—'; }, // ./img/a.svg и img/a.svg — один файл
    // кадры анимации: frames('rise') → «from (opacity, transform) · to (opacity, transform)» (HTML&CSS #22)
    frames: (name) => sheet.frames(name),
    css: (sel, prop, width = 1200) => { const el = typeof sel === 'string' ? $(sel) : sel; return (el && sheet[mode](el, prop, width)) || '—'; },
    hover: (sel, prop, width = 1200, state = 'hover') => { const el = typeof sel === 'string' ? $(sel) : sel; return (el && sheet[mode](el, prop, width, { dynamic: state })) || '—'; },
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
  if (mode === 'get') for (const [key, other] of [['px', 'computed'], ['real', 'real']]) {
    if (key === 'px' && !Object.entries(files).some(([f, x]) => /\.(html|css)$/i.test(f) && /\dr?em\b|var\(/.test(x))) continue;
    const same = runMarkup(files, checkSrc, { timeout, given, mode: other }).lines;
    if (same.length === lines.length) lines.forEach((l, i) => { if (same[i].text !== l.text) l[key] = same[i].text; });
  }
  return { lines, notes: [...new Set(notes)], missing };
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
// want: [{ step, text, whole? }] (эталон, собран при сборке) → [{ n, ok, bad: [строки ученика, где не совпало] }]
// whole — строка про всю страницу (дерево тегов): её портит ошибка любого шага. Поэтому, пока не сделан другой шаг, остальное
// в этом шаге верно, он засчитан: одна ошибка снимает один шаг, а не два (02.01)
export function compareSteps(want, got) {
  const byStep = (arr, key) => arr.reduce((m, l) => ((m[l.step] ||= []).push(l[key] ?? l.text), m), {});
  const W = byStep(want, 'text'), G = byStep(got, 'text'), P = byStep(got, 'px'), R = byStep(got, 'real'), whole = new Set(want.filter((l) => l.whole).map((l) => l.text));
  const res = Object.keys(W).map(Number).sort((a, b) => a - b).map((n) => {
    const w = W[n], g = G[n] || [], p = P[n] || [], r = R[n] || [];
    const bad = [];
    for (let i = 0; i < Math.max(w.length, g.length); i++) if (w[i] !== g[i] && (g[i] === undefined || w[i] === undefined || ![g[i], p[i], r[i]].some((x) => sameValue(x) === sameValue(w[i])))) bad.push({ i, got: g[i] ?? null, label: labelOf(w[i] ?? g[i]) });
    return { n, ok: bad.length === 0, bad, side: w.some((t) => !whole.has(t)) && bad.every((b) => whole.has(w[b.i])) };
  });
  return res.map(({ side, ...r }) => (!r.ok && side && res.some((x) => !x.ok && !x.side) ? { ...r, ok: true, bad: [] } : r));
}
// «кнопка: submit · Записаться» → «кнопка» (что проверялось — без ожидаемого значения)
export function labelOf(line) {
  const s = String(line ?? '');
  const i = s.indexOf(':');
  return i > 0 && i < 60 ? s.slice(0, i) : '';
}
