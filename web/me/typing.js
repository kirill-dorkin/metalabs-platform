// «Печать кода» в кабинете ученика (02.12, Кирилл: «надо добавить: батлы и тренажер печати»; docs/UX.md §5з46, §5з48; SPEC.md §7.28).
// Кусок кода из пройденных уроков набирают на скорость прямо поверх кода (§5з48, Кирилл: «сделай красивую страницу»): набранное
// загорается цветами кода, ошибка красная, место набора отмечено чертой. Невидимое поле ввода лежит поверх кода и ловит клавиши.
// Скорость и точность во время набора считаются здесь только для показа; итог, рекорд и «похоже на вставку» решает сервер
// (server/services/speed.js). Сравнения с другими нет: соперник это свой рекорд.
// Отступы в начале строк не набирают: сервер их не считает (их ставят по-разному), экран показывает их пустыми.
import { esc, highlight, detectLang, waiting } from '/app/core.js';
import { headHtml } from '/me/path.js';
import { judge, needsRussian } from '/project/parts.js'; // верен ли знак, не та ли раскладка: как в проекте урока

let io = null;      // { get, post, look, render }: запросы и перерисовка кабинета (web/me/me.js)
let T = null;       // { snippet: { id, code }, lesson: { name, title }, record: { phone, laptop }, accuracy }
let tint = [];      // цвет кода у каждого знака куска (классы tk- той же подсветки, что в тренажёре)
let res = null;     // итог с сервера после набора
let fail = '';
let spent = 0;      // сколько миллисекунд печатают: паузы дольше 10 секунд не в счёт, как в проекте урока (02.01)
let last = 0;       // когда пришёл последний знак
let errors = 0;     // сколько раз нажат неверный знак: набор дальше не идёт, точность падает (§5з48)
let miss = false;   // последнее нажатие было неверным: текущий знак красный, пока не нажат верный
let busy = false;
let loading = false; // кусок уже спросили: второй ответ не сменит код под руками
// итог набора, который ещё не дошёл до сервера (26.12): связь пропала в момент отправки — набранное не пропадает, итог уходит сам,
// когда браузер снова в сети, и раз в 15 секунд; ученик может нажать «Отправить сейчас».
// shortcut: хранится только в памяти страницы, перезагрузка без связи его теряет; хранить на устройстве, если на уроках это будет случаться
let pend = null;
const RETRY_MS = 15_000;
let retry = 0;

export const init = (x) => { io = x; };
const plural = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? few : many);
const device = () => (matchMedia('(pointer: coarse)').matches ? 'phone' : 'laptop'); // рекорд у телефона и ноутбука свой: на экранной клавиатуре скобки набирать дольше
// скорость показываем знаками в минуту, как на слайде «Печатаем код»; сервер хранит «слова» (5 знаков)
const cpmOf = (wpm) => Math.round(Number(wpm) * 5);
const cpm = (wpm) => { const n = cpmOf(wpm); return `${n} ${plural(n, 'знак', 'знака', 'знаков')} в минуту`; };
// код и набранное без отступов и хвостовых пробелов: так же сравнивает сервер (speed.score)
const lines = (s) => String(s || '').replace(/\r/g, '').split('\n');
const norm = (s) => lines(s).map((l) => l.trim()).join('\n');
// пока строку не закончили, пробел в её конце ещё считается: иначе подсветка отставала бы на знак
const live = (s) => lines(s).map((l, i, a) => (i === a.length - 1 ? l.replace(/^\s+/, '') : l.trim())).join('\n');

// цвет каждого знака: раскрасить кусок обычной подсветкой и снять с неё класс каждого знака. Не сошлось число знаков: без цвета
function tintOf(code) {
  const box = document.createElement('div'), out = [];
  const lang = detectLang(code);
  box.innerHTML = highlight(code, lang === 'mixed' ? 'html' : lang);
  const walk = (node, cls) => node.childNodes.forEach((n) => (n.nodeType === 3 ? [...n.data].forEach(() => out.push(cls)) : walk(n, n.getAttribute?.('class') || cls)));
  walk(box, '');
  return out.length === [...code].length ? out : [];
}

// ученик перешёл в другой раздел (web/me/me.js): прежняя ошибка не мешает загрузить код снова
export const moved = () => { fail = ''; };

async function load() {
  if (loading) return;
  loading = true;
  fail = ''; res = null; T = null;
  try { T = await io.get('/speed'); tint = tintOf(T.snippet.code); } catch (e) { fail = e.message || 'Нет связи: попробуйте ещё раз'; }
  loading = false;
  io.render();
}

