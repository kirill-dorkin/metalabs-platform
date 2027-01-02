// Экран «Отметьтесь в классе» — только у преподавателя (пульт трансляции), в трансляцию не попадает:
// онлайн-ученики его не видят. QR (телефон) ведёт на /att/ с кодом, который меняется каждые 30 секунд;
// для ноутбука — код класса из 4 цифр (меняется вместе с QR), его вписывают на странице урока.
// «Вторая отметка» в середине пары: кто отметился в начале, но не во второй раз, — «ушёл раньше».
// Подключает движок презентаций по кнопке «QR для отметки в классе» или клавише Q: window.MLQR.toggle(код ссылки группы);
// «QR для гостей» — window.MLQR.guest(код).
(function () {
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const plural = (n, a, b, c) => (n % 10 === 1 && n % 100 !== 11 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? b : c);
  const css = document.createElement('style');
  css.textContent = `
  .mlqr{position:fixed;inset:0;z-index:9800;background:#0d0e12;color:#f1f2f4;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:5vw;align-items:center;padding:6vh 6vw;font-family:Inter,system-ui,sans-serif}
  .mlqr h2{margin:0;font-size:clamp(36px,5vw,84px);line-height:1.02;letter-spacing:-.04em;color:inherit} /* на странице с чужими стилями заголовков (пробный урок ml-free) — тоже светлый */
  .mlqr h2 span{color:var(--ml-brand-dual-dark)}
  .mlqr ol{margin:4vh 0 0;padding:0;list-style:none;display:grid;gap:1.6vh;font-size:clamp(18px,1.8vw,28px);color:#c9ccd5}
  .mlqr ol b{display:inline-grid;place-items:center;width:1.6em;height:1.6em;margin-right:.6em;border-radius:.45em;background:var(--ml-brand);color:var(--ml-on-brand);font-size:.8em}
  .mlqr .cnt{margin-top:5vh;font-size:clamp(20px,2.2vw,34px);font-weight:700}
  .mlqr .cnt i{font-style:normal;color:var(--ml-brand-dual-dark);font-size:1.4em}
  .mlqr .note{margin-top:1.4vh;font-size:clamp(13px,1.1vw,17px);color:#a9adb9;max-width:46ch;line-height:1.5}
  .mlqr .box{background:#fff;border-radius:24px;padding:18px;width:min(72vh,44vw);aspect-ratio:1;display:grid;place-items:center;position:relative}
  .mlqr .box svg{width:100%;height:100%}
  .mlqr .bar{position:absolute;left:18px;right:18px;bottom:8px;height:5px;border-radius:3px;background:#e9ebe3;overflow:hidden}
  .mlqr .bar i{display:block;height:100%;background:var(--ml-brand);transition:width 1s linear}
  .mlqr .x{position:absolute;top:18px;right:22px;background:none;border:1px solid #353841;color:#a9adb9;border-radius:10px;padding:8px 14px;font:600 14px Inter,sans-serif;cursor:pointer}
  .mlqr .err{color:#ffa1aa;font-size:clamp(16px,1.6vw,24px);margin-top:3vh;max-width:40ch}
  .mlqr .cc{margin-top:3vh;display:flex;align-items:baseline;gap:.5em;font-size:clamp(18px,1.6vw,26px);color:#c9ccd5}
  .mlqr .cc b{font:800 clamp(56px,7vw,120px)/1 'JetBrains Mono',monospace;letter-spacing:.12em;color:#f1f2f4}
  .mlqr .two{margin-top:2.4vh;background:none;border:1px solid #474b56;color:#f1f2f4;border-radius:12px;padding:10px 16px;font:600 15px Inter,sans-serif;cursor:pointer}
  .mlqr .two:hover{border-color:var(--ml-brand-dual-dark);color:var(--ml-brand-dual-dark)}
  @media (max-width:900px),(orientation:portrait){.mlqr{grid-template-columns:1fr;justify-items:center;text-align:center;gap:3vh;padding-top:72px;align-content:start;overflow:auto}.mlqr .box{width:min(80vw,52vh)}.mlqr ol{justify-items:center}}`;
  document.head.append(css);

  let el = null, timer = null, tick = null, code = '', left = 0;
  // вне урока скрытая или забытая вкладка не опрашивает сервер: правило в course/engine/engine.js (awake), без движка — только скрытая
  const awake = () => (window.mlAwake ? window.mlAwake() : !document.hidden);
  // 25.12: ответ сервера может прийти, когда экран уже закрыли или открыли другой (QR для гостей): el тогда не тот, что был
  const plain = (e) => (e instanceof TypeError ? 'Нет связи с сервером' : e.message);
  async function load() {
    const mine = el;
    if (!awake()) { clearTimeout(timer); timer = setTimeout(load, 5000); return; }
    try {
      const r = await fetch('/api/live/' + code + '/checkin-qr', { credentials: 'same-origin', cache: 'no-store' });
      const d = await r.json();
      if (el !== mine) return;
      if (!r.ok) throw new Error(d.error || 'Не удалось получить QR');
      el.querySelector('.box').innerHTML = d.svg + '<div class="bar"><i></i></div>';
      el.querySelector('.cc b').textContent = d.classCode;
      el.querySelector('h2').innerHTML = d.second ? 'Вторая<br><span>отметка.</span>' : 'Вы в&nbsp;классе?<br><span>Отметьтесь.</span>';
      el.querySelector('.pc').textContent = d.second ? 'Ноутбук: впишите код в окно на странице урока. Закрыли окно: «Вписать код» у своего имени' : 'Ноутбук: нажмите «онлайн» у своего имени на странице урока и впишите код';
      el.querySelector('.two').hidden = d.second;
      el.querySelector('.cnt').innerHTML = d.second
        ? `Отметились во второй раз <i>${d.checked}</i> из ${d.expected}`
        : d.expected ? `Отметились <i>${d.checked}</i> из ${d.expected} ${plural(d.expected, 'очного ученика', 'очных учеников', 'очных учеников')}` : `Отметились <i>${d.checked}</i>`;
      el.querySelector('.err').textContent = '';
      left = d.refreshIn;
      const bar = el.querySelector('.bar i');
      bar.style.transition = 'none'; bar.style.width = (left / 30000) * 100 + '%';
      requestAnimationFrame(() => { bar.style.transition = `width ${left}ms linear`; bar.style.width = '0%'; });
      clearTimeout(timer);
      timer = setTimeout(load, Math.min(left + 300, 5000)); // счётчик — каждые 5 с, новый код — сразу после смены
    } catch (e) {
      if (el !== mine) return;
      el.querySelector('.err').textContent = plain(e);
      clearTimeout(timer); timer = setTimeout(load, 5000);
    }
  }
  function open(c) {
    code = c;
    el = document.createElement('div');
    el.className = 'mlqr';
    el.setAttribute('role', 'dialog');
    el.innerHTML = `<button class="x" type="button">Закрыть</button>
      <div><h2>Вы в&nbsp;классе?<br><span>Отметьтесь.</span></h2>
        <ol><li><b>1</b>Телефон — наведите камеру на QR</li><li><b>2</b><span class="pc">Ноутбук: нажмите «онлайн» у своего имени на странице урока и впишите код</span></li></ol>
        <div class="cc">Код класса <b>····</b></div>
        <div class="cnt"></div>
        <p class="note">QR и код меняются каждые 30 секунд. Этот экран видите только вы и класс — онлайн-ученикам по трансляции он не показывается.</p>
        <button class="two" type="button" title="В середине пары: кто отметился в начале, но не сейчас, — «ушёл раньше»">Начать вторую отметку</button>
        <p class="err"></p></div>
      <div class="box"></div>`;
    document.body.append(el);
    el.querySelector('.x').onclick = close;
    const mine = el;
    el.querySelector('.two').onclick = async () => {
      mine.querySelector('.two').disabled = true;
      try {
        const r = await fetch('/api/live/' + code + '/check2', { method: 'POST', credentials: 'same-origin' });
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || 'Не удалось начать вторую отметку');
        if (el === mine) load();
      } catch (e) { mine.querySelector('.err').textContent = plain(e); if (el === mine) { clearTimeout(timer); timer = setTimeout(load, 5000); } } // обновление счётчика стирает причину: 5 секунд, чтобы прочитать
      mine.querySelector('.two').disabled = false;
    };
    load();
  }
  function close() { clearTimeout(timer); clearInterval(tick); el?.remove(); el = null; document.dispatchEvent(new CustomEvent('mlqr:close')); }

  // QR «Для гостей» (23.11): пришли посмотреть (пробный урок, родители) — подключаются с телефона, вписывают имя и телефон.
  // Код постоянный: экран можно показать на проекторе. Сколько гостей подключилось — раз в 10 секунд
  async function loadGuest() {
    const mine = el;
    if (!awake()) { clearTimeout(timer); timer = setTimeout(loadGuest, 10000); return; }
    try {
      const r = await fetch('/api/live/' + code + '/guest-qr', { credentials: 'same-origin', cache: 'no-store' });
      const d = await r.json();
      if (el !== mine) return;
      if (!r.ok) throw new Error(d.error || 'Не удалось получить QR');
      const box = el.querySelector('.box');
      if (!box.firstChild) box.innerHTML = d.svg;
      el.querySelector('.cnt').innerHTML = d.live ? `Подключились гости: <i>${d.guests}</i>` : 'Гости подключатся сейчас, а на уроке будут отмечены, когда вы начнёте трансляцию';
      el.querySelector('.err').textContent = '';
    } catch (e) { if (el !== mine) return; el.querySelector('.err').textContent = plain(e); }
    clearTimeout(timer); timer = setTimeout(loadGuest, 10000);
  }
  function openGuest(c) {
    code = c;
    el = document.createElement('div');
    el.className = 'mlqr';
    el.setAttribute('role', 'dialog');
    el.innerHTML = `<button class="x" type="button">Закрыть</button>
      <div><h2>Пришли посмотреть?<br><span>Подключитесь.</span></h2>
        <ol><li><b>1</b>Наведите камеру телефона на QR</li><li><b>2</b>Напишите фамилию, имя и телефон</li><li><b>3</b>Урок — у вас на телефоне</li></ol>
        <div class="cnt"></div>
        <p class="note">Это QR для гостей. Ученики группы входят как обычно: номером телефона и паролем.</p>
        <p class="err"></p></div>
      <div class="box"></div>`;
    document.body.append(el);
    el.querySelector('.x').onclick = close;
    loadGuest();
  }
  document.addEventListener('keydown', (e) => { if (el && e.key === 'Escape') close(); });
  window.MLQR = { toggle(c) { if (el) close(); else open(c); }, guest(c) { if (el) close(); else openGuest(c); }, isOpen: () => !!el };
})();
