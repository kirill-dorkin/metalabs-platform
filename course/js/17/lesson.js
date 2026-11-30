/* JavaScript #17. Формы и ввод пользователя. Стандарт 2 (как js/22): цели, пример из жизни, «Как думаете», пропуски — после решения форму на слайде можно заполнять и отправлять. */
(() => {
  const FORM_CSS = 'h1{margin:0 0 12px;font-size:26px}form{display:grid;gap:10px;max-width:420px}label{font:600 14px Inter;color:#555}input,select{font:500 16px Inter;padding:9px 12px;border:2px solid #d9d7cf;border-radius:10px}input.error{border-color:#c8364a;background:#fff3f4}.err{min-height:16px;color:#c8364a;font:600 13px Inter}button{border:0;border-radius:10px;padding:11px;background:#1d1f24;color:#fff;font:700 16px Inter;cursor:pointer}button:disabled{background:#c9c6bd}#result{font:700 18px Inter;color:#3f8a12}.row{display:flex;gap:8px;align-items:center}';
  // форма записи — та же, что в практике «Вместе» (без списка курсов: его на слайдах не нажимаем)
  const FORM = '<h1>Запись на пробный урок</h1>\n<form id="signup">\n  <label>Имя <input id="name"></label>\n  <label>Возраст <input id="age" type="number"></label>\n  <label class="row"><input id="agree" type="checkbox"> Согласен с правилами</label>\n  <button>Записаться</button>\n  <span class="err" id="nameError"></span>\n</form>\n<p id="result"></p>';
  const PASS = '<h1>Новый аккаунт</h1>\n<form>\n  <label>Пароль, от 8 символов <input id="pass"></label>\n  <button id="go" disabled>Создать аккаунт</button>\n</form>';
  // на слайде окно страницы невысокое: форма в одну-две строки, поля узкие
  const TRY_CSS = FORM_CSS + 'body{margin:0;padding:10px 16px;font:15px/1.4 Inter,Arial,sans-serif;color:#1d1f24;background:#f6f6f1}h1{font-size:20px;margin:0 0 8px}form{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;max-width:none;background:#fff;padding:10px 14px;border-radius:12px;border:1px solid #e2e2da}label{display:flex;align-items:center;gap:6px;color:#555;font-size:14px}input{width:130px;padding:6px 10px}input[type=checkbox]{width:auto}button{padding:8px 14px}.err{min-height:0}#result{margin:8px 0 0}';
  const run = (answer, page = FORM) => page + '<script>' + answer + '<\/script>';

  window.LESSON = {
    track: 'js', n: 17, title: 'Формы и ввод пользователя', standard: 2,
    methods: ['preventDefault', 'reset', 'trim', 'checked', 'includes', 'startsWith', 'submit', 'disabled'],
    materials: {
      joint: { title: 'Практика: запись на пробный урок', files: ['script.js', 'index.html', 'style.css'] },
      solo: { title: 'Дополнительно: обратная связь', files: ['script.js', 'index.html', 'style.css'] },
      homework: { title: 'Домашнее задание: форма заказа с проверкой', files: ['script.js', 'index.html', 'style.css'] },
    },
    platform: {
      homework: `«Форма заказа с проверкой»

Форма доставки уже свёрстана. Нужно отправлять её без перезагрузки страницы, читать все поля и проверять ввод: имя, телефон в формате +996, количество, адрес для курьера. Ошибки — понятным текстом под полем.

Как делать:
1. Скачайте homework.zip и распакуйте.
2. Откройте папку в VS Code, а index.html — в браузере. Консоль: F12 → Console.
3. HTML и CSS не трогаем. Весь код — в script.js, под каждым шагом ТЗ.
4. После каждого шага: Ctrl+S → F5 → выполните «Действие» и сверьте консоль с «Проверкой».

Что нужно сделать (9 шагов):
• событие submit и preventDefault;
• чтение полей: value, checked, выбранный radio и select;
• проверки в начале обработчика с ранним return;
• текст ошибки под полем и класс error;
• итог заказа на странице.

В конце файла письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Формы<br><span>и ввод</span>',
      sub: 'Регистрация, заказ, отзыв — всё это формы. Сегодня забираем то, что ввёл человек, без перезагрузки страницы и проверяем, прежде чем принять.',
      goals: [
        ['Отправить форму без перезагрузки страницы', 'submit', "В обработчике `submit` первой строкой `event.preventDefault()`"],
        ['Прочитать текст, число и галочку из формы', 'fields', "`value` всегда строка: для числа нужен `Number()`"],
        ['Показать ошибку рядом с полем', 'check', "Неверный ввод: показать ошибку у поля и выйти через `return`"],
        ['Проверять ввод на лету', 'live', "Событие `input` на поле проверяет ввод на каждой букве"],
      ],
    },
    end: {
      next: 'создание элементов — будем добавлять на страницу новые карточки и пункты списка из данных.',
    },

    dom: {
      reload: {
        html: '<form>\n  <input placeholder="Имя">\n  <button>Отправить</button>\n</form>\n<p id="log">Лог: —</p>', css: FORM_CSS,
        code: 'const form = document.querySelector("form");\n\nform.addEventListener("submit", (event) => {\n  console.log("Отправка!");\n});\n\n// ↓ исправление\nform.addEventListener("submit", (event) => {\n  event.preventDefault();\n  console.log("Отправка без перезагрузки");\n});',
        steps: [
          { line: 3, sel: 'form', logs: [], label: 'Слушаем `submit` на ФОРМЕ, а не click на кнопке: так сработает и Enter в поле.', term: 'submit — отправка формы' },
          { line: 4, sel: 'button', logs: [['Отправка!', 'string']], label: 'Нажали «Отправить» — обработчик сработал…' },
          { line: 4, sel: 'form', logs: [], label: '…и браузер тут же ПЕРЕЗАГРУЗИЛ страницу: так формы работают по умолчанию. Консоль очистилась, данные пропали.', term: 'default behavior — поведение по умолчанию' },
          { line: 9, sel: 'form', logs: [], label: '`event.preventDefault()` — «не делай то, что делаешь по умолчанию». Перезагрузки не будет.', term: 'preventDefault — отменить действие' },
          { line: 10, sel: 'button', logs: [['Отправка без перезагрузки', 'string']], label: 'Теперь страница на месте, а мы сами решаем, что делать с данными.' },
        ],
      },
    },

    guess: {
      // угадываем ДО объяснения: у каждой карточки свой вопрос и «почему»; код — не длиннее 4 строк
      submit: {
        prompt: 'что будет?', cols: 2,
        items: [
          ['form.addEventListener("submit", () => {\n  console.log("Отправка");\n});\n// нажали «Записаться»', 'мелькнёт и пропадёт', 'error', 'Что увидим в консоли?', 'Форма по умолчанию перезагружает страницу — консоль очищается.'],
          ['form.addEventListener("submit", (event) => {\n  event.preventDefault();\n  console.log("Отправка");\n});', 'Отправка — и останется', 'string', 'А так?', '`preventDefault()` отменяет перезагрузку.'],
          ['// курсор в поле имени формы\n// нажали Enter', 'форма отправится', 'boolean', 'Что будет?', 'Enter в поле тоже отправляет форму — поэтому слушаем форму, а не кнопку.'],
          ['button.addEventListener("click", send);\n// нажали Enter в поле', 'send не вызовется', 'error', 'Что будет?', '"click" ловит только клик по кнопке. "submit" ловит и клик, и Enter.'],
        ],
      },
      fields: {
        prompt: 'что выведется?', cols: 2,
        items: [
          ['// type="number", ввели 15\nconsole.log(ageInput.value);', '"15" — строка', 'string', 'Что выведется?', '`value` — всегда строка, даже у числового поля.'],
          ['// ввели «  Айдай  »\nconsole.log(nameInput.value.trim());', '"Айдай"', 'string', 'Что выведется?', '`trim()` убирает пробелы по краям (урок 8).'],
          ['// галочка отмечена\nconsole.log(agree.checked);', 'true', 'boolean', 'Что выведется?', '`checked` — отмечено или нет: `true` / `false`.'],
          ['// поле не заполнили\nconsole.log(nameInput.value);', '"" — пустая строка', 'string', 'Что выведется?', 'Пустое поле — пустая строка, а не `null` и не `undefined`.'],
        ],
      },
      check: {
        prompt: 'что выведется?', cols: 2,
        items: [
          ['// name = ""\nif (name === "") return;\nconsole.log("Сохранено");', 'ничего', 'string', 'Что выведется?', '`return` — выйти из обработчика. Дальше код не идёт.'],
          ['// name = ""\nif (name === "") console.log("Введите имя");\nconsole.log("Сохранено");', 'Введите имя и Сохранено', 'error', 'Что выведется?', 'Без `return` код идёт дальше — пустое имя сохранится.'],
          ['// ввели три пробела\nconsole.log("   " === "");', 'false', 'boolean', 'Поле пустое?', 'Три пробела — не пустая строка. Сначала `trim()`.'],
          ['const email = "aidai@mail.kg";\nconsole.log(email.includes("@"));', 'true', 'boolean', 'Похоже на почту?', '`includes` — есть ли кусок в строке. Простая проверка почты.'],
        ],
      },
      live: {
        prompt: 'что станет?', cols: 2,
        items: [
          ['pass.addEventListener("input", () => {\n  console.log(pass.value.length);\n});\n// напечатали: abc', '1, 2, 3', 'number', 'Что выведется?', '"input" — на каждую букву: длина растёт.'],
          ['// в поле 5 символов\ngo.disabled = pass.value.length < 8;', 'кнопка выключена', 'boolean', 'Что с кнопкой?', '5 < 8 → `true` → `disabled = true`: нажать нельзя.'],
          ['nameInput.classList.remove("error");\nnameError.textContent = "";', 'рамка и текст ошибки пропали', 'element', 'Что станет на странице?', 'Так убирают ошибку, как только человек начал исправлять.'],
          ['form.reset();', 'поля — как в начале', 'element', 'Что станет с формой?', '`reset()` возвращает все поля к значениям из HTML.'],
        ],
      },
    },

    // «Без кода» (шаблон движка scene, docs/STANDARD.md §2.6.2): переведён со своего вида 27.11
    scene: { main: { steps: [{ art: 'form', title: 'БЛАНК', rows: [['Имя', 'Айдай'], ['Сумма', '500']], label: 'Бланк в банке', say: 'Кассир не отправляет бланк дальше сразу. Сначала берёт себе и читает каждое поле.' }, { art: 'form', title: 'БЛАНК', rows: [['Имя', ''], ['Сумма', '500']], edit: 1, label: 'Вернули с пометкой', say: 'Поле имени пустое: бланк возвращают с пометкой у этого поля. Дальше он не идёт.' }, { art: 'editor', label: 'JavaScript', ok: true, lines: ['event.preventDefault();', 'if (name === "") return;'], bad: [2, 17, 23], tip: 'не принимаем', say: 'Форма так же: останавливаем отправку, читаем поля, проверяем и только потом принимаем.' }], sum: 'Форму сначала останавливают и проверяют, потом принимают.', term: 'validation — проверка ввода' } },

    slides: [
      { self: "Тема урока — формы: регистрация, заказ, отзыв. Сегодня забираем то, что ввёл человек, без перезагрузки страницы и проверяем, прежде чем принять.\n\nНа обложке — что вы сможете после урока. В конце вернётесь к этому списку и проверите себя.", type: 'cover', section: 'Начало', minutes: 1, notes: 'Формы — главный способ получить данные от человека. Прочитайте 4 пункта «вы сможете».' },
      { self: "Разминка по уроку 16: `save` без скобок — функцию отдали слушателю, браузер вызовет её при каждом клике.", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>события</em>', lead: 'Урок 16: функция без скобок.', minutes: 2,
        code: 'const btn = document.querySelector("button");\nfunction save() {\n  console.log("Сохранено");\n}\nbtn.addEventListener("click", save);', question: 'Когда выведется «Сохранено»?', choices: ['Сразу при загрузке', 'При каждом клике', 'Никогда', 'Один раз при первом клике'], correct: 1,
        explain: '`save` без скобок — отдали функцию, браузер вызовет её при каждом клике. Сегодня так же — только событие «отправили форму».', notes: 'Голосование с устройств (кнопка на слайде).' },
      { self: "Разминка по типам: строка плюс число склеивается, `Number()` делает из строки число.\n\nСегодня это главная ловушка: всё, что человек ввёл в поле, — строка.", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>строку и число</em>', lead: 'Сегодня всё, что ввели в поле, — текст.', minutes: 2,
        code: 'const age = "15";\nconsole.log(age + 1, Number(age) + 1);', question: 'Что выведется?', choices: ['151 16', '16 16', '151 151', 'NaN 16'], correct: 0,
        explain: '`"15" + 1` — склейка `"151"`. `Number("15") + 1` — 16. Возраст из поля формы — тоже строка.', notes: 'Если много «16 16» — это и есть сегодняшняя ловушка с полем возраста.' },

      // ── без кода
      { self: "Прежде чем писать код — как принимают бланк в банке. Кассир не отправляет его дальше сразу: сначала читает каждое поле. Пустое — возвращает с пометкой у этого поля.\n\nС формой так же: останавливаем отправку, читаем поля, проверяем — и только потом принимаем.\n\nЛистайте шаги кнопкой «Следующий шаг».", type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Форма: <em>бланк в банке</em>', lead: 'Сначала прочитать и проверить — потом принять.', minutes: 2, notes: 'Без кода. Спросите: «что делает кассир, если в бланке пусто?» — возвращает с пометкой у поля, дальше бланк не идёт.' },

      // ── тема 1: submit и preventDefault
      { self: "Это новое — его ещё не объясняли. Подумайте, что будет, и только потом откройте карточку — под ответом будет объяснение. Ошибиться не страшно: когда сначала думаешь сам, объяснение запоминается лучше.", type: 'guess', demo: 'submit', tag: 'как думаете', section: 'Отправка', title: 'Что будет <em>при отправке</em>?', lead: 'Новое: событие submit у формы.', minutes: 2, notes: 'Главное — первая карточка: без preventDefault страница перезагружается.' },
      { id: 'submit', focus: [[3, 3], [4, 4], [8, 8]], self: "Нажали кнопку в форме или Enter в поле — форма отправляется: срабатывает событие `\"submit\"`. Слушаем его на ФОРМЕ, а не клик на кнопке.\n\nПо умолчанию браузер после отправки перезагружает страницу: консоль очищается, введённое пропадает. `event.preventDefault()` — «не делай то, что делаешь по умолчанию». Пишем первой строкой.", type: 'theory', tag: 'тема 1 из 4', section: 'Отправка', title: 'submit — <em>без перезагрузки</em>', lead: 'Как кассир, который сначала берёт бланк себе.', minutes: 3,
        code: 'const form = document.querySelector("#signup");\n\nform.addEventListener("submit", (event) => {\n  event.preventDefault();\n  console.log("Отправка без перезагрузки");\n});\n\n// submit — и клик по кнопке, и Enter в поле',
        items: [['Как читать', '`form.addEventListener("submit", …)` — «когда форму отправят — выполни функцию».', 'submit event — событие отправки'], ['preventDefault()', 'Отменяет перезагрузку страницы. Первой строкой обработчика.', 'default behavior — поведение по умолчанию'], ['Кнопка и Enter', 'Кнопка внутри формы и Enter в поле — оба вызывают submit.', 'button type — тип кнопки']],
        notes: 'Раньше формы отправляли данные на сервер, и страница перезагружалась. Сейчас JS забирает данные сам.' },
      { optional: true, self: "Слева код, справа — живая страница. Нажимайте «Дальше» и до нажатия угадывайте: что станет с консолью?", type: 'dom', demo: 'reload', tag: 'по шагам', section: 'Отправка', title: 'Почему страница <em>перезагрузилась</em>', lead: 'Самая частая проблема с формами — и её решение.', minutes: 3, notes: 'Покажите вживую в F12: без preventDefault лог мелькает и исчезает.' },
      { self: "Откройте VS Code и напишите сами. Под данными — форма. Справа: что сделать и заготовка, где вместо ___ впишите своё. Нажмите «Показать решение» — и нажмите «Записаться» прямо на слайде.", type: 'try', tag: 'заполните пропуски', section: 'Отправка', title: 'Записаться <em>без перезагрузки</em>', lead: 'Какое событие и какой метод вписать?', minutes: 2, lang: 'js', file: 'script.js', zoom: 1.25,
        code: [['index.html', '<form id="signup">\n  <input id="name">\n  <button>Записаться</button>\n</form>\n<p id="result"></p>']], task: 'Слушайте отправку формы, отмените перезагрузку, напишите в `#result` «Заявка отправлена» и выведите «Отправка без перезагрузки».',
        how: 'const form = document.querySelector("#signup");\nform.addEventListener("___", (event) => {\n  event.___();\n  document.querySelector("#result").textContent = "Заявка отправлена";\n  console.log("Отправка без перезагрузки");\n});', answer: 'const form = document.querySelector("#signup");\nform.addEventListener("submit", (event) => {\n  event.preventDefault();\n  document.querySelector("#result").textContent = "Заявка отправлена";\n  console.log("Отправка без перезагрузки");\n});', expect: ['Отправка без перезагрузки'], act: [['submit', '#signup']],
        page: FORM, pageOpen: run('document.querySelector("#signup").addEventListener("submit", (event) => {\n  event.preventDefault();\n  document.querySelector("#result").textContent = "Заявка отправлена";\n});'), base: TRY_CSS,
        lines: [['"submit"', 'форму отправили: кнопкой или Enter.'], ['event.preventDefault()', 'страница не перезагрузится.'], ['#result', 'ответ — прямо на странице.']], notes: 'После решения нажмите «Записаться» на слайде: надпись появилась, страница на месте. Чтобы листать дальше, щёлкните мимо страницы.' },

      // ── тема 2: чтение полей
      { self: "Новое: как прочитать то, что человек ввёл. Подумайте, что выведется, и только потом откройте карточку.", type: 'guess', demo: 'fields', tag: 'как думаете', section: 'Чтение полей', title: 'Что <em>в поле</em>?', lead: 'Новое: value, trim() и checked.', minutes: 2, notes: 'Главное — первая карточка: у числового поля value — строка.' },
      { id: 'fields', focus: [[9, 9], [10, 10], [11, 11]], self: "Текст поля — `value`. Это ВСЕГДА строка, даже у `type=\"number\"`. Для расчётов — `Number()`.\n\nЛюди случайно ставят пробелы по краям: `trim()` их убирает (урок 8).\n\nГалочка — `checked`: `true` или `false`. Выпадающий список — `value` выбранного пункта.", type: 'theory', tag: 'тема 2 из 4', section: 'Чтение полей', title: 'Читаем <em>поля</em>', lead: 'Как кассир в банке: у каждого поля бланка свой вид.', minutes: 3,
        code: 'const form = document.querySelector("#signup");\nconst nameInput = document.querySelector("#name");\nconst ageInput = document.querySelector("#age");\nconst course = document.querySelector("#course");\nconst agree = document.querySelector("#agree");\n\nform.addEventListener("submit", (event) => {\n  event.preventDefault();\n  const name = nameInput.value.trim();   // текст без пробелов\n  const age = Number(ageInput.value);    // число\n  console.log(name, age, course.value, agree.checked);\n});',
        items: [['Как читать', '`nameInput.value.trim()` — «текст из поля имени без пробелов по краям».', 'value — значение поля'], ['Число из поля', '`value` — строка даже у `type="number"`. Нужно `Number()`.', 'type conversion — преобразование типа'], ['Галочка и список', '`agree.checked` — `true` / `false`. `course.value` — выбранный пункт.', 'checked — отмечено']],
        notes: 'Для radio селектор [name=pay]:checked — найдёт отмеченный в группе. В практике его нет, можно показать устно.' },
      { optional: true, self: "Проверьте себя: поле `type=\"number\"`, человек ввёл 15.", type: 'quiz', vote: true, tag: 'проверка', section: 'Чтение полей', title: 'Число из <em>поля</em>', lead: 'Поле type="number", ввели 15.', minutes: 1,
        code: 'const ageInput = document.querySelector("#age");\n// ввели 15\nconst age = ageInput.value;\nconsole.log(age + 1);', question: 'Что выведется?', choices: ['16', '151', 'NaN', 'Ошибка'], correct: 1,
        explain: '`value` — всегда строка, даже у числового поля. `"15" + 1` → `"151"`. Нужно `Number(ageInput.value)`.', notes: 'Голосование. Многие выбирают 16: поле ведь числовое. Скажите: value всегда строка, у любого поля. Перед сложением Number(ageInput.value).' },
      { self: "Откройте VS Code и напишите сами. Нажмите «Показать решение», впишите на слайде имя и возраст, отметьте галочку и нажмите «Записаться».", type: 'try', tag: 'заполните пропуски', section: 'Чтение полей', title: 'Читаем <em>заявку</em>', lead: 'Какой метод, какая функция и какое свойство?', minutes: 3, lang: 'js', file: 'script.js', zoom: 1.25,
        code: [['index.html', '<input id="name">\n<input id="age" type="number">\n<input id="agree" type="checkbox">\n<p id="result"></p>']], task: 'При отправке прочитайте имя без пробелов, возраст числом и галочку. Напишите в `#result` имя и возраст, выведите имя, возраст через год и галочку. Проверка — для «  Айдай  », 15 и отмеченной галочки.',
        how: 'const form = document.querySelector("#signup");\nform.addEventListener("submit", (event) => {\n  event.preventDefault();\n  const name = document.querySelector("#name").value.___();\n  const age = ___(document.querySelector("#age").value);\n  const agree = document.querySelector("#agree").___;\n  document.querySelector("#result").textContent = name + ", " + age + " лет";\n  console.log(name, age + 1, agree);\n});',
        answer: 'const form = document.querySelector("#signup");\nform.addEventListener("submit", (event) => {\n  event.preventDefault();\n  const name = document.querySelector("#name").value.trim();\n  const age = Number(document.querySelector("#age").value);\n  const agree = document.querySelector("#agree").checked;\n  document.querySelector("#result").textContent = name + ", " + age + " лет";\n  console.log(name, age + 1, agree);\n});', expect: ['Айдай 16 true'], act: [['input', '#name', '  Айдай  '], ['input', '#age', '15'], ['check', '#agree'], ['submit', '#signup']],
        page: FORM, pageOpen: run('document.querySelector("#signup").addEventListener("submit", (event) => {\n  event.preventDefault();\n  const name = document.querySelector("#name").value.trim();\n  const age = Number(document.querySelector("#age").value);\n  document.querySelector("#result").textContent = name + ", " + age + " лет";\n});'), base: TRY_CSS,
        lines: [['.value.trim()', '«  Айдай  » → «Айдай».'], ['Number(…)', '«15» → 15, поэтому age + 1 = 16.'], ['.checked', 'галочка: true или false.']], notes: 'Спросите: «что выведет age + 1 без Number?» → 151.' },

      // ── тема 3: проверка
      { self: "Новое: проверка того, что ввёл человек. Подумайте, что выведется, и только потом откройте карточку.", type: 'guess', demo: 'check', tag: 'как думаете', section: 'Валидация', title: 'Пропустит <em>или нет</em>?', lead: 'Новое: проверка ввода и return.', minutes: 2, notes: 'Вторая карточка — главная ошибка: показали ошибку, но забыли return.' },
      { id: 'check', focus: [[8, 8], [9, 10], [11, 11]], self: "Человеку не доверяем: поле могут оставить пустым или вписать ерунду. Проверки ставим В НАЧАЛЕ обработчика — как охранные условия из урока 6.\n\nНашли ошибку — пишем понятный текст под полем, подсвечиваем поле классом `error` и выходим через `return`. Без `return` код пойдёт дальше и примет неверные данные.\n\nДля проверок пригодятся методы строк: `includes`, `startsWith`, `length`.", type: 'theory', tag: 'тема 3 из 4', section: 'Валидация', title: 'Проверяем <em>ввод</em>', lead: 'Как бланк, который вернули с пометкой у поля.', minutes: 3,
        code: 'const form = document.querySelector("#signup");\nconst nameInput = document.querySelector("#name");\nconst nameError = document.querySelector("#nameError");\n\nform.addEventListener("submit", (event) => {\n  event.preventDefault();\n  const name = nameInput.value.trim();\n  if (name === "") {\n    nameError.textContent = "Введите имя";\n    nameInput.classList.add("error");\n    return;\n  }\n  console.log("Записали:", name);\n});',
        items: [['Как читать', '`if (name === "") { … return; }` — «имя пустое — сообщи и остановись».', 'guard clause — охранное условие'], ['Ошибка у поля', 'Текст под полем и красная рамка через класс `error`.', 'inline error — ошибка у поля'], ['return — стоп', 'Выходим из обработчика: неверные данные дальше не идут.', 'validation — проверка ввода']],
        notes: 'Проверка в браузере — для удобства человека. Сервер всё равно проверяет заново (это будет в бэкенде).' },
      { self: "Откройте VS Code и напишите сами. Нажмите «Показать решение» и на слайде нажмите «Записаться» с пустым именем, потом впишите имя и нажмите снова.", type: 'try', tag: 'заполните пропуски', section: 'Валидация', title: 'Пустое имя <em>не пройдёт</em>', lead: 'С чем сравнить, какой метод классов и что поставить в конце?', minutes: 3, lang: 'js', file: 'script.js', zoom: 1.25,
        code: [['index.html', '<input id="name">\n<span class="err" id="nameError"></span>\n<button>Записаться</button>']], task: 'Пустое имя — текст «Введите имя» в `#nameError`, красная рамка у поля, вывести «Ошибка: имя» и остановиться. Иначе — вывести «Записали:» и имя.',
        how: 'const form = document.querySelector("#signup");\nconst nameInput = document.querySelector("#name");\nconst nameError = document.querySelector("#nameError");\nform.addEventListener("submit", (event) => {\n  event.preventDefault();\n  const name = nameInput.value.trim();\n  if (name === ___) {\n    nameError.textContent = "Введите имя";\n    nameInput.classList.___("error");\n    console.log("Ошибка: имя");\n    ___;\n  }\n  console.log("Записали:", name);\n});',
        answer: 'const form = document.querySelector("#signup");\nconst nameInput = document.querySelector("#name");\nconst nameError = document.querySelector("#nameError");\nform.addEventListener("submit", (event) => {\n  event.preventDefault();\n  const name = nameInput.value.trim();\n  if (name === "") {\n    nameError.textContent = "Введите имя";\n    nameInput.classList.add("error");\n    console.log("Ошибка: имя");\n    return;\n  }\n  console.log("Записали:", name);\n});', expect: ['Ошибка: имя', 'Записали: Айдай'], act: [['submit', '#signup'], ['input', '#name', 'Айдай'], ['submit', '#signup']],
        page: FORM, pageOpen: run('const nameInput = document.querySelector("#name");\ndocument.querySelector("#signup").addEventListener("submit", (event) => {\n  event.preventDefault();\n  const name = nameInput.value.trim();\n  if (name === "") {\n    document.querySelector("#nameError").textContent = "Введите имя";\n    nameInput.classList.add("error");\n    return;\n  }\n  document.querySelector("#result").textContent = "Записали: " + name;\n});'), base: TRY_CSS,
        lines: [['name === ""', 'после trim() — пустое ли имя.'], ['classList.add("error")', 'красная рамка у поля.'], ['return', 'стоп: «Записали» не выведется.']], notes: 'Спросите: «что будет без return?» → выведется и «Ошибка», и «Записали:» с пустым именем.' },

      // ── тема 4: на лету и reset
      { self: "Новое: проверка, пока человек печатает, и очистка формы. Подумайте, что станет, и только потом откройте карточку.", type: 'guess', demo: 'live', tag: 'как думаете', section: 'На лету', title: 'Пока <em>печатают</em>', lead: 'Новое: "input", disabled и reset().', minutes: 2, notes: 'Вторая карточка: disabled = длина < 8 — сравнение даёт true / false.' },
      { id: 'live', focus: [[5, 6], [7, 8], [13, 13]], self: "Событие `\"input\"` (урок 16) срабатывает на каждую букву. Так проверяют на лету: человек начал исправлять — ошибка пропадает сразу, а не после следующей отправки.\n\nКнопку можно выключить, пока данные не готовы: `go.disabled = true`.\n\nПосле успешной отправки форму очищают: `form.reset()` возвращает все поля к значениям из HTML.", type: 'theory', tag: 'тема 4 из 4', section: 'На лету', title: 'Проверка <em>на лету</em> и reset', lead: 'Как кассир, который подсказывает, пока вы пишете.', minutes: 3,
        code: 'const nameInput = document.querySelector("#name");\nconst nameError = document.querySelector("#nameError");\nconst form = document.querySelector("#signup");\n\nnameInput.addEventListener("input", () => {\n  if (nameInput.value.trim() !== "") {\n    nameInput.classList.remove("error");\n    nameError.textContent = "";\n  }\n});\n\n// после успешной записи\nform.reset();',
        items: [['Как читать', '`"input"` на поле — «на каждую букву проверь заново».', 'live validation — проверка на лету'], ['Ошибка уходит', 'Убрали класс `error` и текст — рамка снова обычная.', 'inline error — ошибка у поля'], ['reset()', 'Метод формы: все поля — как в начале.', 'reset — сброс формы']],
        notes: 'reset() возвращает значения из HTML (value="…"), а не просто очищает.' },
      { self: "Откройте VS Code и напишите сами. Нажмите «Показать решение» и печатайте пароль на слайде: кнопка включится от 8 символов.", type: 'try', tag: 'заполните пропуски', section: 'На лету', title: 'Пароль <em>на лету</em>', lead: 'Какое событие и какое свойство кнопки?', minutes: 3, lang: 'js', file: 'script.js', zoom: 1.3,
        code: [['index.html', '<input id="pass">\n<button id="go" disabled>Создать аккаунт</button>']], task: 'На каждую букву пароля: кнопка выключена, пока символов меньше 8. Выводите длину и выключена ли кнопка. Проверка — после «qwerty» и «qwerty123».',
        how: 'const pass = document.querySelector("#pass");\nconst go = document.querySelector("#go");\npass.addEventListener("___", () => {\n  go.___ = pass.value.length < 8;\n  console.log(pass.value.length, go.disabled);\n});',
        answer: 'const pass = document.querySelector("#pass");\nconst go = document.querySelector("#go");\npass.addEventListener("input", () => {\n  go.disabled = pass.value.length < 8;\n  console.log(pass.value.length, go.disabled);\n});', expect: ['6 true', '9 false'], act: [['input', '#pass', 'qwerty'], ['input', '#pass', 'qwerty123']],
        page: PASS, pageOpen: run('const pass = document.querySelector("#pass");\nconst go = document.querySelector("#go");\npass.addEventListener("input", () => {\n  go.disabled = pass.value.length < 8;\n});', PASS), base: TRY_CSS,
        lines: [['"input"', 'на каждую букву.'], ['pass.value.length < 8', 'короткий — true.'], ['go.disabled = …', 'true — кнопка выключена, false — включена.']], notes: 'После решения щёлкните в поле на слайде и печатайте: на 8-й букве кнопка станет тёмной.' },

      { id: 'debug', self: "Шесть типичных ошибок с формами. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.", type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему форма <em>ведёт себя странно</em>?', lead: 'Сначала причина — словами. Потом исправление.', minutes: 4, notes: 'Требуйте называть причину словами.' },
      { type: 'type', tag: 'на время', section: 'Практика', title: 'Печатаем <em>код</em>', lead: 'Код из тем урока: наберите его сами и сравните с прошлым разом.', minutes: 5, self: "Нажмите на код и печатайте прямо по нему, пока идёт время. Ещё не набранное — бледное, набранное верно — ярким цветом, ошибка — красным. Раскладка — английская. Отступы в начале строк можно не ставить. Результат — знаков в минуту: в следующий раз сравните с собой.", notes: 'Выберите время на код (− и +) и нажмите «Старт» — у всех пойдёт время; самим печатать не нужно. Под кодом видно, кто сколько набрал. «Закончить» — остановить раньше, «Следующий код» — дальше. Цель — привычка печатать код быстро, а не соревнование: результат каждый видит только свой.' },
      { self: "В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code, а `index.html` — в браузере. Консоль: F12 → Console. HTML и CSS не трогаем — весь код в `script.js`. «Как:» — заготовка: вместо ___ впишите своё.\n\n«Действия» из ТЗ выполняйте по порядку, не обновляя страницу.", type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Запись <em>на пробный урок</em>', lead: 'Решите до шага: какое поле, какая проверка.', minutes: 24, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете. Действия из ТЗ — по порядку, не обновляя страницу. Сценарий — teacher/JOINT-GUIDE.md.' },
      { self: "Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены — нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока — так преподаватель увидит, что тема закрыта. Дальше — самостоятельная работа и домашнее задание.", type: 'end', section: 'Итог', minutes: 3, notes: 'Пусть каждый про себя ответит на 4 пункта. Потом тест урока. Домашка: форма заказа с проверкой.' },
      { self: "Весь урок на одном экране. Если какая-то строка непонятна — вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).", type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>', lead: 'Сфотографируйте или скачайте — она есть в архиве.', minutes: 1, notes: 'Не читайте — покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: "Дополнительное задание: форма обратной связи. Те же приёмы на другой форме. Перед каждым шагом спросите себя: какое поле проверяем? где показать ошибку?\n\nПодсказка «Как:» есть только в первых шагах — дальше пишите сами.", type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Обратная <em>связь</em>', lead: 'Почта, оценка, сообщение и счётчик символов.', minutes: 16, notes: 'Для тех, кто сделал практику урока раньше. Спрашивайте: «какое поле проверяем первым?», «где показать ошибку?».' },
    ],

    bugs: [
      { title: 'Страница мигает', problem: 'При отправке формы хотели увидеть «Отправка» в консоли, а страница перезагрузилась и лог исчез.', ask: 'Что форма делает по умолчанию?', task: 'При отправке формы — «Отправка» в консоли.', got: 'Страница перезагрузилась, лог исчез.', bad: 'const form = document.querySelector("form");\nform.addEventListener("submit", () => {\n  console.log("Отправка");\n});', good: 'const form = document.querySelector("form");\nform.addEventListener("submit", (event) => {\n  event.preventDefault();\n  console.log("Отправка");\n});', why: 'Форма по умолчанию перезагружает страницу. `preventDefault()` — первой строкой.' },
      { title: 'Enter не отправляет', problem: 'Форма должна отправляться и кнопкой, и клавишей Enter, а Enter в поле ничего не делает.', ask: 'Какое событие нужно слушать?', task: 'Форма отправляется и кнопкой, и клавишей Enter.', got: 'Enter в поле ничего не делает.', bad: 'const button = document.querySelector("button");\nbutton.addEventListener("click", () => {\n  console.log("Отправлено");\n});', good: 'const form = document.querySelector("form");\nform.addEventListener("submit", (event) => {\n  event.preventDefault();\n  console.log("Отправлено");\n});', why: '"submit" ловит и клик по кнопке, и Enter в поле. Слушаем форму.' },
      { title: 'Возраст склеился', problem: 'Хотели возраст через год — 16, а вывелось «151».', ask: 'Что лежит в value?', task: 'Ввели 15 — через год 16.', got: 'Вывелось «151».', bad: 'const ageInput = document.querySelector("#age");\nconst age = ageInput.value;\nconsole.log(age + 1);', good: 'const ageInput = document.querySelector("#age");\nconst age = Number(ageInput.value);\nconsole.log(age + 1);', why: '`value` — строка даже у `type="number"`.' },
      { title: 'Пробелы прошли', problem: 'Пустое имя принимать нельзя, а три пробела прошли как имя.', ask: 'Как убрать пробелы по краям?', task: 'Пустое имя не принимаем.', got: 'Три пробела принялись как имя.', bad: 'const nameInput = document.querySelector("#name");\nif (nameInput.value === "") {\n  console.log("Введите имя");\n}', good: 'const nameInput = document.querySelector("#name");\nif (nameInput.value.trim() === "") {\n  console.log("Введите имя");\n}', why: 'Три пробела — не пустая строка. `trim()` убирает пробелы по краям.' },
      { title: 'Согласие всегда есть', problem: 'Без галочки «согласен» дальше нельзя, а проверка проходит и без галочки.', ask: 'Какое свойство показывает, отмечена ли галочка?', task: 'Без галочки «согласен» дальше нельзя.', got: 'Проходит и без галочки.', bad: 'const agree = document.querySelector("#agree");\nif (agree.value) {\n  console.log("Согласен");\n}', good: 'const agree = document.querySelector("#agree");\nif (agree.checked) {\n  console.log("Согласен");\n}', why: 'У галочки `value` — всегда `"on"`. Отмечена ли — `checked`.' },
      { title: 'Пустое сохранилось', problem: 'Ошибку «Введите имя» показали, но пустое имя всё равно сохранилось.', ask: 'Чего не хватает после ошибки?', task: 'Пустое имя — ошибка и стоп.', got: 'Ошибку показали, но «Сохранено» тоже вывелось.', bad: 'const form = document.querySelector("form");\nconst nameInput = document.querySelector("#name");\nform.addEventListener("submit", (event) => {\n  event.preventDefault();\n  if (nameInput.value.trim() === "") {\n    console.log("Введите имя");\n  }\n  console.log("Сохранено");\n});', good: 'const form = document.querySelector("form");\nconst nameInput = document.querySelector("#name");\nform.addEventListener("submit", (event) => {\n  event.preventDefault();\n  if (nameInput.value.trim() === "") {\n    console.log("Введите имя");\n    return;\n  }\n  console.log("Сохранено");\n});', why: 'Без `return` код идёт дальше и сохраняет неверные данные.' },
    ],

    practice: {
      joint: {
        title: 'Запись на пробный урок', files: 'index.html · style.css · script.js', tip: 'Форма готова — пишем только <b>script.js</b>. «Действия» из ТЗ выполняйте по порядку, не обновляя страницу.',
        tasks: [
          ['Форма и поля', 'querySelector("#signup")', 'урок 14'],
          ['Отправка', 'preventDefault()', 'НОВОЕ'],
          ['Читаем поля', 'value, checked, trim', 'НОВОЕ'],
          ['Имя', 'if (name === "") return', 'урок 6: ранний return'],
          ['Возраст', 'age < 7 || age > 99', 'урок 4'],
          ['Согласие', '!agree.checked', 'НОВОЕ: checked'],
          ['Успех', 'result + form.reset()', 'НОВОЕ: reset'],
          ['Ошибка исчезает', '"input"', 'урок 16'],
        ],
      },
      solo: {
        title: 'Обратная связь', files: 'index.html · style.css · script.js', tip: 'Форма готова — пишем только <b>script.js</b>. «Действия» — по порядку.',
        tasks: [
          ['Форма', 'querySelector', 'поиск'],
          ['Отправка', 'preventDefault', 'submit'],
          ['Читаем', 'value, length', 'поля'],
          ['Email', 'includes("@")', 'проверка'],
          ['Сообщение', 'length < 10', 'проверка'],
          ['Счётчик', '"input"', 'на лету'],
          ['Низкая оценка', 'Number(select.value)', 'select'],
          ['Спасибо', 'reset()', 'сброс'],
        ],
      },
    },

    glossary: [
      ['Форма', 'form', '«форма»', '<form>'],
      ['Поле ввода', 'input', '«инпут»', '<input>'],
      ['Отправка формы', 'submit', '«сабмит»', '"submit"'],
      ['Отменить действие', 'preventDefault', '«превент дефолт»', 'e.preventDefault()'],
      ['Значение поля', 'value', '«вэлью»', 'input.value'],
      ['Отмечено', 'checked', '«чекед»', 'box.checked'],
      ['Выпадающий список', 'select', '«селект»', '<select>'],
      ['Переключатель', 'radio button', '«радио»', '[name=pay]:checked'],
      ['Обрезать пробелы', 'trim', '«трим»', '" a ".trim()'],
      ['Проверка ввода', 'validation', '«валидация»', 'if (!ok) return'],
      ['Сообщение об ошибке', 'error message', '«ошибка у поля»', 'nameErr.textContent'],
      ['Проверка на лету', 'live validation', '«лайв-валидация»', '"input"'],
      ['Сброс формы', 'reset', '«ресет»', 'form.reset()'],
      ['Поведение по умолчанию', 'default behavior', '«дефолтное поведение»', 'перезагрузка'],
    ],

    summary: [
      ['Отправка', 'submit', ['`form.addEventListener("submit", …)`.', 'Срабатывает и на кнопку, и на Enter.', 'Первая строка — `event.preventDefault()`.']],
      ['Текст и числа', 'value', ['`input.value` — всегда строка.', '`.trim()` — убрать пробелы.', 'Число — `Number(input.value)`.']],
      ['Галочки и списки', 'checked · select', ['`checkbox.checked` — `true` / `false`.', '`select.value` — выбранный вариант.', 'radio: `qs("[name=pay]:checked").value`.']],
      ['Проверка', 'validation', ['Проверки — в начале обработчика.', 'Ошибка → текст у поля + класс `error` + `return`.', '`includes`, `startsWith`, `length`.']],
      ['На лету', 'live', ['Событие `"input"` — на каждую букву.', 'Ошибка исчезает, когда всё верно.', '`button.disabled = !ok`.']],
      ['После успеха', 'reset', ['Показать результат на странице.', '`form.reset()` — очистить поля.', 'Сервер всё равно проверяет заново.']],
    ],
    exceptions: [
      'Без `preventDefault()` страница перезагрузится, данные и лог пропадут.',
      'Слушаем `submit` на форме, а не `click` на кнопке.',
      '`value` у `type="number"` — строка: `"15" + 1` → `"151"`.',
      '`"   "` — не пустая строка. Сначала `trim()`.',
      'У checkbox `value` всегда `"on"` — отмечено ли, смотрим `checked`.',
      'Нашли ошибку — `return`, иначе код пойдёт дальше.',
      '`<button>` внутри формы по умолчанию отправляет её.',
      'Пустое поле — это `""`, а не `null` и не `undefined`.',
      '`form.reset()` возвращает поля к значениям из HTML, а не просто очищает.',
      'Проверка в браузере — для удобства. Сервер обязан проверить ещё раз.',
    ],
  };
})();
