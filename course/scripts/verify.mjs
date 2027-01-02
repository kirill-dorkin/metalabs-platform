// Проверка решений: запускает teacher/<part>-solution.js и сверяет вывод
// с «Проверкой» из materials/<part>/script.js построчно.
// Уроки со страницей (в index.html есть <body> с разметкой) запускаются в jsdom.
// Уроки HTML&CSS (трек html): ТЗ в комментариях index.html / style.css, решение — папка
// teacher/<part>-solution, вывод печатает teacher/<part>-check.js (помощники text, count, css…).
// Запуск: node scripts/verify.mjs [js/14]
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import os from 'node:os';
import { spawn, spawnSync } from 'node:child_process';
import { JSDOM } from 'jsdom';
import { createRequire } from 'node:module';
const esbuild = createRequire(import.meta.url)('esbuild');
import { StyleSheet, nestingErrors } from './lib/grading.mjs';
import { heavy } from '../../scripts/prisma-lock.mjs';

process.on('exit', await heavy());

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const only = process.argv[2];

// «Проверка: a» + строки-продолжения «//           b» → ['a', 'b'].
// «Проверка через 1.5 с: x» — асинхронный вывод: идёт после всего синхронного, по времени.
function expected(spec) {
  const sync = [], timed = [];
  const lines = spec.slice(Math.max(0, spec.indexOf('── ШАГ'))).split('\n');
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^\s*\/\/\s*Проверка(?: через ([\d.,]+) с)?:\s?(.*)$/);
    if (!m) continue;
    const bucket = [];
    if (m[2].trim()) bucket.push(m[2].trimEnd());
    const start = lines[i].indexOf(':', lines[i].indexOf('Проверка')) + 2;
    while (i + 1 < lines.length) {
      const next = lines[i + 1];
      const mm = next.match(/^(\s*\/\/)(\s+)(\S.*)$/);
      if (!mm || next.indexOf(mm[3]) < start || /^(Что|Зачем|Как|Проверка|Действие|Страница|Подсказка|Нельзя|Ответы|Вопрос|Повторяем|ВНИМАНИЕ|Редактор)( через [\d.,]+ с)?:/.test(mm[3])) break;
      bucket.push(mm[3].trimEnd());
      i++;
    }
    if (m[1] === undefined) sync.push(...bucket);
    else bucket.forEach((b) => timed.push([parseFloat(m[1].replace(',', '.')), timed.length, b]));
  }
  timed.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return sync.concat(timed.map((t) => t[2]));
}
const fmt = (x) => {
  if (x === null) return 'null';
  if (x === undefined) return 'undefined';
  if (Array.isArray(x)) return '[' + x.map((v) => (typeof v === 'string' ? '"' + v + '"' : fmt(v))).join(', ') + ']';
  if (typeof x === 'object' && x && x.nodeType === 1) return '<' + x.tagName.toLowerCase() + '>';
  if (typeof x === 'object') return JSON.stringify(x);
  return String(x);
};


// Асинхронный код и модули — в настоящем Node. fetch("файл.json") читает файл из папки материалов.
function runNode(dir, code, mdir) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mlv-'));
  const shim = "import fs from 'node:fs'; import path from 'node:path';\n"
    + "globalThis.fetch = async (url) => { const f = path.join(" + JSON.stringify(mdir) + ", String(url).replace(/^\\.?\\//, ''));"
    + " if (!fs.existsSync(f)) return { ok: false, status: 404, json: async () => { throw new Error('404'); }, text: async () => '' };"
    + " const t = fs.readFileSync(f, 'utf8'); return { ok: true, status: 200, json: async () => JSON.parse(t), text: async () => t }; };\n"
    + "const fmt = (x) => x === null ? 'null' : x === undefined ? 'undefined' : Array.isArray(x) ? '[' + x.map((v) => typeof v === 'string' ? '\"' + v + '\"' : fmt(v)).join(', ') + ']' : typeof x === 'object' ? JSON.stringify(x) : String(x);\n"
    + "console.log = (...a) => process.stdout.write(a.map(fmt).join(' ') + '\\n'); console.error = console.log;\n";
  fs.writeFileSync(path.join(tmp, '__shim.mjs'), shim);
  fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
  if (dir) fs.cpSync(dir, tmp, { recursive: true });
  else fs.writeFileSync(path.join(tmp, 'main.js'), code);
  const r = spawnSync('node', ['--import', './__shim.mjs', 'main.js'], { cwd: tmp, encoding: 'utf8', timeout: 20000 });
  fs.rmSync(tmp, { recursive: true, force: true });
  const lines = r.stdout.split('\n'); lines.pop();
  if (r.status !== 0) lines.push('!! ' + (r.stderr.split('\n').find((l) => /Error/.test(l)) || 'exit ' + r.status));
  return lines;
}

