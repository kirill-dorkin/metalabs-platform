// Автопроверка практики JavaScript (SPEC.md, модуль 12): код ученика (script.js) выполняется в песочнице (engine/sandbox:
// отдельный процесс без доступа к файлам и сети, лимиты памяти и времени), затем «Действия из ТЗ» (teacher/<part>-actions.js —
// клики и ввод на странице), вывод консоли сравнивается со строками «Проверка:» шагов ТЗ.
// Формат вывода — как в course/scripts/verify.mjs (массивы ["a", "b"], элементы <tag>), чтобы совпадать с ТЗ.
import { runSandboxAsync } from './sandbox/index.js';
import { parse } from 'acorn';
import { bundle, sourcesOf, sourceLine, LINES } from './js-modules.js';
import { plain } from './graders/plain.js';

// Консоль как в проверке курса (список элементов как массив, объект с кругом внутри не роняет работу, 02.01) + события, которых нет в учебном DOM песочницы
const SHIM = "(function(){const G=globalThis,L=G.__logs;"
  + "const fmt=(x)=>x===null?'null':x===undefined?'undefined':Array.isArray(x)||x instanceof G.NodeList?'['+[...x].map((v)=>typeof v==='string'?'\"'+v+'\"':fmt(v)).join(', ')+']':(typeof x==='object'&&x&&x.nodeType===1)?'<'+String(x.tagName).toLowerCase()+'>':typeof x==='object'?G.__json(x):String(x);"
  + "const log=(...a)=>{if(L.length<500)L.push(a.map(fmt).join(' '))};G.console.log=G.console.error=G.console.info=G.console.warn=log;"
  + "for(const n of ['KeyboardEvent','MouseEvent','InputEvent','SubmitEvent','FocusEvent'])if(typeof G[n]==='undefined'&&typeof G.Event==='function')G[n]=class extends G.Event{constructor(t,o={}){super(t,o);Object.assign(this,o)}};"
  // el.style.color = "#c2531d" → браузер хранит rgb(194, 83, 29): цвета в style — как в браузере
  + "const __rgb=(v)=>{const m=/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(v).trim());if(!m)return v;let h=m[1];if(h.length===3)h=h.replace(/./g,'$&$&');const n=parseInt(h,16);return 'rgb('+(n>>16)+', '+((n>>8)&255)+', '+(n&255)+')'};"
  + "const __style=(el)=>{if(!el||el.__st||typeof el.style!=='object')return el;const raw=el.style;el.style=new Proxy(raw,{set(t,k,v){t[k]=/color$/i.test(String(k))?__rgb(v):v;return true}});el.__st=1;return el};"
  + "G.__docShim=()=>{const D=G.document;if(D&&D.body){if(!D.dispatchEvent)D.dispatchEvent=(e)=>D.body.dispatchEvent(e);if(!D.removeEventListener)D.removeEventListener=(t,f)=>D.body.removeEventListener&&D.body.removeEventListener(t,f);if(D.createElement&&!D.__ce){const ce=D.createElement.bind(D);D.createElement=(t)=>__style(ce(t));D.__ce=1;}if(D.body&&D.body.querySelectorAll){__style(D.body);for(const e of D.body.querySelectorAll('*'))__style(e);}if(D.createElement){const P=Object.getPrototypeOf(D.createElement('input'));if(P&&!('valueAsNumber' in P))Object.defineProperty(P,'valueAsNumber',{configurable:true,get(){const v=this.value;return v===''||v==null?NaN:Number(v)},set(n){this.value=String(n)}});}}};G.__docShim();"
  + "})();\n";

