// Практика (часть 4): ученик пишет код, проверщик режима готовит «контекст», критерии задания проверяют его.
// Режим — task.mode. Добавить язык = добавить проверщик сюда; банки описывают только задания и критерии.
//   html — разметка ученика: c.raw, c.doc, c.$, c.$$, c.inBody(el)
//   css  — стили ученика к готовой разметке task.givenHtml: c.sheet, c.$, c.$$, c.get(sel, prop, width)
//   js, ts — код ученика выполняется в песочнице (sandbox/). Критерий либо { run: 'выражение' } —
//            вычисляется там же после кода ученика (true = выполнен; можно вернуть Promise),
//            либо { test: (c) => … } — на сервере: c.raw (код), c.logs (console.log), c.error.
//            task.page — HTML страницы для DOM-заданий, task.fetch — ответы fetch по адресам.
//   read — «исправьте код» без запуска (компоненты React, Node, NestJS): критерии { test: (c) => … }
//            по тексту; c.raw — как написано, c.code — без комментариев (подсказки в комментариях не засчитываются).
//            task.lang — подсветка (jsx, ts, js).
import { StyleSheet } from './graders/css.js';
import { parseDocument, nestingErrors } from './graders/html.js';
import { runSandbox } from './sandbox/index.js';

const DESKTOP = 1200;

const RUNNERS = {
  html: {
    context(task, code) {
      const doc = parseDocument(code);
      const $ = (sel) => doc.querySelector(sel);
      const $$ = (sel) => [...doc.querySelectorAll(sel)];
      const inBody = (el) => !!el && !!el.closest('body') && !el.closest('head');
      return { raw: code, doc, $, $$, inBody };
    },
    notes: (task, code) => nestingErrors(code).slice(0, 3),
  },
  css: {
    context(task, code) {
      const doc = parseDocument(task.givenHtml);
      const sheet = new StyleSheet(code);
      const $ = (sel) => doc.querySelector(sel);
      const $$ = (sel) => [...doc.querySelectorAll(sel)];
      const get = (sel, prop, width = DESKTOP) => sheet.get($(sel), prop, width);
      return { raw: code, doc, sheet, $, $$, get };
    },
    notes: (task, code, ctx) => ctx.sheet.errors.slice(0, 3),
  },
  js: codeRunner('js'),
  ts: codeRunner('ts'),
  read: {
    context: (task, code) => ({ raw: code, code: stripComments(code) }),
    notes: () => [],
  },
};

// Убрать комментарии // и /* */, не трогая строки и шаблоны ('https://…' остаётся)
export function stripComments(src) {
  let out = '', i = 0, q = null;
  const s = String(src || '');
  while (i < s.length) {
    const c = s[i], n = s[i + 1];
    if (q) {
      out += c;
      if (c === '\\') { out += n ?? ''; i += 2; continue; }
      if (c === q) q = null;
      i++;
    } else if (c === '/' && n === '/') { while (i < s.length && s[i] !== '\n') i++; }
    else if (c === '/' && n === '*') { const end = s.indexOf('*/', i + 2); i = end < 0 ? s.length : end + 2; }
    else if (c === '{' && n === '/' && s[i + 2] === '*') { const end = s.indexOf('*/}', i + 3); i = end < 0 ? s.length : end + 3; } // {/* JSX-комментарий */}
    else { if (c === '"' || c === "'" || c === '`') q = c; out += c; i++; }
  }
  return out;
}

function codeRunner(lang) {
  return {
    context(task, code) {
      const checks = task.checks.filter((ch) => ch.run).map((ch) => ({ id: ch.id, expr: ch.run }));
      const out = code.trim() ? runSandbox({ key: task.id + ':' + checks.map((c) => c.expr).join('|'), lang, code, page: task.page, fetch: task.fetch, checks }) : { r: {}, err: {}, logs: [], error: null };
      return { raw: code, logs: out.logs || [], error: out.error, passed: out.r || {}, failed: out.err || {} };
    },
    notes: (task, code, ctx) => [ctx.error, ...Object.values(ctx.failed)].filter(Boolean).slice(0, 3),
  };
}

export const practiceModes = () => Object.keys(RUNNERS);

// → { results: [{ id, label, topic, ok }], notes: [строки-подсказки] }
export function runPractice(task, answer) {
  const code = typeof answer === 'string' ? answer : '';
  const runner = RUNNERS[task.mode];
  if (!runner) throw new Error(`Нет проверщика для режима «${task.mode}»`);
  let ctx = null;
  try { ctx = runner.context(task, code); } catch { ctx = null; }
  const results = task.checks.map((ch) => {
    let ok = false;
    const test = ch.test || ((c) => c.passed?.[ch.id] === true);
    try { ok = !!ctx && code.trim().length > 0 && !!test(ctx); } catch { ok = false; }
    return { id: ch.id, label: ch.label, topic: ch.topic, ok };
  });
  let notes = [];
  try { notes = ctx ? runner.notes(task, code, ctx) : []; } catch { notes = []; }
  return { results, notes };
}
