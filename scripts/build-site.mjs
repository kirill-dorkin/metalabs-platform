// Сборка сайта платформы в dist/:
//   1. курс из course/ — всё, КРОМЕ того, что ученикам видеть нельзя или не нужно:
//      lesson.js (слайды отдаёт сервер — /api/slides, по ссылке группы), teacher/ (решения и сценарии),
//      quiz.json (ответы тестов), scripts/, HANDOFF.md, служебные файлы, домашние задания (materials/homework: их отдаёт сервер после теста);
//   2. страницы тестов и кабинета из web/ (quiz/, exam/, teacher/, app/);
//   3. банк тестов уроков: course/*/quiz.json → engine/banks/lessons.json (слайды — на этом же сайте);
//   4. список уроков для сервера и кабинета — из пакета движка (один источник: courses/fullstack): engine/course.json, dist/course.js;
//   5. проверки практик HTML&CSS для сервера → engine/practice-checks.json (эталон — только на сервере).
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'course');
const OUT = path.join(ROOT, 'dist');
const WEB = path.join(ROOT, 'web');
const SKIP_NAMES = new Set(['lesson.js', 'teacher', 'quiz.json', 'scripts', 'node_modules', '.verify-tmp', 'HANDOFF.md', 'HOMEWORK.md', 'package.json', 'package-lock.json', '.vercelignore', 'vercel.json', '.gitignore', '.DS_Store', 'ml-quiz', 'ml-program-main']);

// package.json нужен только проекту урока (course/<урок>/project/): без него скачанное на React и TypeScript не запустится, а без package-lock.json не соберётся Docker (npm ci)
const skip = (f) => SKIP_NAMES.has(path.basename(f)) && !/[\\/]project[\\/]package(-lock)?\.json$/.test(f);

// слайды отдаёт сервер из course/<трек>/<NN>/lesson.js (server/slides): каждый урок должен разбираться,
// иначе ученик во время объяснения не получит версию без ответов
const { stripAnswers } = await import('../server/slides/strip-answers.js');
const broken = [];
for (const track of fs.readdirSync(SRC)) {
  const tdir = path.join(SRC, track);
  if (!fs.statSync(tdir).isDirectory() || track === 'node_modules') continue;
  for (const n of fs.readdirSync(tdir)) {
    const f = path.join(tdir, n, 'lesson.js');
    if (!fs.existsSync(f)) continue;
    try { stripAnswers(fs.readFileSync(f, 'utf8')); } catch (e) { broken.push(track + '/' + n + ': ' + e.message); }
  }
}
if (broken.length) { console.error('✗ уроки не разбираются (версия без ответов):\n  ' + broken.join('\n  ')); process.exit(1); }

fs.rmSync(OUT, { recursive: true, force: true });
// домашнее задание (папка и архив) — не на сайте: его отдаёт сервер ученику после теста урока на все верные ответы (22.12, SPEC.md §7.35)
const HOMEWORK = /[\\/]materials[\\/]homework(\.zip)?$/;
fs.cpSync(SRC, OUT, { recursive: true, filter: (f) => !skip(f) && !HOMEWORK.test(f) });

// страницы уроков, собранных движком из навыков (вводные «Старт», уроки второго месяца htmlx/14…, 27.11): своей папки в course/ у них нет. Та же страница урока,
// слайды по адресу урока собирает сервер (server/api.js, /slides)
{
  const template = fs.readFileSync(path.join(OUT, 'html', '01', 'index.html'), 'utf8');
  for (const f of fs.readdirSync(path.join(ROOT, 'courses', 'fullstack', 'lessons'))) {
    const l = JSON.parse(fs.readFileSync(path.join(ROOT, 'courses', 'fullstack', 'lessons', f), 'utf8'));
    if (l.deck || fs.existsSync(path.join(OUT, l.id, 'index.html'))) continue;
    const [track, nn] = l.id.split('/'), name = l.name || (track === 'start' ? 'Старт' : track) + ' #' + Number(nn);
    fs.mkdirSync(path.join(OUT, l.id), { recursive: true });
    fs.writeFileSync(path.join(OUT, l.id, 'index.html'), template.replace('/api/slides/html/01.js', `/api/slides/${l.id}.js`).replace(/<title>[^<]*<\/title>/, `<title>${name}. ${l.title}</title>`));
  }
}

