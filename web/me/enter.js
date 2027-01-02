// Вход в кабинет ученика. С 21.12 — аккаунт: логин и пароль (с 23.12 вместо почты), активация кодом из CRM (ТЗ CRM: код не пароль, им связывают с оплатой).
// Прежнего кода из 6 цифр на экранах аккаунта нет с 24.12: база новая, старых кодов нет, а неверный ввод расходовал счётчики подбора. Ключ кабинета запоминается так же, как после личной ссылки (mlp_me).
// Подключён в index.html после me.js: кабинет рисует me.js, вход и «Выйти на этом устройстве» — этот файл.
import { esc, creditLine, toApp, waiting } from '/app/core.js';
import { houseSvg, TOTAL } from '/app/house.js';
import { forgetStudent, forgetAll } from '/app/forget.js';

const app = document.getElementById('app'), outBox = document.getElementById('meOut');
const ls = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* приватный режим */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* приватный режим */ } },
};
// выход: на общем компьютере следующий вошёл бы под чужим именем (что именно забываем: web/app/forget.js)
const forget = () => { forgetAll(); toApp({ type: 'signout' }); };
// вошёл номером и паролем: прежний ученик этого устройства забыт, новый номер устройства привяжется уже к вошедшему (02.01)
const signedIn = (a) => { forgetStudent(); lost = ''; ls.set('mlp_acc', a); };
const keyNow = () => new URLSearchParams(location.search).get('k') || ls.get('mlp_me') || '';
// тот же номер устройства, что у страницы урока (web/app/attend.js): вошёл здесь по коду — на уроке код не спросят
const device = () => { let d = ls.get('mlp_device'); if (!d) { d = crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now(); ls.set('mlp_device', d); } return d; };
// с мышью и клавиатурой курсор сразу в поле; на телефоне клавиатура сама не выскакивает и не закрывает экран
const FINE = matchMedia('(hover: hover) and (pointer: fine)').matches;

