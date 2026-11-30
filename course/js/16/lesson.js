/* JavaScript #16. События: клики и реакции. Стандарт 2 (как js/22): цели, пример из жизни, «Как думаете», пропуски — после решения витрину на слайде можно нажимать. */
(() => {
  const BTN_CSS = 'h1{margin:0 0 14px;font-size:30px}button{border:0;border-radius:12px;padding:12px 20px;background:#1d1f24;color:#fff;font:700 18px Inter,sans-serif;cursor:pointer}button.pressed{background:#86a91a}';
  // витрина кофейни — та же, что в практике «Вместе»
  const PAGE = '<header><h1>Кофейня «Утро»</h1><button id="theme">Тема</button></header>\n<p>В корзине: <b id="count">0</b> шт. · Сумма: <b id="total">0</b> сом</p>\n<main class="catalog">\n  <article class="card"><h2>Чай</h2><button class="buy" data-name="Чай" data-price="180">Купить</button></article>\n  <article class="card"><h2>Кофе</h2><button class="buy" data-name="Кофе" data-price="250">Купить</button></article>\n  <article class="card"><h2>Какао</h2><button class="buy" data-name="Какао" data-price="220">Купить</button></article>\n</main>\n<p><input id="promo" placeholder="Промокод"> <button id="clear">Очистить</button></p>';
  const TRY_CSS = 'body{margin:0;padding:16px 18px;font:16px/1.4 Inter,Arial,sans-serif;color:#1d1f24;background:#f8f6f1;transition:background .3s,color .3s}body.dark{background:#16151c;color:#f2f0fa}'
    + 'header{display:flex;align-items:center;gap:14px}h1{margin:0;font-size:28px;letter-spacing:-.02em}p{margin:10px 0}.catalog{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:12px 0}'
    + '.card{background:#fff;color:#1d1f24;border:1px solid #e4e0d5;border-radius:14px;padding:14px;transition:transform .2s}.card.hover{transform:translateY(-4px);box-shadow:0 10px 24px #0002}.card h2{margin:0 0 10px;font-size:20px}'
    + 'button{border:0;border-radius:10px;padding:8px 13px;background:#1d1f24;color:#fff;font:700 14px Inter,sans-serif;cursor:pointer}button:disabled{background:#86a91a}body.dark button{background:#f2f0fa;color:#16151c}'
    + 'input{padding:8px 12px;border-radius:10px;border:2px solid #ccc;font:16px Inter,sans-serif}input.ok{border-color:#86a91a;background:#f1f8e0}';
  const PROMO = '<h1>Кофейня «Утро»</h1>\n<p>Введите промокод и нажмите Enter:</p>\n<p><input id="promo" placeholder="Промокод"></p>';
  const run = (answer, page = PAGE) => page + '<script>' + answer + '<\/script>';

  window.LESSON = {
    track: 'js', n: 16, title: 'События: клики и реакции', standard: 2,
    methods: ['addEventListener', 'target', 'key', 'value', 'click', 'event', 'type', 'mouseenter', 'mouseleave', 'keydown', 'input', 'dblclick'],
    materials: {
      joint: { title: 'Практика: корзина кофейни', files: ['script.js', 'index.html', 'style.css'] },
      solo: { title: 'Дополнительно: лампа и приветствие', files: ['script.js', 'index.html', 'style.css'] },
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
      sub: 'До сих пор код выполнялся сразу при загрузке. Сегодня — по действию человека: клик, ввод текста, клавиша, наведение мыши.',
      goals: [
        ['Подписаться на клик по кнопке', 'listen', "`addEventListener(\"click\", fn)` вызовет `fn` при каждом клике"],
        ['Передать слушателю саму функцию, а не её результат', 'call', "Слушателю отдают функцию без скобок: `clearCart`, не `clearCart()`"],
        ['Обслужить много кнопок одним обработчиком', 'target', "`event.target` это элемент, по которому кликнули"],
        ['Реагировать на ввод, клавиши и мышь', 'input', "Событие `input` срабатывает на каждую букву в поле"],
      ],
    },
    end: {
      next: 'формы — отправка без перезагрузки и проверка того, что ввёл человек.',
    },

    dom: {
      listen: {
        html: '<h1>Кнопка</h1>\n<button>Нажми меня</button>', css: BTN_CSS,
        code: 'const btn = document.querySelector("button");\n\nbtn.addEventListener("click", () => {\n  console.log("Клик!");\n});\n\nconsole.log("Скрипт закончился");',
        steps: [
          { line: 1, sel: 'button', logs: [], label: 'Нашли кнопку — как на уроке 14.' },
          { line: 3, sel: 'button', logs: [], label: '`addEventListener` вешает «слушателя»: функция запомнена, но НЕ выполняется сейчас. Она ждёт клика.', term: 'event listener — слушатель события' },
          { line: 7, sel: 'button', logs: [['Скрипт закончился', 'string']], label: 'Скрипт пошёл дальше и закончился. «Клика!» ещё нет — никто не нажимал.' },
          { line: 4, sel: 'button', apply: 'document.querySelector("button").classList.add("pressed")', logs: [['Скрипт закончился', 'string'], ['Клик!', 'string']], label: 'Человек нажал — браузер САМ вызвал нашу функцию.', term: 'event handler — обработчик события' },
          { line: 4, sel: 'button', apply: 'document.querySelector("button").classList.add("pressed")', logs: [['Скрипт закончился', 'string'], ['Клик!', 'string'], ['Клик!', 'string']], label: 'Ещё клик — функция выполняется снова. Сколько кликов, столько вызовов.' },
        ],
      },
    },

    guess: {
      // угадываем ДО объяснения: у каждой карточки свой вопрос и «почему»; код — не длиннее 4 строк
      listen: {
        prompt: 'когда выведется?', cols: 2,
        items: [
          ['btn.addEventListener("click", () => {\n  console.log("Клик!");\n});', 'ничего — пока не нажали', 'string', 'Что выведется сразу после загрузки?', 'Функция запомнена и ждёт клика. Сама по себе она не выполняется.'],
          ['btn.addEventListener("click", () => {\n  console.log("Клик!");\n});\n// нажали кнопку 3 раза', 'Клик! — три раза', 'string', 'Сколько раз выведется?', 'Каждый клик — новый вызов функции.'],
          ['btn.addEventListener("click", () => {\n  console.log("Клик!");\n});\nconsole.log("Готово");', 'Готово', 'string', 'Что выведется первым?', 'Скрипт идёт дальше, не дожидаясь клика. «Клик!» — только когда нажмут.'],
          ['btn.addEventListener("onclick", () => {\n  console.log("Клик!");\n});', 'ничего, даже по клику', 'error', 'Что будет по клику?', 'Имя события — без «on»: "click". Ошибки нет — просто тишина.'],
        ],
      },
      call: {
        prompt: 'когда выполнится?', cols: 2,
        items: [
          ['btn.addEventListener("click", hello);', 'при каждом клике', 'boolean', 'Когда выполнится hello?', 'Имя без скобок — сама функция. Браузер вызовет её, когда кликнут.'],
          ['btn.addEventListener("click", hello());', 'сразу, один раз', 'error', 'Когда выполнится hello?', 'Скобки — «выполни сейчас». Функция сработала при загрузке, а слушателю достался её результат.'],
          ['[1, 2].forEach(show);', '2 раза', 'number', 'Сколько раз вызовется show?', 'Урок 12: forEach тоже получает функцию без скобок и вызывает её сам.'],
          ['btn.addEventListener("click", () => hello());', 'при каждом клике', 'boolean', 'А так когда?', 'Стрелочная — новая функция. Её вызовут по клику, и уже внутри выполнится hello().'],
        ],
      },
      target: {
        prompt: 'что выведется?', cols: 2,
        items: [
          ['btn.addEventListener("click", (event) => {\n  console.log(event.type);\n});', '"click"', 'string', 'Что выведется по клику?', '`event.type` — какое событие случилось.'],
          ['// нажали кнопку «Кофе»\nconsole.log(event.target.textContent);', 'Кофе', 'string', 'Что выведется?', '`event.target` — та кнопка, по которой кликнули.'],
          ['const buttons = document.querySelectorAll("button");\nbuttons.addEventListener("click", buy);', 'TypeError', 'error', 'Что будет?', 'У списка нет addEventListener — вешаем на каждую кнопку через forEach.'],
          ['btn.addEventListener("click", () => {\n  let n = 0; n++; console.log(n);\n});\n// нажали 3 раза', '1, 1, 1', 'number', 'Что после трёх кликов?', 'Переменная внутри создаётся заново при каждом клике. Счётчик держим снаружи.'],
        ],
      },
      input: {
        prompt: 'что выведется?', cols: 2,
        items: [
          ['input.addEventListener("input", () => {\n  console.log(input.value);\n});\n// напечатали: Чай', 'Ч, Ча, Чай', 'string', 'Что выведется?', '"input" срабатывает на каждую букву, `value` — текст в поле сейчас.'],
          ['// в поле напечатали 5\nconsole.log(input.value + 10);', '"510"', 'string', 'Что выведется?', '`value` — всегда строка. Для расчётов — `Number()`.'],
          ['input.addEventListener("keydown", (event) => {\n  console.log(event.key);\n});\n// нажали Enter', 'Enter', 'string', 'Что выведется?', '`event.key` — какая клавиша нажата.'],
          ['card.addEventListener("mouseenter", () => {\n  card.classList.add("hover");\n});', 'когда мышь зайдёт на карточку', 'element', 'Когда сработает?', '"mouseenter" — мышь зашла на элемент, "mouseleave" — ушла.'],
        ],
      },
    },

    // «Без кода» (шаблон движка scene, docs/STANDARD.md §2.6.2): переведён со своего вида 27.11
    scene: { main: { steps: [{ art: 'door', label: 'Дверь', say: 'Хозяин не стоит у двери весь день. Он занят своими делами и ждёт звонка.' }, { art: 'door', ring: true, label: 'Звонок', say: 'Позвонили, и он идёт открывать. Сколько звонков, столько раз. Кто пришёл, видно в глазок.' }, { art: 'editor', label: 'JavaScript', ok: true, lines: ['btn.addEventListener(', '  "click", open);'], bad: [2, 2, 9], tip: 'ждём клика', say: 'Страница так же: подписываемся на событие, а браузер сам вызовет функцию, когда кликнут.' }], sum: 'Страница не проверяет кнопку, а подписывается на событие.', term: 'event — событие' } },

    slides: [
      { self: "Тема урока — события. До сих пор код выполнялся сразу при загрузке страницы. Сегодня — по действию человека: клик, ввод текста, клавиша, наведение мыши.\n\nНа обложке — что вы сможете после урока. В конце вернётесь к этому списку и проверите себя.", type: 'cover', section: 'Начало', minutes: 1, notes: 'До сих пор код выполнялся при загрузке. Сегодня — по действию человека: это сердце любого сайта. Прочитайте 4 пункта «вы сможете».' },
      { self: "Разминка по уроку 15: `toggle` добавляет класс, если его нет, и возвращает `true` — «класс теперь есть». Сегодня будем вызывать `toggle` по клику.", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>toggle</em>', lead: 'Урок 15: что вернёт переключатель?', minutes: 2,
        code: 'const card = document.querySelector(".card");\n// у карточки нет класса liked\nconsole.log(card.classList.toggle("liked"));', question: 'Что выведется?', choices: ['true', 'false', '"liked"', 'undefined'], correct: 0,
        explain: '`toggle` добавил класс и вернул `true` — «класс теперь есть». Сегодня будем вызывать `toggle` по клику.', notes: 'Голосование с устройств (кнопка на слайде).' },
      { self: "Разминка по уроку 12: `forEach` получил функцию без скобок и сам вызвал её для каждого элемента.\n\nСегодня так же: слушателю отдаём функцию, а вызывает её браузер — когда кликнут.", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>forEach</em>', lead: 'Урок 12 — сегодня так отдаём функцию браузеру.', minutes: 2,
        code: 'function show(x) {\n  console.log(x * 10);\n}\n[1, 2].forEach(show);', question: 'Что выведется?', choices: ['10 и 20', 'Ничего', 'Ошибка: show без скобок', 'undefined'], correct: 0,
        explain: '`forEach` получил функцию `show` и сам вызвал её дважды. Сегодня так же: функцию вызывает не мы, а браузер — по клику.', notes: 'Если много «Ошибка» — вернитесь к уроку 12: функция без скобок — это сама функция.' },

      // ── без кода
      { self: "Прежде чем писать код — как вообще страница узнаёт о клике. Хозяин не стоит у двери весь день — он ждёт звонка. Телефон сам показывает, кто звонит.\n\nСо страницей так же: подписываемся на событие, а браузер сам вызовет функцию и скажет, где кликнули.\n\nЛистайте шаги кнопкой «Следующий шаг».", type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Событие: <em>звонок в дверь</em>', lead: 'Не ждём у двери — подписываемся на сигнал.', minutes: 2, notes: 'Без кода. Спросите: «как сайт узнаёт, что вы нажали кнопку? Проверяет каждую секунду?» Нет — подписывается на событие.' },

      // ── тема 1: addEventListener
      { self: "Это новая запись — её ещё не объясняли. Подумайте, когда выведется, и только потом откройте карточку — под ответом будет объяснение. Ошибиться не страшно: когда сначала думаешь сам, объяснение запоминается лучше.", type: 'guess', demo: 'listen', tag: 'как думаете', section: 'Слушатель', title: 'Когда <em>выведется</em>?', lead: 'Новое: addEventListener — подписка на клик.', minutes: 2, notes: 'Главное — третья карточка: «Готово» выведется раньше «Клик!».' },
      { id: 'listen', focus: [[3, 3], [3, 5], [7, 10]], self: "`addEventListener` — «подпишись на событие». Первое — какое событие ждём, второе — функция, которую выполнить.\n\nФункция при этом НЕ выполняется сейчас. Она запомнена и ждёт: кликнули — браузер вызвал её. Кликнули ещё раз — вызвал снова.\n\nИмя события пишется без «on»: `\"click\"`, а не `\"onclick\"`.", type: 'theory', tag: 'тема 1 из 4', section: 'Слушатель', title: 'addEventListener — <em>подписка</em>', lead: 'Как дверной звонок: позвонили — идём открывать.', minutes: 3,
        code: 'const btn = document.querySelector("#theme");\n\nbtn.addEventListener("click", () => {\n  document.body.classList.toggle("dark");\n});\n\n// "click"      — клик\n// "input"      — ввод в поле\n// "keydown"    — нажатие клавиши\n// "mouseenter" — мышь зашла на элемент',
        items: [['Как читать', '`btn.addEventListener("click", …)` — «когда по кнопке кликнут — выполни функцию».', 'event listener — слушатель события'], ['Обработчик', 'Функция внутри — обработчик. Сейчас не выполняется: ждёт события и срабатывает при каждом.', 'event handler — обработчик'], ['Имя события', 'Без «on»: `"click"`, `"input"`, `"keydown"`, `"mouseenter"`.', 'event type — тип события']],
        notes: 'Аналогия: дверной звонок. Мы не стоим у двери — подписались на звонок.' },
      { self: "Слева код, справа — живая страница. Нажимайте «Дальше» и до нажатия угадывайте: что выведется первым — «Клик!» или «Скрипт закончился»?", type: 'dom', demo: 'listen', tag: 'по шагам', section: 'Слушатель', title: 'Когда выполняется <em>функция</em>', lead: 'Подписка — сейчас, запуск — потом.', minutes: 3, notes: 'Спросите перед шагом 3: «что выведется первым — Клик! или Скрипт закончился?». Многие ответят неправильно.' },
      { self: "Откройте VS Code и напишите сами. Под данными — витрина. Справа: что сделать и заготовка, где вместо ___ впишите своё. Нажмите «Показать решение» — и нажимайте «Тема» прямо на слайде.", type: 'try', tag: 'заполните пропуски', section: 'Слушатель', title: 'Тёмная <em>тема</em>', lead: 'Какое событие и какой метод классов вписать?', minutes: 2, lang: 'js', file: 'script.js', zoom: 0.9,
        code: [['index.html', '<header>\n  <h1>Кофейня «Утро»</h1>\n  <button id="theme">Тема</button>\n</header>']], task: 'По клику на «Тема» переключайте у `body` класс `dark` и выводите, есть ли он теперь.',
        how: 'const theme = document.querySelector("#theme");\ntheme.addEventListener("___", () => {\n  document.body.classList.___("dark");\n  console.log(document.body.classList.contains("dark"));\n});', answer: 'const theme = document.querySelector("#theme");\ntheme.addEventListener("click", () => {\n  document.body.classList.toggle("dark");\n  console.log(document.body.classList.contains("dark"));\n});', expect: ['true'], act: [['click', '#theme']],
        page: PAGE, pageOpen: run('document.querySelector("#theme").addEventListener("click", () => {\n  document.body.classList.toggle("dark");\n});'), base: TRY_CSS,
        lines: [['"click"', 'ждём клика по кнопке.'], ['classList.toggle("dark")', 'нет класса — добавит, есть — уберёт.'], ['contains("dark")', 'после первого клика — true.']], notes: 'Покажите: после решения нажмите «Тема» на слайде два раза — тема переключается туда и обратно. Чтобы листать дальше, щёлкните мимо страницы.' },

      // ── тема 2: функция без скобок
      { self: "Новое: функцию можно отдать слушателю по имени. Посмотрите на скобки и подумайте, когда она выполнится.", type: 'guess', demo: 'call', tag: 'как думаете', section: 'Без скобок', title: 'Со скобками <em>или без</em>?', lead: 'Новое: слушателю — имя функции.', minutes: 2, notes: 'Главное: hello() со скобками выполняется сразу при загрузке.' },
      { id: 'call', focus: [[6, 6], [7, 7], [9, 11]], self: "Имя функции без скобок — это сама функция, как на уроке 12 в `forEach`. Её отдают браузеру: «вызови, когда кликнут».\n\nСо скобками — `clearCart()` — функция выполнится прямо сейчас, при загрузке, а слушателю достанется её результат (`undefined`). По клику ничего не будет.\n\nМожно и обернуть в стрелочную: её вызовут по клику, а внутри уже со скобками.", type: 'theory', tag: 'тема 2 из 4', section: 'Без скобок', title: 'Отдаём функцию — <em>не вызываем</em>', lead: 'Как отдать ключ соседу, а не открыть дверь самому.', minutes: 3,
        code: 'const btn = document.querySelector("#clear");\nfunction clearCart() {\n  console.log("Корзина пуста");\n}\n\nbtn.addEventListener("click", clearCart);   // ✓ по клику\nbtn.addEventListener("click", clearCart()); // ✗ сразу\n\nbtn.addEventListener("click", () => {\n  clearCart();\n});',
        items: [['Как читать', '`clearCart` без скобок — «вот функция, вызови её сам, когда кликнут».', 'callback — функция обратного вызова'], ['Со скобками — сразу', '`clearCart()` выполнится при загрузке, а слушателю достанется `undefined`.', 'invocation — вызов'], ['Стрелочная на месте', 'Обёртка `() => { clearCart(); }` — тоже функция: её вызовут по клику.', 'arrow function — стрелочная функция']],
        notes: 'Связь с forEach (урок 12): туда мы тоже передавали функцию без вызова.' },
      { optional: true, self: "Проверьте себя: посмотрите на скобки после `hello`.", type: 'quiz', vote: true, tag: 'проверка', section: 'Без скобок', title: 'Когда <em>привет</em>?', lead: 'Посмотрите на скобки.', minutes: 1,
        code: 'const btn = document.querySelector("button");\nfunction hello() {\n  console.log("Привет!");\n}\nbtn.addEventListener("click", hello());', question: 'Когда выведется «Привет!»?', choices: ['При каждом клике', 'Сразу, один раз при загрузке', 'Никогда', 'При двойном клике'], correct: 1,
        explain: '`hello()` выполнилась сразу при загрузке и вернула `undefined`. По клику ничего не будет. Нужно `hello` без скобок.', notes: 'Голосование. Многие выбирают «при каждом клике». Покажите в консоли: со скобками функция сработала сразу при загрузке. Правило: в addEventListener отдаём имя функции без скобок.' },
      { self: "Откройте VS Code и напишите сами: функция `addTea` уже готова — отдайте её кнопке «Купить» у чая. Нажмите «Показать решение» и кликайте «Купить» у чая на слайде — сумма растёт.", type: 'try', tag: 'заполните пропуски', section: 'Без скобок', title: 'Чай <em>в корзину</em>', lead: 'Что отдать слушателю — со скобками или без?', minutes: 2, lang: 'js', file: 'script.js', zoom: 0.9,
        code: [['index.html', '<p>Сумма: <b id="total">0</b> сом</p>\n<button class="buy" data-price="180">Купить</button>']], task: 'Функция `addTea` прибавляет 180 к сумме. Пусть она выполняется по клику на первую кнопку «Купить». Нажмите два раза.',
        how: 'const total = document.querySelector("#total");\nfunction addTea() {\n  total.textContent = Number(total.textContent) + 180;\n  console.log("Сумма:", total.textContent);\n}\ndocument.querySelector(".buy").addEventListener("click", ___);', answer: 'const total = document.querySelector("#total");\nfunction addTea() {\n  total.textContent = Number(total.textContent) + 180;\n  console.log("Сумма:", total.textContent);\n}\ndocument.querySelector(".buy").addEventListener("click", addTea);', expect: ['Сумма: 180', 'Сумма: 360'], act: [['click', '.buy'], ['click', '.buy']],
        page: PAGE, pageOpen: run('const total = document.querySelector("#total");\nfunction addTea() {\n  total.textContent = Number(total.textContent) + 180;\n}\ndocument.querySelector(".buy").addEventListener("click", addTea);'), base: TRY_CSS,
        lines: [['addTea', 'без скобок — браузер вызовет по клику.'], ['Number(total.textContent)', 'на странице текст — превращаем в число.'], ['два клика', 'два вызова: 180, потом 360.']], notes: 'Спросите: «что будет, если написать addTea()?» → «Сумма: 180» сразу при загрузке, а клики ничего не делают.' },

      // ── тема 3: event и event.target
      { self: "Новое: обработчик получает объект с подробностями — что случилось и где. Подумайте, что выведется, и только потом откройте карточку.", type: 'guess', demo: 'target', tag: 'как думаете', section: 'Объект события', title: 'Кого <em>нажали</em>?', lead: 'Новое: event и event.target.', minutes: 2, notes: 'Последняя карточка — про счётчик внутри обработчика. Пусть объяснят, почему всегда 1.' },
      { id: 'target', focus: [[5, 5], [7, 7], [2, 2]], self: "Браузер передаёт в обработчик объект события — первый параметр, обычно его называют `event`. В нём: `event.type` — что случилось, `event.target` — на каком элементе.\n\nУ списка из `querySelectorAll` нет `addEventListener`. Поэтому вешаем обработчик на каждую кнопку через `forEach`, а внутри по `event.target` узнаём, какую нажали.\n\nЧисло, которое должно помнить клики, объявляем СНАРУЖИ обработчика — иначе оно обнуляется при каждом клике.", type: 'theory', tag: 'тема 3 из 4', section: 'Объект события', title: '<em>event.target</em> — кого нажали', lead: 'Как экран телефона: видно, кто звонит.', minutes: 3,
        code: 'const buttons = document.querySelectorAll(".buy");\nlet count = 0;\n\nbuttons.forEach((button) => {\n  button.addEventListener("click", (event) => {\n    count++;\n    console.log(event.target.dataset.name, count);\n  });\n});',
        items: [['Как читать', '`(event) => …` — браузер передаёт в обработчик объект: что случилось и где.', 'event object — объект события'], ['event.target', 'Элемент, по которому кликнули. Одна функция на все кнопки — каждая знает свою.', 'target — цель события'], ['Счётчик снаружи', '`let count` объявлен вне обработчика — помнит число между кликами.', 'state — состояние']],
        notes: 'Если внутри кнопки есть <span>, event.target может оказаться span — тогда на кнопку текст не вешайте.' },
      { optional: true, self: "Проверьте себя: три кнопки, у каждой свой обработчик.", type: 'quiz', vote: true, tag: 'проверка', section: 'Объект события', title: 'Кто <em>target</em>?', lead: 'Три кнопки, обработчик на каждой.', minutes: 1,
        code: 'const buttons = document.querySelectorAll("button");\nbuttons.forEach((b) => {\n  b.addEventListener("click", (e) => {\n    console.log(e.target.textContent);\n  });\n});\n// нажали кнопку «Кофе»', question: 'Что выведется?', choices: ['Тексты всех кнопок', 'Кофе', 'undefined', 'button'], correct: 1,
        explain: '`e.target` — кнопка, по которой кликнули. Её текст — «Кофе».', notes: 'Голосование. Спросите: «на какую кнопку нажали?» e.target это именно она, поэтому выводится только «Кофе».' },
      { self: "Откройте VS Code и напишите сами: у каждой кнопки «Купить» цена в `data-price`. Нажмите «Показать решение» и покупайте прямо на слайде — счётчик и сумма меняются.", type: 'try', tag: 'заполните пропуски', section: 'Объект события', title: 'Покупки <em>в корзину</em>', lead: 'Через что узнать, какую кнопку нажали?', minutes: 3, lang: 'js', file: 'script.js', zoom: 0.9,
        code: [['index.html', '<b id="count">0</b> шт. · <b id="total">0</b> сом\n<button class="buy" data-name="Чай" data-price="180">\n<button class="buy" data-name="Кофе" data-price="250">\n<button class="buy" data-name="Какао" data-price="220">']], task: 'Каждой кнопке «Купить» — обработчик: +1 к количеству, + цена к сумме, обновить `#count` и `#total`. Купите чай, потом кофе.',
        how: 'let count = 0;\nlet total = 0;\ndocument.querySelectorAll(".buy").___((button) => {\n  button.addEventListener("click", (___) => {\n    count++;\n    total += Number(event.___.dataset.price);\n    document.querySelector("#count").textContent = count;\n    document.querySelector("#total").textContent = total;\n    console.log(event.target.dataset.name, count, total);\n  });\n});',
        answer: 'let count = 0;\nlet total = 0;\ndocument.querySelectorAll(".buy").forEach((button) => {\n  button.addEventListener("click", (event) => {\n    count++;\n    total += Number(event.target.dataset.price);\n    document.querySelector("#count").textContent = count;\n    document.querySelector("#total").textContent = total;\n    console.log(event.target.dataset.name, count, total);\n  });\n});', expect: ['Чай 1 180', 'Кофе 2 430'], act: [['click', '.buy[data-name="Чай"]'], ['click', '.buy[data-name="Кофе"]']],
        page: PAGE, pageOpen: run('let count = 0;\nlet total = 0;\ndocument.querySelectorAll(".buy").forEach((button) => {\n  button.addEventListener("click", (event) => {\n    count++;\n    total += Number(event.target.dataset.price);\n    document.querySelector("#count").textContent = count;\n    document.querySelector("#total").textContent = total;\n  });\n});'), base: TRY_CSS,
        lines: [['forEach', 'у списка нет addEventListener — вешаем на каждую.'], ['(event)', 'браузер передаёт подробности клика.'], ['event.target.dataset.price', 'цена именно нажатой кнопки.']], notes: 'Спросите: «что будет, если let count = 0 перенести внутрь?» → всегда «1 шт.».' },

      // ── тема 4: ввод, клавиши, мышь
      { self: "Новое: события поля ввода, клавиатуры и мыши. Подумайте, что выведется, и только потом откройте карточку.", type: 'guess', demo: 'input', tag: 'как думаете', section: 'Ввод и клавиши', title: 'Что <em>напечатали</em>?', lead: 'Новое: input, keydown и mouseenter.', minutes: 2, notes: 'Вторая карточка — повторение: value — строка, «510».' },
      { id: 'input', focus: [[3, 4], [7, 8], [13, 14]], self: "`\"input\"` срабатывает на каждую букву в поле. Текст в поле — `promo.value`, всегда строка.\n\n`\"keydown\"` — нажали клавишу. Какую — в `event.key`: `\"Enter\"`, `\"Escape\"`, `\"a\"`.\n\n`\"mouseenter\"` — мышь зашла на элемент, `\"mouseleave\"` — ушла. Так делают подсветку карточки под мышкой.", type: 'theory', tag: 'тема 4 из 4', section: 'Ввод и клавиши', title: '<em>input</em>, <em>keydown</em> и мышь', lead: 'Как продавец, который слышит каждое слово, а не только «пробейте».', minutes: 3,
        code: 'const promo = document.querySelector("#promo");\n\npromo.addEventListener("input", () => {\n  console.log(promo.value);\n});\n\npromo.addEventListener("keydown", (event) => {\n  if (event.key === "Enter") {\n    console.log("Применяем: " + promo.value);\n  }\n});\n\nconst card = document.querySelector(".card");\ncard.addEventListener("mouseenter", () => card.classList.add("hover"));',
        items: [['Как читать', '`"input"` — «на каждую букву в поле выполни функцию». `promo.value` — текст в поле, строка.', 'value — значение поля'], ['keydown и key', '`event.key` — какая клавиша: `"Enter"`, `"Escape"`, `"a"`.', 'keyboard event — событие клавиатуры'], ['Мышь', '`"mouseenter"` — мышь зашла, `"mouseleave"` — ушла.', 'hover — наведение']],
        notes: '"change" срабатывает реже — когда ушли из поля. Для живого обновления — "input".' },
      { self: "Откройте VS Code и напишите сами. Нажмите «Показать решение», впишите на слайде COFFEE в поле промокода — рамка станет зелёной — и нажмите Enter.", type: 'try', tag: 'заполните пропуски', section: 'Ввод и клавиши', title: 'Промокод <em>COFFEE</em>', lead: 'Какие события и какое свойство вписать?', minutes: 3, lang: 'js', file: 'script.js', zoom: 1.3,
        code: [['index.html', '<input id="promo" placeholder="Промокод">']], task: 'Когда в поле ровно COFFEE — подсветить поле классом `ok` и вывести «Промокод принят». По Enter — вывести слово «Применяем:» и текст поля.',
        how: 'const promo = document.querySelector("#promo");\npromo.addEventListener("___", () => {\n  if (promo.value === "COFFEE") {\n    promo.classList.add("ok");\n    console.log("Промокод принят");\n  }\n});\npromo.addEventListener("___", (event) => {\n  if (event.___ === "Enter") {\n    console.log("Применяем: " + promo.value);\n  }\n});',
        answer: 'const promo = document.querySelector("#promo");\npromo.addEventListener("input", () => {\n  if (promo.value === "COFFEE") {\n    promo.classList.add("ok");\n    console.log("Промокод принят");\n  }\n});\npromo.addEventListener("keydown", (event) => {\n  if (event.key === "Enter") {\n    console.log("Применяем: " + promo.value);\n  }\n});', expect: ['Промокод принят', 'Применяем: COFFEE'], act: [['input', '#promo', 'COFFEE'], ['keydown', '#promo', 'Enter']],
        page: PROMO, pageOpen: run('const promo = document.querySelector("#promo");\npromo.addEventListener("input", () => {\n  if (promo.value === "COFFEE") {\n    promo.classList.add("ok");\n  }\n});', PROMO), base: TRY_CSS,
        lines: [['"input"', 'на каждую букву — проверяем поле.'], ['promo.value === "COFFEE"', 'текст в поле совпал.'], ['event.key === "Enter"', 'нажали именно Enter.']], notes: 'После решения щёлкните в поле на слайде и напечатайте COFFEE: рамка станет зелёной на последней букве.' },

      { id: 'debug', self: "Шесть типичных ошибок с событиями. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.", type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не реагирует</em>?', lead: 'Сначала причина — словами. Потом исправление.', minutes: 4, notes: 'Требуйте называть причину словами.' },
      { type: 'type', tag: 'на время', section: 'Практика', title: 'Печатаем <em>код</em>', lead: 'Код из тем урока: наберите его сами и сравните с прошлым разом.', minutes: 5, self: "Нажмите на код и печатайте прямо по нему, пока идёт время. Ещё не набранное — бледное, набранное верно — ярким цветом, ошибка — красным. Раскладка — английская. Отступы в начале строк можно не ставить. Результат — знаков в минуту: в следующий раз сравните с собой.", notes: 'Выберите время на код (− и +) и нажмите «Старт» — у всех пойдёт время; самим печатать не нужно. Под кодом видно, кто сколько набрал. «Закончить» — остановить раньше, «Следующий код» — дальше. Цель — привычка печатать код быстро, а не соревнование: результат каждый видит только свой.' },
      { self: "В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code, а `index.html` — в браузере. Консоль: F12 → Console. HTML и CSS не трогаем — весь код в `script.js`. «Как:» — заготовка: вместо ___ впишите своё.\n\nПосле каждого шага: Ctrl+S → F5 → выполните «Действие» из ТЗ и сверьте консоль.", type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Корзина <em>кофейни</em>', lead: 'Решите до шага: какое событие, на каком элементе.', minutes: 24, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете. После каждого шага: Ctrl+S → F5 → «Действие» → сверить консоль. Сценарий — teacher/JOINT-GUIDE.md.' },
      { self: "Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены — нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока — так преподаватель увидит, что тема закрыта. Дальше — самостоятельная работа и домашнее задание.", type: 'end', section: 'Итог', minutes: 3, notes: 'Пусть каждый про себя ответит на 4 пункта. Потом тест урока. Домашка: счётчик и избранное.' },
      { self: "Весь урок на одном экране. Если какая-то строка непонятна — вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).", type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>', lead: 'Сфотографируйте или скачайте — она есть в архиве.', minutes: 1, notes: 'Не читайте — покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: "Дополнительное задание: лампа и приветствие. Те же приёмы на другой странице. Перед каждым шагом спросите себя: какое событие? на каком элементе? что в event.target?\n\nПодсказка «Как:» есть только в первом шаге — дальше пишите сами.", type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Лампа <em>и приветствие</em>', lead: 'Те же приёмы на другой странице.', minutes: 16, notes: 'Для тех, кто сделал практику урока раньше. Спрашивайте: «какое событие?», «на каком элементе?», «что в event.target?».' },
    ],

    bugs: [
      { title: 'Меню открылось само', problem: 'Хотели открывать меню по клику, а оно открылось сразу при загрузке, и клик не работает.', ask: 'Что передали слушателю?', task: 'Меню открывается по клику.', got: 'Открылось сразу при загрузке, клик не работает.', bad: 'const btn = document.querySelector("#open");\nconst menu = document.querySelector("#menu");\nconst showMenu = () => { menu.hidden = false; };\nbtn.addEventListener("click", showMenu());', good: 'const btn = document.querySelector("#open");\nconst menu = document.querySelector("#menu");\nconst showMenu = () => { menu.hidden = false; };\nbtn.addEventListener("click", showMenu);', why: 'Со скобками функция выполнилась при загрузке. Слушателю передаём саму функцию — без `()`.' },
      { title: 'Кнопки не слушают', problem: 'Хотели, чтобы каждая кнопка «Купить» реагировала на клик, а получили TypeError.', ask: 'Почему у списка кнопок нет addEventListener?', task: 'Каждая кнопка «Купить» реагирует на клик.', got: 'TypeError: btns.addEventListener is not a function.', bad: 'const btns = document.querySelectorAll(".buy");\nconst buy = () => console.log("Куплено");\nbtns.addEventListener("click", buy);', good: 'const btns = document.querySelectorAll(".buy");\nconst buy = () => console.log("Куплено");\nbtns.forEach((b) => b.addEventListener("click", buy));', why: 'У списка из `querySelectorAll` нет `addEventListener`. Вешаем на каждую кнопку через `forEach`.' },
      { title: 'Клик не работает', problem: 'Хотели запускать функцию по клику, а ничего не происходит, ошибок нет.', ask: 'Как правильно называется событие?', task: 'Клик по кнопке выводит «Клик!».', got: 'Ничего не происходит, ошибок нет.', bad: 'const btn = document.querySelector("button");\nbtn.addEventListener("onclick", () => console.log("Клик!"));', good: 'const btn = document.querySelector("button");\nbtn.addEventListener("click", () => console.log("Клик!"));', why: 'Имя события без «on»: `"click"`, `"input"`, `"keydown"`. Ошибки не будет — просто не сработает.' },
      { title: 'Счётчик застыл', problem: 'Хотели, чтобы каждый клик увеличивал счётчик, а всегда 1.', ask: 'Где должен жить счётчик?', task: 'Каждый клик — счётчик +1.', got: 'Всегда 1.', bad: 'const btn = document.querySelector("button");\nbtn.addEventListener("click", () => {\n  let count = 0;\n  count++;\n  console.log(count);\n});', good: 'const btn = document.querySelector("button");\nlet count = 0;\nbtn.addEventListener("click", () => {\n  count++;\n  console.log(count);\n});', why: 'Переменная внутри функции создаётся заново при каждом клике. Состояние храним снаружи.' },
      { title: 'Число склеилось', problem: 'Ввели в поле 5 — хотели вывести 15, а вывелось «510».', ask: 'Что лежит в input.value?', task: 'Ввели 5 — вывести 15.', got: 'Вывелось «510».', bad: 'const input = document.querySelector("input");\ninput.addEventListener("input", () => {\n  console.log(input.value + 10);\n});', good: 'const input = document.querySelector("input");\ninput.addEventListener("input", () => {\n  console.log(Number(input.value) + 10);\n});', why: '`input.value` — всегда строка. Для расчётов — `Number()`.' },
      { title: 'Кнопка не найдена', problem: 'Хотели, чтобы кнопка реагировала на клик, а получили «Cannot read properties of null».', ask: 'Почему кнопка не нашлась?', task: 'Кнопка реагирует на клик.', got: 'Cannot read properties of null (reading \'addEventListener\').', bad: '<head>\n  <script src="script.js"></script>\n</head>', good: '<head>\n  <script src="script.js" defer></script>\n</head>', why: 'Без `defer` скрипт выполнился до HTML — кнопки ещё нет, `null.addEventListener` → ошибка.', lang: 'html', lint: { parse: false } },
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
    ],

    summary: [
      ['Слушатель', 'addEventListener', ['`el.addEventListener("click", fn)`.', 'Функция выполняется при КАЖДОМ событии.', 'Имя события без «on».']],
      ['Функция', 'callback', ['Передаём без скобок: `fn`, не `fn()`.', 'Или стрелочную прямо на месте.', 'Код после слушателя выполнится раньше клика.']],
      ['Объект события', 'event', ['`(event) => …` — первый параметр.', '`event.target` — на ком случилось.', '`event.type` — тип, `event.key` — клавиша.']],
      ['Много элементов', 'forEach', ['`list.forEach((b) => b.addEventListener(…))`.', 'У списка нет `addEventListener`.', 'В обработчике — `event.target`.']],
      ['Ввод и мышь', 'input · keydown · mouseenter', ['`"input"` — на каждую букву, `value` — строка.', '`event.key === "Enter"` — нажали Enter.', '`"mouseenter"` / `"mouseleave"` — мышь зашла / ушла.']],
      ['Состояние', 'state', ['Переменная СНАРУЖИ обработчика помнит значение.', 'Внутри — создаётся заново каждый раз.', 'Изменили состояние → обновили страницу.']],
    ],
    exceptions: [
      '`addEventListener("click", fn())` — функция выполнится сразу, а не по клику.',
      '`"onclick"` — неверное имя. Правильно `"click"`. Ошибки не будет — просто тишина.',
      'У списка из `querySelectorAll` нет `addEventListener` — только через `forEach`.',
      '`let count = 0` внутри обработчика — сбрасывается при каждом клике.',
      '`input.value` — строка: `"5" + 10` → `"510"`.',
      '`"change"` срабатывает, когда ушли из поля, `"input"` — на каждую букву.',
      'Без `defer` кнопка ещё не найдена → `Cannot read properties of null (reading \'addEventListener\')`.',
      'Код после `addEventListener` выполняется сразу, обработчик — потом.',
      'Повесили слушатель дважды — функция сработает два раза на один клик.',
    ],
  };
})();