// проверка: ни решений, ни ответов в dist/
const leaks = [];
const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (skip(p) || HOMEWORK.test(p)) leaks.push(path.relative(OUT, p)); else if (e.isDirectory()) walk(p); } };
walk(OUT);
if (leaks.length) { console.error('✗ В dist/ попало лишнее:\n  ' + leaks.join('\n  ')); process.exit(1); }

// проекты уроков на TypeScript и React (SPEC.md §7.40): браузер такой код не понимает, переводим здесь
{
  const { runOf } = await import('./project-pages.mjs'), { urlOf } = await import('../web/project/parts.js');
  let n = 0;
  for (const track of fs.readdirSync(OUT)) for (const nn of fs.statSync(path.join(OUT, track)).isDirectory() ? fs.readdirSync(path.join(OUT, track)) : []) {
    const dir = path.join(OUT, track, nn, 'project');
    if (!fs.existsSync(path.join(dir, 'project.json'))) continue;
    const run = await runOf(dir); n++;
    // .dockerignore и .env.example: файлы с точкой сервер не отдаёт, публикуем как dot.dockerignore (web/project/page.js, urlOf)
    for (const f of JSON.parse(fs.readFileSync(path.join(dir, 'project.json'), 'utf8')).files) if (urlOf(f) !== f) fs.renameSync(path.join(dir, f), path.join(dir, urlOf(f)));
    if (run) fs.writeFileSync(path.join(dir, 'run.json'), JSON.stringify(run));
  }
  console.log(`✓ проекты уроков: ${n}`);
}

// страницы платформы: их папки не должны совпадать с папками курса
// только папки: служебные файлы Finder (.DS_Store) — не страницы (18.11 сборка падала, когда папку web открыли в Finder)
const WEB_DIRS = fs.readdirSync(WEB, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name);
for (const dir of WEB_DIRS) {
  if (fs.existsSync(path.join(OUT, dir))) { console.error(`✗ web/${dir} совпадает с папкой курса`); process.exit(1); }
  fs.cpSync(path.join(WEB, dir), path.join(OUT, dir), { recursive: true });
}

