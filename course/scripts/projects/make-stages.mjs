// Срезы проекта-марафона по этапам из готового эталона.
//   node course/scripts/projects/make-stages.mjs <блок>      например: b1
// Эталон: course/projects/<блок>/teacher/ref/ — финальный проект с метками этапов.
//   Блок «появляется на этапе N»:   <!-- ═══ ЭТАП N · что ═══ -->  …  <!-- ═══ /N ═══ -->
//                                    /* ═══ ЭТАП N · что ═══ */    …  /* ═══ /N ═══ */
//                                    // ═══ ЭТАП N · что           …  // ═══ /N
//                                    {/* ═══ ЭТАП N · что ═══ */}  …  {/* ═══ /N ═══ */}   (внутри JSX)
//   Блок «есть только ДО этапа N» (заглушка, которую этап N заменит): ДО N … /ДО N — тем же видом комментария.
//   Метки-строки начала остаются (ученик видит, где этап), строки конца и «ДО» убираются.
// Файлы целиком: ref/stages.json → { "files": { "school.html": 4 }, "last": 6, "name": "zerno-site" }.
//   "move": { "extra/seed-orders.ts": { "to": "src/seed-orders.ts", "at": 2 } } — до этапа 2 файл лежит в extra/
//   (готовый, но не компилируется), с этапа 2 — уже на своём месте.
// Результат: teacher/stages/stage-0…stage-<last> и архивы в <блок>/files/: <name>-start.zip (stage-0 + MARATHON.md + фото) и <name>-stage-N.zip.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const block = process.argv[2];
if (!block) { console.error('Укажите блок: node make-stages.mjs b1'); process.exit(1); }
const BASE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'projects', block);
const REF = path.join(BASE, 'teacher', 'ref');
const OUT = path.join(BASE, 'teacher', 'stages');
const FILES = path.join(BASE, 'files');
const conf = JSON.parse(fs.readFileSync(path.join(REF, 'stages.json'), 'utf8'));
const TEXT = /\.(html|css|js|mjs|cjs|ts|tsx|jsx|json|md|prisma|example|gitignore|yml|yaml|txt|sql)$|^\.(env\.example|gitignore)$/;
const SKIP = new Set(['stages.json', 'node_modules', 'dist', '.DS_Store', '.env', 'package-lock.json']);

const START = /^\s*(?:<!--|\/\*|\/\/|\{\/\*)\s*═══ (ЭТАП|ДО) (\d+)\b.*$/;
const END = /^\s*(?:<!--|\/\*|\/\/|\{\/\*)\s*═══ \/(ДО )?(\d+)\b.*$/;

// оставить в тексте то, что есть на этапе n
export function slice(text, n, file = '') {
  const out = [];
  const stack = []; // { kind, num, keep }
  const lines = text.split('\n');
  lines.forEach((line, i) => {
    const s = line.match(START), e = line.match(END);
    const visible = stack.every((b) => b.keep);
    if (s) {
      const kind = s[1], num = Number(s[2]);
      const keep = kind === 'ЭТАП' ? num <= n : n < num;
      stack.push({ kind, num, keep });
      if (visible && keep && kind === 'ЭТАП') out.push(line);
      return;
    }
    if (e) {
      const b = stack.pop();
      if (!b || b.num !== Number(e[2]) || (b.kind === 'ДО') !== !!e[1]) throw new Error(`${file}:${i + 1}: метка конца «${line.trim()}» не совпадает с началом`);
      return;
    }
    if (visible) out.push(line);
  });
  if (stack.length) throw new Error(`${file}: не закрыт блок ${stack.map((b) => b.kind + ' ' + b.num).join(', ')}`);
  // не больше одной пустой строки подряд
  return out.join('\n').replace(/\n{3,}/g, '\n\n');
}

function walk(dir, rel = '') {
  const res = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(e.name)) continue;
    const r = path.join(rel, e.name);
    if (e.isDirectory()) res.push(...walk(path.join(dir, e.name), r));
    else res.push(r);
  }
  return res;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const files = walk(REF);
  fs.rmSync(OUT, { recursive: true, force: true });
  for (let n = 0; n <= conf.last; n++) {
    const dir = path.join(OUT, `stage-${n}`);
    for (const f of files) {
      const rel = f.split(path.sep).join('/');
      if ((conf.files?.[rel] ?? 0) > n) continue;
      const mv = conf.move?.[rel];
      const dst = path.join(dir, mv && n >= mv.at ? mv.to : f);
      fs.mkdirSync(path.dirname(dst), { recursive: true });
      if (TEXT.test(path.basename(f))) fs.writeFileSync(dst, slice(fs.readFileSync(path.join(REF, f), 'utf8'), n, f));
      else fs.copyFileSync(path.join(REF, f), dst);
    }
  }
  // архивы
  fs.rmSync(FILES, { recursive: true, force: true });
  fs.mkdirSync(FILES, { recursive: true });
  const tmp = fs.mkdtempSync(path.join(BASE, '.zip-'));
  try {
    const zip = (src, name, extra = []) => {
      const d = path.join(tmp, name);
      fs.cpSync(src, d, { recursive: true });
      for (const [from, to] of extra) if (fs.existsSync(from)) fs.cpSync(from, path.join(d, to), { recursive: true });
      execFileSync('zip', ['-qr', path.join(FILES, name + '.zip'), name, '-x', '*.DS_Store'], { cwd: tmp });
    };
    zip(path.join(OUT, 'stage-0'), `${conf.name}-start`, [[path.join(BASE, 'MARATHON.md'), 'MARATHON.md'], [path.join(BASE, 'photos'), 'photos']]);
    for (let n = 1; n <= conf.last; n++) zip(path.join(OUT, `stage-${n}`), `${conf.name}-stage-${n}`);
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  for (const f of fs.readdirSync(FILES)) console.log(`  ${(fs.statSync(path.join(FILES, f)).size / 1024).toFixed(0).padStart(5)} КБ  ${block}/files/${f}`);
  console.log(`✓ ${block}: этапы 0–${conf.last}`);
}
