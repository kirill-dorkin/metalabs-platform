// Страница браузера внутри песочницы — для проверки практики React (react-child.js). Выполняется В КОНТЕКСТЕ кода ученика, поэтому
// здесь нет ни одного объекта сервера. Дерево, селекторы и разбор разметки — linkedom (globalThis.__linkedom, react-libs), остальное,
// чего у него нет или что работает не как в браузере, — тут: события с погружением, поля форм, проверка формы, адреса, часы.
// Время виртуальное: пауза в сценарии не ждёт на самом деле, хост вызывает __pump() — по одной задаче за раз.
(function () {
  const G = globalThis, L = G.__linkedom, stringify = JSON.stringify, def = (o, k, v) => Object.defineProperty(o, k, { configurable: true, writable: true, value: v });
  delete G.__linkedom;
  G.window = G.self = G;
  // Оценку ставит эта проверка, без человека: ответ сценария не подменить через прототипы. toJSON видел бы номер ответа и мог бы
  // вернуть «всё сделано», свой push выбросил бы неудачи шагов
  const lock = (o, k, value) => Object.defineProperty(o, k, { value, writable: false, configurable: false });
  for (const C of [Object, Array, String, Number, Boolean]) lock(C.prototype, 'toJSON', undefined);
  lock(Array.prototype, 'push', Array.prototype.push); lock(Array.prototype, 'shift', Array.prototype.shift);

  // ── часы и задачи. Каждая задача сдвигает время хотя бы на 1 мс: иначе перерисовка без конца остановила бы часы
  const RealDate = Date, t0 = RealDate.now();
  let now = 0, seq = 0, tasks = [];
  const out = [];
  const later = (fn, ms, args, every) => { const id = ++seq; tasks.push({ id, at: now + Math.max(0, Number(ms) || 0), fn, args, every }); return id; };
  G.setTimeout = (fn, ms, ...args) => later(fn, ms, args);
  G.setInterval = (fn, ms, ...args) => later(fn, Math.max(1, Number(ms) || 1), args, Math.max(1, Number(ms) || 1));
  G.clearTimeout = G.clearInterval = G.cancelAnimationFrame = (id) => { tasks = tasks.filter((t) => t.id !== id); };
  G.requestAnimationFrame = (fn) => later(() => fn(now), 16);
  G.queueMicrotask = (fn) => { Promise.resolve().then(() => { try { fn(); } catch (e) { G.reportError(e); } }); };
  G.Date = class Date extends RealDate { constructor(...a) { if (a.length) super(...a); else super(t0 + now); } static now() { return t0 + now; } };
  G.__clock = () => RealDate.now(); // настоящее время: для защиты от бесконечного цикла (react-frame.js)
  G.performance = { now: () => now, timeOrigin: t0, mark() {}, measure() {} };
  G.MessageChannel = class { constructor() { const port = () => ({ onmessage: null, close() {}, start() {} }); this.port1 = port(); this.port2 = port(); for (const [a, b] of [[this.port1, this.port2], [this.port2, this.port1]]) a.postMessage = (data) => { later(() => { if (b.onmessage) b.onmessage({ data }); }, 0); }; } };
  // → ответ сценария строкой, true — есть что делать дальше, false — ждать больше нечего
  Object.defineProperty(G, '__pump', { value: () => {
    if (out.length) return out.shift();
    if (!tasks.length) return false;
    let t = tasks[0];
    for (const x of tasks) if (x.at < t.at || (x.at === t.at && x.id < t.id)) t = x;
    now = Math.max(t.at, now + 1);
    if (t.every) t.at = now + t.every; else tasks = tasks.filter((x) => x !== t);
    if (typeof t.fn === 'function') try { t.fn(...t.args || []); } catch (e) { G.reportError(e); }
    return true;
  } });
  Object.defineProperty(G, '__reject', { value: (e) => { G.dispatchEvent(Object.assign(new Event('unhandledrejection'), { reason: e })); } });
  G.parent = G.top = { postMessage: (m) => { out.push(stringify(m)); } };

  // ── события: погружение, всплытие, once, signal; ошибка в обработчике не мешает другим и попадает в window 'error'
  class Event {
    constructor(type, init = {}) {
      Object.assign(this, { bubbles: false, cancelable: false, composed: false, detail: 0 }, init, { type: String(type), defaultPrevented: false, target: null, currentTarget: null, eventPhase: 0, timeStamp: now, isTrusted: false });
    }
    get returnValue() { return !this.defaultPrevented; }
    get cancelBubble() { return !!this._stop; }
    set cancelBubble(v) { if (v) this._stop = true; }
    preventDefault() { if (this.cancelable && !this._passive) this.defaultPrevented = true; }
    stopPropagation() { this._stop = true; }
    stopImmediatePropagation() { this._stop = this._now = true; }
    composedPath() { return this._path || []; }
    getModifierState(k) { return !!{ Control: this.ctrlKey, Shift: this.shiftKey, Alt: this.altKey, Meta: this.metaKey }[k]; }
  }
  Object.assign(Event, { NONE: 0, CAPTURING_PHASE: 1, AT_TARGET: 2, BUBBLING_PHASE: 3 });
  G.Event = Event;
  const KEYS = { ctrlKey: false, shiftKey: false, altKey: false, metaKey: false }, MOUSE = { ...KEYS, button: 0, buttons: 0, clientX: 0, clientY: 0, pageX: 0, pageY: 0, screenX: 0, screenY: 0, relatedTarget: null };
  const kinds = { UIEvent: {}, MouseEvent: MOUSE, PointerEvent: MOUSE, WheelEvent: MOUSE, DragEvent: MOUSE, KeyboardEvent: { ...KEYS, key: '', code: '', keyCode: 0, charCode: 0, repeat: false, isComposing: false }, InputEvent: { data: null, inputType: '' }, FocusEvent: { relatedTarget: null }, SubmitEvent: { submitter: null }, PopStateEvent: { state: null }, HashChangeEvent: {}, StorageEvent: {}, CustomEvent: { detail: null }, ErrorEvent: { message: '', error: null }, PromiseRejectionEvent: {}, MessageEvent: { data: null }, ClipboardEvent: {}, TouchEvent: { ...KEYS }, AnimationEvent: {}, TransitionEvent: {}, CompositionEvent: { data: '' }, BeforeUnloadEvent: {}, CloseEvent: {} };
  for (const [name, extra] of Object.entries(kinds)) G[name] = { [name]: class extends Event { constructor(type, init) { super(type, { ...extra, ...init }); } } }[name];

  const lists = new WeakMap(), of = (t) => { if (!lists.has(t)) lists.set(t, []); return lists.get(t); };
  const listen = {
    addEventListener(type, fn, o) {
      const opt = typeof o === 'object' && o ? o : { capture: !!o }, list = of(this), capture = !!opt.capture;
      if (!fn || (opt.signal && opt.signal.aborted) || list.some((l) => l.type === type && l.fn === fn && l.capture === capture)) return;
      list.push({ type, fn, capture, once: !!opt.once, passive: !!opt.passive });
      if (opt.signal) opt.signal.addEventListener('abort', () => this.removeEventListener(type, fn, capture));
    },
    removeEventListener(type, fn, o) { const capture = !!(typeof o === 'object' && o ? o.capture : o), list = of(this), i = list.findIndex((l) => l.type === type && l.fn === fn && l.capture === capture); if (i >= 0) list.splice(i, 1); },
    dispatchEvent(ev) {
      const path = [this];
      if (this.nodeType) { for (let n = this; (n = n.parentNode);) path.push(n); if (path[path.length - 1] === document && ev.type !== 'load') path.push(G); }
      Object.assign(ev, { target: this, srcElement: this, _path: path, _stop: false, _now: false });
      const undo = ev.type === 'click' ? activation(ev, path) : null;
      if (undo === false) return true; // выключенная кнопка: щелчка нет
      const call = (node, capture) => {
        if (ev._stop) return;
        ev.currentTarget = node; ev.eventPhase = node === this ? 2 : capture ? 1 : 3;
        const run = (fn, ctx) => { try { return typeof fn === 'function' ? fn.call(ctx, ev) : fn.handleEvent(ev); } catch (e) { G.reportError(e); } };
        for (const l of [...of(node)]) {
          if (l.type !== ev.type || l.capture !== capture || ev._now || !of(node).includes(l)) continue;
          if (l.once) of(node).splice(of(node).indexOf(l), 1);
          ev._passive = l.passive; run(l.fn, node); ev._passive = false;
        }
        const on = !capture && (node === G || node === document) && node['on' + ev.type];
        if (typeof on === 'function' && !ev._now && run(on, node) === false) ev.preventDefault();
      };
      for (let i = path.length - 1; i >= 0; i--) call(path[i], true);
      for (let i = 0; i < path.length && (i === 0 || ev.bubbles); i++) call(path[i], false);
      ev.currentTarget = null; ev.eventPhase = 0;
      if (undo) undo(ev.defaultPrevented);
      return !ev.defaultPrevented;
    },
  };
  class EventTarget {}
  for (const [k, fn] of Object.entries(listen)) { def(EventTarget.prototype, k, fn); def(G, k, fn); }
  G.EventTarget = EventTarget;
  let reporting = false;
  G.reportError = (e) => { if (reporting) return; reporting = true; try { G.dispatchEvent(new G.ErrorEvent('error', { error: e, message: String((e && e.message) || e), cancelable: true })); } finally { reporting = false; } };

  // ── документ
  const { document, MutationObserver: Real } = L.parseHTML('<!doctype html><html lang="ru"><head><title></title></head><body></body></html>');
  G.document = document;
  for (const k of Object.getOwnPropertyNames(L)) if (/^(HTML|SVG|Node|Text$|Comment$|Element$|Document|DocumentFragment$|CharacterData$|DOMParser$|Attr$)/.test(k) && typeof L[k] === 'function') G[k] = L[k];
  const up = (o) => Object.getPrototypeOf(o), HTMLProto = L.HTMLElement.prototype, NodeProto = L.Node.prototype;
  for (let p = NodeProto; p && p !== Object.prototype; p = up(p)) for (const [k, fn] of Object.entries(listen)) def(p, k, fn);
  for (const [k, fn] of Object.entries(listen)) def(document, k, fn);
  def(document, 'defaultView', G); def(document, 'hasFocus', () => true); def(document, 'visibilityState', 'visible'); def(document, 'hidden', false); def(document, 'readyState', 'complete'); def(document, 'cookie', '');
  document.oninput = null; // по нему React узнаёт, что событие input есть
  def(document, 'activeElement', document.body);

  // разметка строкой (dangerouslySetInnerHTML): тем же тегам тот же класс
  const html = Object.getOwnPropertyDescriptor(L.Element.prototype, 'innerHTML');
  Object.defineProperty(L.Element.prototype, 'innerHTML', { ...html, set(v) { html.set.call(this, v); for (const el of this.querySelectorAll(Object.keys(P).join())) Object.setPrototypeOf(el, P[el.localName]); } });

  // ── поля форм: значение живёт отдельно от атрибута, как в браузере
  const data = new WeakMap(), st = (el) => { if (!data.has(el)) data.set(el, {}); return data.get(el); };
  const attrs = (proto, ...names) => { for (const k of names) Object.defineProperty(proto, k, { configurable: true, get() { return this.getAttribute(k.toLowerCase()) ?? ''; }, set(v) { this.setAttribute(k.toLowerCase(), v); } }); };
  const flags = (proto, ...names) => { for (const k of names) Object.defineProperty(proto, k, { configurable: true, get() { return this.hasAttribute(k.toLowerCase()); }, set(v) { this.toggleAttribute(k.toLowerCase(), !!v); } }); };
  const prop = (proto, k, get, set) => Object.defineProperty(proto, k, { configurable: true, get, set });
  // свой класс у каждого тега: часть тегов linkedom держит обычным HTMLElement
  const create = document.createElement.bind(document);
  const P = Object.fromEntries(['input', 'textarea', 'select', 'option', 'button', 'form', 'label', 'a', 'fieldset', 'dialog', 'details'].map((t) => { const p = up(create(t)); return [t, p === HTMLProto ? Object.create(HTMLProto) : p]; }));
  def(document, 'createElement', (tag, o) => { const el = create(tag, o); if (Object.hasOwn(P, el.localName)) Object.setPrototypeOf(el, P[el.localName]); return el; });
  const typeOf = (el) => (el.getAttribute('type') || (el.localName === 'button' ? 'submit' : 'text')).toLowerCase();
  const clean = (el, v) => { v = String(v ?? ''); const t = typeOf(el); return t === 'number' || t === 'range' ? (/^\s*$|^-?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(v) ? v.trim() : '') : t === 'date' ? (/^\d{4}-\d\d-\d\d$/.test(v) ? v : '') : v.replace(/[\r\n]/g, ''); };
  prop(P.input, 'value', function () { const s = st(this), t = typeOf(this); if (t === 'checkbox' || t === 'radio') return this.getAttribute('value') ?? 'on'; return clean(this, s.value ?? this.getAttribute('value') ?? ''); }, function (v) { const t = typeOf(this); if (t === 'checkbox' || t === 'radio') this.setAttribute('value', v); else st(this).value = clean(this, v); });
  prop(P.input, 'valueAsNumber', function () { return this.value === '' ? NaN : Number(this.value); }, function (v) { this.value = v; });
  prop(P.input, 'type', function () { return typeOf(this); }, function (v) { this.setAttribute('type', v); });
  prop(P.input, 'defaultValue', function () { return this.getAttribute('value') ?? ''; }, function (v) { this.setAttribute('value', v); });
  prop(P.input, 'checked', function () { return st(this).checked ?? this.hasAttribute('checked'); }, function (v) { check(this, !!v); });
  prop(P.input, 'defaultChecked', function () { return this.hasAttribute('checked'); }, function (v) { this.toggleAttribute('checked', !!v); });
  prop(P.input, 'indeterminate', function () { return !!st(this).mixed; }, function (v) { st(this).mixed = !!v; });
  prop(P.input, 'files', () => []);
  const check = (el, v) => { st(el).checked = v; if (v && typeOf(el) === 'radio' && el.name) for (const r of (el.form || document).querySelectorAll('input[type="radio"]')) if (r !== el && r.name === el.name && r.form === el.form) st(r).checked = false; };
  prop(P.textarea, 'value', function () { return (st(this).value ?? this.textContent).replace(/\r\n?/g, '\n'); }, function (v) { st(this).value = String(v ?? ''); });
  prop(P.textarea, 'defaultValue', function () { return this.textContent; }, function (v) { this.textContent = v; });
  prop(P.textarea, 'type', () => 'textarea');
  prop(P.select, 'type', function () { return this.multiple ? 'select-multiple' : 'select-one'; });
  const options = (el) => [...el.querySelectorAll('option')];
  prop(P.select, 'options', function () { return options(this); });
  prop(P.select, 'selectedOptions', function () {
    const all = options(this), on = all.filter((o) => st(o).selected ?? o.hasAttribute('selected'));
    return this.multiple ? on : on.length ? on.slice(-1) : st(this).none ? [] : all.filter((o) => !o.disabled).slice(0, 1);
  });
  prop(P.select, 'selectedIndex', function () { return options(this).indexOf(this.selectedOptions[0]); }, function (i) { pick(this, options(this)[i]); });
  const pick = (el, opt) => { for (const o of options(el)) st(o).selected = o === opt; st(el).none = !opt; };
  prop(P.select, 'value', function () { return this.selectedOptions[0]?.value ?? ''; }, function (v) { pick(this, options(this).find((o) => o.value === String(v))); });
  prop(P.option, 'value', function () { return this.getAttribute('value') ?? this.text; }, function (v) { this.setAttribute('value', v); });
  prop(P.option, 'text', function () { return this.textContent.replace(/\s+/g, ' ').trim(); }, function (v) { this.textContent = v; });
  prop(P.option, 'selected', function () { const s = this.closest('select'); return s ? s.selectedOptions.includes(this) : !!(st(this).selected ?? this.hasAttribute('selected')); }, function (v) { const s = this.closest('select'); if (v && s && !s.multiple) pick(s, this); else st(this).selected = !!v; });
  prop(P.option, 'defaultSelected', function () { return this.hasAttribute('selected'); }, function (v) { this.toggleAttribute('selected', !!v); });
  prop(P.button, 'type', function () { const t = typeOf(this); return /^(submit|reset|button)$/.test(t) ? t : 'submit'; }, function (v) { this.setAttribute('type', v); });
  prop(P.label, 'htmlFor', function () { return this.getAttribute('for') ?? ''; }, function (v) { this.setAttribute('for', v); });
  prop(P.label, 'control', function () { const id = this.getAttribute('for'); return (id === null ? this.querySelector('input,select,textarea,button') : document.getElementById(id)) || null; });
  prop(P.a, 'href', function () { const h = this.getAttribute('href'); if (h === null) return ''; try { return new URL(h, G.__win ? G.__win.location.href : 'http://localhost/').href; } catch { return h; } }, function (v) { this.setAttribute('href', v); });
  flags(P.select, 'multiple'); flags(P.details, 'open'); flags(P.dialog, 'open'); flags(P.form, 'noValidate');
  attrs(P.form, 'action', 'method', 'name');
  def(P.dialog, 'showModal', function () { this.setAttribute('open', ''); }); def(P.dialog, 'show', function () { this.setAttribute('open', ''); }); def(P.dialog, 'close', function () { this.removeAttribute('open'); this.dispatchEvent(new Event('close')); });
  for (const k of ['input', 'textarea', 'select', 'button']) {
    const p = P[k];
    attrs(p, 'name', 'placeholder', 'min', 'max', 'step', 'pattern', 'autocomplete'); flags(p, 'required', 'readOnly', 'disabled', 'autofocus');
    prop(p, 'form', function () { const id = this.getAttribute('form'); return id ? document.getElementById(id) : this.closest('form'); });
    prop(p, 'labels', function () { return [...document.querySelectorAll('label')].filter((l) => l.control === this); });
    prop(p, 'validationMessage', function () { return st(this).custom || (problemOf(this) ? 'Заполните это поле' : ''); });
    prop(p, 'validity', function () { return { valid: !problemOf(this), valueMissing: problemOf(this) === 'empty' }; });
    prop(p, 'willValidate', () => true);
    def(p, 'setCustomValidity', function (t) { st(this).custom = String(t); });
    def(p, 'checkValidity', function () { if (!problemOf(this)) return true; this.dispatchEvent(new Event('invalid', { cancelable: true })); return false; });
    def(p, 'reportValidity', function () { const ok = this.checkValidity(); if (!ok) this.focus(); return ok; });
    def(p, 'select', function () {}); def(p, 'setSelectionRange', function () {});
    for (const e of ['selectionStart', 'selectionEnd']) prop(p, e, function () { return this.value.length; }, () => {});
  }
  flags(P.option, 'disabled'); flags(P.fieldset, 'disabled');
  // что не пустит отправить форму
  function problemOf(el) {
    const t = typeOf(el), v = el.localName === 'button' ? '' : el.value, num = t === 'number' || t === 'range';
    if (el.localName === 'button' || off(el) || el.readOnly || /^(hidden|submit|reset|button)$/.test(t) && el.localName === 'input') return '';
    if (st(el).custom) return 'custom';
    if (el.required && (t === 'checkbox' ? !el.checked : t === 'radio' ? ![...(el.form || document).querySelectorAll('input[type="radio"]')].some((r) => r.name === el.name && r.checked) : v === '')) return 'empty';
    if (el.localName !== 'input' || v === '') return '';
    if (num) {
      const n = Number(v), min = el.getAttribute('min'), max = el.getAttribute('max'), step = el.getAttribute('step');
      if ((min && n < Number(min)) || (max && n > Number(max))) return 'range';
      const by = Number(step) || 1, k = (n - (Number(min || el.getAttribute('value')) || 0)) / by;
      if (step !== 'any' && Math.abs(k - Math.round(k)) > 1e-6) return 'step';
    }
    if (t === 'email' && !/^[^\s@]+@[^\s@]+$/.test(v)) return 'type';
    if (t === 'url' && !/^[a-z][a-z\d+.-]*:/i.test(v)) return 'type';
    if (el.getAttribute('pattern')) try { if (!new RegExp('^(?:' + el.getAttribute('pattern') + ')$', 'v').test(v)) return 'pattern'; } catch { /* образец с ошибкой браузер не применяет */ }
    return '';
  }
  const off = (el) => el.disabled || !!el.closest('fieldset[disabled]');

  // :checked — по состоянию поля, а не по атрибуту: на время поиска ставим атрибут с нашим именем
  for (const [proto, names] of [[up(document), ['querySelector', 'querySelectorAll']], [L.Element.prototype, ['querySelector', 'querySelectorAll', 'matches', 'closest']]]) for (const k of names) {
    let p = proto; while (p && !Object.hasOwn(p, k)) p = up(p);
    const own = p[k];
    def(proto, k, function (sel) {
      if (typeof sel !== 'string' || !sel.includes(':checked')) return own.call(this, sel);
      const on = [...document.getElementsByTagName('input')].filter((el) => el.checked).concat([...document.getElementsByTagName('option')].filter((el) => el.selected));
      for (const el of on) el.setAttribute('data-ml-on', '');
      try { return own.call(this, sel.replace(/:checked/g, '[data-ml-on]')); } finally { for (const el of on) el.removeAttribute('data-ml-on'); }
    });
  }

  // ── формы
  prop(P.form, 'elements', function () {
    const list = [...document.querySelectorAll('input,select,textarea,button,fieldset')].filter((el) => (el.form === undefined ? el.closest('form') : el.form) === this);
    for (const el of list) for (const k of [el.getAttribute('name'), el.id]) if (k && !(k in list)) list[k] = el;
    list.namedItem = (k) => (Object.hasOwn(list, k) ? list[k] : null);
    return list;
  });
  prop(P.form, 'length', function () { return this.elements.length; });
  def(P.form, 'checkValidity', function () { return this.elements.filter((el) => el.checkValidity && !el.checkValidity()).length === 0; });
  def(P.form, 'reportValidity', function () { return this.checkValidity(); });
  def(P.form, 'submit', function () {});
  def(P.form, 'requestSubmit', function (submitter = null) {
    if (!this.noValidate && !submitter?.hasAttribute('formnovalidate') && !this.checkValidity()) return;
    // form.title вместо form.elements.title: в браузере поле доступно и так
    for (const el of this.elements) { const k = el.getAttribute('name') || el.id; if (k && !/^(elements|children|parentNode|nodeType)$/.test(k)) Object.defineProperty(this, k, { configurable: true, value: el }); }
    this.dispatchEvent(new G.SubmitEvent('submit', { bubbles: true, cancelable: true, submitter }));
  });
  def(P.form, 'reset', function () { if (!this.dispatchEvent(new Event('reset', { bubbles: true, cancelable: true }))) return; for (const el of this.elements) { const s = st(el); delete s.value; delete s.checked; delete s.none; for (const o of el.localName === 'select' ? options(el) : []) delete st(o).selected; } });

  // щелчок: что делает сам браузер — до обработчиков (галочка) и после них (отправка, подпись, раскрытие)
  function activation(ev, path) {
    const i = path.findIndex((n) => n.localName && /^(input|button|label|a|summary|option|select|textarea)$/.test(n.localName));
    const el = path[i];
    if (!el) return null;
    if (/^(input|button|select|textarea)$/.test(el.localName) && off(el)) return false;
    if (el.localName === 'input' && /^(checkbox|radio)$/.test(typeOf(el))) {
      const was = el.checked, others = typeOf(el) === 'radio' ? [...(el.form || document).querySelectorAll('input[type="radio"]')].filter((r) => r.name === el.name && r.checked) : [];
      check(el, typeOf(el) === 'radio' ? true : !was);
      return (stopped) => {
        if (stopped) { check(el, was); for (const r of others) check(r, true); } else if (el.checked !== was) for (const t of ['input', 'change']) el.dispatchEvent(new Event(t, { bubbles: true }));
      };
    }
    return (stopped) => {
      if (stopped) return;
      if (el.localName === 'button' || el.localName === 'input') { const f = el.form; if (f && el.type === 'submit') f.requestSubmit(el); if (f && el.type === 'reset') f.reset(); }
      if (el.localName === 'label' && el.control) el.control.click();
      if (el.localName === 'summary' && el.parentNode.localName === 'details') el.parentNode.open = !el.parentNode.open;
    };
  }
  def(HTMLProto, 'click', function () { this.dispatchEvent(new G.PointerEvent('click', { bubbles: true, cancelable: true, composed: true, detail: 1 })); });
  def(HTMLProto, 'focus', function () {}); def(HTMLProto, 'blur', function () {}); // настоящие — в react-frame.js
  for (const [t, name] of [['input', 'HTMLInputElement'], ['textarea', 'HTMLTextAreaElement'], ['select', 'HTMLSelectElement'], ['option', 'HTMLOptionElement'], ['button', 'HTMLButtonElement'], ['form', 'HTMLFormElement'], ['label', 'HTMLLabelElement'], ['a', 'HTMLAnchorElement']]) { G[name] = { [name]: function () {} }[name]; G[name].prototype = P[t]; }
  prop(HTMLProto, 'innerText', function () { return this.textContent; }, function (v) { this.textContent = v; });
  for (const k of ['offsetWidth', 'offsetHeight', 'offsetTop', 'offsetLeft', 'clientWidth', 'clientHeight', 'scrollWidth', 'scrollHeight']) prop(HTMLProto, k, () => 0);
  for (const k of ['scrollTop', 'scrollLeft']) prop(HTMLProto, k, function () { return st(this)[k] || 0; }, function (v) { st(this)[k] = v; });
  for (const k of ['scrollIntoView', 'scrollTo', 'scrollBy', 'scroll', 'setPointerCapture', 'releasePointerCapture']) def(HTMLProto, k, () => {});
  def(HTMLProto, 'getBoundingClientRect', () => ({ x: 0, y: 0, top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0 })); def(HTMLProto, 'animate', () => ({ finished: Promise.resolve(), cancel() {}, onfinish: null }));

  // ── адреса: URL и URLSearchParams (в голом контексте их нет)
  const enc = (s) => encodeURIComponent(s).replace(/%20/g, '+').replace(/[!'()~]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase()), dec = (s) => { s = s.replace(/\+/g, ' '); try { return decodeURIComponent(s); } catch { return s; } };
  class URLSearchParams {
    #l = []; #up;
    constructor(init = '', up) {
      this.#up = up;
      if (typeof init === 'object' && init) this.#l = (typeof init[Symbol.iterator] === 'function' ? [...init] : Object.entries(init)).map(([k, v]) => [String(k), String(v)]);
      else this.#l = String(init).replace(/^\?/, '').split('&').filter(Boolean).map((p) => { const i = p.indexOf('='); return i < 0 ? [dec(p), ''] : [dec(p.slice(0, i)), dec(p.slice(i + 1))]; });
    }
    #set(l) { this.#l = l; if (this.#up) this.#up(this.toString()); }
    get size() { return this.#l.length; }
    get(k) { const h = this.#l.find((p) => p[0] === String(k)); return h ? h[1] : null; }
    getAll(k) { return this.#l.filter((p) => p[0] === String(k)).map((p) => p[1]); }
    has(k, v) { return this.#l.some((p) => p[0] === String(k) && (v === undefined || p[1] === String(v))); }
    append(k, v) { this.#set([...this.#l, [String(k), String(v)]]); }
    delete(k, v) { this.#set(this.#l.filter((p) => p[0] !== String(k) || (v !== undefined && p[1] !== String(v)))); }
    set(k, v) { const i = this.#l.findIndex((p) => p[0] === String(k)); if (i < 0) return this.append(k, v); this.#set(this.#l.map((p, j) => (j === i ? [p[0], String(v)] : p)).filter((p, j) => j <= i || p[0] !== String(k))); }
    sort() { this.#set([...this.#l].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))); }
    forEach(fn, self) { for (const [k, v] of this.#l) fn.call(self, v, k, this); }
    keys() { return this.#l.map((p) => p[0])[Symbol.iterator](); }
    values() { return this.#l.map((p) => p[1])[Symbol.iterator](); }
    entries() { return this.#l.map((p) => [...p])[Symbol.iterator](); }
    [Symbol.iterator]() { return this.entries(); }
    toString() { return this.#l.map(([k, v]) => enc(k) + '=' + enc(v)).join('&'); }
  }
  G.URLSearchParams = URLSearchParams;
  const safe = (s) => s.replace(/[^\x21-\x7e]|["<>`{}]/gu, (c) => encodeURIComponent(c)), SPLIT = /^(?:([a-z][a-z\d+.-]*):)?(?:\/\/([^/?#]*))?([^?#]*)(\?[^#]*)?(#[\s\S]*)?$/i;
  class URL {
    #p;
    constructor(url, base) {
      const s = String(url).trim(), m = SPLIT.exec(s);
      let [, scheme, host, path, search = '', hash = ''] = m;
      if (!scheme) {
        if (base === undefined) throw new TypeError(`Failed to construct 'URL': Invalid URL`);
        const b = base instanceof URL ? base : new URL(base);
        scheme = b.protocol.slice(0, -1);
        if (host === undefined) { host = b.host; if (!path) { path = b.pathname; if (!m[4]) search = m[5] === undefined && s ? '' : b.search; } else if (path[0] !== '/') path = b.pathname.replace(/[^/]*$/, '') + path; }
      }
      const out = [];
      if (host !== undefined) { const parts = path.split('/').slice(path[0] === '/' ? 1 : 0); parts.forEach((x, i) => { const end = i === parts.length - 1; if (x === '..') { out.pop(); if (end) out.push(''); } else if (x === '.') { if (end) out.push(''); } else out.push(x); }); }
      const [, user = '', h = '', port = ''] = /^(?:(.*)@)?(.*?)(?::(\d+))?$/.exec(host ?? '');
      const proto = scheme.toLowerCase() + ':';
      if (/^https?:$/.test(proto) && !h) throw new TypeError(`Failed to construct 'URL': Invalid URL`);
      this.#p = { protocol: proto, user, hostname: h.toLowerCase(), port: { 'http:': '80', 'https:': '443' }[proto] === port ? '' : port, slashes: host !== undefined, pathname: safe(host !== undefined ? '/' + out.join('/') : path), search: search === '?' ? '' : safe(search), hash: hash === '#' ? '' : safe(hash) };
      this.searchParams = new URLSearchParams(search, (q) => { this.#p.search = q ? '?' + q : ''; });
    }
    get protocol() { return this.#p.protocol; } get hostname() { return this.#p.hostname; } get port() { return this.#p.port; } get username() { return this.#p.user; } get password() { return ''; }
    get host() { return this.#p.hostname + (this.#p.port ? ':' + this.#p.port : ''); }
    get origin() { return this.#p.slashes ? this.protocol + '//' + this.host : 'null'; }
    get pathname() { return this.#p.pathname; } set pathname(v) { this.#p.pathname = safe(String(v)[0] === '/' ? String(v) : '/' + v); }
    get search() { return this.#p.search; } set search(v) { const q = String(v).replace(/^\?/, ''); this.#p.search = q ? '?' + safe(q) : ''; this.searchParams = new URLSearchParams(q, (x) => { this.#p.search = x ? '?' + x : ''; }); }
    get hash() { return this.#p.hash; } set hash(v) { const q = String(v).replace(/^#/, ''); this.#p.hash = q ? '#' + safe(q) : ''; }
    get href() { return this.protocol + (this.#p.slashes ? '//' : '') + this.host + this.pathname + this.search + this.hash; }
    toString() { return this.href; } toJSON() { return this.href; }
    static canParse(u, b) { try { return !!new URL(u, b); } catch { return false; } }
    static createObjectURL() { return 'blob:http://localhost/0'; } static revokeObjectURL() {}
  }
  G.URL = URL;

  // ── остальное, что есть у страницы
  class DOMException extends Error { constructor(m = '', name = 'Error') { super(m); def(this, 'name', name); } }
  G.DOMException = DOMException;
  class AbortSignal extends EventTarget { aborted = false; reason = undefined; onabort = null; throwIfAborted() { if (this.aborted) throw this.reason; } static timeout(ms) { const c = new AbortController(); later(() => c.abort(new DOMException('signal timed out', 'TimeoutError')), ms); return c.signal; } }
  class AbortController { signal = new AbortSignal(); abort(reason = new DOMException('signal is aborted without reason', 'AbortError')) { const s = this.signal; if (s.aborted) return; s.aborted = true; s.reason = reason; const e = new Event('abort'); s.dispatchEvent(e); if (s.onabort) s.onabort(e); } }
  G.AbortSignal = AbortSignal; G.AbortController = AbortController;
  class Headers { #m = new Map(); constructor(init = {}) { for (const [k, v] of typeof init[Symbol.iterator] === 'function' ? init : Object.entries(init)) this.set(k, v); } get(k) { return this.#m.get(String(k).toLowerCase()) ?? null; } set(k, v) { this.#m.set(String(k).toLowerCase(), String(v)); } append(k, v) { this.set(k, v); } has(k) { return this.#m.has(String(k).toLowerCase()); } delete(k) { this.#m.delete(String(k).toLowerCase()); } forEach(fn) { this.#m.forEach((v, k) => fn(v, k, this)); } [Symbol.iterator]() { return this.#m[Symbol.iterator](); } }
  G.Headers = Headers;
  G.Response = class Response { #t; constructor(body = '', o = {}) { this.#t = String(body ?? ''); this.status = o.status ?? 200; this.statusText = o.statusText ?? ''; this.ok = this.status >= 200 && this.status < 300; this.headers = new Headers(o.headers); this.bodyUsed = false; } async text() { if (this.bodyUsed) throw new TypeError("Failed to execute 'text' on 'Response': body stream already read"); this.bodyUsed = true; return this.#t; } async json() { return JSON.parse(await this.text()); } clone() { return new Response(this.#t, this); } };
  G.Request = class Request { constructor(url, o = {}) { this.url = String(url); Object.assign(this, { method: 'GET', signal: null }, o); } };
  G.FormData = class FormData {
    #l = [];
    constructor(form) { if (form) for (const el of form.elements) { const k = el.getAttribute('name'), t = typeOf(el); if (!k || off(el) || el.localName === 'button' || el.localName === 'fieldset' || ((t === 'checkbox' || t === 'radio') && !el.checked)) continue; for (const v of el.localName === 'select' ? el.selectedOptions.map((o) => o.value) : [el.value]) this.append(k, v); } }
    append(k, v) { this.#l.push([String(k), String(v)]); } set(k, v) { this.delete(k); this.append(k, v); } delete(k) { this.#l = this.#l.filter((p) => p[0] !== k); }
    get(k) { return this.#l.find((p) => p[0] === k)?.[1] ?? null; } getAll(k) { return this.#l.filter((p) => p[0] === k).map((p) => p[1]); } has(k) { return this.get(k) !== null; }
    forEach(fn) { for (const [k, v] of this.#l) fn(v, k, this); } entries() { return this.#l.map((p) => [...p])[Symbol.iterator](); } keys() { return this.#l.map((p) => p[0])[Symbol.iterator](); } values() { return this.#l.map((p) => p[1])[Symbol.iterator](); } [Symbol.iterator]() { return this.entries(); }
  };
  G.structuredClone = (v, seen = new Map()) => {
    if (typeof v === 'function' || typeof v === 'symbol') throw new DOMException(String(v) + ' could not be cloned.', 'DataCloneError');
    if (!v || typeof v !== 'object') return v;
    if (seen.has(v)) return seen.get(v);
    if (v instanceof RealDate) return new G.Date(v.getTime());
    const c = Array.isArray(v) ? [] : v instanceof Map ? new Map() : v instanceof Set ? new Set() : {};
    seen.set(v, c);
    if (v instanceof Map) for (const [k, x] of v) c.set(G.structuredClone(k, seen), G.structuredClone(x, seen)); else if (v instanceof Set) for (const x of v) c.add(G.structuredClone(x, seen)); else for (const k of Object.keys(v)) c[k] = G.structuredClone(v[k], seen);
    return c;
  };
  let uid = 0;
  G.crypto = { randomUUID: () => '00000000-0000-4000-8000-' + String(++uid).padStart(12, '0'), getRandomValues: (a) => { for (let i = 0; i < a.length; i++) a[i] = Math.floor(Math.random() * 2 ** 32); return a; } };
  G.navigator = { userAgent: 'Mozilla/5.0 Chrome/140.0 Safari/537.36', language: 'ru-RU', languages: ['ru-RU'], onLine: true, platform: '', clipboard: { writeText: async () => {}, readText: async () => '' } };
  G.getComputedStyle = (el) => el.style; G.getSelection = () => null;
  G.matchMedia = (media) => ({ matches: false, media, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
  for (const k of ['IntersectionObserver', 'ResizeObserver', 'PerformanceObserver']) G[k] = class { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } };
  Object.assign(G, { innerWidth: 1024, innerHeight: 768, devicePixelRatio: 1, scrollX: 0, scrollY: 0, pageXOffset: 0, pageYOffset: 0, screen: { width: 1024, height: 768 }, scrollTo() {}, scrollBy() {}, scroll() {}, alert() {}, confirm: () => true, prompt: () => null, open: () => null, close() {}, print() {} });
  G.console = {}; for (const k of ['log', 'info', 'warn', 'error', 'debug', 'table', 'dir', 'group', 'groupCollapsed', 'groupEnd', 'time', 'timeEnd', 'timeLog', 'count', 'assert', 'trace', 'clear']) G.console[k] = () => {};

  // ── изменения страницы: linkedom не замечает правку текста (React меняет nodeValue)
  const text = up(document.createTextNode('')), watchers = new Set();
  G.MutationObserver = class extends Real { constructor(fn) { super(fn); this.fn = fn; } observe(...a) { super.observe(...a); watchers.add(this); } disconnect() { super.disconnect(); watchers.delete(this); } };
  for (const k of ['nodeValue', 'data', 'textContent']) {
    let p = text; while (!Object.hasOwn(p, k)) p = up(p);
    const own = Object.getOwnPropertyDescriptor(p, k);
    prop(text, k, own.get, function (v) { own.set.call(this, v); for (const w of watchers) Promise.resolve().then(() => w.fn([], w)); });
  }
})();
