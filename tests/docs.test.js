// Разбор проекта (docs/code/) не отстаёт от кода. 01.12 (Кирилл: «чтобы документация всегда была фактически актуальной»):
// новый файл, таблица, адрес сервера или переменная окружения без строки в разборе — тест падает, а с ним и выкладка.
// Чего тест не ловит: изменение логики внутри уже описанной функции. Это держится на правиле в CLAUDE.md и на журнале docs/journal/.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const list = (a) => a.map((x) => '\n   ' + x).join('');

// Что описывается пофайлово. Уроки, пакет курса и банки тестов: данные, в разборе описан их формат (таблица в начале files.md)
const isCode = (f) => /\.(js|mjs|ts|tsx|sh|cjs|html|css|yml)$/.test(f)
  || /^(package\.json|vercel\.json|\.env\.example|\.gitignore|\.claude\/settings\.json|mobile\/(app|eas|package|tsconfig)\.json|vscode\/package\.json|course\/package\.json|course\/vercel\.json|engine\/[a-z-]+\.json)$/.test(f);
const isData = (f) => /^(course\/(?!engine\/|scripts\/|index\.html|view\/|package\.json|vercel\.json)|courses\/|web\/free\/|web\/app\/vendor\/|engine\/banks\/|tests\/lesson\/static-other\/|docs\/|mobile\/package-lock|package-lock)/.test(f);

test('указатель docs/code/files.md: каждый файл кода описан, удалённых файлов в нём нет', (t) => {
  let tracked;
  try { tracked = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] }).split('\n').filter((f) => f && fs.existsSync(path.join(ROOT, f))); } // и новые файлы до git add; без удалённых
  catch { return t.skip('нет git (сборка без истории): проверяется на GitHub и локально'); }
  const code = tracked.filter((f) => isCode(f) && !isData(f));
  const text = read('docs/code/files.md');
  const chapters = text.split(/\n(?=## )/).slice(1); // до первого «## » идёт вступление и таблица папок с данными
  const listed = new Set();
  for (const ch of chapters) {
    const link = /^## \[[^\]]+\]\(([^)]+)\)/.exec(ch);
    assert.ok(link && fs.existsSync(path.join(ROOT, 'docs/code', link[1])), 'у раздела указателя есть глава: ' + ch.split('\n')[0]);
    for (const m of ch.matchAll(/^\| `([^`]+)` \|/gm)) listed.add(m[1]);
  }
  const missing = code.filter((f) => !listed.has(f));
  const gone = [...listed].filter((f) => !code.includes(f));
  assert.equal(missing.length, 0, 'Файлы кода без строки в docs/code/files.md. Добавьте строку в раздел нужной главы и опишите файл в самой главе:' + list(missing));
  assert.equal(gone.length, 0, 'В docs/code/files.md остались файлы, которых больше нет. Уберите строку и упоминание в главе:' + list(gone));
});

test('глава 2 называет каждую таблицу базы', () => {
  const tables = [...new Set([...read('server/db.js').matchAll(/CREATE TABLE IF NOT EXISTS ([a-z_]+)/g)].map((m) => m[1]))];
  const doc = read('docs/code/02-baza.md');
  const missing = tables.filter((x) => !doc.includes('`' + x + '`'));
  assert.equal(missing.length, 0, 'Таблицы из server/db.js, которых нет в docs/code/02-baza.md (раздел 2.7):' + list(missing));
});

test('глава 4 называет каждый адрес сервера, и числа в ней сходятся', () => {
  const api = read('server/api.js');
  const doc = read('docs/code/04-marshruty.md');
  const routes = [...api.matchAll(/^\s*(api|L|E|LV|C|A|M|K|T)\.(get|post|put|patch|delete)\(\s*'([^']+)'/gm)].map((m) => ({ router: m[1], method: m[2].toUpperCase(), path: m[3] }));
  const calls = [...api.matchAll(/\b(api|L|E|LV|C|A|M|K|T)\.(get|post|put|patch|delete)\(/g)].length;
  assert.equal(routes.length, calls, 'каждый маршрут в server/api.js записан строкой-адресом в начале строки (иначе этот тест его не видит)');
  const missing = routes.filter((r) => !doc.includes('`' + r.path + '`')).map((r) => `${r.router}.${r.method} ${r.path}`);
  assert.equal(missing.length, 0, 'Адреса из server/api.js, которых нет в docs/code/04-marshruty.md (адрес целиком в обратных кавычках):' + list(missing));
  const total = /Всего (\d+) маршрут/.exec(doc);
  assert.equal(Number(total?.[1]), routes.length, 'число «Всего N маршрутов» в начале главы 4');
  for (const name of ['L', 'E', 'LV', 'C', 'A', 'M', 'K', 'T', 'api']) {
    const row = new RegExp('^\\| `' + name + '` \\| `[^`]+` \\| (\\d+) \\|', 'm').exec(doc);
    assert.equal(Number(row?.[1]), routes.filter((r) => r.router === name).length, `число маршрутов роутера ${name} в таблице главы 4`);
  }
});

test('глава 1 называет каждую переменную окружения, которую читает сервер', () => {
  const files = [];
  const walk = (dir) => { for (const e of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) { const f = dir + '/' + e.name; if (e.isDirectory()) { if (f !== 'engine/banks' && e.name !== 'node_modules' && f !== 'engine/kit/packs') walk(f); } else if (/\.(js|mjs)$/.test(e.name)) files.push(f); } };
  for (const d of ['server', 'engine', 'api']) walk(d);
  const vars = new Set();
  for (const f of files) for (const m of read(f).matchAll(/process\.env\.([A-Z][A-Z0-9_]*)/g)) vars.add(m[1]);
  const doc = read('docs/code/01-osnova.md');
  const missing = [...vars].filter((v) => !doc.includes('`' + v + '`'));
  assert.equal(missing.length, 0, 'Переменные окружения, которых нет в docs/code/01-osnova.md (раздел 1.4):' + list(missing));
});

test('ссылки между документами ведут на существующие файлы', () => {
  const docs = ['README.md', 'docs/README.md', 'docs/journal/README.md', ...fs.readdirSync(path.join(ROOT, 'docs/code')).filter((f) => f.endsWith('.md')).map((f) => 'docs/code/' + f)];
  const bad = [];
  for (const d of docs) {
    for (const m of read(d).matchAll(/\]\(([^)#\s]+)(#[^)]*)?\)/g)) {
      if (/^[a-z]+:/.test(m[1])) continue; // внешние адреса не проверяются
      if (!fs.existsSync(path.resolve(ROOT, path.dirname(d), m[1]))) bad.push(`${d} → ${m[1]}`);
    }
  }
  assert.equal(bad.length, 0, 'Ссылки на несуществующие файлы:' + list(bad));
});
