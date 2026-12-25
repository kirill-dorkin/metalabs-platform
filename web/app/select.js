// Свой выпадающий список (25.12, Кирилл: «сделать кастомным выпадающие данные везде»; docs/UX.md §5и4).
// Каждый <select class="input"> на странице получает рядом кнопку и свой список; сам select остаётся (скрыт): формы,
// f.name.value, s.value = …, событие change — всё как раньше. Пальцем (телефон, планшет) остаётся системный список:
// колесо iOS и лист Android удобнее любого своего. Подключается скриптом на страницах с набором компонентов (ui.css).
const coarse = matchMedia('(pointer: coarse)');
let open = null; // { sel, btn, list, active }
let uid = 0;

const label = (sel) => {
  const o = sel.options[sel.selectedIndex];
  return o ? o.textContent : '';
};
const nameOf = (sel) => sel.getAttribute('aria-label') || sel.labels?.[0]?.querySelector('span')?.textContent || sel.labels?.[0]?.textContent?.trim() || '';

function sync(sel) {
  const btn = sel._mlBtn; if (!btn) return;
  btn.querySelector('span').textContent = label(sel);
  btn.disabled = sel.disabled;
  btn.hidden = sel.hidden;
  if (open?.sel === sel) render();
}

function enhance(sel) {
  if (sel._mlBtn || sel.multiple || sel.size > 1) return;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = sel.className + ' sel-btn';
  btn.style.cssText = sel.style.cssText;
  btn.id = 'sel-b' + (++uid);
  btn.setAttribute('role', 'combobox');
  btn.setAttribute('aria-haspopup', 'listbox');
  btn.setAttribute('aria-expanded', 'false');
  const nm = nameOf(sel); if (nm) btn.setAttribute('aria-label', nm);
  btn.innerHTML = '<span></span>';
  sel._mlBtn = btn;
  sel.before(btn);
  sel.classList.add('sel-native');
  sel.tabIndex = -1;
  sel.setAttribute('aria-hidden', 'true');
  // s.value = … и selectedIndex из кода страниц: подпись кнопки следует за ними
  for (const p of ['value', 'selectedIndex']) {
    const d = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, p);
    Object.defineProperty(sel, p, { configurable: true, get() { return d.get.call(this); }, set(v) { d.set.call(this, v); sync(this); } });
  }
  new MutationObserver(() => sync(sel)).observe(sel, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'hidden', 'selected'] });
  sel.addEventListener('change', () => sync(sel));
  sel.addEventListener('invalid', () => { btn.setAttribute('aria-invalid', 'true'); btn.focus(); });
  for (const l of sel.labels || []) if (!l.contains(btn)) l.addEventListener('click', (e) => { e.preventDefault(); btn.focus(); });
  btn.addEventListener('click', () => (open?.sel === sel ? close(true) : show(sel)));
  btn.addEventListener('keydown', (e) => keys(e, sel));
  sync(sel);
}

function show(sel) {
  close(false);
  const btn = sel._mlBtn;
  const list = document.createElement('div');
  list.className = 'sel-list';
  list.id = btn.id + '-l';
  list.setAttribute('role', 'listbox');
  if (btn.getAttribute('aria-label')) list.setAttribute('aria-label', btn.getAttribute('aria-label'));
  // окно (.overlay) выше страницы: список ставим поверх него
  document.body.append(list);
  open = { sel, btn, list, active: Math.max(0, sel.selectedIndex) };
  btn.setAttribute('aria-expanded', 'true');
  btn.setAttribute('aria-controls', list.id);
  btn.removeAttribute('aria-invalid');
  render();
  place();
  list.addEventListener('pointerdown', (e) => e.preventDefault()); // фокус остаётся на кнопке
  list.addEventListener('click', (e) => { const o = e.target.closest('[role=option]'); if (o && o.getAttribute('aria-disabled') !== 'true') pick(Number(o.dataset.i)); });
  list.addEventListener('pointermove', (e) => { const o = e.target.closest('[role=option]'); if (o) setActive(Number(o.dataset.i), false); });
}

function render() {
  const { sel, list } = open;
  list.innerHTML = '';
  [...sel.options].forEach((o, i) => {
    if (o.hidden) return;
    const d = document.createElement('div');
    d.className = 'sel-opt';
    d.id = list.id + '-' + i;
    d.dataset.i = i;
    d.setAttribute('role', 'option');
    d.setAttribute('aria-selected', String(i === sel.selectedIndex));
    if (o.disabled) d.setAttribute('aria-disabled', 'true');
    d.textContent = o.textContent;
    list.append(d);
  });
  setActive(open.active, true);
}

