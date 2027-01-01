/* JavaScript #17. Формы и ввод пользователя. Стандарт 2 (как js/22): цели, пример из жизни, «Как думаете», пропуски — после решения форму на слайде можно заполнять и отправлять. */
(() => {
  const FORM_CSS = 'h1{margin:0 0 12px;font-size:26px}form{display:grid;gap:10px;max-width:420px}label{font:600 14px Inter;color:#555}input,select{font:500 16px Inter;padding:9px 12px;border:2px solid #d9d7cf;border-radius:10px}input.error{border-color:#c8364a;background:#fff3f4}.err{min-height:16px;color:#c8364a;font:600 13px Inter}button{border:0;border-radius:10px;padding:11px;background:#1d1f24;color:#fff;font:700 16px Inter;cursor:pointer}button:disabled{background:#c9c6bd}#result{font:700 18px Inter;color:#3f8a12}.row{display:flex;gap:8px;align-items:center}';
  // форма записи — та же, что в практике «Вместе» (без списка курсов: его на слайдах не нажимаем)
  const FORM = '<h1>Запись на пробный урок</h1>\n<form id="signup">\n  <label>Имя <input id="name"></label>\n  <label>Возраст <input id="age" type="number"></label>\n  <label class="row"><input id="agree" type="checkbox"> Согласен с правилами</label>\n  <button>Записаться</button>\n  <span class="err" id="nameError"></span>\n</form>\n<p id="result"></p>';
  const PASS = '<h1>Новый аккаунт</h1>\n<form>\n  <label>Пароль, от 8 символов <input id="pass"></label>\n  <button id="go" disabled>Создать аккаунт</button>\n</form>';
  // заказ с телефоном — как в домашнем задании (там же проверка «+996»)
  const PHONE = '<h1>Заказ пиццы</h1>\n<form id="order">\n  <label>Телефон <input id="phone" placeholder="+996…"></label>\n  <button>Заказать</button>\n  <span class="err" id="phoneError"></span>\n</form>\n<p id="result"></p>';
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

Форма доставки пиццы уже свёрстана. Сделайте так, чтобы она работала: не перезагружала страницу, проверяла телефон, количество и адрес, показывала понятные ошибки и считала сумму заказа.

Как делать:
1. Скачайте homework.zip и распакуйте.
2. Откройте папку в VS Code, а index.html в браузере. Консоль: F12 → Console.
3. HTML и CSS не трогаем, но смотрим в них id и value. Весь код в script.js, под каждым шагом.
4. После каждого шага: Ctrl+S → F5 → сделайте «Действия» по порядку и сверьте консоль с «Проверкой».

Что нужно сделать (7 шагов):
• найти форму;
• проверять телефон, пока человек печатает: функция и событие input;
• остановить отправку, найти выбранную оплату и показать ошибку, если её нет;
• проверить телефон, количество и адрес для курьера, при ошибке выйти через return;
• посчитать сумму, показать её на странице и очистить форму.

Заготовок «Как» в этом задании нет: код пишете сами. После шага 7 письменно ответьте на 3 вопроса. В конце файла бонус по желанию: выключать поле адреса при самовывозе.
Если что-то забыли: презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Формы<br><span>и ввод</span>',
      sub: 'Регистрация, заказ, отзыв: всё это формы. Сегодня забираем то, что ввёл человек, без перезагрузки страницы и проверяем ввод, прежде чем принять.',
      goals: [
        ['Отправить форму без перезагрузки страницы', 'submit', "В обработчике `submit` первой строкой `event.preventDefault()`"],
        ['Прочитать текст и число из поля', 'fields', "`value` всегда строка: для числа нужен `Number()`"],
        ['Узнать, что выбрали в галочке, списке и переключателе', 'choice', "У галочки читают `checked`, у списка и переключателя `value`"],
        ['Показать ошибку рядом с полем', 'check', "Неверный ввод: ошибка у поля и выход через `return`"],
        ['Проверять ввод на лету', 'live', "Событие `input` проверяет поле на каждой букве"],
      ],
    },
    end: {
      next: 'создание элементов, то есть новые карточки и пункты списка на странице из данных.',
    },

    dom: {
      reload: {
        html: '<form>\n  <input placeholder="Имя">\n  <button>Отправить</button>\n</form>\n<p id="log">Лог: пусто</p>', css: FORM_CSS,
        code: 'const form = document.querySelector("form");\n\nform.addEventListener("submit", (event) => {\n  console.log("Отправка!");\n});\n\n// ↓ исправление\nform.addEventListener("submit", (event) => {\n  event.preventDefault();\n  console.log("Отправка без перезагрузки");\n});',
        steps: [
          { line: 3, sel: 'form', logs: [], label: 'Слушаем `submit` у формы: он срабатывает при любой отправке, кнопкой или Enter.', term: 'submit — отправка формы' },
          { line: 4, sel: 'button', logs: [['Отправка!', 'string']], label: 'Нажали «Отправить»: обработчик сработал…' },
          { line: 4, sel: 'form', logs: [], label: '…и браузер сразу перезагрузил страницу. Так формы работают по умолчанию: консоль очистилась, данные пропали.', term: 'default behavior — поведение по умолчанию' },
          { line: 9, sel: 'form', logs: [], label: '`event.preventDefault()`: «не делай того, что делаешь по умолчанию». Перезагрузки не будет.', term: 'preventDefault — отменить действие' },
          { line: 10, sel: 'button', logs: [['Отправка без перезагрузки', 'string']], label: 'Страница на месте, и мы сами решаем, что делать с данными.' },
        ],
      },
    },

    guess: {
      // угадываем ДО объяснения: у каждой карточки свой вопрос и «почему»; код — не длиннее 4 строк
      submit: {
        prompt: 'что будет?', cols: 2,
        items: [
          ['form.addEventListener("submit", () => {\n  console.log("Отправка");\n});\n// нажали «Записаться»', 'мелькнёт и пропадёт', 'error', 'Что увидим в консоли?', 'Форма после отправки перезагружает страницу, и консоль очищается.'],
          ['form.addEventListener("submit", (event) => {\n  event.preventDefault();\n  console.log("Отправка");\n});', '«Отправка» останется', 'string', 'А так?', '`preventDefault()` отменил перезагрузку: страница и консоль на месте.'],
          ['// курсор в поле имени\n// нажали Enter', 'форма отправится', 'boolean', 'Что будет?', 'Enter в поле тоже отправляет форму. `submit` сработает и от кнопки, и от Enter.'],
          ['button.addEventListener("click", () => {\n  console.log("Клик");\n});\n// кнопка внутри формы', 'мелькнёт и пропадёт', 'error', 'А если слушать кнопку?', 'Кнопка внутри формы отправляет форму. Клик сработал, но страница всё равно перезагрузилась.'],
        ],
      },
      fields: {
        prompt: 'что выведется?', cols: 2,
        items: [
          ['// type="number", ввели 15\nconsole.log(ageInput.value);', '"15", строка', 'string', 'Что выведется?', '`value` всегда строка, даже у числового поля.'],
          ['// ввели «  Айдай  »\nconsole.log(nameInput.value.trim());', '"Айдай"', 'string', 'Что выведется?', '`trim()` убирает пробелы по краям (урок 8).'],
          ['// поле имени не заполнили\nconsole.log(nameInput.value);', '"", пустая строка', 'string', 'Что выведется?', 'Пустое поле даёт пустую строку, а не `null` и не `undefined`.'],
          ['// поле возраста пустое\nconsole.log(Number(ageInput.value));', '0', 'number', 'А число из пустого поля?', '`Number("")` даёт 0, а не ошибку. Поэтому пустое поле проверяют отдельно.'],
        ],
      },
      choice: {
        prompt: 'что выведется?', cols: 2,
        items: [
          ['// галочку отметили\nconsole.log(agree.checked);', 'true', 'boolean', 'Что выведется?', '`checked` отвечает, отмечена ли галочка: `true` или `false`.'],
          ['// галочку НЕ отметили\nconsole.log(agree.value);', '"on"', 'string', 'А так?', 'У галочки без атрибута `value` в `value` всегда "on". Отмечена ли она, говорит только `checked`.'],
          ['// <option value="js">JavaScript</option>\n// в списке выбрали JavaScript\nconsole.log(course.value);', '"js"', 'string', 'Что выведется?', 'Список отдаёт `value` выбранного пункта, а не текст на экране.'],
          ['// кружки name="pay", ни один не отмечен\nconst pay = document.querySelector("[name=pay]:checked");\nconsole.log(pay);', 'null', 'element', 'Что найдёт?', 'Отмеченного кружка нет, и `querySelector` ничего не нашёл (урок 14).'],
        ],
      },
      check: {
        prompt: 'что выведется?', cols: 2,
        items: [
          ['// в обработчике, name = ""\nif (name === "") return;\nconsole.log("Сохранено");', 'ничего', 'string', 'Что выведется?', '`return` выходит из обработчика. Строки ниже не выполнятся.'],
          ['// в обработчике, name = ""\nif (name === "") console.log("Введите имя");\nconsole.log("Сохранено");', '«Введите имя» и «Сохранено»', 'error', 'А без return?', 'Без `return` код идёт дальше, и пустое имя сохранится.'],
          ['const phone = "0555123456";\nconsole.log(phone.startsWith("+996"));', 'false', 'boolean', 'Номер начинается с +996?', '`startsWith` проверяет начало строки (урок 8). Этот номер без +996.'],
          ['// поля заполнены\nform.reset();', 'поля как в начале', 'element', 'Что станет с формой?', '`reset()` возвращает все поля к значениям из HTML.'],
        ],
      },
      live: {
        prompt: 'что станет?', cols: 2,
        items: [
          ['pass.addEventListener("input", () => {\n  console.log(pass.value.length);\n});\n// напечатали: abc', '1, 2, 3', 'number', 'Что выведется?', '"input" срабатывает на каждую букву: длина растёт.'],
          ['// в поле 5 символов\ngo.disabled = pass.value.length < 8;', 'кнопка выключена', 'boolean', 'Что с кнопкой?', '5 < 8 даёт `true`, значит `disabled = true`: нажать нельзя.'],
          ['// в поле 9 символов\ngo.disabled = pass.value.length < 8;', 'кнопка включена', 'boolean', 'А теперь?', '9 < 8 даёт `false`: кнопку снова можно нажать.'],
          ['nameInput.classList.remove("error");\nnameError.textContent = "";', 'рамка и текст ошибки пропали', 'element', 'Что станет на странице?', 'Так убирают ошибку, как только человек начал исправлять.'],
        ],
      },
    },

    // «Без кода» (шаблон движка scene, docs/STANDARD.md §2.6.2): анкета на запись — та же форма, что в практике урока
    scene: { main: { steps: [
      { art: 'form', big: true, title: 'АНКЕТА', rows: [['Имя', ''], ['Возраст', '15'], ['Курс', 'JavaScript']], label: 'Анкету отдали', say: 'Айдай заполнила анкету на запись и отдала администратору. Прежде чем нести анкету в группу, он читает каждое поле.' },
      { art: 'form', big: true, title: 'АНКЕТА', rows: [['Имя', ''], ['Возраст', '15'], ['Курс', 'JavaScript']], bad: 1, note: 'пусто', label: 'Пустое поле', say: 'Имя не вписано. Администратор обводит это поле и возвращает анкету: «Впишите имя». Дальше анкета не идёт.' },
      { art: 'form', big: true, title: 'АНКЕТА', rows: [['Имя', 'Айдай'], ['Возраст', '15'], ['Курс', 'JavaScript']], stamp: 'ПРИНЯТО', label: 'Анкету приняли', say: 'Айдай вписала имя. Все поля заполнены, и только теперь анкету кладут в папку группы.' },
      { art: 'editor', label: 'В JavaScript', ok: true, lines: ['event.preventDefault();', 'if (name === "") return;', 'result.textContent = "Ок";'], bad: [2, 17, 23], tip: 'пустое дальше не пройдёт', say: 'В коде так же: `preventDefault()` останавливает отправку, `if` проверяет поле, `return` не пускает пустое имя дальше.' },
    ], sum: 'Форму сначала останавливают и проверяют, а принимают только верную.', term: 'validation — проверка ввода' } },

    slides: [
      { self: "Тема урока: формы. Регистрация, заказ, отзыв. Сегодня забираем то, что ввёл человек, без перезагрузки страницы и проверяем ввод, прежде чем принять.\n\nНа обложке написано, что вы сможете после урока. В конце вернётесь к этому списку и проверите себя.", type: 'cover', section: 'Начало', minutes: 1, notes: 'Формы нужны везде, где сайт что-то узнаёт от человека: вход, заказ, запись. Прочитайте 5 пунктов «вы сможете».' },
      { self: "Разминка по уроку 16: `save` без скобок. Функцию отдали слушателю, и браузер вызывает её при каждом клике.", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>события</em>', lead: 'Урок 16: функция без скобок.', minutes: 2,
        code: 'const btn = document.querySelector("button");\nfunction save() {\n  console.log("Сохранено");\n}\nbtn.addEventListener("click", save);', question: 'Когда выведется «Сохранено»?', choices: ['Сразу при загрузке', 'При каждом клике', 'Никогда', 'Один раз при первом клике'], correct: 1,
        explain: '`save` без скобок: функцию отдали слушателю, браузер вызывает её при каждом клике. Сегодня так же, только событие другое: «форму отправили».', notes: 'Голосование с устройств (кнопка на слайде).' },
      { self: "Разминка по типам: строка плюс число склеиваются, `Number()` делает из строки число.\n\nСегодня это главная ловушка: всё, что человек ввёл в поле, приходит строкой.", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>строку и число</em>', lead: 'Сегодня всё, что ввели в поле, будет текстом.', minutes: 2,
        code: 'const age = "15";\nconsole.log(age + 1, Number(age) + 1);', question: 'Что выведется?', choices: ['151 16', '16 16', '151 151', 'NaN 16'], correct: 0,
        explain: '`"15" + 1` склеивает строки: `"151"`. `Number("15") + 1` даёт 16. Возраст из поля формы тоже строка.', notes: 'Если много ответов «16 16», это и есть сегодняшняя ловушка с полем возраста.' },

      // ── без кода
      { self: "Прежде чем писать код, посмотрим, как администратор принимает анкету на запись в группу. Прежде чем нести её в группу, он читает каждое поле. Пустое поле обводит и возвращает анкету.\n\nС формой на сайте так же: останавливаем отправку, читаем поля, проверяем и только потом принимаем.\n\nЛистайте шаги кнопкой «Следующий шаг».", type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Форма: <em>проверить, потом принять</em>', lead: 'Как администратор принимает анкету на запись.', minutes: 2, notes: 'Без кода. Спросите: «что сделает администратор, если в анкете нет имени?» Ответ: вернёт анкету и покажет пустое поле. Весь урок про это: остановить отправку, прочитать поля, проверить, показать ошибку у поля.' },

      // ── тема 1: submit и preventDefault
      { self: "Это новое, его ещё не объясняли. Подумайте, что будет, и только потом откройте карточку: под ответом объяснение. Ошибиться не страшно: так сразу видно, где была ловушка.", type: 'guess', demo: 'submit', tag: 'как думаете', section: 'Отправка', title: 'Что будет <em>при отправке</em>?', lead: 'Урок 16: клик по кнопке. Новое: submit у формы.', minutes: 2, notes: 'Главное в первой и четвёртой карточках: без preventDefault страница перезагружается, даже если слушать клик по кнопке.' },
      { id: 'submit', focus: [[1, 3], [4, 4], [5, 5]], self: "Нажали кнопку в форме или Enter в поле: форма отправляется, срабатывает событие `\"submit\"`. Это событие самой формы, поэтому слушаем форму.\n\nПосле отправки браузер сам перезагружает страницу: так формы работали до JavaScript, данные уходили на сервер. Консоль очищается, введённое пропадает. `event.preventDefault()` отменяет это действие. Пишем его первой строкой обработчика.\n\n`event` (урок 16) это сведения о событии, у него есть метод `preventDefault`.", type: 'theory', tag: 'тема 1 из 5', section: 'Отправка', title: 'Отправка <em>без перезагрузки</em>', lead: 'Раньше слушали кнопку, теперь форму.', minutes: 3,
        code: 'const form = document.querySelector("#signup");\n\nform.addEventListener("submit", (event) => {\n  event.preventDefault();\n  console.log("Отправка без перезагрузки");\n});',
        items: [['Слушаем форму', '`"submit"`: отправили кнопкой или Enter.', 'submit — отправка формы'], ['preventDefault()', 'Отменяет перезагрузку. Пишем первой строкой.', 'default — действие по умолчанию'], ['Лог на месте', 'Страница цела, строка в консоли.', 'console — консоль']],
        notes: 'Свяжите с уроком 16: там слушали "click" у кнопки, здесь "submit" у формы. Спросите: «почему консоль пустая после нажатия?» Ответ: страница перезагрузилась.' },
      { optional: true, self: "Слева код, справа живая страница. Нажимайте «Дальше» и до нажатия угадывайте: что станет с консолью?", type: 'dom', demo: 'reload', tag: 'по шагам', section: 'Отправка', title: 'Почему страница <em>перезагрузилась</em>', lead: 'Самая частая ошибка с формами и её исправление.', minutes: 2, notes: 'Покажите вживую в F12: без preventDefault лог мелькает и исчезает.' },
      { self: "Откройте VS Code и напишите сами. Под данными форма, справа задание и заготовка: вместо ___ впишите своё. Нажмите «Показать решение» и нажмите «Записаться» прямо на слайде.", type: 'try', tag: 'заполните пропуски', section: 'Отправка', title: 'Записаться <em>без перезагрузки</em>', lead: 'Какое событие и какой метод вписать?', minutes: 2, lang: 'js', file: 'script.js', zoom: 1.25,
        code: [['index.html', '<form id="signup">\n  <input id="name">\n  <button>Записаться</button>\n</form>\n<p id="result"></p>']], task: 'Слушайте отправку формы, отмените перезагрузку, напишите в `#result` «Заявка отправлена» и выведите «Отправка без перезагрузки».',
        how: 'const form = document.querySelector("#signup");\nform.addEventListener("___", (event) => {\n  event.___();\n  document.querySelector("#result").textContent = "Заявка отправлена";\n  console.log("Отправка без перезагрузки");\n});', answer: 'const form = document.querySelector("#signup");\nform.addEventListener("submit", (event) => {\n  event.preventDefault();\n  document.querySelector("#result").textContent = "Заявка отправлена";\n  console.log("Отправка без перезагрузки");\n});', expect: ['Отправка без перезагрузки'], act: [['submit', '#signup']],
        page: FORM, pageOpen: run('document.querySelector("#signup").addEventListener("submit", (event) => {\n  event.preventDefault();\n  document.querySelector("#result").textContent = "Заявка отправлена";\n});'), base: TRY_CSS,
        lines: [['"submit"', 'форму отправили: кнопкой или Enter.'], ['event.preventDefault()', 'страница не перезагрузится.'], ['#result', 'ответ прямо на странице.']], notes: 'После решения нажмите «Записаться» на слайде: надпись появилась, страница на месте. Чтобы листать дальше, щёлкните мимо страницы.' },

      // ── тема 2: текст и число из поля
      { self: "Новое: как прочитать то, что человек ввёл. Подумайте, что выведется, и только потом откройте карточку.", type: 'guess', demo: 'fields', tag: 'как думаете', section: 'Чтение полей', title: 'Что <em>в поле</em>?', lead: 'Новое: value, trim() и Number().', minutes: 2, notes: 'Главные карточки первая и четвёртая: у числового поля value это строка, а пустое поле после Number даёт 0.' },
      { id: 'fields', focus: [[7, 7], [8, 8], [9, 9]], self: "Текст из поля лежит в `value`. Это всегда строка, даже у поля `type=\"number\"`.\n\nЛюди случайно ставят пробелы по краям: `trim()` их убирает (урок 8). Для расчётов строку превращаем в число: `Number(ageInput.value)`.\n\nВвели «  Айдай  » и 15: в консоли будет «Айдай 16». Без `Number` было бы «151».", type: 'theory', tag: 'тема 2 из 5', section: 'Чтение полей', title: 'Текст и число <em>из поля</em>', lead: 'Урок 16: value в событии input.', minutes: 3,
        code: 'const form = document.querySelector("#signup");\nconst nameInput = document.querySelector("#name");\nconst ageInput = document.querySelector("#age");\n\nform.addEventListener("submit", (event) => {\n  event.preventDefault();\n  const name = nameInput.value.trim();\n  const age = Number(ageInput.value);\n  console.log(name, age + 1);\n});',
        items: [['value и trim()', '`value` строка, `trim()` срежет пробелы.', 'value — значение поля'], ['Number()', '`"15"` станет числом 15.', 'type conversion — преобразование типа'], ['Без Number', 'Будет «Айдай 151».', 'string — строка']],
        notes: 'Спросите: «что выведет age + 1 без Number?» Ответ: 151. Напомните: пустое поле даёт "", а Number("") это 0.' },
      { self: "Откройте VS Code и напишите сами. Нажмите «Показать решение», впишите на слайде имя и возраст и нажмите «Записаться».", type: 'try', tag: 'заполните пропуски', section: 'Чтение полей', title: 'Читаем <em>заявку</em>', lead: 'Какой метод и какая функция?', minutes: 2, lang: 'js', file: 'script.js', zoom: 1.25,
        code: [['index.html', '<input id="name">\n<input id="age" type="number">\n<p id="result"></p>']], task: 'При отправке прочитайте имя без пробелов и возраст числом. Напишите в `#result` имя и возраст, выведите имя и возраст через год. Проверка для «  Айдай  » и 15.',
        how: 'const form = document.querySelector("#signup");\nform.addEventListener("submit", (event) => {\n  event.preventDefault();\n  const name = document.querySelector("#name").value.___();\n  const age = ___(document.querySelector("#age").value);\n  document.querySelector("#result").textContent = name + ", " + age + " лет";\n  console.log(name, age + 1);\n});',
        answer: 'const form = document.querySelector("#signup");\nform.addEventListener("submit", (event) => {\n  event.preventDefault();\n  const name = document.querySelector("#name").value.trim();\n  const age = Number(document.querySelector("#age").value);\n  document.querySelector("#result").textContent = name + ", " + age + " лет";\n  console.log(name, age + 1);\n});', expect: ['Айдай 16'], act: [['input', '#name', '  Айдай  '], ['input', '#age', '15'], ['submit', '#signup']],
        page: FORM, pageOpen: run('document.querySelector("#signup").addEventListener("submit", (event) => {\n  event.preventDefault();\n  const name = document.querySelector("#name").value.trim();\n  const age = Number(document.querySelector("#age").value);\n  document.querySelector("#result").textContent = name + ", " + age + " лет";\n});'), base: TRY_CSS,
        lines: [['.value.trim()', '«  Айдай  » станет «Айдай».'], ['Number(…)', '«15» станет 15, поэтому age + 1 = 16.']], notes: 'Спросите: «что выведет age + 1 без Number?» Ответ: 151.' },

      // ── тема 3: галочка, список, переключатель
      { self: "Новое: как узнать, что человек выбрал, а не напечатал. Подумайте, что выведется, и только потом откройте карточку.", type: 'guess', demo: 'choice', tag: 'как думаете', section: 'Выбор', title: 'Что <em>выбрали</em>?', lead: 'HTML урок 13: checkbox, select, radio. Теперь читаем их.', minutes: 2, notes: 'Главная карточка вторая: у галочки value всегда "on", поэтому смотрят checked.' },
      { id: 'choice', focus: [[7, 7], [8, 8], [9, 10]], self: "Галочка (checkbox) отвечает «да или нет». Это свойство `checked`: `true` или `false`. Если у неё в HTML нет атрибута `value`, в `value` всегда \"on\": по нему не понять, отмечена ли она.\n\nУ списка (select) `value` это `value` выбранного `<option>`, а не текст на экране.\n\nКружки-переключатели (radio) с одним `name` составляют группу, отмечен только один. Его находит селектор `[name=pay]:checked`: квадратные скобки ищут по атрибуту `name`, `:checked` оставляет только отмеченный. Если ничего не отметили, `querySelector` вернёт `null`, и `pay.value` остановит код ошибкой. Поэтому до чтения `value` проверяют `if (pay === null)`.", type: 'theory', tag: 'тема 3 из 5', section: 'Выбор', title: 'Галочка, список <em>и переключатель</em>', lead: 'Форма заказа из домашнего задания.', minutes: 3,
        code: 'const form = document.querySelector("#order");\nconst gift = document.querySelector("#gift");\nconst delivery = document.querySelector("#delivery");\n\nform.addEventListener("submit", (event) => {\n  event.preventDefault();\n  console.log(gift.checked);\n  console.log(delivery.value);\n  const pay = document.querySelector("[name=pay]:checked");\n  console.log(pay.value);\n});',
        items: [['Галочка', '`gift.checked`: `true`, если отмечена, иначе `false`.', 'checked — отмечено'], ['Список', '`delivery.value`: значение выбранного пункта, не текст.', 'select — выпадающий список'], ['Переключатель', '`[name=pay]:checked`: отмеченный кружок группы `pay`.', 'radio button — переключатель']],
        notes: 'Покажите на форме заказа из домашнего задания: подарочная упаковка (галочка), получение (список), оплата (кружки). Скажите: [name=pay] ищет по атрибуту name так же, как #id ищет по id.' },
      { self: "Проверьте себя: способ оплаты выбирают кружками с `name=\"pay\"`. Отметили кружок «Наличными».", type: 'quiz', vote: true, tag: 'проверка', section: 'Выбор', title: 'Что выбрали <em>в переключателе</em>?', lead: 'Отметили кружок «Наличными».', minutes: 1,
        code: '// <input type="radio" name="pay" value="cash"> Наличными\nconst pay = document.querySelector("[name=pay]:checked");\nconsole.log(pay.value);', question: 'Что выведется?', choices: ['cash', 'Наличными', 'true', 'pay'], correct: 0,
        explain: 'Нашёлся отмеченный кружок группы `pay`. Его `value` равен "cash", а текст «Наличными» рядом с кружком в `value` не попадает.', notes: 'Голосование. Частый ответ «Наличными»: это текст для человека, а программа получает value.' },

      // ── тема 4: ошибка у поля, return и reset
      { self: "Новое: проверка того, что ввёл человек. Подумайте, что выведется, и только потом откройте карточку.", type: 'guess', demo: 'check', tag: 'как думаете', section: 'Валидация', title: 'Пропустит <em>или нет</em>?', lead: 'Новое: ошибка у поля, return и reset().', minutes: 2, notes: 'Вторая карточка показывает главную ошибку: показали ошибку, но забыли return.' },
      { id: 'check', focus: [[5, 7], [8, 8], [10, 13]], self: "Человек может оставить поле пустым или вписать ерунду, поэтому ввод проверяем. Проверки ставим в начале обработчика, как охранные условия из урока 6.\n\nНашли ошибку: пишем понятный текст под полем, подсвечиваем поле классом `error` и выходим через `return`. Без `return` код пойдёт дальше и примет пустое имя.\n\nВсё верно: убираем старую ошибку, показываем ответ на странице и очищаем форму методом `form.reset()`. Он возвращает поля к значениям из HTML.\n\nПроверок бывает несколько подряд: имя, возраст, телефон. У каждой свой `return`.", type: 'theory', tag: 'тема 4 из 5', section: 'Валидация', title: 'Ошибка <em>у поля</em>', lead: 'Урок 6: ранний return.', minutes: 3,
        lint: { allow: ['form', 'nameInput', 'nameError', 'result'] }, code: '// form, nameInput, nameError, result нашли через querySelector\nform.addEventListener("submit", (event) => {\n  event.preventDefault();\n  const name = nameInput.value.trim();\n  if (name === "") {\n    nameError.textContent = "Введите имя";\n    nameInput.classList.add("error");\n    return;\n  }\n  nameError.textContent = "";\n  nameInput.classList.remove("error");\n  result.textContent = name + ", ждём вас на уроке!";\n  form.reset();\n});',
        items: [['Ошибка', 'Текст под полем и класс `error`.', 'inline error — ошибка у поля'], ['return', 'Выход: строки ниже не выполнятся.', 'guard clause — охранное условие'], ['reset()', 'Иначе: ошибку убрать, форму сбросить.', 'reset — сброс формы']],
        notes: 'Проверка в браузере нужна человеку: он сразу видит, что исправить. Сервер всё равно проверяет данные заново (будет в бэкенде). Спросите: «что покажется, если убрать return?»' },
      { self: "Откройте VS Code и напишите сами. Нажмите «Показать решение» и на слайде нажмите «Заказать» с номером без +996, потом впишите номер с +996 и нажмите снова.", type: 'try', tag: 'заполните пропуски', section: 'Валидация', title: 'Телефон <em>с +996</em>', lead: 'Какой метод строки и что поставить в конце?', minutes: 2, lang: 'js', file: 'script.js', zoom: 1.25,
        code: [['index.html', '<input id="phone">\n<span class="err" id="phoneError"></span>\n<button>Заказать</button>']], task: 'Номер не начинается с «+996»: текст «Номер начинается с +996» в `#phoneError`, красная рамка, вывести «Ошибка: телефон» и остановиться. Иначе вывести «Принят:» и номер.',
        how: 'const form = document.querySelector("#order");\nconst phoneInput = document.querySelector("#phone");\nconst phoneError = document.querySelector("#phoneError");\nform.addEventListener("submit", (event) => {\n  event.preventDefault();\n  const phone = phoneInput.value.trim();\n  if (!phone.___("+996")) {\n    phoneError.textContent = "Номер начинается с +996";\n    phoneInput.classList.___("error");\n    console.log("Ошибка: телефон");\n    ___;\n  }\n  console.log("Принят:", phone);\n});',
        answer: 'const form = document.querySelector("#order");\nconst phoneInput = document.querySelector("#phone");\nconst phoneError = document.querySelector("#phoneError");\nform.addEventListener("submit", (event) => {\n  event.preventDefault();\n  const phone = phoneInput.value.trim();\n  if (!phone.startsWith("+996")) {\n    phoneError.textContent = "Номер начинается с +996";\n    phoneInput.classList.add("error");\n    console.log("Ошибка: телефон");\n    return;\n  }\n  console.log("Принят:", phone);\n});', expect: ['Ошибка: телефон', 'Принят: +996555123456'], act: [['input', '#phone', '0555123456'], ['submit', '#order'], ['input', '#phone', '+996555123456'], ['submit', '#order']],
        page: PHONE, pageOpen: run('const phoneInput = document.querySelector("#phone");\nconst phoneError = document.querySelector("#phoneError");\ndocument.querySelector("#order").addEventListener("submit", (event) => {\n  event.preventDefault();\n  const phone = phoneInput.value.trim();\n  if (!phone.startsWith("+996")) {\n    phoneError.textContent = "Номер начинается с +996";\n    phoneInput.classList.add("error");\n    return;\n  }\n  phoneError.textContent = "";\n  phoneInput.classList.remove("error");\n  document.querySelector("#result").textContent = "Принят: " + phone;\n});', PHONE), base: TRY_CSS,
        lines: [['!phone.startsWith("+996")', 'номер НЕ начинается с +996.'], ['classList.add("error")', 'красная рамка у поля.'], ['return', 'стоп: «Принят» не выведется.']], notes: 'Спросите: «что выведется без return?» Ответ: и «Ошибка», и «Принят». В домашнем задании такая же проверка телефона, там ещё длина 13 знаков.' },

      // ── тема 5: на лету
      { self: "Новое: проверка, пока человек печатает. Подумайте, что станет, и только потом откройте карточку.", type: 'guess', demo: 'live', tag: 'как думаете', section: 'На лету', title: 'Пока <em>печатают</em>', lead: 'Новое: проверка на каждой букве.', minutes: 2, notes: 'Вторая и третья карточки: disabled получает результат сравнения, true или false.' },
      { id: 'live', focus: [[3, 3], [4, 7], [12, 14]], self: "Событие `\"input\"` (урок 16) срабатывает на каждую букву. Так проверяют на лету: человек начал исправлять, и ошибка пропадает сразу, а не после следующей отправки.\n\nКнопку можно выключить, пока данные не готовы: `go.disabled = true` (урок 15). Здесь `pass.value.length < 8` даёт `true` для короткого пароля, и кнопка выключена. На восьмой букве сравнение даёт `false`, и кнопка включается.", type: 'theory', tag: 'тема 5 из 5', section: 'На лету', title: 'Проверка <em>на лету</em>', lead: 'Урок 16: событие input.', minutes: 3,
        code: 'const nameInput = document.querySelector("#name");\nconst nameError = document.querySelector("#nameError");\nnameInput.addEventListener("input", () => {\n  if (nameInput.value.trim() !== "") {\n    nameInput.classList.remove("error");\n    nameError.textContent = "";\n  }\n});\n\nconst pass = document.querySelector("#pass");\nconst go = document.querySelector("#go");\npass.addEventListener("input", () => {\n  go.disabled = pass.value.length < 8;\n});',
        items: [['"input"', 'Срабатывает на каждую букву.', 'live validation — проверка на лету'], ['Ошибка уходит', 'Имя есть: убираем `error` и текст.', 'remove — убрать'], ['disabled', 'Пароль короче 8 знаков: кнопка выключена.', 'disabled — выключено']],
        notes: 'Спросите: «почему ошибку убираем на input, а не ждём следующей отправки?» Человек сразу видит, что исправил. Ругать за пустое поле, пока человек не начал печатать, не нужно: первая проверка идёт при отправке.' },
      { self: "Откройте VS Code и напишите сами. Нажмите «Показать решение» и печатайте пароль на слайде: кнопка включится на восьмом символе.", type: 'try', tag: 'заполните пропуски', section: 'На лету', title: 'Пароль <em>на лету</em>', lead: 'Какое событие и какое свойство кнопки?', minutes: 2, lang: 'js', file: 'script.js', zoom: 1.3,
        code: [['index.html', '<input id="pass">\n<button id="go" disabled>Создать аккаунт</button>']], task: 'На каждую букву пароля: кнопка выключена, пока символов меньше 8. Выводите длину и выключена ли кнопка. Проверка после «qwerty» и «qwerty123».',
        how: 'const pass = document.querySelector("#pass");\nconst go = document.querySelector("#go");\npass.addEventListener("___", () => {\n  go.___ = pass.value.length < 8;\n  console.log(pass.value.length, go.disabled);\n});',
        answer: 'const pass = document.querySelector("#pass");\nconst go = document.querySelector("#go");\npass.addEventListener("input", () => {\n  go.disabled = pass.value.length < 8;\n  console.log(pass.value.length, go.disabled);\n});', expect: ['6 true', '9 false'], act: [['input', '#pass', 'qwerty'], ['input', '#pass', 'qwerty123']],
        page: PASS, pageOpen: run('const pass = document.querySelector("#pass");\nconst go = document.querySelector("#go");\npass.addEventListener("input", () => {\n  go.disabled = pass.value.length < 8;\n});', PASS), base: TRY_CSS,
        lines: [['"input"', 'на каждую букву.'], ['pass.value.length < 8', 'короткий пароль даёт true.'], ['go.disabled = …', 'true: кнопка выключена, false: включена.']], notes: 'После решения щёлкните в поле на слайде и печатайте: на 8-й букве кнопка станет тёмной.' },

      { id: 'debug', self: "Шесть частых ошибок с формами. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.", type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему форма <em>ведёт себя странно</em>?', lead: 'Сначала причина словами, потом исправление.', minutes: 3, notes: 'Требуйте называть причину словами.' },
      { type: 'type', project: 'Чат с инопланетянином', tag: 'проект урока', section: 'Практика', title: 'Чат <em>с инопланетянином</em>', lead: 'Печатаете код формы, и Зорп с планеты Ква вам отвечает.', minutes: 14, self: 'Нажмите «Собрать проект»: код печатают поверх бледного образца, каждый шаг сразу работает. После второго шага с Зорпом уже можно переписываться. В конце проект можно скачать и показать друзьям.', notes: 'Каждый печатает в своём темпе. На слайде видно, сколько собрал каждый. Ждать всех не нужно: не успели, продолжат дома с того же места. После шага «Отправляем сообщение» спросите: «что будет, если убрать preventDefault?» Страница перезагрузится, и переписка пропадёт.' },
      { self: "В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code, а `index.html` — в браузере. Консоль: F12 → Console. HTML и CSS не трогаем — весь код в `script.js`. «Как:» — заготовка: вместо ___ впишите своё.\n\nПосле каждого шага: Ctrl+S → F5 → «Действия» из ТЗ с первого шага по порядку, уже не обновляя страницу. Шаги 3–7 пишите внутри обработчика из шага 2.", type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Запись <em>на пробный урок</em>', lead: 'Решите до шага: какое поле, какая проверка.', minutes: 15, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете. После правки кода: F5 и «Действия» с первого шага. Сценарий — teacher/JOINT-GUIDE.md.' },
      { self: "Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nДальше самостоятельная работа. Домашнее задание ждёт в кабинете.", type: 'end', section: 'Итог', minutes: 3, notes: 'Пусть каждый про себя ответит на 5 пунктов. Домашнее задание: форма заказа с проверкой.' },
      { self: "Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).", type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>', lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте, покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: "Дополнительное задание: форма обратной связи. Те же приёмы на другой форме. Перед каждым шагом спросите себя: какое поле проверяем? где показать ошибку?\n\nПодсказка «Как:» есть только в первых шагах — дальше пишите сами.", type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Обратная <em>связь</em>', lead: 'Почта, оценка, сообщение и счётчик символов.', minutes: 16, notes: 'Для тех, кто сделал практику урока раньше. Спрашивайте: «какое поле проверяем первым?», «где показать ошибку?».' },
    ],

    bugs: [
      { title: 'Страница мигает', problem: 'При отправке формы хотели увидеть «Отправка» в консоли, а страница перезагрузилась и лог исчез.', ask: 'Что форма делает по умолчанию?', task: 'При отправке формы в консоли «Отправка».', got: 'Страница перезагрузилась, лог исчез.', bad: 'const form = document.querySelector("form");\nform.addEventListener("submit", () => {\n  console.log("Отправка");\n});', good: 'const form = document.querySelector("form");\nform.addEventListener("submit", (event) => {\n  event.preventDefault();\n  console.log("Отправка");\n});', why: 'Форма после отправки перезагружает страницу. `preventDefault()` пишем первой строкой.' },
      { title: 'Метод без скобок', problem: 'Написали preventDefault, а страница всё равно перезагружается.', ask: 'Метод вызвали или только назвали?', task: 'При отправке страница не перезагружается.', got: 'Страница перезагрузилась, лог исчез.', bad: 'const form = document.querySelector("form");\nform.addEventListener("submit", (event) => {\n  event.preventDefault;\n  console.log("Отправлено");\n});', good: 'const form = document.querySelector("form");\nform.addEventListener("submit", (event) => {\n  event.preventDefault();\n  console.log("Отправлено");\n});', why: 'Без скобок метод только назван, но не вызван (как `save` и `save()` в уроке 16). Перезагрузку отменяет вызов `preventDefault()`.' },
      { title: 'Возраст склеился', problem: 'Хотели возраст через год, 16, а вывелось «151».', ask: 'Что лежит в value?', task: 'Ввели 15, через год 16.', got: 'Вывелось «151».', bad: 'const ageInput = document.querySelector("#age");\nconst age = ageInput.value;\nconsole.log(age + 1);', good: 'const ageInput = document.querySelector("#age");\nconst age = Number(ageInput.value);\nconsole.log(age + 1);', why: '`value` строка даже у `type="number"`.' },
      { title: 'Пробелы прошли', problem: 'Пустое имя принимать нельзя, а три пробела прошли как имя.', ask: 'Как убрать пробелы по краям?', task: 'Пустое имя не принимаем.', got: 'Три пробела принялись как имя.', bad: 'const nameInput = document.querySelector("#name");\nif (nameInput.value === "") {\n  console.log("Введите имя");\n}', good: 'const nameInput = document.querySelector("#name");\nif (nameInput.value.trim() === "") {\n  console.log("Введите имя");\n}', why: 'Три пробела не пустая строка. `trim()` убирает пробелы по краям.' },
      { title: 'Согласие всегда есть', problem: 'Без галочки «согласен» дальше нельзя, а проверка проходит и без галочки.', ask: 'Какое свойство показывает, отмечена ли галочка?', task: 'Без галочки «согласен» дальше нельзя.', got: 'Проходит и без галочки.', bad: 'const agree = document.querySelector("#agree");\nif (agree.value) {\n  console.log("Согласен");\n}', good: 'const agree = document.querySelector("#agree");\nif (agree.checked) {\n  console.log("Согласен");\n}', why: 'У галочки `value` всегда `"on"`. Отмечена ли она, показывает `checked`.' },
      { title: 'Пустое сохранилось', problem: 'Ошибку «Введите имя» показали, но пустое имя всё равно сохранилось.', ask: 'Чего не хватает после ошибки?', task: 'Пустое имя: ошибка и стоп.', got: 'Ошибку показали, но «Сохранено» тоже вывелось.', bad: 'const form = document.querySelector("form");\nconst nameInput = document.querySelector("#name");\nform.addEventListener("submit", (event) => {\n  event.preventDefault();\n  if (nameInput.value.trim() === "") {\n    console.log("Введите имя");\n  }\n  console.log("Сохранено");\n});', good: 'const form = document.querySelector("form");\nconst nameInput = document.querySelector("#name");\nform.addEventListener("submit", (event) => {\n  event.preventDefault();\n  if (nameInput.value.trim() === "") {\n    console.log("Введите имя");\n    return;\n  }\n  console.log("Сохранено");\n});', why: 'Без `return` код идёт дальше и сохраняет неверные данные.' },
    ],

    practice: {
      joint: {
        title: 'Запись на пробный урок', files: 'index.html · style.css · script.js', tip: 'Форма готова — пишем только <b>script.js</b>. После каждого шага: Ctrl+S → F5 → «Действия» с первого шага по порядку.',
        tasks: [
          ['Форма и поля', 'querySelector("#signup")', 'урок 14'],
          ['Отправка', 'preventDefault()', 'НОВОЕ'],
          ['Читаем поля', 'value, checked, trim', 'НОВОЕ'],
          ['Имя', 'if (name === "") return', 'урок 6: ранний return'],
          ['Возраст', 'age < 7 || age > 99', 'урок 4'],
          ['Согласие', '!agree', 'НОВОЕ: checked'],
          ['Успех', 'result + form.reset()', 'НОВОЕ: reset'],
          ['Ошибка исчезает', '"input"', 'урок 16'],
        ],
      },
      solo: {
        title: 'Обратная связь', files: 'index.html · style.css · script.js', tip: 'Форма готова — пишем только <b>script.js</b>. После каждого шага: Ctrl+S → F5 → «Действия» с первого шага по порядку.',
        tasks: [
          ['Форма', 'querySelector', 'поиск'],
          ['Отправка', 'preventDefault', 'submit'],
          ['Читаем', 'value, length', 'поля'],
          ['Email', 'includes("@")', 'проверка'],
          ['Сообщение', 'length < 10', 'проверка'],
          ['Низкая оценка', 'Number(select.value)', 'select'],
          ['Сброс', 'reset()', 'сброс'],
          ['Счётчик', '"input"', 'на лету'],
        ],
      },
    },

    glossary: [
      ['Форма', 'form', '«форма»', '<form>'],
      ['Поле ввода', 'input', '«инпут»', '<input>'],
      ['Отправка формы', 'submit', '«сабмит»', '"submit"'],
      ['Отменить действие', 'preventDefault', '«превент дефолт»', 'event.preventDefault()'],
      ['Значение поля', 'value', '«вэлью»', 'input.value'],
      ['Отмечено', 'checked', '«чекед»', 'box.checked'],
      ['Выпадающий список', 'select', '«селект»', '<select>'],
      ['Переключатель', 'radio button', '«радио»', '[name=pay]:checked'],
      ['Поиск по атрибуту', 'attribute selector', '«селектор атрибута»', '[name=pay]'],
      ['Обрезать пробелы', 'trim', '«трим»', '" a ".trim()'],
      ['Проверка ввода', 'validation', '«валидация»', 'if (!ok) return'],
      ['Сообщение об ошибке', 'error message', '«ошибка у поля»', 'nameError.textContent'],
      ['Проверка на лету', 'live validation', '«лайв-валидация»', '"input"'],
      ['Выключено', 'disabled', '«дизейблд»', 'go.disabled = true'],
      ['Сброс формы', 'reset', '«ресет»', 'form.reset()'],
      ['Поведение по умолчанию', 'default behavior', '«дефолтное поведение»', 'перезагрузка'],
    ],

    summary: [
      ['Отправка', 'submit', ['`form.addEventListener("submit", …)`.', 'Срабатывает и от кнопки, и от Enter.', 'Первая строка: `event.preventDefault()`.']],
      ['Текст и числа', 'value', ['`input.value` всегда строка.', '`.trim()` убирает пробелы по краям.', 'Число: `Number(input.value)`.']],
      ['Галочки и списки', 'checked · select · radio', ['`checkbox.checked`: `true` или `false`.', '`select.value`: значение выбранного пункта.', 'radio: `querySelector("[name=pay]:checked").value`.']],
      ['Проверка', 'validation', ['Проверки в начале обработчика.', 'Ошибка: текст у поля, класс `error`, `return`.', '`startsWith`, `includes`, `length`.']],
      ['На лету', 'live', ['Событие `"input"` на каждую букву.', 'Исправили: убрать `error` и текст ошибки.', '`button.disabled = true` выключает кнопку.']],
      ['После успеха', 'reset', ['Показать результат на странице.', '`form.reset()` возвращает поля из HTML.', 'Сервер всё равно проверяет заново.']],
    ],
    exceptions: [
      'Без `preventDefault()` страница перезагрузится, данные и лог пропадут.',
      '`event.preventDefault` без скобок ничего не отменяет: метод нужно вызвать.',
      'Кнопка внутри формы отправляет её, даже если слушать только клик.',
      '`value` у `type="number"` строка: `"15" + 1` даёт `"151"`.',
      'Пустое поле это `""`, а `Number("")` даёт 0.',
      '`"   "` не пустая строка. Сначала `trim()`.',
      'У checkbox `value` всегда `"on"`, отмечено ли, смотрим `checked`.',
      'Ни один radio не отмечен: `querySelector("[name=pay]:checked")` вернёт `null`.',
      'Нашли ошибку: `return`, иначе код пойдёт дальше.',
      '`form.reset()` возвращает поля к значениям из HTML: был `value="15"`, в поле снова 15.',
      'Проверка в браузере нужна человеку. Сервер обязан проверить ещё раз.',
    ],
  };
})();