// TypeScript: строгая проверка типов (tsc --noEmit), потом запуск через tsx
const BIN = path.join(ROOT, 'node_modules', '.bin');
function runTS(dir, mdir) {
  fs.mkdirSync(path.join(ROOT, '.verify-tmp'), { recursive: true });
  const tmp = fs.mkdtempSync(path.join(ROOT, '.verify-tmp', 'ts-'));
  fs.cpSync(dir, tmp, { recursive: true });
  for (const f of fs.readdirSync(mdir)) if (/\.json$/.test(f) && f !== 'package.json' && f !== 'tsconfig.json') fs.copyFileSync(path.join(mdir, f), path.join(tmp, f));
  const tsconfig = path.join(mdir, 'tsconfig.json');
  if (fs.existsSync(tsconfig)) fs.copyFileSync(tsconfig, path.join(tmp, 'tsconfig.json'));
  fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
  const out = [];
  const tc = spawnSync(path.join(BIN, 'tsc'), ['--noEmit', '-p', tmp], { encoding: 'utf8' });
  if (tc.status !== 0) out.push('!! tsc: ' + (tc.stdout.split('\n').find((l) => /error TS/.test(l)) || tc.stdout.slice(0, 200)));
  const shim = "const fmt = (x) => x === null ? 'null' : x === undefined ? 'undefined' : Array.isArray(x) ? '[' + x.map((v) => typeof v === 'string' ? '\"' + v + '\"' : fmt(v)).join(', ') + ']' : typeof x === 'object' ? JSON.stringify(x) : String(x);\n"
    + "console.log = (...a) => process.stdout.write(a.map(fmt).join(' ') + '\\n'); console.error = console.log;\n"
    + "import fs from 'node:fs'; const realFetch = globalThis.fetch; globalThis.fetch = async (url, opts) => { if (/^https?:/.test(String(url))) return realFetch(url, opts); const f = " + JSON.stringify(tmp) + " + '/' + String(url).replace(/^\\.?\\//, '');"
    + " if (!fs.existsSync(f)) return { ok: false, status: 404, json: async () => { throw new Error('404'); } };"
    + " const t = fs.readFileSync(f, 'utf8'); return { ok: true, status: 200, json: async () => JSON.parse(t) }; };\n";
  fs.writeFileSync(path.join(tmp, '__shim.mjs'), shim);
  // src/check.ts — готовая проверка API (поднимает сервер, шлёт запросы, печатает ответы)
  const entry = fs.existsSync(path.join(tmp, 'src', 'check.ts')) ? 'src/check.ts' : 'src/main.ts';
  const r = spawnSync(path.join(BIN, 'tsx'), ['--import', './__shim.mjs', entry], { cwd: tmp, encoding: 'utf8', timeout: 30000 });
  fs.rmSync(tmp, { recursive: true, force: true });
  const lines = r.stdout.split('\n'); lines.pop();
  // exitCode = 1 без текста в stderr — намеренный код выхода программы, а не падение
  if (r.status !== 0 && r.stderr.trim()) lines.push('!! ' + (r.stderr.split('\n').find((l) => /Error/.test(l)) || 'exit ' + r.status));
  return out.concat(lines);
}