function place() {
  const { btn, list } = open;
  const r = btn.getBoundingClientRect(), gap = 4, room = innerHeight - r.bottom - gap - 8, up = room < 180 && r.top > room;
  list.style.minWidth = r.width + 'px';
  list.style.left = Math.min(r.left, innerWidth - list.offsetWidth - 8) + 'px';
  list.style.maxHeight = Math.min(320, up ? r.top - gap - 8 : room) + 'px';
  if (up) { list.style.top = ''; list.style.bottom = (innerHeight - r.top + gap) + 'px'; list.style.transformOrigin = 'bottom'; }
  else { list.style.bottom = ''; list.style.top = (r.bottom + gap) + 'px'; list.style.transformOrigin = 'top'; }
}

function setActive(i, scroll) {
  const { list, btn } = open;
  const el = list.querySelector(`[data-i="${i}"]`);
  if (!el) return;
  open.active = i;
  list.querySelectorAll('.on').forEach((x) => x.classList.remove('on'));
  el.classList.add('on');
  btn.setAttribute('aria-activedescendant', el.id);
  if (scroll) el.scrollIntoView({ block: 'nearest' });
}

function pick(i) {
  const { sel } = open;
  close(true);
  if (i === sel.selectedIndex) return;
  sel.selectedIndex = i;
  sel.dispatchEvent(new Event('input', { bubbles: true }));
  sel.dispatchEvent(new Event('change', { bubbles: true }));
}

function close(focus) {
  if (!open) return;
  const { btn, list } = open;
  open = null;
  list.remove();
  btn.setAttribute('aria-expanded', 'false');
  btn.removeAttribute('aria-activedescendant');
  if (focus) btn.focus();
}

function step(from, dir) {
  const opts = [...open.list.querySelectorAll('[role=option]:not([aria-disabled=true])')].map((x) => Number(x.dataset.i));
  if (!opts.length) return from;
  if (dir === 'first') return opts[0];
  if (dir === 'last') return opts[opts.length - 1];
  const k = opts.indexOf(from);
  return opts[Math.min(opts.length - 1, Math.max(0, (k < 0 ? (dir > 0 ? -1 : opts.length) : k) + dir))];
}

let typed = '', typedAt = 0;
function keys(e, sel) {
  const isOpen = open?.sel === sel;
  if (!isOpen) {
    if (['ArrowDown', 'ArrowUp', 'Enter', ' ', 'Spacebar'].includes(e.key)) { e.preventDefault(); show(sel); }
    return;
  }
  const k = e.key;
  if (k === 'ArrowDown' || k === 'ArrowUp') { e.preventDefault(); setActive(step(open.active, k === 'ArrowDown' ? 1 : -1), true); }
  else if (k === 'Home' || k === 'End') { e.preventDefault(); setActive(step(open.active, k === 'Home' ? 'first' : 'last'), true); }
  else if (k === 'Enter' || k === ' ') { e.preventDefault(); pick(open.active); }
  else if (k === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); } // окно вокруг не закрывается вместе со списком
  else if (k === 'Tab') close(false);
  else if (k.length === 1) { // набор букв: переход к варианту, который с них начинается
    const now = Date.now(); typed = (now - typedAt > 700 ? '' : typed) + k.toLowerCase(); typedAt = now;
    const hit = [...sel.options].findIndex((o) => !o.disabled && o.textContent.trim().toLowerCase().startsWith(typed));
    if (hit >= 0) setActive(hit, true);
  }
}

// закрыть: нажатие мимо, прокрутка страницы (не самого списка), смена размера окна
document.addEventListener('pointerdown', (e) => { if (open && !open.list.contains(e.target) && e.target !== open.btn && !open.btn.contains(e.target)) close(false); }, true);
addEventListener('scroll', (e) => { if (open && !open.list.contains(e.target)) close(false); }, true);
addEventListener('resize', () => close(false));

function scan(root) {
  if (coarse.matches) return;
  if (root.matches?.('select.input')) enhance(root);
  root.querySelectorAll?.('select.input').forEach(enhance);
}
scan(document);
new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) scan(n); }).observe(document.documentElement, { childList: true, subtree: true });
