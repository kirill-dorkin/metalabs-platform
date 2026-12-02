// «Печать кода» в кабинете ученика (02.12, Кирилл: «надо добавить: батлы и тренажер печати»; docs/UX.md §5з46, SPEC.md §7.28).
// Кусок кода из пройденных уроков набирают на скорость. Экран ничего не считает: скорость, точность, рекорд и «похоже на вставку»
// решает сервер (server/services/speed.js), сюда приходит готовый итог. Сравнения с другими нет: соперник это свой рекорд.
// Отступы в начале строк не набирают: сервер их не считает (их ставят по-разному), экран показывает их бледными.
import { esc } from '/app/core.js';

let io = null;      // { get, post, look, render }: запросы и перерисовка кабинета (web/me/me.js)
let T = null;       // { snippet: { id, code }, record: { phone, laptop }, accuracy }
let res = null;     // итог с сервера после набора
let fail = '';
let startAt = 0;    // время первой буквы
let pasted = false;
let busy = false;

export const init = (x) => { io = x; };
const plural = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? few : many);
const device = () => (matchMedia('(pointer: coarse)').matches ? 'phone' : 'laptop'); // рекорд у телефона и ноутбука свой: на экранной клавиатуре скобки набирать дольше
// скорость показываем знаками в минуту, как на слайде «Печатаем код»; сервер хранит «слова» (5 знаков)
const cpm = (wpm) => { const n = Math.round(Number(wpm) * 5); return `${n} ${plural(n, 'знак', 'знака', 'знаков')} в минуту`; };
// код и набранное без отступов и хвостовых пробелов: так же сравнивает сервер (speed.score)
const lines = (s) => String(s || '').replace(/\r/g, '').split('\n');
const norm = (s) => lines(s).map((l) => l.trim()).join('\n');
// пока строку не закончили, пробел в её конце ещё считается: иначе подсветка отставала бы на знак
const live = (s) => lines(s).map((l, i, a) => (i === a.length - 1 ? l.replace(/^\s+/, '') : l.trim())).join('\n');

async function load() {
  fail = ''; res = null; startAt = 0; pasted = false; T = null;
  try { T = await io.get('/speed'); } catch (e) { fail = e.message || 'Нет связи: попробуйте ещё раз'; }
  io.render();
}

// код по знакам: набранное верно, ошибка, текущий знак, остальное бледное; отступ строки бледный и в счёт не идёт
function codeHtml(typed) {
  const t = live(typed);
  let at = 0;
  return lines(T.snippet.code).map((line, n, all) => {
    const body = line.trim(), pad = line.slice(0, line.length - line.trimStart().length);
    const chars = [...body, ...(n < all.length - 1 ? ['\n'] : [])].map((ch) => {
      const cls = at < t.length ? (t[at] === ch ? 'ok' : 'bad') : at === t.length ? 'cur' : 'rest';
      at++;
      return `<span class="${cls}">${ch === '\n' ? '↵\n' : esc(ch)}</span>`;
    }).join('');
    return `<span class="rest">${esc(pad)}</span>${chars}`;
  }).join('');
}

export function html() {
  if (fail && !T) return `<h1 class="sr">Печать кода</h1><p class="me-hint tr-wait">${esc(fail)}</p>`;
  if (!T) return '<h1 class="sr">Печать кода</h1><p class="me-hint tr-wait">Загружаю код…</p>';
  const best = T.record?.[device()];
  if (res) {
    return `<h1 class="sr">Печать кода</h1><section class="tr-card tr-end ty"><h2 class="tr-task">${res.newRecord ? 'Новый рекорд' : res.counted ? 'Набрано' : 'Не засчитано'}</h2>
      <div class="tr-sum"><b>${cpm(res.wpm)}</b><span>точность ${Math.round(res.accuracy * 100)}%</span></div>
      <p class="me-hint" id="tyWhy">${res.why ? esc(res.why) + '.' : res.newRecord ? (res.record === null ? 'Это ваш первый результат.' : `Прежний рекорд: ${cpm(res.record)}.`) : `Ваш рекорд: ${cpm(res.record)}.`}</p>
      <button type="button" class="action" data-ty-next>Ещё код</button></section>`;
  }
  return `<h1 class="sr">Печать кода</h1>${io.look ? '<p class="me-hint tr-wait">Это просмотр кабинета: результат здесь не сохраняется.</p>' : ''}
    <section class="tr-card ty"><p class="tr-mode"><b>Печать кода</b><span>${best ? 'ваш рекорд: ' + cpm(best) : 'рекорда пока нет'}</span></p>
      <h2 class="tr-task">Наберите этот код</h2>
      <pre class="tr-code ty-code" id="tyCode" aria-label="Код, который нужно набрать">${codeHtml('')}</pre>
      <textarea class="tr-input mono" id="tyIn" rows="4" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Набирайте код здесь" placeholder="Печатайте здесь: время пойдёт с первой буквы"></textarea>
      <p class="me-hint">Отступы в начале строк ставить не нужно. Результат засчитывается от ${Math.round((T.accuracy || 0.95) * 100)}% точности.</p>
      ${fail ? `<p class="tr-fail" role="alert">${esc(fail)}</p>` : ''}</section>`;
}

async function finish(typed) {
  if (busy) return;
  busy = true;
  try {
    const r = await io.post('/speed', { snippet: T.snippet.id, typed, ms: Math.max(1000, Date.now() - startAt), device: device(), pasted });
    const d = await r.json().catch(() => ({}));
    if (r.ok) res = d; else fail = d.error || 'Не получилось сохранить: попробуйте ещё раз';
  } catch { fail = 'Нет связи: попробуйте ещё раз'; }
  busy = false;
  io.render();
}

// Поле набора живёт без перерисовки кабинета: иначе на каждой букве терялось бы место ввода. Меняется только подсветка кода
export function bind(root) {
  if (!T && !fail) { load(); return; }
  const input = root.querySelector('#tyIn'), code = root.querySelector('#tyCode');
  if (!input || !code) return;
  const total = norm(T.snippet.code).length;
  input.addEventListener('paste', () => { pasted = true; });
  input.addEventListener('input', () => {
    if (!startAt && input.value.trim()) startAt = Date.now();
    code.innerHTML = codeHtml(input.value);
    input.style.height = 'auto'; input.style.height = input.scrollHeight + 'px'; // поле растёт вместе с кодом
    if (live(input.value).length >= total) { input.disabled = true; finish(input.value); }
  });
}

export function click(e) {
  if (!e.target.closest('[data-ty-next]')) return false;
  load();
  return true;
}