async function post(path, body) {
  const r = await fetch(path, { signal: AbortSignal.timeout?.(35_000), method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(d.error || 'Не получилось войти'), { field: d.field, status: r.status });
  return d;
}
// кабинет открывает me.js по запомненному ключу; браузер без памяти (приватный режим) — ключ в адресе, как у личной ссылки
function open(k) {
  ls.set('mlp_me', k);
  location.replace((ls.get('mlp_me') === k ? location.pathname : location.pathname + '?k=' + encodeURIComponent(k)) + location.hash); // раздел, с которым пришли (#/train/start/01), сохраняется
}

async function show(note = '', fresh = false, stopped = '') {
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
  if (stopped && !ls.get('mlp_acc')) return blocked(box, stopped); // есть аккаунт: причину, имя и номер для менеджера даст его экран
  if (fresh || note && !ls.get('mlp_acc')) return signIn(box); // ссылка не того, кто запомнен здесь: ни его кабинет, ни кабинет родителя не открываем
  student(box);
}

// Ученик (21.12, Кирилл: «пусть они регистрируются через lms, а статусы оплат только по коду, чтобы аккаунт могли активировать»):
// вход по логину и паролю или регистрация (23.12, Кирилл: «Пусть будет не почта а просто логин пароль что бы упростить»); дальше по шагам сервера — код из CRM, ждём группу, доступ приостановлен, кабинет.
// Ключ аккаунта — mlp_acc; кабинет открывается тем же ключом личной ссылки (mlp_me), что и раньше
const MANAGER_WA = '996990311113';
const waLink = (text) => `https://wa.me/${MANAGER_WA}?text=${encodeURIComponent(text)}`;
// tip — правило поля под ним; пока у поля ошибка, правило скрыто (enter.css), чтобы не писать одно и то же дважды (22.12)
const field = (name, label, attrs = '', tip = '') => `<div class="en-f"><label class="field"><span>${label}</span><input class="input" name="${name}" ${attrs} aria-describedby="enErr_${name}${tip ? ` enTip_${name}` : ''}"></label><p class="en-err" id="enErr_${name}"></p>${tip ? `<p class="me-hint en-tip" id="enTip_${name}">${tip}</p>` : ''}</div>`;
// пароль придумывают один раз, и опечатка закрывает вход: его можно увидеть до сохранения (02.01)
const newField = (tip) => field('password', 'Новый пароль', 'type="password" autocomplete="new-password" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="200"', tip)
  + '<label class="check-row"><input type="checkbox" id="enSee">Показать пароль</label>';
const PAUSE_MS = 1500;
const EMPTY = { login: 'Введите номер телефона', password: 'Введите пароль', name: 'Напишите фамилию и имя' };
function wire(box, onSubmit) {
  const f = box.querySelector('form'), btn = f.querySelector('button.action'), msg = box.querySelector('#enMsg'), label = btn.textContent;
  const clean = () => { box.querySelectorAll('.en-err').forEach((e) => { e.textContent = ''; }); f.querySelectorAll('[aria-invalid]').forEach((i) => i.removeAttribute('aria-invalid')); };
  f.addEventListener('input', clean);
  const see = f.querySelector('#enSee');
  if (see) see.onchange = () => { f.password.type = see.checked ? 'text' : 'password'; };
  // 26.12, урок 25.12 в 19:11 (журнал сайта): ответ «неверный пароль» приходит за 0,2 с, кнопка оживала сразу, и зажатая или
  // залипшая клавиша Enter отправляла тот же пароль каждые 0,2 с: 8 неверных за 2 секунды, вход закрыт на 15 минут в начале урока.
  // Повтор клавиши не отправляет форму; после отказа кнопка оживает через PAUSE_MS
  f.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.repeat) e.preventDefault(); });
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (btn.disabled) return;
    clean(); msg.textContent = '';
    // пустое поле видно без сервера: говорим сразу и ставим курсор в него (02.01)
    const empty = [...f.querySelectorAll('.en-f .input')].find((i) => !i.value.trim());
    if (empty) { document.getElementById('enErr_' + empty.name).textContent = EMPTY[empty.name]; empty.setAttribute('aria-invalid', 'true'); empty.focus(); return; }
    btn.disabled = true; btn.textContent = 'Секунду…';
    try { await onSubmit(f); } catch (x) {
      await new Promise((r) => setTimeout(r, PAUSE_MS));
      btn.disabled = false; btn.textContent = label;
      const el = x.field && f[x.field] && document.getElementById('enErr_' + x.field);
      if (el) { el.textContent = x.message; f[x.field].setAttribute('aria-invalid', 'true'); f[x.field].focus(); } else msg.textContent = x.status ? x.message : 'Нет связи: попробуйте ещё раз';
    }
  });
  // 25.12: не выбор формата — рамка фокуса на первом варианте выглядела как «уже выбрано», «Готово» отвечало «Выберите формат»
  if (FINE) f.querySelector('input:not([type=radio])')?.focus();
}
function signIn(box) {
  box.onclick = null; waits = null;
  title('Вход');
  sub('Ваша цель, уроки, тесты и домашние задания.');
  // 24.12, Кирилл: логин ученика — номер телефона, первый пароль 0000 (аккаунт создаётся сам, если оплачено).
  // 27.12, Кирилл: «Убрать кнопку гостя»: регистрации на странице нет, она вела к «коду от менеджера», которого у гостя нет.
  // 26.12: иностранный номер — с + (без него 9 и 10 цифр с 0 считаются кыргызскими, 11 с 8 — российскими: phoneDigits)
  box.innerHTML = `<form class="en-form" id="enForm" novalidate>
      ${field('login', 'Номер телефона', 'maxlength="200" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" type="tel" inputmode="tel" placeholder="0555 123 456"', 'Тот, что вы дали менеджеру. Номер не из Кыргызстана — с +, например +7 916 123 45 67. Родители входят своим номером из анкеты. Первый раз пароль 0000.')}
      ${field('password', 'Пароль', 'type="password" maxlength="200" autocomplete="current-password"')}
      <button class="action">Войти</button>
      <p class="en-err" id="enMsg" aria-live="polite"></p>
      <p class="me-hint">Забыли пароль? <a class="me-link" href="${waLink('Здравствуйте! Не помню пароль от кабинета MetaLabs.')}" target="_blank" rel="noopener">Напишите менеджеру</a>: он пришлёт ссылку для нового пароля.</p>
    </form>`;
  wire(box, async (f) => {
    const { a, p } = await post('/api/account/login', { login: f.login.value, password: f.password.value });
    if (p) { ls.set('mlp_par', p); return location.replace('/parent/'); } // номер родителя из анкеты: кабинет родителя (24.12, web/parent/)
    signedIn(a); await account(box);
  });
  alt('<button type="button" class="me-link en-staff" id="enStaff">Вход для сотрудников</button>', () => staff(box));
}
function blockedHtml(box, reason, me) {
  box.innerHTML = `<h2 class="en-q">Доступ приостановлен</h2><p class="me-hint">Причина: ${esc(reason)}. Ваш прогресс сохранён: доступ вернётся, как только вопрос решится.</p>
      <a class="action" href="${waLink(me + ' Доступ к кабинету приостановлен.')}" target="_blank" rel="noopener">Написать менеджеру в WhatsApp</a>`;
}
// то же по личной ссылке, без номера и пароля (02.01). Ключ остаётся: доступ вернули, и кабинет откроется сам
function blocked(box, reason) {
  sub('');
  blockedHtml(box, reason, 'Здравствуйте!');
  alt('<button type="button" class="me-link" id="enLeave">Войти по номеру и паролю</button>', () => { forget(); signIn(box); });
  waits = async () => { askedAt = Date.now(); const r = await fetch('/api/me/' + encodeURIComponent(keyNow()) + '/cabinet', { cache: 'no-store' }).catch(() => null); if (waits && (r?.ok || r?.status === 404)) location.reload(); };
}
// Экран ждёт школу (оплата, группа): ученик вернулся в окно, и мы спрашиваем снова, раньше отказ висел до перезагрузки (02.01)
let waits = null, askedAt = 0;
const again = () => { if (waits && !document.hidden && Date.now() - askedAt > 5000) waits(); };
document.addEventListener('visibilitychange', again); addEventListener('focus', again);
// Шаги аккаунта по ответу сервера
async function account(box, given) {
  let s = given;
  askedAt = Date.now();
  if (!s) {
    if (!box.firstElementChild) box.innerHTML = waiting('Открываю кабинет…', true); // медленная сеть: карточка входа не стоит пустой
    try { s = await post('/api/account/state', { a: ls.get('mlp_acc'), device: device() }); } catch (x) {
      if (x.status === 401) { ls.del('mlp_acc'); return signIn(box); }
      if (!waits) box.innerHTML = '<p class="en-err">Нет связи: обновите страницу.</p>'; return;
    }
  }
  if (!box.isConnected) return;
  if (lost && s.who && s.who !== lost) { forgetStudent(); return signIn(box); } // ссылка была одного ученика, а аккаунт здесь запомнен другого
  waits = ['blocked', 'group'].includes(s.step) ? () => account(box) : null;
  const me = `Здравствуйте! Я ${s.name || 'логин ' + s.login}${s.name && s.login ? ', ' + s.login : ''}.`; // имя и номер телефона; кода CRM ученик не знает (27.12)
  alt('<button type="button" class="me-link" id="enLeave">Выйти из аккаунта</button>', () => { forget(); signIn(box); });
  if (s.step === 'blocked') {
    title('Вход'); sub(s.name); // заголовок прошлого шага («Свой пароль», «Подтвердите почту») не остаётся
    return blockedHtml(box, s.reason, me);
  }
  if (s.newPassword) { // первый вход с 0000: свой пароль, иначе одноклассник войдёт по номеру. И пока ждёт группу тоже (02.01)
    title('Свой пароль'); sub(s.name);
    box.innerHTML = `<form class="en-form" id="enForm" novalidate>
      <h2 class="en-q">Придумайте свой пароль вместо 0000</h2>
      ${newField('Не короче 8 знаков. Дальше входите номером телефона и этим паролем.')}
      <button class="action">Сохранить</button>
      <p class="en-err" id="enMsg" aria-live="polite"></p>
    </form>`;
    wire(box, async (f) => {
      let r;
      // ответ потерялся, а пароль уже сменён: прежний ключ не подходит, и форма отвечала «Войдите заново» без поля входа (27.12)
      try { r = await post('/api/account/password', { a: ls.get('mlp_acc'), password: f.password.value }); } catch (x) {
        if (x.status === 403) return account(box); // пароль уже задан в соседней вкладке: дальше следующий шаг (02.01)
        if (x.status !== 401) throw x;
        ls.del('mlp_acc'); signIn(box); box.querySelector('#enMsg').textContent = 'Похоже, пароль уже сохранён: войдите с новым паролем.'; return;
      }
      ls.set('mlp_acc', r.a); await account(box);
    });
    return;
  }
  if (s.step === 'group') {
    if (s.k) return open(s.k); // закончил курс, заморожен или ушёл: кабинет с прогрессом тот же, что по личной ссылке, и сам говорит, как вернуться (02.01)
    title('Вход'); sub(s.name);
    box.innerHTML = `<h2 class="en-q">Аккаунт активирован</h2><p class="me-hint">Менеджер поставит вас в группу, и здесь откроются уроки, презентации и задания. Обычно это занимает день.</p>
      <a class="action secondary" href="${waLink(me + ' Аккаунт активирован, жду группу.')}" target="_blank" rel="noopener">Написать менеджеру</a>`;
    return;
  }
  if (s.step === 'verify') { // 22.12: письмо со ссылкой ушло при регистрации; с 23.12 только у старых аккаунтов с почтой
    title('Подтвердите почту'); sub('');
    box.innerHTML = `<h2 class="en-q">Мы отправили письмо на ${esc(s.login)}</h2><p class="me-hint">Откройте ссылку из письма, и здесь откроется следующий шаг. Нет письма за 5 минут: проверьте папку «Спам».</p>
      <form class="en-form" id="enForm" novalidate><button class="action secondary">Отправить письмо ещё раз</button><p class="en-err" id="enMsg" aria-live="polite"></p></form>
      <button type="button" class="action" id="enDone">Почта подтверждена</button>`;
    wire(box, async () => { await post('/api/account/verify/resend', { a: ls.get('mlp_acc') }); box.querySelector('#enMsg').textContent = 'Письмо отправлено.'; box.querySelector('form button').disabled = false; box.querySelector('form button').textContent = 'Отправить письмо ещё раз'; });
    box.querySelector('#enDone').onclick = () => account(box);
    return;
  }
  if (s.step === 'name' || (s.step === 'ready' && s.needName)) { // needName (25.12): уже в группе под одним именем из CRM; в CRM только имя: фамилию дописать один раз (журнал группы — по фамилии)
    title('Вход'); sub('');
    box.innerHTML = `<form class="en-form" id="enForm" novalidate>
      <h2 class="en-q">Как вас записать в группу?</h2>
      ${field('name', 'Фамилия и имя', 'maxlength="80" autocomplete="name" autocapitalize="words" placeholder="Иванова Асель"')}
      <button class="action">Готово</button>
      <p class="en-err" id="enMsg" aria-live="polite"></p>
    </form>`;
    box.querySelector('[name=name]').value = s.crmName || s.name || '';
    wire(box, async (f) => account(box, await post('/api/account/activate', { a: ls.get('mlp_acc'), name: f.name.value, device: device() })));
    return;
  }
  if (s.step === 'ready' && s.chooseMode) { // 24.12: формат обучения один раз выбирает сам ученик; поменять потом может менеджер
    title('Вход'); sub(s.name);
    const opt = (v, b, t) => `<label class="en-mode"><input type="radio" name="mode" value="${v}"><b>${b}</b><small>${t}</small></label>`;
    box.innerHTML = `<form class="en-form" id="enForm" novalidate>
      <h2 class="en-q">Как вы будете учиться?</h2>
      <div class="en-modes" role="radiogroup" aria-label="Формат обучения">${opt('class', 'В классе', 'прихожу на занятия очно')}${opt('online', 'Онлайн', 'подключаюсь из дома или из другого города')}${opt('hybrid', 'Гибрид', 'то в классе, то онлайн')}</div>
      <p class="me-hint">Выбирается один раз. Если формат поменяется, скажите менеджеру.</p>
      <button class="action">Готово</button>
      <p class="en-err" id="enMsg" aria-live="polite"></p>
    </form>`;
    wire(box, async (f) => { await post('/api/account/mode', { a: ls.get('mlp_acc'), mode: f.mode.value }).catch((x) => { if (x.status !== 403) throw x; /* уже указан в соседней вкладке (02.01) */ }); open(s.k); });
    return;
  }
  if (s.step === 'ready') return open(s.k);
  // step 'code': аккаунт, созданный раньше кнопкой «Создать аккаунт гостя» (до 27.12), с учеником из CRM не связан
  title('Вход'); sub(s.name);
  box.innerHTML = `<h2 class="en-q">Этот аккаунт не связан со школой</h2><p class="me-hint">Учитесь в MetaLabs? Войдите номером телефона, который вы оставили школе. Первый раз пароль 0000.</p>
      <button type="button" class="action" id="enPhone">Войти по номеру телефона</button>
      <p class="me-hint">Не получается? <a class="me-link" href="${waLink(me + ' Не получается войти в кабинет.')}" target="_blank" rel="noopener">Напишите менеджеру</a>.</p>`;
  box.querySelector('#enPhone').onclick = () => { forgetStudent(); signIn(box); };
}
// Подтверждение почты по ссылке из письма (/me/?verify=…)
async function verifyLink(box, verify) {
  history.replaceState(null, '', '/me/');
  try { await post('/api/account/verify', { verify }); } catch (x) {
    title('Вход'); sub('');
    box.innerHTML = `<h2 class="en-q">Ссылка не подошла</h2><p class="me-hint">${esc(x.message || 'Нет связи: обновите страницу.')}</p>`;
    alt('<button type="button" class="me-link" id="enBack">Войти</button>', () => (ls.get('mlp_acc') ? account(box) : signIn(box)));
    return;
  }
  if (ls.get('mlp_acc')) return account(box);
  signIn(box); sub('Почта подтверждена. Войдите, чтобы продолжить.');
}
// Новый пароль по ссылке (/me/?reset=…): из письма или от менеджера. Жива ли ссылка, видно сразу, а не после того, как пароль придуман (02.01)
async function resetForm(box, reset) {
  const dead = (x) => {
    if (x.status !== 410) return false;
    sub('');
    box.innerHTML = `<h2 class="en-q">Ссылка больше не действует</h2><p class="me-hint">Уже меняли пароль по ней: войдите с новым. Не меняли: попросите у менеджера новую ссылку.</p>
      <button type="button" class="action" id="enIn">Войти</button>
      <a class="action secondary" href="${waLink('Здравствуйте! Ссылка для нового пароля от кабинета MetaLabs не действует.')}" target="_blank" rel="noopener">Написать менеджеру</a>`;
    box.querySelector('#enIn').onclick = () => location.replace('/me/');
    return true;
  };
  box.innerHTML = waiting('Проверяю ссылку…', true);
  try { await post('/api/account/reset', { reset }); } catch (x) { if (dead(x)) return; } // 400: ссылка живая, не хватает пароля; нет связи: скажет отправка
  sub('Придумайте новый пароль.');
  box.innerHTML = `<form class="en-form" id="enForm" novalidate>${newField('Не короче 8 знаков.')}
      <button class="action">Сохранить и войти</button><p class="en-err" id="enMsg" aria-live="polite"></p></form>`;
  wire(box, async (f) => {
    let r;
    try { r = await post('/api/account/reset', { reset, password: f.password.value }); } catch (x) { if (dead(x)) return; throw x; }
    if (r.p) { ls.set('mlp_par', r.p); return location.replace('/parent/'); } // ссылка родителя (27.12)
    signedIn(r.a); history.replaceState(null, '', '/me/'); await account(box);
  });
}
async function student(box) {
  const q = new URLSearchParams(location.search), reset = q.get('reset');
  if (reset) return resetForm(box, reset);
  if (q.get('verify')) return verifyLink(box, q.get('verify'));
  if (ls.get('mlp_acc')) return account(box);
  if (ls.get('mlp_par')) return location.replace('/parent/'); // родитель уже входил на этом устройстве
  signIn(box);
}
const sub = (text) => { const s = app.querySelector('.en-sub'); if (s) s.textContent = text; };
const title = (text) => { const h = app.querySelector('.en-head h1'); if (h) { h.textContent = text; document.title = text + ' · MetaLabs'; } }; // и вкладка: шаг виден и в списке вкладок
function alt(html, onClick) {
  const a = document.getElementById('enAlt'); if (!a) return;
  a.innerHTML = html; a.querySelector('button').onclick = onClick;
}

