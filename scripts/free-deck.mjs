// Пробный урок (28.11, docs/UX.md §5з22): презентация из репозитория ml-free → web/free/01/ — обычная страница сайта платформы.
// Свой вид ml-free не меняется; платформа добавляет к ней одно: /app/free-live.js (трансляция, «Ссылка для гостей», слайд «о преподавателе»).
// Публикация сайта гостя идёт на сервер платформы (/api/free/publish), отдельного сайта ml-free для урока не нужно.
// Запуск (нужен bun): node scripts/free-deck.mjs <папка с ml-free>
//   git clone https://github.com/kirill-dorkin/ml-free /tmp/ml-free && node scripts/free-deck.mjs /tmp/ml-free
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.resolve(process.argv[2] || '');
const OUT = path.join(ROOT, 'web', 'free', '01');
const BASE = '/free/01';
if (!fs.existsSync(path.join(SRC, 'src', 'data', 'lessonPlan.ts'))) { console.error('✗ Укажите папку с ml-free: node scripts/free-deck.mjs <папка>'); process.exit(1); }

// копия без серверной части ml-free: публикация — на платформе, варианты под учителя (/aidai) — в кабинете («О себе»)
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ml-free-'));
const SKIP = new Set(['node_modules', '.git', 'dist', '.vercel', '.astro']);
fs.cpSync(SRC, tmp, { recursive: true, filter: (f) => !SKIP.has(path.basename(f)) });
for (const p of ['src/pages/api', 'src/pages/p', 'src/pages/aidai.astro']) fs.rmSync(path.join(tmp, p), { recursive: true, force: true });
fs.writeFileSync(path.join(tmp, 'astro.config.mjs'), `import { defineConfig } from 'astro/config';\nexport default defineConfig({ output: 'static', base: '${BASE}' });\n`);
execFileSync('bun', ['install', '--frozen-lockfile'], { cwd: tmp, stdio: 'inherit' });
execFileSync(path.join(tmp, 'node_modules', '.bin', 'astro'), ['build'], { cwd: tmp, stdio: 'inherit' });

fs.rmSync(OUT, { recursive: true, force: true });
fs.cpSync(path.join(tmp, 'dist'), OUT, { recursive: true });
// пути из public/ записаны в ml-free от корня сайта — на платформе они под /free/01/; публикация — на сервере платформы
const files = [];
const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.(html|js|css)$/.test(e.name)) files.push(p); } };
walk(OUT);
for (const f of files) {
  let s = fs.readFileSync(f, 'utf8');
  s = s.replace(/(["'(`])\/(images|assets|vendor)\//g, `$1${BASE}/$2/`).replace(/(["'`])\/api\/(publish|delete)\1/g, '$1/api/free/$2$1');
  if (f.endsWith('index.html')) s = s.replace('</head>', '<script src="/app/free-live.js" defer></script></head>');
  fs.writeFileSync(f, s);
}
const page = fs.readFileSync(path.join(OUT, 'index.html'), 'utf8');
const left = files.filter((f) => /["'`]\/api\/(publish|delete)["'`]/.test(fs.readFileSync(f, 'utf8')));
if (!page.includes('/app/free-live.js') || !page.includes('speaker-bio-card') || left.length) { console.error('✗ Презентация собралась не так, как ждёт платформа: проверьте ' + (left.join(', ') || 'index.html')); process.exit(1); }
fs.rmSync(tmp, { recursive: true, force: true });
console.log('✓ web/free/01: презентация пробного урока из ' + SRC);