// NestJS: декораторам нужны метаданные (emitDecoratorMetadata) — их даёт только tsc.
// Компилируем решение в dist/ и запускаем готовую проверку dist/check.js в node.
function runNest(dir, mdir) {
  fs.mkdirSync(path.join(ROOT, '.verify-tmp'), { recursive: true });
  const tmp = fs.mkdtempSync(path.join(ROOT, '.verify-tmp', 'nest-'));
  fs.cpSync(dir, tmp, { recursive: true });
  fs.copyFileSync(path.join(mdir, 'tsconfig.json'), path.join(tmp, 'tsconfig.json'));
  fs.writeFileSync(path.join(tmp, 'package.json'), '{}');
  const out = [];
  // Prisma: своя пустая база на каждый прогон (SQLite-файл рядом со схемой) и свежий клиент
  const env = { ...process.env };
  if (fs.existsSync(path.join(tmp, 'prisma', 'schema.prisma'))) {
    env.DATABASE_URL = 'file:./verify.db';
    // есть миграции — применяем их (как prisma migrate reset), иначе — db push
    const migrations = fs.existsSync(path.join(tmp, 'prisma', 'migrations'));
    const args = migrations ? ['migrate', 'reset', '--force', '--skip-seed', '--schema', 'prisma/schema.prisma'] : ['db', 'push', '--force-reset', '--schema', 'prisma/schema.prisma'];
    const db = spawnSync(path.join(BIN, 'prisma'), args, { cwd: tmp, env, encoding: 'utf8' });
    if (db.status !== 0) out.push('!! prisma: ' + (db.stderr || db.stdout).split('\n').filter(Boolean).slice(-2).join(' '));
  }
  const tc = spawnSync(path.join(BIN, 'tsc'), ['-p', tmp], { encoding: 'utf8' });
  if (tc.status !== 0) out.push('!! tsc: ' + (tc.stdout.split('\n').find((l) => /error TS/.test(l)) || tc.stdout.slice(0, 200)));
  // сид (src/seed.ts) — как prisma migrate reset: после миграций, до проверки
  if (fs.existsSync(path.join(tmp, 'dist', 'seed.js'))) {
    const sd = spawnSync('node', ['dist/seed.js'], { cwd: tmp, env, encoding: 'utf8', timeout: 30000 });
    if (sd.status !== 0) out.push('!! seed: ' + (sd.stderr.split('\n').find((l) => /Error/.test(l)) || 'exit ' + sd.status));
  }
  const r = spawnSync('node', ['dist/check.js'], { cwd: tmp, env, encoding: 'utf8', timeout: 30000 });
  fs.rmSync(tmp, { recursive: true, force: true });
  const lines = r.stdout.split('\n'); lines.pop();
  if (r.status !== 0 && r.stderr.trim()) lines.push('!! ' + (r.stderr.split('\n').find((l) => /Error/.test(l)) || 'exit ' + r.status));
  return out.concat(lines);
}

// Fullstack (NestJS #14+): поднять api/ решения на свободном порту — миграции, сид, node dist/main.js.
// main.ts слушает process.env.PORT и печатает «Сервер: http://localhost:<порт>».
async function startApi(dir, mdir) {
  fs.mkdirSync(path.join(ROOT, '.verify-tmp'), { recursive: true });
  const tmp = fs.mkdtempSync(path.join(ROOT, '.verify-tmp', 'api-'));
  fs.cpSync(dir, tmp, { recursive: true });
  fs.copyFileSync(path.join(mdir, 'tsconfig.json'), path.join(tmp, 'tsconfig.json'));
  fs.writeFileSync(path.join(tmp, 'package.json'), '{}');
  const env = { ...process.env, DATABASE_URL: 'file:./verify.db', PORT: '0' };
  const errs = [];
  if (fs.existsSync(path.join(tmp, 'prisma', 'schema.prisma'))) {
    const db = spawnSync(path.join(BIN, 'prisma'), ['migrate', 'reset', '--force', '--skip-seed', '--schema', 'prisma/schema.prisma'], { cwd: tmp, env, encoding: 'utf8' });
    if (db.status !== 0) errs.push('!! prisma: ' + (db.stderr || db.stdout).split('\n').filter(Boolean).slice(-1)[0]);
  }
  const tc = spawnSync(path.join(BIN, 'tsc'), ['-p', tmp], { encoding: 'utf8' });
  if (tc.status !== 0) errs.push('!! tsc api: ' + (tc.stdout.split('\n').find((l) => /error TS/.test(l)) || ''));
  if (fs.existsSync(path.join(tmp, 'dist', 'seed.js'))) spawnSync('node', ['dist/seed.js'], { cwd: tmp, env, encoding: 'utf8', timeout: 30000 });
  const child = spawn('node', ['dist/main.js'], { cwd: tmp, env });
  const port = await new Promise((ok) => {
    let buf = '';
    const t = setTimeout(() => ok(0), 15000);
    child.stdout.on('data', (d) => { buf += d; const m = buf.match(/Сервер: http:\/\/localhost:(\d+)/); if (m) { clearTimeout(t); ok(Number(m[1])); } });
    child.on('exit', () => { clearTimeout(t); ok(0); });
  });
  if (!port) errs.push('!! api не запустился');
  return { errs, url: 'http://localhost:' + port + '/api', stop() { child.kill(); fs.rmSync(tmp, { recursive: true, force: true }); } };
}

