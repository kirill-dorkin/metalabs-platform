/* JavaScript #17. Формы и ввод пользователя */
(() => {
  const FORM_CSS = 'h1{margin:0 0 12px;font-size:26px}form{display:grid;gap:10px;max-width:420px}label{font:600 14px Inter;color:#555}input,select{font:500 16px Inter;padding:9px 12px;border:2px solid #d9d7cf;border-radius:10px}input.error{border-color:#c8364a;background:#fff3f4}.err{min-height:16px;color:#c8364a;font:600 13px Inter}button{border:0;border-radius:10px;padding:11px;background:#1d1f24;color:#fff;font:700 16px Inter;cursor:pointer}button:disabled{background:#c9c6bd}#result{font:700 18px Inter;color:#3f8a12}.row{display:flex;gap:8px;align-items:center}';
  window.LESSON = {
    track: 'js', n: 17, title: 'Формы и ввод пользователя',
    methods: ['preventDefault', 'reset', 'trim', 'checked', 'startsWith', 'includes', 'submit', 'requestSubmit'],
    materials: {
      joint: { title: 'Вместе: запись на пробный урок', files: ['script.js', 'index.html', 'style.css'] },
      solo: { title: 'Самостоятельно: обратная связь', files: ['script.js', 'index.html', 'style.css'] },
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
      sub: 'Формы: отправка через submit, preventDefault, чтение полей и проверка ввода с понятными ошибками.',
      pills: ['<form>', 'submit', 'preventDefault()', 'value · checked', 'trim()', 'валидация', 'reset()'],
      console: [['input.value', '"Айдай"', 'string'], ['age.value', '"15"', 'string'], ['box.checked', 'true', 'boolean'], ['"  Ая ".trim()', '"Ая"', 'string']],
      input: 'form.addEventListener("submit", (e) => { e.preventDefault(); });',
    },
    end: {
      h1: 'Сначала проверить —<br><em>потом отправить.</em>',
      p: 'submit ловим на форме, preventDefault отменяет перезагрузку. Поля читаем через value и checked, проверяем в начале обработчика и показываем ошибку рядом с полем.',
      tags: ['form.addEventListener("submit", …)', 'e.preventDefault()', 'input.value.trim()', 'checkbox.checked', 'if (…) return;'],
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

    play: {
      signup: {
        html: '<h1>Запись на урок</h1>\n<form id="signup">\n  <input id="name" placeholder="Имя">\n  <input id="age" type="number" placeholder="Возраст">\n  <span class="err" id="err"></span>\n  <button>Записаться</button>\n</form>',
        css: FORM_CSS,
        code: 'const form = document.querySelector("#signup");\nconst err = document.querySelector("#err");\n\nform.addEventListener("submit", (event) => {\n  event.preventDefault();\n  const name = form.querySelector("#name").value.trim();\n  const age = Number(form.querySelector("#age").value);\n\n  if (name === "") {\n    err.textContent = "Введите имя";\n    return console.log("Ошибка: имя");\n  }\n  if (age < 7 || age > 99) {\n    err.textContent = "Возраст от 7 до 99";\n    return console.log("Ошибка: возраст");\n  }\n  err.textContent = "Готово, " + name + "!";\n  console.log("Записали:", name, age);\n});',
        flash: { 'Ошибка: имя': [9, 12], 'Ошибка: возраст': [13, 16], 'Записали': [17, 18] }, hint: 'Нажмите «Записаться» с пустыми полями, потом заполните', zoom: 1.15,
      },
      password: {
        html: '<h1>Пароль</h1>\n<form>\n  <input id="pass" type="text" placeholder="Придумайте пароль">\n  <div id="bar"><i></i></div>\n  <p id="hint">Минимум 8 символов</p>\n  <button id="go" disabled>Создать аккаунт</button>\n</form>',
        css: FORM_CSS + '#bar{height:10px;background:#eee;border-radius:5px;overflow:hidden}#bar i{display:block;height:100%;width:0;background:#c8364a;transition:all .25s}#bar.ok i{background:#86a91a}#hint{margin:0;color:#777}',
        code: 'const pass = document.querySelector("#pass");\nconst bar = document.querySelector("#bar i");\nconst go = document.querySelector("#go");\n\npass.addEventListener("input", () => {\n  const len = pass.value.length;\n  bar.style.width = Math.min(len * 10, 100) + "%";\n  const ok = len >= 8;\n  bar.parentElement.classList.toggle("ok", ok);\n  go.disabled = !ok;\n  console.log(len, ok ? "надёжный" : "слабый");\n});',
        flash: [5, 12], hint: 'Печатайте пароль — смотрите полоску и кнопку', zoom: 1.2,
      },
    },

    guess: {
      main: {
        prompt: 'что получим?', cols: 4,
        items: [['ageInput.value (type="number")', '"15" — строка', 'string'], ['checkbox.checked', 'true / false', 'boolean'], ['"  Ая ".trim()', '"Ая"', 'string'], ['select.value', 'value выбранного option', 'string'],
          ['submit без preventDefault', 'перезагрузка', 'error'], ['form.reset()', 'поля очищены', 'boolean'], ['"a@b".includes("@")', 'true', 'boolean'], ['пустое поле .value', '"" — пустая строка', 'string']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 1, notes: 'Урок 17. Формы — главный способ получить данные от пользователя: регистрация, заказ, поиск. Сегодня: submit, preventDefault, чтение полей и валидация. План: 5 — разминка, 40 — теория с живыми демо, 25 — вместе, 15 — сами, 5 — шпаргалка.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>события</em>', lead: 'Прошлый урок: функция без скобок.', minutes: 2,
        code: 'function save() {\n  console.log("Сохранено");\n}\nbtn.addEventListener("click", save);', question: 'Когда выведется «Сохранено»?', choices: ['Сразу при загрузке', 'При каждом клике', 'Никогда', 'Один раз при первом клике'], correct: 1,
        explain: '`save` без скобок — передали функцию, браузер вызовет её при каждом клике.', notes: '' },
      { type: 'theory', tag: 'форма', section: 'Отправка', title: '<em>form</em> и событие submit', lead: 'Форма — контейнер полей. Отправка — отдельное событие.', minutes: 3, lang: 'html', file: 'index.html',
        code: '<form id="signup">\n  <input id="name" placeholder="Имя">\n  <input id="age" type="number">\n  <input id="agree" type="checkbox">\n  <select id="course">\n    <option value="js">JavaScript</option>\n  </select>\n  <button>Записаться</button>\n</form>',
        items: [['submit', 'Срабатывает при клике на кнопку ИЛИ Enter в поле. Слушаем на форме, не на кнопке.', 'submit event — событие отправки'], ['По умолчанию', 'Браузер отправляет данные и перезагружает страницу.', 'default behavior — поведение по умолчанию'], ['Кнопка внутри формы', '`<button>` в форме по умолчанию — `type="submit"`.', 'button type — тип кнопки']],
        notes: 'Раньше формы отправляли данные на сервер и страница перезагружалась. Сейчас JS забирает данные сам — без перезагрузки.' },
      { type: 'dom', demo: 'reload', tag: 'по шагам', section: 'Отправка', title: 'Почему страница <em>перезагрузилась</em>', lead: 'Самая частая проблема с формами — и её решение.', minutes: 3, notes: 'Покажите вживую в F12: без preventDefault лог мелькает и исчезает.' },
      { type: 'theory', tag: 'поля', section: 'Чтение полей', title: 'Читаем <em>поля</em>', lead: 'Каждый тип поля читается по-своему.', minutes: 3,
        code: 'form.addEventListener("submit", (event) => {\n  event.preventDefault();\n\n  const name = nameInput.value.trim();   // текст\n  const age = Number(ageInput.value);     // число!\n  const agree = agreeBox.checked;         // true/false\n  const course = courseSelect.value;      // "js"\n  const pay = form.querySelector(\n    "input[name=pay]:checked").value;      // radio\n});',
        items: [['value', 'Текст поля — ВСЕГДА строка, даже у `type="number"`.', 'value — значение поля'], ['checked', 'Для галочек и radio: `true` или `false`.', 'checked — отмечено'], ['trim()', 'Убираем пробелы по краям — «  Айдай  » → «Айдай».', 'trim — обрезать пробелы']],
        notes: 'У формы поля доступны по id/name: form.name, form.age — удобно, но новичкам понятнее querySelector.' },
      { type: 'play', demo: 'signup', tag: 'живая форма', section: 'Чтение полей', title: 'Запись — <em>попробуйте!</em>', lead: 'Настоящая форма: отправьте пустую, с возрастом 3, потом правильно.', minutes: 4, say: 'Проверки стоят В НАЧАЛЕ обработчика: нашли ошибку — показали и вышли через `return`.', term: 'validation — проверка ввода',
        notes: 'Пусть ученик выйдет и попробует сломать форму. Подсветка показывает, какая проверка сработала. return console.log(…) — сокращение для слайда: вывели и сразу вышли.' },
      { type: 'quiz', tag: 'проверка', section: 'Чтение полей', title: 'Число из <em>поля</em>', lead: 'Поле type="number", ввели 15.', minutes: 1,
        code: 'const age = ageInput.value;\nconsole.log(age + 1);', question: 'Что выведется?', choices: ['16', '"151"', 'NaN', 'Ошибка'], correct: 1,
        explain: '`value` — всегда строка, даже у числового поля. `"15" + 1` → `"151"`. Нужно `Number(ageInput.value)`.', notes: '' },
      { type: 'theory', tag: 'валидация', section: 'Проверка', title: 'Проверяем <em>ввод</em>', lead: 'Никогда не доверяем пользователю. Проверяем — и объясняем ошибку по-человечески.', minutes: 3,
        code: 'if (name === "") {\n  nameErr.textContent = "Введите имя";\n  nameInput.classList.add("error");\n  return;\n}\nif (age < 7 || age > 99) { … return; }\nif (!email.includes("@")) { … return; }\nif (!phone.startsWith("+996")) { … return; }\n\n// всё хорошо — дальше',
        items: [['Проверки — в начале', 'Охранные условия из урока 6: нашли ошибку — `return`.', 'guard clause — охранное условие'], ['Ошибка рядом с полем', 'Текст под полем + красная рамка через класс `error`.', 'inline error — ошибка у поля'], ['Строковые методы', '`includes`, `startsWith`, `length` — из урока про строки.', 'string methods — методы строк']],
        notes: 'Проверка в браузере — для удобства пользователя. Сервер всё равно проверяет заново (это будет в бэкенде).' },
      { type: 'theory', tag: 'на лету', section: 'Проверка', title: 'Проверка <em>на лету</em> и reset', lead: 'Подсказываем, пока человек печатает, и очищаем форму после отправки.', minutes: 2,
        code: 'passInput.addEventListener("input", () => {\n  const ok = passInput.value.length >= 8;\n  button.disabled = !ok;\n});\n\n// после успешной отправки\nform.reset();   // все поля — как в начале',
        items: [['input-событие', 'Проверяем на каждой букве — ошибка исчезает сразу, как только всё верно.', 'live validation — проверка на лету'], ['Кнопка выключена', '`disabled = true`, пока данные не готовы.', 'disabled — выключено'], ['reset()', 'Метод формы: очистить все поля разом.', 'reset — сброс формы']],
        notes: 'toggle("ok", ok) — второй аргумент toggle: true — добавить, false — убрать. Удобно для проверок.' },
      { type: 'play', demo: 'password', tag: 'живая форма', section: 'Проверка', title: 'Пароль — <em>на лету</em>', lead: 'Печатайте — полоска растёт, а кнопка включится от 8 символов.', minutes: 3, say: '`input` срабатывает на каждую букву, `disabled` управляет кнопкой.', term: 'live validation — проверка на лету', notes: 'Обратите внимание на toggle("ok", ok) — переключатель со вторым аргументом.' },
      { type: 'cards', tag: 'поля', section: 'Проверка', title: 'Как читать <em>каждое поле</em>', lead: 'Шпаргалка по типам полей.', minutes: 2,
        cards: [['text', 'текст', 'type="text"', 'Строка. Обрезаем пробелы.', '`value.trim()`', '#7b45d6'], ['number', 'число', 'type="number"', 'Тоже строка! Превращаем.', '`Number(value)`', '#c2531d'], ['checkbox', 'галочка', 'type="checkbox"', 'Отмечено или нет.', '`box.checked`', '#3f8a12'], ['radio', 'один из', 'type="radio"', 'Ищем отмеченный в группе.', '`[name=pay]:checked`', '#1d7fb8'], ['select', 'список', '<select>', 'value выбранного option.', '`select.value`', '#c8364a']],
        notes: 'Для radio селектор [name=pay]:checked — покажите в HTML, что у группы одинаковый name.' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Что <em>получим</em>?', lead: 'Ученик отвечает — кликните по карточке, чтобы проверить.', minutes: 3, notes: 'Главное: value у number — строка, пустое поле — "".' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему форма <em>ведёт себя странно</em>?', lead: 'Сначала группа объясняет причину. Потом откройте исправление.', minutes: 4, notes: 'Требуйте называть причину словами.' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>запись на пробный урок</em>', lead: 'Форма готова. Отправка, чтение полей, проверки и ошибки — по ТЗ.', minutes: 25, notes: 'Сценарий — teacher/JOINT-GUIDE.md. Действия из ТЗ выполняйте по порядку, не обновляя страницу.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>обратная связь</em>', lead: 'Email, оценка, сообщение и счётчик символов.', minutes: 15, notes: 'Спрашивайте: «какое поле проверяем первым?», «где показать ошибку?».' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: форма заказа с проверкой. Действия из ТЗ — по порядку.' },
    ],

    bugs: [
      { title: 'Страница мигает', problem: 'При отправке формы хотели увидеть «Отправка» в консоли, а страница перезагрузилась и лог исчез.', ask: 'Что форма делает по умолчанию?', task: 'При отправке формы — «Отправка» в консоли.', got: 'Страница перезагрузилась, лог исчез.', bad: 'form.addEventListener("submit", () => {\n  console.log("Отправка");\n});\n// лог исчезает', good: 'form.addEventListener("submit", (event) => {\n  event.preventDefault();\n  console.log("Отправка");\n});', why: 'Форма по умолчанию перезагружает страницу. `preventDefault()` — первой строкой.' },
      { title: 'Enter не отправляет', problem: 'Форма должна отправляться и кнопкой, и клавишей Enter, а Enter в поле ничего не делает.', ask: 'Какое событие нужно слушать?', task: 'Форма отправляется и кнопкой, и клавишей Enter.', got: 'Enter в поле ничего не делает.', bad: 'button.addEventListener("click", send);\n// Enter в поле — не работает', good: 'form.addEventListener("submit", send);', why: 'submit ловит и клик по кнопке, и Enter. Слушаем форму.' },
      { title: 'Возраст склеился', problem: 'Хотели возраст через год — 16, а вывелось «151».', ask: 'Что лежит в value?', task: 'Через год: 16.', got: 'Вывелось «151».', bad: 'const age = ageInput.value;\nconsole.log(age + 1);\n// "151"', good: 'const age = Number(ageInput.value);\nconsole.log(age + 1);\n// 16', why: '`value` — строка даже у `type="number"`.' },
      { title: 'Пробелы прошли', problem: 'Пустое имя принимать нельзя, а три пробела прошли как имя.', ask: 'Как убрать пробелы по краям?', task: 'Пустое имя не принимаем.', got: 'Три пробела принялись как имя.', bad: 'if (nameInput.value === "") { … }\n// "   " считается именем', good: 'if (nameInput.value.trim() === "") { … }', why: 'Три пробела — не пустая строка. `trim()` убирает пробелы по краям.' },
      { title: 'Согласие всегда есть', problem: 'Без галочки «согласен» дальше нельзя, а проверка проходит и без галочки.', ask: 'Какое свойство показывает, отмечена ли галочка?', task: 'Без галочки «согласен» дальше нельзя.', got: 'Проходит и без галочки.', bad: 'if (agree.value) { … }\n// всегда "on" → true', good: 'if (agree.checked) { … }', why: 'У checkbox `value` — `"on"` всегда. Отмечено ли — `checked`.' },
      { title: 'Пустое сохранилось', problem: 'Ошибку «Введите имя» показали, но пустое имя всё равно сохранилось.', ask: 'Чего не хватает после ошибки?', task: 'Пустое имя — ошибка и стоп.', got: 'Ошибку показали, но пустое имя сохранилось.', bad: 'if (name === "") {\n  nameErr.textContent = "Введите имя";\n}\nsave(name);\n// сохранили пустое', good: 'if (name === "") {\n  nameErr.textContent = "Введите имя";\n  return;\n}\nsave(name);', why: 'Без `return` код идёт дальше и сохраняет неверные данные.' },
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
