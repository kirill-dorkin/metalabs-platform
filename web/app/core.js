// Общие помощники: запросы, подсветка кода, редактор, диалоги.
import { forgetStudent } from './forget.js';

export const $ = (sel, root = document) => root.querySelector(sel);
// кабинет внутри приложения MetaLabs (mobile/src/app/index.tsx): сообщить приложению о входе, выходе, сделанном задании дня; на сайте — ничего
export const toApp = (msg) => { try { globalThis.ReactNativeWebView?.postMessage(JSON.stringify(msg)); } catch { /* не в приложении */ } };
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// Ожидание ответа сервера (web/app/wait.css, docs/UX.md §5з47): знак компании «дышит», рядом что грузится. small: строкой в карточке
export const waiting = (text = 'Загружаю…', small = false) => `<p class="ml-wait${small ? ' ml-wait-s' : ''}" role="status"><img src="/app/logo.svg" alt="" width="32" height="34">${esc(text)}</p>`;

// ───────── Адреса кабинетов без «#» (03.12, Кирилл: «/#/ из адреса зачем?» → «убирай»; docs/UX.md §5з50).
// Раздел кабинета стоит в пути: /me/train/typing, /teacher/groups/7?tab=care. Страница одна (сервер отдаёт index.html кабинета
// на любой такой адрес: vercel.json, server/app.js), переходы внутри меняют адрес без перезагрузки (history.pushState).
// В разметке ссылки на разделы по-прежнему пишутся «#/раздел»: cleanUrls сам делает из них обычные адреса, а смену «#»
// из кода (location.hash = '#/…') и старые ссылки с «#/» (WhatsApp, закладки, уведомления) переписывает в чистый адрес.
export const BASE = typeof location === 'undefined' ? '/' : (location.pathname.match(/^\/(me|teacher|manager|clients)\//) || ['/'])[0]; // в тестах на Node адреса нет
// раздел без начала адреса: «groups/7» (то, что раньше стояло после «#/», без ?…)
export const here = () => {
  const p = location.pathname.slice(BASE.length).replace(/\/+$/, '');
  try { return decodeURI(p); } catch { return p; } // адрес оборван посреди русской буквы
};
// «#/x?y», «/teacher/#/x?y» или «/teacher/x?y» → «/teacher/x?y»; чужой адрес, файл или ссылка с другим началом → null
export function cleanHref(href) {
  const raw = String(href || '');
  const u = new URL(raw.startsWith('#/') ? BASE + raw : raw, location.href);
  if (u.origin !== location.origin || !u.pathname.startsWith(BASE) || /\.[a-z0-9]+$/i.test(u.pathname)) return null;
  if (u.hash.startsWith('#/')) { const [p, q] = u.hash.slice(2).split('?'); return BASE + p + (q ? '?' + q : ''); }
  return u.pathname + u.search + u.hash;
}
// keep: сохранять ?… страницы при переходе (кабинет ученика: в адресе бывает ключ ?k= у браузера без памяти и ?look=1)
export function cleanUrls(onRoute, { keep = false } = {}) {
  const fresh = (to) => (keep && !to.includes('?') ? to + location.search : to);
  const changed = () => { dispatchEvent(new Event('routechange')); onRoute(); };
  // старая ссылка «/me/?k=…#/train»: раздел в путь, ?… страницы остаётся
  if (location.hash.startsWith('#/')) { const [p, q] = location.hash.slice(2).split('?'); history.replaceState(history.state, '', BASE + p + (q ? '?' + q : location.search)); }
  addEventListener('popstate', () => { if (!location.hash.startsWith('#/')) changed(); }); // смена «#» даёт и popstate, и hashchange: раздел один раз, в hashchange
  addEventListener('hashchange', () => { // код сменил «#» (location.hash = '#/x'): адрес в чистый вид, раздел заново
    if (!location.hash.startsWith('#/')) return;
    history.replaceState(history.state, '', fresh(cleanHref(location.hash)));
    changed();
  });
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
    const to = cleanHref(a.getAttribute('href'));
    if (!to) return;
    e.preventDefault();
    if (fresh(to) !== location.pathname + location.search) history.pushState(null, '', fresh(to));
    changed();
  });
  // «#/x» в разметке → обычный адрес: при наведении и «Копировать ссылку» видно чистый адрес, новая вкладка открывает тот же раздел
  const one = (a) => { const to = cleanHref(a.getAttribute('href')); if (to) a.setAttribute('href', to); };
  const fix = (root) => { if (root.matches?.('a[href^="#/"]')) one(root); root.querySelectorAll?.('a[href^="#/"]').forEach(one); };
  fix(document);
  new MutationObserver((list) => list.forEach((m) => m.addedNodes.forEach(fix))).observe(document.body, { childList: true, subtree: true });
}

// Страница кабинета сменилась (web/teacher/main.js зовёт newPage при каждом переходе): ответ на чтение, которое начала прошлая
// страница, никому не нужен. Раньше медленный ответ «Групп» рисовал группы поверх «Сотрудников», куда человек уже перешёл (25.12).
// Такой запрос просто не завершается: код прошлой страницы дальше не идёт. Запись (POST, PATCH…) завершается всегда: её итог надо сказать.
let pageNo = 0;
export const newPage = () => { pageNo++; };
// const live = onPage(); …после ответа: if (live()) — человек ещё на той же странице
export const onPage = () => { const my = pageNo; return () => my === pageNo; };

// timeout: запрос без ответа (сменилась сеть) — «Нет связи», а не вечное ожидание (27.12). 35 секунд: сервер отвечает не дольше 30 (vercel.json, maxDuration)
export async function api(path, { method = 'GET', body, token, keepalive, timeout = 35_000 } = {}) {
  const headers = {}, live = method === 'GET' && path !== '/api/teacher/me' ? onPage() : () => true;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers['X-Attempt-Token'] = token;
  let res, data = null;
  try {
    res = await fetch(path, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined, keepalive, credentials: 'same-origin', signal: AbortSignal.timeout?.(timeout) });
    data = await res.json().catch((e) => { if (e.name === 'SyntaxError') return null; throw e; }); // не JSON — пусто; оборвалось посреди ответа — нет связи
  } catch {
    if (!live()) return new Promise(() => {});
    const err = new Error('Нет связи с сервером');
    err.network = true;
    throw err;
  }
  if (!res.ok) {
    // вход в кабинет истёк: экран входа (web/teacher/main.js), а не ошибка той страницы, что сама ловит ошибки (22.11)
    // запись — без перехода: он стирал набранный комментарий (27.12)
    const lost = res.status === 401 && /^\/api\/(teacher|manager|clients)\//.test(path) && !path.startsWith('/api/teacher/login');
    if (lost && method === 'GET') dispatchEvent(new Event('teacher-auth-lost'));
    if (!live()) return new Promise(() => {});
    const err = new Error(lost && method !== 'GET' ? 'Вход истёк. Откройте кабинет в новой вкладке, войдите и нажмите здесь ещё раз: набранное не пропадёт' : data?.error || `Ошибка ${res.status}`);
    Object.assign(err, { status: res.status, field: data?.field, finished: data?.finished, errors: data?.errors, warnings: data?.warnings, needConfirm: data?.needConfirm });
    throw err;
  }
  return live() ? data : new Promise(() => {});
}