// код по знакам: набранное цветом кода, ошибка красным, перед текущим знаком черта, остальное бледное; отступ строки в счёт не идёт
function codeHtml(typed) {
  const t = live(typed), all = lines(T.snippet.code), chars = [...T.snippet.code];
  let at = 0, pos = 0;       // at: номер знака без отступов (как считает сервер), pos: номер знака в самом куске (для цвета)
  return all.map((line, n) => {
    const pad = line.length - line.trimStart().length, body = [...line.trim()];
    pos += pad;
    const html = [...body, ...(n < all.length - 1 ? ['\n'] : [])].map((ch, k) => {
      const color = ch === '\n' ? '' : tint[pos + k] || '';
      const st = at < t.length ? (t[at] === ch ? 'ok' : 'bad') : at === t.length ? (miss ? 'cur bad' : 'cur') : 'rest';
      at++;
      return `<span class="${st}${st !== 'bad' && color ? ' ' + esc(color) : ''}">${ch === '\n' ? '<i>↵</i>\n' : esc(ch)}</span>`;
    }).join('');
    pos += [...line].length - pad + 1; // вся строка и её перевод
    return `${' '.repeat(pad)}${html}`;
  }).join('');
}

// скорость и точность по набранному: только для показа во время набора; итог считает сервер
function liveStats(typed) {
  const a = norm(T.snippet.code), b = live(typed);
  let right = 0;
  for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] === b[i]) right++;
  const min = last ? Math.max(spent, 1000) / 60000 : 0;
  return { speed: min ? Math.round(right / min) : 0, acc: right + errors ? percent(right / (right + errors)) : 100, done: Math.min(1, b.length / a.length) };
}

const percent = (x) => Math.floor(x * 100); // вниз: 94,8% показать как 95% и не засчитать «от 95%» нельзя (02.01)
const hint = () => `Время пойдёт с первой буквы. Неверный знак дальше не пропускает: нажмите верный. Отступы в начале строк ставить не нужно. Засчитывается от ${Math.round((T.accuracy || 0.95) * 100)}% точности.`;
const stat = (id, value, label) => `<div class="ty-stat"><b${id ? ` id="${id}"` : ''}>${value}</b><span>${label}</span></div>`;

export function html() {
  if (fail && !T) return `${headHtml('js/17', 'Печать кода')}<section class="tr-card"><p>${esc(fail)}${io.again(fail)}</p><p class="me-hint">Здесь на скорость печатают код из пройденных уроков.</p></section>`;
  if (!T) return `${headHtml('js/17', 'Печать кода')}${waiting('Загружаю код…')}`;
  const best = T.record?.[device()];
  const from = T.lesson?.name ? `<span class="ty-from">Код из урока <b>${esc(T.lesson.name)}</b>${T.lesson.title ? ` · ${esc(T.lesson.title)}` : ''}</span>` : '';
  const head = headHtml('js/17', 'Печать кода', from);
  if (res) {
    const title = res.newRecord ? 'Новый рекорд' : res.counted ? 'Засчитано' : 'Не засчитано';
    const why = res.why ? esc(res.why) + '.' : res.newRecord ? (res.record === null ? 'Это ваш первый результат.' : `Прежний рекорд: ${cpm(res.record)}.`) : `Ваш рекорд: ${cpm(res.record)}.`;
    return `${head}<section class="tr-card ty ty-end" data-new="${res.newRecord ? 1 : 0}">
      <div class="ty-stats">${stat('', cpmOf(res.wpm), plural(cpmOf(res.wpm), 'знак в минуту', 'знака в минуту', 'знаков в минуту'))}${stat('', percent(res.accuracy) + '%', 'точность')}${stat('', best || res.newRecord ? cpmOf(res.newRecord ? res.wpm : best) : '—', 'ваш рекорд')}</div>
      <div class="ty-pad ty-res"><h2 class="ty-title">${title}</h2><p class="me-hint" id="tyWhy">${why}</p>
        <button type="button" class="action" data-ty-next>Ещё код</button></div></section>`;
  }
  if (pend) return `${head}<section class="tr-card ty ty-end"><div class="ty-pad ty-res" role="status"><h2 class="ty-title">Набор закончен</h2>
    <p class="me-hint">${busy ? 'Сохраняю итог…' : 'Связь пропала. Итог не потерян: он уйдёт сам, когда интернет вернётся.'}</p>
    <button type="button" class="action" data-ty-send${busy ? ' disabled' : ''}>Отправить сейчас</button></div></section>`;
  spent = 0; last = 0; errors = 0; miss = false; // поле рисуется пустым: время и ошибки прошлого захода в новый набор не идут
  return `${head}${io.look ? '<p class="me-hint tr-wait">Это просмотр кабинета: результат здесь не сохраняется.</p>' : ''}
    <section class="tr-card ty">
      <div class="ty-stats">${stat('tySpeed', 0, 'знаков в минуту')}${stat('tyAcc', '100%', 'точность')}${stat('', best ? cpmOf(best) : '—', 'ваш рекорд')}</div>
      <div class="ty-pad"><div class="ty-bar" aria-hidden="true"><i id="tyBar"></i></div>
        <pre class="ty-code" id="tyCode" aria-hidden="true">${codeHtml('')}</pre>
        <textarea class="ty-in" id="tyIn" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Наберите код: ${esc(T.snippet.code)}"></textarea>
        <p class="ty-tap" aria-hidden="true">Нажмите сюда и печатайте</p></div>
      <p class="me-hint" id="tyHint" role="status">${hint()}</p>
      ${fail ? `<p class="tr-fail" role="alert">${esc(fail)}</p>` : ''}</section>`;
}

