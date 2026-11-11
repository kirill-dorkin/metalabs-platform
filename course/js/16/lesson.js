/* JavaScript #16. События: клики и реакции */
(() => {
  const BTN_CSS = 'h1{margin:0 0 14px;font-size:30px}button{border:0;border-radius:12px;padding:12px 20px;background:#1d1f24;color:#fff;font:700 18px Inter,sans-serif;cursor:pointer}button.pressed{background:#86a91a}';
  window.LESSON = {
    track: 'js', n: 16, title: 'События: клики и реакции',
    methods: ['addEventListener', 'target', 'key', 'value', 'preventDefault', 'removeEventListener', 'click', 'event', 'closest'],
    materials: {
      joint: { title: 'Вместе: корзина кофейни', files: ['script.js', 'index.html', 'style.css'] },
      solo: { title: 'Самостоятельно: лампа и приветствие', files: ['script.js', 'index.html', 'style.css'] },
      homework: { title: 'Домашнее задание: счётчик и избранное', files: ['script.js', 'index.html', 'style.css'] },
    },
    platform: {
      homework: `«Счётчик и избранное»

Страница уже свёрстана: счётчик с кнопками − / + / сброс и список товаров со звёздочками «в избранное». Нужно оживить её событиями: клики, ограничения, подсчёт избранного и управление с клавиатуры.

Как делать:
1. Скачайте homework.zip и распакуйте.
2. Откройте папку в VS Code, а index.html — в браузере. Консоль: F12 → Console.
3. HTML и CSS не трогаем. Весь код — в script.js, под каждым шагом ТЗ.
4. После каждого шага: Ctrl+S → F5 → выполните «Действие» из ТЗ и сверьте консоль с «Проверкой».

Что нужно сделать (7 шагов):
• обработчики кликов через addEventListener;
• счётчик с ограничениями 0…10 (условия внутри обработчика);
• один обработчик на много кнопок через forEach и event.target;
• переключение классов по клику (classList.toggle);
• управление с клавиатуры — событие keydown.

В конце файла письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Клик —<br><span>и реакция</span>',
      sub: 'События: страница отвечает на действия пользователя. Клики, ввод текста, клавиши и наведение — через addEventListener.',
      pills: ['addEventListener', 'click', 'input', 'keydown', 'event', 'event.target', 'обработчик'],
      console: [['btn.addEventListener("click", fn)', 'ждёт клика', 'element'], ['event.type', '"click"', 'string'], ['event.target', '<button>', 'element'], ['event.key', '"Enter"', 'string']],
      input: 'btn.addEventListener("click", () => console.log("Клик!"));',
    },
    end: {
      h1: 'Пользователь действует —<br><em>код отвечает.</em>',
      p: 'addEventListener вешает обработчик: функция ждёт события и выполняется каждый раз, когда оно происходит. event.target — кто вызвал событие.',
      tags: ['el.addEventListener("click", fn)', 'fn — без ()', 'event.target', 'input.value', 'event.key === "Enter"'],
      next: 'формы — отправка без перезагрузки, preventDefault и проверка ввода.',
    },

    dom: {
      listen: {
        html: '<h1>Кнопка</h1>\n<button>Нажми меня</button>', css: BTN_CSS,
        code: 'const btn = document.querySelector("button");\n\nbtn.addEventListener("click", () => {\n  console.log("Клик!");\n});\n\nconsole.log("Скрипт закончился");',
        steps: [
          { line: 1, sel: 'button', logs: [], label: 'Нашли кнопку — как на уроке 14.' },
          { line: 3, sel: 'button', logs: [], label: '`addEventListener` вешает «слушателя»: функция запомнена, но НЕ выполняется сейчас. Она ждёт клика.', term: 'event listener — слушатель события' },
          { line: 7, sel: 'button', logs: [['Скрипт закончился', 'string']], label: 'Скрипт пошёл дальше и закончился. «Клика!» ещё нет — никто не нажимал.' },
          { line: 4, sel: 'button', apply: 'document.querySelector("button").classList.add("pressed")', logs: [['Скрипт закончился', 'string'], ['Клик!', 'string']], label: 'Пользователь нажал — браузер САМ вызвал нашу функцию.', term: 'event handler — обработчик события' },
          { line: 4, sel: 'button', apply: 'document.querySelector("button").classList.add("pressed")', logs: [['Скрипт закончился', 'string'], ['Клик!', 'string'], ['Клик!', 'string']], label: 'Ещё клик — функция выполняется снова. Сколько кликов, столько вызовов.' },
        ],
      },
    },

    play: {
      counter: {
        html: '<h1>Счётчик</h1>\n<div class="ctr">\n  <button id="minus">−</button>\n  <span id="value">0</span>\n  <button id="plus">+</button>\n</div>',
        css: 'h1{margin:0 0 16px;font-size:28px}.ctr{display:flex;align-items:center;gap:22px}#value{font:800 64px Inter;min-width:80px;text-align:center}button{width:70px;height:70px;border:0;border-radius:18px;background:#1d1f24;color:#fff;font:800 36px Inter;cursor:pointer}button:active{transform:scale(.94);background:#86a91a}',
        code: 'const value = document.querySelector("#value");\nconst plus = document.querySelector("#plus");\nconst minus = document.querySelector("#minus");\nlet count = 0;\n\nplus.addEventListener("click", () => {\n  count++;\n  value.textContent = count;\n  console.log("плюс:", count);\n});\n\nminus.addEventListener("click", () => {\n  count--;\n  value.textContent = count;\n  console.log("минус:", count);\n});',
        flash: { 'плюс': [6, 10], 'минус': [12, 16] }, hint: 'Нажмите + или −',
      },
      likes: {
        html: '<h1>Избранное: <span id="total">0</span></h1>\n<div class="grid">\n  <div class="card">Чай <button class="heart" data-name="Чай">♥</button></div>\n  <div class="card">Кофе <button class="heart" data-name="Кофе">♥</button></div>\n  <div class="card">Какао <button class="heart" data-name="Какао">♥</button></div>\n</div>',
        css: 'h1{margin:0 0 16px;font-size:28px}.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}.card{display:flex;justify-content:space-between;align-items:center;padding:16px;border:1px solid #e4e2da;border-radius:14px;font:700 20px Inter}.heart{border:0;background:#f1efe8;color:#bbb;width:46px;height:46px;border-radius:50%;font-size:22px;cursor:pointer}.heart.liked{background:#ffe1e6;color:#e0405a}',
        code: 'const hearts = document.querySelectorAll(".heart");\nconst total = document.querySelector("#total");\n\nhearts.forEach((heart) => {\n  heart.addEventListener("click", (event) => {\n    event.target.classList.toggle("liked");\n    const count = document.querySelectorAll(".liked").length;\n    total.textContent = count;\n    console.log(event.target.dataset.name, count);\n  });\n});',
        flash: [5, 10], hint: 'Нажмите на сердечки',
      },
      typing: {
        html: '<h1 id="hello">Привет, !</h1>\n<input id="name" placeholder="Ваше имя">\n<p>Нажмите Enter, чтобы отправить</p>',
        css: 'h1{margin:0 0 16px;font-size:34px}input{font:600 22px Inter;padding:12px 16px;border:2px solid #d1d1c8;border-radius:12px;width:320px}input:focus{outline:none;border-color:#86a91a}p{color:#888}',
        code: 'const input = document.querySelector("#name");\nconst hello = document.querySelector("#hello");\n\ninput.addEventListener("input", () => {\n  hello.textContent = "Привет, " + input.value + "!";\n});\n\ninput.addEventListener("keydown", (event) => {\n  if (event.key === "Enter") {\n    console.log("Отправлено:", input.value);\n  }\n});',
        flash: [9, 11], hint: 'Введите имя и нажмите Enter',
      },
    },

    guess: {
      main: {
        prompt: 'когда сработает?', cols: 4,
        items: [['addEventListener("click", fn)', 'при каждом клике', 'boolean'], ['addEventListener("click", fn())', 'сразу, один раз ⚠', 'error'], ['"input"', 'при каждой букве', 'string'], ['"change"', 'когда поле потеряет фокус', 'string'],
          ['"keydown"', 'при нажатии клавиши', 'string'], ['"mouseenter"', 'мышь зашла на элемент', 'string'], ['"dblclick"', 'двойной клик', 'string'], ['list.addEventListener', 'ошибка: у NodeList нет', 'error']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 1, notes: 'Урок 16. До сих пор код выполнялся сразу при загрузке. Сегодня — по действию пользователя. Это сердце любого интерфейса. План: 5 — разминка, 40 — теория с живыми демо, 25 — вместе, 15 — сами, 5 — шпаргалка.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>toggle</em>', lead: 'Прошлый урок: что возвращает toggle?', minutes: 2,
        code: 'const card = document.querySelector(".card");\n// у карточки нет класса liked\nconsole.log(card.classList.toggle("liked"));', question: 'Что выведется?', choices: ['true', 'false', '"liked"', 'undefined'], correct: 0,
        explain: '`toggle` добавил класс и вернул `true` — «класс теперь есть». Сегодня будем вызывать `toggle` по клику.', notes: '' },
      { type: 'theory', tag: 'событие', section: 'Идея', title: 'Событие — это <em>сигнал</em>', lead: 'Браузер сообщает о действиях пользователя. Мы подписываемся на нужные.', minutes: 3,
        code: 'element.addEventListener("click", () => {\n  // что делать при клике\n});\n\n// популярные события:\n// "click"      — клик\n// "input"      — ввод в поле\n// "keydown"    — нажатие клавиши\n// "mouseenter" — мышь зашла на элемент\n// "submit"     — отправка формы (урок 17)',
        items: [['Событие', 'Что-то случилось: клик, ввод, нажатие клавиши. Браузер создаёт сигнал.', 'event — событие'], ['Слушатель', '`addEventListener(тип, функция)` — «когда случится — вызови функцию».', 'event listener — слушатель'], ['Обработчик', 'Функция, которая выполняется при событии. Может сработать много раз.', 'event handler — обработчик']],
        notes: 'Аналогия: дверной звонок. Мы не стоим у двери — мы подписались на звонок. Позвонят — пойдём открывать.' },
      { type: 'dom', demo: 'listen', tag: 'по шагам', section: 'Идея', title: 'Когда выполняется <em>функция</em>', lead: 'Главный момент урока: регистрация — сейчас, выполнение — потом.', minutes: 4, notes: 'Спросите перед шагом 3: «что выведется первым — Клик! или Скрипт закончился?». Многие ответят неправильно.' },
      { type: 'theory', tag: 'без скобок', section: 'Функция', title: 'Передаём функцию — <em>не вызываем</em>', lead: 'Скобки () означают «выполни сейчас». Слушателю нужна сама функция.', minutes: 3,
        code: 'function sayHi() {\n  console.log("Привет!");\n}\n\nbtn.addEventListener("click", sayHi);    // ✓ передали\nbtn.addEventListener("click", sayHi());  // ✗ вызвали сразу\n\n// стрелочная — прямо на месте:\nbtn.addEventListener("click", () => {\n  console.log("Привет!");\n});',
        items: [['sayHi — функция', 'Имя без скобок — ссылка на функцию. Браузер вызовет её сам, когда нужно.', 'callback — функция обратного вызова'], ['sayHi() — результат', 'Со скобками функция выполнится сразу, а слушателю достанется `undefined`.', 'invocation — вызов'], ['Стрелочная на месте', 'Чаще всего пишут так — короче и видно, что делаем.', 'arrow function — стрелочная функция']],
        notes: 'Связь с forEach (урок 11): туда мы тоже передавали функцию без вызова.' },
      { type: 'quiz', tag: 'проверка', section: 'Функция', title: 'Когда <em>привет</em>?', lead: 'Посмотрите на скобки.', minutes: 1,
        code: 'function hello() {\n  console.log("Привет!");\n}\nbtn.addEventListener("click", hello());', question: 'Когда выведется «Привет!»?', choices: ['При каждом клике', 'Сразу, один раз при загрузке', 'Никогда', 'При двойном клике'], correct: 1,
        explain: '`hello()` выполнилась сразу при загрузке — и вернула `undefined`. По клику ничего не будет. Нужно `hello` без скобок.', notes: '' },
      { type: 'play', demo: 'counter', tag: 'живая страница', section: 'Счётчик', title: 'Счётчик — <em>кликайте!</em>', lead: 'Это настоящий код. Нажимайте кнопки — смотрите консоль и подсветку в коде.', minutes: 4, say: 'Переменная `count` живёт снаружи — поэтому помнит значение между кликами.', term: 'state — состояние',
        notes: 'Попросите ученика выйти и пощёлкать. Обратите внимание на подсветку: при клике мигает именно тот обработчик, который сработал.' },
      { type: 'theory', tag: 'event', section: 'Объект события', title: '<em>event</em> — что случилось', lead: 'Браузер передаёт в обработчик объект с подробностями.', minutes: 3,
        code: 'btn.addEventListener("click", (event) => {\n  console.log(event.type);    // "click"\n  console.log(event.target);  // <button> — кто нажат\n});\n\n// один обработчик на много кнопок\nbuttons.forEach((b) => {\n  b.addEventListener("click", (event) => {\n    event.target.classList.toggle("liked");\n  });\n});',
        items: [['event', 'Первый параметр обработчика. Имя любое: `event`, `e`, `evt`.', 'event object — объект события'], ['event.target', 'Элемент, на котором случилось событие. Не нужно искать его заново.', 'target — цель события'], ['Много кнопок', '`forEach` по списку + `addEventListener` каждой. У NodeList нет своего слушателя.', 'NodeList — список элементов']],
        notes: 'Если внутри кнопки есть <span>, target может оказаться span. Тогда event.target.closest("button") — вверх к кнопке.' },
      { type: 'play', demo: 'likes', tag: 'живая страница', section: 'Объект события', title: 'Сердечки — <em>для всех кнопок</em>', lead: 'Один обработчик повешен на каждую кнопку через forEach.', minutes: 4, say: '`event.target` — та кнопка, по которой кликнули. `toggle` переключает класс.', term: 'event.target — цель события',
        notes: 'Спросите: «как код узнаёт, какое сердечко нажали?» → event.target.' },
      { type: 'theory', tag: 'ввод', section: 'Ввод и клавиши', title: '<em>input</em> и <em>keydown</em>', lead: 'Реагируем на ввод текста и нажатия клавиш.', minutes: 3,
        code: 'input.addEventListener("input", () => {\n  console.log(input.value);  // текст в поле\n});\n\ninput.addEventListener("keydown", (event) => {\n  if (event.key === "Enter") {\n    console.log("Enter!");\n  }\n});\n\n// input.value — всегда строка',
        items: [['input', 'Срабатывает на КАЖДУЮ букву. Живой поиск, счётчик символов.', 'input event — событие ввода'], ['input.value', 'Текст в поле. Всегда строка — для чисел `Number()`.', 'value — значение поля'], ['keydown + key', '`event.key` — какая клавиша: `"Enter"`, `"Escape"`, `"a"`.', 'keyboard event — событие клавиатуры']],
        notes: 'change срабатывает реже — когда поле потеряло фокус. Для живого обновления — input.' },
      { type: 'play', demo: 'typing', tag: 'живая страница', section: 'Ввод и клавиши', title: 'Привет — <em>на лету</em>', lead: 'Печатайте имя в поле — заголовок обновляется с каждой буквой. Enter — отправка.', minutes: 3, say: 'Два слушателя на одном поле: `input` — на каждую букву, `keydown` — ловим Enter.', term: 'multiple listeners — несколько слушателей',
        notes: 'Пусть ученик напечатает своё имя. Покажите, что в консоль пишется только по Enter.' },
      { type: 'cards', tag: 'события', section: 'Ввод и клавиши', title: 'Шпаргалка <em>событий</em>', lead: 'Самые частые в реальных проектах.', minutes: 2,
        cards: [['click', 'клик', '"click" · "dblclick"', 'Кнопки, карточки, меню.', '`btn.addEventListener("click", fn)`', '#7b45d6'], ['input', 'ввод', '"input" · "change"', 'Поиск на лету, счётчик символов.', '`input.value`', '#3f8a12'], ['keydown', 'клавиши', '"keydown" · "keyup"', 'Enter, Escape, горячие клавиши.', '`event.key`', '#c2531d'], ['mouseenter', 'мышь', '"mouseenter" · "mouseleave"', 'Подсказки, подсветка при наведении.', '`el.classList.add("hover")`', '#1d7fb8'], ['submit', 'форма', '"submit"', 'Отправка формы — на следующем уроке.', '`event.preventDefault()`', '#c8364a']],
        notes: 'В названиях событий нет «on»: "click", а не "onclick".' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Когда <em>сработает</em>?', lead: 'Ученик отвечает — кликните по карточке, чтобы проверить.', minutes: 3, notes: 'Главное: fn() со скобками — сразу. У NodeList нет addEventListener.' },
      { type: 'quiz', tag: 'проверка', section: 'Закрепление', title: 'Кто <em>target</em>?', lead: 'Три кнопки, один обработчик на каждую.', minutes: 1,
        code: 'buttons.forEach((b) => {\n  b.addEventListener("click", (e) => {\n    console.log(e.target.textContent);\n  });\n});\n// нажали кнопку «Кофе»', question: 'Что выведется?', choices: ['Тексты всех кнопок', 'Кофе', 'undefined', 'button'], correct: 1,
        explain: '`e.target` — кнопка, по которой кликнули. Её текст — «Кофе».', notes: '' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не реагирует</em>?', lead: 'Сначала группа объясняет причину. Потом откройте исправление.', minutes: 4, notes: 'Требуйте называть причину словами.' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>корзина кофейни</em>', lead: 'Страница готова. Оживляем кнопки, тему, промокод. В ТЗ есть «Действие» — что нажать для проверки.', minutes: 25, notes: 'Сценарий — teacher/JOINT-GUIDE.md. После каждого шага: Ctrl+S → F5 → выполнить «Действие» → сверить консоль.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>лампа</em>', lead: 'Выключатель, цвета, приветствие и двойной клик.', minutes: 15, notes: 'Спрашивайте: «какое событие?», «на каком элементе?», «что в event.target?».' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: счётчик и избранное. В ТЗ есть «Действие» для каждой проверки.' },
    ],

    bugs: [
      { title: 'Меню открылось само', problem: 'Хотели открывать меню по клику, а оно открылось сразу при загрузке, и клик не работает.', ask: 'Что передали слушателю?', task: 'Меню открывается по клику.', got: 'Открылось сразу при загрузке, клик не работает.', bad: 'btn.addEventListener("click", showMenu());\n// меню открылось сразу, клик не работает', good: 'btn.addEventListener("click", showMenu);', why: 'Со скобками функция выполнилась при загрузке. Слушателю передаём саму функцию — без `()`.' },
      { title: 'Кнопки не слушают', problem: 'Хотели, чтобы каждая кнопка «Купить» реагировала на клик, а получили TypeError.', ask: 'Почему у списка кнопок нет addEventListener?', task: 'Каждая кнопка «Купить» реагирует на клик.', got: 'TypeError.', bad: 'const btns = document.querySelectorAll(".buy");\nbtns.addEventListener("click", buy);\n// TypeError', good: 'const btns = document.querySelectorAll(".buy");\nbtns.forEach((b) => b.addEventListener("click", buy));', why: 'У NodeList нет `addEventListener`. Вешаем на каждую кнопку через `forEach`.' },
      { title: 'Клик не работает', problem: 'Хотели запускать функцию по клику, а ничего не происходит, ошибок нет.', ask: 'Как правильно называется событие?', task: 'Клик по кнопке запускает функцию.', got: 'Ничего не происходит, ошибок нет.', bad: 'btn.addEventListener("onclick", fn);\n// ничего', good: 'btn.addEventListener("click", fn);', why: 'Имя события без «on»: `"click"`, `"input"`, `"keydown"`. Ошибки не будет — просто не сработает.' },
      { title: 'Счётчик застыл', problem: 'Хотели, чтобы каждый клик увеличивал счётчик, а всегда 1.', ask: 'Где должен жить счётчик?', task: 'Каждый клик — счётчик +1.', got: 'Всегда 1.', bad: 'btn.addEventListener("click", () => {\n  let count = 0;\n  count++;\n  console.log(count);\n});\n// всегда 1', good: 'let count = 0;\nbtn.addEventListener("click", () => {\n  count++;\n  console.log(count);\n});', why: 'Переменная внутри функции создаётся заново при каждом клике. Состояние храним снаружи.' },
      { title: 'Число склеилось', problem: 'Ввели в поле 5 — хотели вывести 15, а вывелось «510».', ask: 'Что лежит в input.value?', task: 'Ввели 5 — вывести 15.', got: 'Вывелось «510».', bad: 'input.addEventListener("input", () => {\n  console.log(input.value + 10);\n});\n// "510"', good: 'input.addEventListener("input", () => {\n  console.log(Number(input.value) + 10);\n});', why: '`input.value` — всегда строка. Для расчётов — `Number()`.' },
      { title: 'Кнопка не найдена', problem: 'Хотели, чтобы кнопка реагировала на клик, а получили «Cannot read properties of null».', ask: 'Почему кнопка не нашлась?', task: 'Кнопка реагирует на клик.', got: 'Cannot read properties of null.', bad: '<script src="script.js"></script>\n<!-- Cannot read properties of null\n     (reading \'addEventListener\') -->', good: '<script src="script.js" defer></script>', why: 'Скрипт выполнился до HTML — кнопка не найдена, `null.addEventListener` → ошибка.', lang: 'html' },
    ],

    practice: {
      joint: {
        title: 'Корзина кофейни', files: 'index.html · style.css · script.js', tip: 'Страница готова — пишем только <b>script.js</b>. В ТЗ есть <b>«Действие»</b>: что нажать или ввести, чтобы проверить шаг.',
        tasks: [
          ['Кнопки', 'querySelectorAll(".buy")', 'урок 14'],
          ['Тема', 'click → toggle("dark")', 'НОВОЕ: click'],
          ['Купить', 'forEach + event.target', 'НОВОЕ: event'],
          ['Кнопка куплено', 'target.disabled = true', 'урок 15'],
          ['Очистить', 'count = 0', 'состояние'],
          ['Наведение', 'mouseenter / mouseleave', 'НОВОЕ'],
          ['Промокод', '"input" + value', 'НОВОЕ: input'],
          ['Enter', 'event.key === "Enter"', 'НОВОЕ: keydown'],
        ],
      },
      solo: {
        title: 'Лампа и приветствие', files: 'index.html · style.css · script.js', tip: 'Страница готова — пишем только <b>script.js</b>. В ТЗ есть «Действие» для проверки.',
        tasks: [
          ['Кнопки цвета', 'querySelectorAll', 'поиск'],
          ['Выключатель', 'toggle("on")', 'click'],
          ['Счётчик нажатий', 'clicks++', 'состояние'],
          ['Цвета', 'dataset.color', 'event.target'],
          ['Приветствие', '"input"', 'ввод'],
          ['Enter', 'event.key', 'keydown'],
          ['Свечение', 'mouseenter', 'мышь'],
          ['Сброс', '"dblclick"', 'двойной клик'],
        ],
      },
    },

    glossary: [
      ['Событие', 'event', '«ивент»', '"click"'],
      ['Слушатель события', 'event listener', '«листенер»', 'addEventListener'],
      ['Обработчик', 'event handler', '«хендлер»', '() => { … }'],
      ['Функция обратного вызова', 'callback', '«колбэк»', '("click", fn)'],
      ['Объект события', 'event object', '«ивент», «е»', '(event) => …'],
      ['Цель события', 'target', '«таргет»', 'event.target'],
      ['Тип события', 'event type', '«тип»', 'event.type'],
      ['Клавиша', 'key', '«кей»', 'event.key === "Enter"'],
      ['Значение поля', 'value', '«вэлью»', 'input.value'],
      ['Ввод', 'input event', '«инпут»', '"input"'],
      ['Нажатие клавиши', 'keydown', '«кейдаун»', '"keydown"'],
      ['Наведение', 'mouseenter · hover', '«ховер»', '"mouseenter"'],
      ['Состояние', 'state', '«стейт»', 'let count = 0'],
      ['Интерактивность', 'interactivity', '«интерактив»', 'click → toggle'],
    ],

    summary: [
      ['Слушатель', 'addEventListener', ['`el.addEventListener("click", fn)`.', 'Функция выполняется при КАЖДОМ событии.', 'Имя события без «on».']],
      ['Функция', 'callback', ['Передаём без скобок: `fn`, не `fn()`.', 'Или стрелочную прямо на месте.', 'Код после слушателя выполнится раньше клика.']],
      ['Объект события', 'event', ['`(event) => …` — первый параметр.', '`event.target` — на ком случилось.', '`event.type` — тип, `event.key` — клавиша.']],
      ['Много элементов', 'forEach', ['`list.forEach((b) => b.addEventListener(…))`.', 'У NodeList нет `addEventListener`.', 'В обработчике — `event.target`.']],
      ['Ввод', 'input · keydown', ['`"input"` — на каждую букву.', '`input.value` — строка.', '`event.key === "Enter"` — отправка.']],
      ['Состояние', 'state', ['Переменная СНАРУЖИ обработчика помнит значение.', 'Внутри — создаётся заново каждый раз.', 'Изменили состояние → обновили страницу.']],
    ],
    exceptions: [
      '`addEventListener("click", fn())` — функция выполнится сразу, а не по клику.',
      '`"onclick"` — неверное имя. Правильно `"click"`. Ошибки не будет — просто тишина.',
      'У NodeList нет `addEventListener` — только через `forEach`.',
      '`let count = 0` внутри обработчика — сбрасывается при каждом клике.',
      '`input.value` — строка: `"5" + 10` → `"510"`.',
      '`"change"` срабатывает, когда поле потеряло фокус, `"input"` — на каждую букву.',
      'Если в кнопке есть `<span>`, `event.target` может быть span → `event.target.closest("button")`.',
      'Без `defer` кнопка ещё не найдена → `Cannot read properties of null (reading \'addEventListener\')`.',
      'Код после `addEventListener` выполняется сразу, обработчик — потом.',
      'Повесили слушатель дважды — функция сработает два раза на один клик.',
    ],
  };
})();
