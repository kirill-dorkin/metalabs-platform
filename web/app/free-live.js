// Пробный урок (28.11, docs/UX.md §5з22): презентация ml-free (web/free/01/ — её страница и вид как есть, scripts/free-deck.mjs)
// и то, что платформа даёт уроку:
//  · слайд знакомства — о том, кто ведёт показ («О себе» в кабинете, «Пробный урок»); без показа вошедший учитель видит свой;
//  · учитель по ссылке показа (?live=код, кнопка «Провести пробный урок»): в панели листания «▶ Начать урок» и «QR для гостей» с числом
//    пришедших; урок начал — его слайд уходит гостям (02.12: начинает учитель сам, а не открытие презентации);
//  · гость по ссылке показа (QR со слайда): один раз фамилия, имя и телефон (web/app/attend.js), слайды идут за учителем.
// Презентация листается через адрес #slide-N (её собственный способ) — сама она платформу не знает.
(function () {
  const code = new URLSearchParams(location.search).get('live') || '';
  const slideNo = () => Number((/^#slide-(\d+)$/.exec(location.hash) || [])[1] || 1) - 1;
  const opts = { credentials: 'same-origin', cache: 'no-store' };
  const css = document.createElement('link');
  css.rel = 'stylesheet'; css.href = '/app/colors.css'; // цвета окон входа гостя и QR — те же, что на уроках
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
    let sent = -1, on = false; // on — урок начат. До этого слайды гостям не уходят: гости отмечаются по QR и листают сами
    const push = (force) => {
      if (!on) return;
      const i = slideNo();
      if (i === sent && !force) return;
      sent = i;
      fetch('/api/live/' + encodeURIComponent(code), { ...opts, method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ state: { slide: i } }) })
        .then((r) => { if (!r.ok) sent = -1; }).catch(() => { sent = -1; });
    };
    // презентация листает через history.pushState / replaceState — следим за адресом
    for (const k of ['pushState', 'replaceState']) { const f = history[k]; history[k] = function () { const r = f.apply(this, arguments); setTimeout(push, 0); return r; }; }
    addEventListener('hashchange', () => push());
    setInterval(() => { if (!document.hidden) push(true); }, 60_000); // раз в минуту — «показ идёт», даже если слайд не меняли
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
        if (r.ok) { on = true; sent = slideNo(); paint(); }
      } catch (e) { /* нет сети: кнопка остаётся, можно нажать ещё раз */ }
      go.disabled = false;
    });
    fetch('/api/live/' + encodeURIComponent(code), opts).then((r) => (r.ok ? r.json() : null)).then((d) => { on = !!d && (d.mode === 'live' || d.mode === 'free'); paint(); push(true); }).catch(paint);
    // «QR для гостей» — тот же экран, что на уроке группы (web/app/checkin-qr.js): крупно, для проектора; на кнопке — сколько пришло
    // кнопка — в панели листания ml-free рядом с «весь экран»: её вид, ничего не закрывает (сверху справа стоит номер слайда)
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'ml-free-qr control-icon'; b.title = 'QR для гостей: крупно, для проектора';
    b.style.cssText = 'width:auto;padding:0 12px;display:inline-flex;align-items:center;gap:5px;white-space:nowrap;font-weight:600';
    b.innerHTML = '<span>QR для гостей</span><b style="font-weight:700"></b>';
    const nav = document.querySelector('.lesson-controls');
    if (nav) { for (const x of [go, lamp, b]) nav.insertBefore(x, document.getElementById('fullscreenBtn')); nav.style.gridAutoFlow = 'column'; } // у панели сетка на свои кнопки: лишние — новыми колонками, не второй строкой
    else document.body.append(go, lamp, b);
    const count = () => fetch('/api/live/' + encodeURIComponent(code) + '/guest-qr', opts).then((r) => (r.ok ? r.json() : null)).then((d) => {
      if (d) b.querySelector('b').textContent = '· пришли ' + d.guests;
    }).catch(() => {});
    count(); setInterval(() => { if (!document.hidden) count(); }, 20_000); // скрытая вкладка не опрашивает сервер (23.12, лимит базы)
    const open = () => (window.MLQR ? window.MLQR.guest(code) : (() => { const sc = document.createElement('script'); sc.src = '/app/checkin-qr.js'; sc.onload = () => window.MLQR.guest(code); document.head.append(sc); })());
    b.addEventListener('click', () => { b.blur(); open(); });
    document.addEventListener('mlqr:close', count);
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
        const r = await fetch('/api/live/' + encodeURIComponent(code), { cache: 'no-store' });
        const d = r.ok ? await r.json() : null;
        const i = Number(d?.state?.slide);
        if (d && d.lesson === 'free/01' && Number.isInteger(i) && i >= 0 && i !== teacher) { teacher = i; if (i !== slideNo()) location.hash = '#slide-' + (i + 1); }
      } catch (e) { /* нет сети — в следующий раз */ }
      setTimeout(poll, document.hidden ? 8000 : 2500);
    };
    poll();
  }

  fetch('/api/teacher/me', opts).then((r) => (r.ok ? r.json() : {})).then((me) => (me.teacher && !['manager', 'client'].includes(me.user?.role) ? lead() : follow())).catch(follow);
})();
