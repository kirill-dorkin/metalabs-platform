// Автопроверка практики React: ТЗ из materials/<часть>/src и сценарий teacher/<часть>-actions.js → engine/react-checks.json.
// Код ученика выполняется в его браузере (web/app/react-check.js), поэтому сюда попадает только то, что ученику можно видеть:
// шаги ТЗ, строки «Проверка», действия и ожидания на странице, файлы заготовки. Из решения учителя берутся только имена файлов, которые пишет ученик (own).
// Метки в сценарии (для verify.mjs это обычные комментарии):
//   «// ── STEP 3 ──»           действия, проверки и вывод консоли ниже относятся к шагу 3 (можно несколько: STEP 6 7);
//   «// ── STEP 7 AFTER 5 6 ──» без шагов 5 и 6 шаг 7 проверить нельзя: если они не сделаны, он «не проверен», а не «не сделан»;
//   метка сразу после короткой паузы (WAIT 50) — «заглянули посреди шага»: вывод консоли остаётся и за прерванным шагом;
//   «// ── WAIT [мс] ──», «// ── RELOAD ──», «// ── HELPERS END ──» — как в verify.mjs.
// Запуск: node scripts/export-react.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'acorn';
import { jsSpec, askOf } from '../engine/js-check.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REACT = path.join(ROOT, 'course', 'react');
const LIBS = { 'react-router-dom': 'router', '@reduxjs/toolkit': 'redux', 'react-redux': 'redux', '@tanstack/react-query': 'query' };

function readDir(dir, pre = '', out = {}) {
  if (!fs.existsSync(dir)) return out;
  for (const f of fs.readdirSync(dir).sort()) {
    if (f === '.DS_Store') continue;
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) readDir(p, pre + f + '/', out); else out[pre + f] = fs.readFileSync(p, 'utf8');
  }
  return out;
}

// «Страница: …» каждого шага (то, что должно быть видно) → { номер шага: текст }
function pages(spec) {
  const out = {};
  let n = null, on = false;
  for (const line of spec.split('\n')) {
    const h = line.match(/──\s*ШАГ\s+(\d+)/);
    if (h) { n = Number(h[1]); on = false; continue; }
    if (/^\/\/\s*──/.test(line)) { n = null; on = false; continue; }
    const m = line.match(/^\/\/ ([А-Я][а-я]+)(?: через [\d.,]+ с)?:\s?(.*)$/);
    if (m) { on = n !== null && m[1] === 'Страница'; if (on) out[n] = m[2].trim(); continue; }
    const c = line.match(/^\/\/\s{2,}(\S.*)$/);
    if (on && c) out[n] += ' ' + c[1].trim(); else on = false;
  }
  return out;
}

// Кнопку, строку и ссылку ищем не строже, чем написано в ТЗ: пробелы, вид тире и кавычек, порядок в строке списка не важны
export function lenient(helpers) {
  const out = helpers
    .replace(/\bli\.textContent(?:\.trim\(\))?\.startsWith\((\w+)\)/g, '__has(li.textContent, $1)')
    .replace(/\b(\w+(?:\.querySelector\([^)]*\))?)\.textContent(?:\.trim\(\))?\.startsWith\((\w+)\)/g, '__starts($1.textContent, $2)')
    .replace(/\b(\w+(?:\.querySelector\([^)]*\))?)\.textContent(?:\.trim\(\))?\s*===\s*(\w+)/g, '__same($1.textContent, $2)');
  if (/textContent(\.trim\(\))?(\.startsWith|\s*===)/.test(out)) throw new Error('помощник сравнивает текст строго: ' + out);
  return out;
}

const POSITIVE = new Set(['__expect', '__first', '__see', '__value', '__style', '__ok', '__seen']);

// Сценарий → операции: ['s', шаги, прерванные шаги] · ['w', мс] · ['d', код] · ['c', код, строго] · ['r'] · ['l', шаг] (сверить вывод консоли шага)
export function scenario(text, want, { console: all = false } = {}) {
  const hm = text.match(/^\/\/ ── HELPERS END ──.*$/m);
  const helpers = hm ? lenient(text.slice(0, hm.index)) : '';
  const body = hm ? text.slice(hm.index + hm[0].length) : text;
  const ops = [], after = {}, proof = new Set(Object.keys(want).map(Number));
  let cur = [], strict = false;
  // между метками — обычный код: каждая инструкция отдельной операцией, чтобы неудача одной не отменяла следующие
  for (const part of body.split(/^(\/\/ ── (?:STEP|WAIT|RELOAD).*)$/m)) {
    const mark = part.match(/^\/\/ ── (STEP|WAIT|RELOAD)\s*([\d ]*?)\s*(?:AFTER ([\d ]+?))?\s*──/);
    if (mark) {
      if (mark[1] === 'RELOAD') { ops.push(['r']); strict = false; }
      if (mark[1] === 'WAIT') { ops.push(['w', Number(mark[2]) || 0]); strict = Number(mark[2]) > 0 && Number(mark[2]) < 100; }
      if (mark[1] === 'STEP') {
        const inside = strict ? cur : null;
        cur = mark[2].split(/\s+/).map(Number);
        ops.push(['s', cur, ...(inside ? [inside] : [])]);
        for (const n of cur) after[n] = [...new Set([...(after[n] || []), ...(mark[3] || '').split(/\s+/).filter(Boolean).map(Number)])].filter((x) => x !== n);
      }
      continue;
    }
    for (const st of parse(part, { ecmaVersion: 'latest' }).body) {
      if (st.type !== 'ExpressionStatement') throw new Error('в сценарии только вызовы (объявления — до HELPERS END): ' + part.slice(st.start, st.end));
      if (!cur.length) throw new Error('действие до первой метки STEP: ' + part.slice(st.start, st.end));
      const code = part.slice(st.expression.start, st.expression.end);
      const name = st.expression.callee?.name || '';
      const check = name.startsWith('__') && name !== '__slow';
      ops.push(check ? ['c', code, ...(strict ? [1] : [])] : ['d', code]);
      if (check && (POSITIVE.has(name) || (name === '__count' && st.expression.arguments[1].value > 0))) cur.forEach((n) => proof.add(n));
      if (!check) strict = false;
    }
  }
  // вывод консоли шага сверяем там, где кончился его последний участок
  for (const n of Object.keys(want).map(Number)) {
    let i = ops.length;
    const marks = ops.map((o, k) => (o[0] === 's' ? k : -1)).filter((k) => k >= 0);
    const last = marks.filter((k) => ops[k][1].includes(n)).pop();
    if (last === undefined) { if (!all) throw new Error('нет метки STEP для шага ' + n + ' с «Проверкой»'); } else i = marks.find((k) => k > last) ?? ops.length;
    ops.splice(i, 0, ['l', n]);
  }
  return { helpers, ops, after, proof };
}

