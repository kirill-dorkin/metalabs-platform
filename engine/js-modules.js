// Модули JavaScript (import / export) для песочницы: файлы ученика → один скрипт с маленьким загрузчиком.
// Песочница выполняет один скрипт, а практика JS #21 — несколько файлов. Преобразование простое, по строкам верхнего уровня:
//   import { a, b as c } from "./x.js"  → const { a, b: c } = __req("x.js")     (импорты поднимаются в начало файла, как в ESM)
//   import d from "./x.js"              → const d = __req("x.js").default
//   import * as ns from "./x.js"        → const ns = __req("x.js")             (ключи — по алфавиту, как у модуля)
//   export function f / const a / class C → без export, имя — в экспорт;  export { a, b as c };  export default …
// Каждый файл компилируется отдельно (eval внутри песочницы): синтаксическая ошибка называет свой файл.
import path from 'node:path';
import * as nodeModule from 'node:module';

const P = path.posix;
const ID = '[A-Za-z_$][\\w$]*';

// «export const a = 1, b = 2;» — имена после запятых верхнего уровня
function moreNames(rest) {
  const out = [];
  let depth = 0, q = null;
  for (let i = 0; i < rest.length; i++) {
    const c = rest[i];
    if (q) { if (c === '\\') i++; else if (c === q) q = null; continue; }
    if (c === '"' || c === "'" || c === '`') q = c;
    else if ('([{'.includes(c)) depth++;
    else if (')]}'.includes(c)) depth--;
    else if (!depth && c === ';') break;
    else if (!depth && c === '\n' && !/,\s*$/.test(rest.slice(0, i)) && !/^\s*[,.?:=+*&|]/.test(rest.slice(i))) break;
    else if (!depth && c === ',') { const m = rest.slice(i + 1).match(new RegExp('^\\s*(' + ID + ')\\s*(=|,|;|$)', 'm')); if (m) out.push(m[1]); }
  }
  return out;
}

// вырезанное заменяют пустые строки: номер строки в ошибке — как в файле ученика
const keep = (m) => m.replace(/[^\n]/g, '');
const HEAD = '(async function (__exports, __req) {\n"use strict";\n';
const wrap = (name, code) => HEAD + code + '\n})\n//# sourceURL=' + name;

