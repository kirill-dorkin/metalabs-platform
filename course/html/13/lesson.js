/* HTML&CSS #13. Формы — form, name, label, type, required, select, radio, checkbox, textarea, :focus. Стандарт 2 (как js/22): цели, пример из жизни, «Как думаете», пропуски с живой формой. */
(() => {
  // «Что уйдёт на сервер» по шагам: форма в браузере + пары имя=значение + подсказка браузера. Шаги — по темам (demo).
  const SEND = {
    form: [
      { code: '<form>\n  <input type="text" value="Айгуль">\n  <button>Отправить</button>\n</form>', line: 2, sent: [], say: 'Поле есть, текст введён — но без `name` браузер его НЕ отправит. Серверу придёт пусто.', term: 'form data — данные формы' },
      { code: '<form>\n  <input type="text" name="name"\n         value="Айгуль">\n  <button>Отправить</button>\n</form>', line: 2, sent: [['name', 'Айгуль']], say: '`name` — ключ, под которым значение уйдёт на сервер: `name=Айгуль`.', term: 'name — имя поля' },
      { code: '<form>\n  <input type="text" name="name"\n         value="Айгуль">\n  <input type="tel" name="phone">\n  <button>Отправить</button>\n</form>', line: 4, sent: [['name', 'Айгуль'], ['phone', '']], say: 'Пустое поле с `name` тоже уходит — с пустым значением: `phone=`. Не пускать пустое научимся в теме 3.', term: 'value — значение' },
    ],
    check: [
      { code: '<form>\n  <input type="email" name="email"\n         value="aigul@">\n  <button>Отправить</button>\n</form>', line: 2, sent: [], bubble: 'Адрес неполный — нужна часть после «@».', say: '`type="email"` — браузер проверит адрес сам и не отправит форму с ошибкой. На телефоне — клавиатура с @.', term: 'validation — проверка' },
      { code: '<form>\n  <input type="tel" name="phone"\n         required>\n  <button>Отправить</button>\n</form>', line: 3, sent: [], bubble: 'Заполните это поле.', say: '`required` — обязательное. Пустую форму браузер не отправит и подсветит поле.', term: 'required — обязательное поле' },
      { code: '<form>\n  <input type="password" name="pass"\n         minlength="8" value="12345">\n  <button>Отправить</button>\n</form>', line: 3, sent: [], bubble: 'Минимум 8 символов (сейчас 5).', say: '`minlength="8"` — не короче 8 символов. Пароль виден точками, но это не шифрование.', term: 'minlength — минимальная длина' },
    ],
    choice: [
      { code: '<select name="device">\n  <option value="phone">Телефон</option>\n  <option value="laptop" selected>\n    Ноутбук\n  </option>\n</select>', line: [3, 4], sent: [['device', 'laptop']], say: 'Из списка уходит `value` выбранного варианта, а не его текст: `device=laptop`.', term: 'select / option — список / вариант' },
      { code: '<textarea name="comment" rows="3">\nЭкран треснул</textarea>', line: [1, 2], sent: [['comment', 'Экран треснул']], say: '`textarea` — парный тег: значение — текст между тегами. Для длинного: комментарий, отзыв.', term: 'textarea — многострочное поле' },
      { code: '<input type="radio" name="pay"\n       value="cash">\n<input type="radio" name="pay"\n       value="card" checked>\n<input type="checkbox" name="agree"\n       checked>', line: [3, 6], html: '<form><label><input type="radio" name="pay" value="cash"> Наличные</label><label><input type="radio" name="pay" value="card" checked> Картой</label><label><input type="checkbox" name="agree" checked> Согласен на звонок</label></form>', sent: [['pay', 'card'], ['agree', 'on']], say: 'Radio с ОДНИМ name — выбор одного из группы. Отмеченный checkbox без value отправляет `on`.', term: 'radio / checkbox — переключатель / флажок' },
    ],
  };
  const DOC_CSS = 'body{margin:0;padding:16px;font:16px/1.4 Inter,sans-serif;color:#1d1f24;background:#fff}form{display:grid;gap:8px;max-width:320px}label{font-weight:600}input,select,textarea,button{font:inherit;padding:8px 10px;border:1px solid #cfcac0;border-radius:8px}'
    + 'input[type=radio],input[type=checkbox]{width:18px;height:18px;padding:0}button{background:#1d3557;color:#fff;border:0}.bad{border-color:#d64553;box-shadow:0 0 0 3px #d6455333}';

  // Без кода: анкета на бумаге и та же форма в браузере — рисунки. Шаг 1 — подписи и поля, 2 — куда уходят ответы, 3 — проверка.
  const LIFE = {
    cap: [
      ['Чистый бланк: подписи граф и строки для ответа.', 'Пустая форма: подписи и поля для ввода.'],
      ['Подпись «Телефон» и строка для ответа.', 'Подпись `label` «Телефон» и поле `input`.'],
      ['Регистратор переписывает ответы в карточку — по названиям граф.', 'Браузер отправляет на сервер пары `имя=значение` — имя берёт из `name`.'],
      ['Регистратор проверяет и возвращает: «адрес неполный — перепишите».', 'Браузер проверяет сам, сразу: почту без части после @ не отправит.'],
    ],
    say: ['Анкета в поликлинике и форма записи на сайте. Нажимайте «Дальше» и сравнивайте.', 'И там, и там у каждой графы есть подпись и место для ответа.', 'У каждого ответа есть имя графы — по нему ответ находят: в карточке и на сервере.'],
  };
  const LIFE_CSS = '<style>'
    + '.ff-wrap{flex:1;min-height:0;display:flex;flex-direction:column;gap:16px}.ff-cols{flex:1;min-height:0;display:grid;grid-template-columns:1fr 1fr;gap:22px}'
    + '.ff-col{--c:var(--warn);display:flex;flex-direction:column;gap:8px;min-height:0;border-radius:22px;border:2.5px solid var(--c);background:color-mix(in srgb,var(--c) 7%,var(--surface));padding:14px 22px 12px}.ff-col.site{--c:var(--good)}'
    + '.ff-head{display:flex;justify-content:space-between;align-items:baseline;gap:12px}.ff-head b{font-size:30px}.ff-head span{font:600 17px var(--mono,monospace);color:var(--c)}'
    + '.ff-stage{flex:1;min-height:0;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:10px 18px}.ff-cap{margin:0;min-height:58px;font-size:21px;line-height:1.35}'
    + '.ff-arrow{display:flex;flex-direction:column;align-items:center;text-align:center;font:600 14px var(--mono,monospace);color:var(--c);transition:opacity .4s}.ff-arrow b{font-size:40px;line-height:1}'
    + '.ff-later{transition:opacity .45s,transform .45s}.ff-s0 .ff-later,.ff-s1 .ff-later{opacity:0;transform:translateX(-14px)}.ff-s0 .ff-v{opacity:0}.ff-v{transition:opacity .4s}'
    // бумага: лист в линейку, ответы ручкой, карточка регистратора
    + '.ff-sheet{position:relative;width:380px;max-width:100%;padding:18px 24px 22px;background:#fdf9ee;color:#2b2b2b;border-radius:3px;box-shadow:0 16px 30px rgba(70,45,10,.2),0 2px 4px rgba(0,0,0,.08);transform:rotate(-1.5deg);font-family:Georgia,"Times New Roman",serif}'
    + '.ff-sheet h4,.ff-card h4{margin:0 0 6px;text-align:center;font:700 16px Georgia,serif;letter-spacing:.14em;color:#5a5245}'
    + '.ff-line{display:flex;align-items:flex-end;gap:10px;margin-top:20px;font-size:21px}.ff-line>i{font-style:normal;white-space:nowrap;padding:0 2px}'
    + '.ff-line>u{position:relative;flex:1;min-height:36px;border-bottom:1.5px solid #9b917f;text-decoration:none;padding-left:6px;white-space:nowrap}'
    + '.ff-pen{font:28px/1.1 "Bradley Hand","Segoe Print","Noteworthy","Comic Sans MS",cursive;color:#1f47a8}.ff-star{color:#c0392b;font-weight:700}'
    + '.ff-s1 .ff-tel>i{background:linear-gradient(transparent 50%,#f6e05e 50%)}.ff-s1 .ff-tel>u{background:#f6e05e55}'
    + '.ff-ring{position:absolute;left:-4px;right:20%;top:-6px;bottom:-8px;border:3px solid #d0342c;border-radius:50%;transform:rotate(-3deg);opacity:0}.ff-note{position:absolute;right:-6px;bottom:-34px;font:21px "Bradley Hand","Segoe Print","Noteworthy",cursive;color:#d0342c;transform:rotate(-4deg);opacity:0;white-space:nowrap}'
    + '.ff-s3 .ff-ring,.ff-s3 .ff-note{opacity:1;transition:opacity .4s .2s}'
    + '.ff-card{width:225px;padding:14px 16px;background:#fff;color:#2b2b2b;border:1px solid #ddd5c4;border-radius:6px;box-shadow:0 10px 22px rgba(70,45,10,.16);font:17px Georgia,serif;transform:rotate(2deg)}.ff-card h4{letter-spacing:.06em}.ff-card p{margin:12px 0 0;white-space:nowrap;border-bottom:1px dashed #d4cbb8}.ff-card .ff-pen{font-size:22px}'
    // сайт: окно браузера с формой, «посылка» на сервер
    + '.ff-browser{width:390px;max-width:100%;background:#fff;color:#1d1f24;border:1px solid #e1ddd4;border-radius:14px;overflow:hidden;box-shadow:0 16px 30px rgba(0,0,0,.14);font-family:Inter,Arial,sans-serif}'
    + '.ff-bar{display:flex;align-items:center;gap:10px;padding:9px 12px;background:#efece5}.ff-bar i{width:11px;height:11px;border-radius:50%;background:#e06b5f;box-shadow:17px 0 #e7b84e,34px 0 #6cbf6a;margin-right:36px}.ff-bar span{flex:1;padding:4px 10px;border-radius:7px;background:#fff;font:14px var(--mono,monospace);color:#6b6e78}'
    + '.ff-form{position:relative;display:grid;gap:4px;padding:12px 20px 16px}.ff-form label{margin-top:4px;font-weight:700;font-size:16px}'
    + '.ff-in{min-height:38px;padding:4px 12px;border:1.5px solid #cfcac0;border-radius:8px;font-size:19px;display:flex;align-items:center}.ff-btn{justify-self:start;margin-top:10px;padding:8px 20px;border-radius:8px;background:#1d3557;color:#fff;font-weight:700;font-size:17px}'
    + '.ff-s1 .ff-tel label{background:linear-gradient(transparent 50%,#d9f99d 50%);justify-self:start}.ff-s1 .ff-tel .ff-in{border-color:#65a30d;box-shadow:0 0 0 4px #bef26488}'
    + '.ff-s3 .ff-mail .ff-in{border-color:#d64553;box-shadow:0 0 0 4px #d6455333}.ff-tip{position:absolute;left:20px;right:20px;bottom:10px;padding:8px 12px;border-radius:10px;background:#2b2d33;color:#fff;font-size:16px;box-shadow:0 6px 16px rgba(0,0,0,.25);opacity:0;transform:translateY(6px)}.ff-s3 .ff-tip{opacity:1;transform:none;transition:all .35s .2s}'
    + '.ff-packet{width:230px;padding:14px 16px;border-radius:12px;background:#1d1f24;color:#d9f99d;font:17px/1.7 var(--mono,monospace);box-shadow:0 10px 22px rgba(0,0,0,.18)}.ff-packet b{display:block;margin-bottom:4px;color:#fff;font-size:13px;letter-spacing:.08em}'
    + '.ff-s3 .ff-packet{background:#3a1f22;color:#f3b3ba99}.ff-s3 .ff-packet b{color:#ffb4bc}'
    + '</style>';

  // Живая форма для «Заполните пропуски»: под формой браузер сам пишет, что уйдёт на сервер, что не пускает и связаны ли подписи
  function liveForm() {
    const f = document.querySelector('form'), box = document.createElement('div');
    box.className = 'sent'; f.after(box);
    f.addEventListener('submit', (e) => e.preventDefault());
    const esc = (t) => String(t).replace(/[&<>"]/g, (c) => '&#' + c.charCodeAt(0) + ';');
    const nameOf = (el) => (el.labels && el.labels[0] ? el.labels[0].textContent.trim() : el.name || el.type);
    const why = (v) => (v.valueMissing ? 'пустое обязательное поле' : v.typeMismatch ? 'неполный адрес' : v.tooShort ? 'слишком короткое' : 'неверное значение');
    const draw = () => {
      const bad = [...f.elements].filter((el) => el.willValidate && !el.validity.valid);
      const pairs = [...new FormData(f)];
      const labels = [...document.querySelectorAll('label')].filter((l) => !l.querySelector('input,select,textarea'));
      let out = bad.length
        ? '<b class="no">Форма не отправится</b>' + bad.map((el) => '<p>«' + esc(nameOf(el)) + '» — ' + why(el.validity) + '</p>').join('')
        : '<b>Уйдёт на сервер</b>' + (pairs.length ? '<p>' + pairs.map(([k, v]) => '<code>' + esc(k) + '=' + esc(v) + '</code>').join(' ') + '</p>' : '<p>ничего — у полей нет name</p>');
      if (labels.length) out += '<b>Подписи</b>' + labels.map((l) => '<p>«' + esc(l.textContent.trim()) + '» ' + (l.control ? '✓ связана с полем' : '✗ не связана') + '</p>').join('');
      box.innerHTML = out;
    };
    f.addEventListener('input', draw); f.addEventListener('change', draw); draw();
  }
  // Страница сама «ставит курсор» в поля по очереди: правила :focus ученика включаются классом, настоящий фокус слайд не забирает
  function autoFocus() {
    addEventListener('load', () => {
      for (const sh of document.styleSheets) { const add = []; for (const r of sh.cssRules) if (r.selectorText && r.selectorText.includes(':focus')) add.push(r.cssText.replace(/:focus/g, '.ml-focus')); add.forEach((t) => sh.insertRule(t, sh.cssRules.length)); }
      const els = [...document.querySelectorAll('input')]; let k = 0;
      const tick = () => { els.forEach((e, j) => e.classList.toggle('ml-focus', j === k % (els.length + 1))); k++; setTimeout(tick, 1500); };
      tick();
    });
  }
  const LIVE = '<script>(' + liveForm + ')()<\/script>';
  const live = (html) => '<form action="#">' + html + '</form>' + LIVE;
  // окно страницы на слайде широкое и низкое: форма слева (подпись | поле), что уйдёт на сервер — справа
  const TRY_BASE = '*{box-sizing:border-box}body{margin:0;padding:14px 18px;display:flex;gap:18px;align-items:flex-start;font:20px/1.3 Arial,sans-serif;color:#1d1f24;background:#fff}'
    + 'form{flex:1;display:grid;grid-template-columns:auto 1fr;gap:8px 12px;align-items:center}label{font-weight:700}form>a,form>button{grid-column:2;justify-self:start}'
    + 'input,select,button{font:inherit;padding:6px 10px;border:1px solid #cfcac0;border-radius:8px;min-width:0}button{border:0;background:#1d3557;color:#fff;padding:8px 18px}a{color:#1d3557}input[type=radio]{width:20px;height:20px;vertical-align:-3px}'
    + '.sent{flex:0 0 46%;padding:10px 14px;border-radius:12px;background:#eef3ec;font-size:17px}.sent b{display:block;font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:#4c6b44}.sent b+p{margin-top:2px}.sent p+b{margin-top:6px}.sent b.no{color:#b33a46}.sent p{margin:0}.sent code{font:700 17px ui-monospace,monospace;background:#fff;border-radius:6px;padding:1px 6px}';

  const FLOW = ['Распаковать ZIP, открыть папку в <b>VS Code</b>', 'Поля — в <b>index.html</b>, стили — в <b>style.css</b>', 'Шаг ТЗ → код → <b>Ctrl+S</b> → <b>F5</b> → отправить пустую форму'];
  const FOCUS_HTML = '<form><label>Имя</label><input class="a" placeholder="Айгуль"><label>Почта</label><input class="b" placeholder="mail@kg.kg"><button>Записаться</button></form>';
  const FOCUS_BASE = 'form{display:grid;gap:8px}input,button{font:inherit;padding:10px 12px;border:1px solid #cfcac0;border-radius:10px}button{border:0;color:#fff;background:#1d3557}';

  window.LESSON = {
    track: 'html', n: 13, title: 'Формы и финал HTML&CSS', standard: 2,
    materials: {
      joint: { title: 'Вместе: форма записи на ремонт', files: ['index.html', 'style.css'] },
      solo: { title: 'Самостоятельно: форма входа', files: ['index.html', 'style.css'] },
      homework: { title: 'Домашнее задание: форма записи', files: ['index.html', 'style.css'] },
    },
    platform: {
      homework: `«Форма записи»

Финал блока HTML&CSS: форма записи в барбершоп, в которой есть всё пройденное. Поля с подписями, выбор мастера (radio), дата и время, пожелания, обязательное согласие — и стили: сетка, две колонки от 600px, состояния фокуса и наведения.

Как делать:
1. Скачайте homework.zip и распакуйте.
2. Откройте папку в VS Code, index.html — в браузере.
3. Шаги 1–4 — поля в index.html, шаги 5–7 — в style.css. В каждом шаге:
   «Что:» — что сделать;
   «Проверьте:» — что увидеть на странице.
   В шагах 1–2 есть «Как:» — заготовка, вместо ___ впишите своё.
   В шагах 3–7 заготовки нет, только подсказка — пишете сами.
4. После каждого шага: Ctrl+S → F5 → попробуйте отправить пустую форму и сверьте по «Проверьте:».

Что нужно сделать (7 шагов):
• имя и телефон в одной строке;
• выбор мастера — radio с одним name;
• дата и время;
• пожелания, согласие и кнопка;
• стили полей;
• две колонки от 600px;
• фокус и наведение.

В конце style.css письменно ответьте на 3 вопроса и сделайте «Своё задание».
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Формы:<br><span>сайт слушает</span>',
      sub: 'Форма — то, через что человек говорит с сайтом: записаться, войти, заказать. Учимся собирать её так, чтобы данные дошли до сервера, а заполнять было удобно.',
      goals: [
        ['Собрать форму, которая отправляет данные', 'form', "Форма отправляет только поля с `name`"],
        ['Связать подпись с полем', 'label', "`label for` и `id` поля связывают подпись с полем"],
        ['Включить проверку полей браузером', 'types', "`type` и `required` включают проверку браузера"],
        ['Дать выбор из нескольких вариантов', 'choice', "У radio одной группы один `name`, у select варианты в option"],
        ['Выделить поле, в котором стоит курсор', 'style', "`:focus` выделяет поле, в котором стоит курсор"],
      ],
    },
    end: {
      next: 'Git: локальный репозиторий — сохраняем историю своего сайта: init, add, commit, log.',
    },

    page: {
      focus: {
        zoom: 1.5, sayRight: true, heading: 'СОСТОЯНИЯ ПОЛЕЙ',
        steps: [
          { lang: 'css', file: 'style.css', html: FOCUS_HTML, css: FOCUS_BASE, code: 'input {\n  border: 1px solid #cfcac0;\n}', line: 2, label: 'Обычное состояние: тонкая рамка. Нажмите Tab на настоящей странице — у поля появится обводка браузера.', term: 'default state — обычное состояние' },
          { css: FOCUS_BASE + '.a{border-color:#1d3557;outline:none;box-shadow:0 0 0 3px #1d355733}', code: 'input:focus {\n  border-color: #1d3557;\n  outline: none;\n  box-shadow: 0 0 0 3px\n    rgba(29, 53, 87, 0.2);\n}', line: [2, 5], label: '`:focus` — поле, в котором сейчас курсор. Своя рамка и мягкое свечение вместо стандартной обводки.', term: ':focus — в фокусе' },
          { css: FOCUS_BASE + '.a{border-color:#1d3557;box-shadow:0 0 0 3px #1d355733}.b{border-color:#d64553}', code: 'input:invalid {\n  border-color: #d64553;\n}', line: 2, label: '`:invalid` — значение не прошло проверку браузера (например, email без @). Подсвечиваем красным.', term: ':invalid — неверное значение' },
          { css: FOCUS_BASE + 'button{background:#0f2540}', code: 'button:hover {\n  background: #0f2540;\n}', line: 2, label: 'Кнопка при наведении темнеет — как на уроке 12. Состояния делают форму «живой».', term: ':hover — при наведении' },
        ],
      },
    },

    views: {
      // Форма в iframe + что уйдёт на сервер (имя=значение) + подсказка браузера; шаги — SEND[s.demo]
      send(s, st, h) {
        const S = SEND[s.demo], i = Math.max(0, Math.min(st.step || 0, S.length - 1)), t = S[i];
        let markup = t.html || t.code;
        if (t.bubble) markup = markup.replace(/<input type="(email|tel|password)"/, '<input class="bad" type="$1"');
        const doc = '<!doctype html><html><head><meta charset="utf-8"><style>html{zoom:1.4}' + DOC_CSS + '</style></head><body>' + (/<form/.test(markup) ? markup : '<form>' + markup + '</form>') + '</body></html>';
        const sent = t.sent.length ? t.sent.map(([k, v]) => '<div class="fm-kv"><b>' + h.esc(k) + '</b>=<span>' + h.esc(v) + '</span></div>').join('') : '<div class="fm-empty">' + (t.bubble ? 'форма не отправится' : 'ничего — у поля нет name') + '</div>';
        return '<div class="pair fm-pair"><div class="pane left"><div class="pane-heading"><span>index.html</span><span>ШАГ ' + (i + 1) + ' / ' + S.length + '</span></div>' + h.codeWindow(t.code, { lang: 'html', active: [].concat(t.line) }) + '<div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>' + h.stepButtons(i, S.length) + '</div>'
          + '<div class="pane right"><div class="browser fm-browser"><div class="browser-bar"><span class="dots"><i></i><i></i><i></i></span><span class="addr">index.html</span></div><iframe class="pv" tabindex="-1" title="Форма" srcdoc="' + h.esc(doc) + '"></iframe></div>'
          + (t.bubble ? '<div class="fm-bubble">⚠ ' + h.esc(t.bubble) + '</div>' : '')
          + '<div class="fm-sent"><span class="caps">уйдёт на сервер</span>' + sent + '</div></div></div>';
      },
      // Без кода: рисунки — лист анкеты и карточка регистратора / окно браузера с формой и пары для сервера
      life(s, st, h) {
        const n = LIFE.cap.length - 1, i = Math.max(0, Math.min(st.step || 0, n));
        const mail = i === 3 ? 'aigul@' : 'aigul@mail.kg';
        const pen = (t) => '<span class="ff-pen ff-v">' + t + '</span>';
        const line = (cls, label, val, extra = '') => '<div class="ff-line ' + cls + '"><i>' + label + '</i><u>' + pen(val) + extra + '</u></div>';
        const paper = '<div class="m-keep ff-sheet"><h4>АНКЕТА ПАЦИЕНТА</h4>' + line('', 'Имя:', 'Айгуль') + line('ff-tel', 'Телефон<span class="ff-star">*</span>:', '0555 12 34 56')
          + line('ff-mail', 'Почта:', mail, '<span class="ff-ring"></span><span class="ff-note">адрес неполный!</span>') + '</div>'
          + '<div class="ff-arrow ff-later"><b>→</b>в карточку</div>'
          + '<div class="m-keep ff-card ff-later"><h4>КАРТОЧКА № 127</h4><p>Имя: ' + pen('Айгуль') + '</p><p>Тел.: ' + pen('0555 12 34 56') + '</p><p>Почта: ' + pen(i === 3 ? '?' : 'aigul@mail.kg') + '</p></div>';
        const field = (cls, label, val) => '<div class="ff-f ' + cls + '" style="display:contents"><label>' + label + '</label><div class="ff-in"><span class="ff-v">' + val + '</span></div></div>';
        const site = '<div class="m-keep ff-browser"><div class="ff-bar"><i></i><span>clinic.kg/zapis</span></div><div class="ff-form">'
          + field('', 'Имя', 'Айгуль') + field('ff-tel', 'Телефон *', '0555 12 34 56') + field('ff-mail', 'Почта', mail)
          + '<div class="ff-btn">Записаться</div><div class="ff-tip">⚠ Адрес неполный — нужна часть после «@».</div></div></div>'
          + '<div class="ff-arrow ff-later"><b>→</b>на сервер</div>'
          + '<div class="m-keep ff-packet ff-later"><b>' + (i === 3 ? '✗ НЕ ОТПРАВЛЕНО' : 'СЕРВЕР ПОЛУЧИТ') + '</b>name=Айгуль<br>phone=0555 12 34 56<br>email=' + mail + '</div>';
        const col = (k, cls, name, sub, art) => '<div class="ff-col ' + cls + '"><div class="ff-head"><b>' + name + '</b><span>' + sub + '</span></div><div class="ff-stage">' + art + '</div><p class="ff-cap">' + h.rich(LIFE.cap[i][k]) + '</p></div>';
        const out = i >= n
          ? '<div class="mem-step">Форма на сайте — та же анкета: подписи, имена граф, проверка. Только проверяет сразу браузер, а ответы получает сервер. Вопрос на весь урок: <b>что получит сервер</b>, когда нажмут «Отправить»?' + h.term('form — форма') + '</div>'
          : '<div class="mem-step">' + LIFE.say[i] + '</div>';
        return LIFE_CSS + '<div class="ff-wrap ff-s' + i + '"><div class="ff-cols">' + col(0, 'paper', 'Анкета на бумаге', 'проверяет регистратор', paper) + col(1, 'site', 'Форма на сайте', 'проверяет браузер, принимает сервер', site) + '</div>' + out + h.stepButtons(i, n + 1) + '</div>';
      },
    },

    guess: {
      // угадываем ДО объяснения: у каждой карточки свой вопрос и «почему»; код — не длиннее 4 строк
      form: {
        prompt: 'что получит сервер?', cols: 2, lang: 'html',
        items: [
          ['<input type="text"\n       value="Айгуль">', 'ничего', 'error', 'Что получит сервер от этого поля?', 'Без `name` поле не отправляется — даже если в нём что-то написано.'],
          ['<input type="text" name="city"\n       value="Ош">', 'city=Ош', 'string', 'Что получит сервер?', '`name` — ключ, значение — то, что в поле: `city=Ош`.'],
          ['<input type="tel" name="phone">\n<!-- поле пустое -->', 'phone=', 'string', 'Что получит сервер?', 'Поле с `name` уходит, даже пустое — с пустым значением.'],
          ['<form>\n  <a href="#">Записаться</a>\n</form>', 'не отправит', 'error', 'Отправит ли форму клик по ссылке?', 'Ссылка просто переходит по адресу. Форму отправляет кнопка `<button>`.'],
        ],
      },
      label: {
        prompt: 'клик по подписи', cols: 2, lang: 'html',
        items: [
          ['<label for="phone">Телефон</label>\n<input id="phone" name="phone">', 'курсор в поле', 'string', 'Что будет при клике по «Телефон»?', '`for` подписи = `id` поля — они связаны. Клик по подписи ставит курсор в поле.'],
          ['<label for="phone">Телефон</label>\n<input name="phone">', 'ничего', 'error', 'Что будет при клике по «Телефон»?', '`for` ищет поле по `id`, а не по `name`. `id` нет — связи нет.'],
          ['<label for="email">Почта</label>\n<input id="mail" name="email">', 'ничего', 'error', 'Что будет при клике по «Почта»?', '`for="email"`, а `id="mail"` — не совпали. Нужна точная копия `id`.'],
          ['<label>\n  <input type="checkbox" name="agree">\n  Согласен\n</label>', 'галочка', 'boolean', 'Что будет при клике по «Согласен»?', 'Поле внутри `label` связано и без `for` — клик по тексту ставит галочку.'],
        ],
      },
      types: {
        prompt: 'отправится?', cols: 2, lang: 'html',
        items: [
          ['<input type="email" name="email"\n       value="aigul@">', 'нет', 'error', 'Отправится ли форма?', '`type="email"` — браузер проверит адрес: после @ нужна вторая часть, например aigul@mail.kg.'],
          ['<input type="text" name="email"\n       value="aigul@">', 'да', 'boolean', 'А так отправится?', 'Обычный `text` ничего не проверяет — уйдёт как есть.'],
          ['<input type="tel" name="phone"\n       required>\n<!-- поле пустое -->', 'нет', 'error', 'Отправится ли форма?', '`required` — обязательное: пустое поле браузер не пропустит и подсветит.'],
          ['<input type="tel" name="phone"\n       value="привет">', 'да', 'boolean', 'Отправится ли форма?', '`tel` открывает на телефоне цифровую клавиатуру, но номер не проверяет: уйдёт «привет».'],
        ],
      },
      choice: {
        prompt: 'что уйдёт?', cols: 2, lang: 'html',
        items: [
          ['<select name="device">\n  <option value="laptop">Ноутбук</option>\n</select>', 'device=laptop', 'string', 'Что уйдёт на сервер?', 'Уходит `value` варианта, а не текст «Ноутбук», который видит человек.'],
          ['<input type="radio" name="pay" value="cash">\n<input type="radio" name="pay" value="card"\n       checked>', 'pay=card', 'string', 'Что уйдёт на сервер?', 'Из группы radio уходит только отмеченный — его `value`.'],
          ['<input type="checkbox" name="agree"\n       checked>', 'agree=on', 'string', 'Что уйдёт на сервер?', 'Отмеченный флажок без `value` отправляет `on`. Не отмечен — не уходит совсем.'],
          ['<textarea name="comment">Звоните\nпосле 18:00</textarea>', 'comment=Звоните…', 'string', 'Что уйдёт на сервер?', '`textarea` — парный тег: значение — текст между тегами.'],
        ],
      },
      style: {
        prompt: 'что увидим?', cols: 2, lang: 'css',
        items: [
          ['input:focus {\n  outline: none;\n}', 'не видно', 'error', 'Видно ли, где курсор, если ходить по полям клавишей Tab?', '`outline` — обводка фокуса. Убрали и не дали своей рамки — где курсор, не видно.'],
          ['body {\n  font-family: Arial;\n}', 'нет', 'error', 'Получат ли поля и кнопки шрифт Arial?', 'Поля и кнопки не берут шрифт страницы сами — им нужен `font: inherit`.'],
          ['input:focus {\n  border-color: #1d3557;\n}', 'пока в нём курсор', 'string', 'Когда рамка поля станет синей?', '`:focus` — как `:hover`, только «пока в поле курсор». Ушли из поля — рамка обычная.'],
          ['/* type="email", в поле «aigul@» */\ninput:invalid {\n  border-color: red;\n}', 'красная', 'string', 'Какой будет рамка?', '`:invalid` — значение не прошло проверку браузера. Неполный адрес — красная рамка.'],
        ],
      },
    },

    slides: [
      { self: "Тема урока — формы: записаться, войти, заказать. Это последний урок HTML&CSS перед Git.\n\nНа обложке — что вы сможете после урока. В конце вернётесь к этому списку и проверите себя.", type: 'cover', section: 'Начало', minutes: 1, notes: 'Спросите: «какие формы вы заполняли на сайтах на этой неделе?» (вход, заказ еды, запись). Прочитайте 5 пунктов «вы сможете» — в конце вернёмся к ним на слайде «Проверьте себя».' },
      { self: "Разминка по уроку 12: `transition` написали внутри `:hover`. Тогда плавным будет только появление нового цвета, а возврат — резким.\n\nСегодня появится ещё одно состояние — `:focus` у полей формы.", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>урок 12</em>', lead: 'Кнопка при наведении.', minutes: 2, lang: 'css', file: 'style.css',
        code: '.button:hover {\n  background: #0f2540;\n  transition: background-color 0.2s;\n}', question: 'Что не так?', choices: ['transition надо писать у обычного .button — иначе обратно резко', 'Нужен @media', 'hover не работает у кнопок', 'Всё верно'], correct: 0,
        explain: '`transition` у обычного состояния работает в обе стороны. Сегодня — ещё одно состояние: `:focus` у полей формы.', notes: 'Голосование с устройств (кнопка на слайде). 30–70% верных — минута обсудить с соседом и переголосовать.' },
      { self: "Разминка по уроку 10: `display: grid` без колонок ставит элементы столбиком, а `gap` — промежуток между ними.\n\nСегодня так выстроим поля формы.", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>сетку</em>', lead: 'Урок 10 — пригодится для полей.', minutes: 2, lang: 'css', file: 'style.css',
        code: '/* внутри .form — 4 поля */\n.form {\n  display: grid;\n  gap: 12px;\n}', question: 'Как встанут 4 поля?', choices: ['Столбиком, между ними 12px', 'В один ряд', 'В две колонки', 'Друг на друге'], correct: 0,
        explain: 'Сетка без `grid-template-columns` — одна колонка: элементы столбиком, `gap` — промежуток. Так удобно выстраивать поля формы.', notes: 'Голосование с устройств. Если много ошибок — напомните: колонки задаёт grid-template-columns.' },

      // ── что такое форма — без кода
      { self: "Прежде чем писать код — что такое форма. Пример из жизни: анкета в поликлинике.\n\nУ каждой графы есть подпись и место для ответа, регистратор переносит ответы в карточку по названию графы, графы со звёздочкой обязательны, ошибки проверяет человек.\n\nФорма на сайте устроена так же — только проверяет браузер, а ответы получает сервер. Нажимайте «Дальше» и сравнивайте колонки.", type: 'life', steps: 4, id: 'life', tag: 'без кода', section: 'Что это', title: 'Что такое <em>форма</em>?', lead: 'Бумажная анкета в поликлинике и та же анкета на сайте.', minutes: 2, notes: 'Без кода, 2 минуты. Спросите: «как регистратор понимает, где ваш телефон?» — по названию графы. Главный вопрос урока: «что получит сервер?» — возвращайтесь к нему на каждой теме.' },

      // ── тема 1: form и name
      { self: "Это новая запись — её ещё не объясняли. Подумайте, что получит сервер, и только потом откройте карточку — под ответом будет объяснение. Ошибиться не страшно: когда сначала думаешь сам, объяснение запоминается лучше.", type: 'guess', demo: 'form', tag: 'как думаете', section: 'Форма', title: 'Что получит <em>сервер</em>?', lead: 'Новое: name у поля. Его ещё не объясняли.', minutes: 2, notes: 'Пусть 2–3 человека скажут версии до открытия. Главное — первая карточка: текст есть, а не уходит.' },
      { id: 'form', focus: [[2, 3], [7, 8], [4, 4]], self: "Любая форма — это `form`, поля внутри и кнопка.\n\n`form` — обёртка: всё внутри отправляется вместе. `action` — адрес, куда отправить; пока там `#`, сервер сделаем в конце курса.\n\n`input` — поле ввода. Атрибут `name` — имя графы: под ним значение уйдёт на сервер. Поле без `name` не отправляется.\n\n`button type=\"submit\"` — кнопка отправки. Ссылка `<a>` форму не отправляет.", type: 'theory', tag: 'тема 1 из 5', section: 'Форма', title: 'form и name — <em>что уйдёт</em>', lead: 'Как графа в анкете: ответ переносят в карточку по её названию.', minutes: 3, lang: 'html', file: 'index.html', codeTitle: 'HTML',
        code: '<form action="#">\n  <input type="text" name="name">\n  <input type="tel" name="phone">\n  <button type="submit">Записаться</button>\n</form>\n\n<!-- ввели «Айгуль» и «0555…» → сервер получит:\n     name=Айгуль  phone=0555… -->',
        items: [['Как читать', '`<input name="phone">` — «что введут в это поле, отправь под именем phone».', 'name — имя поля'], ['Без name', 'Поле без `name` не отправляется — даже если в нём что-то написано.', 'form data — данные формы'], ['Кнопка', '`button type="submit"` отправляет форму. Ссылка `<a>` — нет.', 'submit — отправить']],
        notes: 'Принимать данные будет сервер — Node.js и NestJS в конце курса. Сейчас учимся правильно собирать форму. В F12 → Network видно, что ушло после «Отправить».' },
      { self: "Слева — форма, справа — пары «имя=значение», которые она отправит. Перед каждым шагом угадайте, что получит сервер.", type: 'send', demo: 'form', tag: 'по шагам', section: 'Форма', title: 'Пары <em>имя=значение</em>', lead: 'Слева код, справа — что увидит сервер.', minutes: 2, steps: 3, notes: 'Перед каждым шагом спрашивайте: «что получит сервер?». Шаг 3 — пустое поле тоже уходит.' },
      { self: "Откройте VS Code и напишите сами. Слева — форма сейчас: имя на сервер не уходит, а «Записаться» — ссылка. Под формой на слайде браузер сам пишет, что уйдёт на сервер.\n\nВпишите своё вместо ___ и откройте решение: под формой появится пара имя=значение.", type: 'try', tag: 'заполните пропуски', section: 'Форма', title: 'Записаться <em>на ремонт</em>', lead: 'Что вписать вместо ___, чтобы имя дошло до сервера?', minutes: 2, lang: 'html', file: 'index.html', zoom: 1.1,
        code: '<form action="#">\n  Имя: <input type="text" value="Айгуль">\n  <a href="#">Записаться</a>\n</form>', task: 'Имя уходит на сервер под ключом `name`. Вместо ссылки — кнопка отправки.',
        how: '<form action="#">\n  Имя: <input type="text" ___="name"\n              value="Айгуль">\n  <button type="___">Записаться</button>\n</form>', answer: '<form action="#">\n  Имя: <input type="text" name="name"\n              value="Айгуль">\n  <button type="submit">Записаться</button>\n</form>',
        page: live('Имя: <input type="text" value="Айгуль"><a href="#">Записаться</a>'), pageOpen: live('Имя: <input type="text" name="name" value="Айгуль"><button type="submit">Записаться</button>'), base: TRY_BASE,
        say: ['Под формой: на сервер не уйдёт ничего — у поля нет `name`. А ссылка форму не отправит.', 'Уйдёт `name=Айгуль`, а «Записаться» — настоящая кнопка отправки.'], notes: 'Спросите 2–3 человек, что вписать. Частая ошибка — написать id вместо name: id для подписи (следующая тема), name — для сервера.' },
      { self: "Проверьте себя: три поля, одно без `name`, одно пустое. Что получит сервер?", type: 'quiz', vote: true, tag: 'проверка', section: 'Форма', title: 'Три поля — <em>что дойдёт</em>?', lead: 'Одно без name, одно пустое.', minutes: 2, lang: 'html', file: 'index.html',
        code: '<form>\n  <input name="name" value="Айгуль">\n  <input value="0555 12 34 56">\n  <input name="city">\n</form>', question: 'Что получит сервер?', choices: ['name=Айгуль и city= (пусто)', 'Только name=Айгуль', 'name=Айгуль и 0555 12 34 56', 'Ничего — поле city пустое'], correct: 0,
        explain: 'Поле без `name` пропущено. Пустое поле с `name` уходит с пустым значением: `city=`.', notes: 'Голосование с устройств. Если разброс — вернитесь на слайд «Пары имя=значение».' },

      // ── тема 2: label
      { self: "Новое: `label` — подпись поля. Подумайте, что будет при клике по подписи, и только потом откройте карточку.", type: 'guess', demo: 'label', tag: 'как думаете', section: 'Подпись', title: 'Куда <em>встанет курсор</em>?', lead: 'Новое: label — подпись. Кликаем по ней.', minutes: 2, notes: 'Главное — вторая карточка: name есть, а связи нет. for смотрит на id.' },
      { id: 'label', focus: [[1, 2], [4, 7], [9, 10]], self: "`label` — подпись поля. В `for` пишут `id` поля — тогда клик по подписи ставит курсор в поле, а экранный чтец (программа, которая читает страницу вслух незрячим) называет поле.\n\nЕсли поле лежит внутри `label`, связь есть и без `for` — удобно для галочек.\n\n`placeholder` — серая подсказка внутри поля. Она исчезает, когда начинают печатать, поэтому подпись не заменяет.\n\nЗапомните пару: `id` — для подписи, `name` — для сервера. Нужны оба, часто с одинаковым значением.", type: 'theory', tag: 'тема 2 из 5', section: 'Подпись', title: 'label — <em>подпись поля</em>', lead: 'Как надпись у графы анкеты: без неё непонятно, что писать.', minutes: 2, lang: 'html', file: 'index.html',
        code: '<label for="phone">Телефон</label>\n<input type="tel" id="phone" name="phone">\n\n<label>\n  <input type="checkbox" name="agree">\n  Согласен на звонок\n</label>\n\n<input name="name" placeholder="Айгуль">\n<!-- placeholder — пример, не подпись -->',
        items: [['Как читать', '`<label for="phone">` — «подпись для поля с `id="phone"`».', 'label — подпись'], ['Поле внутри', 'Поле внутри `label` связано и без `for` — удобно для галочек.', 'checkbox — флажок'], ['Не placeholder', '`placeholder` исчезает при вводе. Подпись — всегда `label`.', 'placeholder — подсказка в поле']],
        notes: 'Покажите на любом сайте: клик по подписи «Запомнить меня» ставит галочку. Это и есть label.' },
      { self: "Откройте VS Code и напишите сами. Сейчас подпись «Имя» связана с полем, а «Телефон» — нет: под формой браузер это показывает.\n\nВпишите своё вместо ___ и откройте решение.", type: 'try', tag: 'заполните пропуски', section: 'Подпись', title: 'Клик по «Телефон» — <em>курсор в поле</em>', lead: 'Какие два атрибута связывают подпись и поле?', minutes: 2, lang: 'html', file: 'index.html', zoom: 1.1,
        code: '<label for="name">Имя</label>\n<input type="text" id="name" name="name">\n\n<label>Телефон</label>\n<input type="tel" name="phone">', task: 'Подпись «Телефон» связана с полем: клик по ней ставит курсор в поле.',
        how: '<label ___="phone">Телефон</label>\n<input type="tel" ___="phone" name="phone">', answer: '<label for="phone">Телефон</label>\n<input type="tel" id="phone" name="phone">',
        page: live('<label for="name">Имя</label><input type="text" id="name" name="name" value="Айгуль"><label>Телефон</label><input type="tel" name="phone" value="0555 12 34 56">'),
        pageOpen: live('<label for="name">Имя</label><input type="text" id="name" name="name" value="Айгуль"><label for="phone">Телефон</label><input type="tel" id="phone" name="phone" value="0555 12 34 56">'), base: TRY_BASE,
        say: ['Под формой: «Имя» связана с полем, «Телефон» — нет. Клик по слову «Телефон» ничего не сделает.', '`for="phone"` нашёл поле с `id="phone"` — обе подписи связаны. Пары для сервера не изменились: их даёт `name`.'], notes: 'Можно кликнуть по слову «Телефон» в окне страницы — курсор встанет в поле только после решения.' },

      // ── тема 3: type и проверка
      { self: "Новое: `type` — тип поля. Подумайте, отправится ли форма, и только потом откройте карточку.", type: 'guess', demo: 'types', tag: 'как думаете', section: 'Типы и проверка', title: 'Отправится <em>или нет</em>?', lead: 'Новое: type и required. Браузер проверяет сам?', minutes: 2, notes: 'Последняя карточка неожиданная: tel не проверяет номер. Свяжите: type — это клавиатура и (не всегда) проверка.' },
      { id: 'types', focus: [[1, 6], [8, 8], null], self: "Атрибут `type` меняет поле: `email` проверяет адрес, `tel` открывает на телефоне цифровую клавиатуру, `password` показывает точки, `date` — календарь, `number` — только числа.\n\n`required` — обязательное поле, `minlength` — не короче стольких символов. С ошибкой браузер форму не отправит и подскажет, что не так.\n\nНо это не защита: проверку браузера легко обойти. Сервер всегда проверяет данные сам.", type: 'theory', tag: 'тема 3 из 5', section: 'Типы и проверка', title: 'type и required — <em>проверка браузера</em>', lead: 'Как регистратор: «тут не номер — перепишите». Только сразу.', minutes: 3, lang: 'html', file: 'index.html',
        code: '<input type="email" name="email">  <!-- адрес с @ -->\n<input type="tel" name="phone">    <!-- цифры -->\n<input type="password" name="pass"\n       minlength="8">              <!-- от 8 -->\n<input type="date" name="day">     <!-- календарь -->\n<input type="number" name="age">   <!-- число -->\n\n<input type="tel" name="phone" required>',
        items: [['Как читать', '`type` — какое поле: своя клавиатура на телефоне и своя проверка.', 'input type — тип поля'], ['Проверка', '`required` — обязательное, `minlength` — не короче. С ошибкой браузер не отправит.', 'validation — проверка'], ['Не защита', 'Проверку браузера легко обойти — сервер всё равно проверяет сам.', 'server validation — проверка на сервере']],
        notes: 'password скрывает символы, но это не шифрование. Данные защищает HTTPS и сервер.' },
      { self: "Слева — поле, справа — что скажет браузер. Перед каждым шагом угадайте: отправится форма или нет?", type: 'send', demo: 'check', tag: 'по шагам', section: 'Типы и проверка', title: 'Браузер <em>не пускает</em>', lead: 'Почта без домена, пустой телефон, короткий пароль.', minutes: 2, steps: 3, notes: 'Перед каждым шагом: «отправится?». В практике попробуйте вживую отправить пустую форму.' },
      { self: "Откройте VS Code и напишите сами. Сейчас форма уйдёт как есть: и неполная почта, и пустой телефон.\n\nВпишите своё вместо ___ и откройте решение: под формой браузер напишет, почему не отправит.", type: 'try', tag: 'заполните пропуски', section: 'Типы и проверка', title: 'Почта и телефон — <em>с проверкой</em>', lead: 'Какой тип и какой атрибут вписать?', minutes: 2, lang: 'html', file: 'index.html', zoom: 1.1,
        code: '<label for="email">Почта</label>\n<input type="text" id="email" name="email"\n       value="aigul@">\n<label for="phone">Телефон</label>\n<input type="tel" id="phone" name="phone">', task: 'Браузер не пропускает почту без части после @ и пустой телефон.',
        how: '<input type="___" id="email" name="email"\n       value="aigul@">\n<input type="tel" id="phone" name="phone" ___>', answer: '<input type="email" id="email" name="email"\n       value="aigul@">\n<input type="tel" id="phone" name="phone" required>',
        page: live('<label for="email">Почта</label><input type="text" id="email" name="email" value="aigul@"><label for="phone">Телефон</label><input type="tel" id="phone" name="phone"><button type="submit">Записаться</button>'),
        pageOpen: live('<label for="email">Почта</label><input type="email" id="email" name="email" value="aigul@"><label for="phone">Телефон</label><input type="tel" id="phone" name="phone" required><button type="submit">Записаться</button>'), base: TRY_BASE,
        say: ['Под формой: уйдёт всё как есть — `email=aigul@` и пустой `phone=`.', 'Форма не отправится: почта неполная, телефон пустой. Браузер называет каждое поле по его подписи.'], notes: 'Спросите: «а если дописать aigul@mail.kg?» → почта пройдёт, останется телефон. Можно вписать прямо в окно страницы.' },

      // ── тема 4: выбор
      { self: "Новое: список, переключатель, галочка и многострочное поле. Подумайте, что уйдёт на сервер, и только потом откройте карточку.", type: 'guess', demo: 'choice', tag: 'как думаете', section: 'Выбор', title: 'Текст или <em>value</em>?', lead: 'Новое: список, переключатель, галочка. Что получит сервер?', minutes: 2, notes: 'Ключевой вопрос к каждой карточке: «что видит человек и что получает сервер?»' },
      { id: 'choice', focus: [[1, 4], [6, 9], [11, 11]], self: "Когда вариантов несколько.\n\n`select` — выпадающий список из `option`. На сервер уходит `value` выбранного варианта, а не текст, который видит человек.\n\n`radio` — выбор одного из группы. У всех вариантов один `name` и разные `value`. `checkbox` — галочка: отмеченная без `value` отправляет `on`, не отмеченная не уходит.\n\n`textarea` — многострочный текст. Это парный тег, а не `input`.", type: 'theory', tag: 'тема 4 из 5', section: 'Выбор', title: 'select, radio, checkbox — <em>выбор</em>', lead: 'Как в анкете: «отметьте один вариант» или «поставьте галочку».', minutes: 3, lang: 'html', file: 'index.html',
        code: '<select name="device">\n  <option value="phone">Телефон</option>\n  <option value="laptop">Ноутбук</option>\n</select>\n\n<input type="radio" name="pay" value="cash">\n<input type="radio" name="pay" value="card">\n\n<input type="checkbox" name="agree">\n\n<textarea name="comment" rows="3"></textarea>',
        items: [['Как читать', '`<option value="laptop">Ноутбук</option>` — человек видит «Ноутбук», сервер получает `laptop`.', 'select / option — список / вариант'], ['Один из группы', 'У radio одной группы ОДИН `name`. Отмеченный checkbox отправляет `on`.', 'radio / checkbox — переключатель / флажок'], ['Длинный текст', '`textarea` — парный тег, `rows` — высота в строках.', 'textarea — многострочное поле']],
        notes: 'Сгруппировать radio с общей подписью — fieldset и legend (в домашке).' },
      { self: "Слева — поле выбора, справа — что уйдёт на сервер. Перед каждым шагом угадайте пару имя=значение.", type: 'send', demo: 'choice', tag: 'по шагам', section: 'Выбор', title: 'Что <em>выбрали</em> — то и уйдёт', lead: 'Список, многострочное поле, переключатель и галочка.', minutes: 2, steps: 3, notes: 'Шаг 1: «почему laptop, а не Ноутбук?». Шаг 3: «почему agree=on?»' },
      { self: "Откройте VS Code и напишите сами. Сейчас у переключателей разные `name` — можно отметить оба, и уйдут оба.\n\nВпишите своё вместо ___ и откройте решение: под формой останется одна пара.", type: 'try', tag: 'заполните пропуски', section: 'Выбор', title: 'Оплата: <em>наличные или карта</em>', lead: 'Что вписать, чтобы отметить можно было только один?', minutes: 2, lang: 'html', file: 'index.html', zoom: 1.1,
        code: '<input type="radio" name="cash" checked> Наличные\n<input type="radio" name="card" checked> Картой', task: 'Способ оплаты — один из двух. На сервер уходит `pay=card`.',
        how: '<input type="radio" name="___" value="cash"> Наличные\n<input type="radio" name="___" value="___"\n       checked> Картой', answer: '<input type="radio" name="pay" value="cash"> Наличные\n<input type="radio" name="pay" value="card"\n       checked> Картой',
        page: live('<span><input type="radio" name="cash" checked> Наличные</span><span><input type="radio" name="card" checked> Картой</span>'),
        pageOpen: live('<span><input type="radio" name="pay" value="cash"> Наличные</span><span><input type="radio" name="pay" value="card" checked> Картой</span>'), base: TRY_BASE,
        say: ['Отмечены оба, и уйдут оба: `cash=on` и `card=on`. Сервер не поймёт, как платить.', 'Один `name` — одна группа: отмечен только один. Уходит `pay=card` — `value` отмеченного.'], notes: 'После решения кликните «Наличные» в окне страницы — пара под формой сменится на pay=cash.' },
      { self: "Проверьте себя: выбрали «Ноутбук» и отметили галочку. Посмотрите на каждое поле: есть ли у него `name` и что именно уйдёт — текст или `value`?", type: 'quiz', vote: true, tag: 'проверка', section: 'Выбор', title: 'Что <em>отправится</em>?', lead: 'Выбрали «Ноутбук» и отметили согласие.', minutes: 2, lang: 'html', file: 'index.html',
        code: '<select name="device">\n  <option value="phone">Телефон</option>\n  <option value="laptop">Ноутбук</option>\n</select>\n<input type="checkbox" name="agree">\n<input type="text" value="Айгуль">', question: 'Что получит сервер?', choices: ['device=laptop и agree=on', 'device=Ноутбук, agree=on и Айгуль', 'device=laptop, agree=on и name=Айгуль', 'Ничего'], correct: 0,
        explain: 'Из `select` — `value`, отмеченный `checkbox` — `on`. Поле «Айгуль» без `name` не отправится.', notes: 'Голосование с устройств. 30–70% верных — минута с соседом и переголосовать.' },

      // ── тема 5: стили формы
      { self: "Новое: `:focus` — состояние поля, в котором сейчас курсор. Подумайте над каждым вопросом и только потом откройте карточку.", type: 'guess', demo: 'style', tag: 'как думаете', section: 'Стили формы', title: 'Что увидит <em>пользователь</em>?', lead: 'Новое: :focus — поле, в котором курсор.', minutes: 2, notes: 'Вторая карточка удивляет: поля не берут шрифт страницы. Первая — про людей, которые заполняют формы клавиатурой.' },
      { id: 'style', focus: [[1, 5], [2, 2], [6, 9]], self: "У полей формы свои привычки. Шрифт страницы они сами не берут — `font: inherit` даёт им его. Ширину `width: 100%` — чтобы встали во всю форму.\n\n`:focus` — как `:hover` (урок 12), только «пока в поле курсор». Стандартную обводку браузера (`outline`) убирают только вместе со своей заметной рамкой: иначе человек, который заполняет форму клавиатурой, не поймёт, где курсор.", type: 'theory', tag: 'тема 5 из 5', section: 'Стили формы', title: 'Стили полей и <em>:focus</em>', lead: 'Шрифт как у всей страницы и заметно, где курсор.', minutes: 2, lang: 'css', file: 'style.css',
        code: 'input, select, textarea, button {\n  font: inherit;          /* шрифт страницы */\n  width: 100%;\n  padding: 10px 12px;\n}\ninput:focus {\n  outline: none;\n  border-color: #1d3557;  /* своя рамка */\n}',
        items: [['Как читать', '`input, select, …` — одно правило сразу для всех полей. `input:focus` — «поле, пока в нём курсор».', ':focus — в фокусе'], ['font: inherit', 'Поля не берут шрифт страницы сами — `inherit` значит «как у родителя».', 'inherit — наследовать'], ['outline', 'Убрали обводку браузера — дайте свою рамку. Иначе с клавиатуры не видно, где курсор.', 'outline — обводка']],
        notes: 'Покажите на любом сайте: пройдите по форме клавишей Tab — видно, где курсор.' },
      { self: "Четыре состояния: обычное поле, поле в фокусе, поле с ошибкой и кнопка при наведении.", type: 'page', demo: 'focus', tag: 'по шагам', section: 'Стили формы', title: 'Четыре <em>состояния</em>', lead: 'Обычное, в фокусе, с ошибкой, кнопка при наведении.', minutes: 2, notes: 'Перед каждым шагом: «что изменится справа?». Шаг 3: :invalid красит пустое обязательное поле сразу, ещё до ввода — об этом в ловушках.' },
      { self: "Откройте VS Code и напишите сами. Страница на слайде сама «ставит курсор» в поля по очереди — сейчас поле не меняется, а текст в полях мельче, чем на странице.\n\nВпишите своё вместо ___ и откройте решение.", type: 'try', tag: 'заполните пропуски', section: 'Стили формы', title: 'Поле <em>в фокусе</em>', lead: 'Какое слово вписать после font и после двоеточия?', minutes: 2, lang: 'css', file: 'style.css', zoom: 1.1,
        code: [['index.html', '<form>\n  <label for="name">Имя</label>\n  <input id="name" name="name" value="Айгуль">\n  <label for="city">Город</label>\n  <input id="city" name="city" value="Ош">\n</form>']], task: 'Текст в полях — шрифтом страницы. Поле с курсором — синяя рамка и мягкое свечение.',
        how: 'input {\n  font: ___;\n}\ninput:___ {\n  outline: none;\n  border-color: #1d3557;\n  box-shadow: 0 0 0 3px rgba(29, 53, 87, 0.2);\n}', answer: 'input {\n  font: inherit;\n}\ninput:focus {\n  outline: none;\n  border-color: #1d3557;\n  box-shadow: 0 0 0 3px rgba(29, 53, 87, 0.2);\n}',
        page: '<form><label for="name">Имя</label><input id="name" name="name" value="Айгуль"><label for="city">Город</label><input id="city" name="city" value="Ош"></form><script>(' + autoFocus + ')()<\/script>',
        base: TRY_BASE.replace('form{', 'form{font-family:Georgia,serif;') + 'input{font:13px Arial,sans-serif;border:2px solid #cfcac0}', // мелкий чужой шрифт — до решения
        say: ['Курсор переходит из поля в поле, но правил `:focus` нет — рамка не меняется. Текст в полях мелкий и другим шрифтом.', 'Поле с курсором — синяя рамка и свечение. Текст в полях — шрифтом страницы: `font: inherit`.'],
        answerNotes: 'input {\n  font: inherit;          /* как у страницы */\n}\ninput:focus {           /* пока в поле курсор */\n  outline: none;\n  border-color: #1d3557;  /* своя рамка */\n  box-shadow: 0 0 0 3px rgba(29, 53, 87, 0.2);\n}', notes: 'Спросите: «а если убрать border-color и box-shadow, оставить только outline: none?» → с клавиатуры не видно, где курсор.' },

      { id: 'debug', self: "Шесть типичных ошибок с формами. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.\n\nСовет: в F12 → Network видно, какие данные ушли после нажатия «Отправить».", type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему форма <em>не работает</em>?', lead: 'Сначала причина — словами. Потом исправление.', minutes: 3, notes: 'Порядок проверки: есть name? for совпадает с id? у radio один name? кнопка — button, а не ссылка?' },
      { self: "В классе этот код пишет преподаватель на экране, а группа подсказывает. Сделайте его сами.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code, а `index.html` — в браузере. Задание написано в комментариях в `index.html` и `style.css`, код пишите под каждым шагом. «Как:» — заготовка: вместо ___ впишите своё.\n\nПосле каждого шага: Ctrl+S → F5 → сделайте то, что написано в строке «Проверьте:». Например, попробуйте отправить пустую форму. Не совпало — перечитайте шаг и слайды урока.", type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Форма <em>записи на ремонт</em>', lead: 'Пишет преподаватель, вы подсказываете: какое поле и какой атрибут нужны в каждом шаге.', minutes: 18, notes: 'Пишете вы, группа подсказывает. Перед каждым шагом: «какой type? какой name? что будет, если отправить пустую?» — потом F5. Сценарий — teacher/JOINT-GUIDE.md.' },
      { self: "Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены — нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока — так преподаватель увидит, что тема закрыта. Дальше — самостоятельная работа и домашнее задание: это финал блока HTML&CSS, дальше — три урока Git.", type: 'end', section: 'Итог', minutes: 3, notes: 'Пусть каждый про себя ответит на 5 пунктов. Потом тест урока — по его ошибкам соберите разминку следующего урока. Дальше — самостоятельная до конца урока. Домашка — финал HTML&CSS: форма записи в барбершоп.' },
      { self: "Весь урок на одном экране. Если какая-то строка непонятна — вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).", type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>', lead: 'Сфотографируйте или скачайте — она есть в архиве.', minutes: 1, notes: 'Не читайте — покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: "Самостоятельная практика: форма входа — почта, пароль не короче 8 символов, галочка «Запомнить меня» и рамка фокуса. Перед каждым шагом спросите себя: какой `type` нужен и как браузер проверит это поле?\n\nПодсказка «Как:» есть только в первом шаге — дальше пишите сами. После каждого шага проверяйте результат по строке «Проверьте:».", type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Форма <em>входа</em>', lead: 'Почта, пароль от 8 символов, «Запомнить меня» и фокус.', minutes: 13, notes: 'После теста — до конца урока. Ходите по классу, спрашивайте: «какой type у пароля? как ограничить длину?» Не успели — доделывают дома.' },
    ],

    bugs: [
      { title: 'Имя не дошло', problem: 'Ввели имя и отправили форму, а на сервер ничего не пришло.', ask: 'Чего не хватает полю?', task: 'Форма отправляет имя на сервер.', got: 'Имя ввели, а на сервер ничего не пришло.', lang: 'html', bad: '<input type="text" id="name">', good: '<input type="text" id="name" name="name">', why: 'Без name значение не отправится — серверу нечего будет прочитать.' },
      { title: 'Подпись не работает', problem: 'Хотели: клик по слову «Телефон» ставит курсор в поле. Клик ничего не делает.', ask: 'Почему подпись не связана с полем?', task: 'Клик по слову «Телефон» ставит курсор в поле.', got: 'Клик по подписи ничего не делает.', lang: 'html', bad: '<label for="phone">Телефон</label>\n<input type="tel" name="phone">', good: '<label for="phone">Телефон</label>\n<input type="tel" id="phone" name="phone">', why: 'for ищет поле по id. Нет id — подпись не связана: клик по ней не работает, чтец её не прочитает.' },
      { title: 'Отметились оба', problem: 'Хотели выбор одного способа оплаты, а можно отметить оба.', ask: 'Что объединяет radio в группу?', task: 'Выбрать один способ оплаты: наличные или карта.', got: 'Можно отметить оба, а выбор не отправляется.', lang: 'html', bad: '<input type="radio" name="cash">\n<input type="radio" name="card">', good: '<input type="radio" name="pay" value="cash">\n<input type="radio" name="pay" value="card">', why: 'Группа radio — это ОДИН name. С разными можно отметить оба, и value не уйдёт.' },
      { title: 'Подпись пропала', problem: 'Начали печатать — подсказка исчезла, и уже непонятно, что это за поле.', ask: 'Чем заменить placeholder?', task: 'Над полем видно, что в него вводить.', got: 'Начали печатать — подсказка исчезла, непонятно, что за поле.', lang: 'html', bad: '<input type="text" name="name"\n       placeholder="Ваше имя">', good: '<label for="name">Ваше имя</label>\n<input type="text" id="name" name="name"\n       placeholder="Айгуль">', why: 'placeholder исчезает при вводе — пользователь забывает, что за поле. Подпись — всегда label.' },
      { title: 'Форма не отправляется', problem: 'Хотели кнопку, которая отправляет форму и проверяет поля, а клик ничего не делает.', ask: 'Почему ссылка не отправляет форму?', task: 'Кнопка отправляет форму и проверяет поля.', got: 'Клик ничего не отправляет и ничего не проверяет.', lang: 'html', bad: '<form>\n  …\n  <a href="#">Записаться</a>\n</form>', good: '<form>\n  …\n  <button type="submit">Записаться</button>\n</form>', why: 'Ссылка не отправляет форму и не запускает проверку. Отправка — button type="submit".' },
      { title: 'Не видно, где курсор', problem: 'С клавиатуры переходим по полям табом — и не видно, где находимся.', ask: 'Что убрали зря?', task: 'С клавиатуры видно, какое поле активно.', got: 'Табом переходим по полям — не видно, где находимся.', file: 'style.css', bad: 'input:focus {\n  outline: none;\n}', good: 'input:focus {\n  outline: none;\n  border-color: #1d3557;\n}', why: 'Без видимого фокуса не понять, какое поле активно, — особенно с клавиатуры. Убираем outline — даём свою рамку.' },
    ],

    practice: {
      joint: {
        title: 'Форма записи на ремонт', files: 'index.html · style.css', flow: FLOW, tip: 'Шаги 1–5 — поля внутри form в <b>index.html</b>, шаги 6–7 — <b>style.css</b>.',
        tasks: [
          ['Имя', 'label for + input name', 'НОВОЕ: поле и подпись'],
          ['Телефон и почта', 'type="tel" · "email"', 'НОВОЕ: типы'],
          ['Что чиним', '<select> · <option value>', 'НОВОЕ: список'],
          ['Комментарий', '<textarea> · checkbox', 'НОВОЕ: required'],
          ['Кнопка', 'button type="submit"', 'НОВОЕ: отправка'],
          ['Стили', 'grid · width: 100%', 'уроки 7, 10'],
          ['Фокус', 'input:focus · button:hover', 'урок 12: состояния'],
        ],
      },
      solo: {
        title: 'Форма входа', files: 'index.html · style.css', flow: FLOW, tip: 'Поля — в index.html, фокус — в style.css.',
        tasks: [
          ['Почта', 'type="email" required', 'проверка'],
          ['Пароль', 'minlength="8"', 'длина'],
          ['Запомнить', 'checkbox + label', 'подпись'],
          ['Фокус', 'input:focus', 'рамка'],
        ],
      },
    },

    glossary: [
      ['Форма', 'form', '«форма»', '<form>'],
      ['Поле ввода', 'input', '«инпут»', '<input>'],
      ['Подпись', 'label', '«лейбл»', '<label for>'],
      ['Имя поля', 'name', '«нейм»', 'name="phone"'],
      ['Тип поля', 'type', '«тайп»', 'type="email"'],
      ['Подсказка в поле', 'placeholder', '«плейсхолдер»', 'Айгуль'],
      ['Обязательное', 'required', '«реквайред»', 'required'],
      ['Минимальная длина', 'minlength', '«минленгс»', 'minlength="8"'],
      ['Выпадающий список', 'select', '«селект»', '<select>'],
      ['Вариант', 'option', '«опшн»', 'value="laptop"'],
      ['Многострочное поле', 'textarea', '«текстэриа»', 'rows="3"'],
      ['Переключатель', 'radio button', '«радио»', 'name="pay"'],
      ['Флажок', 'checkbox', '«чекбокс»', 'agree=on'],
      ['Проверка', 'validation', '«валидация»', 'email без @'],
      ['В фокусе', ':focus', '«фокус»', 'input:focus'],
      ['Наследовать', 'inherit', '«инхерит»', 'font: inherit'],
    ],

    summary: [
      ['Форма', 'form · name', ['`<form action="…">` — всё внутри отправится.', '`name` — ключ: уходит `name=значение`.', 'Отправляет `button type="submit"`, не ссылка.']],
      ['Подпись', 'label', ['`<label for="id">` — связь с полем по `id`.', 'Клик по подписи — курсор в поле.', 'placeholder подпись не заменяет.']],
      ['Типы', 'type', ['email, tel, password, number, date.', 'Своя клавиатура и проверка.', '`required`, `minlength` — правила.']],
      ['Выбор', 'select · radio · checkbox', ['select — уходит `value` варианта.', 'radio — один `name` на группу.', 'checkbox отмечен — `on`.']],
      ['Стили формы', 'font · width', ['`font: inherit` — шрифт страницы.', '`width: 100%` — во всю форму.', 'Сетка: `display: grid; gap`.']],
      ['Состояния', ':focus · :invalid', ['`:focus` — пока в поле курсор.', 'outline: none — только со своей рамкой.', '`:invalid` — значение с ошибкой.']],
    ],
    exceptions: [
      'Поле без name не отправляется.',
      'Пустое поле с name уходит — с пустым значением.',
      'label for работает только с id поля, не с name.',
      'У radio одной группы — один name и разные value.',
      'Из select уходит value, а не текст варианта.',
      'Отмеченный checkbox без value отправляет «on».',
      'placeholder — пример, а не подпись: он исчезает.',
      'Ссылка не отправляет форму — нужна button type="submit".',
      'type="tel" не проверяет номер — только клавиатура.',
      'Проверку браузера можно обойти — сервер проверяет сам.',
      'outline: none без своей рамки фокуса — плохо для клавиатуры.',
      'Поля не наследуют шрифт страницы — `font: inherit`.',
      ':invalid красит пустое обязательное поле сразу, ещё до ввода.',
    ],
  };
})();