export function exportReact({ log = console.log } = {}) {
  const out = {};
  for (const n of fs.readdirSync(REACT).sort()) {
    for (const part of ['joint', 'solo', 'homework']) {
      const mdir = path.join(REACT, n, 'materials', part), src = readDir(path.join(mdir, 'src'), 'src/');
      const id = 'react/' + n, solved = readDir(path.join(REACT, n, 'teacher', part + '-solution', 'src'), 'src/');
      const specFile = Object.keys(src).find((f) => /^\/\/ ── ШАГ 1 /m.test(src[f]));
      if (!specFile) { if (fs.existsSync(mdir)) log(`· ${id} ${part} — пропуск: в заготовке нет кода с шагами`); continue; }
      const { steps, want: lines } = jsSpec(src[specFile]);
      const want = {};
      for (const w of lines) (want[w.step] ||= []).push(w.text);
      const actFile = path.join(REACT, n, 'teacher', part + '-actions.js');
      const page = pages(src[specFile]);
      const entry = ['src/main.tsx', 'src/main.ts'].find((f) => src[f] !== undefined);
      const console_ = entry === 'src/main.ts'; // React #11: страницы нет, весь вывод появляется сразу
      let s;
      try { s = scenario(fs.existsSync(actFile) ? fs.readFileSync(actFile, 'utf8') : '', want, { console: console_ }); } catch (e) { throw new Error(`${id} ${part}: ${e.message}`); }
      const pkg = JSON.parse(fs.readFileSync(path.join(mdir, 'package.json'), 'utf8')).dependencies || {};
      const html = fs.existsSync(path.join(mdir, 'index.html')) ? fs.readFileSync(path.join(mdir, 'index.html'), 'utf8') : '<title></title><body></body>';
      const checked = steps.filter((x) => s.proof.has(x.n)).map((x) => x.n);
      const bad = Object.keys(s.after).map(Number).filter((k) => !steps.some((x) => x.n === k));
      if (bad.length) throw new Error(`${id} ${part}: в сценарии шаги, которых нет в ТЗ: ${bad}`);
      (out[id] ||= {})[part] = {
        steps: steps.map((x) => ({
          n: x.n, title: x.title, what: x.what, how: [x.how, x.act && 'Действие: ' + x.act].filter(Boolean).join(' '), hint: x.hint,
          see: [x.see, page[x.n]].filter(Boolean).join(' · '), checked: checked.includes(x.n), ...(s.after[x.n]?.length ? { after: s.after[x.n] } : {}),
        })),
        files: Object.keys(src), ...askOf(src),
        base: { ...src, ...readDir(path.join(mdir, 'public'), 'public/') },
        own: Object.keys(src).filter((f) => f in solved && solved[f] !== src[f] && f !== 'src/TASK.ts'), // эти файлы пишет ученик: не прислал нужный, просим файл, а не ставим оценку
        spec: {
          entry, libs: [...new Set(['core', ...Object.keys(pkg).map((k) => LIBS[k]).filter(Boolean)])], ...(console_ ? { console: true } : {}),
          title: (html.match(/<title>([^<]*)/) || [])[1] || '', body: ((html.match(/<body[^>]*>([\s\S]*)<\/body>/) || [])[1] || '').replace(/<script[\s\S]*?<\/script>/g, '').trim(),
          want, helpers: s.helpers, ops: s.ops,
        },
      };
      const skip = steps.filter((x) => !checked.includes(x.n)).map((x) => x.n);
      log(`✓ ${id} ${part}: проверяется ${checked.length} из ${steps.length}${skip.length ? ', сами не проверяются: ' + skip.join(', ') : ''}`);
    }
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) fs.writeFileSync(path.join(ROOT, 'engine', 'react-checks.json'), JSON.stringify(exportReact()));
