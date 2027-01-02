// Автопроверка практики (SPEC.md, модуль 12): проверки HTML&CSS для сервера → engine/practice-checks.json.
// Для каждой практики с teacher/<part>-check.js и teacher/<part>-solution:
//   want  — вывод проверки на эталоне (сервер сравнивает с выводом на файлах ученика);
//   steps — шаги ТЗ из комментариев заготовки («── ШАГ N · НАЗВАНИЕ ──», «Что:», «Как:», «Подсказка:», «Проверьте:»);
//   к какому шагу относится строка проверки — считается само: эталон = заготовка + код под каждым шагом;
//   убираем код одного шага (возвращаем строки заготовки) — строки проверки, которые изменились, относятся к этому шагу
//   (строка зависит от нескольких шагов — относим к последнему: верной она станет только после него).
// Эталон и решение ученикам не уходят: файл читает только сервер (engine/ не публикуется).
// Запуск: node scripts/export-practice.mjs [--check] — --check: только проверить, что эталон проходит все шаги, а заготовка — нет.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runMarkup } from '../engine/markup-check.js';
import { jsSpec, runJs, alignSteps, specLine, askOf } from '../engine/js-check.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const C = path.join(ROOT, 'course');
const TEXT = /\.(html|css)$/i;

// Все файлы папки: html/css — текстом, остальные — пустой строкой (для проверки «файл есть»)
function readDir(d, base = d, out = {}) {
  for (const f of fs.readdirSync(d).sort()) {
    const p = path.join(d, f);
    if (fs.statSync(p).isDirectory()) readDir(p, base, out);
    else if (!/^(TASK\.md|\.DS_Store)$/.test(f)) out[path.relative(base, p).split(path.sep).join('/')] = TEXT.test(f) ? fs.readFileSync(p, 'utf8') : '';
  }
  return out;
}

// Шаги ТЗ из комментариев заготовки
const FIELDS = { 'Что': 'what', 'Как': 'how', 'Подсказка': 'hint', 'Проверьте': 'see', 'Зачем': 'why' };
function stepsOf(files) {
  const out = [];
  for (const [name, text] of Object.entries(files)) {
    if (!TEXT.test(name)) continue;
    const lines = text.split('\n');
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i].match(/──\s*ШАГ\s+(\d+)\s*·\s*(.+?)\s*──/);
      if (!m) continue;
      const st = { n: Number(m[1]), title: m[2].trim(), file: name, line: i };
      let key = null, col = 0, end = i + 1;
      while (end < lines.length && !/-->|\*\/|──/.test(lines[end])) end++;
      const width = Math.max(0, ...lines.slice(i + 1, end).map((l) => l.trimEnd().length));
      for (let j = i + 1; j < end; j++) {
        const l = lines[j];
        const f = l.match(/^\s*(Что|Как|Подсказка|Проверьте|Зачем):\s?(.*)$/);
        if (f) { key = FIELDS[f[1]]; st[key] = (st[key] ? st[key] + '\n' : '') + f[2].trim(); col = l.indexOf(f[2], l.indexOf(':') + 1); continue; }
        if (key && l.trim()) st[key] = specLine(st[key] || '', key, l, lines[j - 1], col, width).trimStart();
      }
      out.push(st);
    }
  }
  return out.sort((a, b) => a.n - b.n);
}

