// Автопроверка практики React, серверная часть: подготовить работу ученика к запуску в его браузере (web/app/react-check.js).
// Код ученика здесь НЕ выполняется: TypeScript только переводится в JavaScript (typescript.transpileModule), в циклы и функции
// добавляется счётчик __tick() — защита страницы от бесконечного цикла. Шаги и сценарий: engine/react-checks.json
// (scripts/export-react.mjs), решений учителя там нет. Подробно: docs/code/07b-proverki-i-pesochnica.md, раздел 7б.7а.
import fs from 'node:fs';
import path from 'node:path';
import { HttpError } from '../http.js';
import { canon } from '../../engine/lessons.js';
import { runReact } from '../../engine/sandbox/index.js';
import { programOf, verdict, broken, orLack } from '../../web/app/react-check.js';

export const LIMITS = { files: 120, file: 300 * 1024, total: 1024 * 1024 };
const CODE = /\.(tsx?|jsx?|mjs)$/i;

let CHECKS = null;
export function reactChecks() {
  if (!CHECKS) try { CHECKS = JSON.parse(fs.readFileSync(new URL('../../engine/react-checks.json', import.meta.url), 'utf8')); } catch { CHECKS = {}; }
  return CHECKS;
}

// Какие практики урока проверяются и их шаги — тот же вид, что practice.available
export function availableReact(lessonId) {
  return Object.fromEntries(Object.entries(reactChecks()[canon(lessonId)] || {}).map(([part, t]) => [part, { mode: 'react', steps: t.steps, files: t.files }]));
}

// Что не так в коде: частые синтаксические ошибки по-русски (номера сообщений TypeScript), остальное — текстом компилятора
function explain(code, text) {
  const q = [...text.matchAll(/'([^']+)'/g)].map((m) => m[1]);
  switch (code) {
    case 1005: return `здесь не хватает «${q[0]}» (бывает, что пропущено строкой выше)`;
    case 1002: return 'строка в кавычках не закрыта';
    case 1160: return 'строка в обратных кавычках ` не закрыта';
    case 1003: return 'здесь должно стоять имя: проверьте, нет ли лишнего знака';
    case 1109: return 'здесь должно быть значение: проверьте лишние и пропущенные скобки и запятые';
    case 1128: return 'лишняя скобка или код стоит не на своём месте: проверьте пары { } и ( )';
    case 1381: case 1382: return `лишний знак «${code === 1381 ? '}' : '>'}» в разметке: проверьте скобки { } рядом`;
    case 2657: return 'return возвращает несколько тегов рядом: оберните их в один тег или в <>…</>';
    case 17002: return `закрывающий тег не совпадает с открытым: ожидался </${q[0]}>`;
    case 17008: return `тег <${q[0]}> не закрыт`;
    case 17014: return 'фрагмент <> не закрыт: нужен </>';
    case 17015: return 'закрывающий тег фрагмента </> не на месте';
    default: return `синтаксическая ошибка (компилятор: ${text})`;
  }
}

