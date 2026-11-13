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
    try { return JSON.stringify(v); } catch { return String(v); }
  };
  G.console = { log: (...a) => { if (logs.length < 500) logs.push(a.map(show).join(' ')); } };
  G.console.info = G.console.warn = G.console.error = G.console.log;
  G.__logs = logs;

  // ── Таймеры: виртуальное время, хост «прокручивает» их через __tick
  let now = 0, seq = 0;
  const timers = [];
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

  class Event {
    constructor(type, init = {}) { this.type = type; this.bubbles = init.bubbles ?? true; this.defaultPrevented = false; this.target = null; this.currentTarget = null; this.key = init.key; this._stop = false; }
    preventDefault() { this.defaultPrevented = true; }
    stopPropagation() { this._stop = true; }
  }
  G.Event = Event;

  class Element {
    constructor(tag) {
      this.nodeType = 1; this.tagName = String(tag).toUpperCase(); this.localName = String(tag).toLowerCase();
      this.childNodes = []; this.parentNode = null; this._attrs = new Map(); this._ls = {};
      this.style = {}; this._value = null; this.checked = false; this.disabled = false;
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
    setAttribute(n, v) { this._attrs.set(String(n).toLowerCase(), String(v)); if (n === 'value') this._value = null; }
    hasAttribute(n) { return this._attrs.has(n); }
    removeAttribute(n) { this._attrs.delete(n); }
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
    appendChild(n) { if (n.parentNode) n.parentNode.removeChild(n); n.parentNode = this; this.childNodes.push(n); return n; }
    append(...ns) { for (const n of ns) this.appendChild(typeof n === 'string' ? new Text(n) : n); }
    prepend(...ns) { for (const n of ns.reverse()) { const x = typeof n === 'string' ? new Text(n) : n; if (x.parentNode) x.parentNode.removeChild(x); x.parentNode = this; this.childNodes.unshift(x); } }
    insertBefore(n, ref) { if (!ref) return this.appendChild(n); if (n.parentNode) n.parentNode.removeChild(n); n.parentNode = this; this.childNodes.splice(this.childNodes.indexOf(ref), 0, n); return n; }
    removeChild(n) { const i = this.childNodes.indexOf(n); if (i >= 0) this.childNodes.splice(i, 1); n.parentNode = null; return n; }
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
    querySelectorAll(sel) { const groups = splitGroups(sel); return this._all().filter((e) => groups.some((g) => matchChain(e, g, this))); }
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
    getElementsByClassName(c) { return this.querySelectorAll('.' + c); }
    getElementsByTagName(t) { return this.querySelectorAll(t); }
    matches(sel) { return splitGroups(sel).some((g) => matchChain(this, g, null)); }
    closest(sel) { let e = this; while (e && e.nodeType === 1) { if (e.matches(sel)) return e; e = e.parentNode; } return null; }
    contains(n) { while (n) { if (n === this) return true; n = n.parentNode; } return false; }
    addEventListener(type, fn) { (this._ls[type] ||= []).push(fn); }
    removeEventListener(type, fn) { this._ls[type] = (this._ls[type] || []).filter((f) => f !== fn); }
    dispatchEvent(ev) {
      ev.target ||= this;
      let node = this;
      while (node) {
        ev.currentTarget = node;
        for (const fn of [...(node._ls?.[ev.type] || [])]) fn.call(node, ev);
        const prop = node['on' + ev.type];
        if (typeof prop === 'function') prop.call(node, ev);
        if (!ev.bubbles || ev._stop) break;
        node = node.parentNode;
      }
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
    reset() { for (const f of this.querySelectorAll('input, textarea, select')) { f._value = null; f.checked = false; } }
    focus() {}
    get elements() { const named = {}; for (const f of this.querySelectorAll('input, textarea, select, button')) if (f.name) named[f.name] = f; return named; }
  }
  G.HTMLElement = Element;

  // Селекторы: группы через запятую, потомок (пробел) и ребёнок (>), составные tag.class#id[attr="v"]:checked / :disabled / :enabled
  function splitGroups(sel) {
    return String(sel).split(',').map((g) => g.trim()).filter(Boolean).map((g) => {
      const parts = [];
      for (const tok of g.replace(/\s*>\s*/g, ' > ').split(/\s+/)) {
        if (tok === '>') parts.push('>'); else parts.push(compound(tok));
      }
      return parts;
    });
  }
  function compound(tok) {
    const c = { tag: null, id: null, classes: [], attrs: [], checked: false };
    const re = /([a-zA-Z][\w-]*)|#([\w-]+)|\.([\w-]+)|\[([\w-]+)(?:([~^$*]?=)["']?([^"'\]]*)["']?)?\]|:(checked|first-child|last-child|disabled|enabled)/g;
    let m;
    while ((m = re.exec(tok))) {
      if (m[1]) c.tag = m[1].toLowerCase();
      else if (m[2]) c.id = m[2];
      else if (m[3]) c.classes.push(m[3]);
      else if (m[4]) c.attrs.push([m[4].toLowerCase(), m[5], m[6]]);
      else if (m[7] === 'checked') c.checked = true;
      else if (m[7]) c.pseudo = m[7];
    }
    return c;
  }
  function matchOne(e, c) {
    if (c.tag && c.tag !== '*' && e.localName !== c.tag) return false;
    if (c.id && e.id !== c.id) return false;
    if (c.classes.some((k) => !e.classList.contains(k))) return false;
    for (const [n, op, v] of c.attrs) {
      const a = e.getAttribute(n);
      if (a === null) return false;
      if (op === '=' && a !== v) return false;
      if (op === '^=' && !a.startsWith(v)) return false;
      if (op === '$=' && !a.endsWith(v)) return false;
      if (op === '*=' && !a.includes(v)) return false;
      if (op === '~=' && !a.split(/\s+/).includes(v)) return false;
    }
    if (c.checked && !e.checked) return false;
    if (c.pseudo === 'first-child' && e.parentNode?.children[0] !== e) return false;
    if (c.pseudo === 'last-child' && e.parentNode?.children.at(-1) !== e) return false;
    if (c.pseudo === 'disabled' && !(e.disabled || e.hasAttribute('disabled'))) return false;
    if (c.pseudo === 'enabled' && (e.disabled || e.hasAttribute('disabled'))) return false;
    return true;
  }
  function matchChain(e, parts, root) {
    let i = parts.length - 1;
    if (!matchOne(e, parts[i])) return false;
    let node = e;
    i--;
    while (i >= 0) {
      const child = parts[i] === '>';
      if (child) i--;
      const want = parts[i];
      let p = node.parentNode;
      if (child) { if (!p || p === root || p.nodeType !== 1 || !matchOne(p, want)) return false; node = p; }
      else { while (p && p !== root && p.nodeType === 1 && !matchOne(p, want)) p = p.parentNode; if (!p || p === root || p.nodeType !== 1) return false; node = p; }
      i--;
    }
    return true;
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
        if (el.hasAttribute('checked')) el.checked = true;
        if (el.hasAttribute('disabled')) el.disabled = true;
        cur.appendChild(el);
        if (!VOID.has(el.localName) && !m[4]) cur = el;
      } else if (m[5] !== undefined) cur.appendChild(new Text(decode(m[5])));
    }
    const nodes = [...root.childNodes];
    nodes.forEach((n) => { n.parentNode = null; });
    return nodes;
  }

  G.FormData = class FormData {
    constructor(form) { this._e = form ? form.querySelectorAll('[name]').filter((f) => !((f.type === 'checkbox' || f.type === 'radio') && !f.checked)).map((f) => [f.name, f.value]) : []; }
    get(k) { const e = this._e.find(([n]) => n === k); return e ? e[1] : null; }
    has(k) { return this._e.some(([n]) => n === k); }
    entries() { return this._e[Symbol.iterator](); }
    [Symbol.iterator]() { return this._e[Symbol.iterator](); }
  };

  G.__setPage = (html) => {
    const htmlEl = new Element('html');
    const body = new Element('body');
    htmlEl.appendChild(body);
    for (const n of parse(html)) body.appendChild(n);
    G.document = {
      body, documentElement: htmlEl,
      querySelector: (s) => body.querySelector(s), querySelectorAll: (s) => body.querySelectorAll(s),
      getElementById: (id) => body.querySelector('#' + id), getElementsByClassName: (c) => body.querySelectorAll('.' + c),
      createElement: (t) => new Element(t), createTextNode: (t) => new Text(t),
      addEventListener: (t, fn) => { if (t === 'DOMContentLoaded') G.setTimeout(fn, 0); else body.addEventListener(t, fn); },
    };
    G.window = G;
    G.addEventListener = (t, fn) => { if (t === 'load' || t === 'DOMContentLoaded') G.setTimeout(fn, 0); };
    G.alert = (m) => G.console.log('[alert] ' + m);
  };

  // Помощники для критериев (с __, чтобы не столкнуться с именами в коде ученика)
  const need = (s) => { const e = G.document.querySelector(s); if (!e) throw new Error('нет ' + s); return e; };
  G.__$ = (s) => G.document.querySelector(s);
  G.__$$ = (s) => G.document.querySelectorAll(s);
  G.__text = (s) => { const e = G.document.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; };
  G.__click = (s) => need(s).click();
  G.__type = (s, v) => { const e = need(s); e.value = v; e.dispatchEvent(new Event('input')); };
  G.__submit = (s) => need(s).requestSubmit();
  G.__same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  G.__r = {};
  G.__rerr = {};
})();