// TypeScript в браузере: tsc → esbuild (один файл) → jsdom + fetch из папки public, actions с паузами
async function runTSDom(dir, mdir, actFile, fakeConsole, got, opts = {}) {
  const out = [];
  fs.mkdirSync(path.join(ROOT, '.verify-tmp'), { recursive: true });
  const tmp = fs.mkdtempSync(path.join(ROOT, '.verify-tmp', 'dom-'));
  fs.cpSync(dir, tmp, { recursive: true });
  for (const f of ['tsconfig.json', 'index.html']) if (fs.existsSync(path.join(mdir, f))) fs.copyFileSync(path.join(mdir, f), path.join(tmp, f));
  fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
  const tc = spawnSync(path.join(BIN, 'tsc'), ['--noEmit', '-p', tmp], { encoding: 'utf8' });
  if (tc.status !== 0) out.push('!! tsc: ' + (tc.stdout.split('\n').find((l) => /error TS/.test(l)) || tc.stdout.slice(0, 200)));
  const entry = ['main.tsx', 'main.ts'].map((f) => path.join(tmp, 'src', f)).find((f) => fs.existsSync(f));
  let bundle = '';
  try {
    bundle = esbuild.buildSync({ entryPoints: [entry], bundle: true, write: false, outdir: path.join(tmp, 'out'), format: 'iife', jsx: 'automatic', nodePaths: [path.join(ROOT, 'node_modules')], define: { 'process.env.NODE_ENV': '"production"', ...(opts.api ? { 'import.meta.env': JSON.stringify({ VITE_API_URL: opts.api }) } : {}) }, loader: { '.css': 'empty', '.module.css': 'local-css', '.svg': 'dataurl', '.png': 'dataurl' }, logLevel: 'silent' }).outputFiles.find((f) => f.path.endsWith('.js')).text;
  } catch (e) { out.push('!! esbuild: ' + e.message.split('\n')[0]); }
  fs.rmSync(tmp, { recursive: true, force: true });
  got.push(...out);
  const html = fs.readFileSync(path.join(mdir, 'index.html'), 'utf8').replace(/<script[^>]*src=[^>]*><\/script>/g, '');
  const pub = path.join(mdir, 'public');
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  let text = fs.existsSync(actFile) ? fs.readFileSync(actFile, 'utf8') : '';
  let helpers = '';
  const hm = text.match(/^\/\/ ── HELPERS END ──.*$/m);
  if (hm) { helpers = text.slice(0, hm.index); text = text.slice(hm.index + hm[0].length); }
  const chunks = text.split(/^\/\/ ── RELOAD ──.*$/m);
  let saved = {};
  for (const chunk of chunks) {
    const dom = new JSDOM(html, { runScripts: 'outside-only', url: 'http://localhost/' });
    const w = dom.window;
    for (const [k, v] of Object.entries(saved)) w.localStorage.setItem(k, v);
    w.console.log = fakeConsole.log; w.console.warn = fakeConsole.log;
    // React сам печатает пойманную Error Boundary ошибку (console.error(error)) — это не вывод ученика
    w.console.error = (...a) => { if (a[0] instanceof w.Error || a[0] instanceof Error) return; fakeConsole.log(...a); };
    // fullstack: настоящий API (signal из jsdom node-fetch не принимает — не передаём)
    if (opts.api) w.fetch = (url, init = {}) => fetch(String(url), { method: init.method, headers: init.headers, body: init.body });
    else w.fetch = async (url) => {
      const f = path.join(pub, String(url).replace(/^https?:\/\/[^/]+/, '').replace(/^\.?\//, ''));
      if (!fs.existsSync(f)) return { ok: false, status: 404, json: async () => { throw new Error('404'); } };
      const t = fs.readFileSync(f, 'utf8');
      return { ok: true, status: 200, json: async () => JSON.parse(t) };
    };
    // проверки страницы из actions (автопроверка в браузере понимает те же, web/app/react-frame.js): __expect(селектор, текст) у первого,
    // __first(селектор, часть текста первого), __see(селектор или элемент, часть текста любого), __count(селектор, число, часть текста, где),
    // __value(селектор, значение поля), __style(селектор, свойство, значение)
    const flat = (el) => el.textContent.replace(/\s+/g, ' ').trim();
    const all = (sel, root) => (typeof sel === 'string' ? [...(root || w.document).querySelectorAll(sel)] : [sel].filter(Boolean));
    const fail = (sel, want, mine) => got.push('!! страница ' + (typeof sel === 'string' ? sel : 'элемент') + ': ждали «' + want + '», вышло «' + mine + '»');
    w.__expect = (sel, text) => { const el = all(sel)[0]; const t = el ? flat(el) : null; if (t !== text) fail(sel, text, t); };
    w.__first = (sel, text) => { const el = all(sel)[0]; if (!el || !flat(el).includes(text)) fail(sel, text, el ? flat(el) : null); };
    w.__see = (sel, text) => { const list = all(sel); if (!list.some((el) => flat(el).includes(text))) fail(sel, text, list.map(flat).join(' | ')); };
    w.__count = (sel, n, text = '', root) => { const c = all(sel, root).filter((el) => flat(el).includes(text)).length; if (c !== n) fail(sel, n + ' шт. ' + text, c); };
    w.__value = (sel, v) => { const el = all(sel)[0]; if (!el || el.value !== v) fail(sel, v, el ? el.value : null); };
    w.__style = (sel, prop, v) => { const el = all(sel)[0], x = w.document.createElement('i'); x.style[prop] = v; if (!el || el.style[prop] !== x.style[prop]) fail(sel, prop + ': ' + v, el ? el.style[prop] : null); };
    // только для автопроверки в браузере: что мелькнуло на странице, чего нет в консоли, медленный ответ, модули ученика
    for (const k of ['__seen', '__nolog', '__nowarn', '__slow', '__ok']) w[k] = () => {};
    try { w.eval(bundle); } catch (e) { got.push('!! ' + e.message); }
    await wait(300);
    // шаги действий разделены «// ── WAIT ──» — пауза для асинхронной отрисовки
    // «// ── WAIT 2100 ──» — пауза в мс (для таймеров), без числа — 150 мс
    const parts = chunk.split(/^\/\/ ── WAIT(?: (\d+))? ──.*$/m);
    for (let p = 0; p < parts.length; p += 2) {
      const part = parts[p];
      if (part.trim()) { try { w.eval(helpers + part); } catch (e) { got.push('!! ' + e.message); } }
      await wait(Number(parts[p + 1]) || 150);
    }
    saved = {};
    for (let k = 0; k < w.localStorage.length; k++) { const key = w.localStorage.key(k); saved[key] = w.localStorage.getItem(key); }
  }
  return [];
}

// HTML&CSS: «Проверка:» внутри <!-- --> и /* */ — без «//». Каждый файл ТЗ разбираем отдельно.
function expectedMarkup(spec) {
  const out = [];
  const lines = spec.slice(Math.max(0, spec.indexOf('── ШАГ'))).split('\n');
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^\s*Проверка:\s?(.*)$/);
    if (!m) continue;
    if (m[1].trim()) out.push(m[1].trimEnd());
    const start = lines[i].indexOf(':', lines[i].indexOf('Проверка')) + 2;
    while (i + 1 < lines.length) {
      const next = lines[i + 1];
      const mm = next.match(/^(\s+)(\S.*)$/);
      if (!mm || next.indexOf(mm[2]) < start || /^(-->|\*\/|──)/.test(mm[2]) || /^(Что|Зачем|Как|Проверка|Действие|Страница|Подсказка|Нельзя|Повторяем|ВНИМАНИЕ):/.test(mm[2])) break;
      out.push(mm[2].trimEnd());
      i++;
    }
  }
  return out;
}
// Эталон вывода проверки учителя: teacher/<part>-expect.txt (ученик в ТЗ видит понятное «Проверьте: …»).
// Нет файла — по-старому, из строк «Проверка:» в ТЗ.
const expectFile = (lessonDir, part) => { const f = path.join(lessonDir, 'teacher', part + '-expect.txt'); return fs.existsSync(f) ? fs.readFileSync(f, 'utf8').replace(/\n+$/, '').split('\n') : null; };
const MARKUP_ORDER = (f) => (f === 'index.html' ? 0 : f === 'style.css' ? 1 : 2);
const markupFiles = (dir) => fs.readdirSync(dir).filter((f) => /\.(html|css)$/.test(f)).sort((a, b) => MARKUP_ORDER(a) - MARKUP_ORDER(b) || a.localeCompare(b));