// Дерево кода → то же дерево со счётчиком в каждом цикле и функции; window.location и window.history → location и history
// (их рамка проверки подменяет: у страницы без адреса настоящие не работают)
const guard = (ts) => (ctx) => (file) => {
  const f = ctx.factory, tick = () => f.createCallExpression(f.createIdentifier('__tick'), undefined, []);
  const inBlock = (body) => f.createBlock([f.createExpressionStatement(tick()), ...(ts.isBlock(body) ? body.statements : [body])], true);
  const visit = (node) => {
    const n = ts.visitEachChild(node, visit, ctx);
    if (ts.isForStatement(n)) return f.updateForStatement(n, n.initializer, n.condition, n.incrementor, inBlock(n.statement));
    if (ts.isForOfStatement(n)) return f.updateForOfStatement(n, n.awaitModifier, n.initializer, n.expression, inBlock(n.statement));
    if (ts.isForInStatement(n)) return f.updateForInStatement(n, n.initializer, n.expression, inBlock(n.statement));
    if (ts.isWhileStatement(n)) return f.updateWhileStatement(n, n.expression, inBlock(n.statement));
    if (ts.isDoStatement(n)) return f.updateDoStatement(n, inBlock(n.statement), n.expression);
    if (ts.isArrowFunction(n)) {
      const body = ts.isBlock(n.body) ? inBlock(n.body) : f.createParenthesizedExpression(f.createComma(tick(), n.body));
      return f.updateArrowFunction(n, n.modifiers, n.typeParameters, n.parameters, n.type, n.equalsGreaterThanToken, body);
    }
    if (ts.isFunctionDeclaration(n) && n.body) return f.updateFunctionDeclaration(n, n.modifiers, n.asteriskToken, n.name, n.typeParameters, n.parameters, n.type, inBlock(n.body));
    if (ts.isFunctionExpression(n)) return f.updateFunctionExpression(n, n.modifiers, n.asteriskToken, n.name, n.typeParameters, n.parameters, n.type, inBlock(n.body));
    if (ts.isMethodDeclaration(n) && n.body) return f.updateMethodDeclaration(n, n.modifiers, n.asteriskToken, n.name, n.questionToken, n.typeParameters, n.parameters, n.type, inBlock(n.body));
    if (ts.isPropertyAccessExpression(n) && ts.isIdentifier(n.expression) && /^(window|globalThis|document)$/.test(n.expression.text) && /^(location|history)$/.test(n.name.text)) return f.createIdentifier(n.name.text);
    if (ts.isMetaProperty(n) && n.keywordToken === ts.SyntaxKind.ImportKeyword) return f.createIdentifier('__meta');
    return n;
  };
  return ts.visitNode(file, visit);
};

