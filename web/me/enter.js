// Вход в кабинет ученика (24.11, docs/UX.md §5ю). Страница /me/ без запомненной ссылки: раньше здесь была одна фраза
// «откройте личную ссылку» и войти было нельзя. Теперь: устройство, знакомое с урока, — «это вы?» и одна кнопка;
// новое устройство — фамилия и код ученика (тот же, что на уроке). Ключ кабинета запоминается так же, как после личной ссылки (mlp_me).
// Подключён в index.html после me.js: кабинет рисует me.js, вход и «Выйти на этом устройстве» — этот файл.
import { esc } from '/app/core.js';
import { houseSvg, TOTAL } from '/app/house.js';

const app = document.getElementById('app'), outBox = document.getElementById('meOut');
const ls = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* приватный режим */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* приватный режим */ } },
};
const keyNow = () => new URLSearchParams(location.search).get('k') || ls.get('mlp_me') || '';
// тот же номер устройства, что у страницы урока (web/app/attend.js): вошёл здесь по коду — на уроке код не спросят
const device = () => { let d = ls.get('mlp_device'); if (!d) { d = crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now(); ls.set('mlp_device', d); } return d; };
// с мышью и клавиатурой курсор сразу в поле; на телефоне клавиатура сама не выскакивает и не закрывает экран
const FINE = matchMedia('(hover: hover) and (pointer: fine)').matches;

async function post(path, body) {
  const r = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(d.error || 'Не получилось войти'), { field: d.field, status: r.status });
  return d;
}
// кабинет открывает me.js по запомненному ключу; браузер без памяти (приватный режим) — ключ в адресе, как у личной ссылки
function open(k) {
  ls.set('mlp_me', k);
  location.replace(ls.get('mlp_me') === k ? '/me/' : '/me/?k=' + encodeURIComponent(k));
}

// устройство знакомо с урока: имя на виду и одна кнопка; двое на одном телефоне — выбрать себя
function known(box, who) {
  const one = who.length === 1 ? who[0] : null;
  box.innerHTML = one
    ? `<h2 class="en-q">${esc(one.firstName || one.name)}, это вы?</h2>
      <p class="me-hint">${esc(one.name)} · ${esc(one.group)}. С этого устройства вы уже входили на урок.</p>
      <button type="button" class="action" data-i="0">Войти в кабинет</button>
      <button type="button" class="me-link en-other" data-other>Это не я</button>`
    : `<h2 class="en-q">Кто вы?</h2>
      <p class="me-hint">С этого устройства на урок входили несколько учеников.</p>
      ${who.map((w, i) => `<button type="button" class="action secondary en-who" data-i="${i}"><b>${esc(w.name)}</b><small>${esc(w.group)}</small></button>`).join('')}
      <button type="button" class="me-link en-other" data-other>Меня здесь нет</button>`;
  box.onclick = (e) => {
    const b = e.target.closest('[data-i]');
    if (b) open(who[Number(b.dataset.i)].k);
    else if (e.target.closest('[data-other]')) form(box, true);
  };
}

function form(box, focus = FINE) {
  box.onclick = null;
  box.innerHTML = `<form class="en-form" id="enForm" novalidate>
      <div class="en-f"><label class="field"><span>Фамилия</span><input class="input" name="lastName" maxlength="60" autocomplete="family-name" autocapitalize="words" autocorrect="off" spellcheck="false" enterkeyhint="next" aria-describedby="enErrLastName"></label>
        <p class="en-err" id="enErrLastName"></p></div>
      <div class="en-f"><label class="field"><span>Код ученика</span><input class="input en-code" name="code" maxlength="7" inputmode="numeric" pattern="[0-9 ]*" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="go" placeholder="6 цифр" aria-describedby="enErrCode enHint"></label>
        <p class="en-err" id="enErrCode"></p></div>
      <button class="action">Войти</button>
      <p class="en-err" id="enMsg" aria-live="polite"></p>
      <p class="me-hint" id="enHint">Код выдаёт преподаватель: с ним вы входите на урок.</p>
    </form>
    <p class="me-hint en-alt">Есть личная ссылка от школы? Откройте её: кабинет запомнит это устройство.</p>`;
  const f = box.querySelector('#enForm'), btn = f.querySelector('button.action');
  const boxOf = { lastName: 'enErrLastName', code: 'enErrCode' };
  const msg = document.getElementById('enMsg');
  const clean = (name) => { document.getElementById(boxOf[name]).textContent = ''; f[name].removeAttribute('aria-invalid'); };
  // ошибка — у своего поля, курсор в нём (поле связано с текстом ошибки: её прочтёт и программа чтения с экрана);
  // общая (нет связи, много попыток) — под кнопкой
  const fail = (field, text) => {
    (boxOf[field] ? document.getElementById(boxOf[field]) : msg).textContent = text;
    if (boxOf[field]) { f[field].setAttribute('aria-invalid', 'true'); f[field].focus(); if (field === 'code') f.code.select(); }
  };
  f.addEventListener('input', (e) => { if (boxOf[e.target.name]) clean(e.target.name); msg.textContent = ''; });
  // Enter в фамилии — к коду, а не отправка полупустой формы
  f.lastName.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !f.code.value.trim()) { e.preventDefault(); f.code.focus(); } });
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (btn.disabled) return;
    clean('lastName'); clean('code'); msg.textContent = '';
    const lastName = f.lastName.value.trim(), code = f.code.value.replace(/\D/g, '');
    if (!lastName) return fail('lastName', 'Напишите фамилию');
    if (code.length !== 6) return fail('code', 'В коде ученика 6 цифр');
    btn.disabled = true; btn.textContent = 'Вхожу…';
    try { open((await post('/api/enter/code', { lastName, code, device: device() })).k); } catch (x) {
      btn.disabled = false; btn.textContent = 'Войти';
      fail(x.field, x.status ? x.message : 'Нет связи: попробуйте ещё раз');
    }
  });
  if (focus) f.lastName.focus();
}

