/* JavaScript #16. События: клики и реакции. Стандарт 2 (как js/22): пять тем (слушатель, без скобок, event.target, счётчик снаружи, ввод и мышь),
   перед каждой вопрос классу, после пропуски; после решения витрину на слайде можно нажимать. */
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
      h1: 'Клик<br><span>и реакция</span>',
      sub: 'До сих пор код выполнялся сразу при загрузке. Сегодня он выполняется по действию человека: клик, ввод текста, клавиша, наведение мыши.',
      goals: [
        ['Подписаться на клик по кнопке', 'listen', "`addEventListener(\"click\", fn)` запускает `fn` при каждом клике"],
        ['Передать слушателю функцию, а не её результат', 'call', "Функцию отдают без скобок: `clearCart`, а не `clearCart()`"],
        ['Узнать, по какой кнопке кликнули', 'target', "`event.target` это кнопка, по которой кликнули"],
        ['Хранить счётчик между кликами', 'state', "Счётчик объявляют снаружи обработчика, внутри он обнуляется"],
        ['Реагировать на ввод текста, клавиши и мышь', 'input', "`\"input\"` срабатывает на каждую букву, `event.key` это клавиша"],
      ],
    },
    end: {
      next: 'формы: отправка без перезагрузки и проверка того, что ввёл человек.',
    },

    dom: {
      listen: {
        html: '<h1>Кнопка</h1>\n<button>Нажми меня</button>', css: BTN_CSS,
        code: 'const btn = document.querySelector("button");\n\nbtn.addEventListener("click", () => {\n  console.log("Клик!");\n});\n\nconsole.log("Скрипт закончился");',
        steps: [
          { line: 1, sel: 'button', logs: [], label: 'Нашли кнопку, как на уроке 14.' },
          { line: 3, sel: 'button', logs: [], label: '`addEventListener` вешает слушателя. Функция запомнена, но сейчас не выполняется: она ждёт клика.', term: 'event listener — слушатель события' },
          { line: 7, sel: 'button', logs: [['Скрипт закончился', 'string']], label: 'Скрипт дошёл до конца. «Клик!» ещё нет: никто не нажимал.' },
          { line: 4, sel: 'button', apply: 'document.querySelector("button").classList.add("pressed")', logs: [['Скрипт закончился', 'string'], ['Клик!', 'string']], label: 'Человек нажал, и браузер сам вызвал нашу функцию.', term: 'event handler — обработчик события' },
          { line: 4, sel: 'button', apply: 'document.querySelector("button").classList.add("pressed")', logs: [['Скрипт закончился', 'string'], ['Клик!', 'string'], ['Клик!', 'string']], label: 'Ещё клик, и функция выполняется снова. Сколько кликов, столько вызовов.' },
        ],
      },
    },

    guess: {
      // угадываем ДО объяснения: у каждой карточки свой вопрос и «почему»; код не длиннее 4 строк
      listen: {
        prompt: 'когда выведется?', cols: 2,
        items: [
          ['btn.addEventListener("click", () => {\n  console.log("Клик!");\n});', 'ничего, пока не нажали', 'string', 'Что выведется сразу после загрузки?', 'Функция запомнена и ждёт клика. Сама она не запускается.'],
          ['btn.addEventListener("click", () => {\n  console.log("Клик!");\n});\n// нажали кнопку 3 раза', 'Клик! три раза', 'string', 'Сколько раз выведется?', 'Каждый клик запускает функцию заново.'],
          ['btn.addEventListener("click", () => {\n  console.log("Клик!");\n});\nconsole.log("Готово");', 'Готово', 'string', 'Что выведется первым?', 'Скрипт идёт дальше и не ждёт клика. «Клик!» появится, только когда нажмут.'],
          ['btn.addEventListener("onclick", () => {\n  console.log("Клик!");\n});', 'ничего, даже по клику', 'error', 'Что будет по клику?', 'Имя события пишут без «on»: "click". Ошибки нет, просто тишина.'],
        ],
      },
      call: {
        prompt: 'когда выполнится?', cols: 2,
        items: [
          ['btn.addEventListener("click", hello);', 'при каждом клике', 'boolean', 'Когда выполнится hello?', 'Имя без скобок это сама функция. Браузер вызовет её, когда кликнут.'],
          ['btn.addEventListener("click", hello());', 'сразу, один раз', 'error', 'Когда выполнится hello?', 'Скобки значат «выполни сейчас». Функция сработала при загрузке, а слушателю достался её результат.'],
          ['function hello() {\n  console.log("Привет!");\n}\nconst result = hello();', 'undefined', 'undefined', 'Что лежит в result?', 'Функция без `return` возвращает `undefined` (урок 6). Его и получит слушатель, если написать `hello()`.'],
          ['btn.addEventListener("click", () => hello());', 'при каждом клике', 'boolean', 'А так когда?', 'Стрелочная это новая функция. Её вызовут по клику, и уже внутри выполнится `hello()`.'],
        ],
      },
      target: {
        prompt: 'что выведется?', cols: 2,
        items: [
          ['btn.addEventListener("click", (event) => {\n  console.log(event.type);\n});', '"click"', 'string', 'Что выведется по клику?', '`event.type` это какое событие случилось.'],
          ['// нажали «Купить» у кофе\nconsole.log(event.target.dataset.name);', 'Кофе', 'string', 'Что выведется?', '`event.target` это кнопка, по которой кликнули. Её `data-name` «Кофе».'],
          ['const buttons = document.querySelectorAll(".buy");\nbuttons.addEventListener("click", buy);', 'TypeError', 'error', 'Что будет?', 'У списка нет addEventListener. Вешаем на каждую кнопку через forEach.'],
          ['// у нажатой кнопки data-price="250"\nconsole.log(event.target.dataset.price + 10);', '"25010"', 'string', 'Что выведется?', 'В `dataset` всегда текст (урок 15). Для суммы нужен `Number()`.'],
        ],
      },
      input: {
        prompt: 'что выведется?', cols: 2,
        items: [
          ['input.addEventListener("input", () => {\n  console.log(input.value);\n});\n// напечатали: Чай', 'Ч, Ча, Чай', 'string', 'Что выведется?', '"input" срабатывает на каждую букву. `value` это текст в поле сейчас.'],
          ['// в поле напечатали 5\nconsole.log(input.value + 10);', '"510"', 'string', 'Что выведется?', '`value` всегда строка. Для расчётов нужен `Number()`.'],
          ['input.addEventListener("keydown", (event) => {\n  console.log(event.key);\n});\n// нажали Enter', 'Enter', 'string', 'Что выведется?', '`event.key` это нажатая клавиша.'],
          ['card.addEventListener("mouseenter", () => {\n  card.classList.add("hover");\n});', 'когда мышь зайдёт на карточку', 'element', 'Когда сработает?', '"mouseenter": мышь зашла на элемент, "mouseleave": ушла.'],
        ],
      },
    },

    // «Без кода» (шаблон движка scene, docs/STANDARD.md §2.6.2): переведён со своего вида 27.11, шаги переписаны 23.12
    scene: { main: { steps: [{ art: 'door', host: 'busy', label: 'Звонок молчит', say: 'Дверь, рядом кнопка звонка. Пока никто не нажал, звонок молчит. Хозяин не дежурит у двери: он занят своими делами.' }, { art: 'door', ring: true, guest: true, host: 'go', label: 'Гость позвонил', say: 'Гость нажал кнопку, звонок зазвенел, и хозяин пошёл открывать. Позвонят ещё раз, пойдёт снова.' }, { art: 'editor', label: 'Кнопка на странице', ok: true, lines: ['btn.addEventListener(', '  "click", openMenu);'], bad: [2, 2, 9], tip: 'ждём клика', say: 'Со страницей так же: браузер замечает клик и сам запускает нашу функцию. Сколько кликов, столько запусков.' }], sum: 'Код не ждёт клика: браузер сам запустит функцию, когда кликнут.', term: 'event — событие: клик, ввод текста, нажатие клавиши' } },

    slides: [
      { self: "Тема урока: события. До сих пор код выполнялся сразу при загрузке страницы. Сегодня он будет выполняться по действию человека: клик, ввод текста, клавиша, наведение мыши.\n\nНа обложке написано, что вы сможете после урока. В конце вернётесь к этому списку и проверите себя.", type: 'cover', section: 'Начало', minutes: 1, notes: 'До сих пор код выполнялся при загрузке. Сегодня по действию человека: так работает любая кнопка на любом сайте. Прочитайте 5 пунктов «вы сможете».' },
      { self: "Разминка по уроку 15: `toggle` добавляет класс, если его нет, и возвращает `true`: «класс теперь есть». Сегодня будем вызывать `toggle` по клику.", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>toggle</em>', lead: 'Урок 15: что вернёт переключатель?', minutes: 2,
        code: 'const card = document.querySelector(".card");\n// у карточки нет класса liked\nconsole.log(card.classList.toggle("liked"));', question: 'Что выведется?', choices: ['true', 'false', '"liked"', 'undefined'], correct: 0,
        explain: '`toggle` добавил класс и вернул `true`: класс теперь есть. Сегодня будем вызывать `toggle` по клику.', notes: 'Голосование с устройств (кнопка на слайде).' },
      { self: "Разминка по уроку 12: `forEach` получил функцию без скобок и сам вызвал её для каждого элемента.\n\nСегодня так же: слушателю отдаём функцию, а вызывает её браузер, когда кликнут.", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>forEach</em>', lead: 'Урок 12: так сегодня отдаём функцию браузеру.', minutes: 2,
        code: 'function show(x) {\n  console.log(x * 10);\n}\n[1, 2].forEach(show);', question: 'Что выведется?', choices: ['10 и 20', 'Ничего', 'Ошибка: show без скобок', 'undefined'], correct: 0,
        explain: '`forEach` получил функцию `show` и сам вызвал её два раза. Сегодня так же: функцию вызовет браузер, когда кликнут.', notes: 'Если много «Ошибка», вернитесь к уроку 12: функция без скобок это сама функция.' },

      // ── без кода
      { self: "Сначала без кода: как страница узнаёт о клике. Хозяин не дежурит у двери: звонок сам сообщит, что пришли гости.\n\nСо страницей так же: мы говорим браузеру, какую функцию запустить, а он запускает её при каждом клике.\n\nЛистайте шаги кнопкой «Следующий шаг».", type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Событие: функция запускается <em>по клику</em>', lead: 'Браузер сам замечает клик и вызывает наш код.', minutes: 2, notes: 'Без кода. Спросите: «как сайт узнаёт, что вы нажали кнопку? Проверяет каждую секунду?» Нет: браузер сам сообщает о клике и запускает функцию.' },

      // ── тема 1: addEventListener
      { self: "Это новая запись, её ещё не объясняли. Подумайте, когда выведется, и только потом откройте карточку: под ответом будет объяснение. Ошибиться не страшно: объяснение запомнится, если сначала подумать самому.", type: 'guess', demo: 'listen', tag: 'как думаете', section: 'Слушатель', title: 'Когда <em>выведется</em>?', lead: 'Новое: addEventListener, подписка на клик.', minutes: 2, notes: 'Главное: третья карточка. «Готово» выведется раньше «Клик!».' },
      { id: 'listen', focus: [[4, 5], [7, 8], [8, 10]], self: "Раньше код менял страницу сразу при загрузке (урок 15). Теперь то же действие ждёт клика.\n\n`addEventListener` значит «подпишись на событие». В скобках два значения: какое событие ждём и какую функцию выполнить.\n\nФункция сейчас не выполняется. Кликнули, и браузер вызвал её. Кликнули ещё раз, вызвал снова. Имя события пишется без «on»: `\"click\"`, а не `\"onclick\"`.", type: 'theory', tag: 'тема 1 из 5', section: 'Слушатель', title: 'addEventListener: <em>подписка на клик</em>', lead: 'Функция ждёт клика.', minutes: 3,
        code: 'const more = document.querySelector("#more");\nconst info = document.querySelector("#info");\n\n// урок 15: текст откроется сразу, при загрузке\ninfo.hidden = false;\n\n// сегодня: текст откроется, когда кликнут\nmore.addEventListener("click", () => {\n  info.hidden = false;\n});',
        items: [['Раньше: сразу', '`info.hidden = false` выполняется при загрузке, до клика.', 'page load — загрузка страницы'], ['Как читать', '«Когда по кнопке кликнут, выполни функцию». Событие `"click"` пишут без «on».', 'event listener — слушатель события'], ['Обработчик', 'Функция `() => { … }` ждёт: браузер запустит её при каждом клике.', 'event handler — обработчик события']],
        notes: 'Так сделана кнопка «Подробнее» на любом сайте. Спросите: «когда выполнится строка 5, а когда строка 9?»' },
      { optional: true, self: "Слева код, справа живая страница. Нажимайте «Дальше» и до нажатия угадывайте: что выведется первым, «Клик!» или «Скрипт закончился»?", type: 'dom', demo: 'listen', tag: 'по шагам', section: 'Слушатель', title: 'Когда выполняется <em>функция</em>', lead: 'Подписка сразу, запуск по клику.', minutes: 2, notes: 'Спросите перед шагом 3: «что выведется первым, Клик! или Скрипт закончился?». Многие ответят неправильно.' },
      { self: "Откройте VS Code и напишите сами. Слева кусок страницы, под ним живая витрина. Справа: что сделать и заготовка, где вместо ___ впишите своё. Нажмите «Показать решение» и нажимайте «Тема» прямо на слайде.", type: 'try', tag: 'заполните пропуски', section: 'Слушатель', title: 'Тёмная <em>тема</em>', lead: 'Какое событие и какой метод классов вписать?', minutes: 2, lang: 'js', file: 'script.js', zoom: 0.9,
        code: [['index.html', '<header>\n  <h1>Кофейня «Утро»</h1>\n  <button id="theme">Тема</button>\n</header>']], task: 'По клику на «Тема» переключайте у `body` класс `dark` и выводите, есть ли он теперь.',
        how: 'const theme = document.querySelector("#theme");\ntheme.addEventListener("___", () => {\n  document.body.classList.___("dark");\n  console.log(document.body.classList.contains("dark"));\n});', answer: 'const theme = document.querySelector("#theme");\ntheme.addEventListener("click", () => {\n  document.body.classList.toggle("dark");\n  console.log(document.body.classList.contains("dark"));\n});', expect: ['true'], act: [['click', '#theme']],
        page: PAGE, pageOpen: run('document.querySelector("#theme").addEventListener("click", () => {\n  document.body.classList.toggle("dark");\n});'), base: TRY_CSS,
        lines: [['"click"', 'ждём клика по кнопке.'], ['classList.toggle("dark")', 'нет класса: добавит, есть: уберёт.'], ['contains("dark")', 'после первого клика будет true.']], notes: 'Покажите: после решения нажмите «Тема» на слайде два раза, тема переключится туда и обратно. Чтобы листать дальше, щёлкните мимо страницы.' },

      // ── тема 2: функция без скобок
      { self: "Новое: функцию можно отдать слушателю по имени. Посмотрите на скобки и подумайте, когда она выполнится.", type: 'guess', demo: 'call', tag: 'как думаете', section: 'Без скобок', title: 'Со скобками <em>или без</em>?', lead: 'Новое: слушателю отдают имя функции.', minutes: 2, notes: 'Главное: hello() со скобками выполняется сразу при загрузке. Третья карточка показывает, что тогда достаётся слушателю.' },
      { id: 'call', focus: [[6, 6], [7, 7], [9, 12]], self: "Имя функции без скобок это сама функция, как на уроке 12 в `forEach`. Её отдают браузеру: «вызови, когда кликнут».\n\nСо скобками, `clearCart()`, функция выполнится прямо сейчас, при загрузке, а слушателю достанется её результат (`undefined`). По клику ничего не будет.\n\nМожно и обернуть в стрелочную, как в теме 1: её вызовут по клику, а внутри уже со скобками.", type: 'theory', tag: 'тема 2 из 5', section: 'Без скобок', title: 'Функцию отдают <em>без скобок</em>', lead: 'Вызовет её браузер, по клику.', minutes: 3,
        code: 'const btn = document.querySelector("#clear");\nfunction clearCart() {\n  console.log("Корзина пуста");\n}\n\nbtn.addEventListener("click", clearCart);   // ✓ по клику\nbtn.addEventListener("click", clearCart()); // ✗ сразу\n\n// ✓ или стрелочной, она тоже по клику:\nbtn.addEventListener("click", () => {\n  clearCart();\n});',
        items: [['Без скобок', '`clearCart` это сама функция: браузер вызовет её по клику.', 'callback — функция «на потом»'], ['Со скобками', '`clearCart()` сработает сразу при загрузке, слушателю достанется `undefined`.', 'invocation — вызов'], ['Стрелочная', '`() => { clearCart(); }` тоже функция: её вызовут по клику.', 'arrow function — стрелочная функция']],
        notes: 'Связь с forEach (урок 12): туда мы тоже отдавали функцию без вызова. Спросите: «что появится в консоли при загрузке из-за строки 7?» Ответ: «Корзина пуста», сразу.' },
      { self: "Откройте VS Code и напишите сами: функция `addTea` уже готова, отдайте её кнопке «Купить» у чая. Нажмите «Показать решение» и кликайте «Купить» у чая на слайде: сумма растёт.", type: 'try', tag: 'заполните пропуски', section: 'Без скобок', title: 'Чай <em>в корзину</em>', lead: 'Что отдать слушателю: со скобками или без?', minutes: 2, lang: 'js', file: 'script.js', zoom: 0.9,
        code: [['index.html', '<p>Сумма: <b id="total">0</b> сом</p>\n<button class="buy" data-price="180">Купить</button>']], task: 'Функция `addTea` прибавляет 180 к сумме. Пусть она выполняется по клику на первую кнопку «Купить». Нажмите два раза.',
        how: 'const total = document.querySelector("#total");\nfunction addTea() {\n  total.textContent = Number(total.textContent) + 180;\n  console.log("Сумма:", total.textContent);\n}\ndocument.querySelector(".buy").addEventListener("click", ___);', answer: 'const total = document.querySelector("#total");\nfunction addTea() {\n  total.textContent = Number(total.textContent) + 180;\n  console.log("Сумма:", total.textContent);\n}\ndocument.querySelector(".buy").addEventListener("click", addTea);', expect: ['Сумма: 180', 'Сумма: 360'], act: [['click', '.buy'], ['click', '.buy']],
        page: PAGE, pageOpen: run('const total = document.querySelector("#total");\nfunction addTea() {\n  total.textContent = Number(total.textContent) + 180;\n}\ndocument.querySelector(".buy").addEventListener("click", addTea);'), base: TRY_CSS,
        lines: [['addTea', 'без скобок: браузер вызовет по клику.'], ['Number(total.textContent)', 'на странице текст, превращаем в число.'], ['два клика', 'два вызова: 180, потом 360.']], notes: 'Спросите: «что будет, если написать addTea()?» Ответ: «Сумма: 180» сразу при загрузке, а клики ничего не делают.' },

      // ── тема 3: event и event.target
      { self: "Новое: обработчик получает объект с подробностями: что случилось и где. Подумайте, что выведется, и только потом откройте карточку.", type: 'guess', demo: 'target', tag: 'как думаете', section: 'Объект события', title: 'Какую кнопку <em>нажали</em>?', lead: 'Новое: event и event.target.', minutes: 2, notes: 'Третья карточка про список кнопок: пусть объяснят, почему ошибка. Четвёртая готовит тему 4: в dataset лежит текст.' },
      { id: 'target', focus: [[8, 10], [3, 3], [4, 5]], self: "У списка из `querySelectorAll` нет `addEventListener`, поэтому слушатель вешаем на каждую кнопку через `forEach`. Функция при этом одна: `buy`.\n\nКак `buy` узнаёт, какую кнопку нажали? Браузер передаёт в неё объект события, первый параметр `event`. В нём есть `event.target`: элемент, по которому кликнули.\n\nДальше с ним работаем как на уроке 15: читаем `dataset`, ставим `disabled`.", type: 'theory', tag: 'тема 3 из 5', section: 'Объект события', title: '<em>event.target</em>: какую кнопку нажали', lead: 'Одна функция на весь список.', minutes: 3,
        code: 'const buttons = document.querySelectorAll(".buy");\n\nfunction buy(event) {\n  console.log("Купили:", event.target.dataset.name);\n  event.target.disabled = true;\n}\n\nbuttons.forEach((button) => {\n  button.addEventListener("click", buy);\n});',
        items: [['Слушатель на каждую', 'У списка нет `addEventListener`, поэтому `forEach`.', 'NodeList — список элементов'], ['Объект события', 'Браузер передаёт в `buy` подробности клика: параметр `event`.', 'event object — объект события'], ['event.target', 'Кнопка, по которой кликнули: у кофе `dataset.name` это «Кофе».', 'target — цель события']],
        notes: 'Спросите: «нажали у какао, что выведется и какая кнопка выключится?» Если в кнопке есть вложенный тег (span), event.target может оказаться им: поэтому в кнопках курса текст без вложенных тегов.' },
      { self: "Откройте VS Code и напишите сами: функция `buy` одна на все кнопки «Купить». Нажмите «Показать решение» и покупайте на слайде: нажатая кнопка пишет «Куплено» и выключается.", type: 'try', tag: 'заполните пропуски', section: 'Объект события', title: 'Кнопка <em>«Куплено»</em>', lead: 'Как функция узнает, что нажали?', minutes: 2, lang: 'js', file: 'script.js', zoom: 0.9,
        code: [['index.html', '<button class="buy" data-name="Чай">Купить</button>\n<button class="buy" data-name="Кофе">Купить</button>\n<button class="buy" data-name="Какао">Купить</button>']], task: 'Одна функция `buy` для всех кнопок «Купить»: нажатая кнопка пишет «Куплено», выключается и выводит название товара. Нажмите у чая, потом у кофе.',
        how: 'function buy(___) {\n  event.___.textContent = "Куплено";\n  event.target.disabled = true;\n  console.log(event.target.dataset.name);\n}\ndocument.querySelectorAll(".buy").___((button) => {\n  button.addEventListener("click", buy);\n});',
        answer: 'function buy(event) {\n  event.target.textContent = "Куплено";\n  event.target.disabled = true;\n  console.log(event.target.dataset.name);\n}\ndocument.querySelectorAll(".buy").forEach((button) => {\n  button.addEventListener("click", buy);\n});', expect: ['Чай', 'Кофе'], act: [['click', '.buy[data-name="Чай"]'], ['click', '.buy[data-name="Кофе"]']],
        page: PAGE, pageOpen: run('function buy(event) {\n  event.target.textContent = "Куплено";\n  event.target.disabled = true;\n}\ndocument.querySelectorAll(".buy").forEach((button) => {\n  button.addEventListener("click", buy);\n});'), base: TRY_CSS,
        lines: [['buy(event)', 'браузер передаёт подробности клика.'], ['event.target', 'именно та кнопка, которую нажали.'], ['forEach', 'у списка нет addEventListener, вешаем на каждую.']], notes: 'Спросите: «почему выключилась только нажатая кнопка, а не все три?» Потому что event.target это одна кнопка.' },

      // ── тема 4: счётчик снаружи обработчика
      { self: "Новое: счётчик, который должен помнить клики. Подумайте, что выведется после трёх кликов, и только потом смотрите разбор.", type: 'quiz', vote: true, tag: 'как думаете', section: 'Счётчик', title: 'Сколько <em>лайков</em>?', lead: 'Новое: число, которое помнит клики.', minutes: 1,
        code: 'const like = document.querySelector("#like");\nlike.addEventListener("click", () => {\n  let likes = 0;\n  likes++;\n  console.log(likes);\n});\n// нажали 3 раза', question: 'Что выведется после трёх кликов?', choices: ['1, 2, 3', '1, 1, 1', '3', '0, 0, 0'], correct: 1,
        explain: 'Каждый клик запускает функцию заново, и `let likes = 0` тоже выполняется заново. Чтобы число копилось, его объявляют снаружи.', notes: 'Голосование до объяснения. Многие выберут «1, 2, 3». Не спорьте: на следующем слайде видно почему.' },
      { id: 'state', focus: [[3, 3], [6, 6], [7, 7]], self: "Обработчик запускается заново на каждый клик. Всё, что объявлено внутри него, тоже создаётся заново, поэтому счётчик внутри всегда начинается с нуля.\n\nСчётчик объявляют снаружи, до `addEventListener`. Эта строка выполнится один раз при загрузке, а обработчик при каждом клике меняет одну и ту же переменную.\n\nСама страница о переменной не знает: после `likes++` число на экране меняем через `textContent`.", type: 'theory', tag: 'тема 4 из 5', section: 'Счётчик', title: 'Счётчик <em>снаружи</em> обработчика', lead: 'Помнит число между кликами.', minutes: 3,
        code: 'const like = document.querySelector("#like");\nconst likesText = document.querySelector("#likes");\nlet likes = 0;\n\nlike.addEventListener("click", () => {\n  likes++;\n  likesText.textContent = likes;\n});',
        items: [['Снаружи', '`let likes = 0` выполнится один раз.', 'state — состояние'], ['Каждый клик', '`likes++` меняет ту же переменную: 1, 2, 3.', 'increment — плюс один'], ['Показать', 'Число на страницу пишем через `textContent`.', 'render — показать на странице']],
        notes: 'Вернитесь к голосованию: «почему там было 1, 1, 1?» Пусть ответят словами: let внутри выполняется на каждый клик. Это пригодится в домашнем задании (счётчик − и +).' },
      { self: "Откройте VS Code и напишите сами: два числа, количество и сумма. Нажмите «Показать решение» и покупайте на слайде: числа вверху растут.", type: 'try', tag: 'заполните пропуски', section: 'Счётчик', title: 'Корзина: <em>штуки и сумма</em>', lead: 'Как прибавить единицу и цену кнопки?', minutes: 2, lang: 'js', file: 'script.js', zoom: 0.9,
        code: [['index.html', '<b id="count">0</b> шт.\n<b id="total">0</b> сом\n<button class="buy" data-price="180">Купить</button>\n<button class="buy" data-price="250">Купить</button>']], task: 'Каждый клик по «Купить»: +1 к количеству и цена кнопки к сумме. Покажите оба числа на странице. Купите чай, потом кофе.',
        how: 'let count = 0;\nlet total = 0;\ndocument.querySelectorAll(".buy").forEach((button) => {\n  button.addEventListener("click", (event) => {\n    count___;\n    total += ___(event.target.dataset.price);\n    document.querySelector("#count").textContent = ___;\n    document.querySelector("#total").textContent = total;\n    console.log(count, total);\n  });\n});',
        answer: 'let count = 0;\nlet total = 0;\ndocument.querySelectorAll(".buy").forEach((button) => {\n  button.addEventListener("click", (event) => {\n    count++;\n    total += Number(event.target.dataset.price);\n    document.querySelector("#count").textContent = count;\n    document.querySelector("#total").textContent = total;\n    console.log(count, total);\n  });\n});', expect: ['1 180', '2 430'], act: [['click', '.buy[data-name="Чай"]'], ['click', '.buy[data-name="Кофе"]']],
        page: PAGE, pageOpen: run('let count = 0;\nlet total = 0;\ndocument.querySelectorAll(".buy").forEach((button) => {\n  button.addEventListener("click", (event) => {\n    count++;\n    total += Number(event.target.dataset.price);\n    document.querySelector("#count").textContent = count;\n    document.querySelector("#total").textContent = total;\n  });\n});'), base: TRY_CSS,
        lines: [['let count = 0', 'снаружи: помнит число между кликами.'], ['Number(…)', 'в dataset текст, для суммы нужно число.'], ['textContent = count', 'показываем новое число на странице.']], notes: 'Спросите: «что будет, если let count = 0 перенести внутрь?» Ответ: всегда «1 шт.». А без Number строки склеятся: «0180250».' },

      // ── тема 5: ввод, клавиши, мышь
      { self: "Новое: события поля ввода, клавиатуры и мыши. Подумайте, что выведется, и только потом откройте карточку.", type: 'guess', demo: 'input', tag: 'как думаете', section: 'Ввод и клавиши', title: 'Что <em>напечатали</em>?', lead: 'Новое: input, keydown и mouseenter.', minutes: 2, notes: 'Вторая карточка повторяет урок про типы: value это строка, получится «510».' },
      { id: 'input', focus: [[2, 4], [5, 9], [11, 14]], self: "`\"input\"` срабатывает на каждую букву в поле. Текст в поле лежит в `promo.value`, это всегда строка.\n\n`\"keydown\"` значит «нажали клавишу». Какую, видно в `event.key`: `\"Enter\"`, `\"Escape\"`, `\"a\"`.\n\n`\"mouseenter\"`: мышь зашла на элемент, `\"mouseleave\"`: ушла. На оба события отдаём одну функцию `hover`: она переключает класс, и карточка подсвечивается, пока мышь на ней.", type: 'theory', tag: 'тема 5 из 5', section: 'Ввод и клавиши', title: '<em>input</em>, <em>keydown</em> и мышь', lead: 'Поле, клавиши и мышь.', minutes: 3,
        code: 'const promo = document.querySelector("#promo");\npromo.addEventListener("input", () => {\n  console.log(promo.value);\n});\npromo.addEventListener("keydown", (event) => {\n  if (event.key === "Enter") {\n    console.log("Применяем: " + promo.value);\n  }\n});\n\nconst card = document.querySelector(".card");\nconst hover = () => card.classList.toggle("hover");\ncard.addEventListener("mouseenter", hover);\ncard.addEventListener("mouseleave", hover);',
        items: [['Ввод в поле', '`"input"` срабатывает на каждую букву, `value` это строка.', 'value — значение поля'], ['Клавиша', '`"keydown"`: нажали клавишу, `event.key`: какую.', 'key — клавиша'], ['Мышь', '`"mouseenter"`: мышь зашла, `"mouseleave"`: ушла.', 'hover — наведение']],
        notes: '"change" срабатывает реже: когда ушли из поля. Для живого обновления нужен "input".' },
      { self: "Откройте VS Code и напишите сами. Нажмите «Показать решение», впишите на слайде COFFEE в поле промокода (рамка станет зелёной) и нажмите Enter.", type: 'try', tag: 'заполните пропуски', section: 'Ввод и клавиши', title: 'Промокод <em>COFFEE</em>', lead: 'Какие события и какое свойство вписать?', minutes: 2, lang: 'js', file: 'script.js', zoom: 1.3,
        code: [['index.html', '<input id="promo" placeholder="Промокод">']], task: 'Когда в поле ровно COFFEE, подсветить поле классом `ok`. По Enter вывести слово «Применяем:» и текст поля.',
        how: 'const promo = document.querySelector("#promo");\npromo.addEventListener("___", () => {\n  if (promo.value === "COFFEE") {\n    promo.classList.add("ok");\n  }\n});\npromo.addEventListener("___", (event) => {\n  if (event.___ === "Enter") {\n    console.log("Применяем: " + promo.value);\n  }\n});',
        answer: 'const promo = document.querySelector("#promo");\npromo.addEventListener("input", () => {\n  if (promo.value === "COFFEE") {\n    promo.classList.add("ok");\n  }\n});\npromo.addEventListener("keydown", (event) => {\n  if (event.key === "Enter") {\n    console.log("Применяем: " + promo.value);\n  }\n});', expect: ['Применяем: COFFEE'], act: [['input', '#promo', 'COFFEE'], ['keydown', '#promo', 'Enter']],
        page: PROMO, pageOpen: run('const promo = document.querySelector("#promo");\npromo.addEventListener("input", () => {\n  if (promo.value === "COFFEE") {\n    promo.classList.add("ok");\n  }\n});', PROMO), base: TRY_CSS,
        lines: [['"input"', 'на каждую букву проверяем поле.'], ['promo.value === "COFFEE"', 'текст в поле совпал.'], ['event.key === "Enter"', 'нажали именно Enter.']], notes: 'После решения щёлкните в поле на слайде и напечатайте COFFEE: рамка станет зелёной на последней букве.' },

      { id: 'debug', self: "Шесть типичных ошибок с событиями. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.", type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не реагирует</em>?', lead: 'Сначала причина словами, потом исправление.', minutes: 3, notes: 'Требуйте называть причину словами.' },
      { type: 'type', tag: 'на время', section: 'Практика', title: 'Печатаем <em>код</em>', lead: 'Код из тем урока: наберите его сами и сравните с прошлым разом.', minutes: 5, self: "Наберите код в поле под ним, пока идёт время. Ещё не набранное — бледное, верно набранное — ярким цветом, ошибка — красным. Отступы в начале строк можно не ставить. Результат — знаков в минуту: в следующий раз сравните с собой.", notes: 'Выберите время на код (− и +) и нажмите «Старт» — у всех пойдёт время; самим печатать не нужно. Под кодом видно, кто сколько набрал. «Закончить» — остановить раньше, «Следующий код» — дальше. Цель — привычка печатать код быстро, а не соревнование: результат каждый видит только свой.' },
      { self: "В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code, а `index.html` — в браузере. Консоль: F12 → Console. HTML и CSS не трогаем — весь код в `script.js`. «Как:» — заготовка: вместо ___ впишите своё.\n\nПосле каждого шага: Ctrl+S → F5 → выполните «Действие» из ТЗ и сверьте консоль.", type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Корзина <em>кофейни</em>', lead: 'Решите до шага: какое событие, на каком элементе.', minutes: 24, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете. После каждого шага: Ctrl+S → F5 → «Действие» → сверить консоль. Сценарий — teacher/JOINT-GUIDE.md.' },
      { self: "Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока: так преподаватель увидит, что тема закрыта. Дальше самостоятельная работа и домашнее задание.", type: 'end', section: 'Итог', minutes: 3, notes: 'Пусть каждый про себя ответит на 5 пунктов. Потом тест урока. Домашнее задание: счётчик и избранное.' },
      { self: "Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).", type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>', lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: "Дополнительное задание: лампа и приветствие. Те же приёмы на другой странице. Перед каждым шагом спросите себя: какое событие? на каком элементе? что в event.target?\n\nПодсказка «Как:» есть только в первом шаге — дальше пишите сами.", type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Лампа <em>и приветствие</em>', lead: 'Те же приёмы на другой странице.', minutes: 16, notes: 'Для тех, кто сделал практику урока раньше. Спрашивайте: «какое событие?», «на каком элементе?», «что в event.target?».' },
    ],
    bugs: [
      { title: 'Меню открылось само', problem: 'Хотели открывать меню по клику, а оно открылось сразу при загрузке, и клик не работает.', ask: 'Что передали слушателю?', task: 'Меню открывается по клику.', got: 'Открылось сразу при загрузке, клик не работает.', bad: 'const btn = document.querySelector("#open");\nconst menu = document.querySelector("#menu");\nconst showMenu = () => { menu.hidden = false; };\nbtn.addEventListener("click", showMenu());', good: 'const btn = document.querySelector("#open");\nconst menu = document.querySelector("#menu");\nconst showMenu = () => { menu.hidden = false; };\nbtn.addEventListener("click", showMenu);', why: 'Со скобками функция выполнилась при загрузке. Слушателю передаём саму функцию, без `()`.' },
      { title: 'Кнопки не слушают', problem: 'Хотели, чтобы каждая кнопка «Купить» реагировала на клик, а получили TypeError.', ask: 'Почему у списка кнопок нет addEventListener?', task: 'Каждая кнопка «Купить» реагирует на клик.', got: 'TypeError: btns.addEventListener is not a function.', bad: 'const btns = document.querySelectorAll(".buy");\nconst buy = () => console.log("Куплено");\nbtns.addEventListener("click", buy);', good: 'const btns = document.querySelectorAll(".buy");\nconst buy = () => console.log("Куплено");\nbtns.forEach((b) => b.addEventListener("click", buy));', why: 'У списка из `querySelectorAll` нет `addEventListener`. Вешаем на каждую кнопку через `forEach`.' },
      { title: 'Клик не работает', problem: 'Хотели запускать функцию по клику, а ничего не происходит, ошибок нет.', ask: 'Как правильно называется событие?', task: 'Клик по кнопке выводит «Клик!».', got: 'Ничего не происходит, ошибок нет.', bad: 'const btn = document.querySelector("button");\nbtn.addEventListener("onclick", () => console.log("Клик!"));', good: 'const btn = document.querySelector("button");\nbtn.addEventListener("click", () => console.log("Клик!"));', why: 'Имя события пишут без «on»: `"click"`, `"input"`, `"keydown"`. Ошибки не будет, просто не сработает.' },
      { title: 'Счётчик застыл', problem: 'Хотели, чтобы каждый клик увеличивал счётчик, а всегда 1.', ask: 'Где должен жить счётчик?', task: 'Каждый клик прибавляет к счётчику 1.', got: 'Всегда 1.', bad: 'const btn = document.querySelector("button");\nbtn.addEventListener("click", () => {\n  let count = 0;\n  count++;\n  console.log(count);\n});', good: 'const btn = document.querySelector("button");\nlet count = 0;\nbtn.addEventListener("click", () => {\n  count++;\n  console.log(count);\n});', why: 'Переменная внутри функции создаётся заново при каждом клике. Состояние храним снаружи.' },
      { title: 'Число склеилось', problem: 'Ввели в поле 5, хотели вывести 15, а вывелось «510».', ask: 'Что лежит в input.value?', task: 'Ввели 5, вывести 15.', got: 'Вывелось «510».', bad: 'const input = document.querySelector("input");\ninput.addEventListener("input", () => {\n  console.log(input.value + 10);\n});', good: 'const input = document.querySelector("input");\ninput.addEventListener("input", () => {\n  console.log(Number(input.value) + 10);\n});', why: '`input.value` всегда строка. Для расчётов нужен `Number()`.' },
      { title: 'Кнопка не найдена', problem: 'Хотели, чтобы кнопка реагировала на клик, а получили «Cannot read properties of null».', ask: 'Почему кнопка не нашлась?', task: 'Кнопка реагирует на клик.', got: 'Cannot read properties of null (reading \'addEventListener\').', bad: '<head>\n  <script src="script.js"></script>\n</head>', good: '<head>\n  <script src="script.js" defer></script>\n</head>', why: 'Без `defer` скрипт выполнился раньше, чем браузер прочитал кнопку. Её ещё нет, и `null.addEventListener` даёт ошибку.', lang: 'html', lint: { parse: false } },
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
      ['Список элементов', 'NodeList', '«нод-лист»', 'querySelectorAll(".buy")'],
      ['Тип события', 'event type', '«тип»', 'event.type'],
      ['Клавиша', 'key', '«кей»', 'event.key === "Enter"'],
      ['Значение поля', 'value', '«вэлью»', 'input.value'],
      ['Ввод', 'input event', '«инпут»', '"input"'],
      ['Нажатие клавиши', 'keydown', '«кейдаун»', '"keydown"'],
      ['Наведение', 'mouseenter · hover', '«ховер»', '"mouseenter"'],
      ['Состояние', 'state', '«стейт»', 'let count = 0'],
    ],

    summary: [
      ['Слушатель', 'addEventListener', ['`el.addEventListener("click", fn)`.', 'Функция выполняется при каждом событии.', 'Имя события без «on».']],
      ['Функция', 'callback', ['Передаём без скобок: `fn`, не `fn()`.', 'Или стрелочную прямо на месте.', 'Код после слушателя выполнится раньше клика.']],
      ['Объект события', 'event', ['`function buy(event)`: первый параметр.', '`event.target`: элемент, по которому кликнули.', '`event.type`: тип, `event.key`: клавиша.']],
      ['Много кнопок', 'forEach', ['`list.forEach((b) => b.addEventListener(…))`.', 'У списка нет `addEventListener`.', 'Какую нажали, видно в `event.target`.']],
      ['Счётчик', 'state', ['Переменная снаружи обработчика помнит число.', 'Внутри она создаётся заново на каждый клик.', 'Поменяли число, обновили `textContent`.']],
      ['Ввод и мышь', 'input · keydown · mouseenter', ['`"input"` на каждую букву, `value` это строка.', '`event.key === "Enter"`: нажали Enter.', '`"mouseenter"` и `"mouseleave"`: мышь зашла и ушла.']],
    ],
    exceptions: [
      '`addEventListener("click", fn())`: функция выполнится сразу, а не по клику.',
      '`"onclick"` неверное имя, правильно `"click"`. Ошибки не будет, просто тишина.',
      'У списка из `querySelectorAll` нет `addEventListener`, только через `forEach`.',
      '`let count = 0` внутри обработчика сбрасывается при каждом клике.',
      '`input.value` это строка: `"5" + 10` даёт `"510"`.',
      '`"change"` срабатывает, когда ушли из поля, `"input"` на каждую букву.',
      'Без `defer` кнопка ещё не найдена: `Cannot read properties of null (reading \'addEventListener\')`.',
      'Код после `addEventListener` выполняется сразу, обработчик потом.',
      'Повесили слушателя дважды: функция сработает два раза на один клик.',
    ],
  };
})();
