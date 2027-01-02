// Пробный урок (28.11, docs/UX.md §5з22): презентация ml-free (web/free/01/ — её страница и вид как есть, scripts/free-deck.mjs)
// и то, что платформа даёт уроку:
//  · слайд знакомства — о том, кто ведёт показ («О себе» в кабинете, «Пробный урок»); без показа вошедший учитель видит свой;
//  · учитель по ссылке показа (?live=код, кнопка «Провести пробный урок»): в панели листания «▶ Начать урок» и «Ссылка для гостей»
//    с числом пришедших; урок начал — его слайд уходит гостям (02.12: начинает учитель сам, а не открытие презентации);
//  · гость по короткой ссылке /p/код (24.12, без QR и без проверки Wi-Fi): один раз фамилия, имя и телефон (web/app/attend.js),
//    слайды идут за учителем.
// Презентация листается через адрес #slide-N (её собственный способ) — сама она платформу не знает.
(function () {
  const code = (new URLSearchParams(location.search).get('live') || '').toLowerCase(); // код диктуют и набирают заглавными (02.01)
  const slideNo = () => Number((/^#slide-(\d+)$/.exec(location.hash) || [])[1] || 1) - 1;
  const opts = { credentials: 'same-origin', cache: 'no-store' };
  const limit = () => AbortSignal.timeout?.(10_000); // запрос без ответа (сменилась сеть) — обрыв (27.12, как liveFetch в engine.js)
  const css = document.createElement('link');
  css.rel = 'stylesheet'; css.href = '/app/colors.css'; // цвета окон входа гостя и экрана ссылки — те же, что на уроках
  document.head.append(css);

  // ───────── телефон (02.01): у ml-free длинный слайд обрезан сверху и справа, поля промпта сжаты в полоску. Здесь слайд прокручивается
  // целиком, а карточки стоят в один столбец. Правила живут тут, а не в web/free/01: следующая сборка презентации их не сотрёт
  const phone = document.createElement('style');
  phone.textContent = '@media (max-width:900px),(max-height:500px){'
    + '.lesson-body .slide.is-active{overflow:hidden auto;justify-content:safe center;padding-bottom:150px}.lesson-body .slide.is-active>*{flex-shrink:0}'
    + '.lesson-body .slide :is(.ai-chapter,.wheel2,.brief-layout--five,.brief-form,.brief-panel,.slide-publish-container){height:auto;max-height:none;overflow:visible}'
    + '.lesson-body .slide>:is(.ai-chapter,.wheel2,.route-showcase){height:auto;max-height:none;overflow:visible}'
    + '.lesson-body .live-prompt{height:auto;max-height:none}}'
    + '@media (max-width:900px){.lesson-body .slide :is(.fs-scope-cards,.fs-specialize-clean,.fs-specialize-paths,.technology-cards,.lab-layout){grid-template-columns:minmax(0,1fr)}'
    // дом во всю ширину, текст под ним; номер слайда не ложится на подпись; имя файла целиком
    + '.lesson-body .house-layout>.house-body{grid-template-columns:minmax(0,1fr)}.lesson-body .house-layout>.house-body>.house-copy{min-height:0}'
    + '.lesson-body .slide>.eyebrow{max-width:calc(100% - 96px);letter-spacing:.06em;line-height:1.3}'
    + '.lesson-body .selected-file{grid-template-columns:auto minmax(0,1fr)}.lesson-body .selected-file__status{grid-column:2}.lesson-body .selected-file__meta b{white-space:normal;overflow-wrap:anywhere}'
    // главная практика: было 7-10 пикселей; 16 в полях ещё и не даёт iPhone приближать страницу при наборе
    + '.lesson-body .brief-layout--five{grid-template-columns:minmax(0,1fr)}.lesson-body .brief-form{min-width:0;box-sizing:border-box}.lesson-body :is(.brief-form,.brief-panel){grid-template-columns:minmax(0,1fr)}.lesson-body :is(.brief-form,.brief-panel)>*{min-width:0;max-width:100%}'
    + '.lesson-body .brief-layout--five :is(label,button,a,small,span){font-size:14px}.lesson-body .brief-layout--five :is(input,textarea,select){font-size:16px}'
    + '.lesson-body .brief-layout--five :is(em,.brief-optional,.brief-stepper b,.brief-stepper span){font-size:12px}.lesson-body .brief-layout--five b{font-size:12px}.lesson-body .brief-layout--five .live-prompt,.lesson-body .brief-layout--five .live-prompt *{font-size:14px}'
    + '.lesson-body .brief-form .brief-form-nav{display:flex;flex-wrap:wrap}.lesson-body .brief-output__hint{display:none}.lesson-body .brief-helper{grid-template-columns:minmax(0,1fr)}.lesson-body .brief-form .brief-form-nav>span{flex:1 0 100%;order:-1}.lesson-body .brief-form .brief-form-nav>#briefPrev{min-width:0}.lesson-body .brief-form .brief-form-nav>#briefNext{flex:1;min-width:0}}' // счётчик своей строкой: рядом с кнопками он уходил под «Дальше»
    // на ноутбуке уже 1500 подсказка «F полный экран» уходила под панель листания; клавиши те же по кнопке «?»
    + '@media (max-width:1500px){.lesson-body .shortcut-tip{display:none}}'
    + '.lesson-body .wheel2-empty :is(b,span){position:static;width:auto;height:auto;text-shadow:none}';
  document.head.append(phone);

  // ───────── публикация сайта гостя (02.01)
  const copy = document.getElementById('publishResultCopyBtn'), said = document.getElementById('publishResultMessage');
  const fresh = document.getElementById('publishResultLink'), other = document.getElementById('publishResultResetBtn');
  if (copy && said && fresh && other) {
    // ответ на «Скопировать ссылку» презентация пишет под карточкой, на телефоне его не видно: говорит сама кнопка
    const label = copy.textContent;
    new MutationObserver(() => {
      if (!said.textContent.startsWith('✓')) { if (said.textContent) said.scrollIntoView({ block: 'nearest' }); return; }
      copy.textContent = 'Скопировано'; setTimeout(() => { copy.textContent = label; }, 2000);
    }).observe(said, { childList: true });
    // «Загрузить другой файл» заменяет сайт: прежний закрываем, когда новый уже опубликован (раньше он оставался открытым, и удалить его было нечем)
    let old = null;
    const saved = () => { // запись презентации о публикации: ключ удаления есть только в ней
      try { for (let i = 0; i < localStorage.length; i++) { const v = localStorage.getItem(localStorage.key(i)); if (v && v.includes('"deleteToken"')) return JSON.parse(v); } } catch (e) { /* хранилище закрыто */ }
      return null;
    };
    other.addEventListener('click', () => { old = saved() || old; }, true);
    new MutationObserver(() => {
      if (!old || !fresh.getAttribute('href') || fresh.href === old.url) return;
      const { publicationId, deleteToken } = old; old = null;
      fetch('/api/free/delete', { ...opts, method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ publicationId, deleteToken }) })
        .then((r) => { said.textContent = r.ok ? 'Прежний сайт закрыт, работает эта ссылка.' : 'Прежний сайт пока открыт по старой ссылке.'; }, () => { said.textContent = 'Прежний сайт пока открыт по старой ссылке.'; });
    }).observe(fresh, { attributes: true, attributeFilter: ['href'] });
  }

  // ───────── тема и промпт гостя (02.01)
  const $ = (id) => document.getElementById(id), watch = (el, f) => { if (el) { new MutationObserver(f).observe(el, { childList: true, characterData: true, subtree: true }); f(); } };
  // почему файл не принят, написано ниже экрана телефона: подводим к сообщению
  watch($('publishMessage'), () => { if ($('publishMessage').textContent) $('publishMessage').scrollIntoView({ block: 'center' }); });
  // одна тема: колесо крутить не из чего, а вписавший её гость оставался без темы и без объяснения. Она и есть выбранная
  watch($('ideaList'), () => {
    const one = /^1\/8 · (.+)$/.exec($('ideaList').textContent)?.[1], theme = document.querySelector('#briefForm [name="theme"]');
    if (!one || !theme) return;
    let fresh = true; // вписана сейчас (презентация при этом стирает выбранную). После обновления страницы она уже выбрана и правку гостя на слайде 19 не затирает
    try { fresh = localStorage.getItem('metalabs-selected-idea') !== one; } catch (e) { /* хранилище закрыто */ }
    $('winnerLabel').textContent = 'Ваша тема'; $('winnerIdea').textContent = one; $('winnerBox').classList.add('active');
    try { localStorage.setItem('metalabs-selected-idea', one); } catch (e) { /* хранилище закрыто */ }
    if (theme.value !== one && (fresh || !theme.value.trim())) { theme.value = one; theme.dispatchEvent(new Event('input', { bubbles: true })); }
  });
  // «Заполните 4 пункта» ничего не делала. Переход к первому пропущенному с подсказкой в презентации есть, но на отключённой кнопке «Скопировать промпт»
  const next = $('briefNext'), copyAsk = $('copyPrompt'), SKIPPED = 'К пропущенному пункту';
  watch(next, () => { if (next.textContent === 'Заполните 4 пункта') next.textContent = SKIPPED; });
  next?.addEventListener('click', (e) => { if (/пункт/.test(next.textContent)) { e.stopImmediatePropagation(); copyAsk.disabled = false; copyAsk.click(); } else if (/готов/.test(next.textContent)) { copyAsk.click(); copyAsk.scrollIntoView({ block: 'center' }); } }, true); // «Промпт готов ✓» не отвечала, а «Скопировать промпт» на телефоне ниже экрана
  // слайды обещают файл, а промпт просил вывести код: загрузить на следующем слайде было нечего. localStorage в песочнице сайта останавливает весь скрипт
  const ask = (t) => t.replace(/Выведи только готовый код index\.html[^\n]*/, 'Приложи готовый файл index.html, чтобы его можно было скачать. Не используй localStorage.');
  watch($('livePrompt'), () => { for (const n of $('livePrompt').childNodes) if (n.nodeType === 3 && ask(n.data) !== n.data) n.data = ask(n.data); });
  const clip = navigator.clipboard, write = clip?.writeText?.bind(clip);
  if (write) clip.writeText = (t) => write(ask(t));
  // слайд открывается с заголовка, а не там, где его пролистали в прошлый раз
  for (const s of document.querySelectorAll('.slide')) new MutationObserver(() => { if (s.classList.contains('is-active') && !s.seen) s.scrollTop = 0; s.seen = s.classList.contains('is-active'); }).observe(s, { attributes: true, attributeFilter: ['class'] });

  // ───────── слайд знакомства: имя, подпись, рассказ, ссылки — того, кто ведёт; пустое имя — слайд как в ml-free
  function mentor(m) {
    const card = document.querySelector('.speaker-bio-card');
    if (!card || !m || !m.name) return;
    card.querySelector('.speaker-title h3').textContent = m.name;
    card.querySelector('.speaker-role').textContent = m.role;
    card.setAttribute('aria-label', m.name + ', ' + m.role);
    const bio = card.querySelector('.speaker-bio__text');
    bio.textContent = m.bio; bio.hidden = !m.bio; bio.style.whiteSpace = 'pre-line'; // абзацы — как учитель их написал
    const links = card.querySelector('.speaker-bio__links');
    if (links) {
      for (const [kind, href, label] of [['insta', m.instagram, 'Instagram'], ['site', m.site, 'Сайт']]) {
        const a = links.querySelector('.social-pill--' + kind);
        if (!a) continue;
        a.hidden = !href; a.href = href || '#';
        a.querySelector('span').textContent = label;
      }
      links.hidden = !m.instagram && !m.site;
    }
  }
  fetch('/api/free/mentor' + (code ? '?live=' + encodeURIComponent(code) : ''), opts).then((r) => (r.ok ? r.json() : null)).then(mentor).catch(() => {});
  if (!code) return; // без показа — просто презентация: учитель смотрит, что увидят гости

  // ───────── учитель: ведёт показ
  function lead() {
    let sent = -1, on = false; // on — урок начат. До этого слайды гостям не уходят: гости приходят по ссылке и листают сами
    const push = (force) => {
      if (!on) return;
      const i = slideNo();
      if (i === sent && !force) return;
      sent = i;
      fetch('/api/live/' + encodeURIComponent(code), { ...opts, signal: limit(), method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ state: { slide: i } }) })
        .then((r) => { if (!r.ok) sent = -1; }).catch(() => { sent = -1; setTimeout(push, 3000); }); // нет связи — повторяем: гости не ждут следующего нажатия
    };
    // презентация листает через history.pushState / replaceState — следим за адресом
    for (const k of ['pushState', 'replaceState']) { const f = history[k]; history[k] = function () { const r = f.apply(this, arguments); setTimeout(push, 0); return r; }; }
    addEventListener('hashchange', () => push());
    setInterval(async () => {
      if (document.hidden || !on) return;
      const d = await fetch('/api/live/' + encodeURIComponent(code), { ...opts, signal: limit() }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
      if (sent === -1 || Number(d?.state?.slide) === sent) push(true); // слайд сменили с другого устройства: своим старым не затираем
    }, 60_000); // раз в минуту — «показ идёт», даже если слайд не меняли
    // 02.12 (Кирилл: «не по нажатию на провести пробный начало пробного фиксировалось, а когда начата трансляция. Трансляцию
    // учитель сам начинает»): в панели листания яркая «▶ Начать урок»; нажал — сервер записал начало показа (live.go, started_at),
    // вместо кнопки «● Урок идёт». Перезагрузил страницу посреди урока — состояние берётся с сервера, второй раз начинать не нужно
    const go = document.createElement('button');
    go.type = 'button'; go.className = 'ml-free-go control-icon'; go.title = 'Гости увидят ваш слайд, показ появится в «Кто пришёл»';
    go.style.cssText = 'width:auto;padding:0 14px;display:none;align-items:center;white-space:nowrap;font-weight:700;background:var(--ml-brand);color:var(--ml-on-brand);border-color:transparent'; // цвет — из /app/colors.css (подключён выше), здесь его не пишем
    go.textContent = '▶ Начать урок';
    const lamp = document.createElement('span');
    lamp.className = 'ml-free-on'; lamp.setAttribute('role', 'status');
    lamp.style.cssText = 'display:none;align-items:center;gap:6px;padding:0 10px;white-space:nowrap;font-size:12px;font-weight:600'; // размер как у кнопок панели
    lamp.innerHTML = '<i style="flex:none;width:8px;height:8px;border-radius:50%;background:#e5484d"></i>Урок идёт';
    const paint = () => { go.style.display = on ? 'none' : 'inline-flex'; lamp.style.display = on ? 'inline-flex' : 'none'; };
    go.addEventListener('click', async () => {
      go.disabled = true; go.blur();
      try {
        const r = await fetch('/api/live/' + encodeURIComponent(code) + '/go', { ...opts, method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ state: { slide: slideNo() } }) });
        if (r.ok) { on = true; sent = slideNo(); paint(); } else go.textContent = r.status === 401 ? 'Войдите в кабинет' : 'Не началось';
      } catch (e) { go.textContent = 'Нет связи'; } // 25.12: раньше кнопка молчала, и учитель думал, что урок идёт
      go.disabled = false;
    });
    fetch('/api/live/' + encodeURIComponent(code), opts).then((r) => (r.ok ? r.json() : null)).then((d) => { on = !!d && (d.mode === 'live' || d.mode === 'free'); paint();
      const at = Number(d?.state?.slide) || 0; // открыли заново посреди показа (другой ноутбук): продолжаем со слайда гостей, а не с обложки (27.12)
      if (on && at && !slideNo()) location.hash = '#slide-' + (at + 1);
      push(true); }).catch(paint);
    // 24.12 (Кирилл: «Пробные занятия надо упростить. Убрать qr, убрать отметку по wifi что бы просто по ссылке пройти», «у пробного
    // урока простая ссылка должна быть, которую легко открыть»): «Ссылка для гостей» — короткий адрес /p/код крупно, для проектора
    // и чтобы продиктовать, и «Скопировать» (отправить в WhatsApp). Кнопка — в панели листания ml-free рядом с «весь экран»; на ней — сколько пришло
    const link = location.host + '/p/' + code;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'ml-free-link control-icon'; b.title = 'Короткая ссылка для гостей: показать на экране, продиктовать или отправить';
    b.style.cssText = 'width:auto;padding:0 12px;display:inline-flex;align-items:center;gap:5px;white-space:nowrap;font-weight:600';
    b.innerHTML = '<span>Ссылка<i style="font-style:normal"> для гостей</i></span><b style="font-weight:700"></b>';
    const nav = document.querySelector('.lesson-controls');
    // 25.12: с телефона учителя кнопки не помещались в панель и ложились друг на друга: там остаются листание, «Начать урок» и «Ссылка»
    const css = document.createElement('style');
    css.textContent = '@media (max-width:640px){.lesson-controls{display:flex!important;align-items:center;gap:6px}.lesson-controls>#prevBtn{margin-right:auto}.lesson-controls>#prevBtn~:not(#nextBtn,.ml-free-go,.ml-free-on,.ml-free-link),.ml-free-link i,.ml-free-link b{display:none!important}.ml-free-link,.ml-free-go{flex:0 1 auto;min-width:0}}';
    document.head.append(css);
    if (nav) { for (const x of [go, lamp, b]) nav.insertBefore(x, document.getElementById('fullscreenBtn')); nav.style.gridAutoFlow = 'column'; } // у панели сетка на свои кнопки: лишние — новыми колонками, не второй строкой
    else document.body.append(go, lamp, b);
    let ov = null;
    const count = () => fetch('/api/live/' + encodeURIComponent(code) + '/trial-guests', opts).then((r) => (r.ok ? r.json() : null)).then((d) => {
      if (!d) return;
      b.querySelector('b').textContent = '· пришли ' + d.guests;
      if (ov) ov.querySelector('.n').textContent = d.guests;
    }).catch(() => {});
    count(); setInterval(() => { if (!document.hidden) count(); }, 20_000); // скрытая вкладка не опрашивает сервер (23.12, лимит базы)
    const close = () => { ov?.remove(); ov = null; };
    const open = () => {
      ov = document.createElement('div');
      ov.className = 'ml-free-linkov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Ссылка для гостей');
      // тёмный экран, как остальные экраны для проектора (web/app/checkin-qr.js); адрес — самым крупным, его читают с задних рядов
      ov.style.cssText = 'position:fixed;inset:0;z-index:9800;background:#0d0e12;color:#f1f2f4;display:grid;place-content:center;justify-items:center;gap:4vh;padding:6vh 5vw;text-align:center;font-family:Inter,system-ui,sans-serif';
      ov.innerHTML = '<h2 style="margin:0;color:inherit;font-size:clamp(28px,4vw,64px);line-height:1.05;letter-spacing:-.03em">Откройте на телефоне</h2>'
        + '<p class="u" style="margin:0;font:800 clamp(30px,6vw,110px)/1.1 \'JetBrains Mono\',monospace;color:var(--ml-brand-dual-dark);overflow-wrap:anywhere;user-select:all"></p>'
        + '<p style="margin:0;font-size:clamp(16px,1.8vw,28px);color:#c9ccd5">Напишите фамилию, имя и телефон, и урок у вас</p>'
        + '<p style="margin:0;font-size:clamp(18px,2vw,32px);font-weight:700">Пришли: <span class="n" style="color:var(--ml-brand-dual-dark)">0</span></p>'
        + '<div style="display:flex;gap:12px;flex-wrap:wrap;justify-content:center"><button type="button" class="c" style="border:0;border-radius:12px;padding:12px 22px;font:700 17px Inter,sans-serif;cursor:pointer;background:var(--ml-brand);color:var(--ml-on-brand)">Скопировать</button>'
        + '<button type="button" class="x" style="background:none;border:1px solid #474b56;color:#f1f2f4;border-radius:12px;padding:12px 22px;font:600 17px Inter,sans-serif;cursor:pointer">Закрыть</button></div>';
      ov.querySelector('.u').textContent = link;
      const c = ov.querySelector('.c');
      c.onclick = () => navigator.clipboard.writeText(location.protocol + '//' + link).then(() => { c.textContent = 'Скопировано'; setTimeout(() => { c.textContent = 'Скопировать'; }, 2000); }, () => { c.textContent = 'Выделите ссылку и скопируйте'; });
      ov.querySelector('.x').onclick = close;
      document.body.append(ov);
      c.focus();
      count();
    };
    b.addEventListener('click', () => { b.blur(); if (ov) close(); else open(); });
    document.addEventListener('keydown', (e) => { if (ov && e.key === 'Escape') close(); });
  }

  // ───────── гость: «кто вы?» один раз; за слайдом учителя — только когда учитель его сменил (на практике гость листает сам)
  // записи презентации (тема, промпт, сайт с ключом удаления) остаются на компьютере: следующему гостю они чужие (02.01)
  const DECK = ['metalabs-ideas-v2', 'metalabs-selected-idea', 'metalabs-brief-v3', 'metalabs-current-publication-v1', 'metalabs-lesson-2', 'metalabs-publication-session'];
  const MARK = 'ml_free_show';
  // презентация читает записи при загрузке, поэтому после чистки страница открывается заново
  const clean = (reload) => { try { DECK.forEach((k) => localStorage.removeItem(k)); localStorage.setItem(MARK, code); } catch (e) { return; } if (reload) location.reload(); };
  function follow() {
    try { if (localStorage.getItem(MARK) !== code) clean(DECK.slice(0, 4).some((k) => (localStorage.getItem(k) || '[]') !== '[]')); } catch (e) { /* хранилище закрыто */ }
    document.addEventListener('ml-guest-out', () => clean(true));
    const st = document.createElement('style'); // плашка «Вы гость урока» — над кнопками листания презентации, а не поверх них
    st.textContent = 'body.lesson-body .att-chip{top:auto;bottom:calc(84px + env(safe-area-inset-bottom))}'
      + '@media (min-width:1200px){body.lesson-body .att-chip{left:auto;right:14px;bottom:14px;max-width:calc(50vw - 414px)}}';
    document.head.append(st);
    const sc = document.createElement('script');
    sc.src = '/app/attend.js'; sc.dataset.code = code; sc.dataset.mode = 'live';
    document.head.append(sc);
    let teacher = null;
    const poll = async () => {
      if (document.hidden) { setTimeout(poll, 8000); return; } // скрытая вкладка гостя не опрашивает сервер (23.12, лимит базы)
      try {
        const r = await fetch('/api/live/' + encodeURIComponent(code), { signal: limit(), cache: 'no-store' });
        const d = r.ok ? await r.json() : null;
        const i = Number(d?.state?.slide);
        if (d && d.lesson === 'free/01' && Number.isInteger(i) && i >= 0 && i !== teacher) { teacher = i; if (i !== slideNo()) location.hash = '#slide-' + (i + 1); }
      } catch (e) { /* нет сети — в следующий раз */ }
      setTimeout(poll, document.hidden ? 8000 : 2500);
    };
    poll();
  }

  // ссылка с ошибкой (02.01): раньше молча открывалась обложка, и гость не знал, что за учителем не идёт
  function wrong() {
    const d = document.createElement('div');
    d.className = 'ml-free-wrong'; d.setAttribute('role', 'alert');
    d.style.cssText = 'position:fixed;inset:0;z-index:9800;background:#0d0e12;color:#f1f2f4;display:grid;place-content:center;justify-items:center;gap:14px;padding:24px;text-align:center;font-family:Inter,system-ui,sans-serif';
    d.innerHTML = '<h2 style="margin:0;color:inherit;font-size:clamp(26px,5vw,44px);line-height:1.1">Такого урока нет</h2><p style="margin:0;font-size:18px;line-height:1.5;color:#c9ccd5">Проверьте ссылку: в ней восемь букв и цифр после /p/.<br>Если не открывается, спросите её у преподавателя ещё раз.</p>';
    document.body.append(d);
  }

  const begin = () => fetch('/api/live/' + encodeURIComponent(code) + '/trial-guests', { ...opts, signal: limit() })
    .then((r) => { if (r.ok) return lead();
      if (![401, 403, 404].includes(r.status)) throw new Error('сервер ' + r.status);
      // гость (или чужой учитель): есть ли такой показ, отвечает сам показ
      return fetch('/api/live/' + encodeURIComponent(code), { ...opts, signal: limit() }).then((x) => { if (x.status === 404) wrong(); else follow(); });
    })
    .catch(() => setTimeout(begin, 3000));
  begin();
})();