// Сотрудник (27.11, Кирилл: «стартовый экран и отдельная страница входа для преподавателя не нужны… она же должна и для учителя
// работать»): логин и пароль в той же карточке; после входа — туда, откуда пришли (/teacher/… или /manager/…), иначе в кабинет.
// Вход учителя по одному короткому коду не сделан намеренно: учитель видит данные всех своих учеников (docs/UX.md §5я2)
const RESET = () => new URLSearchParams(location.search).has('reset'); // ссылка нового пароля важнее открытого кабинета (me.js тоже её ждёт)
const STAFF = () => new URLSearchParams(location.search).get('staff') === '1';
function nextUrl() {
  const n = new URLSearchParams(location.search).get('next') || '';
  return /^\/(teacher|manager|clients)\/[^\s]*$/.test(n) && !n.startsWith('//') ? n : '/teacher/';
}
async function staff(box) {
  box.onclick = null;
  document.title = 'Вход для сотрудников · MetaLabs';
  sub('Для сотрудников школы: преподавателя, менеджера, руководителя.');
  alt('<button type="button" class="me-link en-staff" id="enStudent">Я ученик: войти по номеру телефона</button>', () => { history.replaceState(null, '', '/me/'); document.title = 'Вход · MetaLabs'; student(box); });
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
  f.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.repeat) e.preventDefault(); }); // как у ученика (wire, 26.12)
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (btn.disabled) return;
    if (!f.pw.value.trim()) { err.textContent = 'Введите пароль'; f.pw.focus(); return; }
    btn.disabled = true; btn.textContent = 'Вхожу…';
    try { await post('/api/teacher/login', { login: f.login.value.trim(), password: f.pw.value }); location.replace(nextUrl()); } catch (x) {
      await new Promise((r) => setTimeout(r, PAUSE_MS));
      btn.disabled = false; btn.textContent = 'Войти';
      err.textContent = x.status ? x.message : 'Нет связи: попробуйте ещё раз'; f.pw.select();
    }
  });
}

