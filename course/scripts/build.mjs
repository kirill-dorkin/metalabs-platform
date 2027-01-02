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
const BASE = process.env.COURSE_URL || 'https://metalabs-platform.vercel.app'; // сайт курса — платформа (старый metalabs-course не обновляется)
// htmlx: уроки второго месяца HTML&CSS (#14–26) для растянутой группы, свой адрес htmlx/14 (27.11)
const NAMES = { html: 'HTML&CSS', htmlx: 'HTML&CSS', git: 'Git', js: 'JavaScript', ts: 'TypeScript', react: 'React', node: 'Node.js', nest: 'NestJS', plus: 'По выбору' };
// теги (<em>, <b>) убираем только вне `кода`: иначе `<form action="…">` превращался в пустые `` (18.11)
const md = (s) => String(s).split('`').map((p, i) => (i % 2 ? p : p.replace(/<[^>]+>/g, ''))).join('`');

const lessons = [], only = process.argv.slice(2); // node scripts/build.mjs plus/01: только эти уроки
for (const track of Object.keys(NAMES)) {
  const dir = path.join(ROOT, track);
  if (!fs.existsSync(dir)) continue;
  for (const n of fs.readdirSync(dir).sort()) {
    const file = path.join(dir, n, 'lesson.js');
    if (fs.existsSync(file) && (!only.length || only.includes(track + '/' + n))) lessons.push({ track, n, dir: path.join(dir, n), file });
  }
}

// содержимое архива без дат: имя, размер и CRC каждого файла
const zipContent = (f) => execFileSync('unzip', ['-v', f], { encoding: 'utf8' }).split('\n')
  .map((line) => line.trim().split(/\s+/)).filter((c) => c.length >= 8 && /^[0-9a-f]{8}$/.test(c[6])).map((c) => [c[0], c[6], c.slice(7).join(' ')].join(' ')).sort().join('\n');

for (const l of lessons) {
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(l.file, 'utf8'), ctx);
  const L = ctx.window.LESSON;
  const full = (L.tech || NAMES[L.track]) + ' #' + (L.no || L.n) + '. ' + L.title; // tech, no: урок по выбору («Docker #1»)
  const url = BASE + '/' + l.track + '/' + l.n + '/';
  const mat = path.join(l.dir, 'materials');

  // страница урока: название и версия файлов (чтобы браузер не брал старое из кэша)
  const stamp = (f) => Math.round(fs.statSync(f).mtimeMs).toString(36);
  const ver = stamp(path.join(ROOT, 'engine/engine.js')) + stamp(path.join(ROOT, 'engine/engine.css')) + stamp(l.file);
  // стили своего вида урока — в его папке (view.css), а не в конец общего engine.css
  const viewCss = path.join(l.dir, 'view.css');
  const viewLink = fs.existsSync(viewCss) ? `\n  <link rel="stylesheet" href="view.css?v=${stamp(viewCss)}">` : '';
  fs.writeFileSync(path.join(l.dir, 'index.html'), `<!doctype html>
<html lang="ru">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
  <meta name="theme-color" content="#f6f6f1">
  <title>${full}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500;600;700&display=swap" rel="stylesheet">${L.fa ? '\n  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/7.0.1/css/all.min.css">' : ''}
  <link rel="stylesheet" href="/engine/engine.css?v=${ver}">${viewLink}
</head>
<body class="light">
  <main id="boot" style="min-height:100vh;display:grid;place-content:center;justify-items:center;gap:16px;padding:24px;text-align:center;font:500 18px/1.5 Inter,system-ui,sans-serif">Загружаю урок…</main>
  <script>
    // до первой отрисовки: в тёмной теме экран не вспыхивает белым
    try { if (localStorage.getItem('metalabs-theme') === 'dark') document.body.classList.remove('light'); } catch (e) { /* без памяти */ }
    // движок убирает #boot сам; к этому событию он уже выполнился или не дошёл (обрыв)
    addEventListener('DOMContentLoaded', function () {
      var b = document.getElementById('boot');
      if (!b) return;
      b.innerHTML = '<b style="font-size:26px">Урок не загрузился</b><span>Проверьте интернет и обновите страницу.</span><button type="button" onclick="location.reload()" style="padding:12px 20px;border:0;border-radius:12px;background:var(--ml-brand,#101114);color:var(--ml-on-brand,#fff);font:700 16px Inter,system-ui,sans-serif">Обновить страницу</button>';
      addEventListener('online', function () { location.reload(); });
    });
    // Файл урока отдаёт сервер: преподавателю — всегда, ученику — по ссылке группы (?live=код).
    // Локальный просмотр (python -m http.server на 3180) берёт файл рядом.
    (function () { var k = new URLSearchParams(location.search).get('live') || '';
      var src = location.port === '3180' ? './lesson.js?v=${ver}' : '/api/slides/${l.track}/${l.n}.js?v=${ver}&k=' + encodeURIComponent(k);
      document.write('<script src="' + src + '"><\\/script>'); })();
  </script>
  <script src="/engine/engine.js?v=${ver}" defer></script>
</body>
</html>
`);

  // слайды отдаёт сервер прямо из lesson.js (server/slides); версию без ответов он делает сам
  // открытые сведения для страницы «ТЗ онлайн»: название и файлы заданий, без слайдов
  fs.writeFileSync(path.join(l.dir, 'meta.js'), 'window.LESSON = ' + JSON.stringify({ track: L.track, n: L.n, ...(L.tech ? { no: L.no, tech: L.tech } : {}), title: L.title, materials: L.materials || {} }) + ';\n');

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
  h += '## Материалы — загрузить ZIP\n- `materials/joint.zip` — практика урока (каждый делает сам по шагам)\n- `materials/solo.zip` — дополнительное задание (кто успел; дома по желанию)\n- `materials/homework.zip` — домашнее задание\n\n';
  h += '## Доп. ссылки\n| Название | URL |\n|---|---|\n';
  // ссылка на сам урок — своя у каждой группы (с кодом): кнопка «Для CRM» на главной → «Создать ссылку для группы»
  h += '| ТЗ домашки онлайн | ' + BASE + '/view/?l=' + l.track + '/' + l.n + '&p=homework |\n';
  h += '| Шпаргалка | ' + url + 'materials/SUMMARY.md |\n';
  fs.writeFileSync(path.join(l.dir, 'HOMEWORK.md'), h);

  // архивы
  for (const part of ['joint', 'solo', 'homework']) {
    if (!fs.existsSync(path.join(mat, part))) continue;
    // старый архив остаётся, если внутри те же файлы с тем же содержимым (иначе каждая сборка меняет ~100 архивов в git)
    const zip = path.join(mat, part + '.zip'), tmp = zip + '.new';
    if (fs.existsSync(tmp)) fs.rmSync(tmp);
    execFileSync('zip', ['-qr', path.basename(tmp), part, '-x', '*.DS_Store'], { cwd: mat });
    if (fs.existsSync(zip) && zipContent(zip) === zipContent(tmp)) fs.rmSync(tmp);
    else fs.renameSync(tmp, zip);
  }
  console.log('✓', full);
}
