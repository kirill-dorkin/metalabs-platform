// Сборка сайта платформы в dist/:
//   1. курс из course/ — всё, КРОМЕ того, что ученикам видеть нельзя или не нужно:
//      lesson.js (слайды отдаёт сервер — /api/slides, по ссылке группы), teacher/ (решения и сценарии),
//      quiz.json (ответы тестов), scripts/, HANDOFF.md, служебные файлы;
//   2. страницы тестов и кабинета из web/ (quiz/, exam/, teacher/, app/);
//   3. банк тестов уроков: course/*/quiz.json → engine/banks/lessons.json (слайды — на этом же сайте);
//   4. карта курса для сервера: course/course.js → engine/course.json (порядок уроков, линия программы групп);
//   5. проверки практик HTML&CSS для сервера → engine/practice-checks.json (эталон — только на сервере).
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'course');
const OUT = path.join(ROOT, 'dist');
const WEB = path.join(ROOT, 'web');
const SKIP_NAMES = new Set(['lesson.js', 'teacher', 'quiz.json', 'scripts', 'node_modules', '.verify-tmp', 'HANDOFF.md', 'package.json', 'package-lock.json', '.vercelignore', 'vercel.json', '.gitignore', '.DS_Store', 'ml-quiz', 'ml-program-main']);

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

execFileSync('node', [path.join(ROOT, 'scripts', 'export-course.mjs')], { stdio: 'inherit' }); // карта курса для сервера
execFileSync('node', [path.join(ROOT, 'scripts', 'export-practice.mjs')], { stdio: 'inherit' }); // автопроверка практики (SPEC.md, модуль 12)
execFileSync('node', [path.join(ROOT, 'scripts', 'export-prep.mjs')], { stdio: 'inherit' }); // подготовка к уроку (модуль 9)
// проверка уроков по правилам презентации (SPEC.md, модуль 6) — отчёт для кабинета
fs.writeFileSync(path.join(ROOT, 'engine', 'lesson-rules.json'), execFileSync('node', [path.join(SRC, 'scripts', 'lesson-rules.mjs'), '--json'], { encoding: 'utf8' }));
execFileSync('node', [path.join(SRC, 'scripts', 'export-quizzes.mjs'), path.join(ROOT, 'engine', 'banks', 'lessons.json')], { stdio: 'inherit', env: { ...process.env, SLIDES_BASE: '' } });
console.log('✓ dist/ собран');