// Шаги ТЗ из script.js: «// ── ШАГ N · НАЗВАНИЕ ──», «// Что:», «// Как:», «// Подсказка:», «// Действие:», «// Проверка[ через N с]:» (+ строки-продолжения)
const FIELD = /^(Что|Зачем|Как|Проверка|Действие|Действия|Страница|Подсказка|Нельзя|Ответы|Вопрос|Повторяем|ВНИМАНИЕ|Редактор)( через [\d.,]+ с)?:/;
// Строка-продолжение ТЗ → к тексту поля (02.01: списки и код в ТЗ склеивались в одну строку). «Как» это код: строки и отступы как
// в файле. В остальном новая строка, только если автор начал её сам: слово поместилось бы в прошлую (width — ширина комментария)
// или стоит знак списка; обычный перенос по ширине остаётся пробелом. col — где в файле начинается текст поля
export function specLine(text, key, line, prev, col, width) {
  const body = line.replace(/^\s*(\/\/)?\s*/, '').trimEnd();
  if (key === 'how') return text + '\n' + ' '.repeat(Math.max(0, line.indexOf(body) - col)) + body;
  const own = /^(\d[.)]|[□·•])\s/.test(body) || (prev.trimEnd().length + 1 + body.split(/\s/)[0].length <= width && !/^[а-яё(,]/.test(body) && (!/^[#\d]/.test(body) || /[.:;]$/.test(prev.trimEnd())));
  return text + (own ? '\n' : ' ') + body;
}

// Файл заготовки, где ученику оставлены письменные вопросы: { ask: 'script.js' } или {}
export function askOf(files) {
  const f = Object.keys(files).find((x) => /── ВОПРОСЫ \(ответьте/.test(files[x]));
  return f ? { ask: f } : {};
}

export function jsSpec(spec) {
  const steps = [], sync = [], timed = [];
  const lines = String(spec).split('\n');
  let cur = null, key = null, col = 0, width = 0;
  for (let i = 0; i < lines.length; i++) {
    const h = lines[i].match(/^\s*\/\/\s*──\s*ШАГ\s+(\d+)\s*·\s*(.+?)\s*─/);
    if (h) { cur = { n: Number(h[1]), title: h[2].replace(/\s*\(.*\)\s*$/, '').trim(), what: '', how: '', hint: '', see: '', act: '' }; steps.push(cur); key = null; width = 0; for (let j = i + 1; /^\s*\/\/(?!\s*──)/.test(lines[j] || ''); j++) width = Math.max(width, lines[j].trimEnd().length); continue; }
    if (/^\s*\/\/\s*──\s*БОНУС/.test(lines[i])) { cur = null; key = null; continue; } // бонус по желанию: без него шаг 8 тоже полный (27.12)
    if (!cur) continue;
    const m = lines[i].match(/^\s*\/\/\s*Проверка(?: через ([\d.,]+) с)?:\s?(.*)$/);
    if (m) {
      const bucket = [];
      if (m[2].trim()) bucket.push(m[2].trimEnd());
      const start = lines[i].indexOf(':', lines[i].indexOf('Проверка')) + 2;
      while (i + 1 < lines.length) {
        const next = lines[i + 1];
        const mm = next.match(/^(\s*\/\/)(\s+)(\S.*)$/);
        if (!mm || next.indexOf(mm[3]) < start || FIELD.test(mm[3])) break;
        bucket.push(mm[3].trimEnd());
        i++;
      }
      if (m[1] === undefined) sync.push(...bucket.map((t) => ({ step: cur.n, text: t })));
      else bucket.forEach((t) => timed.push([parseFloat(m[1].replace(',', '.')), timed.length, { step: cur.n, text: t }]));
      cur.see = (cur.see ? cur.see + ' · ' : '') + bucket.join(' · ');
      key = null;
      continue;
    }
    const f = lines[i].match(/^\s*\/\/\s*(Что|Как|Подсказка|Действие|Действия):\s?(.*)$/);
    if (f) { key = { 'Что': 'what', 'Как': 'how', 'Подсказка': 'hint', 'Действие': 'act', 'Действия': 'act' }[f[1]]; cur[key] = (cur[key] ? cur[key] + '\n' : '') + f[2].trim(); col = lines[i].indexOf(f[2], lines[i].indexOf(':') + 1); continue; }
    const c = lines[i].match(/^\s*\/\/\s{2,}(\S.*)$/);
    if (key && c && !FIELD.test(c[1])) { cur[key] = specLine(cur[key], key, lines[i], lines[i - 1], col, width); continue; }
    key = null;
  }
  timed.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return { steps, want: sync.concat(timed.map((t) => t[2])) };
}

// Какой console.log напечатал строку (02.01: лишний проход цикла и switch без break проходили как верные). Метим только вызовы в циклах
// и switch вне функций: функцию ученик может вызвать лишний раз сам, а такой цикл выполняется один раз. Метка идёт последним
// аргументом, строки файла не сдвигаются. → { code, sites: [{ loop, counter, sw, at, falls }] }
function markLogs(code) {
  let ast;
  try { ast = parse(code, { ecmaVersion: 'latest' }); } catch { return { code, sites: [] }; }
  const sites = [], cuts = [], ends = (list) => { const x = list.at(-1); return !!x && (x.type === 'BlockStatement' ? ends(x.body) : /^(Break|Continue|Return|Throw)Statement$/.test(x.type)); };
  const walk = (n, env) => {
    if (!n || typeof n.type !== 'string' || /Function|^Class/.test(n.type)) return;
    if (/^(For|While|DoWhile)/.test(n.type)) env = { ...env, loop: n.start + 1, counter: !/^For(Of|In)/.test(n.type) && !/\[|\.length/.test(code.slice(n.start, n.end)) };
    if (n.type === 'SwitchStatement') { walk(n.discriminant, env); n.cases.forEach((c, at) => c.consequent.forEach((x) => walk(x, { ...env, sw: n.start + 1, at, falls: !ends(c.consequent) }))); return; }
    if (n.type === 'CallExpression' && (env.loop || env.sw) && code.slice(n.callee.start, n.callee.end) === 'console.log') {
      const last = n.arguments.at(-1), tail = last ? code.slice(last.end, n.end - 1).replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '') : ',';
      cuts.push([n.end - 1, `${tail.includes(',') ? '' : ','}"\\u0001${sites.length}"`]);
      sites.push(env);
    }
    for (const k in n) { const x = n[k]; if (Array.isArray(x)) x.forEach((y) => walk(y, env)); else if (x && typeof x === 'object') walk(x, env); }
  };
  walk(ast, {});
  for (const [at, text] of cuts.sort((a, b) => b[0] - a[0])) code = code.slice(0, at) + text + code.slice(at);
  return { code, sites };
}

// Лишние строки, по которым видно, что главное в шаге не сделано: → Map { номер шага: { lines: [лишние строки], why } }.
// Только то, что отличимо наверняка: строку напечатал тот же console.log цикла, что и верные строки шага, и в ней undefined или NaN,
// или шаг просит остановить цикл, или цикл идёт по счётчику без массива; либо её напечатал следующий case, потому что в верном нет break.
// Отладочный console.log это другой вызов, он ничего не портит
export function extraLines(want, run, steps) {
  const out = new Map(), { marks = [], logs } = run;
  if (!marks.some(Boolean)) return out;
  const { matched } = match(want, logs), of = new Map(matched.flatMap((j, i) => (j >= 0 ? [[j, want[i].step]] : [])));
  logs.forEach((text, j) => {
    const s = marks[j];
    if (of.has(j) || !s) return;
    let why = '', step;
    const prev = marks[j - 1];
    if (s.sw && prev && prev !== s && of.has(j - 1) && prev.sw === s.sw && prev.at < s.at && prev.falls) { step = of.get(j - 1); why = 'после нужного case код пошёл дальше: проверьте break'; }
    else if (s.loop) {
      const mine = [...of.keys()].filter((k) => marks[k] === s);
      step = mine.length ? of.get(mine.filter((k) => k < j).at(-1) ?? mine[0]) : undefined;
      const t = steps.find((x) => x.n === step) || {}, stop = /\bbreak\b|останов|прекрат/i.test([t.title, t.what, t.how, t.hint].join(' '));
      if (step !== undefined && (stop || s.counter || (/\b(undefined|NaN)\b/.test(text) && !want.some((w) => w.step === step && /undefined|NaN/.test(w.text))))) why = stop ? 'цикл не остановился вовремя' : 'цикл сделал лишний проход: проверьте его начало и условие';
    }
    if (!why) return;
    const x = out.get(step) || { lines: [], why };
    if (x.lines.length < 3) x.lines.push(text);
    out.set(step, x);
  });
  return out;
}

// Запуск: код ученика, потом действия из ТЗ (в своём блоке — их const не спорят с именами ученика)
// task.reload — действия с «── RELOAD ──» (как F5: новая страница, localStorage остаётся): { helpers, chunks }.
// Тогда код ученика и каждая часть действий выполняются через eval по очереди, между частями — новая страница.
export async function runJs(task, code) {
  const code0 = code;
  let src, modules = false, sites = [], sources = [{ name: 'script.js', src: SHIM + String(code || '') }];
  if (code && typeof code === 'object') { sources = sourcesOf(code); code = bundle(code, task.entry || 'main.js'); modules = true; } // модули: несколько файлов
  if (task.reload) {
    const J = JSON.stringify;
    src = SHIM + 'var __perr = null; const __run = (s) => { try { (0, eval)(s); } catch (e) { if (!__perr) __perr = e; } };\n'
      + task.reload.chunks.map((chunk, i) => (i ? `__setPage(${J(task.page || '')}); __docShim();\n` : '') + `__run(${J(String(code || '') + '\n//# sourceURL=script.js')});\n__ready();\n__run(${J(task.reload.helpers + '\n' + chunk)});\n`).join('')
      + 'if (__perr) throw __perr;\n';
  } else if (modules) {
    // действия — после того как главный модуль (с его await) закончил; ошибка внутри — отдельной строкой «\u0000ERR»
    // как в verify.mjs (runTSDom): страница загрузилась → через 300 мс действия; «// ── WAIT [мс] ──» — пауза (без числа 150 мс). Время — виртуальное.
    const J = JSON.stringify;
    let act = String(task.actions || ''), helpers = '';
    const hm = act.match(/^\/\/ ── HELPERS END ──.*$/m);
    if (hm) { helpers = act.slice(0, hm.index); act = act.slice(hm.index + hm[0].length); }
    const parts = act.split(/^\/\/ ── WAIT(?: (\d+))? ──.*$/m);
    let t = 300, timeline = '';
    for (let p = 0; p < parts.length; p += 2) {
      if (parts[p].trim()) timeline += `setTimeout(() => { try { (0, eval)(${J(helpers + '\n' + parts[p])}); } catch (e) { __err(e); } }, ${t});\n`;
      t += Number(parts[p + 1]) || 150;
    }
    src = SHIM + 'const __err = (e) => globalThis.__logs.push("\\u0000ERR " + __errText(e));\n'
      + code + '\n;globalThis.__main.catch(__err);\n' + timeline;
  } else {
    const m = markLogs(String(code || ''));
    sites = m.sites;
    src = SHIM + m.code + '\n;\n__ready();\n{\n' + (task.actions || '') + '\n}\n';
  }
  // страница задания пустая (вывод только в консоль), но в браузере document и window у неё есть (02.01). TypeScript до #6 идёт в Node: там их нет
  const page = task.page || (!modules && /\b(document|window)\b/.test(code) ? '' : null);
  // страница и данные тоже в ключе: у прежнего и нового домашнего номер один, и второе получало вывод первого (02.01)
  const out = await runSandboxAsync({ key: JSON.stringify(['practice:' + task.id, page, task.fetch || null]), lang: 'js', code: src, page, fetch: task.fetch || null, checks: [], maxLogs: 500, sources });
  const marks = [], logs = (out.logs || []).filter((l) => !String(l).startsWith('\u0000ERR ')).map((l, i) => String(l).replace(/ ?\u0001(\d+)$/, (m, k) => { marks[i] = sites[k]; return ''; }));
  const aerr = (out.logs || []).find((l) => String(l).startsWith('\u0000ERR '));
  // «\n@файл:строка» в конце ошибки — место в файле ученика
  const [error, at] = String(out.error || (aerr ? aerr.slice(5) : '')).split('\n@');
  const [file, line] = (out.syntaxAt || at || '').split(':');
  // сверху добавлено: у модуля LINES строк, у обычного файла одна (SHIM); место вне файла ученика (действия проверки) не называем
  const own = modules ? code0[file] : code, ran = line - (modules ? LINES : task.reload && !out.syntaxAt ? 0 : 1);
  const row = modules && own && ran >= 1 ? sourceLine(own, file, ran) : ran;
  return { logs, marks, ...(row >= 1 && own && row <= String(own).split('\n').length ? { at: { file, line: row } } : {}), ...(out.late ? { late: true } : {}), ...(out.reloaded ? { reloaded: true } : {}), ...(out.crashed ? { crashed: true } : {}), error: error || null };
}

// Сопоставить вывод с «Проверкой» (наибольшая общая подпоследовательность): пропущенный шаг не сдвигает остальные.
// → [{ n, ok, missing: [строки «Проверки», которых нет], got: [что вывелось на их месте] }]
// лишний пробел ("Город: ", city), «-» вместо «—», "x" вместо «×» — не ошибка (27.12, graders/plain.js)
// Подпись перед ответом тоже: «Сумма: 1550» вместо «1550», и несколько таких подряд: «Со скидкой: 24», «Осталось: 30» вместо «24 30»
const bare = (g) => plain(String(g).replace(/^[^:=]{1,40}[:=]\s*/, ''));
function match(want, got) {
  const n = want.length, m = got.length, W = want.map((w) => plain(w.text)), S = got.map(plain);
  const L = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = W[i] === S[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const matched = new Array(n).fill(-1);
  for (let i = 0, j = 0; i < n && j < m;) {
    if (W[i] === S[j]) { matched[i] = j; i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++;
  }
  return { matched, count: L[0][0] };
}
export function alignSteps(want, got) {
  got = got.flatMap((l) => String(l).split('\n')).slice(0, 2000); // names.join("\n") одной командой — на экране то же самое
  // и наоборот: console.log(a, b) там, где в «Проверке» две строки
  const known = new Set(want.map((w) => plain(w.text))), runs = new Map();
  for (let i = 0; i < want.length; i++) for (let c = 2; c <= 6 && i + c <= want.length; c++) { const run = want.slice(i, i + c).map((w) => w.text), k = plain(run.join(' ')); if (!runs.has(k)) runs.set(k, run); }
  got = got.flatMap((l) => { const k = plain(l); return (!known.has(k) && runs.get(k)) || [l]; });
  // «вывести A и B» двумя console.log вместо одного (27.12): строки подряд, которые вместе равны строке «Проверки»; берём, если так совпало больше
  const glued = [];
  for (let j = 0; j < got.length; j++) {
    let k = 1;
    for (let c = 2; c <= 6 && j + c <= got.length; c++) { const t = got.slice(j, j + c).join(' '); if (known.has(plain(t))) k = c; }
    glued.push(got.slice(j, j + k).join(' ')); j += k - 1;
  }
  const plainly = match(want, got), other = glued.length < got.length ? match(want, glued) : plainly;
  if (other.count > plainly.count) got = glued;
  const { matched } = other.count > plainly.count ? other : plainly, n = want.length, m = got.length;
  const flat = got.map(plain), answers = got.map(bare);
  want.forEach((w, i) => {
    if (matched[i] >= 0 || w.text.includes(':')) return;
    const next = matched.slice(i + 1).find((x) => x >= 0) ?? m;
    for (let a = Math.max(-1, ...matched.slice(0, i)) + 1; a < next; a++) for (let c = 1; c <= 6 && a + c <= next; c++) if (answers.slice(a, a + c).join(' ') === plain(w.text)) { matched[i] = a + c - 1; return; }
  });
  // шаг пропустили и дописали ниже: на его месте не выведено ничего, а его строки стоят дальше, там, где все соседние шаги сошлись (02.01)
  const after = (i) => matched.slice(i + 1).find((x) => x >= 0) ?? m, moved = new Set();
  let low = 0; // дописанные шаги идут в своём порядке: иначе перепутанные ответы двух шагов сошли бы за верные
  for (const step of new Set(want.map((w) => w.step))) {
    const own = want.flatMap((w, i) => (w.step === step ? [i] : [])), to = own.at(-1);
    if (own.some((i) => matched[i] >= 0) || to - own[0] !== own.length - 1 || after(to) - Math.max(-1, ...matched.slice(0, own[0])) !== 1) continue;
    for (let i = to + 1; i < n && !moved.has(own[0]); i++) {
      if (matched[i] < 0 || (i + 1 < n && matched[i + 1] < 0)) continue;
      for (let j = Math.max(low, matched[i] + 1); j + own.length <= after(i); j++) if (own.every((x, c) => plain(want[x].text) === flat[j + c])) { own.forEach((x) => moved.add(x)); low = j + own.length; break; }
    }
  }
  const byStep = new Map();
  want.forEach((w, i) => {
    const s = byStep.get(w.step) || { n: w.step, ok: true, missing: [], got: [] };
    if (matched[i] < 0 && !moved.has(i)) {
      s.ok = false; s.missing.push(w.text);
      // что вывелось на этом месте: между соседними совпавшими строками
      let a = -1, b = m;
      for (let k = i - 1; k >= 0; k--) if (matched[k] >= 0) { a = matched[k]; break; }
      for (let k = i + 1; k < n; k++) if (matched[k] >= 0) { b = matched[k]; break; }
      for (const g of got.slice(a + 1, b)) if (!s.got.includes(g) && s.got.length < 3) s.got.push(g);
    }
    byStep.set(w.step, s);
  });
  return [...byStep.values()].sort((x, y) => x.n - y.n);
}
