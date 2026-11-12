// Сборка сайта платформы в dist/:
//   1. курс из course/ — всё, КРОМЕ того, что ученикам видеть нельзя или не нужно:
//      lesson.js (слайды отдаёт сервер — /api/slides, по ссылке группы), teacher/ (решения и сценарии),
//      quiz.json (ответы тестов), scripts/, HANDOFF.md, служебные файлы;
//   2. страницы тестов и кабинета из web/ (quiz/, exam/, teacher/, app/);
//   3. банк тестов уроков: course/*/quiz.json → engine/banks/lessons.json (слайды — на этом же сайте).
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'course');
const OUT = path.join(ROOT, 'dist');
const WEB = path.join(ROOT, 'web');
const SKIP_NAMES = new Set(['lesson.js', 'teacher', 'quiz.json', 'scripts', 'node_modules', '.verify-tmp', 'HANDOFF.md', 'package.json', 'package-lock.json', '.vercelignore', 'vercel.json', '.gitignore', '.DS_Store', 'ml-quiz', 'ml-program-main']);

// слайды для сервера (server/lessons) должны совпадать с уроками курса — их пишет node course/scripts/build.mjs
const stale = [];
for (const track of fs.readdirSync(SRC)) {
  const tdir = path.join(SRC, track);
  if (!fs.statSync(tdir).isDirectory()) continue;
  for (const n of fs.readdirSync(tdir)) {
    const f = path.join(tdir, n, 'lesson.js');
    if (!fs.existsSync(f)) continue;
    const s = path.join(ROOT, 'server', 'lessons', track + '-' + n + '.js');
    if (!fs.existsSync(s) || fs.readFileSync(s, 'utf8') !== fs.readFileSync(f, 'utf8') || !fs.existsSync(s.replace(/\.js$/, '.live.js'))) stale.push(track + '/' + n);
  }
}
if (stale.length) { console.error('✗ server/lessons отстали от уроков: ' + stale.join(', ') + '\n  Запустите: node course/scripts/build.mjs'); process.exit(1); }

fs.rmSync(OUT, { recursive: true, force: true });
fs.cpSync(SRC, OUT, { recursive: true, filter: (f) => !SKIP_NAMES.has(path.basename(f)) });

// проверка: ни решений, ни ответов в dist/
const leaks = [];
const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (SKIP_NAMES.has(e.name)) leaks.push(path.relative(OUT, p)); else if (e.isDirectory()) walk(p); } };
walk(OUT);
if (leaks.length) { console.error('✗ В dist/ попало лишнее:\n  ' + leaks.join('\n  ')); process.exit(1); }

// страницы платформы: их папки не должны совпадать с папками курса
for (const dir of fs.readdirSync(WEB)) {
  if (fs.existsSync(path.join(OUT, dir))) { console.error(`✗ web/${dir} совпадает с папкой курса`); process.exit(1); }
  fs.cpSync(path.join(WEB, dir), path.join(OUT, dir), { recursive: true });
}

// страница «не найдено»: Vercel отдаёт её со статусом 404 для отсутствующих файлов
fs.writeFileSync(path.join(OUT, '404.html'), '<!doctype html><html lang="ru"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Не найдено · MetaLabs</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f6f6f1;color:#101114;font:500 18px Inter,system-ui,sans-serif;text-align:center}@media (prefers-color-scheme:dark){body{background:#0b0c10;color:#f2f3f5}}a{color:inherit}</style></head><body><main><h1>404 — страницы нет</h1><p><a href="/">К урокам курса</a></p></main></body></html>');

execFileSync('node', [path.join(SRC, 'scripts', 'export-quizzes.mjs'), path.join(ROOT, 'engine', 'banks', 'lessons.json')], { stdio: 'inherit', env: { ...process.env, SLIDES_BASE: '' } });
console.log('✓ dist/ собран');