function transform(src, file, types = []) {
  const imports = [], names = [], aliases = [];
  let def = null;
  const js = /\.m?js$/i.test(file); // в браузере путь пишут полностью: "./utils.js"; у TypeScript расширение добавляет сборщик
  // закомментированный блок с import / export — не код
  let body = String(src).replace(/^[ \t]*\/\*[\s\S]*?\*\//gm, keep);
  const spec = (s) => {
    if (js && !/^(\.{0,2}\/|https?:)/.test(s)) throw new SyntaxError('Путь в import начинается с ./ — «./' + s + '»');
    return JSON.stringify(P.normalize(P.join(P.dirname(file), s)).replace(/^\.\//, ''));
  };
  // import … from "…" (в т. ч. в несколько строк)
  let n = 0;
  body = body.replace(/^[ \t]*import(?=[\s{*])\s*([^"'`;()]+?)\s*\bfrom\s*(["'])(.+?)\2\s*;?/gm, (m, clause, q, from) => {
    // как в браузере: импорт того, что файл не отдаёт (забыли export, опечатка), — ошибка с понятным текстом, а не undefined дальше по коду
    const v = '__i' + (n++);
    const parts = [`const ${v} = await __req(${spec(from)}, ${JSON.stringify(file)});`];
    const need = [];
    let rest = clause.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '').trim();
    const d = rest.match(new RegExp('^(' + ID + ')\\s*(,|$)'));
    if (d) { need.push('default'); parts.push(`const ${d[1]} = ${v}.default;`); rest = rest.slice(d[0].length).trim(); }
    const ns = rest.match(new RegExp('^\\*\\s*as\\s+(' + ID + ')'));
    if (ns) parts.push(`const ${ns[1]} = ${v};`);
    const named = rest.match(/^\{([\s\S]*)\}$/);
    if (named) {
      const items = named[1].split(',').map((x) => x.trim()).filter(Boolean).map((x) => x.split(/\s+as\s+/).map((y) => y.trim()));
      items.forEach(([orig]) => need.push(orig));
      parts.push(`const { ${items.map(([a, b]) => (b ? `${a}: ${b}` : a)).join(', ')} } = ${v};`);
    }
    if (need.length) parts.splice(1, 0, `globalThis.__need(${v}, ${JSON.stringify(need)}, ${spec(from)});`);
    imports.push(parts.join(' '));
    return keep(m);
  });
  // import "./style.css" — стили сборщика (Vite): в проверке не нужны
  body = body.replace(/^[ \t]*import\s*(["'])(.+?)\1\s*;?/gm, (m, q, from) => { if (!/\.(css|scss|svg|png|jpe?g)$/i.test(from)) imports.push(`await __req(${spec(from)}, ${JSON.stringify(file)});`); return keep(m); });
  // export default function name / class Name / выражение
  body = body.replace(new RegExp('^([ \\t]*)export\\s+default\\s+(async\\s+)?(function\\*?|class)\\s+(' + ID + ')', 'gm'), (m, sp, as, kw, name) => { def = name; return sp + (as || '') + kw + ' ' + name; });
  body = body.replace(/^([ \t]*)export\s+default\s+/gm, (m, sp) => { def = '__default'; return sp + 'const __default = '; });
  // export function / const / let / var / class
  body = body.replace(new RegExp('^([ \\t]*)export\\s+((?:async\\s+)?function\\*?|const|let|var|class)\\s+(' + ID + ')', 'gm'), (m, sp, kw, name, at, all) => { names.push(name, ...(/^(const|let|var)$/.test(kw) ? moreNames(all.slice(at + m.length)) : [])); return sp + kw + ' ' + name; });
  // export * from "…"
  body = body.replace(/^[ \t]*export\s*\*\s*from\s*(["'])(.+?)\1\s*;?/gm, (m, q, from) => {
    const v = '__all' + (n++);
    imports.push(`const ${v} = await __req(${spec(from)}, ${JSON.stringify(file)}); for (const k of Object.keys(${v})) if (k !== 'default' && !(k in __exports)) Object.defineProperty(__exports, k, { get: () => ${v}[k], enumerable: true });`);
    return keep(m);
  });
  // export { a, b as c } [from "…"]
  body = body.replace(/^[ \t]*export\s*\{([^}]*)\}\s*(?:from\s+(["'])(.+?)\2)?\s*;?/gm, (m, list, q, from) => {
    for (const x of list.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '').split(',').map((y) => y.trim()).filter(Boolean)) {
      const [local, as] = x.split(/\s+as\s+/).map((y) => y.trim());
      if (from) { const v = '__re' + aliases.length; imports.push(`const ${v} = await __req(${spec(from)}, ${JSON.stringify(file)});`); aliases.push([as || local, `${v}[${JSON.stringify(local)}]`]); }
      else aliases.push([as || local, local]);
    }
    return keep(m);
  });
  const exp = [...names.map((n) => [n, n]), ...aliases, ...(def ? [['default', def]] : [])].filter(([, v]) => !types.includes(v)).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  const getters = exp.map(([k, v]) => `Object.defineProperty(__exports, ${JSON.stringify(k)}, { get: () => ${v}, enumerable: true });`).join(' ');
  return (types.length ? `Object.defineProperty(__exports, '__types', { value: ${JSON.stringify(types)} }); ` : '') + getters + ' ' + imports.join(' ') + '\n' + body;
}

// TypeScript → JavaScript: типы убирает Node (строки остаются на местах). enum и constructor(private …) так не убрать: их переводит
// библиотека typescript, строки сдвигаются, и номер строки ученика находим по её карте (sourceLine, 02.01). Типы не проверяются.
// Ошибка разбора — файл при загрузке бросит её с именем файла.
function compiled(src) {
  const ts = nodeModule.createRequire(import.meta.url)('typescript');
  return ts.transpileModule(String(src), { compilerOptions: { target: 'ESNext', module: 'ESNext', sourceMap: true } });
}
const UNSUPPORTED = 'ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX';
// строка выполненного кода → строка в файле ученика
export function sourceLine(src, name, row) {
  if (!/\.ts$/i.test(name) || !nodeModule.stripTypeScriptTypes) return row;
  try { nodeModule.stripTypeScriptTypes(String(src)); return row; } catch (e) { if (e.code !== UNSUPPORTED) return row; }
  const at = new nodeModule.SourceMap(JSON.parse(compiled(src).sourceMapText)).findEntry(row - 1, 1e6);
  return at.originalLine === undefined ? row : at.originalLine + 1;
}
function fromTs(src, name) {
  if (!nodeModule.stripTypeScriptTypes) return `throw new Error(${JSON.stringify(name + ': TypeScript на сервере недоступен')});`;
  try { return nodeModule.stripTypeScriptTypes(String(src)); }
  catch (e) {
    if (e.code === UNSUPPORTED) return compiled(src).outputText.replace(/\n\/\/# sourceMappingURL=.*\s*$/, '');
    // номер строки — в начале стека («:12»); ошибка бросается с той же строки файла
    const line = Number(String(e.stack).match(/^:(\d+)/)?.[1]) || 1;
    return '\n'.repeat(line - 1) + `throw new SyntaxError(${JSON.stringify(String(e.message || e).split('\n')[0])});`;
  }
}

// Имена interface и type: import { Product } без слова type — верный TypeScript, а в работающем коде такого имени нет (27.12)
const typesOf = (src) => [...String(src).matchAll(new RegExp('^[ \\t]*(?:export\\s+)?(?:declare\\s+)?(?:interface|type)\\s+(' + ID + ')', 'gm'))].map((m) => m[1])
  // одно имя и у типа, и у значения (const Role = {…} as const; type Role = …): значение остаётся
  .filter((n) => !new RegExp('^[ \\t]*(?:export\\s+)?(?:default\\s+)?(?:const|let|var|class|function|enum)\\s+' + n.replace(/\$/g, '\\$&') + '(?![\\w$])', 'm').test(String(src)));

function modulesOf(files) {
  const mods = {};
  for (const [name, src] of Object.entries(files)) {
    if (/\.m?js$/i.test(name)) { try { mods[name] = transform(src, name); } catch (e) { mods[name] = `throw new SyntaxError(${JSON.stringify(e.message)});`; } }
    else if (/\.ts$/i.test(name) && !/\.d\.ts$/i.test(name)) mods[name] = transform(fromTs(src, name), name, typesOf(src));
  }
  return mods;
}
// Для номера строки в синтаксической ошибке: те же тексты, что выполняются; LINES — сколько строк добавлено сверху
export const sourcesOf = (files) => Object.entries(modulesOf(files)).map(([name, code]) => ({ name, src: wrap(name, code) }));
export const LINES = 3;

// files: { 'main.js': '…', 'utils.js': '…' } → скрипт для песочницы; entry — главный файл (из <script type="module" src>)
// Импорт без расширения («./cart») ищет cart.ts, cart.js, cart/index.ts — как сборщики TypeScript.
export function bundle(files, entry = 'main.js') {
  const mods = modulesOf(files);
  return `(function () {
  const __src = ${JSON.stringify(Object.fromEntries(Object.entries(mods).map(([n, c]) => [n, wrap(n, c)])))};
  const __cache = {};
  const __has = (n) => Object.prototype.hasOwnProperty.call(__src, n);
  globalThis.__need = (m, names, file) => { for (const k of names) if (!(k in m) && !m.__types?.includes(k)) throw new SyntaxError(k === 'default' ? 'В файле ' + file + ' нет export default — добавьте export default перед функцией' : 'В файле ' + file + ' нет export «' + k + '» — добавьте export перед объявлением или проверьте имя в import'); };
  // модули — async (в них бывает await верхнего уровня: загрузка JSON); главный модуль — globalThis.__main
  const __req = async (asked, from) => {
    // из .js — как браузер: только точное имя файла
    const name = (/\.m?js$/i.test(from || '') ? [asked] : [asked, asked + '.ts', asked + '.js', asked.replace(/\.js$/, '.ts'), asked + '/index.ts', asked + '/index.js']).find(__has);
    if (!name) throw new Error('Не найден файл ' + asked + (from ? ' (import в ' + from + ')' : '') + (/\.m?js$/i.test(from || '') && __has(asked + '.js') ? '. В браузере нужно полное имя: ' + asked + '.js' : ''));
    if (__cache[name]) return __cache[name];
    const __exports = {};
    __cache[name] = __exports;
    let fn;
    try { fn = (0, eval)(__src[name]); }
    catch (e) { throw new Error(name + ': ' + (e && e.name ? e.name + ': ' : '') + (e && e.message || e)); }
    await fn(__exports, __req);
    return __exports;
  };
  globalThis.__main = __req(${JSON.stringify(entry)});
})();
`;
}