// Запомненная ссылка перестала действовать (преподаватель выдал новую): me.js показывает красную строку — вместо тупика даём войти заново.
// Ключ забываем, только если сервер ответил «такой ссылки нет»; нет связи или сервер занят — ключ остаётся
// Ссылка не того, кто запомнен на этом устройстве: его кабинет не открываем и не стираем, показываем вход (02.01)
let asking = false, lost = '';
async function dead() {
  if (asking || !app.querySelector(':scope > .callout.red')) return;
  asking = true;
  const r = await fetch('/api/me/' + encodeURIComponent(keyNow()) + '/cabinet', { cache: 'no-store' }).catch(() => null);
  asking = false;
  if (r?.status !== 404 && r?.status !== 403) return;
  const mine = ls.get('mlp_me') === keyNow() || !ls.get('mlp_me') && !ls.get('mlp_acc');
  if (mine) lost = ls.get('mlp_who') || '';
  if (mine && r.status === 403) {
    const k = keyNow(), why = (await r.json().catch(() => ({}))).error || ''; // «Доступ приостановлен: просрочена оплата. Напишите менеджеру.» (server/api.js)
    ls.set('mlp_me', k);
    if (ls.get('mlp_me') === k) history.replaceState(null, '', location.pathname); // браузер без памяти: ключ остаётся в адресе
    return show('', false, /: (.+?)\. /.exec(why)?.[1] || 'её назовёт менеджер');
  }
  if (mine) ls.del('mlp_me');
  history.replaceState(null, '', location.pathname); // негодный ключ из адреса тоже убрать; раздел остаётся: после входа откроется он (02.01)
  if (r.status === 404) return show('Прежняя ссылка больше не действует. Войдите заново.', !mine);
  show('Доступ к этому кабинету приостановлен. Войдите, чтобы узнать причину.', true); // чужая ссылка
}
const watcher = new MutationObserver(dead);

