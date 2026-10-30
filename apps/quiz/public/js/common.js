// Общие помощники: запросы, диалоги, подсветка кода.
export const $ = (sel, root = document) => root.querySelector(sel);

export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export async function api(path, { method = 'GET', body, token, keepalive } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers['X-Attempt-Token'] = token;
  let res;
  try {
    res = await fetch(path, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined, keepalive, credentials: 'same-origin' });
  } catch {
    const err = new Error('Нет связи с сервером');
    err.network = true;
    throw err;
  }
  let data = null;
  try { data = await res.json(); } catch { data = null; }
  if (!res.ok) {
    const err = new Error(data?.error || `Ошибка ${res.status}`);
    Object.assign(err, { status: res.status, field: data?.field, finished: data?.finished });
    throw err;
  }
  return data;
}

export function toast(text, ms = 3500) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.setAttribute('role', 'status');
  el.textContent = text;
  document.body.append(el);
  setTimeout(() => el.remove(), ms);
}

export function confirmDialog({ title, text, ok = 'Да', cancel = 'Отмена', danger = false }) {
  return new Promise((resolve) => {
    const wrap = document.createElement('div');
    wrap.className = 'overlay';
    wrap.innerHTML = `<div class="dialog" role="dialog" aria-modal="true" aria-labelledby="dlg-t">
      <h2 id="dlg-t">${esc(title)}</h2>
      <div>${text}</div>
      <div class="actions" style="margin-top:22px;justify-content:flex-end">
        <button class="action secondary" data-r="0">${esc(cancel)}</button>
        <button class="action ${danger ? 'danger' : ''}" data-r="1">${esc(ok)}</button>
      </div></div>`;
    document.body.append(wrap);
    const done = (v) => { wrap.remove(); document.removeEventListener('keydown', onKey, true); resolve(v); };
    const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); done(false); } };
    document.addEventListener('keydown', onKey, true);
    wrap.addEventListener('click', (e) => {
      const b = e.target.closest('[data-r]');
      if (b) done(b.dataset.r === '1');
      else if (e.target === wrap) done(false);
    });
    wrap.querySelector('[data-r="1"]').focus();
  });
}

export const pctClass = (p) => (p >= 80 ? 'good' : p >= 60 ? 'mid' : 'bad');

export const IG_URL = 'https://www.instagram.com/microstudio_official/';

export const credit = () => `<a class="credit" href="${IG_URL}" target="_blank" rel="noopener" title="MicroStudio в Instagram"><span class="ig"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" stroke="none"/></svg></span><span>Сайт разработан <b>MicroStudio</b></span></a>`;

// ───────── Подсветка JS / TS / JSX (код в вопросах)
const KW = new Set('const let var function return if else for while of in new class extends import export from default async await try catch finally throw typeof instanceof switch case break continue this null undefined true false type interface as readonly public private protected static implements enum void keyof'.split(' '));
const TOKEN = /(\/\/[^\n]*)|(`(?:\\.|[^`\\])*`|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(\b\d[\d_.]*\b)|(<\/?[A-Za-z][\w.]*)|(@\w+)|([A-Za-z_$][\w$]*)(?=\s*\()|([A-Za-z_$][\w$]*)/g;

export function highlight(code) {
  let out = '', last = 0;
  for (const m of String(code).matchAll(TOKEN)) {
    out += esc(code.slice(last, m.index));
    const [t, com, str, num, tag, deco, fn, word] = m;
    const cls = com ? 'com' : str ? 'str' : num ? 'num' : tag ? 'tag' : deco ? 'dir' : fn ? (KW.has(fn) ? 'imp' : 'sel') : KW.has(word) ? 'imp' : word && /^[A-Z]/.test(word) ? 'attr' : '';
    out += cls ? `<span class="tk-${cls}">${esc(t)}</span>` : esc(t);
    last = m.index + t.length;
  }
  return out + esc(code.slice(last));
}

export const codeBlock = (code) => `<pre class="qz-code"><code>${highlight(code)}</code></pre>`;

// `код` в тексте вопроса → инлайн-код
export const rich = (s) => esc(s).replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>');

export const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* приватный режим */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* */ } },
};
