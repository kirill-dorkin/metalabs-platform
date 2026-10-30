// Сборка сайта курса в dist/ для публикации.
// Из course/ копируется всё, КРОМЕ того, что ученикам видеть нельзя или не нужно:
// teacher/ (решения и сценарии), quiz.json (ответы тестов), scripts/, HANDOFF.md, служебные файлы.
// Заодно банк тестов уроков: course/*/quiz.json → apps/quiz/bank/quizzes.json (слайды — на этом же сайте).
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'course');
const OUT = path.join(ROOT, 'dist');
const SKIP_NAMES = new Set(['teacher', 'quiz.json', 'scripts', 'node_modules', '.verify-tmp', 'HANDOFF.md', 'package.json', 'package-lock.json', '.vercelignore', '.gitignore', '.DS_Store', 'ml-quiz', 'ml-program-main']);

fs.rmSync(OUT, { recursive: true, force: true });
fs.cpSync(SRC, OUT, { recursive: true, filter: (f) => !SKIP_NAMES.has(path.basename(f)) });

// проверка: ни решений, ни ответов в dist/
const leaks = [];
const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (SKIP_NAMES.has(e.name)) leaks.push(path.relative(OUT, p)); else if (e.isDirectory()) walk(p); } };
walk(OUT);
if (leaks.length) { console.error('✗ В dist/ попало лишнее:\n  ' + leaks.join('\n  ')); process.exit(1); }

execFileSync('node', [path.join(SRC, 'scripts', 'export-quizzes.mjs'), path.join(ROOT, 'apps', 'quiz', 'bank', 'quizzes.json')], { stdio: 'inherit', env: { ...process.env, SLIDES_BASE: '' } });
console.log('✓ dist/ собран');
