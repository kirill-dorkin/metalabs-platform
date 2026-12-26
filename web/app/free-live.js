// Пробный урок (28.11, docs/UX.md §5з22): презентация ml-free (web/free/01/ — её страница и вид как есть, scripts/free-deck.mjs)
// и то, что платформа даёт уроку:
//  · слайд знакомства — о том, кто ведёт показ («О себе» в кабинете, «Пробный урок»); без показа вошедший учитель видит свой;
//  · учитель по ссылке показа (?live=код, кнопка «Провести пробный урок»): в панели листания «▶ Начать урок» и «Ссылка для гостей»
//    с числом пришедших; урок начал — его слайд уходит гостям (02.12: начинает учитель сам, а не открытие презентации);
//  · гость по короткой ссылке /p/код (24.12, без QR и без проверки Wi-Fi): один раз фамилия, имя и телефон (web/app/attend.js),
//    слайды идут за учителем.
// Презентация листается через адрес #slide-N (её собственный способ) — сама она платформу не знает.
(function () {
  const code = new URLSearchParams(location.search).get('live') || '';
  const slideNo = () => Number((/^#slide-(\d+)$/.exec(location.hash) || [])[1] || 1) - 1;
  const opts = { credentials: 'same-origin', cache: 'no-store' };
  const limit = () => AbortSignal.timeout?.(10_000); // запрос без ответа (сменилась сеть) — обрыв (27.12, как liveFetch в engine.js)
  const css = document.createElement('link');
  css.rel = 'stylesheet'; css.href = '/app/colors.css'; // цвета окон входа гостя и экрана ссылки — те же, что на уроках
  document.head.append(css);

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
  function follow() {
    const st = document.createElement('style'); // плашка «Вы гость урока» — над кнопками листания презентации, а не поверх них
    st.textContent = 'body.lesson-body .att-chip{top:auto;bottom:calc(84px + env(safe-area-inset-bottom))}';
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

  const begin = () => fetch('/api/live/' + encodeURIComponent(code) + '/trial-guests', { ...opts, signal: limit() })
    .then((r) => { if (r.ok) lead(); else if ([401, 403, 404].includes(r.status)) follow(); else throw new Error('сервер ' + r.status); })
    .catch(() => setTimeout(begin, 3000));
  begin();
})();