// ───────────── Подсветка синтаксиса
const span = (cls, text) => `<span class="tk-${cls}">${esc(text)}</span>`;

function hlCssValue(v) {
  let out = '';
  const re = /("[^"]*"|'[^']*')|(!important)|(#[0-9a-fA-F]{3,8}\b)|(-?\d*\.?\d+(?:px|%|em|rem|fr|vh|vw|ms|s|deg)?)\b|([(),/])|([^"'!#\d(),/-]+|[\s\S])/g;
  let m;
  while ((m = re.exec(v))) {
    if (m[1]) out += span('str', m[1]);
    else if (m[2]) out += span('imp', m[2]);
    else if (m[3] || m[4]) out += span('num', m[0]);
    else if (m[5]) out += span('punc', m[5]);
    else out += esc(m[0]);
  }
  return out;
}

export function hlCss(code) {
  lastPrelude = '';
  let out = '';
  let i = 0;
  let depthBlocks = 0; // уровень вложенности фигурных скобок
  const s = String(code);
  let inDecls = !s.includes('{') && /^\s*[\w-]+\s*:(?:\s|.*;)/.test(s); // внутри правила (после «{» селектора) или одни объявления: font-size: 18px;
  while (i < s.length) {
    if (s.startsWith('/*', i)) {
      const end = s.indexOf('*/', i + 2);
      const j = end === -1 ? s.length : end + 2;
      out += span('com', s.slice(i, j)); i = j; continue;
    }
    const ch = s[i];
    if (/\s/.test(ch)) { out += ch; i++; continue; } // комментарий после переноса строки — тоже комментарий, а не часть селектора или свойства
    if (ch === '{') { out += span('punc', ch); depthBlocks++; inDecls = !/@media|@supports/i.test(lastPrelude); lastPrelude = ''; i++; continue; }
    if (ch === '}') { out += span('punc', ch); depthBlocks = Math.max(0, depthBlocks - 1); inDecls = false; i++; continue; }
    if (inDecls) {
      // объявление: свойство: значение;
      const semi = indexOfAny(s, [';', '}'], i);
      const decl = s.slice(i, semi === -1 ? s.length : semi);
      const colon = decl.indexOf(':');
      if (colon !== -1 && decl.slice(0, colon).trim() && !decl.slice(0, colon).includes('\n\n')) {
        const prop = decl.slice(0, colon);
        const lead = prop.match(/^\s*/)[0];
        out += esc(lead) + span('prop', prop.slice(lead.length)) + span('punc', ':') + hlCssValue(decl.slice(colon + 1));
      } else out += esc(decl);
      i += decl.length;
      if (s[i] === ';') { out += span('punc', ';'); i++; }
      continue;
    }
    // селектор или @-правило до «{»
    const brace = s.indexOf('{', i);
    const close = s.indexOf('}', i);
    const semi = ch === '@' ? s.indexOf(';', i) : -1; // @import "…"; без скобок кончается точкой с запятой, дальше другое правило (02.01, Tailwind)
    const stop = semi !== -1 && (brace === -1 || semi < brace) ? semi + 1 : brace === -1 ? s.length : (close !== -1 && close < brace ? close : brace);
    const pre = s.slice(i, stop);
    lastPrelude = pre;
    if (/^\s*@/.test(pre)) {
      out += pre.replace(/^(\s*)(@[\w-]+)(.*)$/s, (m0, a, b, c) => esc(a) + span('kw', b) + hlCssValue(c));
    } else {
      out += pre.split(/(,)/).map((part) => (part === ',' ? span('punc', ',') : part.replace(/^(\s*)([\s\S]*?)(\s*)$/, (m0, a, b, c) => esc(a) + (b ? span('sel', b) : '') + esc(c)))).join('');
    }
    i = stop;
  }
  return out;
}
let lastPrelude = '';
function indexOfAny(s, chars, from) {
  let best = -1;
  for (const c of chars) { const k = s.indexOf(c, from); if (k !== -1 && (best === -1 || k < best)) best = k; }
  return best;
}

