// Внутри рамки проверки React (web/app/react-check.js вставляет этот текст в srcdoc). Рамка sandbox без allow-same-origin и без
// сети: у кода ученика нет доступа к сайту, входу и кабинету. Здесь: подмена того, чего у такой рамки нет (адрес, история,
// localStorage, fetch на данные public/), загрузчик модулей ученика, консоль и сценарий действий с проверками страницы.
// Обычный скрипт, не модуль. window.__C кладёт react-check.js: { id, spec, css, public, at, state, live }.
// Тот же файл работает и на сервере: песочница (engine/sandbox/react-child.js) поверх linkedom, страницу изображает engine/sandbox/page.js.
(function () {
  const C = window.__C, S = C.spec, post = window.parent.postMessage.bind(window.parent), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  delete window.__C;
  // то, что переживает «F5»: хранилище, вывод консоли по шагам, неудачи шагов, заметки
  const st = C.state || { store: {}, logs: [], fails: {}, notes: [], errors: [], crashes: 0 };
  st.fails = Object.assign(Object.create(null), st.fails); // свойства, которые код ученика добавил всем объектам, сюда не попадают
  const say = (note) => { if (!st.notes.includes(note)) st.notes.push(note); };
  let cur = [], logTo = [], active = Date.now(), pending = 0;
  const touch = () => { active = Date.now(); };

  // ── бесконечный цикл: сервер вставил __tick() в циклы и функции. Одна задача браузера дольше двух секунд (в песочнице сервера — C.guard) — останавливаем
  let ticks = 0, since = 0;
  const clock = window.__clock || Date.now; // в песочнице Date.now — виртуальное время
  delete window.__clock;
  const bell = new MessageChannel();
  bell.port1.onmessage = () => { since = 0; };
  window.__tick = () => {
    if (++ticks & 127) return;
    const now = clock();
    if (!since) { since = now; bell.port2.postMessage(0); } else if (now - since > (st.loop ? 300 : C.guard || 2000)) { st.loop = true; throw new Error('Бесконечный цикл: код работал без остановки'); }
  };

  // ── адрес и история страницы
  let entries = [{ url: new URL('http://localhost/'), state: null }], at = 0;
  const here = () => entries[at].url;
  const pop = () => window.dispatchEvent(new PopStateEvent('popstate', { state: entries[at].state }));
  const history = {
    get length() { return entries.length; }, get state() { return entries[at].state; }, scrollRestoration: 'auto',
    pushState(s, _, url) { entries = entries.slice(0, at + 1).concat({ url: new URL(url ?? '', here()), state: s }); at++; },
    replaceState(s, _, url) { entries[at] = { url: new URL(url ?? '', here()), state: s }; },
    go(n) { setTimeout(() => { if (n && entries[at + n]) { at += n; pop(); } }); }, back() { history.go(-1); }, forward() { history.go(1); },
  };
  const visit = (url) => { history.pushState(null, '', url); pop(); };
  const location = { assign: visit, replace(url) { history.replaceState(null, '', url); pop(); }, reload() {}, toString: () => here().href, get href() { return here().href; }, set href(url) { visit(url); } };
  for (const k of ['origin', 'protocol', 'host', 'hostname', 'port', 'pathname', 'search', 'hash']) Object.defineProperty(location, k, { get: () => here()[k], enumerable: true });
  window.__win = { document, location, history, addEventListener: window.addEventListener.bind(window), removeEventListener: window.removeEventListener.bind(window) };

  // ── хранилище: у рамки без адреса настоящего нет
  const storage = (data) => new Proxy({
    getItem: (k) => (Object.hasOwn(data, k) ? data[k] : null), setItem: (k, v) => { data[k] = String(v); }, removeItem: (k) => { delete data[k]; },
    clear: () => { for (const k of Object.keys(data)) delete data[k]; }, key: (i) => Object.keys(data)[i] ?? null, get length() { return Object.keys(data).length; },
  }, { get: (t, k) => (k in t ? t[k] : data[k]), set: (t, k, v) => { data[k] = String(v); return true; }, deleteProperty: (t, k) => delete data[k], ownKeys: () => Object.keys(data), getOwnPropertyDescriptor: (t, k) => (Object.hasOwn(data, k) ? { value: data[k], enumerable: true, configurable: true } : undefined) });
  Object.defineProperty(window, 'localStorage', { configurable: true, value: storage(st.store) });
  Object.defineProperty(window, 'sessionStorage', { configurable: true, value: storage({}) });

  // ── fetch: файлы public/ из заготовки, ответ через 30 мс (чтобы «Загрузка…» успела показаться)
  const slow = {};
  window.fetch = async (input, init = {}) => {
    const path = decodeURIComponent(new URL(String(input && input.url ? input.url : input), here()).pathname), signal = init.signal;
    pending++; touch();
    try {
      await sleep(slow[path] ?? 30);
      if (signal && signal.aborted) throw new DOMException('The user aborted a request.', 'AbortError');
      const text = C.public[path];
      return text === undefined ? new Response('Not Found', { status: 404 }) : new Response(text, { status: 200, headers: { 'Content-Type': 'application/json' } });
    } finally { pending--; touch(); }
  };

  // ── консоль: вид значений как в проверке курса (course/scripts/verify.mjs); ошибки и предупреждения React отдельно
  const fmt = (x) => (x === null ? 'null' : x === undefined ? 'undefined' : Array.isArray(x) ? '[' + x.map((v) => (typeof v === 'string' ? '"' + v + '"' : fmt(v))).join(', ') + ']'
    : x instanceof Error ? String(x) : typeof x === 'object' ? (x.nodeType === 1 ? '<' + x.tagName.toLowerCase() + '>' : json(x)) : String(x));
  const json = (x) => { try { return JSON.stringify(x); } catch { return String(x); } };
  const warnings = [], real = { log: console.log, warn: console.warn, error: console.error };
  const log = (...a) => { touch(); if (st.logs.length < 2000) st.logs.push({ s: logTo, t: a.map(fmt).join(' ').slice(0, 500) }); real.log(...a); };
  console.log = console.info = log;
  for (const k of ['warn', 'error']) console[k] = (...a) => { if (warnings.length < 200) warnings.push(a.map(fmt).join(' ').slice(0, 1000)); real[k](...a); };

  // ── фокус: пока идёт сценарий, он «понарошку». Рамка не отбирает курсор у страницы, где ученик печатает, а проверка
  // «курсор в поле» не зависит от того, активно ли окно
  let focused = null;
  if (!C.live) {
    const tell = (el, ...types) => { for (const t of types) el.dispatchEvent(new FocusEvent(t, { bubbles: t.length > 5 })); };
    HTMLElement.prototype.blur = function () { if (focused === this) { focused = null; tell(this, 'blur', 'focusout'); } };
    HTMLElement.prototype.focus = function () { if (focused === this || !this.isConnected || this.disabled) return; if (focused) focused.blur(); focused = this; tell(this, 'focus', 'focusin'); };
    Object.defineProperty(document, 'activeElement', { configurable: true, get: () => (focused && focused.isConnected ? focused : document.body) });
  }

  const problem = (e) => { const t = String((e && e.message) || e); if (!st.errors.includes(t) && st.errors.length < 10) st.errors.push(t); };
  window.addEventListener('error', (e) => problem(e.error || e.message));
  window.addEventListener('unhandledrejection', (e) => problem(e.reason));
  // отправка формы и обычная ссылка перезагрузили бы страницу: рамка так не умеет, поэтому говорим словами
  window.addEventListener('submit', (e) => { if (!e.defaultPrevented) { e.preventDefault(); say('Форма отправилась без e.preventDefault(): в браузере страница перезагрузится, и всё введённое пропадёт.'); } });
  window.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a || e.defaultPrevented) return;
    e.preventDefault();
    const href = a.getAttribute('href');
    if (/^\/(?!\/)/.test(href)) { visit(href); say('Обычная ссылка <a href> перезагружает страницу и теряет состояние: внутри приложения нужен Link или NavLink.'); }
  });

  // ── модули ученика и библиотеки
  const defs = {}, cache = {};
  window.__meta = { env: { MODE: 'production', DEV: false, PROD: true, BASE_URL: '/' }, url: 'http://localhost/' };
  window.__def = (name, fn) => { defs[name] = fn; };
  const load = (name) => {
    if (cache[name]) return cache[name].exports;
    if (/\.css$/i.test(name)) {
      const text = C.css[name] || '', el = document.createElement('style');
      el.textContent = text; document.head.append(el);
      const classes = {};
      for (const m of text.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/\.(-?[_a-z][\w-]*)/gi)) classes[m[1]] = m[1];
      return (cache[name] = { exports: { __esModule: true, default: classes, ...classes } }).exports;
    }
    if (!defs[name]) throw new Error(C.names.includes(name) ? 'Файл ' + name + ' не запустился' : name.startsWith('src/') ? 'Файла ' + name + ' нет или он нигде не подключён через import' : 'Библиотеки «' + name + '» нет в этом уроке');
    const module = (cache[name] = { exports: {} });
    defs[name](load, module, module.exports, location, history);
    return module.exports;
  };

  // ── сравнение: не строже ТЗ. Пробелы, вид тире и кавычек, «×» или «x», большие и маленькие буквы не важны
  const norm = (s) => String(s).toLowerCase().replace(/ё/g, 'е').replace(/[‐-―−]/g, '-').replace(/[«»„“”"'`]/g, '"').replace(/…/g, '...')
    .replace(/[✕✖✗✘❌]/g, '×').replace(/✔/g, '✓').replace(/•/g, '·').replace(/❤/g, '♥') // значки, которых нет на клавиатуре
    .replace(/(^|[^a-zа-я])[×xх](?=[^a-zа-я]|$)/g, '$1x').replace(/[\s\uFE0F]+/g, '');
  let asked = null; // последний поиск списком: btn("…") в сценарии ищет кнопку среди всех
  let look = null; // что искали последним: для слов «не нашли кнопку „+“»
  const near = (test) => (a, b) => { look = '«' + b + '»'; return test(norm(a), norm(b)); };
  const has = (a, b) => a.includes(b);
  // «✓ Только в наличии» и «🛒 В корзину» это те же кнопки: значок рядом с надписью не мешает, лишнее слово или число мешает (02.01)
  const WORD = /[a-wyzа-я0-9]/, alike = (a, b) => a === b || (WORD.test(b) && has(a, b) && !WORD.test(a.replace(b, '')));
  const owner = (o) => (Object.hasOwn(o, 'querySelectorAll') ? o : owner(Object.getPrototypeOf(o))); // в песочнице сервера это не Document.prototype
  for (const P of [owner(document), Element.prototype]) {
    const qs = P.querySelector, qsa = P.querySelectorAll;
    P.querySelector = function (sel) { const el = qs.call(this, sel); if (!el) look = named(sel); return el; };
    P.querySelectorAll = function (sel) { asked = named(sel); return qsa.call(this, sel); };
  }
  const named = (sel) => (typeof sel !== 'string' ? 'этот элемент' : /^[a-z][a-z0-9]*$/.test(sel) ? '<' + sel + '>' : /^\.[\w-]+$/.test(sel) ? 'элемент className="' + sel.slice(1) + '"' : sel === 'title' ? 'заголовок вкладки' : 'элемент ' + sel);
  // в body лежит и код ученика (script): его строки это не текст страницы, иначе «вопрос закрылся» не сошлось бы никогда (React #17)
  const flat = (el) => (el.tagName === 'TITLE' ? document.title : el === document.body ? [...el.children].filter((x) => !/^(SCRIPT|STYLE)$/.test(x.tagName)).map((x) => x.textContent).join(' ') : el.textContent).replace(/\s+/g, ' ').trim();
  const short = (s) => (s.length > 120 ? s.slice(0, 117) + '…' : s) || '(пусто)';
  // :focus — по activeElement: настоящий фокус рамка не берёт
  const all = (sel, root) => (typeof sel !== 'string' ? [sel].filter(Boolean)
    : sel.includes(':focus') ? [document.activeElement].filter((e) => e && e !== document.body && e.matches(sel.replace(':focus', '') || '*')) : [...(root || document).querySelectorAll(sel)].filter((e) => !/^li\b/.test(sel) || !e.closest('nav, header'))); // <li> меню сайта: не строки списка
  const found = (sel) => { const list = all(sel); return list.length ? list.slice(0, 3).map((el) => short(flat(el))).join(' · ') : 'не нашли ' + named(sel); };
  // песочница сервера, в отличие от браузера, не раскладывает background и не приводит цвета к одному виду
  const style = (el, prop) => el.style[prop] || (prop === 'backgroundColor' && el.style.background) || '';
  const paint = (v) => String(v).toLowerCase().replace(/^bold$/, '700').replace(/\s+/g, '').replace(/^#(.)(.)(.)$/, '#$1$1$2$2$3$3').replace(/^rgb\((\d+),(\d+),(\d+)\)$/, (_, ...c) => '#' + c.slice(0, 3).map((n) => Number(n).toString(16).padStart(2, '0')).join(''));
  const snaps = []; // как менялась страница: для того, что видно лишь миг («Загрузка…»)
  const since0 = { mark: 0, act: 0, acted: false };
  // toLocaleString() без языка: как в русском браузере, «2 500», а не «2,500»
  const local = Number.prototype.toLocaleString;
  Number.prototype.toLocaleString = function (l, o) { return local.call(this, l ?? 'ru-RU', o); };
  const verbs = {
    __expect: (sel, text) => { const el = all(sel)[0]; return { ok: !!el && (el.tagName === 'BUTTON' ? alike : Object.is)(norm(flat(el)), norm(text)), want: text, mine: el ? short(flat(el)) : found(sel) }; },
    __first: (sel, text) => { const el = all(sel)[0]; return { ok: !!el && has(norm(flat(el)), norm(text)), want: 'первым: ' + text, mine: el ? short(flat(el)) : found(sel) }; },
    __see: (sel, text) => ({ ok: all(sel).some((el) => has(norm(flat(el)), norm(text))), want: text, mine: found(sel) }),
    __count: (sel, n, text = '', root) => { const c = all(sel, root).filter((el) => has(norm(flat(el)), norm(text))).length; const w = named(sel) + (text ? ' с текстом «' + text + '»' : '') + ': '; return { ok: c === n, want: w + n + ' шт.', mine: w + c + ' шт.' }; },
    __value: (sel, v) => { const el = all(sel)[0]; return { ok: !!el && el.value === v, want: 'в поле: ' + (v || '(пусто)'), mine: el ? 'в поле: ' + (el.value || '(пусто)') : found(sel) }; },
    __style: (sel, prop, v) => { const el = all(sel)[0], x = document.createElement('i'); x.style[prop] = v; const now = el && style(el, prop); return { ok: !!el && paint(now) === paint(style(x, prop)), want: prop + ': ' + v, mine: el ? prop + ': ' + (now || 'не задано') : found(sel) }; },
    __seen: (text, label) => ({ ok: snaps.some((s) => has(s, norm(text))), want: 'ненадолго появляется: ' + (label || text), mine: 'не появлялось' }),
    __nolog: (text) => { const hit = st.logs.slice(since0.acted ? since0.mark : since0.act).some((l) => norm(l.t) === norm(text)); return { ok: !hit, want: 'в консоли нет новой строки «' + text + '»', mine: hit ? text : '' }; },
    __nowarn: (text) => { const hit = warnings.find((w) => w.includes(text)); return { ok: !hit, want: 'в консоли нет предупреждения ' + text, mine: hit ? short(hit.split('\n')[0]) : '' }; },
    __ok: (text, fn) => { let r; try { r = fn(); } catch (e) { return lost(fn, e, text); } return { ok: r === true, want: text, mine: r === true ? '' : short(String(r)) }; },
  };
  const scope = { ...verbs, __slow: (path, ms) => { slow[path] = ms; }, __mod: load, __same: near(alike), __starts: near((a, b) => a.startsWith(b) || (WORD.test(b[0]) && a.replace(/^[^a-zа-я0-9]+/, '').startsWith(b))), __has: near(has) };

  // ── ход проверки
  const root = () => document.getElementById('root'), empty = () => !!root() && !root().firstChild && !S.console;
  const fail = (want, mine) => { for (const n of cur) (st.fails[n] ||= []).push({ want, mine, act: st.acts }); };
  // сценарий нажал на кнопку, которой на странице ещё нет: назвать её, а не показывать английскую ошибку нашей же проверки (02.01)
  const lost = (fn, e, other) => {
    const text = look ? [] : [...String(fn).matchAll(/\b\w+\("([^"]+)"\)/g)].map((m) => m[1]), kind = asked && /undefined|null/.test(e && e.message) ? (asked === '<button>' ? 'кнопка ' : asked === '<a>' ? 'ссылка ' : asked + ' ') : '';
    const what = look && look[0] !== '«' ? look : (kind + (look || (text.length === 1 && kind ? '«' + text[0] + '»' : ''))).trim();
    return { ok: false, want: what ? 'на странице есть ' + what : other, mine: what ? 'не нашли' : String((e && e.message) || e) };
  };
  const failed = () => cur.every((n) => st.fails[n]);
  // страница успокоилась: нет запросов в пути, 30 мс ничего не менялось и не выводилось
  async function settle() { const t0 = Date.now(); do await sleep(20); while (Date.now() - t0 < 1500 && (pending || Date.now() - active < 30)); }
  // ждём, пока станет верно: у медленного телефона всё происходит позже
  async function until(test, ms) { const end = Date.now() + ms; for (;;) { const r = test(); if (r.ok || Date.now() >= end) return r; await sleep(25); } }
  const patience = () => (failed() ? 0 : empty() ? 100 : 700);
  let line = 0; // React #11: весь вывод сразу, шаги идут по порядку
  function lines(n) {
    const want = S.want[n], got = S.console ? st.logs.slice(line) : st.logs.filter((l) => l.s.includes(n)), used = new Set(), missing = [];
    let k = 0, last = -1;
    for (const w of want) { const i = got.findIndex((l, j) => j >= k && norm(l.t) === norm(w)); if (i < 0) missing.push(w); else { used.add(i); k = i + 1; last = i; } }
    return { ok: !missing.length, missing, mine: got.filter((_, i) => !used.has(i)).map((l) => l.t), last };
  }
  const enter = ([, steps, inside = []]) => { cur = steps; logTo = steps.concat(inside); };
  function send(t, i) { post({ mlReact: C.id, t, at: i, state: st }, '*'); }

  window.__go = async (makeOps) => {
    const ops = makeOps(scope, history, location);
    for (let i = C.at - 1; i >= 0; i--) if (ops[i][0] === 's') { enter(ops[i]); break; }
    if (!C.at && ops[0] && ops[0][0] === 's') enter(ops[0]);
    new MutationObserver(() => {
      touch();
      const s = norm(document.body.innerHTML.replace(/<script[\s\S]*?<\/script>/g, '')).slice(0, 20000);
      if (snaps[snaps.length - 1] !== s && snaps.length < 300) snaps.push(s);
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true });
    let broken = false;
    try { load(C.entry); } catch (e) { broken = true; problem(e); }
    // первый показ React идёт отдельной задачей: на занятом или слабом устройстве 20 мс истекают раньше него, и верное решение проверялось по
    // пустой странице («кнопки нет», 02.01.2027). Ждём, пока на странице что-то появится; код не запустился: ждать нечего
    if (!broken) for (let k = 0; k < 25 && empty(); k++) await sleep(20);
    await settle();
    if (C.live) return;
    let shown = !empty();
    for (let i = C.at; i < ops.length; i++) {
      const [kind, x, strict] = ops[i];
      if (!empty()) shown = true;
      if (kind === 's') {
        // приложение упало (React убрал всё со страницы): дальше проверяем на свежей странице, иначе одна ошибка заняла бы все шаги
        if (shown && empty() && st.crashes < 3) { st.crashes++; return send('reload', i); }
        enter(ops[i]); since0.mark = st.logs.length; since0.acted = false;
        send('part', i);
      } else if (kind === 'w') await (x ? sleep(x) : settle());
      else if (kind === 'r') return send('reload', i + 1);
      else if (kind === 'd') {
        look = asked = null; since0.act = st.logs.length; since0.acted = true; st.acts = (st.acts || 0) + 1;
        try { x(); } catch (e) { const r = lost(x, e, 'действие из задания выполняется'); fail(r.want, r.mine); }
        await sleep(0);
      } else if (kind === 'c') {
        const r = await until(() => { asked = null; try { return x(); } catch (e) { return lost(x, e, 'проверка выполняется'); } }, strict ? 0 : patience());
        if (!r.ok) fail(r.want, r.mine);
      } else if (kind === 'l') {
        const r = await until(() => lines(x), st.fails[x] || S.console ? 0 : empty() ? 100 : 700);
        if (r.ok) line += r.last + 1;
        else (st.fails[x] ||= []).push(...r.missing.map((w) => ({ act: st.acts, want: w, mine: r.mine.length ? '' : 'в консоли этой строки нет' })), ...r.mine.slice(0, 4).map((m) => ({ act: st.acts, want: '', mine: m })));
      }
    }
    send('done', ops.length);
  };
})();
