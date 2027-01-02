// Автопроверка Node и Nest без выполнения кода → engine/static-checks.json. Запускается вручную после правки
// teacher/<part>-static.js или ТЗ:  node scripts/export-static.mjs   (свежесть файла сверяет tests/lesson/static-check.test.js)
// Шаги берутся из ТЗ заготовки («── ШАГ N · НАЗВАНИЕ ──»), у каждого должны быть проверки need(…) или skip(n, 'почему').
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { jsSpec } from '../engine/js-check.js';
import { loadParser, runStatic } from '../engine/code-check.js';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TEXT = /\.(tsx?|jsx?|mjs|json|prisma|html|css|md|ya?ml)$|(^|\/)(Dockerfile|\.dockerignore)$/i;

export function readProject(dir) {
  const out = {};
  for (const f of fs.readdirSync(dir, { recursive: true }).map(String).sort()) {
    if (/(^|\/)(node_modules|dist|\.git)\//.test(f) || !fs.statSync(path.join(dir, f)).isFile()) continue;
    out[f.split(path.sep).join('/')] = TEXT.test(f) ? fs.readFileSync(path.join(dir, f), 'utf8') : '';
  }
  return out;
}

// «c.calls("x") && …»: пустой набор в условии считается правдой, нужен .ok
const SETS = new Set(['calls', 'db', 'news', 'arg', 'prop', 'decorated', 'field', 'method', 'tag', 'fn', 'cls', 'withDec', 'having', 'kin', 'type', 'params', 'route', 'own', 'mw', 'dto', 'deep', 'pick', 'page']);
export function forgotOk(src) {
  const sf = ts.createSourceFile('x.js', src, ts.ScriptTarget.Latest, true), bad = [];
  const set = (n) => ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression) && SETS.has(n.expression.name.text);
  const walk = (n) => {
    if (ts.isBinaryExpression(n) && /^(&&|\|\|)$/.test(n.operatorToken.getText()) && (set(n.left) || (n.operatorToken.getText() === '||' && set(n.right)))) bad.push(n.getText());
    if ((ts.isPrefixUnaryExpression(n) && set(n.operand)) || (ts.isConditionalExpression(n) && set(n.condition))) bad.push(n.getText());
    ts.forEachChild(n, walk);
  };
  walk(sf);
  return bad;
}

export async function exportStatic() {
  await loadParser();
  const out = {}, problems = [];
  for (const track of ['node', 'nest', 'plus']) for (const n of fs.readdirSync(path.join(ROOT, 'course', track)).sort()) for (const part of ['joint', 'solo', 'homework']) {
    const dir = path.join(ROOT, 'course', track, n), mdir = path.join(dir, 'materials', part), file = path.join(dir, 'teacher', part + '-static.js');
    if (!fs.existsSync(mdir)) continue;
    const id = track + '/' + n, where = id + ' ' + part;
    if (!fs.existsSync(file)) { problems.push(where + ': нет teacher/' + part + '-static.js'); continue; }
    const check = fs.readFileSync(file, 'utf8');
    for (const x of forgotOk(check)) problems.push(where + ': набор в условии без .ok: ' + x.slice(0, 120));
    const steps = Object.entries(readProject(mdir)).filter(([f, x]) => /\.ts$/.test(f) && !/(^|\/)check\.ts$/.test(f) && x.includes('── ШАГ ')).flatMap(([f, x]) => jsSpec(x).steps.map((s) => ({ ...s, file: f })));
    const run = runStatic({}, check);
    for (const s of steps) if (!!run.steps.get(s.n)?.length === run.skipped.has(s.n)) problems.push(where + ': у шага ' + s.n + ' нужны либо проверки, либо skip');
    for (const k of [...run.steps.keys(), ...run.skipped.keys()]) if (!steps.some((s) => s.n === k)) problems.push(where + ': шага ' + k + ' нет в ТЗ');
    // заготовка: код, на который ссылается работа, а файл не прислали (engine/code-check.js fillIn); own: что правит ученик.
    // Решение учителя добавило в файл только бонус: файл считается готовым
    const base = Object.fromEntries(Object.entries(readProject(mdir)).filter(([f]) => /\.tsx?$/.test(f) && !/(^|\/)(check|TASK)\.ts$/.test(f)));
    const sol = readProject(path.join(dir, 'teacher', part + '-solution'));
    const own = Object.keys(base).filter((f) => { const was = new Set(base[f].split('\n')), add = (sol[f] ?? '').split('\n').find((l) => l.trim() && !was.has(l)); return add && !/БОНУС/.test(add); });
    (out[id] ||= {})[part] = {
      mode: 'static', base, own,
      steps: steps.map(({ n: k, title, what, how, hint, see, act, file: f }) => ({ n: k, title, what, how: [how, act].filter(Boolean).join(' '), hint, see, file: f, checked: !run.skipped.has(k) })),
      check, files: Object.keys(readProject(mdir)).filter((f) => !/(^|\/)\./.test(f)),
    };
  }
  return { out, problems };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { out, problems } = await exportStatic();
  for (const p of problems) console.log('✗ ' + p);
  fs.writeFileSync(path.join(ROOT, 'engine', 'static-checks.json'), JSON.stringify(out, null, 1));
  const all = Object.values(out).flatMap((x) => Object.values(x));
  console.log(`✓ engine/static-checks.json: практик ${all.length}, шагов ${all.reduce((s, t) => s + t.steps.length, 0)}, проверяется ${all.reduce((s, t) => s + t.steps.filter((x) => x.checked).length, 0)}`);
  if (problems.length) process.exit(1);
}