// Шрифты Google не держат страницу (27.12): пока fonts.googleapis.com не ответил, урок и вход были белыми. Страница видна сразу
// обычным шрифтом, шрифт подставляется, когда пришёл. Марафоны (/projects) не трогаем, страницы заданий учеников тоже
{
  let n = 0;
  const pages = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(d, e.name);
    return e.isDirectory() ? (['projects', 'materials', 'node_modules'].includes(e.name) ? [] : pages(p)) : e.name.endsWith('.html') ? [p] : [];
  });
  for (const f of pages(OUT)) {
    const src = fs.readFileSync(f, 'utf8');
    const out = src.replace(/<link(?=[^>]*href="https:\/\/fonts\.googleapis\.com\/css2)(?=[^>]*rel="stylesheet")(?![^>]*media=)/g, () => { n++; return `<link media="print" onload="this.media='all'"`; });
    if (out !== src) fs.writeFileSync(f, out);
  }
  if (!n) throw new Error('ссылок на шрифты Google в страницах нет: проверьте разбор');
  console.log(`✓ шрифты не держат страницу: ${n}`);
}

// Версия файлов (15.11, «проект лагает»): ко всем ссылкам на скрипты и стили платформы — ?v=<версия сборки>.
// Такие адреса браузер хранит у себя (vercel.json: immutable при ?v) и не перепроверяет при каждом открытии (было ~0,1 с на файл).
// Новая сборка — новая версия: браузер сразу берёт новые файлы. Страницы (html) — как раньше, проверяются каждый раз.
{
  const ASSET_DIRS = [...WEB_DIRS, 'engine'];
  const hash = crypto.createHash('sha1');
  const walkFiles = (d, out = []) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walkFiles(p, out); else out.push(p); } return out; };
  const targets = [...ASSET_DIRS.flatMap((d) => (fs.existsSync(path.join(OUT, d)) ? walkFiles(path.join(OUT, d)) : [])), path.join(OUT, 'index.html'), path.join(OUT, 'course.js')]
    .filter((f) => /\.(html|js|css)$/.test(f) && fs.existsSync(f));
  for (const f of targets.sort()) hash.update(fs.readFileSync(f));
  const V = hash.digest('hex').slice(0, 10);
  const dirs = ASSET_DIRS.join('|');
  // абсолютные /<папка>/…(.js|.css) и /course.js — без уже стоящей версии; относительные './x.js' в модулях платформы
  const abs = new RegExp(`(["'\`(])(/(?:${dirs})/[\\w./-]+\\.(?:js|css)|/course\\.js)(?![\\w?./-])`, 'g');
  const rel = /(\bfrom\s+|\bimport\s*\(\s*)(["'])(\.\.?\/[\w./-]+\.js)\2/g;
  let n = 0;
  for (const f of targets) {
    const src = fs.readFileSync(f, 'utf8');
    let out = src.replace(abs, (m, q, u) => { n++; return `${q}${u}?v=${V}`; });
    if (f.endsWith('.js')) out = out.replace(rel, (m, a, q, u) => { n++; return `${a}${q}${u}?v=${V}${q}`; });
    if (out !== src) fs.writeFileSync(f, out);
  }
  console.log(`✓ версия файлов ${V}: ссылок ${n}`);
}

// страница «не найдено»: Vercel отдаёт её со статусом 404 для отсутствующих файлов
fs.writeFileSync(path.join(OUT, '404.html'), '<!doctype html><html lang="ru"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Не найдено · MetaLabs</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f6f6f1;color:#101114;font:500 18px Inter,system-ui,sans-serif;text-align:center}@media (prefers-color-scheme:dark){body{background:#0b0c10;color:#f2f3f5}}a{color:inherit}</style></head><body><main><h1>404 — страницы нет</h1><p><a href="/">К урокам курса</a></p></main></body></html>');

// проверка уроков по правилам презентации (SPEC.md, модуль 6) — отчёт для кабинета
fs.writeFileSync(path.join(ROOT, 'engine', 'lesson-rules.json'), execFileSync('node', [path.join(SRC, 'scripts', 'lesson-rules.mjs'), '--json'], { encoding: 'utf8' }));
execFileSync('node', [path.join(SRC, 'scripts', 'export-quizzes.mjs'), path.join(ROOT, 'engine', 'banks', 'lessons.json')], { stdio: 'inherit', env: { ...process.env, SLIDES_BASE: '' } });
// пакет курса для движка-конструктора (docs/ENGINE-TZ.md): проверка пакета; с ошибками сборка сайта не проходит
execFileSync('node', [path.join(ROOT, 'engine', 'kit', 'cli.mjs'), 'build', path.join(ROOT, 'courses', 'fullstack')], { stdio: 'inherit' });
// список уроков для сервера и страниц кабинета — из пакета движка (после него: export-prep читает engine/course.json)
execFileSync('node', [path.join(ROOT, 'scripts', 'export-course.mjs'), path.join(OUT, 'course.js')], { stdio: 'inherit' });
execFileSync('node', [path.join(ROOT, 'scripts', 'export-practice.mjs')], { stdio: 'inherit' }); // автопроверка практики (SPEC.md, модуль 12)
execFileSync('node', [path.join(ROOT, 'scripts', 'export-prep.mjs')], { stdio: 'inherit' }); // подготовка к уроку (модуль 9)
console.log('✓ dist/ собран');