async function show(note = '') {
  watcher.disconnect();
  outBox.hidden = true;
  app.classList.add('me-enter');
  document.title = 'Вход в кабинет · MetaLabs';
  // дом — то, что ученик строит в кабинете (docs/UX.md §5ч): на входе он без слов говорит, куда человек входит
  app.innerHTML = `<header class="me-top"><span class="me-brand" translate="no"><img src="/app/logo.svg" alt="" width="22" height="22">MetaLabs</span></header>
    <section class="me-card en">
      <figure class="me-scene en-scene" aria-hidden="true">${houseSvg(TOTAL)}</figure>
      <div class="en-head"><h1 class="me-h1">Мой кабинет</h1><p class="me-hint">Ваша цель, уроки, тесты и домашние задания.</p></div>
      ${note ? `<p class="en-note" role="status">${esc(note)}</p>` : ''}
      <div class="en-box" id="enBox"></div>
    </section>`;
  const box = document.getElementById('enBox'), dev = ls.get('mlp_device');
  let who = [];
  if (dev) { try { who = (await post('/api/enter/device', { device: dev })).who || []; } catch { /* нет связи — вход по коду */ } }
  if (!box.isConnected) return; // пока ждали ответа, страницу перерисовали
  if (who.length) known(box, who); else form(box);
}

// Запомненная ссылка перестала действовать (преподаватель выдал новую): me.js показывает красную строку — вместо тупика даём войти заново.
// Ключ забываем, только если сервер ответил «такой ссылки нет»; нет связи или сервер занят — ключ остаётся
let asking = false;
async function dead() {
  if (asking || !app.querySelector(':scope > .callout.red')) return;
  asking = true;
  const r = await fetch('/api/me/' + encodeURIComponent(keyNow()) + '/cabinet', { cache: 'no-store' }).catch(() => null);
  asking = false;
  if (r?.status !== 404) return;
  ls.del('mlp_me');
  history.replaceState(null, '', '/me/'); // негодный ключ из адреса тоже убрать
  show('Прежняя ссылка больше не действует. Войдите заново.');
}
const watcher = new MutationObserver(dead);

function init() {
  if (new URLSearchParams(location.search).get('look') === '1') return; // просмотр преподавателем (me.js): без «Выйти» и без забывания ключа
  if (!keyNow()) return show();
  // кабинет открыт: «Выйти» забывает ученика на этом устройстве — и ключ кабинета, и номер устройства, по которому его узнают без кода
  outBox.hidden = false;
  const out = outBox.querySelector('button'), hint = outBox.querySelector('p'), was = [out.textContent, hint.textContent];
  let armed = 0;
  out.onclick = () => {
    // выход — вторым нажатием: случайное касание внизу страницы стоило бы ученику входа заново по фамилии и коду
    if (!armed) {
      out.textContent = 'Да, выйти'; hint.textContent = 'Чтобы войти снова, понадобятся фамилия и код ученика.';
      armed = setTimeout(() => { armed = 0; [out.textContent, hint.textContent] = was; }, 6000);
      return;
    }
    clearTimeout(armed); ls.del('mlp_me'); ls.del('mlp_device'); location.replace('/me/');
  };
  watcher.observe(app, { childList: true }); dead();
}
// вернулись кнопкой «назад»: me.js перерисовал страницу — вход рисуем заново
addEventListener('pageshow', (e) => { if (e.persisted) init(); });
init();