// Сколько значений строки проверки («отступ сверху: 40px · по бокам: auto» → 40px, auto) названо в тексте шага
const tokens = (t) => [...new Set((String(t).slice(String(t).indexOf(':') + 1).toLowerCase().match(/#[0-9a-f]{3,8}|-?\d+(?:\.\d+)?(?:px|%|rem|em|s|ms)?|[a-zа-яё-]{3,}/gi) || []))];
function score(line, st) {
  const text = [st.title, st.what, st.how].join(' ').toLowerCase();
  return tokens(line).filter((x) => text.includes(x)).length;
}

// Построчный diff (LCS): участки, где эталон отличается от заготовки → [{ a0, a1, b0, b1 }] (полуинтервалы строк)
function hunks(a, b) {
  const n = a.length, m = b.length;
  const L = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out = [];
  let i = 0, j = 0, cur = null;
  while (i < n || j < m) {
    if (i < n && j < m && a[i] === b[j]) { if (cur) { out.push(cur); cur = null; } i++; j++; continue; }
    cur ||= { a0: i, a1: i, b0: j, b1: j };
    if (j < m && (i >= n || L[i][j + 1] >= L[i + 1][j])) { j++; cur.b1 = j; } else { i++; cur.a1 = i; }
  }
  if (cur) out.push(cur);
  return out;
}

// Эталон без кода шага k: участки diff, которые в заготовке стоят после комментария «ШАГ k» (и до следующего шага), — как в заготовке
function withoutStep(start, sol, steps, k) {
  const out = { ...sol };
  for (const [name, text] of Object.entries(sol)) {
    if (!TEXT.test(name) || !(name in start)) continue;
    const marks = steps.filter((s) => s.file === name).map((s) => [s.line, s.n]).sort((x, y) => x[0] - y[0]);
    if (!marks.some(([, n]) => n === k)) continue;
    const a = start[name].split('\n'), b = text.split('\n');
    const owner = (ai) => { let o = null; for (const [line, n] of marks) if (line < ai) o = n; return o; };
    const res = [];
    let j = 0;
    for (const h of hunks(a, b)) {
      res.push(...b.slice(j, h.b0));
      res.push(...(owner(h.a0) === k ? a.slice(h.a0, h.a1) : b.slice(h.b0, h.b1)));
      j = h.b1;
    }
    res.push(...b.slice(j));
    out[name] = res.join('\n');
  }
  return out;
}

export function exportPractice({ log = console.log } = {}) {
  const out = {};
  let problems = 0;
  for (const track of ['html', 'htmlx', 'git']) { // git: только практики со страницами (git/04, есть teacher/<part>-check.js), коммиты проверяет export-git.mjs; htmlx: второй месяц HTML&CSS
    if (!fs.existsSync(path.join(C, track))) continue;
    for (const n of fs.readdirSync(path.join(C, track)).sort()) {
      for (const part of ['joint', 'solo', 'homework']) {
        const T = path.join(C, track, n, 'teacher');
        const chkFile = path.join(T, part + '-check.js'), solDir = path.join(T, part + '-solution'), mdir = path.join(C, track, n, 'materials', part);
        if (!fs.existsSync(chkFile) || !fs.existsSync(solDir) || !fs.existsSync(mdir)) continue;
        const check = fs.readFileSync(chkFile, 'utf8');
        const sol = readDir(solDir), start = readDir(mdir);
        const steps = stepsOf(start);
        // step(n) в проверке — шаги размечены вручную (ТЗ одним комментарием, правки по нескольким файлам); иначе — считаем
        const explicit = /\bstep\(\d+\)/.test(check);
        const want = runMarkup(sol, check).lines.map(({ px, real, ...l }) => ({ ...l, step: explicit ? l.step : 0 }));
        if (!explicit) for (const s of steps) {
          const got = runMarkup(withoutStep(start, sol, steps, s.n), check).lines;
          want.forEach((w, i) => { if (!got[i] || got[i].text !== w.text) w.step = Math.max(w.step, s.n); });
        }
        // шаг без строк, хотя его код дописывают в чужой участок (margin в правило .card шага 2, комментарий перед hr шага 5):
        // строку, значения которой названы в тексте этого шага заметно чаще, чем в тексте её шага, — относим к нему
        if (!explicit) for (const s of steps) {
          if (want.some((w) => w.step === s.n)) continue;
          for (const w of want) {
            const own = steps.find((x) => x.n === w.step);
            const mine = score(w.text, s), theirs = own ? score(w.text, own) : 0;
            if (mine >= 2 && mine > theirs) w.step = s.n;
          }
        }
        // заготовка: какие шаги уже «сделаны» (их нет смысла проверять — готовые части каркаса)
        const base = runMarkup(start, check).lines;
        const doneInStart = new Set(steps.map((s) => s.n).filter((k) => want.some((w) => w.step === k) && want.every((w, i) => w.step !== k || (base[i] && base[i].text === w.text))));
        const id = track + '/' + n;
        const noLines = steps.filter((s) => !want.some((w) => w.step === s.n)).map((s) => s.n);
        if (noLines.length || doneInStart.size) {
          log('· ' + id + ' ' + part + (noLines.length ? ' — шаги без строк проверки: ' + noLines.join(', ') : '') + (doneInStart.size ? ' — в заготовке уже сделаны: ' + [...doneInStart].join(', ') : ''));
        }
        if (!steps.length) { problems++; log('✗ ' + id + ' ' + part + ': в заготовке нет шагов «── ШАГ N · … ──»'); continue; }
        (out[id] ||= {})[part] = {
          steps: steps.map(({ n: k, title, what = '', how = '', hint = '', see = '', file }) => ({ n: k, title, what, how, hint, see, file, checked: want.some((w) => w.step === k) && !doneInStart.has(k) })),
          want, check, ...askOf(start),
          files: Object.keys(start).filter((f) => TEXT.test(f)), given: Object.keys(start),
        };
      }
    }
  }
  return { out, problems };
}

// JavaScript: код ученика — materials/<part>/script.js; эталон — teacher/<part>-solution.js; действия — teacher/<part>-actions.js.
// Берём только практики, где эталон в песочнице выводит ровно «Проверку» ТЗ (как в verify.mjs), а заготовка — нет.
// Пока без: «── RELOAD ──» (перезагрузка страницы), модулей из нескольких файлов (js/21).
export async function exportJs({ log = console.log } = {}) {
  const out = {};
  for (const [track, n] of ['js', 'ts'].flatMap((tr) => fs.readdirSync(path.join(C, tr)).sort().map((x) => [tr, x]))) {
    for (const part of ['joint', 'solo', 'homework']) {
      const mdir = path.join(C, track, n, 'materials', part), T = path.join(C, track, n, 'teacher');
      let specFile = path.join(mdir, 'script.js'), solFile = path.join(T, part + '-solution.js');
      const actFile = path.join(T, part + '-actions.js'), solDir = path.join(T, part + '-solution');
      // модули (JS #21): несколько файлов, главный — из <script type="module" src="…"> в index.html
      let entry = null;
      // TypeScript (уроки TS 1–5): проект src/*.ts, главный — src/main.ts; запуск — как «npm start» (типы не проверяются)
      if (track === 'ts' && fs.existsSync(path.join(mdir, 'src', 'main.ts')) && fs.existsSync(solDir) && !fs.existsSync(path.join(mdir, 'index.html'))) {
        entry = 'src/main.ts'; specFile = path.join(mdir, entry); solFile = solDir;
      }
      if (!entry && !fs.existsSync(specFile) && fs.existsSync(solDir) && fs.existsSync(path.join(mdir, 'index.html'))) {
        const mm = fs.readFileSync(path.join(mdir, 'index.html'), 'utf8').match(/<script[^>]*type=["']module["'][^>]*src=["']\.?\/?([^"']+)["']/);
        if (mm && fs.existsSync(path.join(mdir, mm[1]))) { entry = mm[1]; specFile = path.join(mdir, entry); solFile = solDir; }
      }
      if (!fs.existsSync(specFile) || !fs.existsSync(solFile)) continue;
      const jsFiles = (d, pre = '') => Object.fromEntries(fs.readdirSync(path.join(d, pre)).flatMap((f) => {
        const rel = pre ? pre + '/' + f : f;
        if (f === 'node_modules') return [];
        if (fs.statSync(path.join(d, rel)).isDirectory()) return Object.entries(jsFiles(d, rel));
        return /\.(m?js|ts)$/.test(f) && !/\.d\.ts$/.test(f) ? [[rel, fs.readFileSync(path.join(d, rel), 'utf8')]] : [];
      }));
      const id = track + '/' + n;
      let actions = fs.existsSync(actFile) ? fs.readFileSync(actFile, 'utf8') : '';
      // «── RELOAD ──» — перезагрузка страницы (localStorage остаётся); всё до «── HELPERS END ──» — в каждую часть
      let reload = null;
      if (/── RELOAD ──/.test(actions)) {
        const hm = actions.match(/^\/\/ ── HELPERS END ──.*$/m);
        const helpers = hm ? actions.slice(0, hm.index) : '';
        const rest = hm ? actions.slice(hm.index + hm[0].length) : actions;
        reload = { helpers, chunks: rest.split(/^\/\/ ── RELOAD ──.*$/m) }; // пустая часть после последнего RELOAD — тоже загрузка страницы
        actions = '';
      } // «── HELPERS END ──» остаётся: модулям (TS #6) помощники нужны в каждой части действий
      const spec = fs.readFileSync(specFile, 'utf8');
      const { steps, want } = jsSpec(spec);
      if (!steps.length || !want.length) { log('· ' + id + ' ' + part + ' — пропуск: нет шагов с «Проверкой»'); continue; }
      const htmlF = path.join(mdir, 'index.html');
      const html = fs.existsSync(htmlF) ? fs.readFileSync(htmlF, 'utf8') : '';
      const page = /<(main|section|ul|article|div|form)\b/.test(html) ? html.replace(/<script[^>]*src=[^>]*><\/script>/g, '') : null;
      const fetch = {};
      for (const d of [mdir, path.join(mdir, 'public')]) if (fs.existsSync(d)) for (const f of fs.readdirSync(d)) if (/\.json$/.test(f) && !/^(package|package-lock|tsconfig)\.json$/.test(f)) fetch[f] = JSON.parse(fs.readFileSync(path.join(d, f), 'utf8'));
      const task = { id: id + ':' + part, mode: 'js', actions, ...(reload ? { reload } : {}), ...(entry ? { entry } : {}), page, fetch: Object.keys(fetch).length ? fetch : null };
      const sol = await runJs(task, entry ? jsFiles(solFile) : fs.readFileSync(solFile, 'utf8'));
      // бонус по желанию: в проверку ученика не входит, но решение учителя его выводит — сверяем вместе с ним (27.12)
      const all = jsSpec(spec.replace(/──\s*БОНУС[^─\n]*/g, '── ШАГ 99 · БОНУС ')).want;
      const same = !sol.error && sol.logs.length === all.length && all.every((w, i) => w.text === sol.logs[i]);
      if (!same) { log('· ' + id + ' ' + part + ' — пропуск: эталон в песочнице выводит не то' + (sol.error ? ' (' + sol.error + ')' : '')); continue; }
      const start = await runJs(task, entry ? jsFiles(mdir) : spec);
      const startSteps = alignSteps(want, start.logs);
      if (startSteps.every((x) => x.ok)) { log('· ' + id + ' ' + part + ' — пропуск: заготовка проходит все шаги'); continue; }
      const done0 = new Set(startSteps.filter((x) => x.ok).map((x) => x.n));
      (out[id] ||= {})[part] = {
        mode: 'js', ...task, ...askOf(entry ? jsFiles(mdir) : { 'script.js': spec }),
        steps: steps.map(({ n: k, title, what, how, hint, see, act }) => ({ n: k, title, what, how: [how, act && 'Действие: ' + act].filter(Boolean).join('\n'), hint, see, file: entry || 'script.js', checked: want.some((w) => w.step === k) && !done0.has(k) })),
        want, files: entry ? Object.keys(jsFiles(mdir)) : ['script.js'],
      };
    }
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { out, problems } = exportPractice();
  Object.assign(out, await exportJs());
  const parts = Object.values(out).reduce((s, x) => s + Object.keys(x).length, 0);
  if (!process.argv.includes('--check')) fs.writeFileSync(path.join(ROOT, 'engine', 'practice-checks.json'), JSON.stringify(out));
  console.log('✓ engine/practice-checks.json: практик с автопроверкой — ' + parts);
  if (problems) process.exit(1);
}
