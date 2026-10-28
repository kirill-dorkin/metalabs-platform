// Сборка материалов курса: для каждого урока с lesson.js
//   materials/SUMMARY.md     — шпаргалка из summary / exceptions / glossary
//   materials/homework/SUMMARY.md — копия в архив домашки
//   HOMEWORK.md              — название и описание ДЗ для платформы + ссылки
//   materials/{joint,solo,homework}.zip
// Запуск: node scripts/build.mjs
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const BASE = process.env.COURSE_URL || 'https://metalabs-course.vercel.app';
const NAMES = { js: 'JavaScript', ts: 'TypeScript', react: 'React', node: 'Node.js', nest: 'NestJS' };
const md = (s) => String(s).replace(/<[^>]+>/g, '');

const lessons = [];
for (const track of Object.keys(NAMES)) {
  const dir = path.join(ROOT, track);
  if (!fs.existsSync(dir)) continue;
  for (const n of fs.readdirSync(dir).sort()) {
    const file = path.join(dir, n, 'lesson.js');
    if (fs.existsSync(file)) lessons.push({ track, n, dir: path.join(dir, n), file });
  }
}

for (const l of lessons) {
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(l.file, 'utf8'), ctx);
  const L = ctx.window.LESSON;
  const full = NAMES[L.track] + ' #' + L.n + '. ' + L.title;
  const url = BASE + '/' + l.track + '/' + l.n + '/';
  const mat = path.join(l.dir, 'materials');

  // шпаргалка
  let s = '# ' + full + ' — шпаргалка\n\n';
  for (const [h, en, list] of L.summary || []) s += '## ' + md(h) + ' (' + en + ')\n' + list.map((x) => '- ' + md(x)).join('\n') + '\n\n';
  if (L.exceptions) s += '## Исключения и ловушки\n' + L.exceptions.map((x, i) => (i + 1) + '. ' + md(x)).join('\n') + '\n\n';
  if (L.glossary) s += '## Словарь разработчика\n| Термин | English | Как говорят | Пример |\n|---|---|---|---|\n' + L.glossary.map((g) => '| ' + g.map((c, i) => (i === 3 ? '`' + c + '`' : c)).join(' | ') + ' |').join('\n') + '\n';
  fs.writeFileSync(path.join(mat, 'SUMMARY.md'), s);
  if (fs.existsSync(path.join(mat, 'homework'))) fs.writeFileSync(path.join(mat, 'homework', 'SUMMARY.md'), s);

  // текст для платформы
  const P = L.platform || {};
  let h = '# ' + full + '\n\n';
  h += '## Название урока\n```\n' + full + '\n```\n\n';
  if (P.homework) h += '## Домашнее задание — описание\n```\n' + P.homework.trim() + '\n```\n\n';
  h += '## Материалы — загрузить ZIP\n- `materials/joint.zip` — практика вместе\n- `materials/solo.zip` — самостоятельная\n- `materials/homework.zip` — домашнее задание\n\n';
  h += '## Доп. ссылки\n| Название | URL |\n|---|---|\n';
  h += '| Презентация к уроку | ' + url + ' |\n';
  h += '| ТЗ домашки онлайн | ' + BASE + '/view/?l=' + l.track + '/' + l.n + '&p=homework |\n';
  h += '| Шпаргалка | ' + url + 'materials/SUMMARY.md |\n';
  fs.writeFileSync(path.join(l.dir, 'HOMEWORK.md'), h);

  // архивы
  for (const part of ['joint', 'solo', 'homework']) {
    if (!fs.existsSync(path.join(mat, part))) continue;
    const zip = path.join(mat, part + '.zip');
    if (fs.existsSync(zip)) fs.rmSync(zip);
    execFileSync('zip', ['-qr', part + '.zip', part, '-x', '*.DS_Store'], { cwd: mat });
  }
  console.log('✓', full);
}
