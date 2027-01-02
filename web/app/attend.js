// Посещаемость на странице урока у ученика (ссылка группы). Подключает движок презентаций: <script src="/app/attend.js" data-code data-mode>.
// 1) Один раз на устройстве: номер телефона и пароль кабинета (с 22.12; старый код ученика из 6 цифр убран 26.12) — сервер привязывает устройство к ученику.
// 2) Пока урок открыт — раз в 30 секунд «я здесь» (+ видна ли вкладка). Сервер сам считает: в классе / онлайн, минуты, опоздание.
// 2а) В классе или онлайн — само: устройство в Wi-Fi класса — «в классе», иначе — «онлайн» (решение преподавателя 13.11:
//     экран показывается в Google Meet, поэтому код с экрана увидели бы и дома). Ничего вводить не нужно.
// 2б) Вторая отметка (если преподаватель включил) — код с экрана. Гость («пришёл посмотреть») — имя, в статистику не входит.
// 3) До начала урока — «Не смогу быть на уроке» с причиной.
// Ученик ничего не отмечает, преподаватель — тоже.
(function () {
  const script = document.currentScript;
  const code = script && script.dataset.code;
  const mode = script && script.dataset.mode; // ready | live | free | closed — на момент открытия
  // урок прошёл — запись урока, если преподаватель её добавил (22.11, docs/TZ.md 3.5): ссылки на части в панели над «Назад / Дальше» (02.01: плашка внизу закрывала «Назад»)
  if (code && mode === 'closed') {
    fetch('/api/live/' + encodeURIComponent(code) + '/recording', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((d) => {
      if (!d || !d.parts || !d.parts.length) return;
      const el = document.createElement('div');
      el.className = 'att-rec';
      const nav = document.querySelector('#selfPanel .self-nav');
      el.style.cssText = 'display:flex;gap:4px 14px;align-items:center;flex-wrap:wrap;font:500 14px/1.4 Inter,system-ui,sans-serif;' + (nav ? 'flex:none;padding:10px 24px 6px'
        : 'position:fixed;left:16px;bottom:16px;z-index:50;max-width:calc(100% - 32px);padding:10px 14px;border-radius:12px;background:#1f2028;color:#fff;box-shadow:0 6px 24px rgb(0 0 0 / .25)');
      el.innerHTML = '<b>Запись урока</b>' + d.parts.map((p) => '<a style="padding:6px 0;color:' + (nav ? 'var(--accent-ink)' : '#c9c2ff') + '" target="_blank" rel="noopener" href="https://www.youtube.com/watch?v=' + encodeURIComponent(p.videoId) + '">' + (d.parts.length > 1 ? 'часть ' + Number(p.part) : 'смотреть') + '</a>').join('');
      if (nav) nav.before(el); else document.body.append(el);
    }).catch(() => {});
  }
  if (!code) return;
  // урок был закончен, а учитель его продолжил (27.12): слайды пошли, а отметки не было до перезагрузки страницы. Начался — включаемся
  if (mode === 'closed') {
    document.addEventListener('ml-live-mode', function again(e) {
      if (e.detail === 'closed') return;
      document.removeEventListener('ml-live-mode', again);
      const sc = document.createElement('script');
      sc.src = script.src; sc.dataset.code = code; sc.dataset.mode = e.detail;
      document.body.append(sc);
    });
    return;
  }
  const KEY_SKIP = 'ml_att_skip:' + code;
  const GUEST_QR = new URLSearchParams(location.search).get('guest') === '1'; // пришёл по QR «Для гостей» (23.11)
  const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* приватный режим */ } } };
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const device = () => { let d = ls.get('mlp_device'); if (!d) { d = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now()); ls.set('mlp_device', d); } return d; };
  const NO_NET = 'Нет связи: попробуйте ещё раз.';
  // запрос без ответа (телефон сменил сеть) — обрыв, а не вечное ожидание (27.12, как liveFetch в engine.js)
  const limit = (ms = 10_000) => AbortSignal.timeout?.(ms);
  const post = (path, body) => fetch('/api/live/' + code + path, { signal: limit(), method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), cache: 'no-store', keepalive: true })
    .catch(() => Promise.reject(Object.assign(new Error(NO_NET), { net: true }))) // 25.12: иначе ученик видел «Failed to fetch»
    .then((r) => r.json().catch(() => ({})).then((d) => (r.ok ? d : Promise.reject(Object.assign(new Error(d.error || 'Не получилось: попробуйте ещё раз.'), d)))));

  const css = document.createElement('style');
  css.textContent = `
  .att-chip{position:fixed;left:14px;top:14px;z-index:9000;display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;max-width:calc(100vw - 28px);padding:8px 12px;border-radius:18px;background:#17191ef2;color:#f1f2f4;border:1px solid #353841;font:600 13px/1.3 Inter,system-ui,sans-serif;box-shadow:0 8px 24px #0005}
  .att-chip i{width:8px;height:8px;border-radius:50%;background:#8a8fa0;flex:none}.att-chip.on i{background:#8fe39a;box-shadow:0 0 0 4px #8fe39a33}.att-chip.lost i{background:#f5a524;box-shadow:none}
  .att-chip button{font:600 12px Inter,system-ui,sans-serif;color:var(--ml-brand-dual-dark);background:none;border:0;padding:0 0 0 4px;cursor:pointer;white-space:nowrap}
  .att-chip span{overflow-wrap:anywhere}
  .att-chip .att-not{display:inline-grid}.att-chip .att-not b{grid-area:1/1;font-weight:inherit}.att-chip .att-not b+b,.att-chip .att-not.sure b{visibility:hidden}.att-chip .att-not.sure b+b{visibility:visible}
  .att-ov{position:fixed;inset:0;z-index:9500;background:#0b0c10cc;display:grid;place-items:center;padding:16px}
  .att-card{width:min(520px,100%);max-height:calc(100dvh - 32px);overflow:auto;background:#f4f2ed;color:#20231d;border-radius:20px;padding:24px;font:15px/1.5 Inter,system-ui,sans-serif;box-shadow:0 30px 80px #0007}
  .att-card:focus{outline:none}.att-card h2{margin:0 0 4px;font-size:24px;letter-spacing:-.02em}.att-card p{margin:0 0 14px;color:#5d6455;font-size:14px}
  .att-list{display:grid;grid-template-columns:1fr 1fr;gap:6px}
  .att-list button,.att-card .att-go{font:600 15px Inter,system-ui,sans-serif;text-align:left;padding:11px 12px;border-radius:12px;border:1.5px solid #d4d8cb;background:#fff;color:#20231d;cursor:pointer}
  .att-list button:hover{border-color:#20231d}
  .att-card input,.att-card textarea{width:100%;box-sizing:border-box;font:16px Inter,system-ui,sans-serif;padding:11px 12px;border-radius:12px;border:1.5px solid #b9bfae;background:#fff;color:#20231d}
  .att-card .att-go{background:var(--ml-brand);color:var(--ml-on-brand);border-color:var(--ml-brand);text-align:center;width:100%;margin-top:10px}
.att-away{text-align:center}.att-away .att-away-t{font:700 56px/1.1 Inter,system-ui,sans-serif;color:#20231d;margin:10px 0 12px;font-variant-numeric:tabular-nums}
  .att-card .att-skip{display:block;margin:4px auto 0;padding:12px;background:none;border:0;color:#5d6455;font:13px Inter,system-ui,sans-serif;text-decoration:underline;cursor:pointer}
  .att-err{color:#b4233a;font-size:13px;margin-top:8px;min-height:1em}
  .att-two{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:6px}
  .att-two .att-go{margin-top:0}
  .att-prep{margin:0 0 6px;padding-left:20px;display:flex;flex-direction:column;gap:10px}.att-prep b{display:block}.att-prep span{display:block;color:#5d6455;font-size:13px}.att-prep a{color:var(--ml-brand-text-light);font-weight:600}
  .att-card .att-alt{background:#fff;color:#20231d;border-color:#b9bfae}
  .att-chip.q-wait{border-color:var(--ml-brand-dual-dark)}.att-chip.q-now{background:var(--ml-brand);color:var(--ml-on-brand);border-color:var(--ml-brand)}.att-chip.q-now button{color:var(--ml-on-brand)}.att-chip.q-now i{background:var(--ml-on-brand);box-shadow:none}
  @media (max-width:420px){.att-list{grid-template-columns:1fr}}
  @media (max-width:760px){.att-chip{top:auto;bottom:14px}}
  .att-my{display:flex;flex-direction:column;gap:10px;max-height:56vh;overflow:auto;margin:6px 0 14px;text-align:left}
  .att-my-q{display:flex;flex-direction:column;gap:4px;padding:10px 12px;border:1px solid #e2e2da;border-radius:12px;font:500 14px/1.4 Inter,system-ui,sans-serif;color:#20231d}
  .att-my-q b{font-weight:650}.att-my-q small{color:#5b6070;font-size:13px;line-height:1.45}`;
  document.head.append(css);

  // me — { name, free }: ученик, которого узнал сервер (по устройству или коду); free — группа без списка, имя вводом
  let group = null, me = null, timer = null, chip = null, prep = null, nameAgain = false;
  let my = { items: [] }, myTimer = null; // «Мои ответы» (15.11): свои ответы в закрытых голосованиях занятия
  let q = { status: 'none' }, qTimer = null; // вопрос ученика: none | wait (place — номер в очереди) | now (преподаватель слушает) // prep — подготовка к уроку (модуль 9)

  // на этом компьютере другой ученик: прежнего помнит вся страница (голос, батл, «Печатаем код», ответы на слайдах, открытые окна).
  // Перезагрузка забывает всё сразу; сбрасывали по одному, и голос прежней ученицы оставался у следующего (02.01)
  function renew() { try { sessionStorage.removeItem('ml_type'); } catch (e) { /* приватный режим */ } location.reload(); }

  function overlay(html) {
    const ov = document.createElement('div');
    ov.className = 'att-ov';
    ov.innerHTML = '<div class="att-card" role="dialog" aria-modal="true" tabindex="-1">' + html + '</div>';
    document.body.append(ov);
    // второе касание того же двойного нажатия попадает уже в фон окна и закрывало его; Esc (ov.click ниже) не настоящее нажатие и проходит
    const shown = Date.now();
    ov.addEventListener('click', (e) => { if (e.target === ov && e.isTrusted && Date.now() - shown < 600) e.stopImmediatePropagation(); });
    // курсор сразу в поле, без поля: в окно, чтобы клавиши не доставались кнопке под ним. Esc: то же, что нажать мимо окна
    (ov.querySelector('input, textarea') || ov.firstElementChild).focus();
    ov.addEventListener('keydown', (e) => { if (e.key === 'Escape') ov.click(); });
    return ov;
  }

  // Первый раз на этом устройстве: ученик группы входит номером телефона и паролем кабинета (первый раз 0000), один раз;
  // вход привязывает этот телефон к ученику (accounts.state → bindDevice), и урок узнаёт его сам. Не ученик — «Я гость» с фамилией и именем.
  // Вписать имя вместо входа нельзя. Список ФИО группы не показываем.
  // 26.12 (Кирилл: «старый код… вообще не нужен. Теперь чисто по логину паролю»): поле кода из 6 цифр убрано
  const pause = () => new Promise((r) => setTimeout(r, 1500));
  function askAccount() {
    return new Promise((resolve) => {
      const ov = overlay('<h2>Вход на урок</h2><p>' + esc(group.title) + ' · войдите номером телефона и паролем от кабинета MetaLabs (первый раз пароль 0000). Спросим один раз на этом устройстве — дальше урок будет засчитываться вам сам.</p>'
        + '<input id="attMail" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" inputmode="tel" placeholder="Номер телефона" maxlength="200" style="margin-bottom:8px">'
        + '<input id="attPass" type="password" autocomplete="current-password" placeholder="Пароль" maxlength="200">'
        + '<div class="att-err" id="attErr" aria-live="polite"></div><button class="att-go" type="button" id="attIn">Войти</button>'
        // 26.12 (урок 25.12: ученик 40 минут не мог войти, а «напишите менеджеру» было без ссылки). Номер тот же, что в web/me/enter.js
        + '<p style="margin:16px 0 0">Не входит по номеру — <a href="https://wa.me/996990311113?text=' + encodeURIComponent('Здравствуйте! Не могу войти на урок, группа ' + group.title + '.') + '" target="_blank" rel="noopener" style="color:inherit;text-decoration:underline">напишите менеджеру в WhatsApp</a>, а пока смотрите урок гостем.</p>'
        + '<button class="att-go att-alt" type="button" id="attGuest">Я гость</button>'
        + '<button type="button" class="att-skip" id="attSkip" style="margin-top:10px">Я не из этой группы</button>');
      const mail = ov.querySelector('#attMail'), pass = ov.querySelector('#attPass'), err = ov.querySelector('#attErr'), btn = ov.querySelector('#attIn');
      mail.focus();
      const acc = async (path, body) => {
        const r = await fetch('/api/account/' + path, { signal: limit(25_000), method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), cache: 'no-store' }).catch(() => { throw new Error(NO_NET); });
        const d = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(d.error || 'Не получилось войти');
        return d;
      };
      const send = async () => {
        if (btn.disabled) return; // Enter второй раз, пока входим
        if (!mail.value.trim() || !pass.value) { err.textContent = 'Введите номер телефона и пароль.'; return; }
        btn.disabled = true; err.textContent = '';
        try {
          const { a, p } = await acc('login', { login: mail.value, password: pass.value });
          // номер родителя (24.12): у него нет урока; раньше в mlp_acc записывалось «undefined» поверх ключа ученика (найдено проверкой 26.12)
          if (!a) throw new Error(p ? 'Это номер родителя. Ученику — номер, который он оставил школе.' : 'Не получилось войти');
          (await import('/app/forget.js').catch(() => null))?.forgetStudent(); // общий компьютер: следы прежнего ученика не достаются вошедшему
          ls.set('mlp_acc', a);
          const st = await acc('state', { a, device: device() });
          if (st.step === 'ready') {
            ls.set('mlp_me', st.k); ls.set('mlp_who', st.who || ''); // и кабинет на этом телефоне откроется без входа
            const info = await (await fetch('/api/live/' + code + '/who?device=' + encodeURIComponent(device()), { signal: limit(), cache: 'no-store' })).json();
            if (info.me) { ov.remove(); resolve({ name: info.me.name, guest: false }); return; }
            err.textContent = 'Вы учитесь в другой группе: этот урок не ваш. Если это ошибка — напишите менеджеру.';
          } else {
            err.textContent = st.step === 'code' ? 'Этот аккаунт не связан со школой. Войдите номером телефона, который вы оставили школе.'
              : st.step === 'name' ? 'Откройте кабинет и допишите фамилию и имя: один раз.'
              : st.step === 'group' ? 'Менеджер ещё не поставил вас в группу. Пока смотрите урок гостем.'
              : st.step === 'blocked' ? 'Доступ приостановлен: ' + (st.reason || 'напишите менеджеру') + '.' : 'Не получилось войти.';
          }
        } catch (x) { err.textContent = x instanceof TypeError || x.name === 'TimeoutError' ? NO_NET : x.message; }
        await pause(); btn.disabled = false;
      };
      // 26.12, урок 25.12 в 19:11 (журнал сайта): зажатый Enter за 2 секунды исчерпал попытки пароля, потом кода — вход закрыт на 15 минут.
      // Повтор клавиши не отправляет; после отказа кнопка оживает через 1,5 с
      ov.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.repeat) send(); });
      ov.addEventListener('click', (e) => {
        if (e.target.id === 'attIn') send();
        if (e.target.id === 'attSkip') { ls.set(KEY_SKIP, '1'); ov.remove(); resolve(null); setTimeout(skipped); }
        if (e.target.id === 'attGuest') { ov.remove(); askGuest().then(resolve); }
      });
    });
  }

  // Гость урока (подсадили посмотреть): имя и, по желанию, контакт — устройство запомнится, в статистику группы не входит
  // qr — пришёл по QR «Для гостей» (23.11): телефон обязателен — по нему менеджер видит, что записанный на пробный пришёл
  function askGuest(qr) {
    return new Promise((resolve) => {
      // пробный урок (28.11, docs/UX.md §5з22): кода ученика там нет; телефон — по нему CRM узнаёт записанного
      const ov = overlay('<h2>' + (group.trial ? 'Добро пожаловать на пробный урок' : qr ? 'Добро пожаловать на урок' : 'Вы гость урока') + '</h2><p>' + (group.trial
        ? 'Напишите фамилию, имя и телефон: слайды пойдут у вас вслед за преподавателем. Спросим один раз на этом устройстве.'
        : esc(group.title) + ' · ' + (qr
        ? 'напишите фамилию, имя и телефон — и урок откроется у вас на телефоне: слайды, задания и голосования.'
        : 'напишите настоящие фамилию и имя по-русски — их увидят преподаватель и администратор. Телефон или Telegram — по желанию, если хотите, чтобы с вами связались.')) + '</p>'
        + '<input id="gName" placeholder="Фамилия Имя" autocomplete="name" autocapitalize="words" maxlength="60" style="margin-bottom:8px">'
        + (qr ? '<input id="gContact" type="tel" inputmode="tel" placeholder="Телефон, например 0700 123 456" autocomplete="tel" maxlength="20">' : '<input id="gContact" placeholder="Телефон или Telegram — по желанию" autocomplete="tel" maxlength="80">')
        + '<div class="att-err" id="attErr"></div><button class="att-go" type="button" id="gOk">Смотреть урок</button>'
        + (group.trial ? '' : '<button type="button" class="att-skip" id="gBack">Я ученик группы: войти по телефону</button>'));
      ov.querySelector('#gName').focus();
      const err = (t, code) => { ov.querySelector('#attErr').innerHTML = esc(t) + (code ? ' <button type="button" class="att-skip" id="gCode" style="display:inline;margin:0">Войти по телефону</button>' : ''); };
      const send = async (notMe) => {
        const r = await post('/guest', { device: device(), name: ov.querySelector('#gName').value, contact: ov.querySelector('#gContact').value, notMe, qr: !!qr });
        ov.remove();
        if (r.anketa) guestNote(r.name);
        resolve({ name: r.name, guest: true });
      };
      ov.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.repeat && e.target.tagName === 'INPUT') ov.querySelector('#gOk').click(); });
      ov.addEventListener('click', async (e) => {
        if (e.target.id === 'gBack' || e.target.id === 'gCode') { ov.remove(); askAccount().then(resolve); return; }
        if (e.target.id !== 'gOk') return;
        e.target.disabled = true;
        try { await send(false); } catch (x) {
          e.target.disabled = false;
          if (!x.maybe) { err(x.message, x.needCode); return; }
          // 19.11: ФИО похоже на ученика из списка — пусть сам решит: «Да» — вход телефоном и паролем (до 26.12 код ученика), «Нет» — гостем
          const q = overlay('<h2>Возможно, это вы: ' + esc(x.maybe) + '?</h2><p>Такой ученик есть в списке группы. Если это вы — войдите номером телефона и паролем кабинета, тогда урок засчитается вам.</p>'
            + '<div class="att-two"><button class="att-go" type="button" id="gYes">Да, это я</button><button class="att-go att-alt" type="button" id="gNo">Нет, я гость</button></div><div class="att-err" id="gqErr"></div>');
          q.addEventListener('click', async (ev) => {
            if (ev.target.id === 'gYes') {
              q.remove(); ov.remove();
              // 26.12: вход по телефону и паролю (урок 25.12: ученик застрял здесь на весь урок с просьбой ввести код)
              askAccount().then(resolve);
            }
            if (ev.target.id === 'gNo') {
              ev.target.disabled = true;
              try { await send(true); q.remove(); } catch (y) { q.querySelector('#gqErr').textContent = y.message; ev.target.disabled = false; }
            }
          });
        }
      });
    });
  }

  // Гость, пока анкета у группы не у всех: возможно, это ученик без кода — подсказать, как урок станет его
  function guestNote(name) {
    const ov = overlay('<h2>Вы на уроке гостем</h2><p>' + esc(name) + ' · если вы ученик этой группы, заполните анкету по ссылке, которая пришла вам в WhatsApp, <b>на этом телефоне</b>. Тогда уроки, на которых вы были гостем, засчитаются вам, а код придёт сразу.</p>'
      + '<button class="att-go" type="button" id="gnOk">Понятно</button>');
    ov.addEventListener('click', (e) => { if (e.target.id === 'gnOk') ov.remove(); });
  }

  // Группа без списка учеников — фамилия и имя вводом, обязательно (решение преподавателя 14.11): без них урок не засчитать.
  // Спрашиваем сразу по ссылке, даже до начала трансляции; имя запоминается на устройстве.
  function askName(again) {
    return new Promise((resolve) => {
      const ov = overlay('<h2>Ваши фамилия и имя</h2><p>' + esc(group.title) + ' · напишите фамилию и имя полностью, по-русски — так урок засчитается вам.' + (again ? ' <b>' + esc(typeof again === 'string' ? again : 'Проверьте: нужны фамилия и имя буквами.') + '</b>' : '') + '</p>'
        + '<input id="attName" placeholder="Фамилия Имя Отчество" autocomplete="name" autocapitalize="words" enterkeyhint="done" maxlength="60"><div class="att-err" id="attErr"></div><button class="att-go" type="button" id="attOk">Готово</button>');
      const input = ov.querySelector('#attName');
      input.value = ls.get('ml_me:' + group.title) || '';
      setTimeout(() => input.focus(), 50);
      const send = () => {
        const v = input.value.replace(/\s+/g, ' ').trim();
        const parts = v.split(' ');
        // фамилия из одной буквы бывает настоящей («Ю Ирина», 26.12): подробно проверяет сервер (nameProblem)
        if (!/^[\p{Script=Cyrillic}\s-]+$/u.test(v) || parts.length < 2 || parts.every((x) => x.replace(/-/g, '').length < 2)) { ov.querySelector('#attErr').textContent = 'Напишите фамилию и имя русскими буквами, например: Асанова Алина.'; input.focus(); return; }
        const name = v.toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (m, sep, ch) => sep + ch.toUpperCase()); // «ахмедова айжан» → «Ахмедова Айжан»
        ls.set('ml_me:' + group.title, name); ov.remove(); resolve({ name, free: true });
      };
      ov.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.repeat) send(); }); // повтор зажатой клавиши не отправляет (26.12)
      ov.addEventListener('click', (e) => { if (e.target.id === 'attOk') send(); });
    });
  }

  const tz = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { return ''; } };
  const day = () => new Date().toISOString().slice(0, 10);
  const KEY_VPN = () => 'ml_vpn:' + code + ':' + day();

  // VPN подменяет адрес — ученика в классе видно как «онлайн». Просим выключить на время урока (один раз за урок)
  function askVpn() {
    if (asking) return;
    asking = true;
    ls.set(KEY_VPN(), '1');
    const ov = overlay('<h2>Похоже, включён VPN</h2><p>' + esc(me.name) + ' · из-за VPN платформа не видит, что вы в классе, и отмечает вас «онлайн». Выключите VPN на время урока: отметка поправится сама через минуту.</p>'
      + '<p>Вы дома и подключаетесь онлайн — ничего делать не нужно.</p>'
      + '<button class="att-go" type="button" id="attVpnOk">Понятно</button>');
    ov.addEventListener('click', (e) => { if (e.target.id === 'attVpnOk') { ov.remove(); asking = false; } });
  }

  // «Где вы на уроке?» — ученик не в Wi-Fi класса. В классе — подтвердить местоположением телефона (VPN не мешает);
  // на сервер уходят координаты, хранится только расстояние до ноутбука преподавателя
  function askPlace() {
    if (asking) return;
    asking = true;
    const ov = overlay('<h2>Где вы на уроке?</h2><p>' + esc(me.name) + ' · если вы в классе — подтвердите местоположением (один раз за урок). Онлайн — ничего не нужно.</p>'
      + '<div class="att-err" id="attErr"></div>'
      + '<div class="att-two"><button class="att-go" type="button" id="attGeo">Я в классе</button><button class="att-go att-alt" type="button" id="attOnline">Я онлайн</button></div>'
      + '<button type="button" class="att-skip" id="attCode">Вписать код с экрана</button>'); // ноутбуком QR не отсканировать (SPEC.md, модуль 14)
    const close = placeClose = () => { ov.remove(); asking = placeAsk = false; placeClose = null; };
    const err = (t) => { ov.querySelector('#attErr').innerHTML = t; ov.querySelector('#attGeo').disabled = false; };
    ov.addEventListener('click', (e) => {
      if (e.target.id === 'attOnline') { ls.set(KEY_PLACE(), 'online'); close(); return; }
      if (e.target.id === 'attCode') { close(); askClassCode(false); return; }
      if (e.target.id !== 'attGeo') return;
      if (!navigator.geolocation) { err('Этот браузер не умеет определять местоположение. Отсканируйте QR с экрана в классе.'); return; }
      e.target.disabled = true;
      ov.querySelector('#attErr').textContent = 'Определяю местоположение…';
      navigator.geolocation.getCurrentPosition(async (pos) => {
        try {
          const r = await post('/locate', { device: device(), name: me.free ? me.name : undefined, lat: pos.coords.latitude, lon: pos.coords.longitude, acc: pos.coords.accuracy });
          if (r.inClass) { ls.set(KEY_PLACE(), 'class'); close(); paintChip('on', 'class'); return; }
          err('Вы примерно в ' + r.distance + ' м от класса — так не засчитать «в классе». Если вы всё же в классе — включите на телефоне точное местоположение и попробуйте ещё раз или отсканируйте QR с экрана.');
        } catch (x) { err(esc(x.message)); }
      }, (x) => {
        err(x.code === 1 ? 'Нет доступа к местоположению. Разрешите его для этого сайта в настройках браузера и нажмите ещё раз — или отсканируйте QR с экрана в классе.' : 'Не удалось определить местоположение. Попробуйте ещё раз у окна или отсканируйте QR с экрана.');
      }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 60000 });
    });
  }
  let placeAsk = false; // окно открыл сам ученик словом «онлайн» в плашке: проверка раз в 30 секунд его не закрывает
  const KEY_PLACE = () => 'ml_place:' + code + ':' + day(); // ответил «онлайн» сегодня — больше не спрашиваем
  let asking = false;
  let placeClose = null; // открыто «Где вы на уроке?»
  let check2Later = 0, check2Close = null; // «Позже» — не раньше чем через 5 минут: код с экрана могли уже убрать, а окно закрывало слайд каждые 30 секунд (27.12)
  // Код класса с экрана (ноутбук) — «в классе». second — вторая отметка в середине пары
  function askClassCode(second) {
    if (asking) return;
    asking = true;
    const ov = overlay('<h2>' + (second ? 'Вторая отметка' : 'Где вы на уроке?') + '</h2>'
      + '<p>' + (second ? 'Преподаватель включил вторую отметку. Впишите код с экрана в классе — 4 цифры.' : esc(me.name) + ' · в классе: впишите код с экрана, 4 цифры (телефоном можно отсканировать QR). Онлайн: ничего не нужно.') + '</p>'
      + '<input id="attCc" inputmode="numeric" maxlength="4" placeholder="····" style="font:700 30px/1 \'JetBrains Mono\',monospace;letter-spacing:.5em;text-align:center">'
      + '<div class="att-err" id="attErr"></div>'
      + '<div class="att-two"><button class="att-go" type="button" id="attCcOk">Я в классе</button>'
      + (second ? '<button class="att-go att-alt" type="button" id="attLater">Позже</button>' : '<button class="att-go att-alt" type="button" id="attOnline">Я онлайн</button>') + '</div>');
    const input = ov.querySelector('#attCc');
    input.focus();
    input.addEventListener('input', () => { input.value = input.value.replace(/\D/g, '').slice(0, 4); });
    const close = () => { ov.remove(); asking = false; check2Close = null; };
    if (second) check2Close = close;
    const send = async () => {
      if (input.value.length !== 4) { ov.querySelector('#attErr').textContent = 'В коде 4 цифры — он на экране в классе.'; return; }
      ov.querySelector('#attCcOk').disabled = true;
      try {
        const r = await post('/checkin', { cc: input.value, device: device(), name: me.free ? me.name : undefined });
        close(); need2 = false;
        paintChip('on', 'class');
        if (r.late && !second) chipNote('опоздание ' + r.lateMin + ' мин');
      } catch (err) { ov.querySelector('#attErr').textContent = err.message; await pause(); ov.querySelector('#attCcOk').disabled = false; }
    };
    ov.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.repeat) send(); }); // повтор зажатой клавиши не отправляет (26.12)
    ov.addEventListener('click', (e) => {
      if (e.target.id === 'attCcOk') send();
      if (e.target.id === 'attOnline') { ls.set(KEY_PLACE(), 'online'); close(); }
      if (e.target.id === 'attLater') { check2Later = Date.now() + 5 * 60_000; close(); }
    });
  }
  let need2 = false; // идёт вторая отметка, ученик её не прошёл: после «Позже» к коду возвращает плашка
  let halt = ''; // урок идёт, а пульт учителя молчит (attendance.js beat): paused — может вернуться, over — уже нет
  function chipNote(t) { const n = chip && chip.querySelector('.att-note'); if (n) n.textContent = ' · ' + t; }

  function paintChip(state, place) {
    if (!chip) { chip = document.createElement('div'); chip.className = 'att-chip'; (document.getElementById('tbMe') || document.body).append(chip); } // 15.11: в верхней панели презентации, не на слайде
    chip.classList.toggle('on', state === 'on');
    chip.classList.toggle('lost', lost);
    const who = '<span>' + esc(me.name) + '</span>';
    const now = (t) => '<i></i><span>' + (lost ? 'Нет связи, ждём…' : t) + '</span>'; // на телефоне другой надписи об обрыве не видно
    const help = ' <button type="button" data-a="help" aria-label="Подсказки: что здесь и зачем">?</button>';
    const not = '<button type="button" data-a="me" class="att-not' + (sure ? ' sure' : '') + '"><b>не вы?</b><b>выйти?</b></button>';
    const you = ' <span style="white-space:nowrap">' + not + help + '</span>'; // «?» не остаётся одна на второй строке (02.01)
    const code2 = need2 ? ' <button type="button" data-a="c2">Вписать код</button>' : '';
    lastPaint = [state, place];
    chip.onclick = chipClick; // и у гостя: «не вы?» и «?» (до 28.11 у гостя кнопки не отвечали)
    // гость на идущем уроке (24.12) — как ученик: «✋ Вопрос», голосования, печать; без «Перерыва» и «Не смогу быть»
    if (me.guest && !(state === 'on' && !group.trial)) { chip.innerHTML = now(group.trial ? 'Вы гость урока' : over || halt === 'over' ? 'Урок закончен' : halt ? 'Урок прервался, ждём преподавателя' : 'Вы гость · урок скоро начнётся') + ' · ' + who + ' ' + not + (group.trial ? '' : help); chip.classList.toggle('on', state === 'on'); return; }
    chip.classList.toggle('q-wait', state === 'on' && q.status === 'wait');
    chip.classList.toggle('q-now', state === 'on' && q.status === 'now');
    if (state === 'on' && q.status === 'now') chip.innerHTML = now('Преподаватель слушает вас: ' + (place === 'class' ? 'спрашивайте вслух' : 'включите микрофон в Meet и говорите')) + '<span class="att-note"></span> · ' + who + ' <button type="button" data-a="qx">готово</button>' + you;
    else if (state === 'on' && q.status === 'wait') chip.innerHTML = now('✋ Ваш вопрос в очереди' + (q.place ? ': ' + q.place + '-й' : '') + ', преподаватель позовёт') + '<span class="att-note"></span> · ' + who + ' <button type="button" data-a="qx">снять</button>' + code2 + you;
    else if (state === 'on') chip.innerHTML = now(me.guest ? 'Вы гость урока' : 'Вы на уроке' + (place === 'class' ? ' · в классе' : place === 'online' ? ' ·' : '')) + (!me.guest && place === 'online' && !lost ? '<button type="button" data-a="cc" title="Вы в классе? Нажмите и поправьте отметку">онлайн</button>' : '') + '<span class="att-note"></span> · ' + who
      + code2 + ' <button type="button" data-a="q">✋ Вопрос</button>' + (group.trial || me.guest ? '' : ' <button type="button" data-a="away">Перерыв</button>') + (my.items.length ? ' <button type="button" data-a="my">Мои ответы ' + my.right + '/' + my.total + '</button>' : '') + you;
    else if (state === 'excused') chip.innerHTML = '<i></i><span>Вы отпросились</span> · ' + who + you;
    else if (over || halt === 'over') chip.innerHTML = now('Урок закончен') + ' · ' + who + you; // 27.12: было «Урок скоро начнётся» и «Не смогу быть» сразу после конца урока
    else if (halt) chip.innerHTML = now('Урок прервался, ждём преподавателя') + ' · ' + who + you; // учитель пропал посреди урока: «скоро начнётся» и «Не смогу быть» неправда (02.01)
    else chip.innerHTML = now('Урок скоро начнётся') + ' · ' + who + (prep && prep.items.length && !prep.ready ? ' <button type="button" data-a="prep">Подготовка</button>' : prep && prep.ready ? ' <span>· готовы ✓</span>' : '') + ' <button type="button" data-a="ex">Не смогу быть</button>' + you;
  }
  async function chipClick(e) {
    const a = e.target.closest('[data-a]');
    if (!a) return;
    if (a.dataset.a === 'me') { // «не вы?»: вторым касанием, чтобы случайное не стоило входа заново; второе касание двойного нажатия не в счёт
      if (!sure) { sure = Date.now(); setTimeout(() => { sure = 0; repaint(); }, 6000); repaint(); return; }
      if (Date.now() - sure < 600) return;
      // компьютер забывает ученика целиком, как «Выйти» в кабинете: раньше отвязывалась только отметка, и практика сдавала работы за прежнего (02.01)
      const out = await import('/app/forget.js').catch(() => null);
      if (!out) { chipNote('нет связи'); return; }
      try { await post('/forget', { device: device() }); } catch (err) { if (err.net) { chipNote('нет связи'); return; } /* иначе всё равно спросим заново */ }
      out.forgetStudent(); me = null; sure = 0;
      if (group.trial) document.dispatchEvent(new Event('ml-guest-out')); else renew(); // пробный: промпт и сайт прежнего гостя убирает free-live.js
    }
    if (a.dataset.a === 'ex') askExcuse();
    if (a.dataset.a === 'help') { if (window.mlTour) window.mlTour.show(); else tour(true); }
    if (a.dataset.a === 'prep') askPrep();
    if (a.dataset.a === 'cc') { placeAsk = true; askPlace(); }
    if (a.dataset.a === 'c2') askClassCode(true);
    if (a.dataset.a === 'q') askQuestion();
    if (a.dataset.a === 'away') goAway();
    if (a.dataset.a === 'my') showMy();
    if (a.dataset.a === 'qx') { try { q = await post('/question/cancel', { device: device(), name: me.free ? me.name : undefined }); } catch (err) { chipNote(err.net ? 'нет связи, попробуйте ещё раз' : err.message); return; } repaint(); }
  }

  // ───────── «Мои ответы» (15.11): в каждом закрытом голосовании — что нажимал, итог, верный ответ и объяснение. Только свои.
  // варианты на слайде перемешаны: буква — та, что у этого варианта на экране (engine.js mlLetter), а не по порядку в файле урока
  const letter = (x, i) => (i >= 0 ? window.mlLetter(x.slide, i) : '—');
  async function loadMy() {
    if (!me || me.guest || (window.mlAwake && !window.mlAwake())) return;
    try {
      const d = await (await fetch('/api/live/' + code + '/poll/my?device=' + encodeURIComponent(device()), { cache: 'no-store' })).json();
      const had = my.items.length;
      my = d && d.items ? d : { items: [] };
      if (my.items.length !== had && lastPaint) paintChip(lastPaint[0], lastPaint[1]);
    } catch (e) { /* нет сети — в следующий раз */ }
  }
  function showMy() {
    const tone = { sure: '#2e7d32', changed: '#2e7d32', fixed: '#5b7a12', broke: '#b26a00', wrong: '#b4233a', none: '#6b6f7b' };
    const ov = overlay('<h2>Мои ответы на уроке</h2><p>Верно ' + my.right + ' из ' + my.total + '. Нажатия — по порядку: видно, где передумали.</p>'
      + '<div class="att-my">' + my.items.map((x) => '<div class="att-my-q"><b>' + window.rich(x.question || x.title) + '</b>'
        + '<span style="color:' + (tone[x.status] || '#6b6f7b') + '">' + (x.status === 'none' ? 'Вы не ответили' : 'Вы: ' + x.path.map((i) => letter(x, i)).join(' → ')) + (x.verdict ? ' · ' + esc(x.verdict) : '') + (x.sec !== null && x.status !== 'none' ? ' · ' + x.sec + ' с' : '') + '</span>'
        + (x.correct !== null && x.correct >= 0 ? '<span>Верно: <b>' + letter(x, x.correct) + '</b> «' + esc(x.choices[x.correct] || '') + '»' + (x.classAnswered ? ' · у класса верно ' + x.classRight + ' из ' + x.classAnswered + ' ответивших' : '') + '</span>' : '')
        + (x.explain ? '<small>' + window.rich(x.explain) + '</small>' : '') + '</div>').join('') + '</div>'
      + (my.reportPath ? '<a class="att-alt" style="display:block;text-align:center;margin-bottom:8px;padding:10px;border:1px solid #b9bfae;border-radius:12px;color:#20231d;text-decoration:none;font:600 14px Inter,system-ui,sans-serif" href="' + esc(my.reportPath) + '" target="_blank" rel="noopener">Все мои уроки →</a>' : '')
      + '<button class="att-go" type="button" id="myOk">Понятно</button>');
    ov.addEventListener('click', (e) => { if (e.target.id === 'myOk' || e.target === ov) ov.remove(); });
  }

  // ───────── «У меня вопрос» (14.11): очередь у преподавателя на презентации; «Слушаю» — ученик говорит в Meet
  let lost = false; // связь с уроком пропала (сообщает презентация, engine.js livePoll)
  document.addEventListener('ml-live-lost', (e) => { lost = e.detail; repaint(); });
  let lastPaint = ['wait', null], qChecked = false, over = false; // over — урок закончился, пока страница открыта
  const repaint = () => { if (chip && me) paintChip(lastPaint[0], lastPaint[1]); };
  function askQuestion() {
    const ov = overlay('<h2>У вас вопрос?</h2><p>Преподаватель увидит его на экране и позовёт вас, когда закончит мысль. Тогда ' + (lastPaint[1] === 'class' ? 'спросите вслух' : 'включите микрофон в Meet и спросите') + '. Можно коротко написать, о чём вопрос, — по желанию.</p>'
      + '<textarea id="attQText" rows="2" maxlength="200" placeholder="Например: зачем нужна третья строка"></textarea><div class="att-err" id="attErr"></div>'
      + '<button class="att-go" type="button" id="attQOk">✋ Поднять руку</button><button type="button" class="att-skip" id="attQCancel">Отмена</button>');
    ov.addEventListener('click', async (e) => {
      if (e.target.id === 'attQCancel' || e.target === ov) return ov.remove();
      if (e.target.id !== 'attQOk') return;
      e.target.disabled = true;
      try { q = await post('/question', { device: device(), name: me.free ? me.name : undefined, text: ov.querySelector('#attQText').value }); ov.remove(); repaint(); qWatch(); }
      catch (err) { ov.querySelector('#attErr').textContent = err.message; e.target.disabled = false; }
    });
  }
  // пока вопрос открыт — раз в 4 секунды: какой я в очереди, не зовёт ли преподаватель
  async function qWatch() {
    clearTimeout(qTimer);
    if (!me || q.status === 'none') return;
    try {
      const prev = q.status;
      q = await post('/question/mine', { device: device(), name: me.free ? me.name : undefined });
      if (prev !== 'now' && q.status === 'now' && navigator.vibrate) navigator.vibrate([200, 100, 200]);
      repaint();
    } catch (err) { /* нет связи — в следующий раз */ }
    if (q.status !== 'none') qTimer = setTimeout(qWatch, 4000);
  }

  // Подготовка к уроку: что сделать до урока и как проверить; «Всё готово» видит преподаватель
  function askPrep() {
    if (!prep || !prep.items.length) return;
    ls.set('ml_prep_seen:' + code, '1');
    const ov = overlay('<h2>До урока нужно</h2><p>Сделайте заранее — иначе на уроке уйдёт время на установку. У каждого пункта — как проверить себя.</p>'
      + '<ol class="att-prep">' + prep.items.map((x) => '<li><b>' + esc(x.title) + '</b>'
        + (x.key === 'install' ? '<span>Скачать: <a href="./materials/joint.zip" download>практика урока</a> · <a href="./materials/solo.zip" download>дополнительное задание</a> — распакуйте, откройте папку в VS Code, в терминале «npm install»</span>' : '')
        + '<span>Проверка: ' + esc(x.check) + '</span></li>').join('') + '</ol>'
      + '<div class="att-err" id="attErr"></div>'
      + (prep.ready ? '<p>Вы уже отметили: всё готово.</p><button type="button" class="att-go" id="attPrepClose">Закрыть</button>'
        : '<button class="att-go" type="button" id="attPrepOk">Всё готово</button><button type="button" class="att-skip" id="attPrepLater">Сделаю позже</button>'));
    ov.addEventListener('click', async (e) => {
      if (e.target.id === 'attPrepLater' || e.target.id === 'attPrepClose' || e.target === ov) return ov.remove();
      if (e.target.id !== 'attPrepOk') return;
      e.target.disabled = true;
      try { await post('/prep', { device: device(), name: me.free ? me.name : undefined }); prep.ready = true; ov.remove(); paintChip('wait'); }
      catch (err) { ov.querySelector('#attErr').textContent = err.message; e.target.disabled = false; }
    });
  }

  function askExcuse() {
    const ov = overlay('<h2>Не сможете быть на уроке?</h2><p>' + esc(me.name) + ' · напишите причину — преподаватель увидит, что вы предупредили.</p>'
      + '<textarea id="attReason" rows="3" maxlength="200" placeholder="Например: заболел, у врача"></textarea><div class="att-err" id="attErr"></div>'
      + '<button class="att-go" type="button" id="attSend">Отправить</button><button type="button" class="att-skip" id="attCancel">Отмена</button>');
    ov.addEventListener('click', async (e) => {
      if (e.target.id === 'attCancel' || e.target === ov) return ov.remove();
      if (e.target.id !== 'attSend') return;
      e.target.disabled = true;
      try { await post('/excuse', { device: device(), name: me.free ? me.name : undefined, reason: ov.querySelector('#attReason').value }); ov.remove(); paintChip('excused'); }
      catch (err) { ov.querySelector('#attErr').textContent = err.message; e.target.disabled = false; }
    });
  }

  // ───────── «Перерыв» ученика (29.11, Кирилл: «не просто пауза и таймер, а конкретно, что отошёл… не на таймер, а просто перерыв начали,
  // и фиксируется, насколько отходил»): экран «Перерыв»
  // с временем, урок идёт дальше; «Я здесь» — снова на уроке. Преподаватель видит «Отошли: …»; до 20 минут время урока засчитывается
  // (server/services/attendance.js away). Отошёл и перезагрузил страницу — экран вернётся (запомнено на этом устройстве)
  const KEY_AWAY = () => 'ml_away:' + code + ':' + me?.name; // с именем: на общем компьютере чужой перерыв не закрывает урок следующему (02.01)
  let awayTick = 0;
  let sure = 0; // когда нажали «не вы?» первый раз
  async function goAway() {
    try { await post('/away', { device: device(), name: me.free ? me.name : undefined, on: true }); ls.set(KEY_AWAY(), String(Date.now())); awayScreen(); } // начало по часам этого устройства: по ним идёт и отсчёт
    catch (err) { chipNote(err.message); }
  }
  function awayScreen() {
    const since = Number(ls.get(KEY_AWAY())) || Date.now();
    document.querySelector('.att-away')?.closest('.att-ov')?.remove();
    const ov = overlay('<div class="att-away"><h2>Перерыв</h2><p class="att-away-t" role="timer">0:00</p><p>Урок идёт дальше. Вернётесь — нажмите «Я здесь», слайды будут там, где сейчас преподаватель. Что прошло без вас, после урока будет в кабинете: «Повторить».</p>'
      + '<button class="att-go" type="button" id="attHere">Я здесь</button></div>');
    const t = ov.querySelector('.att-away-t');
    const draw = () => { const sec = Math.max(0, Math.round((Date.now() - since) / 1000)); t.textContent = Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); };
    clearInterval(awayTick); draw(); awayTick = setInterval(draw, 1000);
    ov.querySelector('#attHere').focus();
    ov.querySelector('#attHere').onclick = async (e) => {
      e.currentTarget.disabled = true;
      await beat(); // сначала «я здесь» с пометкой «отошёл»: время, пока телефон спал, засчитывается
      ls.set(KEY_AWAY(), '');
      // урок закончился — экран всё равно убрать; нет связи — повторяем сами (25.12): иначе у преподавателя ученик так и «на перерыве»
      const back = () => (me && !ls.get(KEY_AWAY()) ? post('/away', { device: device(), name: me.free ? me.name : undefined, on: false }).catch((err) => { if (err.net) setTimeout(back, 5000); }) : null);
      await back();
      clearInterval(awayTick); ov.remove();
    };
  }

  // ───────── Гость не в Wi-Fi класса (24.12, Кирилл: «гость мог открыть урок только, если он на том же wifi, что и учитель»):
  // урок закрыт непрозрачным экраном; «Попросить учителя впустить» — у учителя на экране урока «Впустить». Пока ждёт — проверка раз в 5 секунд
  let lockTimer = 0;
  function guestLock(r) {
    let ov = document.querySelector('.att-lock');
    clearTimeout(lockTimer);
    if (!r.locked) { ov?.closest('.att-ov')?.remove(); return; }
    const text = r.asked === 'wait' ? '<p>Просьба у преподавателя. Как только он впустит, урок откроется сам.</p>'
      : '<p>' + (r.asked === 'no' ? 'Преподаватель пока не впустил. Можно попросить ещё раз.' : 'Гостю урок открывается в Wi-Fi класса. Вы не в нём: подключитесь к Wi-Fi класса или попросите преподавателя впустить вас.') + '</p>'
        + '<button class="att-go" type="button" id="attKnock">Попросить учителя впустить</button><div class="att-err" id="attErr"></div>';
    if (!ov) {
      const o = overlay('<div class="att-lock"></div>');
      o.style.background = '#0b0c10'; // урок под экраном не виден
      ov = o.querySelector('.att-lock');
      o.addEventListener('click', async (e) => {
        if (e.target.id === 'attNotGuest') { // ученик по ошибке вошёл гостем — забыть гостя и спросить вход заново
          try { await post('/forget', { device: device() }); } catch (err) { /* всё равно спросим */ }
          o.remove(); me = null; chip?.remove(); chip = null; start(); return;
        }
        if (e.target.id !== 'attKnock') return;
        e.target.disabled = true;
        try { guestLock({ locked: true, asked: (await post('/guest/knock', { device: device() })).asked }); }
        catch (err) { ov.querySelector('#attErr').textContent = err.message; e.target.disabled = false; }
      });
    }
    if (ov.was !== text) { ov.was = text; ov.innerHTML = '<h2>Вы гость урока</h2>' + text + '<button type="button" class="att-skip" id="attNotGuest">Я ученик этой группы</button>'; } // то же самое не перерисовываем: кнопка под пальцем и сообщение об ошибке остаются
    if (r.asked === 'wait') lockTimer = setTimeout(beat, 5000);
  }

  // «я здесь»: пока сервер считает урок (tracking) — всегда, даже из скрытой вкладки; вне урока забытая вкладка молчит (engine.js: awake)
  let tracking = false;
  async function beat() {
    if (!me || (!tracking && window.mlAwake && !window.mlAwake())) return;
    try {
      const r = await post('/beat', { device: device(), name: me.free ? me.name : undefined, visible: document.visibilityState !== 'hidden', tz: tz() });
      // в другой вкладке вошёл другой ученик: отметка уже его, и имя в плашке, и перерыв, и вопрос должны быть его (02.01)
      if (!me) return;
      if (((me.free ? ls.get('ml_me:' + group.title) : r.name) || me.name) !== me.name) { renew(); return; }
      halt = r.halt || ''; need2 = !!r.needCheck2;
      tracking = !!r.tracking;
      guestLock(r);
      if (r.locked) return;
      if (!chip || !chip.textContent.includes('отпросились') || r.tracking) paintChip(r.tracking ? 'on' : 'wait', r.tracking ? (r.checkedIn ? 'class' : r.place) : null);
      if (r.tracking && q.status === 'none' && !qChecked && !group.trial) { qChecked = true; try { q = await post('/question/mine', { device: device(), name: me.free ? me.name : undefined }); if (q.status !== 'none') { repaint(); qWatch(); } } catch (err) { /* */ } } // перезагрузил страницу с открытым вопросом
      // урок идёт: в группе со списком — «Где вы?» (один раз за день, если ответил «онлайн»); вторая отметка — по запросу
      if (!r.needCheck2) check2Close?.(); // отметился камерой по QR или урок закончился
      if (!r.askPlace && !(placeAsk && r.place === 'online')) placeClose?.();
      if (r.tracking && r.needCheck2) { if (Date.now() > check2Later) askClassCode(true); }
      // не в Wi-Fi класса: включён VPN — попросить выключить; иначе — «Где вы?» с подтверждением местоположением (один раз за урок)
      else if (r.tracking && r.vpn && !ls.get(KEY_VPN())) askVpn();
      else if (r.tracking && r.askPlace && !ls.get(KEY_PLACE())) askPlace();
    } catch (err) {
      // устройство отвязали (новый код, ученика убрали из группы) — спросим код снова
      // имя не принято (группа без списка) — забыть сохранённое и спросить заново
      if (me && err.field === 'pin') renew();
      else if (me && err.field === 'name') { if (me.free && group) ls.set('ml_me:' + group.title, ''); nameAgain = err.message || true; me = null; chip?.remove(); chip = null; start(); }
    }
  }

  // «Я не из этой группы» стоит рядом с «Я гость»: промахнулся, и отметки больше не было, а ученик об этом не знал (27.12)
  function skipped() {
    chip?.remove();
    chip = document.createElement('div'); chip.className = 'att-chip';
    chip.innerHTML = '<i></i><span>Вы не отмечены на уроке</span><button type="button">Войти</button>';
    chip.querySelector('button').onclick = () => { ls.set(KEY_SKIP, ''); chip.remove(); chip = null; start(); };
    (document.getElementById('tbMe') || document.body).append(chip);
  }
  let startTimer = 0;
  async function start() {
    clearInterval(timer); clearTimeout(startTimer); clearTimeout(qTimer);
    q = { status: 'none' }; my = { items: [] }; qChecked = false; clearInterval(awayTick); document.querySelector('.att-away')?.closest('.att-ov').remove(); // прежнего ученика
    let info;
    // 25.12: сервер не ответил на первый же запрос — пробуем снова. Раньше страница молча оставалась без отметки: слайды идут, а ученика «нет на уроке»
    try {
      const r = await fetch('/api/live/' + code + '/who?device=' + encodeURIComponent(device()), { signal: limit(), cache: 'no-store' });
      if (r.status >= 500 || r.status === 429) throw new Error('сервер ' + r.status);
      info = await r.json();
    } catch (e) { startTimer = setTimeout(start, 4000); return; }
    group = info.group;
    if (!group) return; // ссылка без группы — посещаемость не ведётся
    if (group.needCode && !info.me && ls.get(KEY_SKIP) && !GUEST_QR) return skipped(); // «я не из этой группы» — только в группе с кодами; без списка имя обязательно
    if (info.me) me = { name: info.me.name, guest: !!info.me.guest };
    else if (GUEST_QR || group.trial) me = await askGuest(true); // QR «Для гостей» и показ пробного — сразу имя и телефон, без вопроса про код ученика
    else if (group.needCode) me = await askAccount();
    else {
      const saved = ls.get('ml_me:' + group.title) || '';
      me = saved.includes(' ') && !nameAgain ? { name: saved, free: true } : await askName(nameAgain);
      nameAgain = false;
    }
    if (!me) { chip?.remove(); chip = null; return; }
    clearInterval(myTimer); if (!group.trial) { loadMy(); myTimer = setInterval(loadMy, 40_000); } // на пробном голосований нет
    if (!me.guest) {
      try { prep = await (await fetch('/api/live/' + code + '/prep?device=' + encodeURIComponent(device()) + (me.free ? '&name=' + encodeURIComponent(me.name) : ''), { signal: limit(), cache: 'no-store' })).json(); } catch (e) { prep = null; }
      if (!prep || !Array.isArray(prep.items)) prep = null; // сервер ответил ошибкой — без подготовки, а не без плашки «Вы на уроке»
      // до начала урока — один раз показать, что подготовить
      if (mode === 'ready' && prep && prep.items && prep.items.length && !prep.ready && !ls.get('ml_prep_seen:' + code)) setTimeout(askPrep, 600);
    }
    beat();
    timer = setInterval(beat, 30000);
    if (ls.get(KEY_AWAY()) && !me.guest) awayScreen(); // отошёл и перезагрузил страницу
    tour(false);
  }
  // Подсказки ученику (16.11): один раз, после входа — не поверх окна входа и других вопросов; в режиме «сам» — свои (engine.js)
  function tour(now) {
    if (!me || document.body.classList.contains('self-mode') || group?.trial) return; // на пробном подсказки урока группы не к месту
    import('/app/tours.js').then((m) => {
      m.tourFor(me.guest ? 'student-guest' : 'student-live', { delay: 1200, ready: () => !document.querySelector('.att-ov') && document.getElementById('cbOverlay').hidden && !!document.querySelector('.att-chip') });
      if (now) window.mlTour.show();
    }).catch(() => { /* без /app — без подсказок */ });
  }
  // урок начался или закончился (сообщает презентация, engine.js) — сразу «я здесь»: плашка не отстаёт от надписи вверху;
  // окно «До урока нужно» больше не к месту — закрываем
  document.addEventListener('ml-live-mode', (e) => {
    over = e.detail === 'closed';
    if (e.detail === 'live' || e.detail === 'free') document.querySelectorAll('.att-ov').forEach((ov) => { if (ov.querySelector('.att-prep')) ov.remove(); });
    if (me) beat();
  });
  // голос не принят: телефон не узнан (нажал «Я не из этой группы» или вход не удался) — снова окно входа (26.12, engine.js pollVote)
  let relogin = false; // два отказа подряд (голос и итог набора) не открывают два окна
  document.addEventListener('ml-need-login', async () => {
    if (me && !me.guest) return;
    if (relogin || document.querySelector('.att-ov')) return; // окно уже открыто или открывается
    try { localStorage.removeItem(KEY_SKIP); } catch (e) { /* приватный режим */ }
    relogin = true; me = null; clearInterval(timer);
    try { await start(); } finally { relogin = false; }
  });
  // вкладку свернули или вернули — сразу сообщаем (так точнее «урок на экране»)
  document.addEventListener('visibilitychange', () => { if (me) beat(); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
