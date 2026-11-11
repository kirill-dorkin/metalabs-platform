/* HTML&CSS #13. Формы и финал HTML&CSS — form, label, input, name, required, select, textarea, radio, checkbox, :focus. */
(() => {
  // Свой вид «Что уйдёт на сервер»: форма по шагам, пары имя=значение и подсказки браузера
  const STEPS = [
    { code: '<form>\n  <input type="text" value="Айгуль">\n  <button>Отправить</button>\n</form>', line: 2, sent: [], say: 'Поле есть, текст введён — но без `name` браузер его НЕ отправит. Серверу придёт пусто.', term: 'form data — данные формы' },
    { code: '<form>\n  <input type="text" name="name"\n         value="Айгуль">\n  <button>Отправить</button>\n</form>', line: 2, sent: [['name', 'Айгуль']], say: '`name` — ключ, под которым значение уйдёт на сервер: `name=Айгуль`.', term: 'name — имя поля' },
    { code: '<form>\n  <label for="name">Ваше имя</label>\n  <input type="text" id="name"\n         name="name" value="Айгуль">\n  <button>Отправить</button>\n</form>', line: [2, 3], sent: [['name', 'Айгуль']], focus: true, say: '`label for` = `id` поля: клик по подписи ставит курсор в поле, экранный чтец читает подпись. Курсор уже в поле.', term: 'label — подпись поля' },
    { code: '<form>\n  <label for="email">Почта</label>\n  <input type="email" id="email"\n         name="email" value="aigul@">\n  <button>Отправить</button>\n</form>', line: 3, sent: [], bubble: 'Адрес неполный — нужна часть после «@».', say: '`type="email"` — браузер проверит адрес сам и не отправит форму с ошибкой. На телефоне — клавиатура с @.', term: 'validation — проверка' },
    { code: '<form>\n  <label for="phone">Телефон</label>\n  <input type="tel" id="phone"\n         name="phone" required>\n  <button>Отправить</button>\n</form>', line: 4, sent: [], bubble: 'Заполните это поле.', say: '`required` — обязательное. Пустую форму браузер не отправит и подсветит поле.', term: 'required — обязательное поле' },
    { code: '<select name="device">\n  <option value="phone">Телефон</option>\n  <option value="laptop" selected>\n    Ноутбук\n  </option>\n</select>', line: [3, 4], sent: [['device', 'laptop']], say: 'Из списка уходит `value` выбранного варианта, а не его текст: `device=laptop`.', term: 'select / option — список / вариант' },
    { code: '<input type="radio" name="pay"\n       value="cash">\n<input type="radio" name="pay"\n       value="card" checked>\n<input type="checkbox" name="agree"\n       checked>', line: [3, 6], html: '<form><label><input type="radio" name="pay" value="cash"> Наличные</label><label><input type="radio" name="pay" value="card" checked> Картой</label><label><input type="checkbox" name="agree" checked> Согласен на звонок</label></form>', sent: [['pay', 'card'], ['agree', 'on']], say: 'Radio с ОДНИМ name — выбор одного из группы. Отмеченный checkbox без value отправляет `on`.', term: 'radio / checkbox — переключатель / флажок' },
  ];
  const DOC_CSS = 'body{margin:0;padding:16px;font:16px/1.4 Inter,sans-serif;color:#1d1f24;background:#fff}form{display:grid;gap:8px;max-width:320px}label{font-weight:600}input,select,button{font:inherit;padding:8px 10px;border:1px solid #cfcac0;border-radius:8px}'
    + 'input[type=radio],input[type=checkbox]{width:18px;height:18px;padding:0}button{background:#1d3557;color:#fff;border:0}.f{border-color:#1d3557;box-shadow:0 0 0 3px #1d355733}.bad{border-color:#d64553;box-shadow:0 0 0 3px #d6455333}';
  const FLOW = ['Распаковать ZIP, открыть папку в <b>VS Code</b>', 'Шаги с полями — в <b>index.html</b>, стили — в <b>style.css</b>', 'Шаг ТЗ → код → <b>Ctrl+S</b> → <b>F5</b> → отправить пустую форму'];
  const FOCUS_HTML = '<form><label>Имя</label><input class="a" placeholder="Айгуль"><label>Почта</label><input class="b" placeholder="mail@kg.kg"><button>Записаться</button></form>';
  const FOCUS_BASE = 'form{display:grid;gap:8px}input,button{font:inherit;padding:10px 12px;border:1px solid #cfcac0;border-radius:10px}button{border:0;color:#fff;background:#1d3557}';

  window.LESSON = {
    track: 'html', n: 13, title: 'Формы и финал HTML&CSS',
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
3. Шаги 1–4 — поля в index.html, шаги 5–7 — в style.css.
4. После каждого шага: Ctrl+S → F5 → попробуйте отправить пустую форму и сверьте по «Проверьте:».

Что нужно сделать (7 шагов):
• имя и телефон в одной строке;
• выбор мастера — radio с одним name;
• дата и время;
• пожелания, согласие и кнопка;
• стили полей;
• две колонки от 600px;
• фокус и наведение.

В конце style.css письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Страница,<br><span>которая слушает</span>',
      sub: 'Формы — то, через что пользователь говорит с сайтом: записаться, войти, заказать. Учимся делать их правильными, удобными и красивыми.',
      pills: ['form', 'label for', 'input type', 'name', 'required', 'select', 'textarea', 'radio · checkbox', ':focus'],
      caption: 'форма',
      html: '<div class="fm-cover"><b>Ваше имя</b><span class="fm-cover-in">Айгуль</span><b>Телефон</b><span class="fm-cover-in bad">обязательное поле</span><span class="fm-cover-btn">Записаться</span></div>',
    },
    end: {
      h1: 'name — ключ.<br><em>label — подпись.</em>',
      p: 'Без name поле не отправится. label с for = id делает подпись кликабельной и понятной экранному чтецу. type подбирает клавиатуру и проверку, required не пускает пустое. Это — финал HTML&CSS: дальше Git.',
      tags: ['<label for="…">', 'name="phone"', 'type="email"', 'required', ':focus'],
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
      // Форма в iframe + что уйдёт на сервер (имя=значение) + подсказка браузера
      send(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, STEPS.length - 1)), t = STEPS[i];
        let markup = t.html || t.code;
        if (t.focus) markup = markup.replace('<input type="text"', '<input class="f" type="text"');
        if (t.bubble) markup = markup.replace(/<input type="(email|tel)"/, '<input class="bad" type="$1"');
        const doc = '<!doctype html><html><head><meta charset="utf-8"><style>html{zoom:1.4}' + DOC_CSS + '</style></head><body>' + (/<form/.test(markup) ? markup : '<form>' + markup + '</form>') + '</body></html>';
        const sent = t.sent.length ? t.sent.map(([k, v]) => '<div class="fm-kv"><b>' + h.esc(k) + '</b>=<span>' + h.esc(v) + '</span></div>').join('') : '<div class="fm-empty">' + (t.bubble ? 'форма не отправится' : 'ничего — у поля нет name') + '</div>';
        return '<div class="pair fm-pair"><div class="pane left"><div class="pane-heading"><span>index.html</span><span>ШАГ ' + (i + 1) + ' / ' + STEPS.length + '</span></div>' + h.codeWindow(t.code, { lang: 'html', active: [].concat(t.line) }) + '<div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>' + h.stepButtons(i, STEPS.length) + '</div>'
          + '<div class="pane right"><div class="browser fm-browser"><div class="browser-bar"><span class="dots"><i></i><i></i><i></i></span><span class="addr">index.html</span></div><iframe class="pv" tabindex="-1" title="Форма" srcdoc="' + h.esc(doc) + '"></iframe></div>'
          + (t.bubble ? '<div class="fm-bubble">⚠ ' + h.esc(t.bubble) + '</div>' : '')
          + '<div class="fm-sent"><span class="caps">уйдёт на сервер</span>' + sent + '</div></div></div>';
      },
    },

    guess: {
      main: {
        prompt: 'какой type?', cols: 4,
        items: [['почта', 'email', 'string'], ['телефон', 'tel', 'string'], ['пароль', 'password', 'string'], ['возраст', 'number', 'number'],
          ['дата визита', 'date', 'string'], ['один из трёх', 'radio', 'element'], ['галочка согласия', 'checkbox', 'element'], ['длинный текст', 'textarea — тег', 'object']],
      },
    },

    slides: [
      { self: "Сегодня — формы: запись, регистрация, вход, заказ. Это последний урок HTML&CSS перед Git, поэтому в домашке повторим весь блок: сетку, `@media`, состояния.\n\nПлан: из чего состоит форма, что именно уходит на сервер, типы полей, списки и выбор, стили полей в фокусе. В конце — две практики и тест.", type: 'cover', section: 'Начало', minutes: 2, notes: 'Последний урок HTML&CSS перед Git. Формы + повторение всего блока: в домашке — сетка, медиа, состояния. План: 5 — разминка, 35 — теория с демо, 35 — вместе, 15 — сами, 5 — шпаргалка.' },
      { self: "Разминка по прошлому уроку: `transition` написали внутри `:hover`. Тогда плавным будет только появление нового цвета, а возврат — резким. `transition` пишут в обычном правиле `.button`, тогда переход плавный в обе стороны.\n\nСегодня появится ещё одно состояние — `:focus` у полей формы.", type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>урок 12</em>', lead: 'Кнопка при наведении.', minutes: 2, lang: 'css', file: 'style.css',
        code: '.button:hover {\n  background: #0f2540;\n  transition: background-color 0.2s;\n}', question: 'Что не так?', choices: ['transition надо писать у обычного .button — иначе обратно резко', 'Нужен @media', 'hover не работает у кнопок', 'Всё верно'], correct: 0,
        explain: 'transition у обычного состояния работает в обе стороны. Сегодня — ещё одно состояние: :focus у полей формы.', notes: '' },
      { self: "Любая форма собирается из трёх «кирпичей».\n\n`form` — обёртка: всё внутри отправляется вместе. `action` — адрес, куда отправить; пока там `#`, сервер сделаем в конце курса.\n\n`input` — поле ввода. Атрибут `name` — ключ, под которым значение уйдёт на сервер. `label` — подпись к полю: если в `for` написан `id` поля, клик по подписи ставит курсор в поле.\n\n`button type=\"submit\"` — кнопка отправки.", type: 'theory', tag: 'форма', section: 'Форма', title: 'Форма: <em>поле, подпись, кнопка</em>', lead: 'Три кирпича любой формы.', minutes: 4, lang: 'html', file: 'index.html', codeTitle: 'HTML',
        code: '<form action="#">\n  <label for="name">Ваше имя</label>\n  <input type="text" id="name" name="name">\n\n  <button type="submit">Записаться</button>\n</form>',
        items: [['form', 'Обёртка: всё внутри отправляется вместе. action — куда (адрес сервера; пока «#»).', 'form — форма'], ['input + name', 'Поле ввода. name — ключ, под которым значение уйдёт на сервер.', 'input — поле ввода'], ['label', 'Подпись. for = id поля: клик по подписи — курсор в поле.', 'label — подпись']],
        notes: 'Принимать данные будет сервер — это Node.js и NestJS в конце курса. Сейчас учимся правильно собирать форму.' },
      { self: "Слева — форма в браузере, справа — пары «имя=значение», которые она отправит. Перед каждым шагом угадайте, что получит сервер.\n\nОбратите внимание на шаги с проверкой браузера: пустое обязательное поле форма не отправит.", type: 'send', tag: 'что уйдёт', section: 'Форма', title: 'Что уйдёт <em>на сервер</em>', lead: 'Форма в браузере и пары имя=значение, которые она отправит.', minutes: 8, steps: 7, notes: 'Перед шагом 1 спросите: «что получит сервер?». Шаги 4–5 — браузерная проверка: попробуйте вживую отправить пустую форму в практике.' },
      { self: "Атрибут `type` меняет поведение поля.\n\n`email` проверяет, что есть @, `tel` открывает на телефоне цифровую клавиатуру, `password` показывает точки, `number` принимает только числа, `date` открывает календарь, `checkbox` — галочка, `radio` — выбор одного из нескольких.\n\nБраузер сам проверяет `email` и обязательные поля (`required`) и не отправит неверное. Но это не защита: проверку браузера легко обойти, поэтому сервер всегда проверяет данные сам.", type: 'theory', tag: 'типы', section: 'Поля', title: 'Типы <em>полей</em>', lead: 'type меняет клавиатуру на телефоне и встроенную проверку.', minutes: 4, lang: 'html', file: 'index.html',
        code: '<input type="email">     <!-- проверит @ -->\n<input type="tel">       <!-- цифры -->\n<input type="password">  <!-- точки -->\n<input type="number">    <!-- только число -->\n<input type="date">      <!-- календарь -->\n<input type="checkbox">  <!-- галочка -->\n<input type="radio">     <!-- один из -->',
        items: [['Клавиатура', 'tel — цифры, email — с @. Мелочь, а заполнять в разы проще.', 'input type — тип поля'], ['Проверка', 'email и required браузер проверит сам и не отправит неверное.', 'validation — проверка'], ['Не защита', 'Проверку браузера легко обойти — сервер всё равно проверяет данные сам.', 'server validation — проверка на сервере']],
        notes: 'password скрывает символы, но это не шифрование. Данные защищает HTTPS и сервер.' },
      { self: "Когда вариантов несколько.\n\n`select` — выпадающий список из `option`. На сервер уходит `value` выбранного варианта, а не текст, который видит человек.\n\n`textarea` — многострочный текст. Это парный тег, а не `input`.\n\n`radio` — выбор одного из группы. У всех вариантов один и тот же `name`, а разные `value` — тогда при выборе одного остальные снимаются.", type: 'theory', tag: 'выбор', section: 'Поля', title: 'Список, текст, <em>выбор</em>', lead: 'Когда вариантов несколько.', minutes: 4, lang: 'html', file: 'index.html',
        code: '<select name="device">\n  <option value="phone">Телефон</option>\n  <option value="laptop">Ноутбук</option>\n</select>\n\n<textarea name="comment" rows="3"></textarea>\n\n<input type="radio" name="pay" value="cash">\n<input type="radio" name="pay" value="card">',
        items: [['select', 'Выпадающий список. Уходит value выбранного option, а не текст.', 'select — список'], ['textarea', 'Многострочный текст. Парный тег, value — между тегами.', 'textarea — многострочное поле'], ['radio', 'Один из группы: у всех ОДИН name, разные value.', 'radio button — переключатель']],
        notes: 'Чтобы сгруппировать radio с общей подписью — fieldset и legend (в домашке).' },
      { self: "Четыре состояния: обычное поле, поле в фокусе (в нём курсор), поле с ошибкой и кнопка при наведении.\n\nВажно: стандартную обводку фокуса (`outline: none`) убирают только вместе со своей заметной рамкой. Иначе человек, который заполняет форму клавиатурой, не поймёт, где курсор.", type: 'page', demo: 'focus', tag: 'состояния', section: 'Стили формы', title: 'Состояния <em>полей</em>', lead: 'Обычное, в фокусе, с ошибкой, кнопка при наведении.', minutes: 4, notes: 'Важно: outline: none убираем только вместе со своей заметной рамкой фокуса — иначе клавиатурой не понять, где курсор.' },
      { self: "Проверьте себя: выбрали «Ноутбук» и отметили галочку. Посмотрите на каждое поле: есть ли у него `name` и что именно уйдёт — текст или `value`?", type: 'quiz', tag: 'проверка', section: 'Закрепление', title: 'Что <em>отправится</em>?', lead: 'Выбрали «Ноутбук» и отметили согласие.', minutes: 2, lang: 'html', file: 'index.html',
        code: '<select name="device">\n  <option value="phone">Телефон</option>\n  <option value="laptop">Ноутбук</option>\n</select>\n<input type="checkbox" name="agree">\n<input type="text" value="Айгуль">', question: 'Что получит сервер?', choices: ['device=laptop и agree=on', 'device=Ноутбук, agree=on и Айгуль', 'device=laptop, agree=on и name=Айгуль', 'Ничего'], correct: 0,
        explain: 'Из select — value, отмеченный checkbox — on. Поле «Айгуль» без name не отправится.', notes: '' },
      { self: "Проверьте себя: клик по слову «Телефон» не ставит курсор в поле. С чем связывает подпись атрибут `for`?", type: 'quiz', tag: 'что не так', section: 'Закрепление', title: 'Что <em>не так</em>?', lead: 'Клик по слову «Телефон» не ставит курсор в поле.', minutes: 2, lang: 'html', file: 'index.html',
        code: '<label for="phone">Телефон</label>\n<input type="tel" name="phone">', question: 'Почему?', choices: ['У поля нет id="phone" — for ссылается в никуда', 'Нужен type="text"', 'label должен быть после input', 'Нужен required'], correct: 0,
        explain: 'for связывает подпись с полем по id. name — для сервера, id — для label.', notes: 'Частая путаница: name и id. Нужны оба, часто с одинаковым значением.' },
      { self: "Закрепление: для каждого вида данных решите, какое поле нужно, и только потом откройте карточку.", type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Какой <em>type</em>?', lead: 'Какое поле нужно для таких данных?', minutes: 3, notes: '' },
      { self: "Шесть типичных ошибок с формами. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.\n\nСовет: в F12 → Network видно, какие данные ушли после нажатия «Отправить».", type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему форма <em>не работает</em>?', lead: 'Сначала группа объясняет причину. Потом открываем исправление.', minutes: 5, notes: 'Проверка формы в F12 → Network: нажмите «Отправить» — видно, какие данные ушли (action="#" отправит на ту же страницу).' },
      { self: "В классе эту практику делают вместе с преподавателем. Сделайте её сами.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code, а `index.html` — в браузере. Задание написано в комментариях в `index.html` и `style.css`, код пишите под каждым шагом.\n\nПосле каждого шага: Ctrl+S → F5 → сделайте то, что написано в строке «Проверьте:». Например, попробуйте отправить пустую форму. Не совпало — перечитайте шаг и слайды урока.", type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>форма записи</em>', lead: 'Шесть полей с подписями, проверка браузера и стили с фокусом.', minutes: 35, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
      { self: "Самостоятельная практика: форма входа — почта, пароль не короче 8 символов, галочка «Запомнить меня» и рамка фокуса. Перед шагом спросите себя: какой `type` нужен и как браузер проверит это поле?\n\nПосле каждого шага проверяйте результат по строке «Проверьте:».", type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>форма входа</em>', lead: 'Почта, пароль от 8 символов, «Запомнить меня» и фокус.', minutes: 15, notes: 'Подсказка: «какой type у пароля? как ограничить длину?».' },
      { self: "Словарь урока: как эти вещи называют по-английски — в документации, в инструментах разработчика и в работе.", type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { self: "Весь урок на одном экране. Если какая-то строка непонятна — вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).", type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { self: "Ловушки — на них чаще всего ломаются формы в домашке. Про каждую спросите себя: «почему так?». Если не можете объяснить — вернитесь к слайду с этой темой.", type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи ломают формы в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { self: "Урок пройден. Осталось два шага: пройдите тест урока — так преподаватель увидит, что тема закрыта, — и сделайте домашнее задание. Это финал блока HTML&CSS, дальше — три урока Git.", type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание — финал блока HTML&CSS: форма записи в барбершоп. Дальше три урока Git. Напомните про тест урока в ml-quiz.' },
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
      ['Выпадающий список', 'select', '«селект»', '<select>'],
      ['Вариант', 'option', '«опшн»', 'value="laptop"'],
      ['Многострочное поле', 'textarea', '«текстэриа»', 'rows="3"'],
      ['Переключатель', 'radio button', '«радио»', 'name="pay"'],
      ['Флажок', 'checkbox', '«чекбокс»', 'agree=on'],
      ['Проверка', 'validation', '«валидация»', 'email без @'],
      ['В фокусе', ':focus', '«фокус»', 'input:focus'],
    ],

    summary: [
      ['Форма', 'form', ['`<form action="…">` — всё внутри отправится.', 'Кнопка — `button type="submit"`.', 'Ссылка форму не отправляет.']],
      ['Поле', 'input · name', ['`name` — ключ для сервера.', 'Без name значение не уходит.', '`id` — для label.']],
      ['Подпись', 'label', ['`<label for="id">` — связь с полем.', 'Клик по подписи — курсор в поле.', 'placeholder подпись не заменяет.']],
      ['Типы', 'type', ['email, tel, password, number, date.', 'Своя клавиатура и проверка.', '`required`, `minlength` — правила.']],
      ['Выбор', 'select · radio · checkbox', ['select уходит value варианта.', 'radio — один name на группу.', 'checkbox отмечен — `on`.']],
      ['Стили формы', 'states', ['Поля `width: 100%`, `font: inherit`.', '`:focus` — своя рамка вместо outline.', '`:invalid`, `:hover` — состояния.']],
    ],
    exceptions: [
      'Поле без name не отправляется.',
      'label for работает только с id поля, не с name.',
      'У radio одной группы — один name и разные value.',
      'Из select уходит value, а не текст варианта.',
      'Отмеченный checkbox без value отправляет «on».',
      'placeholder — пример, а не подпись: он исчезает.',
      'Ссылка не отправляет форму — нужна button type="submit".',
      'Проверку браузера можно обойти — сервер проверяет сам.',
      'outline: none без своей рамки фокуса — плохо для клавиатуры.',
      'Поля не наследуют шрифт страницы — `font: inherit`.',
    ],
  };
})();
