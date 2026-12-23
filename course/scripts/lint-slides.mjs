// Проверка слайдов по правилу «на слайде нет ничего необъявленного и непройденного».
// Запуск: node scripts/lint-slides.mjs js/07        — один урок (ошибки → код выхода 1)
//         node scripts/lint-slides.mjs --all js     — отчёт по всему треку
//
// Что проверяет (пока трек js):
//   1. Код слайда разбирается (theory, quiz, run, bugs.good). Многоточие «…» считается пропуском.
//   2. Всё, что использует код слайда, на этом же слайде объявлено (кроме встроенного: console, Math, document…).
//   3. Нет приёмов из будущих уроков — в коде, в `коде` внутри текстов и в ТЗ materials/*.
//   4. Пошаговый показ (run): вывод последнего шага совпадает с настоящим запуском кода.
//   5. Комментарий после console.log(…) // X совпадает с настоящим выводом.
// Исключения задаются явно в данных слайда: lint: { allow: ['btn'], future: ['addEventListener'], parse: false }.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const ts = createRequire(import.meta.url)('typescript');

// Где приём объясняется впервые (номер урока трека). Только отличимые по виду приёмы.
const CONCEPTS = {
  js: [
    ['typeof', /\btypeof\b/, 2],
    ['Number() / String()', /\b(Number|String|Boolean)\(/, 2],
    ['% и **', /\w\s*(%|\*\*)\s*\w/, 3],
    ['+= и ++', /\w\s*([+\-*\/]=)(?!=)|\w(\+\+|--)/, 3],
    ['Math', /\bMath\.\w/, 3],
    ['parseInt / parseFloat', /\bparse(Int|Float)\(/, 3],
    ['=== и !==', /===|!==/, 4],
    ['&& и ||', /&&|\|\|/, 4],
    ['??', /\?\?/, 4],
    ['if / else', /\bif\s*\(/, 5],
    ['switch', /\bswitch\s*\(/, 5],
    ['function', /\bfunction\b/, 6],
    ['return', /\breturn\b/, 6],
    ['стрелочная функция =>', /=>/, 7],
    ['.length', /\.length\b/, 8],
    ['методы строк', /\.(toUpperCase|toLowerCase|trim|trimStart|trimEnd|slice|startsWith|endsWith|replace|replaceAll|padStart|padEnd|repeat|at)\(/, 8],
    ['шаблонная строка ${}', /\$\{/, 8],
    ['индекс символа [0]', /\w\[\d+\]/, 8],
    ['массив [ ]', /=\s*\[|\[\s*\]/, 9],
    ['split (даёт массив)', /\.split\(/, 9],
    ['push / pop / shift', /\.(push|pop|shift|unshift|splice)\(/, 9],
    ['join / indexOf / includes массива', /\.(join)\(/, 9],
    ['Array.isArray', /Array\.isArray/, 9],
    ['цикл for', /\bfor\s*\(/, 10],
    ['while', /\bwhile\s*\(/, 10],
    ['continue', /\bcontinue\b/, 10],
    ['объект { ключ: значение }', /=\s*\{\s*\w+\s*:/, 11],
    ['Object.keys / values / entries', /\bObject\.\w/, 11],
    ['?.', /\?\.\w/, 11],
    ['forEach / map / filter / reduce', /\.(forEach|map|filter|reduce)\(/, 12],
    ['find / some / every / findIndex', /\.(find|findIndex|some|every)\(/, 13],
    ['spread ...', /\.\.\.\w/, 13],
    ['document / querySelector', /\bdocument\b|querySelector/, 14],
    ['textContent', /\.textContent\b/, 14],
    ['Array.from', /Array\.from/, 14],
    ['innerHTML / classList / style / атрибуты', /\.(innerHTML|classList|style|setAttribute|getAttribute)\b/, 15],
    ['addEventListener / события', /addEventListener|\bonclick\b/, 16],
    ['.value поля', /\.value\b/, 16],
    ['submit / preventDefault', /preventDefault|["']submit["']/, 17],
    ['createElement / append', /createElement|\.append(Child)?\(|\.prepend\(/, 18],
    ['деструктуризация', /\b(const|let)\s*[\{\[]/, 20],
    ['import / export', /^\s*(import|export)\s/m, 21],
    ['setTimeout / setInterval', /\bset(Timeout|Interval)\(/, 22],
    ['Promise / then', /\bPromise\b|\.then\(/, 22],
    ['async / await', /\b(async|await)\s/, 22],
    ['try / catch / throw', /\btry\s*\{|\bcatch\s*\(|\bthrow\s/, 22],
    ['fetch', /\bfetch\(/, 23],
    ['JSON', /\bJSON\./, 23],
    ['localStorage', /\blocalStorage\b/, 24],
    ['var (не используем)', /\bvar\s+\w/, 99],
    ['class / this (нет в курсе JS)', /\bclass\s+[A-Z]|\bthis\./, 99],
    ['sort (не объясняется)', /\.sort\(/, 99],
  ],
};

const GLOBALS = new Set(('console Math Number String Boolean parseInt parseFloat Array Object JSON document window localStorage '
  + 'setTimeout setInterval clearTimeout clearInterval Promise fetch Error TypeError undefined NaN Infinity isNaN alert prompt '
  + 'confirm Date Symbol structuredClone navigator globalThis this arguments Set Map').split(' '));

const loadLesson = (id) => {
  const ctx = { window: {} };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, id, 'lesson.js'), 'utf8'), ctx);
  return ctx.window.LESSON;
};

const prep = (code) => String(code).replace(/…/g, '/*…*/');

// Имена, которые код использует, но не объявляет.
function undeclared(code) {
  const src = ts.createSourceFile('x.js', prep(code), ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  const decl = new Set(), used = new Set();
  const bind = (n) => { if (!n) return; if (ts.isIdentifier(n)) decl.add(n.text); else if (n.elements) n.elements.forEach((e) => bind(e.name ?? e)); };
  (function walk(n) {
    if (ts.isVariableDeclaration(n) || ts.isParameter(n) || ts.isBindingElement(n)) bind(n.name);
    if ((ts.isFunctionDeclaration(n) || ts.isFunctionExpression(n) || ts.isClassDeclaration(n)) && n.name) decl.add(n.name.text);
    if (ts.isImportSpecifier(n) || ts.isImportClause(n) || ts.isNamespaceImport(n)) if (n.name) decl.add(n.name.text);
    if (ts.isIdentifier(n)) {
      const p = n.parent;
      const isName = (ts.isPropertyAccessExpression(p) && p.name === n) || (ts.isPropertyAssignment(p) && p.name === n)
        || (ts.isMethodDeclaration(p) && p.name === n) || ts.isLabeledStatement(p) || ts.isBreakOrContinueStatement(p)
        || (ts.isBindingElement(p) && p.propertyName === n) || ts.isImportSpecifier(p) || ts.isExportSpecifier(p);
      if (!isName) used.add(n.text);
    }
    ts.forEachChild(n, walk);
  })(src);
  return [...used].filter((x) => !decl.has(x) && !GLOBALS.has(x));
}

const parseError = (code) => {
  const c = prep(code);
  if (/^\s*(import|export)\s/m.test(c)) return null; // модули проверяем как текст
  try { new vm.Script(/\bawait\b/.test(c) ? '(async () => {\n' + c + '\n})' : c); return null; } catch (e) { return e.message; }
};

// Запуск кода с перехватом console.log. Возвращает строки вывода (ошибка — последней строкой).
function run(code) {
  const out = [];
  const fmt = (v) => (typeof v === 'string' ? v : typeof v === 'function' ? 'ƒ' : Array.isArray(v) || (v && typeof v === 'object') ? JSON.stringify(v) : String(v));
  const ctx = { console: { log: (...a) => out.push(a.map(fmt).join(' ')) } };
  try { vm.runInNewContext(prep(code), ctx, { timeout: 1000 }); } catch (e) { out.push(e.name + ': ' + e.message); }
  return out;
}
const canRun = (code) => !/\b(document|window|fetch|localStorage|setTimeout|setInterval|await|import|export|prompt|alert)\b/.test(code);
const norm = (s) => String(s).replace(/^"(.*)"$/, '$1').replace(/\s+/g, ' ').trim();
// JSON.stringify печатает массив без пробелов, а в комментарии урока пишут как в консоли браузера: [92, 85].
const flat = (s) => norm(s).replace(/([,:])\s+/g, '$1');

// Код и `код` из текста. inCode — поле целиком код.
const CODE_KEYS = new Set(['code', 'answer', 'how', 'bad', 'good', 'input', 'console', 'tags', 'pills', 'cards', 'items', 'rows', 'tasks', 'fn', 'realCode']);
const SKIP_KEYS = new Set(['notes', 'next', 'materials', 'methods', 'track', 'n', 'title', 'lint']);
function snippets(o, inCode, out) {
  if (typeof o === 'string') {
    if (inCode) out.push(o);
    else for (const m of o.matchAll(/`([^`]+)`|<code>([\s\S]*?)<\/code>/g)) out.push(m[1] ?? m[2]);
    return out;
  }
  if (Array.isArray(o)) o.forEach((x) => snippets(x, inCode, out));
  else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) if (!SKIP_KEYS.has(k)) snippets(v, inCode || CODE_KEYS.has(k), out);
  return out;
}

export function lintLesson(id) {
  const [track, nn] = id.split('/');
  const n = Number(nn);
  const L = loadLesson(id);
  const errors = [], warnings = [];
  const concepts = CONCEPTS[track] ?? [];
  const future = (where, texts, allowed = []) => {
    for (const t of texts) for (const [name, re, at] of concepts) {
      if (at > n && !allowed.includes(name) && re.test(t)) {
        errors.push(`${where}: «${name}» — ${at === 99 ? 'в курсе не объясняется' : 'объясняется только в уроке ' + at} · ${t.replace(/\s+/g, ' ').slice(0, 70)}`);
        break;
      }
    }
  };
  const checkCode = (where, code, lint = {}, { parse = true, expectError = false } = {}) => {
    if (Array.isArray(code)) code = code.map((f) => f[1]).join('\n'); // несколько файлов — проверяем подряд
    if (!code || lint.parse === false) return;
    if (parse && !expectError) { const e = parseError(code); if (e) errors.push(`${where}: код не запустится — ${e}`); }
    const free = undeclared(code).filter((x) => !(lint.allow ?? []).includes(x));
    if (free.length) errors.push(`${where}: не объявлено на слайде — ${free.join(', ')}`);
    if (canRun(code) && !expectError && !parseError(code)) {
      const out = run(code);
      const lines = prep(code).split('\n').filter((l) => /console\.log\(/.test(l));
      lines.forEach((l, i) => {
        const m = l.match(/\/\/\s*(.+)$/);
        if (!m || /✗|✓|ошибка/i.test(m[1]) || out[i] === undefined) return;
        const said = norm(m[1].split(/\s{2,}| — /)[0]);
        if (said && flat(out[i]) !== flat(said)) errors.push(`${where}: в комментарии «${said}», а выводится «${out[i]}»`);
      });
    }
  };

  if (track === 'js') {
    L.slides.forEach((s, i) => {
      const where = `слайд ${i + 1} ${s.type}${s.tag ? ' «' + s.tag + '»' : ''}`;
      const lint = s.lint ?? {};
      if (s.lang === 'html') return;
      if (s.type === 'theory' || s.type === 'quiz') {
        const ans = s.type === 'quiz' && Array.isArray(s.choices) ? String(s.choices[s.correct] ?? '') : '';
        checkCode(where, s.code, lint, { expectError: /ошибк|error/i.test(ans) });
      }
      if (s.type === 'try') {
        // «Попробуйте сами»: данные + решение запускаются, вывод должен совпасть с «Проверкой»
        // HTML и CSS в окне «Данные» (страница DOM-урока) — не JavaScript: запускаем только js-файлы
        const data = Array.isArray(s.code) ? s.code.filter((f) => !/\.(html|css)$/.test(f[0])).map((f) => f[1]).join('\n') : s.code || '';
        // решение на живой странице (page) — вся программа вместе с данными: его же запускает tests/lesson/dom-tries.test.js
        const code = data && (s.answer || '').startsWith(data) ? s.answer : data + '\n' + (s.answer || '');
        if (!s.answer || (canRun(code) && !Array.isArray(s.expect))) errors.push(`${where}: нужны answer и expect`);
        else {
          checkCode(where + ' (решение)', code, lint);
          if (canRun(code)) { const real = run(code); if (JSON.stringify(real.map(norm)) !== JSON.stringify(s.expect.map(norm))) errors.push(`${where}: «Проверка» ${JSON.stringify(s.expect)}, а решение выводит ${JSON.stringify(real)}`); }
        }
      }
      if (s.type === 'run' && L.run?.[s.demo]) {
        const R = L.run[s.demo];
        checkCode(where + ' (код)', R.code, lint, { expectError: true });
        // по шагам ничего не перепрыгиваем: за один шаг в консоли появляется не больше одной строки
        let prevLogs = 0;
        R.steps.forEach((t, k) => { const n = (t.logs || []).length; if (n - prevLogs > 1) errors.push(`${where}: шаг ${k + 1} выводит сразу ${n - prevLogs} строки — разбейте на шаги по одной`); prevLogs = n; });
        if (canRun(R.code)) {
          const last = R.steps.at(-1)?.logs ?? [];
          const real = run(R.code);
          const said = last.map((x) => norm(x[0]));
          if (JSON.stringify(said) !== JSON.stringify(real.map(norm))) errors.push(`${where}: на последнем шаге вывод ${JSON.stringify(said)}, а код выводит ${JSON.stringify(real)}`);
        }
      }
      future(where, snippets(s, false, []), lint.future);
    });
    (Array.isArray(L.bugs) ? L.bugs : []).forEach((b, i) => {
      const lint = b.lint ?? {};
      checkCode(`ошибка ${i + 1} «${b.title}» — до`, b.bad, lint, { expectError: true });
      checkCode(`ошибка ${i + 1} «${b.title}» — после`, b.good, lint);
    });
    for (const k of Object.keys(L)) {
      if (['slides', 'views', 'actions', 'notes', 'lint'].includes(k)) continue;
      const data = k === 'end' ? { ...L.end, next: undefined } : L[k];
      future(k, snippets(data, ['run', 'bugs', 'glossary', 'guess', 'lab'].includes(k), []), L.lint?.future);
    }
    for (const part of ['joint', 'solo', 'homework']) {
      const dir = path.join(ROOT, id, 'materials', part);
      if (!fs.existsSync(dir)) continue;
      for (const f of fs.readdirSync(dir).filter((f) => /\.(js|ts)$/.test(f))) {
        // «Проверка:» и её строки-продолжения — это вывод программы, а не код: их не проверяем
        let inCheck = false;
        const lines = fs.readFileSync(path.join(dir, f), 'utf8').split('\n').filter((l) => {
          if (/^\s*\/\/\s*Проверка:/.test(l)) { inCheck = true; return false; }
          if (inCheck && /^\s*\/\/\s{6,}/.test(l)) return false;
          inCheck = false;
          return true;
        });
        future(`materials/${part}/${f}`, lines.map((l) => l.replace(/^\s*\/\/\s?/, '')), L.lint?.future);
      }
    }
  }
  return { errors: [...new Set(errors)], warnings: [...new Set(warnings)] };
}

const isCli = process.argv[1] && path.resolve(process.argv[1]) === new URL(import.meta.url).pathname;
const args = isCli ? process.argv.slice(2) : [];
if (args[0] === '--all') {
  const track = args[1] ?? 'js';
  let total = 0;
  for (const nn of fs.readdirSync(path.join(ROOT, track)).filter((d) => /^\d\d$/.test(d)).sort()) {
    const id = track + '/' + nn;
    if (!fs.existsSync(path.join(ROOT, id, 'lesson.js'))) continue;
    const { errors, warnings } = lintLesson(id);
    total += errors.length;
    console.log(`${errors.length ? '✗' : '✓'} ${id} — ошибок ${errors.length}, предупреждений ${warnings.length}`);
  }
  console.log(`\nвсего ошибок: ${total}`);
} else if (args.length) {
  let bad = 0;
  for (const id of args) {
    const { errors, warnings } = lintLesson(id);
    bad += errors.length;
    errors.forEach((e) => console.log('✗ ' + id + ' · ' + e));
    warnings.forEach((w) => console.log('! ' + id + ' · ' + w));
    if (!errors.length) console.log(`✓ ${id} — слайды чистые${warnings.length ? ` (предупреждений ${warnings.length})` : ''}`);
  }
  process.exit(bad ? 1 : 0);
}