// Решение HTML&CSS: страница в jsdom (без скриптов), стили — только из подключённых <link> и <style>.
// open("menu.html") — перейти на другую страницу решения, exists("img/a.svg") — есть ли файл по пути от текущей.
function runMarkup(solDir, checkFile) {
  const out = [];
  let doc, sheet, here;
  const load = (rel) => {
    const file = path.join(solDir, rel);
    const html = fs.readFileSync(file, 'utf8');
    for (const e of nestingErrors(html)) out.push('!! вложенность ' + rel + ': ' + e);
    doc = new JSDOM(html).window.document;
    here = path.dirname(file);
    let cssText = '';
    for (const l of doc.querySelectorAll('link[rel="stylesheet"]')) {
      if (/^([a-z]+:)?\/\//i.test(l.getAttribute('href') || '')) continue; // внешний адрес (шрифт Google Fonts): не файл решения
      const f = path.join(here, l.getAttribute('href') || '');
      if (fs.existsSync(f)) cssText += fs.readFileSync(f, 'utf8') + '\n';
      else out.push('!! не найден файл стилей ' + l.getAttribute('href'));
    }
    for (const st of doc.querySelectorAll('style')) cssText += st.textContent + '\n';
    sheet = new StyleSheet(cssText);
    for (const e of sheet.errors) out.push('!! css: ' + e);
  };
  load('index.html');
  const $ = (sel) => doc.querySelector(sel);
  const clean = (t) => String(t ?? '').replace(/\s+/g, ' ').trim();
  const helpers = {
    get doc() { return doc; }, log: (...a) => out.push(a.join(' ')),
    whole: (name, value) => out.push(name + ': ' + value), // сверка всей страницы (engine/markup-check.js, compareSteps)
    step: () => {}, // step(n) — следующие строки относятся к шагу n ТЗ (для автопроверки практики на сервере)
    open: (rel) => load(rel),
    // путь из href/src относительно текущей страницы: есть такой файл в решении?
    exists: (rel) => { if (!rel || /^[a-z]+:/i.test(rel) || rel.startsWith('#')) return false; const f = path.resolve(here, rel.split('#')[0]); return f.startsWith(solDir) && fs.existsSync(f) && fs.statSync(f).isFile(); },
    $, $$: (sel) => [...doc.querySelectorAll(sel)],
    text: (sel) => { const el = $(sel); return el ? clean(el.textContent) : '—'; },
    count: (sel) => doc.querySelectorAll(sel).length,
    attr: (sel, name) => { const el = $(sel); return el && el.hasAttribute(name) ? el.getAttribute(name) : '—'; },
    // итоговое значение свойства из CSS ученика (ширина экрана — для @media)
    // кадры анимации: frames('rise') → «from (opacity, transform) · to (opacity, transform)» (HTML&CSS #22)
    frames: (name) => sheet.frames(name),
    css: (sel, prop, width = 1200) => { const el = typeof sel === 'string' ? $(sel) : sel; return (el && sheet.get(el, prop, width)) || '—'; },
    // значение при наведении: правила с :hover (focus — css(sel, prop, width, 'focus'))
    hover: (sel, prop, width = 1200, state = 'hover') => { const el = typeof sel === 'string' ? $(sel) : sel; return (el && sheet.get(el, prop, width, { dynamic: state })) || '—'; },
    // все объявления свойства для элемента в порядке каскада (последнее — победитель)
    all: (sel, prop, width = 1200) => { const el = typeof sel === 'string' ? $(sel) : sel; return el ? sheet.candidates(el, prop, width).map((c) => c.value) : []; },
    // комментарии ученика (без блоков ТЗ с «──» и «═»)
    notes: () => { const w = doc.createTreeWalker(doc.body, 128), list = []; while (w.nextNode()) { const t = clean(w.currentNode.textContent); if (!/[─═]/.test(t)) list.push(t); } return list; },
    // дерево тегов: «body», «· h1», «· · strong» — вложенность точками
    tree: (sel = 'body') => { const lines = []; const walk = (el, d) => { lines.push('· '.repeat(d) + el.tagName.toLowerCase()); [...el.children].forEach((c) => walk(c, d + 1)); }; const el = $(sel); if (el) walk(el, 0); return lines; },
  };
  vm.runInNewContext(fs.readFileSync(checkFile, 'utf8'), helpers);
  return out;
}

let failed = 0, checked = 0;
for (const track of fs.readdirSync(ROOT)) {
  const tdir = path.join(ROOT, track);
  if (!fs.statSync(tdir).isDirectory() || !/^(html|htmlx|git|js|ts|react|node|nest|plus)$/.test(track)) continue;
  for (const n of fs.readdirSync(tdir).sort()) {
    const id = track + '/' + n;
    if (only && id !== only) continue;
    for (const part of ['joint', 'solo', 'homework']) {
      const mdir = path.join(tdir, n, 'materials', part);
      // Git-уроки: ТЗ — materials/<part>/TASK.md, решение — teacher/<part>-solution.sh.
      // Скрипт выполняется настоящим git во временной копии папки, вывод сверяется с «Проверкой».
      if ((track === 'html' || track === 'git') && fs.existsSync(path.join(mdir, 'TASK.md'))) {
        const sh = path.join(tdir, n, 'teacher', part + '-solution.sh');
        if (!fs.existsSync(sh)) continue;
        // строки сравниваем без ведущих пробелов: « M style.css» в ТЗ-продолжении теряет первый пробел
        const want = (expectFile(path.join(tdir, n), part) || expectedMarkup(fs.readFileSync(path.join(mdir, 'TASK.md'), 'utf8'))).map((l) => l.trim());
        const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mlgit-'));
        const work = path.join(tmp, part);
        fs.cpSync(mdir, work, { recursive: true, filter: (f) => path.basename(f) !== 'TASK.md' });
        fs.mkdirSync(path.join(tmp, 'home'));
        const env = { PATH: process.env.PATH, HOME: path.join(tmp, 'home'), LC_ALL: 'C', LANG: 'C', GIT_CONFIG_NOSYSTEM: '1', GIT_TERMINAL_PROMPT: '0' };
        const r = spawnSync('bash', [sh], { cwd: work, env, encoding: 'utf8', timeout: 30000 });
        fs.rmSync(tmp, { recursive: true, force: true });
        const got = r.stdout.split('\n').map((l) => l.trim());
        while (got.length && got[got.length - 1] === '') got.pop();
        if (r.status !== 0) got.push('!! exit ' + r.status + ': ' + (r.stderr.split('\n').filter(Boolean).pop() || ''));
        if (expectFile(path.join(tdir, n), part) && /^\s*Проверка:/m.test(fs.readFileSync(path.join(mdir, 'TASK.md'), 'utf8'))) got.push('!! в TASK.md осталась строка «Проверка:» — для ученика пишем «Проверьте:»');
        checked++;
        const ok = want.length === got.length && want.every((w, i) => w === got[i]);
        if (!ok) {
          failed++;
          console.log('✗ ' + id + ' ' + part);
          for (let i = 0; i < Math.max(want.length, got.length); i++) if (want[i] !== got[i]) console.log('   #' + (i + 1) + '  ждали: ' + JSON.stringify(want[i]) + '\n        вышло: ' + JSON.stringify(got[i]));
        } else console.log('✓ ' + id + ' ' + part + ' — ' + want.length + ' строк');
        continue;
      }
      if (track === 'html' || track === 'htmlx' || track === 'git') {
        const solDir = path.join(tdir, n, 'teacher', part + '-solution');
        const checkFile = path.join(tdir, n, 'teacher', part + '-check.js');
        if (!fs.existsSync(mdir) || !fs.existsSync(solDir)) continue;
        const fixed = expectFile(path.join(tdir, n), part);
        const want = fixed ? [...fixed] : [], got = [];
        let codeLines = 0;
        for (const f of markupFiles(mdir)) {
          const text = fs.readFileSync(path.join(mdir, f), 'utf8');
          if (!fixed) want.push(...expectedMarkup(text));
          else if (/^\s*Проверка:/m.test(text)) got.push('!! в ТЗ ' + f + ' осталась строка «Проверка:» — для ученика пишем «Проверьте:»');
          // в style.css ученика — только ТЗ в комментариях, ни одного правила
          // правила после /* готово: … */ до следующего комментария — часть каркаса, а не решение
          if (f.endsWith('.css')) codeLines += text.replace(/\/\*\s*готово[\s\S]*?\*\/[\s\S]*?(?=\/\*|$)/gi, '').replace(/\/\*[\s\S]*?\*\//g, '').split('\n').filter((l) => l.trim()).length;
          else for (const e of nestingErrors(text)) got.push('!! каркас ' + f + ': ' + e);
        }
        try { got.push(...runMarkup(solDir, checkFile)); } catch (e) { got.push('!! ' + e.message); }
        checked++;
        const ok = codeLines === 0 && want.length === got.length && want.every((w, i) => w === got[i]);
        if (!ok) {
          failed++;
          console.log('✗ ' + id + ' ' + part + (codeLines ? '  (в style.css есть код: ' + codeLines + ' строк)' : ''));
          for (let i = 0; i < Math.max(want.length, got.length); i++) if (want[i] !== got[i]) console.log('   #' + (i + 1) + '  ждали: ' + JSON.stringify(want[i]) + '\n        вышло: ' + JSON.stringify(got[i]));
        } else console.log('✓ ' + id + ' ' + part + ' — ' + want.length + ' строк');
        continue;
      }
      // src/TASK.ts — ТЗ проектных уроков (код уже есть в проекте, ТЗ — отдельным файлом)
      const specFile = ['TASK.ts', 'src/TASK.ts', 'src/App.tsx', 'src/server.ts', 'src/app.ts', 'src/main.ts', 'main.js', 'script.js'].map((f) => path.join(mdir, f)).find((f) => fs.existsSync(f)) || path.join(mdir, 'script.js');
      const solDir = path.join(tdir, n, 'teacher', part + '-solution');
      const solFile = fs.existsSync(solDir) ? solDir : path.join(tdir, n, 'teacher', part + '-solution.js');
      if (!fs.existsSync(specFile) || !fs.existsSync(solFile)) continue;
      const spec = fs.readFileSync(specFile, 'utf8');
      const codeLines = spec.split('\n').filter((l) => l.trim() && !/^\s*\/\//.test(l)).length;
      const want = expected(spec);
      const got = [];
      const fakeConsole = { log: (...a) => got.push(a.map(fmt).join(' ')), error: (...a) => got.push(a.map(fmt).join(' ')) };
      const htmlFile = path.join(tdir, n, 'materials', part, 'index.html');
      const isDir = fs.statSync(solFile).isDirectory();
      const sol = isDir ? '' : fs.readFileSync(solFile, 'utf8');
      try {
        const pkgFile = path.join(mdir, 'package.json');
        if (isDir && fs.existsSync(path.join(mdir, 'api')) && fs.existsSync(path.join(mdir, 'web'))) {
          // fullstack: сначала api/check.ts (если есть), потом страница на настоящем API
          if (fs.existsSync(path.join(solFile, 'api', 'src', 'check.ts'))) got.push(...runNest(path.join(solFile, 'api'), path.join(mdir, 'api')));
          const api = await startApi(path.join(solFile, 'api'), path.join(mdir, 'api'));
          got.push(...api.errs);
          try { await runTSDom(path.join(solFile, 'web'), path.join(mdir, 'web'), path.join(tdir, n, 'teacher', part + '-actions.js'), fakeConsole, got, { api: api.url }); }
          finally { api.stop(); }
        } else if (isDir && fs.existsSync(pkgFile) && fs.readFileSync(pkgFile, 'utf8').includes('@nestjs/core')) {
          got.push(...runNest(solFile, mdir));
        } else if (isDir && fs.existsSync(path.join(solFile, 'src')) && fs.existsSync(htmlFile) && /<(main|section|ul|div|form)\b/.test(fs.readFileSync(htmlFile, 'utf8'))) {
          got.push(...(await runTSDom(solFile, mdir, path.join(tdir, n, 'teacher', part + '-actions.js'), fakeConsole, got)));
        } else if (isDir && fs.existsSync(path.join(solFile, 'src'))) {
          got.push(...runTS(solFile, mdir));
        } else if (isDir || /\bawait\b|setTimeout|setInterval|\bfetch\(|new Promise|\.then\(/.test(sol)) {
          got.push(...runNode(isDir ? solFile : null, sol, mdir));
        } else if (fs.existsSync(htmlFile) && /<(main|section|ul|article|div|form)\b/.test(fs.readFileSync(htmlFile, 'utf8'))) {
          const html = fs.readFileSync(htmlFile, 'utf8').replace(/<script[^>]*src=[^>]*><\/script>/g, '');
          // «// ── RELOAD ──» в actions — как F5: новая страница, localStorage сохраняется
          const actFile = path.join(tdir, n, 'teacher', part + '-actions.js');
          // всё до «// ── HELPERS END ──» подставляется в каждую часть
          let actText = fs.existsSync(actFile) ? fs.readFileSync(actFile, 'utf8') : '';
          let helpers = '';
          const hm = actText.match(/^\/\/ ── HELPERS END ──.*$/m);
          if (hm) { helpers = actText.slice(0, hm.index); actText = actText.slice(hm.index + hm[0].length); }
          const chunks = actText.split(/^\/\/ ── RELOAD ──.*$/m).map((c) => (c.trim() ? helpers + c : ''));
          let saved = {};
          for (const chunk of chunks) {
            const dom = new JSDOM(html, { runScripts: 'outside-only', url: 'http://localhost/' });
            for (const [k, v] of Object.entries(saved)) dom.window.localStorage.setItem(k, v);
            dom.window.console.log = fakeConsole.log;
            dom.window.eval(sol);
            if (chunk.trim()) dom.window.eval(chunk);
            saved = {};
            for (let k = 0; k < dom.window.localStorage.length; k++) { const key = dom.window.localStorage.key(k); saved[key] = dom.window.localStorage.getItem(key); }
          }
        } else {
          vm.runInNewContext(sol, { console: fakeConsole, Math, Number, String, Boolean, Array, Object, JSON, parseInt, parseFloat, isNaN, structuredClone });
        }
      } catch (e) { got.push('!! ' + e.message); }
      checked++;
      const ok = codeLines === 0 && want.length === got.length && want.every((w, i) => w === got[i]);
      if (!ok) {
        failed++;
        console.log('✗ ' + id + ' ' + part + (codeLines ? '  (в ТЗ есть код: ' + codeLines + ' строк)' : ''));
        const max = Math.max(want.length, got.length);
        for (let i = 0; i < max; i++) if (want[i] !== got[i]) console.log('   #' + (i + 1) + '  ждали: ' + JSON.stringify(want[i]) + '\n        вышло: ' + JSON.stringify(got[i]));
      } else console.log('✓ ' + id + ' ' + part + ' — ' + want.length + ' строк');
    }
  }
}
console.log('\n' + (checked - failed) + ' из ' + checked + ' решений совпали с «Проверкой»');
process.exit(failed ? 1 : 0);