// Папка работы внутри присланного: { 'homework/src/App.tsx' } → { 'src/App.tsx' }. Прислали весь урок — берём сдаваемую часть;
// прислали только папку src или один App.tsx — тоже понимаем
function rooted(files, part, entry) {
  const names = Object.keys(files).filter((f) => !/(^|\/)(node_modules|dist)\//.test(f));
  const near = (list) => list.sort((a, b) => Number(b.includes(part + '/')) - Number(a.includes(part + '/')) || a.split('/').length - b.split('/').length || a.localeCompare(b))[0];
  const want = entry === 'src/main.ts' ? /(^|\/)src\/main\.ts$/i : /(^|\/)src\/(App|main)\.(tsx|jsx|js)$/i;
  const main = near(names.filter((f) => want.test(f)));
  if (main) { const root = main.replace(/src\/[^/]+$/i, ''); return Object.fromEntries(names.filter((f) => f.startsWith(root)).map((f) => [f.slice(root.length), files[f]])); }
  const app = near(names.filter((f) => (entry === 'src/main.ts' ? /(^|\/)main\.ts$/i : /(^|\/)App\.(tsx|jsx|js)$/i).test(f)));
  if (!app) return null;
  const root = app.replace(/[^/]+$/, '');
  return Object.fromEntries(names.filter((f) => f.startsWith(root)).map((f) => ['src/' + f.slice(root.length), files[f]]));
}

// Имя из import → файл проекта (регистр букв не важен: у ученика на Windows и Mac так тоже работает) или null
function resolve(from, spec, names) {
  const parts = spec.startsWith('/') ? [] : from.split('/').slice(0, -1);
  for (const p of spec.replace(/[?#].*$/, '').split('/')) { if (p === '..') parts.pop(); else if (p && p !== '.') parts.push(p); }
  const base = parts.join('/').toLowerCase();
  // «./x.js» в TypeScript может означать x.ts
  const tries = ['', '.tsx', '.ts', '.jsx', '.js', '/index.tsx', '/index.ts', '/index.jsx', '/index.js'].map((e) => base + e).concat(['.ts', '.tsx'].map((e) => base.replace(/\.js$/, '') + e), 'public/' + base);
  for (const t of tries) { const hit = names.find((n) => n.toLowerCase() === t); if (hit) return hit; }
  return null;
}

// Работа ученика ({ путь: текст }, как у practice.fromList и readZip) → всё, что нужно checkReact в браузере:
// { spec, js, css, public, errors }. errors не пуст — код не запустится: [{ file, line, text }]
export async function prepare(lessonId, part, files) {
  const l = reactChecks()[canon(lessonId)], t = l && Object.hasOwn(l, part) ? l[part] : null;
  if (!t) throw new HttpError(404, 'Для этой практики автопроверки пока нет');
  if (!files || typeof files !== 'object' || Array.isArray(files)) throw new HttpError(400, 'Нет файлов');
  const spec = { ...t.spec, id: canon(lessonId) + ':' + part, steps: t.steps };
  const none = (text) => ({ spec, js: {}, css: {}, public: {}, errors: [{ file: '', line: 0, text }] });
  const own = rooted(Object.fromEntries(Object.entries(files).map(([k, v]) => [k, String(v ?? '').replace(/^\uFEFF/, '')])), part.split(':')[0], t.spec.entry);
  if (!own) return none(`Не нашли ${t.spec.console ? 'src/main.ts' : 'src/App.tsx'}: откройте папку src и выберите файлы из неё или сожмите папку задания в .zip`);
  // чего ученик не прислал (main.tsx, данные), берём из заготовки; данные public/ всегда из заготовки: по ним составлено ТЗ
  // (App.jsx вместо App.tsx — тоже App: пустую заготовку с тем же именем не подставляем)
  const stem = (k) => k.replace(CODE, '').toLowerCase(), have = new Set(Object.keys(own).map(stem));
  const all = { ...Object.fromEntries(Object.entries(t.base).filter(([k]) => !have.has(stem(k)))), ...own, ...Object.fromEntries(Object.entries(t.base).filter(([k]) => k.startsWith('public/'))) };
  const used = Object.entries(all).filter(([k]) => /^(src|public)\//.test(k));
  if (used.length > LIMITS.files) throw new HttpError(413, `Больше ${LIMITS.files} файлов: отправьте только папку практики`);
  let total = 0;
  for (const [k, v] of used) {
    if (v.length > LIMITS.file) throw new HttpError(413, `Файл ${k} слишком большой`);
    if ((total += v.length) > LIMITS.total) throw new HttpError(413, 'Файлы слишком большие');
  }

  // прислана не вся папка (02.01): файл, который пишет ученик, нужен коду, а вместо него пустая заготовка. Это не ошибка кода, просим файл
  const built = await compile(all, t.spec.entry), sent = (k) => have.has(stem(k)), partial = Object.keys(t.base).some((k) => k.startsWith('src/') && !/TASK\.ts$/.test(k) && !sent(k));
  const gone = partial ? [...new Set(built.errors.map((e) => e.lost).filter(Boolean))] : [];
  const need = (list) => `Не хватает ${list.length > 1 ? 'файлов' : 'файла'} ${list.join(', ')}. Пришлите все файлы, которые вы писали, или сожмите папку задания в .zip без node_modules`;
  if (gone.length && gone.length === built.errors.length) return none(need(gone) + '. Если файл прислан, проверьте имя в import');
  const lack = (t.own || []).filter((k) => !sent(k) && (k in built.js || k in built.css));
  return { spec, ...built, ...(lack.length ? { lack: need(lack) } : {}) };
}

// Файлы проекта { путь: текст } → то, что понимает рамка: { js, css, public, errors }. Отдельно от prepare, потому что так же собираются
// проекты уроков (scripts/project-pages.mjs)
export async function compile(all, entry) {
  const ts = (await import('typescript')).default;
  const names = Object.keys(all), js = {}, css = {}, errors = [];
  // идём от главного файла по import: черновик, который никуда не подключён, не мешает (как в Vite)
  const queue = [resolve('', '/' + entry, names) || entry], seen = new Set(queue);
  while (queue.length) {
    const name = queue.shift(), text = all[name];
    if (/\.css$/i.test(name)) { css[name] = text; continue; }
    if (/\.json$/i.test(name)) { try { js[name] = 'module.exports = ' + JSON.stringify(JSON.parse(text)) + ';'; } catch { errors.push({ file: name, line: 1, text: 'в файле JSON ошибка: проверьте кавычки и запятые' }); } continue; }
    if (!CODE.test(name)) { // картинка: её саму не присылают, на проверку она не влияет
      js[name] = `module.exports = ${JSON.stringify(/\.svg$/i.test(name) && text ? 'data:image/svg+xml,' + encodeURIComponent(text) : '')};`;
      continue;
    }
    const r = ts.transpileModule(text, {
      fileName: name, reportDiagnostics: true, transformers: { before: [guard(ts)] },
      compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true, allowJs: true },
    });
    const d = (r.diagnostics || []).filter((x) => x.category === ts.DiagnosticCategory.Error && x.file).sort((a, b) => a.start - b.start)[0];
    if (d) { // первая ошибка файла: остальные обычно её следствие
      errors.push({ file: name, line: d.file.getLineAndCharacterOfPosition(d.start).line + 1, text: explain(d.code, ts.flattenDiagnosticMessageText(d.messageText, ' ')) });
      continue;
    }
    js[name] = r.outputText.replace(/\brequire\("([^"]+)"\)/g, (m, spec) => {
      if (!/^[./]/.test(spec)) return m;
      const hit = resolve(name, spec, names);
      if (hit) { if (!seen.has(hit)) { seen.add(hit); queue.push(hit); } return `require(${JSON.stringify(hit)})`; }
      if (!/\.(png|jpe?g|gif|webp|ico|svg)$/i.test(spec)) {
        const at = text.split('\n').findIndex((l) => l.includes(`"${spec}"`) || l.includes(`'${spec}'`)) + 1;
        errors.push({ file: name, line: at, lost: path.posix.join(path.posix.dirname(name), spec), text: `import ведёт к файлу «${spec}», а его нет: проверьте имя и папку` });
      }
      return '""';
    });
  }
  const pub = Object.fromEntries(names.filter((k) => /^public\/.+\.json$/i.test(k)).map((k) => [k.slice('public'.length), all[k]]));
  return { js, css, public: pub, errors: errors.slice(0, 5) };
}

const lib = new Map();
const text = (f) => { if (!lib.has(f)) lib.set(f, fs.readFileSync(new URL('../../web/app/' + f, import.meta.url), 'utf8')); return lib.get(f); };

// Проверка на сервере, без сохранения: код ученика выполняется в песочнице (engine/sandbox/react-child.js), сценарий и подсчёт те же,
// что в браузере. → { steps, done, total, first, notes, crashed?, empty? }, как у practice.grade.
// crashed — проверка не дошла до конца не по вине кода (сервер занят, мало памяти): это не оценка, нужно запустить ещё раз
export async function gradeReact(lessonId, part, files) {
  const p = await prepare(lessonId, part, files), { spec } = p;
  if (p.errors.length) return broken(p, spec);
  const { C, scripts } = programOf({ files: p, spec });
  const libs = ['react-frame.js', ...spec.libs.map((k) => `vendor/react/${k}.js`)].map((f) => ({ name: f, code: text(f) }));
  const out = await runReact({ title: spec.title, body: spec.body, C, scripts: [...libs, ...scripts] });
  // только явное «дошли до конца»: прерванный процесс не должен засчитать непроверенное
  const late = out.late !== false || out.at !== spec.ops.length, st = { store: {}, logs: [], fails: {}, notes: [], errors: [], ...out.state };
  if (out.loop) st.loop = true;
  const r = verdict(spec, st, out.at || 0, late);
  if (r.first) r.first.file = spec.entry === 'src/main.tsx' ? 'src/App.tsx' : spec.entry;
  return late && !st.loop ? { ...r, crashed: true, notes: ['Проверка не закончилась: код занял слишком много памяти или времени. Запустите её ещё раз.'] } : orLack(r, p);
}