// итог считается один раз, в момент последней буквы: повторная отправка шлёт то же время, а не время ожидания связи
function finish(typed) {
  if (pend) return;
  pend = { snippet: T.snippet.id, typed, errors, ms: Math.max(1000, spent), device: device() };
  send();
}
async function send() {
  if (busy || !pend) return;
  busy = true; fail = '';
  clearTimeout(retry);
  let lost = false;
  try {
    const r = await io.post('/speed', pend);
    const d = await r.json().catch(() => ({}));
    if (r.ok) { res = d; pend = null; } else if (r.status >= 500) lost = true; else { fail = d.error || 'Не получилось сохранить: попробуйте ещё раз'; pend = null; }
  } catch { lost = true; }
  busy = false;
  if (lost) retry = setTimeout(send, RETRY_MS);
  io.render();
}
addEventListener('online', () => send());

// Поле набора живёт без перерисовки кабинета: иначе на каждой букве терялось бы место ввода. Меняются только подсветка и числа
export function bind(root) {
  if (!T && !fail) { load(); return; }
  if (pend) { root.querySelector('[data-ty-send]').focus({ preventScroll: true }); return; }
  // Enter даёт следующий кусок, но не сразу: после последней строки его жмут по привычке, и «Новый рекорд» исчезал непрочитанным (02.01)
  if (res) { const next = root.querySelector('[data-ty-next]'); setTimeout(() => next.focus({ preventScroll: true }), 1000); return; }
  const input = root.querySelector('#tyIn'), code = root.querySelector('#tyCode');
  if (!input || !code) return;
  const total = norm(T.snippet.code).length, speed = root.querySelector('#tySpeed'), acc = root.querySelector('#tyAcc'), bar = root.querySelector('#tyBar');
  const show = () => { const s = liveStats(input.value); speed.textContent = s.speed; acc.textContent = s.acc + '%'; bar.style.transform = `scaleX(${s.done})`; };
  const note = (text) => { const el = root.querySelector('#tyHint'); el.textContent = text || hint(); el.classList.toggle('tr-fail', !!text); };
  for (const ev of ['paste', 'drop']) input.addEventListener(ev, (e) => { e.preventDefault(); note('Вставлять нельзя: печатайте сами.'); });
  const want = norm(T.snippet.code);
  let good = '';   // набранное без ошибок: неверный знак в поле не остаётся (Кирилл 02.12: «если один раз неправильно, чтобы дальше ученика не пропускало»)
  input.addEventListener('input', () => {
    const now = Date.now(), v = input.value;
    if (last && now - last < 10_000) spent += now - last;
    last = now; miss = false;
    let why = '';
    if (!v.startsWith(good)) { if (want.startsWith(live(v))) good = v; } // стёрли знак: тоже верно
    // пришло несколько знаков сразу (подсказка клавиатуры телефона): верное начало остаётся, всё с первой ошибки отбрасывается
    else for (const ch of v.slice(good.length)) {
      const at = live(good).length, r = judge(want, at, ch);
      if (r === 'ok') good += want[at]; else if (!r) good += ch;
      else { miss = true; if (r === 'bad') errors++; if (r === 'ru' || needsRussian(want[at], ch)) why = (r === 'ru' ? 'Русская раскладка: переключите на английскую' : 'Здесь русские буквы: переключите раскладку на русскую') + (device() === 'phone' ? '.' : ' (Windows: Alt+Shift, Mac: Ctrl+Пробел).'); break; }
    }
    if (v !== good) input.value = good;
    note(why);
    code.innerHTML = codeHtml(good);
    show();
    if (live(good).length >= total) { input.disabled = true; finish(good); }
  });
  // курсор поля всегда в конце: стрелки и щелчок мышью не уводят набор в середину кода
  input.addEventListener('select', () => input.setSelectionRange(input.value.length, input.value.length));
  input.addEventListener('keydown', (e) => { if (/^Arrow|^Home$|^End$|^Page/.test(e.key)) e.preventDefault(); });
  if (device() === 'laptop') input.focus({ preventScroll: true }); // на ноутбуке печатать можно сразу; на телефоне клавиатура только по касанию
}

export function click(e) {
  if (e.target.closest('[data-ty-send]')) { send(); return true; }
  if (!e.target.closest('[data-ty-next]')) return false;
  load();
  return true;
}
