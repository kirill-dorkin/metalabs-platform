// Автопроверка практик Git (SPEC.md, модуль 12) → engine/git-checks.json. Запускается вручную (нужны bash и git),
// результат хранится в репозитории — сборка на Vercel его только читает:  node scripts/export-git.mjs
// Как в course/scripts/verify.mjs: копия материалов практики, свой HOME, скрипт решения teacher/<part>-solution.sh.
// Итог (папка .git) → факты (engine/git-facts.js); каждый факт — к шагу TASK.md, где названо его значение.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { gitFacts, taskSteps, stepOf, inside } from '../engine/git-facts.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const C = path.join(ROOT, 'course', 'git');
const readGit = (dir, pre = '', out = {}) => {
  for (const f of fs.readdirSync(path.join(dir, pre))) {
    const rel = pre ? pre + '/' + f : f;
    const p = path.join(dir, rel);
    if (fs.statSync(p).isDirectory()) readGit(dir, rel, out); else out[rel] = fs.readFileSync(p);
  }
  return out;
};

const out = {};
for (const n of fs.readdirSync(C).sort()) {
  for (const part of ['joint', 'solo', 'homework']) {
    const mdir = path.join(C, n, 'materials', part), sh = path.join(C, n, 'teacher', part + '-solution.sh');
    if (!fs.existsSync(path.join(mdir, 'TASK.md')) || !fs.existsSync(sh)) continue;
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mlgit-'));
    const work = path.join(tmp, part);
    fs.cpSync(mdir, work, { recursive: true, filter: (f) => path.basename(f) !== 'TASK.md' });
    fs.mkdirSync(path.join(tmp, 'home'));
    const env = { PATH: process.env.PATH, HOME: path.join(tmp, 'home'), LC_ALL: 'C', LANG: 'C', GIT_CONFIG_NOSYSTEM: '1', GIT_TERMINAL_PROMPT: '0' };
    const r = spawnSync('bash', [sh], { cwd: work, env, encoding: 'utf8', timeout: 30000 });
    const id = 'git/' + n;
    if (r.status !== 0 || !fs.existsSync(path.join(work, '.git'))) { console.log('· ' + id + ' ' + part + ' — пропуск: скрипт решения не дал репозиторий'); fs.rmSync(tmp, { recursive: true, force: true }); continue; }
    // файлы материалов, которых нет в итоговом коммите эталона (личное, игнорируемое) — их и у ученика быть не должно
    const startFiles = fs.readdirSync(mdir, { recursive: true }).map(String).filter((f) => f !== 'TASK.md' && fs.statSync(path.join(mdir, f)).isFile());
    const pre = gitFacts(readGit(path.join(work, '.git')));
    const inTree = new Set(pre.facts.filter((f) => f.startsWith('в последнем коммите: ')).map((f) => f.slice(21)));
    const absent = startFiles.filter((f) => !inTree.has(f));
    const { facts, read } = gitFacts(readGit(path.join(work, '.git')), { absent });
    fs.rmSync(tmp, { recursive: true, force: true });
    const steps = taskSteps(fs.readFileSync(path.join(mdir, 'TASK.md'), 'utf8'));
    // «коммитов: N» — строго только если в задании нет правок на сайте GitHub (там у ученика может быть иначе)
    // по умолчанию и без смысла для задания — не проверяем: слияние Pull Request (в нём логин ученика), ветка main, нет слияний, нет GitHub, число коммитов (лишний коммит «исправил опечатку» — не ошибка)
    const DEFAULT = /^(сейчас на ветке: main|ветка: (main|master)|слияний: 0|связан с GitHub: нет|коммитов: \d+|коммит: Merge pull request .*)$/;
    const want = facts.filter((t) => !DEFAULT.test(t)).map((text) => ({ step: stepOf(text, steps), text }));
    // файл из заготовки в последнем коммите доказывает только «git add .»: шаг, у которого больше ничего нет, проверить нельзя
    // (02.01: «Сайт на GitHub Pages» засчитывался без сайта). Такой факт относим к шагу с первым коммитом.
    // Шаги до первого коммита (git init) доказывает сама история
    const given = (w) => w.text.startsWith('в последнем коммите: ') && startFiles.includes(w.text.slice(21));
    const first = Math.min(...want.filter((w) => w.text.startsWith('коммит: ')).map((w) => w.step));
    for (const s of steps) if (s.n > first && want.filter((w) => w.step === s.n).every(given)) for (const w of want) if (w.step === s.n) w.step = first;
    // содержимое файлов: teacher/<часть>-inside.json. В решении оно есть, в заготовке нет
    const list = path.join(C, n, 'teacher', part + '-inside.json');
    for (const w of fs.existsSync(list) ? JSON.parse(fs.readFileSync(list, 'utf8')) : []) {
      if (!inside(w, read)) throw new Error(id + ' ' + part + ': в решении нет «' + w.text + '»');
      want.push(w);
    }
    (out[id] ||= {})[part] = {
      mode: 'git', absent,
      steps: steps.map(({ n: k, title, what, how, hint, see }) => ({ n: k, title, what, how, hint, see, file: 'TASK.md', checked: want.some((w) => w.step === k) })),
      want,
    };
    console.log('✓ ' + id + ' ' + part + ': ' + want.length + ' фактов, шаги ' + [...new Set(want.map((w) => w.step))].join(','));
  }
}
fs.writeFileSync(path.join(ROOT, 'engine', 'git-checks.json'), JSON.stringify(out, null, 1));
console.log('✓ engine/git-checks.json');