function hlTag(tag) {
  const m = tag.match(/^<(\/?)([a-zA-Zа-яА-ЯёЁ!][\wа-яА-ЯёЁ:-]*|_{2,})([\s\S]*?)(\/?)(>?)$/); // имя тега и русскими буквами: учебная запись первого урока (<заголовок>)
  if (!m) return esc(tag);
  // пропуск вместо имени (<___>): скобки — цветом тега, сам пропуск обычным цветом (29.11, Кирилл: «почему <___ и </___ белые»)
  let out = span('punc', `<${m[1]}`) + (/^_+$/.test(m[2]) ? esc(m[2]) : span('tag', m[2]));
  const attrRe = /(\s+)([^\s=/>]+)(?:(\s*=\s*)("[^"]*"?|'[^']*'?|[^\s>]+))?|(\s+)/g;
  let a;
  let rest = m[3];
  let consumed = 0;
  while ((a = attrRe.exec(rest))) {
    if (a.index !== consumed) out += esc(rest.slice(consumed, a.index));
    if (a[5]) out += esc(a[5]);
    else out += esc(a[1]) + span('attr', a[2]) + (a[3] ? span('punc', a[3].trim() ? a[3] : '=') + span('str', a[4]) : '');
    consumed = a.index + a[0].length;
  }
  out += esc(rest.slice(consumed));
  return out + span('punc', `${m[4]}${m[5]}`);
}

export function hlHtml(code) {
  const s = String(code);
  let out = '';
  let i = 0;
  const re = /<!--[\s\S]*?(?:-->|$)|<!doctype[^>]*>?|<\/?(?:[a-zA-Zа-яА-ЯёЁ]|_{2,})[^<>]*>?/gi;
  let m;
  while ((m = re.exec(s))) {
    if (m.index > i) out += esc(s.slice(i, m.index));
    const t = m[0];
    if (t.startsWith('<!--')) out += span('com', t);
    else if (/^<!doctype/i.test(t)) out += span('punc', '<!') + span('kw', t.slice(2, t.endsWith('>') ? -1 : undefined)) + (t.endsWith('>') ? span('punc', '>') : '');
    else {
      out += hlTag(t);
      // содержимое <style> подсвечиваем как CSS
      if (/^<style\b/i.test(t)) {
        const end = s.toLowerCase().indexOf('</style', re.lastIndex);
        const j = end === -1 ? s.length : end;
        out += hlCss(s.slice(re.lastIndex, j));
        re.lastIndex = j;
      } else if (/^<script\b/i.test(t)) {
        const end = s.toLowerCase().indexOf('</script', re.lastIndex), j = end === -1 ? s.length : end;
        out += hlJs(s.slice(re.lastIndex, j));
        re.lastIndex = j;
      }
    }
    i = re.lastIndex;
  }
  if (i < s.length) out += esc(s.slice(i));
  return out;
}

export function hlBash(code) {
  return String(code).split('\n').map((line) => {
    if (/^\s*#/.test(line)) return span('com', line);
    return line.replace(/("[^"]*"|'[^']*'|\s--?[\w-]+|\S+|\s+)/g, (tok, _a, off) => {
      if (/^\s+$/.test(tok)) return tok;
      if (/^["']/.test(tok)) return span('str', tok);
      if (/^\s--?[\w-]+$/.test(tok)) return esc(tok[0]) + span('flag', tok.slice(1));
      const before = line.slice(0, off).trim();
      if (!before) return span('kw', tok);
      if (/^(git|npm|cd|gh)$/.test(before.split(/\s+/)[0]) && before.split(/\s+/).length === 1) return span('attr', tok);
      return esc(tok);
    });
  }).join('\n');
}

export function hlTree(code) {
  return String(code).split('\n').map((line) => {
    const m = line.match(/^([\s│├└─]*)(.*)$/);
    const name = m[2];
    return span('tree', m[1]) + (name.endsWith('/') ? span('dir', name) : /\.\w+$/.test(name) ? span('str', name) : esc(name));
  }).join('\n');
}

// JS / TS / JSX / NestJS
const JS_KW = new Set('const let var function return if else for while of in new class extends import export from default async await try catch finally throw typeof instanceof switch case break continue this null undefined true false type interface as readonly public private protected static implements enum void keyof'.split(' '));
const JS_TOKEN = /(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|(`(?:\\.|[^`\\])*`|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(\b\d[\d_.]*\b)|(<\/?[A-Za-z][\w.]*)|(@\w+)|([A-Za-z_$][\w$]*)(?=\s*\()|([A-Za-z_$][\w$]*)|([+\-*/%=<>!?&|](?:[+\-*/%=>!?&|]|<(?!\/?[A-Za-z]))*)/g; // знаки останавливаются перед тегом: «утро!</button>»

export function hlJs(code) {
  let out = '', last = 0;
  for (const m of String(code).matchAll(JS_TOKEN)) {
    out += esc(code.slice(last, m.index));
    const [t, com, str, num, tag, deco, fn, word, op] = m;
    // «createContext<HomeValue>»: после имени это тип, а не тег (02.01)
    if (tag && /^<(?:[A-Z]|(?:string|number|boolean|unknown|any|void|null)$)/.test(tag) && /[\w$]/.test(code[m.index - 1] || '')) { out += span('punc', '<') + (/[A-Z]/.test(tag[1]) ? span('attr', tag.slice(1)) : esc(tag.slice(1))); last = m.index + t.length; continue; }
    const cls = com ? 'com' : str ? 'str' : num ? 'num' : tag ? 'tag' : deco ? 'dir' : fn ? (JS_KW.has(fn) ? 'imp' : 'sel') : JS_KW.has(word) ? 'imp' : word && /^[A-Z]/.test(word) ? 'attr' : op ? 'punc' : '';
    out += cls ? span(cls, t) : esc(t);
    last = m.index + t.length;
  }
  return out + esc(String(code).slice(last));
}

const looksLikeJs = (s) => /\b(const|let|function|return|import|export|class(?!\s*=)|interface|async|await)\b|=>|\bconsole\.|@[A-Z]\w*\(/.test(s);

export function detectLang(code) {
  const s = String(code);
  if (/[├└]──/.test(s)) return 'tree';
  // дерево отступами (bereg/ ↵  img/logo.svg): только имена и пути, хотя бы одна папка «…/» — не код (29.11, как в презентации)
  { const ls = s.split('\n').filter((l) => l.trim()).map((l) => l.trim().split(/\s+(?:←|✓|✗|#\s|\/\/)|\s{2,}/)[0]);
    if (ls.length > 1 && ls.some((l) => l.endsWith('/')) && ls.every((l) => /^[\wа-яё.\-/]+$/i.test(l))) return 'tree'; }
  if (/^(FROM|WORKDIR|COPY|RUN|CMD|EXPOSE|ENV|USER)\s/m.test(s) || (/^\s*[\w-]+:\s*$/m.test(s) && !/[;{}<()]/.test(s))) return 'conf';
  if (/^\s*(git|npm|npx|gh|node|docker|curl)\s/m.test(s) && !/[<{]/.test(s)) return 'bash';
  if (looksLikeJs(s)) return 'js';
  const hasTag = /<\/?[a-zA-Zа-яА-ЯёЁ!]/.test(s);
  const hasCss = /[{}]/.test(s) || /^\s*[\w-]+\s*:\s*[^;]+;\s*$/m.test(s);
  if (hasTag && hasCss) return 'mixed';
  if (hasCss) return 'css';
  if (hasTag) return 'html';
  return 'text';
}

// Смешанные фрагменты (HTML + CSS в одном вопросе): подсвечиваем блоками по пустым строкам.
// Dockerfile и compose.yaml (02.01, уроки по выбору): команда заглавными, ключ с двоеточием, строки, числа, заметки после #
export function hlConf(code) {
  return String(code).split('\n').map((line) => {
    let out = '', last = 0;
    for (const m of line.matchAll(/^(\s*)([A-Z]{2,})(?=\s)|^(\s*(?:- )?)([\w.-]+)(:)(?=\s|$)|(\s#.*$|^\s*#.*$)|("[^"]*"|'[^']*')|(\s--?[\w-]+)|(\$\{[^}]*\})|([\w.-]*[A-Za-z_-][\w.-]*)|(\d+(?:[.:]\d+)*)(?![\w-])/g)) {
      out += esc(line.slice(last, m.index)); last = m.index + m[0].length;
      if (m[2]) out += m[1] + span('kw', m[2]);
      else if (m[4]) out += esc(m[3]) + span('attr', m[4]) + span('punc', m[5]);
      else if (m[6]) { out += span('com', m[6]); }
      else if (m[10]) out += esc(m[10]); // слово целиком: цифру внутри него (node24) не красим. Запись «не после буквы» старые iPhone не знают
      else out += m[7] ? span('str', m[7]) : m[8] ? m[8][0] + span('flag', m[8].slice(1)) : span(m[9] ? 'attr' : 'num', m[0]);
    }
    return out + esc(line.slice(last));
  }).join('\n');
}

export function highlight(code, lang) {
  const l = lang || detectLang(code);
  if (l === 'css') return hlCss(code);
  if (l === 'html') return hlHtml(code);
  if (l === 'bash') return hlBash(code);
  if (l === 'conf') return hlConf(code);
  if (l === 'ignore') return String(code).split('\n').map((x) => (x.trim() ? span(x.startsWith('#') ? 'com' : 'str', x) : x)).join('\n'); // .gitignore, .dockerignore: имя в строке
  if (l === 'tree') return hlTree(code);
  if (l === 'js' || l === 'ts' || l === 'jsx' || l === 'tsx') return hlJs(code);
  if (l === 'mixed') {
    return String(code).split(/(\n\s*\n)/).map((part) => {
      if (/^\n\s*\n$/.test(part)) return part;
      return /<\/?[a-zA-Z!]/.test(part) && !/^\s*[.#\w-][^<]*\{/.test(part) ? hlHtml(part) : hlCss(part);
    }).join('');
  }
  return esc(code);
}

// язык по имени файла: одна таблица на практику, проект урока, просмотр задания и работы учеников
const FILE_LANG = { html: 'html', htm: 'html', css: 'css', js: 'js', mjs: 'js', jsx: 'js', ts: 'js', tsx: 'js', mts: 'js', json: 'js', prisma: 'js', sh: 'bash', dockerfile: 'conf', conf: 'conf', dockerignore: 'ignore', gitignore: 'ignore', yaml: 'conf', yml: 'conf', env: 'conf' };
export const fileLang = (name) => FILE_LANG[String(name).split(/[./]/).pop().toLowerCase()] || 'text';

// Код внутри русской фразы без кавычек-меток («Как: const a = 5; потом a + 1»): так записаны шаги заданий, вопросы, варианты и пояснения.
// Кусок фразы без русских букв делится на предложения и «слово: значение», дальше решает вид куска, а не список слов (02.01):
// знаки кода, имя строчными буквами (total, filter, h1) и запись с большой буквой внутри это код; CSS, Live Server, 12:30 нет
const CSS_PROP = /^(?:--[\w-]+|[a-z]+(?:-[a-z]+)+|color|background|border|margin|padding|width|height|display|position|top|right|bottom|left|gap|flex|grid|float|clear|font|opacity|overflow|transition|transform|animation|cursor|content|order|inset|outline|visibility|filter)$/;
// целые куски: строка в кавычках, элемент с текстом (<h1>Кофейня</h1>), скобки без русских слов вне строк
const STR = String.raw`"[^"\n]*"|'[^'\n]*'`;
const ATOM = new RegExp(String.raw`"[^"\n]*"|` + '`[^`\\n]*`' + String.raw`|'[^'\n]*'|<([a-z][\w-]*)(?:\s[^<>]*)?>(?![\s,.:;])[^\n]*?</\1>|<[а-яё][^<>\n]*>|\{(?:${STR}|[^{}а-яё])*\}|\((?:${STR}|[^()а-яё])*\)`, 'iy');
const CODE_SIGN = /[<>{}[\]]|^else if$|^\.{3}[a-z]|\w:\/\/|^\.{1,2}\/$|![a-z]|(?:^|\s|^[a-z][\w-]*)::?[a-z]|[-+*/]=|^[a-z][\w$]*\??: (?:["'`]|(?:string|number|boolean|unknown|any|void|never)\b)|^[\w-]+:\s.*;|=.*\w|\w.*=|=[=>]|&&|\|\||--[a-z]|#[\da-f]{6}\b|\w\(|(?:^|\s)[.#@][a-z]|\.{0,2}\/[\w.]+\.\w|[a-z]\w*\.[a-z]|^(?:git|npm|npx|node|cd|mkdir) \S/i;
const CODE_WORD = /\b(?:const|let|return|function|import|export|await|new|typeof) (?!\()|[a-z][\w$.]*\)? [-+*/%] |(?:^|[\s\w])\/[a-z]|\b(?!macOS|iPhone|iPad|iOS)[a-z]+[A-Z]\w*|\b(?:null|undefined|true|false|NaN)\b/; // const dishes, sum / 10, /products, forEach
const CODE_NAME = /^[a-z_$][\w$]*(?:-[a-z]\w*)*$/, PRODUCT = /^[A-Z]\w*\.js$/; // total, flex-wrap; Node.js
// «color: red», «name: "Чай"», «price: number» одна запись; «rest: 3000», «CSS: #» слово, двоеточие и что-то ещё
const isPair = (word, value) => CSS_PROP.test(word) || /Error$|^[A-Z][a-z]+-[A-Z]/.test(word) || /^[a-z]/.test(word) && /^(?:["'`[{]|(?:string|number|boolean|unknown|any|void|never)\b|[^а-яё]*;)/i.test(value);
const isCode = (c) => !PRODUCT.test(c) && !CODE_NAME.test('-' + c) && (CODE_NAME.test(c) && !/^(?:macOS|iPhone|iPad|iOS)$/.test(c) || /^#$|^[-−]\d+$/.test(c) || CODE_SIGN.test(c) || CODE_WORD.test(c) || CSS_PROP.test(c.split(/:\s/)[0]) && /^[\w-]+:\s*\S/.test(c) || /^[A-Z][a-z]+-[A-Z][a-z]+: \S/.test(c) || CSS_PROP.test(c.split(' ')[0]) && /^[\w-]+ -?[\d.]+[a-z%]*(?: |$)/.test(c)); // Content-Type: …, padding 10px
const depth = (c) => { const t = c.replace(/"[^"\n]*"|`[^`]*`|'[^'\n]*'/g, ''); return (t.match(/[([{]/g) || []).length - (t.match(/[)\]}]/g) || []).length; }; // сколько скобок открыто
// куски фразы, где может стоять код: [начало, конец]
function latinRuns(s) {
  const out = [];
  for (let i = 0, from = -1; i <= s.length; i++) {
    const ch = s[i] || '«', left = from < 0 ? '' : s.slice(from, i), next = s.slice(i + 1);
    ATOM.lastIndex = i;
    const atom = ch === "'" && /[a-z]/i.test(s[i - 1] || '') ? null : ATOM.exec(s), after = atom ? s.slice(ATOM.lastIndex) : '';
    // скобка русской фразы «(поможет gradeOf)», «(.hero p)», а не вызов, условие или стрелка
    const aside = ch === '(' && /^$|[\s(]$/.test(left) && !/(?:\b(?:if|for|while|switch|catch|return|function)|[=,&|+*/%<>?:!({[-])\s*$/.test(left) && !/^(?:\s*=>|\.[a-z]|\s*[*/%&|=+]\s*[\w"'(])/.test(after);
    if (atom && !aside) { if (from < 0) from = i; i = ATOM.lastIndex - 1; continue; }
    const open = depth(left), word = ch === ':' && /^\s/.test(next) && open <= 0 && !/\b(?:const|let|var) [\w$]+$/.test(left) && left.match(/[\w$-]+\??$|[|&="']$/)?.[0];
    const stop = /[а-яё«»"`—–→]/i.test(ch) || aside || ch === ')' && open <= 0 || ch === '.' && /^\s/.test(next) || word && !isPair(word.replace('?', ''), next.trimStart());
    if (!stop) { if (from < 0) from = i; continue; }
    if (from >= 0) out.push([from, i]);
    from = -1;
  }
  return out;
}
// «a, b» и строки вне скобок и кавычек по отдельности: [кусок, разделитель, кусок…]; у transition и font-family запятая внутри значения
function listParts(code) {
  const out = [''];
  if (/^(?:transition|animation|font-family|background|box-shadow|grid|will-change)[\w-]*:/.test(code)) return [code];
  for (let x of code.match(/"[^"\n]*"|`[^`]*`|'[^'\n]*'|>;\s+(?=<)|,\s+|\s*\n\s*|[^]/g) || []) {
    if (/^>;/.test(x)) { out[out.length - 1] += '>'; x = x.slice(1); }
    if (depth(out.join('')) <= 0 && /^(?:[,;]\s+|\s*\n\s*)$/.test(x)) out.push(x, ''); else out[out.length - 1] += x;
  }
  return out;
}
// вся строка код: русские слова только в строках, комментариях и между тегами
const wholeCode = (s) => isCode(s) && (/^<[a-z!][^<>]*>(?!\s*[,.:;)—–]|[ ]+[а-яё])[^]*>$/i.test(s) && !/^<([a-z][\w-]*)[^>]*>[^]*?<\/\1>\s+[а-яё]/i.test(s) || !/[а-яё«»—]|\.(?:\s|$)/i.test(s.replace(/"[^"\n]*"|'[^'\n]*'|`[^`]*`|\/\/.*|\/\*[^]*?\*\//g, '""')));
const paintCode = (code, lang) => {
  const l = lang || detectLang(code), html = highlight(code, l === 'mixed' ? 'html' : l !== 'text' ? l : /^(?:[.#@][a-z]|[\w-]+:\s)/i.test(code) ? 'css' : 'js');
  return `<code>${html.includes('<span') ? html : `<span class="tk-sel">${html}</span>`}</code>`;
};
// знаки фразы вокруг кода: [до, код, после]. «repeat(4, 1fr) 10 карточек»: 10 уже слово фразы. Без «взгляда назад» в регулярке: его не знает iOS 15
const edges = (s, item) => {
  if (item) { const [a, code, b] = edges(s.replace(/\s\d+$/, '')); return [a, code, b + s.match(/\s\d+$/)[0]]; } // «Update index.html 3) Снова»: 3 это номер пункта (02.01)
  const a = s.match(/^(?:[\s,;)]|:(?!:?[a-z])|(?!\.{1,2}\/|\.{3}[a-z]|\.[a-z])\.)*/i)[0];
  for (let k = a.length; ; k++) {
    const m = s.slice(k).match(/^( \d+)?( [=+*/-])?(\?)?[\s,.:(]*$/);
    if (m && !(m[1] && s[k - 1] !== ')') && !(m[3] && s[k + (m[1] || '').length + (m[2] || '').length - 1] === '?')) return [a, s.slice(a.length, k), s.slice(k)];
  }
};
// скобка, открытая раньше, ещё не закрыта; «1)», «2)» скобок не закрывают
const inBrackets = (s) => { let n = 0; for (const c of s) n = c === '(' ? n + 1 : c === ')' ? Math.max(0, n - 1) : n; return n > 0; };
export const codeInText = (t, lang) => {
  const s = String(t ?? '');
  if (wholeCode(s)) return paintCode(s, lang);
  const runs = latinRuns(s);
  const near = new Set(runs.flatMap(([a, b]) => listParts(s.slice(a, b))).filter((x) => isCode(x.trim())).join(' ').match(/\b(?:[a-z_$]|[A-Z]\w)[\w$]*/g)); // имя из кода этой же фразы («say(name) … вызовите say») — тоже код
  let out = '', last = 0;
  for (const [from, to] of runs) {
    let [a, code, b] = edges(s.slice(from, to), s[to] === ')' && /\S\s\d+$/.test(s.slice(from, to)) && !inBrackets(s.slice(0, to)));
    if (code.endsWith(';') && CODE_NAME.test(code.slice(0, -1))) { code = code.slice(0, -1); b = ';' + b; } // «после gap; проценты»
    out += esc(s.slice(last, from) + a);
    // «map, filter»: каждое имя отдельно; «CSS, .card»: код только .card
    out += listParts(code).map((x, i) => (i % 2 || !isCode(x) && !near.has(x) ? esc(x) : paintCode(x, lang))).join('');
    out += esc(b);
    last = to;
  }
  return out + esc(s.slice(last));
};

const FILE_LABEL = { html: 'index.html', css: 'styles.css', mixed: 'index.html · styles.css', js: 'script.js', ts: 'index.ts', jsx: 'App.jsx', tsx: 'App.tsx', bash: 'Терминал', tree: 'Папка проекта', text: 'Схема' };

export function codeWindow(code, { lang, label, extraClass = '' } = {}) {
  const l = lang || detectLang(code);
  return `<div class="code-window ${extraClass}"><div class="window-head"><span>${esc(label || FILE_LABEL[l] || '')}</span><span class="window-dots" aria-hidden="true">● ● ●</span></div><pre>${highlight(code, l)}</pre></div>`;
}

// Цвет кода без рамок: там, где шрифт кода уже стоит у всей строки
export const inlineCode = (text) => codeInText(text).replace(/<\/?code>/g, '');

// Текст вопроса, вариант, пояснение: `код` в обратных кавычках и код без них, оба в рамке. literal: кавычки сами часть кода (`Привет, ${name}!`)
const framed = (html) => html.replaceAll('<code>', '<code class="inline-code">');
export const textHtml = (s, { lang, literal } = {}) => framed(literal ? codeInText(s, lang)
  : String(s ?? '').split(/`([^`]+)`/).map((p, i) => (i % 2 ? paintCode(p, lang) : codeInText(p, lang))).join(''));
// Варианты одного вопроса одним видом (02.01: шрифтом кода стоял один верный): во всех только код → code: true, html без рамок; иначе фразы, код в них в рамке; значение «15» рядом с NaN в такой же рамке
const VALUE = /^(?:-?[\d.]+|"[^"]*"|'[^']*'|\[[^\]]*\])$/;
export function answersHtml(list, { lang, literal } = {}) {
  const bare = list.map((s) => (literal ? String(s) : String(s).replace(/^`([^`]+)`$/, '$1')));
  const some = bare.some(wholeCode), code = some && bare.every((s) => wholeCode(s) || !/[а-яё]/i.test(s));
  return { code, html: code ? bare.map((s) => paintCode(s, lang).replace(/^<code>|<\/code>$/g, '')) : list.map((s, i) => (some && VALUE.test(bare[i]) ? framed(paintCode(bare[i], lang)) : textHtml(s, { lang, literal }))) };
}

// ───────────── Цветной код в обычном поле ввода: поверх поля раскрашенная копия (code.css). Раскладку не меняет: копия вне потока.
// lang: язык или функция, которая его вернёт (у практики файл меняется). Возвращает «перерисовать»: звать после field.value = …
export function tintField(field, lang) {
  const pre = document.createElement('pre'), from = getComputedStyle(field);
  pre.className = 'code-tint';
  pre.setAttribute('aria-hidden', 'true');
  for (const k of ['fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing', 'tabSize', 'textIndent', 'fontVariantLigatures', 'fontFeatureSettings', 'boxSizing']) pre.style[k] = from[k];
  if (getComputedStyle(field.parentElement).position === 'static') field.parentElement.style.position = 'relative';
  field.after(pre);
  field.classList.add('code-over');
  const place = () => {
    const css = getComputedStyle(field), bar = field.offsetWidth - field.clientWidth - parseFloat(css.borderLeftWidth) - parseFloat(css.borderRightWidth);
    Object.assign(pre.style, { left: field.offsetLeft + 'px', top: field.offsetTop + 'px', width: field.offsetWidth + 'px', height: field.offsetHeight + 'px', borderWidth: css.borderWidth,
      whiteSpace: css.whiteSpace, overflowWrap: css.overflowWrap, padding: css.padding, paddingRight: parseFloat(css.paddingRight) + Math.max(0, bar) + 'px' });
    sync();
  };
  const sync = () => { pre.scrollTop = field.scrollTop; pre.scrollLeft = field.scrollLeft; };
  const paint = () => { pre.innerHTML = highlight(field.value, typeof lang === 'function' ? lang() : lang) + '\n'; place(); };
  field.addEventListener('input', paint);
  field.addEventListener('scroll', sync);
  if (window.ResizeObserver) new ResizeObserver(place).observe(field);
  paint();
  return paint;
}

// ───────────── Редактор кода с подсветкой
export function createEditor(host, { value = '', lang = 'html', placeholder = '', onInput, onPaste } = {}) {
  host.innerHTML = `<div class="editor"><div class="gutter" aria-hidden="true"><div></div></div><div class="area"><pre aria-hidden="true"></pre><textarea spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" aria-label="Редактор кода" placeholder="${esc(placeholder)}"></textarea></div></div>`;
  const ta = host.querySelector('textarea');
  const pre = host.querySelector('pre');
  const gutter = host.querySelector('.gutter > div');
  ta.value = value;
  const paint = () => {
    pre.innerHTML = `${highlight(ta.value, lang)}\n`;
    const lines = ta.value.split('\n').length;
    if (gutter.childElementCount !== lines) gutter.innerHTML = Array.from({ length: lines }, (_, i) => `<div>${i + 1}</div>`).join('');
    sync();
  };
  const sync = () => {
    pre.scrollTop = ta.scrollTop;
    pre.scrollLeft = ta.scrollLeft;
    gutter.style.transform = `translateY(${-ta.scrollTop}px)`;
  };
  ta.addEventListener('scroll', sync);
  ta.addEventListener('input', () => { paint(); onInput?.(ta.value); });
  if (onPaste) ta.addEventListener('paste', onPaste);
  ta.addEventListener('keydown', (e) => {
    const { selectionStart: s, selectionEnd: en, value: v } = ta;
    if (e.key === 'Tab') {
      e.preventDefault();
      if (e.shiftKey) {
        const ls = v.lastIndexOf('\n', s - 1) + 1;
        if (v.slice(ls, ls + 2) === '  ') { ta.setRangeText('', ls, ls + 2, 'preserve'); ta.selectionStart = ta.selectionEnd = Math.max(ls, s - 2); }
      } else ta.setRangeText('  ', s, en, 'end');
      ta.dispatchEvent(new Event('input'));
    } else if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey) {
      const ls = v.lastIndexOf('\n', s - 1) + 1;
      const indent = v.slice(ls).match(/^[ \t]*/)[0];
      const prev = v.slice(0, s).trimEnd();
      const opens = /\{$/.test(prev) || (/<[a-zA-Z][^>]*>$/.test(prev) && !/<\/[^>]+>$/.test(prev) && !/\/>$/.test(prev) && !/<(img|br|meta|link|input|hr)\b[^>]*>$/i.test(prev));
      const next = v.slice(en);
      const closesNext = /^\s*(\}|<\/)/.test(next);
      e.preventDefault();
      if (opens && closesNext) {
        ta.setRangeText(`\n${indent}  \n${indent}`, s, en, 'start');
        ta.selectionStart = ta.selectionEnd = s + indent.length + 3;
      } else ta.setRangeText(`\n${indent}${opens ? '  ' : ''}`, s, en, 'end');
      // setRangeText не прокручивает к курсору: новая строка видна с начала и целиком
      const css = getComputedStyle(ta), bottom = ta.value.slice(0, ta.selectionStart).split('\n').length * parseFloat(css.lineHeight) + parseFloat(css.paddingTop) + parseFloat(css.paddingBottom);
      ta.scrollLeft = 0;
      ta.scrollTop = Math.max(ta.scrollTop, bottom - ta.clientHeight);
      ta.dispatchEvent(new Event('input'));
    }
  });
  // Закрывающая «}» или «</…» на пустой строке — убираем один уровень отступа.
  ta.addEventListener('input', (e) => {
    if (e.inputType !== 'insertText' || !(e.data === '}' || e.data === '/')) return;
    const s = ta.selectionStart;
    const v = ta.value;
    const ls = v.lastIndexOf('\n', s - 1) + 1;
    const line = v.slice(ls, s);
    if (/^ {2,}(\}|<\/)$/.test(line)) {
      ta.setRangeText('', ls, ls + 2, 'preserve');
      ta.selectionStart = ta.selectionEnd = s - 2;
      paint();
      onInput?.(ta.value);
    }
  });
  paint();
  return { textarea: ta, get value() { return ta.value; }, focus: () => ta.focus() };
}

// ───────────── Интерфейс
// action — { label, run }: кнопка в сообщении (например «Вернуть»): обратимое действие — без вопроса «вы уверены?», но с отменой (NN/g)
export function toast(text, ms = 3500, action) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.setAttribute('role', 'status');
  el.textContent = text;
  if (action) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'toast-act'; b.textContent = action.label;
    b.onclick = () => { el.remove(); action.run(); };
    el.append(' ', b);
  }
  document.body.append(el);
  setTimeout(() => el.remove(), ms);
  return el;
}

// Действие по кнопке или форме (25.12): второе нажатие, пока идёт первое, не отправляет ещё раз; отказ сервера виден, а не молчит.
export async function once(el, run) {
  if (el._busy) return;
  const b = el.matches('form') ? el.querySelector('button:not([type=button])') : el;
  el._busy = true; if (b) b.disabled = true;
  try { return await run(); } catch (e) { toast(e.message); } finally { el._busy = false; if (b) b.disabled = false; }
}

// Кнопка ждёт сервер (02.01: при слабой сети она молчала до 35 секунд): если ответа нет 0,6 секунды, на ней слово; ширина прежняя. Возвращает «как было»
export function busy(b, text) {
  const was = b.textContent;
  b.style.minWidth = b.getBoundingClientRect().width + 'px'; b.disabled = true;
  const t = setTimeout(() => { b.textContent = text; }, 600);
  return () => { clearTimeout(t); b.textContent = was; b.style.minWidth = ''; b.disabled = false; };
}

// Перерисовка на месте не теряет чужую работу (25.12; у менеджера то же делает keepPlace): снять перед innerHTML, вызвать результат после.
// Возвращаются набранное и отмеченное в полях, открытые пояснения, прокрутка таблиц и страницы, место курсора.
// Форма, которую сейчас отправляют (once), не возвращается: её поля уже сохранены
export function keepWork(root) {
  const list = (sel, key) => { const n = {}; return $$(sel, root).map((el) => { const k = key(el); n[k] = (n[k] || 0) + 1; return [k + '|' + n[k], el]; }); };
  const fields = () => list('input, textarea, select', (el) => { const f = el.closest('form, [data-work]'); return [f ? f.id || JSON.stringify(f.dataset) : '', el.id || el.name, /radio|checkbox/.test(el.type) ? el.value : ''].join('|'); }).filter(([, el]) => el.type !== 'file');
  const folds = () => list('details:not(.gp-menu)', (d) => d.id || (d.querySelector('summary')?.textContent || '').replace(/: \d+/, ''));
  const wide = () => list('.table-wrap', () => 'w');
  const tick = (el) => /radio|checkbox/.test(el.type);
  const changed = (el) => (tick(el) ? el.checked !== el.defaultChecked : el.tagName === 'SELECT' ? el.selectedIndex !== Math.max(0, [...el.options].findIndex((o) => o.defaultSelected)) : el.value !== el.defaultValue);
  const was = new Map(fields().filter(([, el]) => !el.form?._busy && changed(el)).map(([k, el]) => [k, tick(el) ? el.checked : el.value]));
  const at = fields().find(([, el]) => el === document.activeElement)?.[0];
  const open = new Set(folds().filter(([, d]) => d.open).map(([k]) => k));
  const left = new Map(wide().map(([k, el]) => [k, el.scrollLeft]));
  const y = scrollY;
  return () => {
    for (const [k, el] of fields()) {
      if (was.has(k)) { if (tick(el)) el.checked = was.get(k); else if (el.tagName !== 'SELECT' || [...el.options].some((o) => o.value === was.get(k))) el.value = was.get(k); }
      if (k === at) el.focus({ preventScroll: true });
    }
    for (const [k, d] of folds()) if (open.has(k)) d.open = true;
    for (const [k, el] of wide()) if (left.get(k)) el.scrollLeft = left.get(k);
    if (scrollY !== y) scrollTo(0, y);
  };
}
// Обновление по таймеру: то же самое не перерисовываем, новое — с keepWork. true — содержимое сменилось (обработчики внутри повесить заново)
export function swap(box, html) {
  if (box._html === html && box._first === box.firstChild) return false;
  const back = keepWork(box);
  box.innerHTML = html;
  box._html = html; box._first = box.firstChild;
  back();
  return true;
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
    // окно убираем после того, как вызвавший прочитал поля окна (причина отметки и т. п.): await продолжается раньше setTimeout;
    // до удаления оно уже не «.overlay» и скрыто (в фоновой вкладке таймер может ждать секунду: следующее окно не спутать со старым).
    // 22.12: раньше окно удалялось до ответа, и «Отметить» на странице урока всегда отправляло пустую причину (сервер отказывал)
    const done = (v) => { wrap.className = ''; wrap.hidden = true; document.removeEventListener('keydown', onKey, true); resolve(v); setTimeout(() => wrap.remove()); };
    const onKey = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); done(false); }
      if (e.key !== 'Tab') return;
      // Tab ходит по кругу внутри окна: раньше уходил на страницу под ним (02.01)
      const all = $$('a[href], button, input, select, textarea', wrap).filter((x) => !x.disabled && x.getClientRects().length), edge = e.shiftKey ? all[0] : all.at(-1);
      if (document.activeElement === edge || !wrap.contains(document.activeElement)) { e.preventDefault(); (e.shiftKey ? all.at(-1) : all[0]).focus(); }
    };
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
export const gradeOf = (p) => (p >= 85 ? 'Отлично' : p >= 70 ? 'Хорошо' : p >= 50 ? 'Удовлетворительно' : 'Не сдано');

export function fmtTime(ms) {
  if (!ms) return '—';
  return new Date(ms).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}

export function fmtLeft(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

export const IG_URL = 'https://www.instagram.com/microstudio_official/';
// Подпись разработчика со ссылкой на Instagram
// значок Instagram контуром, цветом текста: в плашке на цветной плитке, в тихой подписи рядом со словами
const IG_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" stroke="none"/></svg>';
export const credit = () => `<a class="credit" href="${IG_URL}" target="_blank" rel="noopener" title="MicroStudio в Instagram"><span class="ig">${IG_ICON}</span><span>Сайт разработан <b>MicroStudio</b></span></a>`;

// Тихая подпись одной строкой, без плашки (01.12, Кирилл: «водяной знак… конечно не навязчиво», согласовано с компанией):
// кабинеты, вход, программа. Адрес и название — только здесь (IG_URL); где подпись обязана стоять, проверяет tests/platform.test.js
export const creditLine = () => `<a class="credit quiet" href="${IG_URL}" target="_blank" rel="noopener" title="MicroStudio в Instagram">${IG_ICON}Разработано <b>MicroStudio</b></a>`;

// Код в вопросе теста урока — без шапки окна
export const codeBlock = (code, lang) => `<pre class="qz-code"><code>${highlight(code, lang)}</code></pre>`;

// `код` в тексте вопроса → инлайн-код
export const rich = (s) => String(s ?? '').split(/`([^`]+)`/).map((p, i) => (i % 2 ? framed(paintCode(p)) : esc(p))).join('');

export const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* приватный режим */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* */ } },
};

// Постоянный номер браузера ученика (не личные данные): видно, если под одним именем проходят с разных устройств
export function deviceId() {
  let d = store.get('mlp_device');
  if (!d) {
    d = crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now();
    store.set('mlp_device', d);
  }
  return d;
}

// Вход номером телефона и паролем кабинета (первый раз 0000) на тесте урока, экзамене и отметке по QR. С 26.12 единственный путь:
// старый код ученика из 6 цифр убран (Кирилл: «старый код… вообще не нужен. Теперь чисто по логину паролю»). Вход привязывает этот браузер к ученику (POST /api/account/state с номером устройства → groups.bindDevice),
// дальше страница узнаёт его по устройству, как после кода. Тот же путь на уроке: web/app/attend.js askAccount
export const accountBox = () => `<div class="acc-box" style="margin-top:10px">
  <input class="input" id="accMail" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" inputmode="tel" placeholder="Номер телефона" maxlength="200" aria-label="Номер телефона">
  <input class="input" id="accPass" type="password" autocomplete="current-password" placeholder="Пароль (первый раз 0000)" maxlength="200" style="margin-top:8px" aria-label="Пароль">
  <div class="error hidden" id="accErr" role="alert" style="margin-top:8px"></div>
  <button class="action" type="button" id="accGo" style="margin-top:10px">Войти</button>
  <small class="field-hint" style="display:block;margin-top:10px">Не входит или забыли пароль? <a href="https://wa.me/996990311113?text=${encodeURIComponent('Здравствуйте! Не могу войти в MetaLabs.')}" target="_blank" rel="noopener" style="text-decoration:underline">Напишите менеджеру в WhatsApp</a></small></div>`;
export function wireAccountBox(onReady) {
  const go = document.getElementById('accGo'), err = document.getElementById('accErr');
  if (!go) return;
  const say = (t) => { err.textContent = t; err.classList.toggle('hidden', !t); };
  const post = async (path, body) => {
    const r = await fetch('/api/account/' + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), cache: 'no-store', signal: AbortSignal.timeout?.(35_000) }).catch(() => { throw new Error('Нет связи: попробуйте ещё раз.'); });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || 'Не получилось войти');
    return d;
  };
  const run = async () => {
    const mail = document.getElementById('accMail').value, pass = document.getElementById('accPass').value;
    if (go.disabled) return; // Enter второй раз, пока входим
    if (!mail.trim() || !pass) return say('Введите номер телефона и пароль.');
    go.disabled = true; say('');
    try {
      const { a, p } = await post('login', { login: mail, password: pass });
      if (!a) throw new Error(p ? 'Это номер родителя. Ученику — номер, который он оставил школе.' : 'Не получилось войти'); // как на уроке (attend.js)
      forgetStudent(); // общий компьютер: следы прежнего ученика вошедшему не достаются (02.01)
      store.set('mlp_acc', a);
      const st = await post('state', { a, device: deviceId() });
      if (st.step === 'ready') { store.set('mlp_me', st.k); store.set('mlp_who', st.who || ''); go.disabled = false; return onReady(st); }
      say(st.step === 'code' ? 'Этот аккаунт не связан со школой. Войдите номером телефона, который вы оставили школе.'
        : st.step === 'name' ? 'Откройте кабинет и допишите фамилию и имя: один раз.'
        : st.step === 'group' ? 'Менеджер ещё не поставил вас в группу.'
        : st.step === 'blocked' ? 'Доступ приостановлен: ' + (st.reason || 'напишите менеджеру') + '.' : 'Не получилось войти.');
    } catch (x) { say(x instanceof TypeError ? 'Нет связи: попробуйте ещё раз.' : x.message); }
    await new Promise((r) => setTimeout(r, 1500)); // как на уроке (26.12): после отказа не подбирать подряд
    go.disabled = false;
  };
  go.addEventListener('click', run);
  for (const id of ['accMail', 'accPass']) document.getElementById(id).addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.repeat) { e.preventDefault(); run(); } });
}

// Пауза между сменами темы (02.12, Кирилл: «чтобы нельзя было безостановочно менять тему. Пусть лимит будет раз в 2 секунды
// хотя бы, время сам найди подходящее. А то баловаться начинают»; docs/UX.md §5з44). 3 секунды: одна смена и взгляд на экран
// занимают столько же, а ритмично «мигать» темой уже не получается. Пока пауза идёт, на <html> класс theme-wait: кнопка бледная.
// themeTurn() → true: тему менять можно (и пауза началась); false: ещё рано.
// shortcut: пауза одна и та же после каждой смены; растущую (чем чаще меняют, тем дольше) ставить, если 3 секунд окажется мало
export const THEME_PAUSE = 3000;
let themeAt = 0;
export function themeTurn(now = Date.now()) {
  if (now - themeAt < THEME_PAUSE) return false;
  themeAt = now;
  document.documentElement.classList.add('theme-wait');
  setTimeout(() => document.documentElement.classList.remove('theme-wait'), THEME_PAUSE);
  return true;
}
