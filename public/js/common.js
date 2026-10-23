// Общие помощники для страниц.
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

// Простая подсветка HTML/CSS для блоков кода.
export function highlight(code, lang = 'html') {
  const s = esc(code);
  if (lang === 'css') {
    return s
      .replace(/(\/\*[\s\S]*?\*\/)/g, '<span class="tok-com">$1</span>')
      .replace(/([\w-]+)(\s*:\s*)(?![^{]*\{)/g, '<span class="tok-prop">$1</span>$2');
  }
  if (lang === 'text') return s;
  return s
    .replace(/(&lt;!--[\s\S]*?--&gt;)/g, '<span class="tok-com">$1</span>')
    .replace(/(&lt;\/?)([a-zA-Z][\w-]*)/g, '$1<span class="tok-tag">$2</span>')
    .replace(/\s([\w-]+)=(&quot;[^&]*?&quot;)/g, ' <span class="tok-attr">$1</span>=<span class="tok-str">$2</span>');
}

export function codeBlock(code, lang) {
  // В вопросах бывают смешанные HTML+CSS — подсвечиваем как HTML, CSS-блоки без тегов как CSS.
  const l = lang || (/[{};]\s*$/m.test(code) && !/<[a-z]/i.test(code) ? 'css' : 'html');
  return `<pre class="code">${highlight(code, l)}</pre>`;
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
      <div class="muted">${text}</div>
      <div class="row" style="margin-top:20px;justify-content:flex-end">
        <button class="btn" data-r="0">${esc(cancel)}</button>
        <button class="btn ${danger ? 'danger' : 'primary'}" data-r="1">${esc(ok)}</button>
      </div></div>`;
    document.body.append(wrap);
    const done = (v) => { wrap.remove(); document.removeEventListener('keydown', onKey); resolve(v); };
    const onKey = (e) => { if (e.key === 'Escape') done(false); };
    document.addEventListener('keydown', onKey);
    wrap.addEventListener('click', (e) => {
      const b = e.target.closest('[data-r]');
      if (b) done(b.dataset.r === '1');
      else if (e.target === wrap) done(false);
    });
    wrap.querySelector('[data-r="1"]').focus();
  });
}

export const pctClass = (p) => (p >= 80 ? 'good' : p >= 60 ? 'mid' : 'bad');
export const gradeOf = (p) => (p >= 85 ? 'Отлично' : p >= 70 ? 'Хорошо' : p >= 50 ? 'Удовлетворительно' : 'Не сдал');

export function fmtTime(ms) {
  if (!ms) return '—';
  return new Date(ms).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}

export function fmtLeft(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

// Редактор кода на textarea: Tab — отступ, Enter — сохраняет отступ строки.
export function enhanceEditor(ta) {
  ta.addEventListener('keydown', (e) => {
    const { selectionStart: s, selectionEnd: en, value: v } = ta;
    if (e.key === 'Tab') {
      e.preventDefault();
      if (e.shiftKey) {
        const lineStart = v.lastIndexOf('\n', s - 1) + 1;
        if (v.slice(lineStart, lineStart + 2) === '  ') {
          ta.setRangeText('', lineStart, lineStart + 2, 'preserve');
          ta.selectionStart = ta.selectionEnd = Math.max(lineStart, s - 2);
        }
      } else {
        ta.setRangeText('  ', s, en, 'end');
      }
      ta.dispatchEvent(new Event('input', { bubbles: true }));
    } else if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey) {
      const lineStart = v.lastIndexOf('\n', s - 1) + 1;
      const indent = v.slice(lineStart).match(/^[ \t]*/)[0];
      const prev = v.slice(0, s).trimEnd();
      const extra = /[{>]$/.test(prev) && !/<\/[^>]+>$/.test(prev) && !/\/>$/.test(prev) ? '  ' : '';
      e.preventDefault();
      ta.setRangeText(`\n${indent}${extra}`, s, en, 'end');
      ta.dispatchEvent(new Event('input', { bubbles: true }));
    }
  });
}
