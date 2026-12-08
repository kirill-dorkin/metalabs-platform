// Вход в кабинет ученика (24.11, docs/UX.md §5ю). Страница /me/ без запомненной ссылки: раньше здесь была одна фраза
// «откройте личную ссылку» и войти было нельзя. Теперь: устройство, знакомое с урока, — «это вы?» и одна кнопка;
// новое устройство — один код ученика, тот же, что на уроке (общий экран входа, docs/UX.md §5я). Ключ кабинета запоминается так же, как после личной ссылки (mlp_me).
// Подключён в index.html после me.js: кабинет рисует me.js, вход и «Выйти на этом устройстве» — этот файл.
import { esc, creditLine, toApp } from '/app/core.js';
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
  location.replace((ls.get('mlp_me') === k ? location.pathname : location.pathname + '?k=' + encodeURIComponent(k)) + location.hash); // раздел, с которым пришли (#/train/start/01), сохраняется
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
  // Один код (docs/UX.md §5я). Фамилия скрыта: сервер просит её, только когда код совпал у двух учеников
  box.innerHTML = `<form class="en-form" id="enForm" novalidate>
      <div class="en-f"><label class="field"><span>Код</span><input class="input en-code" name="code" maxlength="7" inputmode="numeric" pattern="[0-9 ]*" autocomplete="one-time-code" autocorrect="off" spellcheck="false" enterkeyhint="go" placeholder="••••••" aria-describedby="enErrCode enHint"></label>
        <p class="en-err" id="enErrCode"></p></div>
      <div class="en-f" id="enName" hidden><label class="field"><span>Фамилия</span><input class="input" name="lastName" maxlength="60" autocomplete="family-name" autocapitalize="words" autocorrect="off" spellcheck="false" enterkeyhint="go" aria-describedby="enErrLastName"></label>
        <p class="en-err" id="enErrLastName"></p></div>
      <button class="action">Войти</button>
      <p class="en-err" id="enMsg" aria-live="polite"></p>
      <p class="me-hint" id="enHint">6 цифр. Код выдаёт школа: с ним же вы входите на урок.</p>
    </form>`;
  const f = box.querySelector('#enForm'), btn = f.querySelector('button.action'), nameRow = box.querySelector('#enName');
  const boxOf = { lastName: 'enErrLastName', code: 'enErrCode' };
  const msg = document.getElementById('enMsg');
  const clean = (name) => { document.getElementById(boxOf[name]).textContent = ''; f[name].removeAttribute('aria-invalid'); };
  // ошибка — у своего поля, курсор в нём (поле связано с текстом ошибки: её прочтёт и программа чтения с экрана);
  // общая (нет связи, много попыток) — под кнопкой
  const fail = (field, text) => {
    (boxOf[field] ? document.getElementById(boxOf[field]) : msg).textContent = text;
    if (boxOf[field]) { f[field].setAttribute('aria-invalid', 'true'); f[field].focus(); if (field === 'code') f.code.select(); }
  };
  let sent = ''; // код, который уже ушёл сам: одна опечатка — одна попытка, а не по попытке на каждое касание поля
  f.addEventListener('input', (e) => {
    if (boxOf[e.target.name]) clean(e.target.name);
    msg.textContent = '';
    if (e.target !== f.code) return;
    const d = f.code.value.replace(/\D/g, '').slice(0, 6);
    if (f.code.value !== d) f.code.value = d; // вставили «123 456» или с буквами — остаются цифры
    // шестая цифра — вход сам: кнопку искать не нужно. Кнопка остаётся: Enter, повтор после ошибки, программы чтения с экрана
    if (d.length === 6 && d !== sent && nameRow.hidden) { sent = d; f.requestSubmit(); }
  });
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (btn.disabled) return;
    clean('lastName'); clean('code'); msg.textContent = '';
    const code = f.code.value.replace(/\D/g, ''), lastName = nameRow.hidden ? '' : f.lastName.value.trim();
    if (code.length !== 6) return fail('code', 'В коде 6 цифр');
    if (!nameRow.hidden && !lastName) return fail('lastName', 'Напишите фамилию');
    btn.disabled = true; btn.textContent = 'Вхожу…';
    try { open((await post('/api/enter/code', { lastName, code, device: device() })).k); } catch (x) {
      btn.disabled = false; btn.textContent = 'Войти';
      if (x.status === 409) nameRow.hidden = false; // код совпал у двоих — нужна фамилия
      fail(x.field, x.status ? x.message : 'Нет связи: попробуйте ещё раз');
    }
  });
  if (focus) f.code.focus();
}

async function show(note = '') {
  watcher.disconnect();
  outBox.hidden = true;
  if (app.contains(outBox)) app.after(outBox); // «Выйти» кабинет ставит в конец своего листа (me.js): забираем обратно, пока страницу не перерисовали
  app.classList.remove('me-in'); app.classList.add('me-enter'); // вход — свой экран, не главная кабинета
  document.title = 'Вход · MetaLabs';
  // Дом — то, что ученик строит в кабинете (docs/UX.md §5ч): на входе он без слов говорит, куда человек входит.
  // В первый показ дом строится на глазах (один раз, как в кабинете); после «ссылка больше не действует» — стоит готовый
  app.innerHTML = `<figure class="en-art" aria-hidden="true">${houseSvg(TOTAL, note ? {} : { from: 0 })}</figure>
    <section class="en">
      <span class="me-brand" translate="no"><img src="/app/logo.svg" alt="" width="22" height="22">MetaLabs</span>
      <div class="en-head"><h1 class="me-h1">Вход</h1><p class="en-sub">Ваша цель, уроки, тесты и домашние задания.</p></div>
      ${note ? `<p class="en-note" role="status">${esc(note)}</p>` : ''}
      <div class="en-box" id="enBox"></div>
      <p class="me-hint en-alt" id="enAlt"></p>
      <p class="en-by">${creditLine()}</p>
    </section>`;
  const box = document.getElementById('enBox');
  if (STAFF()) return staff(box);
  student(box);
}

