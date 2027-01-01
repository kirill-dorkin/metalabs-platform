// Учебное окружение внутри песочницы. Выполняется В КОНТЕКСТЕ кода ученика, поэтому здесь нет ни одного
// объекта сервера: консоль, таймеры, fetch, localStorage и маленький DOM созданы прямо тут.
// Хост общается с контекстом только строками и числами (JSON).
(function () {
  const G = globalThis;
  const logs = [];
  // как консоль браузера: строки без кавычек, undefined и функции — словом, объекты — JSON
  const show = (v) => {
    if (typeof v === 'string') return v;
    if (v === undefined || typeof v === 'function' || typeof v === 'symbol' || typeof v === 'bigint') return String(v);
    if (typeof v === 'number' || typeof v === 'boolean' || v === null) return String(v);
    if (v && typeof v.then === 'function') return 'Promise {<pending>}';
    return v.nodeType === 1 ? tag(v) : G.__json(v);
  };
  // объект строкой: элемент страницы внутри него показан тегом (элемент ссылается на родителя и детей, JSON на нём падает)
  const tag = (el) => '<' + el.localName + '>';
  G.__json = (v) => { try { return JSON.stringify(v, (k, x) => (x instanceof NodeList ? [...x] : x && x.nodeType === 1 ? tag(x) : x)); } catch { return String(v); } };
  G.console = { log: (...a) => { if (logs.length < 500) logs.push(a.map(show).join(' ')); } };
  G.console.info = G.console.warn = G.console.error = G.console.log;
  G.__logs = logs;
  // остальные методы консоли: печатают как log (или ничего): ученик вправе ими пользоваться, проверка смотрит строки log
  for (const n of ['table', 'dir', 'debug', 'group', 'groupCollapsed']) G.console[n] = (...a) => G.console.log(...a);
  for (const n of ['clear', 'groupEnd', 'time', 'timeEnd', 'timeLog', 'count', 'assert', 'trace']) G.console[n] = () => {};
  // ошибка внутри обработчика или таймера не останавливает остальное, как в браузере: первая уходит в ответ проверки
  G.__errs = [];
  // место ошибки в файле ученика: «\n@script.js:12» в конце (проверка практики просит его: __lines)
  G.__errText = (e) => {
    const at = G.__lines && String(e && e.stack).match(/([\w./-]+\.(?:m?js|ts)):(\d+):\d+/);
    return ((e && e.name ? e.name + ': ' : '') + String((e && e.message) || e)).slice(0, 300) + (at ? '\n@' + at[1] + ':' + at[2] : '');
  };
  const fail = (e) => { G.__errs.push(G.__errText(e)); };
  G.alert = (m) => G.console.log('[alert] ' + m);
  G.confirm = () => true;
  G.prompt = () => null;
  G.structuredClone = (v) => {
    if (typeof v === 'function') throw new Error('function could not be cloned');
    if (!v || typeof v !== 'object') return v;
    if (v instanceof Date) return new Date(v);
    if (v instanceof Map) return new Map([...v].map(([k, x]) => [k, G.structuredClone(x)]));
    if (v instanceof Set) return new Set([...v].map((x) => G.structuredClone(x)));
    return Array.isArray(v) ? v.map((x) => G.structuredClone(x)) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, G.structuredClone(x)]));
  };
  G.crypto ??= { randomUUID: () => '00000000-0000-4000-8000-' + String(++uid).padStart(12, '0') };
  let uid = 0;

  // ── Таймеры: виртуальное время, хост «прокручивает» их через __tick
  let now = 0, seq = 0;
  const timers = [];
  // время идёт вместе с виртуальными таймерами, и два вызова подряд не дают одно число: id: Date.now() у учеников встречается часто
  const t0 = Date.now();
  let asked = 0;
  Date.now = () => t0 + now + asked++;
  G.setTimeout = (fn, ms = 0, ...args) => { const id = ++seq; timers.push({ id, at: now + Math.max(0, Number(ms) || 0), fn, args }); return id; };
  G.setInterval = (fn, ms = 0, ...args) => { const id = ++seq; timers.push({ id, at: now + Math.max(1, Number(ms) || 1), fn, args, every: Math.max(1, Number(ms) || 1) }); return id; };
  G.clearTimeout = G.clearInterval = (id) => { const i = timers.findIndex((t) => t.id === id); if (i >= 0) timers.splice(i, 1); };
  let fired = 0;
  G.__tick = () => {
    if (!timers.length || fired > 2000) return false;
    timers.sort((a, b) => a.at - b.at || a.id - b.id);
    const t = timers.shift();
    now = t.at;
    fired++;
    if (t.every) timers.push({ ...t, at: now + t.every });
    if (typeof t.fn === 'function') t.fn(...t.args);
    return true;
  };

  // ── localStorage
  const store = new Map();
  G.localStorage = {
    getItem: (k) => (store.has(String(k)) ? store.get(String(k)) : null),
    setItem: (k, v) => { store.set(String(k), String(v)); },
    removeItem: (k) => { store.delete(String(k)); },
    clear: () => store.clear(),
    get length() { return store.size; },
  };

  // ── fetch: ответы задаёт задание (__setFetch), сети нет
  let routes = {};
  G.__setFetch = (json) => { routes = JSON.parse(json); };
  G.__fetched = [];
  G.fetch = (url, opts = {}) => {
    const u = String(url);
    G.__fetched.push({ url: u, method: (opts.method || 'GET').toUpperCase(), body: opts.body ?? null });
    const hit = Object.keys(routes).find((k) => u === k || u.endsWith(k));
    const body = hit ? routes[hit] : undefined;
    const status = hit ? (body && body.__status) || 200 : 404;
    const data = body && body.__status ? body.data : body;
    return Promise.resolve({
      ok: status >= 200 && status < 300, status,
      json: () => Promise.resolve(JSON.parse(JSON.stringify(data ?? { error: 'Not found' }))),
      text: () => Promise.resolve(JSON.stringify(data ?? '')),
    });
  };

  // ── Маленький DOM: дерево, селекторы, события, формы
  const VOID = new Set(['br', 'hr', 'img', 'input', 'meta', 'link', 'source']);
  const kebab = (s) => s.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase());
  const decode = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
  const encode = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  class Text {
    constructor(t) { this.nodeType = 3; this.data = String(t); this.parentNode = null; }
    get textContent() { return this.data; }
    set textContent(v) { this.data = String(v); }
    remove() { if (this.parentNode) this.parentNode.removeChild(this); }
  }

  const codeOf = (k) => (k === undefined ? undefined : k === ' ' ? 'Space' : /^[a-z]$/i.test(k) ? 'Key' + k.toUpperCase() : /^\d$/.test(k) ? 'Digit' + k : k);
  class Event {
    constructor(type, init = {}) { this.type = type; this.bubbles = init.bubbles ?? true; this.defaultPrevented = false; this.target = null; this.currentTarget = null; this.key = init.key; this.code = init.code ?? codeOf(init.key); this.keyCode = this.which = init.keyCode ?? ({ Enter: 13, Escape: 27, ' ': 32 }[init.key] || 0); this._stop = false; }
    preventDefault() { this.defaultPrevented = true; }
    stopPropagation() { this._stop = true; }
    stopImmediatePropagation() { this._stop = this._now = true; }
  }
  G.Event = Event;
  G.CustomEvent = class CustomEvent extends Event { constructor(t, o = {}) { super(t, { bubbles: false, ...o }); this.detail = o.detail ?? null; } };
  // список узлов, как в браузере: есть forEach и [i], но нет map и filter — их берут через [...список]
  class NodeList {
    constructor(list) { list.forEach((e, i) => { this[i] = e; }); Object.defineProperty(this, 'length', { value: list.length }); }
    item(i) { return this[i] ?? null; }
    forEach(fn, self) { [...this].forEach((e, i) => fn.call(self, e, i, this)); }
    *[Symbol.iterator]() { for (let i = 0; i < this.length; i++) yield this[i]; }
    entries() { return [...this].entries(); }
    keys() { return [...this].keys(); }
    values() { return this[Symbol.iterator](); }
  }
  G.NodeList = NodeList;

  const camel = (k) => (String(k).startsWith('--') ? String(k) : String(k).replace(/-([a-z])/g, (m, c) => c.toUpperCase()));
  const makeStyle = () => Object.defineProperties({}, {
    setProperty: { value(k, v) { this[camel(k)] = String(v); } },
    getPropertyValue: { value(k) { return this[camel(k)] ?? ''; } },
    removeProperty: { value(k) { delete this[camel(k)]; } },
  });
  // обработчики узла по очереди: ошибка в одном не мешает другим
  const fire = (node, ev) => {
    for (const x of [...(node._ls?.[ev.type] || [])]) {
      if (ev._now) return;
      if (x.once) node._ls[ev.type] = node._ls[ev.type].filter((y) => y !== x);
      try { if (typeof x.fn === 'function') x.fn.call(node, ev); else x.fn.handleEvent(ev); } catch (e) { fail(e); }
    }
    const prop = node === G.__win ? G['on' + ev.type] : node['on' + ev.type];
    if (typeof prop === 'function') { try { if (prop.call(node, ev) === false) ev.preventDefault(); } catch (e) { fail(e); } }
  };
  const nodeOf = (n) => (n && n.nodeType ? n : new Text(n)); // append(число) — как текст
  const spread = (ns) => ns.flatMap((n) => { const x = nodeOf(n); return x.nodeType === 11 ? [...x.childNodes] : [x]; });

  // поле формы прямо по имени: form.address.value, form.title.value (27.12). Имена, которые есть у любого узла, не трогаем, кроме title и name
  const formField = (k) => {
    const P = Element.prototype, was = Object.getOwnPropertyDescriptor(P, k);
    if (!k || was?.get?._form || (k in P && k !== 'title' && k !== 'name')) return;
    const get = function () { const f = this.localName === 'form' ? this._qsa('input, textarea, select, button').find((x) => x.getAttribute('name') === k || x.getAttribute('id') === k) : null; return f ? this.elements[k] : was?.get?.call(this); };
    get._form = true;
    Object.defineProperty(P, k, { configurable: true, get, set(v) { if (was?.set) was.set.call(this, v); else if (!was) Object.defineProperty(this, k, { configurable: true, writable: true, enumerable: true, value: v }); } });
  };
  class Element {
    constructor(tag) {
      this.nodeType = 1; this.tagName = String(tag).toUpperCase(); this.localName = String(tag).toLowerCase();
      this.childNodes = []; this.parentNode = null; this._attrs = new Map(); this._ls = {};
      this.style = makeStyle(); this._value = null; this.checked = false;
      const el = this;
      this.classList = {
        add: (...c) => { const s = el._classes(); c.forEach((x) => s.add(x)); el._setClasses(s); },
        remove: (...c) => { const s = el._classes(); c.forEach((x) => s.delete(x)); el._setClasses(s); },
        toggle: (c, force) => { const s = el._classes(); const on = force === undefined ? !s.has(c) : !!force; if (on) s.add(c); else s.delete(c); el._setClasses(s); return on; },
        contains: (c) => el._classes().has(c),
        get length() { return el._classes().size; },
      };
      this.dataset = new Proxy({}, {
        get: (t, k) => el.getAttribute('data-' + kebab(String(k))) ?? undefined,
        set: (t, k, v) => { el.setAttribute('data-' + kebab(String(k)), v); return true; },
        has: (t, k) => el.hasAttribute('data-' + kebab(String(k))),
      });
    }
    _classes() { return new Set((this.getAttribute('class') || '').split(/\s+/).filter(Boolean)); }
    _setClasses(s) { this.setAttribute('class', [...s].join(' ')); }
    get id() { return this.getAttribute('id') || ''; }
    set id(v) { this.setAttribute('id', v); }
    get className() { return this.getAttribute('class') || ''; }
    set className(v) { this.setAttribute('class', v); }
    getAttribute(n) { return this._attrs.has(n) ? this._attrs.get(n) : null; }
    setAttribute(n, v) { this._attrs.set(String(n).toLowerCase(), String(v)); if (n === 'value') this._value = null; if (n === 'checked') this.checked = true; if ((n === 'name' || n === 'id') && /^(input|textarea|select|button)$/.test(this.localName)) formField(String(v)); }
    hasAttribute(n) { return this._attrs.has(n); }
    removeAttribute(n) { this._attrs.delete(n); if (n === 'checked') this.checked = false; }
    toggleAttribute(n, force) { const on = force === undefined ? !this.hasAttribute(n) : !!force; if (on) this.setAttribute(n, ''); else this.removeAttribute(n); return on; }
    getAttributeNames() { return [...this._attrs.keys()]; }
    get disabled() { return this.hasAttribute('disabled'); }
    set disabled(v) { this.toggleAttribute('disabled', !!v); }
    get valueAsNumber() { return this.value === '' ? NaN : Number(this.value); }
    get value() { return this._value ?? this.getAttribute('value') ?? (this.localName === 'select' ? (this.querySelector('option[selected]') || this.querySelector('option'))?.value ?? '' : this.localName === 'option' ? this.textContent : this.localName === 'textarea' ? this.textContent : ''); }
    set value(v) { this._value = String(v); }
    get href() { return this.getAttribute('href') || ''; }
    set href(v) { this.setAttribute('href', v); }
    get src() { return this.getAttribute('src') || ''; }
    set src(v) { this.setAttribute('src', v); }
    get alt() { return this.getAttribute('alt') || ''; }
    set alt(v) { this.setAttribute('alt', v); }
    get type() { return this.getAttribute('type') || (this.localName === 'button' ? 'submit' : 'text'); }
    set type(v) { this.setAttribute('type', v); }
    get name() { return this.getAttribute('name') || ''; }
    get hidden() { return this.hasAttribute('hidden'); }
    set hidden(v) { if (v) this.setAttribute('hidden', ''); else this.removeAttribute('hidden'); }
    get children() { return this.childNodes.filter((n) => n.nodeType === 1); }
    get childElementCount() { return this.children.length; }
    get firstChild() { return this.childNodes[0] || null; }
    get lastChild() { return this.childNodes[this.childNodes.length - 1] || null; }
    hasChildNodes() { return this.childNodes.length > 0; }
    _near(list, d) { return list ? list[list.indexOf(this) + d] || null : null; }
    get nextElementSibling() { return this._near(this.parentNode?.children, 1); }
    get previousElementSibling() { return this._near(this.parentNode?.children, -1); }
    get nextSibling() { return this._near(this.parentNode?.childNodes, 1); }
    get previousSibling() { return this._near(this.parentNode?.childNodes, -1); }
    get isConnected() { let n = this; while (n.parentNode) n = n.parentNode; return n === G.document?.documentElement; }
    cloneNode(deep) {
      const c = new Element(this.localName);
      for (const [k, v] of this._attrs) c.setAttribute(k, v);
      Object.assign(c.style, this.style);
      if (deep) for (const n of this.childNodes) c.appendChild(n.nodeType === 3 ? new Text(n.data) : n.cloneNode(true));
      return c;
    }
    get firstElementChild() { return this.children[0] || null; }
    get lastElementChild() { const c = this.children; return c[c.length - 1] || null; }
    get parentElement() { return this.parentNode && this.parentNode.nodeType === 1 ? this.parentNode : null; }
    get textContent() { return this.childNodes.map((n) => n.textContent).join(''); }
    set textContent(v) { this.childNodes.forEach((n) => { n.parentNode = null; }); this.childNodes = []; if (String(v) !== '') this.appendChild(new Text(v)); }
    get innerText() { return this.textContent; }
    set innerText(v) { this.textContent = v; }
    get innerHTML() { return this.childNodes.map((n) => (n.nodeType === 3 ? encode(n.data) : n.outerHTML)).join(''); }
    set innerHTML(html) { this.textContent = ''; for (const n of parse(String(html))) this.appendChild(n); }
    get outerHTML() {
      const attrs = [...this._attrs].map(([k, v]) => ` ${k}="${v.replace(/"/g, '&quot;')}"`).join('');
      return VOID.has(this.localName) ? `<${this.localName}${attrs}>` : `<${this.localName}${attrs}>${this.innerHTML}</${this.localName}>`;
    }
    appendChild(n) { if (n.nodeType === 11) { spread([n]).forEach((x) => this.appendChild(x)); return n; } if (n.parentNode) n.parentNode.removeChild(n); n.parentNode = this; this.childNodes.push(n); return n; }
    append(...ns) { for (const n of spread(ns)) this.appendChild(n); }
    prepend(...ns) { for (const x of spread(ns).reverse()) { if (x.parentNode) x.parentNode.removeChild(x); x.parentNode = this; this.childNodes.unshift(x); } }
    insertBefore(n, ref) { if (!ref) return this.appendChild(n); if (n.nodeType === 11) { spread([n]).forEach((x) => this.insertBefore(x, ref)); return n; } if (n.parentNode) n.parentNode.removeChild(n); n.parentNode = this; this.childNodes.splice(this.childNodes.indexOf(ref), 0, n); return n; }
    removeChild(n) { const i = this.childNodes.indexOf(n); if (i >= 0) this.childNodes.splice(i, 1); n.parentNode = null; return n; }
    replaceChild(n, old) { this.insertBefore(n, old); return this.removeChild(old); }
    before(...ns) { for (const x of spread(ns)) this.parentNode?.insertBefore(x, this); }
    after(...ns) { const next = this.nextSibling; for (const x of spread(ns)) this.parentNode?.insertBefore(x, next); }
    replaceWith(...ns) { this.before(...ns); this.remove(); }
    insertAdjacentElement(pos, el) { ({ beforebegin: () => this.before(el), afterbegin: () => this.prepend(el), beforeend: () => this.append(el), afterend: () => this.after(el) })[pos](); return el; }
    insertAdjacentText(pos, t) { this.insertAdjacentElement(pos, new Text(t)); }
    replaceChildren(...ns) { this.textContent = ''; this.append(...ns); }
    remove() { if (this.parentNode) this.parentNode.removeChild(this); }
    insertAdjacentHTML(pos, html) {
      const nodes = parse(String(html));
      if (pos === 'beforeend') nodes.forEach((n) => this.appendChild(n));
      else if (pos === 'afterbegin') this.prepend(...nodes);
      else if (this.parentNode && pos === 'beforebegin') nodes.forEach((n) => this.parentNode.insertBefore(n, this));
      else if (this.parentNode && pos === 'afterend') { const next = this.parentNode.childNodes[this.parentNode.childNodes.indexOf(this) + 1]; nodes.forEach((n) => this.parentNode.insertBefore(n, next)); }
    }
    _all() { const out = []; const walk = (e) => { for (const c of e.children) { out.push(c); walk(c); } }; walk(this); return out; }
    _qsa(sel) { const groups = splitGroups(sel); return this._all().filter((e) => groups.some((g) => matchChain(e, g, this))); }
    querySelectorAll(sel) { return new NodeList(this._qsa(sel)); }
    querySelector(sel) { return this._qsa(sel)[0] || null; }
    getElementsByClassName(c) { return this.querySelectorAll('.' + c); }
    getElementsByTagName(t) { return this.querySelectorAll(t); }
    matches(sel) { return splitGroups(sel).some((g) => matchChain(this, g, null)); }
    closest(sel) { let e = this; while (e && e.nodeType === 1) { if (e.matches(sel)) return e; e = e.parentNode; } return null; }
    contains(n) { while (n) { if (n === this) return true; n = n.parentNode; } return false; }
    addEventListener(type, fn, opts) { const l = (this._ls[type] ||= []); if (fn && !l.some((x) => x.fn === fn)) l.push({ fn, once: !!opts?.once }); }
    removeEventListener(type, fn) { this._ls[type] = (this._ls[type] || []).filter((x) => x.fn !== fn); }
    dispatchEvent(ev) {
      ev.target ||= this;
      let node = this;
      while (node) {
        ev.currentTarget = node;
        fire(node, ev);
        if (!ev.bubbles || ev._stop) break;
        // после <html> событие доходит до document и window
        node = node === G.document ? G.__win : node.parentNode || (node === G.document?.documentElement ? G.document : null);
      }
      // форму слушают, а preventDefault нет: в браузере страница бы перезагрузилась
      if (ev.type === 'submit' && !ev.defaultPrevented && this.localName === 'form' && (this._ls.submit?.length || typeof this.onsubmit === 'function')) G.__reloaded = true;
      return !ev.defaultPrevented;
    }
    click() {
      if (this.disabled) return;
      if (this.localName === 'input' && (this.type === 'checkbox' || this.type === 'radio')) this.checked = this.type === 'radio' ? true : !this.checked;
      const ok = this.dispatchEvent(new Event('click'));
      const form = this.closest('form');
      if (ok && form && (this.localName === 'button' && this.type === 'submit' || this.localName === 'input' && this.type === 'submit')) form.requestSubmit();
    }
    requestSubmit() { this.dispatchEvent(new Event('submit')); }
    reset() { for (const f of this._qsa('input, textarea, select')) { f._value = null; f.checked = f.hasAttribute('checked'); } }
    get options() { return this.localName === 'select' ? this._qsa('option') : undefined; }
    get selectedIndex() { return this.localName === 'select' ? this._qsa('option').findIndex((o) => o.value === this.value) : undefined; }
    set selectedIndex(i) { const o = this._qsa('option')[i]; if (o) this.value = o.value; }
    focus() {}
    blur() {}
    get elements() {
      const list = this._qsa('input, textarea, select, button'), named = new NodeList(list);
      for (const f of list) for (const k of [f.name, f.id]) if (k && !(k in named)) {
        const same = list.filter((x) => x.name === k && x.type === 'radio');
        named[k] = same.length > 1 ? Object.defineProperty(new NodeList(same), 'value', { get: () => same.find((x) => x.checked)?.value ?? '' }) : f;
      }
      return named;
    }
  }
  G.HTMLElement = G.Element = G.Node = Element;
  // e.target instanceof HTMLInputElement — по тегу
  for (const [name, tags] of Object.entries({ Input: 'input', Button: 'button', Form: 'form', Select: 'select', TextArea: 'textarea', Image: 'img', Anchor: 'a', Div: 'div', LI: 'li', UList: 'ul', Paragraph: 'p' })) {
    G['HTML' + name + 'Element'] = class { static [Symbol.hasInstance](e) { return e instanceof Element && e.localName === tags; } };
  }

  // Селекторы по правилам браузера: составные, потомок, > + ~, атрибуты, :not() и :nth-child().
  // Непонятное — ошибка, как в браузере: раньше «li:not(.done)» читалось как «.done», а :nth-child(2) пропускалось (27.12)
  const NAME = '-{0,2}(?:[A-Za-z_\\u0080-\\uffff]|\\\\.)(?:[\\w\\u0080-\\uffff-]|\\\\.)*';
  const COMB = /\s*([>+~])\s*|\s+/y;
  const SIMPLE = new RegExp(`(\\*|${NAME})|#(${NAME})|\\.(${NAME})|\\[\\s*(${NAME})\\s*(?:([~^$*|]?=)\\s*(?:"([^"]*)"|'([^']*)'|([^\\]\\s]+))\\s*)?\\]|:([a-z-]+)(?:\\(((?:[^()]|\\([^()]*\\))*)\\))?`, 'y');
  const parsed = new Map();
  function splitGroups(sel) {
    sel = String(sel).trim();
    if (parsed.has(sel)) return parsed.get(sel);
    const bad = () => { const e = new Error(`'${sel}' is not a valid selector`); e.name = 'SyntaxError'; return e; };
    const plain = (x) => x?.replace(/\\(.)/g, '$1');
    const groups = [];
    let i = 0, list = [], comb = null;
    while (true) {
      const c = { comb, tests: [] };
      let m;
      while (SIMPLE.lastIndex = i, (m = SIMPLE.exec(sel))) {
        if (m[1] && c.tests.length) throw bad();
        i = SIMPLE.lastIndex;
        c.tests.push(simple(m.map(plain), m[10], bad));
      }
      if (!c.tests.length) throw bad();
      list.push(c);
      if (i >= sel.length) break;
      const comma = /\s*,\s*/y;
      comma.lastIndex = COMB.lastIndex = i;
      if (comma.test(sel)) { groups.push(list); list = []; comb = null; i = comma.lastIndex; } else if ((m = COMB.exec(sel))) { comb = m[1] || ' '; i = COMB.lastIndex; } else throw bad();
    }
    groups.push(list);
    parsed.set(sel, groups);
    return groups;
  }
  // одна часть селектора → проверка элемента
  function simple([, tag, id, cls, attr, op, q1, q2, bare, pseudo], arg, bad) {
    if (tag) return (e) => tag === '*' || e.localName === tag.toLowerCase();
    if (id) return (e) => e.id === id;
    if (cls) return (e) => e.classList.contains(cls);
    if (attr) {
      const v = q1 ?? q2 ?? bare, name = attr.toLowerCase();
      return (e) => {
        const a = e.getAttribute(name);
        if (a === null) return false;
        return !op || (op === '=' ? a === v : op === '^=' ? !!v && a.startsWith(v) : op === '$=' ? !!v && a.endsWith(v) : op === '*=' ? !!v && a.includes(v) : op === '~=' ? a.split(/\s+/).includes(v) : a === v || a.startsWith(v + '-'));
      };
    }
    const kids = (e) => e.parentNode?.children || [e];
    const same = (e) => [...kids(e)].filter((x) => x.localName === e.localName);
    const nth = (pick) => {
      const t = String(arg ?? '').replace(/\s+/g, '').toLowerCase(), m = t === 'odd' ? [0, 2, 1] : t === 'even' ? [0, 2, 0] : t.match(/^(?:([+-]?\d*)n)?([+-]?\d+)?$/);
      if (!m || !t) throw bad();
      const a = m[1] === undefined ? 0 : m[1] === '' || m[1] === '+' ? 1 : m[1] === '-' ? -1 : Number(m[1]), b = Number(m[2] || 0);
      return (e) => { const d = pick(e) + 1 - b; return a ? d % a === 0 && d / a >= 0 : d === 0; };
    };
    const box = (e) => /^(input|button|select|textarea|option|fieldset)$/.test(e.localName);
    switch (pseudo) {
      case 'not': case 'is': case 'where': { const gs = splitGroups(arg ?? ''), any = (e, root) => gs.some((g) => matchChain(e, g, root)); return pseudo === 'not' ? (e, r) => !any(e, r) : any; }
      case 'checked': return (e) => !!e.checked;
      case 'disabled': return (e) => box(e) && e.hasAttribute('disabled');
      case 'enabled': return (e) => box(e) && !e.hasAttribute('disabled');
      case 'required': return (e) => e.hasAttribute('required');
      case 'first-child': return (e) => kids(e)[0] === e;
      case 'last-child': return (e) => [...kids(e)].at(-1) === e;
      case 'only-child': return (e) => kids(e).length === 1;
      case 'first-of-type': return (e) => same(e)[0] === e;
      case 'last-of-type': return (e) => same(e).at(-1) === e;
      case 'nth-child': return nth((e) => [...kids(e)].indexOf(e));
      case 'nth-last-child': return nth((e) => [...kids(e)].reverse().indexOf(e));
      case 'nth-of-type': return nth((e) => same(e).indexOf(e));
      case 'empty': return (e) => !e.childNodes.length;
      case 'root': return (e) => e === G.document?.documentElement;
      case 'scope': return (e, root) => e === (root || G.document?.documentElement);
      case 'hover': case 'focus': case 'active': case 'focus-visible': case 'focus-within': return () => false;
      default: throw bad();
    }
  }
  function matchChain(e, list, root, i = list.length - 1) {
    if (!e || e.nodeType !== 1 || !list[i].tests.every((t) => t(e, root))) return false;
    if (i === 0) return true;
    const up = (x) => matchChain(x, list, root, i - 1);
    switch (list[i].comb) {
      case '>': return up(e.parentNode);
      case '+': return up(e.previousElementSibling);
      case '~': { for (let p = e.previousElementSibling; p; p = p.previousElementSibling) if (up(p)) return true; return false; }
      default: { for (let p = e.parentNode; p; p = p.parentNode) if (up(p)) return true; return false; }
    }
  }

  // Разбор HTML (учебный): теги с атрибутами, текст, void-теги
  function parse(html) {
    const root = new Element('template');
    let cur = root;
    const re = /<!--[\s\S]*?-->|<\/([a-zA-Z][\w-]*)\s*>|<([a-zA-Z][\w-]*)((?:\s+[^\s=>\/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>|([^<]+)/g;
    let m;
    while ((m = re.exec(html))) {
      if (m[1]) { let p = cur; while (p !== root && p.localName !== m[1].toLowerCase()) p = p.parentNode; if (p !== root) cur = p.parentNode; }
      else if (m[2]) {
        const el = new Element(m[2]);
        const ar = /([^\s=>\/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
        let a;
        while ((a = ar.exec(m[3] || ''))) el.setAttribute(a[1], decode(a[2] ?? a[3] ?? a[4] ?? ''));
        cur.appendChild(el);
        if (!VOID.has(el.localName) && !m[4]) cur = el;
      } else if (m[5] !== undefined) cur.appendChild(new Text(decode(m[5])));
    }
    const nodes = [...root.childNodes];
    nodes.forEach((n) => { n.parentNode = null; });
    return nodes;
  }

  G.FormData = class FormData {
    constructor(form) { this._e = form ? form._qsa('[name]').filter((f) => !((f.type === 'checkbox' || f.type === 'radio') && !f.checked)).map((f) => [f.name, f.value]) : []; }
    get(k) { const e = this._e.find(([n]) => n === k); return e ? e[1] : null; }
    has(k) { return this._e.some(([n]) => n === k); }
    entries() { return this._e[Symbol.iterator](); }
    [Symbol.iterator]() { return this._e[Symbol.iterator](); }
  };

  // Страница «загрузилась»: код ученика выполнен, дальше обработчики DOMContentLoaded и load, потом действия проверки
  let ready = [];
  const onReady = (fn) => { if (typeof fn !== 'function') return; if (ready) ready.push(fn); else G.setTimeout(fn, 0); };
  G.__ready = () => {
    if (!G.document || !ready) return;
    const list = ready;
    ready = null;
    G.document.readyState = 'complete';
    for (const fn of list) { try { fn.call(G.document, new Event('load')); } catch (e) { fail(e); } }
  };

  G.__setPage = (html) => {
    const htmlEl = new Element('html');
    const body = new Element('body');
    htmlEl.appendChild(body);
    for (const n of parse(html)) body.appendChild(n);
    G.document = {
      body, documentElement: htmlEl,
      querySelector: (s) => body.querySelector(s), querySelectorAll: (s) => body.querySelectorAll(s),
      getElementById: (id) => body._all().find((e) => e.id === String(id)) || null, getElementsByClassName: (c) => body.querySelectorAll('.' + c),
      getElementsByTagName: (t) => body.querySelectorAll(t), getElementsByName: (n) => body.querySelectorAll('[name="' + n + '"]'),
      createDocumentFragment: () => { const f = new Element('#document-fragment'); f.nodeType = 11; return f; },
      title: '', readyState: 'loading', nodeType: 9, _ls: {},
      createElement: (t) => new Element(t), createTextNode: (t) => new Text(t),
      addEventListener: (t, fn, o) => { if (t === 'DOMContentLoaded') onReady(fn); else body.addEventListener(t, fn, o); },
    };
    G.window = G;
    G.__win = { _ls: {} };
    ready = [];
    // window.onload = … — то же, что обработчик load; обычное объявление с этим именем остаётся возможным
    Object.defineProperty(G, 'onload', { configurable: true, enumerable: false, get: () => null, set: (fn) => onReady(fn) });
    G.addEventListener = (t, fn, o) => { if (t === 'load' || t === 'DOMContentLoaded') onReady(fn); else Element.prototype.addEventListener.call(G.__win, t, fn, o); };
    G.removeEventListener = (t, fn) => Element.prototype.removeEventListener.call(G.__win, t, fn);
  };

  // Помощники для критериев (с __, чтобы не столкнуться с именами в коде ученика)
  const need = (s) => { const e = G.document.querySelector(s); if (!e) throw new Error('нет ' + s); return e; };
  G.__$ = (s) => G.document.querySelector(s);
  G.__$$ = (s) => G.document.body._qsa(s); // критериям — обычный массив
  G.__text = (s) => { const e = G.document.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; };
  G.__click = (s) => need(s).click();
  G.__type = (s, v) => { const e = need(s); e.value = v; e.dispatchEvent(new Event('input')); };
  G.__submit = (s) => need(s).requestSubmit();
  // порядок полей в объекте не важен: { promo, items } и { items, promo } — одно и то же
  const sorted = (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v);
  G.__same = (a, b) => JSON.stringify(a, sorted) === JSON.stringify(b, sorted);
  // «×» и «—» на клавиатуре нет: x и дефис годятся (то же правило, что graders/plain.js)
  // данные ученика не меняются от его функций; ненаписанная или сломанная функция проверяется своим критерием, здесь не мешает (02.01)
  G.__pure = (data, ...calls) => { const was = JSON.stringify(data); return calls.filter((f) => { try { f(); return true; } catch { return false; } }).length > 0 && JSON.stringify(data) === was; };
  G.__plain = (s) => String(s ?? '').replace(/[—–−]/g, '-').replace(/[×xхХ]/gi, 'x').replace(/\s+/g, ' ').trim();
  G.__r = {};
  G.__rerr = {};
})();
