// Практика (часть 4): ученик пишет код, проверщик режима готовит «контекст», критерии задания проверяют его.
// Режим — task.mode. Добавить язык = добавить проверщик сюда; банки описывают только задания и критерии.
//   html — разметка ученика: c.raw, c.doc, c.$, c.$$, c.inBody(el)
//   css  — стили ученика к готовой разметке task.givenHtml: c.sheet, c.$, c.$$, c.get(sel, prop, width)
import { StyleSheet } from './graders/css.js';
import { parseDocument, nestingErrors } from './graders/html.js';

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
};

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
    try { ok = !!ctx && code.trim().length > 0 && !!ch.test(ctx); } catch { ok = false; }
    return { id: ch.id, label: ch.label, topic: ch.topic, ok };
  });
  let notes = [];
  try { notes = ctx ? runner.notes(task, code, ctx) : []; } catch { notes = []; }
  return { results, notes };
}