// Ученик: знакомое устройство или код. Под карточкой — вход для сотрудников в этой же карточке
async function student(box) {
  sub('Ваша цель, уроки, тесты и домашние задания.');
  alt('<span>Есть личная ссылка от школы? Откройте её: это устройство запомнится.</span><br><button type="button" class="me-link en-staff" id="enStaff">Вход для сотрудников</button>', () => staff(box));
  const dev = ls.get('mlp_device');
  let who = [];
  if (dev) { try { who = (await post('/api/enter/device', { device: dev })).who || []; } catch { /* нет связи — вход по коду */ } }
  if (!box.isConnected) return; // пока ждали ответа, страницу перерисовали
  if (who.length) known(box, who); else form(box);
}
const sub = (text) => { const s = app.querySelector('.en-sub'); if (s) s.textContent = text; };
function alt(html, onClick) {
  const a = document.getElementById('enAlt'); if (!a) return;
  a.innerHTML = html; a.querySelector('button').onclick = onClick;
}

// Сотрудник (27.11, Кирилл: «стартовый экран и отдельная страница входа для преподавателя не нужны… она же должна и для учителя
// работать»): логин и пароль в той же карточке; после входа — туда, откуда пришли (/teacher/… или /manager/…), иначе в кабинет.
// Вход учителя по одному короткому коду не сделан намеренно: учитель видит данные всех своих учеников (docs/UX.md §5я2)
const STAFF = () => new URLSearchParams(location.search).get('staff') === '1';
function nextUrl() {
  const n = new URLSearchParams(location.search).get('next') || '';
  return /^\/(teacher|manager)\/[^\s]*$/.test(n) && !n.startsWith('//') ? n : '/teacher/';
}
async function staff(box) {
  box.onclick = null;
  document.title = 'Вход для сотрудников · MetaLabs';
  sub('Для сотрудников школы: преподавателя, менеджера, руководителя.');
  alt('<button type="button" class="me-link en-staff" id="enStudent">Я ученик: войти по коду</button>', () => { history.replaceState(null, '', '/me/'); document.title = 'Вход · MetaLabs'; student(box); });
  if (!STAFF()) history.replaceState(null, '', '/me/?staff=1');
  box.innerHTML = `<form class="en-form" id="loginForm" novalidate>
      <p class="me-hint" id="enLocal" hidden>Локальный режим: пароль по умолчанию <b>teacher</b>.</p>
      <div class="en-f"><label class="field"><span>Логин</span><input class="input" id="login" name="login" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false"></label></div>
      <div class="en-f"><label class="field"><span>Пароль</span><input class="input" type="password" id="pw" name="password" autocomplete="current-password"></label></div>
      <button class="action">Войти</button>
      <p class="en-err" id="err" aria-live="polite"></p>
      <p class="me-hint">Вход действует 12 часов на этом устройстве.</p>
    </form>`;
  const f = box.querySelector('#loginForm'), btn = f.querySelector('button.action'), err = box.querySelector('#err');
  if (FINE) f.login.focus();
  // уже вошёл (вкладка открыта заново) — сразу туда, куда шёл; в локальном режиме — подсказка про пароль по умолчанию
  fetch('/api/teacher/me', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : {})).then((me) => {
    if (me.teacher) return location.replace(nextUrl());
    if (me.defaultPassword && !me.deployed && box.querySelector('#enLocal')) box.querySelector('#enLocal').hidden = false;
  }).catch(() => { /* нет связи — форма остаётся */ });
  f.addEventListener('input', () => { err.textContent = ''; });
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (btn.disabled) return;
    if (!f.pw.value.trim()) { err.textContent = 'Введите пароль'; f.pw.focus(); return; }
    btn.disabled = true; btn.textContent = 'Вхожу…';
    try { await post('/api/teacher/login', { login: f.login.value.trim(), password: f.pw.value }); location.replace(nextUrl()); } catch (x) {
      btn.disabled = false; btn.textContent = 'Войти';
      err.textContent = x.status ? x.message : 'Нет связи: попробуйте ещё раз'; f.pw.select();
    }
  });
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
  if (!keyNow() || STAFF()) return show();
  // кабинет открыт: «Выйти» забывает ученика на этом устройстве — и ключ кабинета, и номер устройства, по которому его узнают без кода
  outBox.hidden = false;
  const out = outBox.querySelector('button'), hint = outBox.querySelector('p'), was = [out.textContent, hint.textContent];
  let armed = 0;
  out.onclick = () => {
    // выход — вторым нажатием: случайное касание внизу страницы стоило бы ученику входа заново по коду
    if (!armed) {
      out.textContent = 'Да, выйти'; hint.textContent = 'Чтобы войти снова, понадобится код ученика.';
      armed = setTimeout(() => { armed = 0; [out.textContent, hint.textContent] = was; }, 6000);
      return;
    }
    clearTimeout(armed); ls.del('mlp_me'); ls.del('mlp_device'); toApp({ type: 'signout' }); location.replace('/me/');
  };
  watcher.observe(app, { childList: true }); dead();
}
// вернулись кнопкой «назад»: me.js перерисовал страницу — вход рисуем заново
addEventListener('pageshow', (e) => { if (e.persisted) init(); });
init();