function init() {
  if (new URLSearchParams(location.search).get('look') === '1') return; // просмотр преподавателем (me.js): без «Выйти» и без забывания ключа
  if (!keyNow() || STAFF() || RESET()) return show();
  // кабинет открыт: «Выйти» забывает ученика на этом устройстве — и ключ кабинета, и номер устройства, по которому его узнают без кода
  outBox.hidden = false;
  const out = outBox.querySelector('button'), hint = outBox.querySelector('p'), was = [out.textContent, hint.textContent];
  let armed = 0, askedOut = 0;
  out.onclick = () => {
    // выход — вторым нажатием: случайное касание внизу страницы стоило бы ученику входа заново по коду
    if (!armed) {
      askedOut = Date.now();
      out.textContent = 'Да, выйти'; hint.textContent = 'Чтобы войти снова, понадобятся номер телефона и пароль.';
      armed = setTimeout(() => { armed = 0; [out.textContent, hint.textContent] = was; }, 6000);
      return;
    }
    if (Date.now() - askedOut < 600) return; // второе касание двойного нажатия: «Да, выйти» ещё не прочитали
    clearTimeout(armed); forget(); location.replace('/me/');
  };
  watcher.observe(app, { childList: true }); dead();
}
// вышли или вошли под другим именем в соседней вкладке: эта не остаётся в прежнем кабинете (02.01)
addEventListener('storage', (e) => { if (e.key === 'mlp_me' && !outBox.hidden) location.replace(location.pathname); });
// вернулись кнопкой «назад»: me.js перерисовал страницу — вход рисуем заново
addEventListener('pageshow', (e) => { if (e.persisted) init(); });
init();
