/* JavaScript #14. DOM: поиск элементов — первый урок, где JS работает со страницей. */
(() => {
  // Одна страница на весь урок: витрина кофейни
  const SHOP = '<h1>Витрина «Утро»</h1>\n<p>В корзине: <span id="count">0</span></p>\n<main class="catalog">\n  <article class="card">\n    <h2>Чай</h2>\n    <span class="price">180</span>\n    <button>Купить</button>\n  </article>\n  <article class="card">\n    <h2>Кофе</h2>\n    <span class="price">250</span>\n    <button>Купить</button>\n  </article>\n  <article class="card sale">\n    <h2>Какао</h2>\n    <span class="price">220</span>\n    <button>Купить</button>\n  </article>\n</main>';
  const SHOP_CSS = 'h1{margin:0 0 4px;font-size:30px;letter-spacing:-.02em}p{margin:0 0 16px;color:#555}#count{display:inline-block;min-width:22px;padding:0 6px;border-radius:6px;background:#f1efe8;text-align:center;font-weight:700}'
    + '.catalog{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}.card{border:1px solid #e4e2da;border-radius:14px;padding:14px;background:#fffdf8}.card h2{margin:0 0 6px;font-size:20px}'
    + '.price{display:block;font-weight:800;font-size:18px;margin-bottom:10px}.price::after{content:" сом";font-weight:500;color:#888}.card button{border:0;border-radius:9px;padding:7px 12px;background:#1d1f24;color:#fff;font:600 13px Inter,sans-serif}'
    + '.sale{background:#fff4e6;border-color:#f3c99a}.sale h2::after{content:" −10%";color:#c2531d;font-size:14px}';

  window.LESSON = {
    track: 'js', n: 14, title: 'DOM: поиск элементов',
    methods: ['getElementsByClassName', 'NodeList', 'HTMLElement'],
    materials: {
      joint: { title: 'Вместе: ревизия витрины', files: ['script.js', 'index.html', 'style.css'] },
      solo: { title: 'Самостоятельно: плейлист', files: ['script.js', 'index.html', 'style.css'] },
      homework: { title: 'Домашнее задание: отчёт по меню кафе', files: ['script.js', 'index.html', 'style.css'] },
    },
    platform: {
      homework: `«Отчёт по меню кафе»

Страница меню уже свёрстана. Нужно с помощью JavaScript найти на ней элементы и собрать отчёт в консоли: сколько блюд, сколько стоит всё меню, средняя цена, вегетарианские блюда и что на странице не найдено.

Как делать:
1. Скачайте homework.zip и распакуйте.
2. Откройте папку в VS Code, а index.html — в браузере. Консоль: F12 → Console.
3. HTML и CSS не трогаем. Весь код — в script.js, под каждым шагом ТЗ.
4. После каждого шага: Ctrl+S → F5 → сверьте вывод с «Проверкой».

Что нужно сделать (9 шагов):
• найти заголовок и текст по селектору querySelector;
• найти все блюда через querySelectorAll и посчитать их;
• вывести названия блюд через forEach;
• посчитать сумму и среднюю цену — тексты со страницы превратить в числа;
• найти блюда по двум классам сразу;
• найти самое дешёвое блюдо;
• безопасно обработать элемент, которого на странице нет (null).

В конце файла письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'JS видит<br><span>страницу</span>',
      sub: 'DOM: как HTML превращается в дерево объектов и как найти на странице любой элемент — один или все сразу.',
      pills: ['DOM', 'document', 'querySelector', 'querySelectorAll', 'null', 'NodeList', 'textContent', 'defer'],
      console: [['querySelector("h1")', '<h1>', 'element'], ['querySelector("#count")', '<span>', 'element'], ['querySelectorAll(".card").length', '3', 'number'], ['querySelector(".nope")', 'null', 'null']],
      input: 'document.querySelector("h1").textContent',
    },
    end: {
      h1: 'Сначала найти.<br><em>Потом менять.</em>',
      p: 'DOM — дерево объектов из HTML. querySelector находит первый элемент или null, querySelectorAll — все, в виде NodeList. Тексты со страницы — всегда строки.',
      tags: ['document.querySelector(".card")', 'querySelectorAll(".price")', 'el.textContent', 'null → проверить', '<script defer>'],
      next: 'DOM: изменение страницы — textContent, classList, style и атрибуты. Найденное начнём менять.',
    },

    tree: {
      shop: {
        // компактнее, чем SHOP: заголовок и цена карточки в одной строке — код помещается без прокрутки
        html: SHOP.replace(/\n    <button>Купить<\/button>/g, '').replace(/<\/h2>\n    <span/g, '</h2> <span'),
        steps: [
          { label: 'Из HTML браузер строит дерево: каждый тег — узел-объект.', term: 'DOM — Document Object Model' },
          { line: 3, sel: 'main', label: '`main` — родитель трёх карточек, карточки — его дети.', term: 'parent / child — родитель / ребёнок' },
          { line: 1, sel: 'h1', label: '`h1` на странице один — найти его просто.', term: 'element — элемент страницы' },
          { line: [4, 7, 10], sel: '.card', all: true, label: '`.card` — три элемента, номера по порядку: 0, 1, 2.', term: 'class selector — селектор класса' },
          { line: 2, sel: '#count', label: '`#count` — по id. id на странице уникален.', term: 'id selector — селектор id' },
          { line: [5, 8, 11], sel: '.card .price', all: true, label: '`.card .price` — цена внутри карточки: пробел = «внутри».', term: 'descendant selector — вложенный селектор' },
          { line: 10, sel: '.card.sale', label: '`.card.sale` без пробела — один элемент с двумя классами.', term: 'compound selector — составной селектор' },
        ],
      },
    },

    dom: {
      one: {
        html: SHOP, css: SHOP_CSS,
        code: 'const title = document.querySelector("h1");\nconst count = document.querySelector("#count");\nconst firstCard = document.querySelector(".card");\nconst firstPrice = document.querySelector(".card .price");\n\nconsole.log(title.textContent);\nconsole.log(count.textContent);\nconsole.log(firstPrice.textContent);\nconsole.log(typeof firstPrice.textContent);',
        steps: [
          { line: 1, sel: 'h1', logs: [], label: '`document` — вся страница. `querySelector("h1")` ищет по CSS-селектору и возвращает ПЕРВЫЙ подходящий элемент.', term: 'document — объект страницы' },
          { line: 2, sel: '#count', logs: [], label: 'По id — с решёткой, как в CSS: `"#count"`.' },
          { line: 3, sel: '.card', logs: [], label: 'Карточек три, но `querySelector` вернёт только первую — «Чай».', term: 'first match — первое совпадение' },
          { line: 4, sel: '.card .price', logs: [], label: 'Цена внутри карточки. Снова первая — 180.' },
          { line: 6, sel: 'h1', logs: [['Витрина «Утро»', 'string']], label: '`textContent` — текст внутри элемента.', term: 'textContent — текстовое содержимое' },
          { line: 7, sel: '#count', logs: [['Витрина «Утро»', 'string'], ['0', 'string']], label: 'В корзине — «0». Но это не число…' },
          { line: 8, sel: '.card .price', logs: [['Витрина «Утро»', 'string'], ['0', 'string'], ['180', 'string']], label: 'Цена — тоже текст.' },
          { line: 9, sel: '.card .price', logs: [['Витрина «Утро»', 'string'], ['0', 'string'], ['180', 'string'], ['string', 'string']], label: 'Всё, что берём со страницы, — строки. Для расчётов — `Number()` (урок 2!).', term: 'string from DOM — текст со страницы' },
        ],
      },
      none: {
        html: SHOP, css: SHOP_CSS,
        code: 'const price = document.querySelector(".prise");\nconsole.log(price);\n\nconsole.log(price.textContent);\n\n// исправление\nconst real = document.querySelector(".price");\nconsole.log(real.textContent);',
        steps: [
          { line: 1, sel: '.prise', logs: [], label: 'Опечатка: `.prise` вместо `.price`. На странице такого класса нет — ничего не подсветилось.' },
          { line: 2, sel: '.prise', logs: [['null', 'null']], label: 'Ничего не нашлось — `querySelector` вернул `null`. Ошибки пока нет!', term: 'null — ничего не найдено' },
          { line: 4, sel: '.prise', logs: [['null', 'null'], ["Uncaught TypeError: Cannot read properties of null (reading 'textContent')", 'error']], label: 'А вот теперь ошибка: у `null` нет свойств. Самая частая ошибка в работе с DOM — запомните её текст.', term: 'TypeError — ошибка типа' },
          { line: 7, sel: '.price', logs: [['null', 'null'], ["Uncaught TypeError: Cannot read properties of null (reading 'textContent')", 'error']], label: 'Исправили селектор — элемент нашёлся.' },
          { line: 8, sel: '.price', logs: [['null', 'null'], ["Uncaught TypeError: Cannot read properties of null (reading 'textContent')", 'error'], ['180', 'string']], label: 'Видите «reading textContent of null»? Ищите опечатку в селекторе или проверьте, что HTML уже загружен.' },
        ],
      },
      all: {
        html: SHOP, css: SHOP_CSS,
        code: 'const cards = document.querySelectorAll(".card");\nconsole.log(cards.length);\nconsole.log(cards[1].textContent);\n\nconst prices = document.querySelectorAll(".price");\nlet sum = 0;\nprices.forEach((p) => {\n  sum += Number(p.textContent);\n});\nconsole.log(sum);',
        steps: [
          { line: 1, sel: '.card', all: true, logs: [], label: '`querySelectorAll` находит ВСЕ подходящие элементы и возвращает их списком.', term: 'NodeList — список элементов' },
          { line: 2, sel: '.card', all: true, logs: [['3', 'number']], label: '`length` — сколько нашлось. Как у массива.' },
          { line: 3, sel: '.card:nth-of-type(2)', logs: [['3', 'number'], ['Кофе 250 Купить', 'string']], label: 'Доступ по индексу `[1]` — вторая карточка. `textContent` карточки собирает весь текст внутри.' },
          { line: 5, sel: '.price', all: true, logs: [['3', 'number'], ['Кофе 250 Купить', 'string']], label: 'Все цены на странице.' },
          { line: 6, sel: '.price', all: true, logs: [['3', 'number'], ['Кофе 250 Купить', 'string']], label: 'Копилка для суммы — как в уроке про циклы.' },
          { line: 8, sel: '.price', all: true, logs: [['3', 'number'], ['Кофе 250 Купить', 'string']], label: '`forEach` есть у NodeList. Каждую цену превращаем в число и добавляем: 180 + 250 + 220.', term: 'forEach — перебор списка' },
          { line: 10, sel: '.price', all: true, logs: [['3', 'number'], ['Кофе 250 Купить', 'string'], ['650', 'number']], label: 'Сумма всех цен со страницы — 650. Без `Number()` получили бы склейку `"0180250220"`.' },
        ],
      },
    },

    guess: {
      main: {
        prompt: 'что вернёт?', cols: 4,
        items: [['qs("h1")', '<h1> — элемент', 'element'], ['qsa(".card").length', '3', 'number'], ['qs("card")', 'null — нет тега <card>', 'null'], ['qs("#count").textContent', '"0" — строка', 'string'],
          ['qs(".nope")', 'null', 'null'], ['qsa(".nope")', 'пустой NodeList', 'nodelist'], ['qsa(".nope").length', '0', 'number'], ['qs(".price").textContent', '"180" — строка', 'string']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 1, notes: 'Урок 14 — переломный: 13 уроков JS работал только в консоли, сегодня он впервые «видит» страницу. Сегодня только ищем элементы и читаем их текст; менять страницу — на следующем уроке. План: 5 — разминка, 40 — теория с демо, 25 — вместе, 15 — сами, 5 — шпаргалка.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>find</em>', lead: 'Прошлые уроки: массивы и поиск.', minutes: 2,
        code: 'const cards = [\n  { title: "Чай", price: 180 },\n  { title: "Кофе", price: 250 },\n];\nconst found = cards.find((c) => c.price > 200);\nconsole.log(found.title);', question: 'Что выведется?', choices: ['Чай', 'Кофе', 'undefined', 'Ошибка'], correct: 1,
        explain: '`find` возвращает первый подходящий элемент — «Кофе». Сегодня будем так же искать, только не в массиве, а на странице.', notes: 'Подводка: find — первый найденный или undefined. querySelector — первый найденный или null. Очень похожая логика.' },
      { type: 'theory', tag: 'dom', section: 'Что такое DOM', title: 'HTML → <em>дерево объектов</em>', lead: 'Браузер не хранит HTML как текст. Он строит дерево, и каждый тег становится объектом.', minutes: 3, lang: 'html', file: 'index.html', codeTitle: 'HTML',
        code: '<h1>Витрина «Утро»</h1>\n<main class="catalog">\n  <article class="card">\n    <h2>Чай</h2>\n    <span class="price">180</span>\n  </article>\n</main>\n\n<!-- браузер превращает это в дерево:\n     document → body → main → article → h2 -->',
        items: [['DOM', 'Модель документа: дерево объектов, которое браузер строит из HTML. JS работает именно с ним.', 'DOM — Document Object Model'], ['Элемент — объект', 'У каждого элемента есть свойства: `textContent`, `id`, `className` — как у объектов из урока 10.', 'element — элемент'], ['document', 'Вход в дерево. Отсюда начинаем любой поиск.', 'document — объект страницы']],
        notes: 'Аналогия: HTML — чертёж дома, DOM — построенный дом, в котором можно открывать двери. JS не читает чертёж — он ходит по дому.' },
      { type: 'tree', demo: 'shop', tag: 'дерево', section: 'Что такое DOM', title: 'Как браузер видит <em>страницу</em>', lead: 'Слева HTML, справа — дерево. Жмите «Следующий шаг»: подсветятся найденные узлы.', minutes: 4, notes: 'Сначала пусть ученики сами покажут на дереве родителя и детей. Затем пройдите селекторы — это повторение CSS, но теперь они нужны в JS.' },
      { type: 'theory', tag: 'querySelector', section: 'querySelector', title: '<em>querySelector</em> — найти один', lead: 'Селектор — как в CSS. Возвращает первый подходящий элемент.', minutes: 3,
        code: 'document.querySelector("h1");          // по тегу\ndocument.querySelector(".card");       // по классу\ndocument.querySelector("#count");      // по id\ndocument.querySelector(".card .price");// внутри\ndocument.querySelector(".card.sale");  // два класса\n\n// результат кладём в переменную\nconst title = document.querySelector("h1");',
        items: [['Строка-селектор', 'В кавычках, как в CSS: точка — класс, решётка — id, пробел — «внутри».', 'CSS selector — CSS-селектор'], ['Только первый', 'Подходит несколько — вернётся первый сверху.', 'first match — первое совпадение'], ['В переменную', 'Найденный элемент сохраняем в `const` и дальше работаем с ним.', 'reference — ссылка на элемент']],
        notes: 'Подчеркните: элемент в переменной — это ссылка на объект на странице (урок 13!). Изменим через переменную — изменится страница. Это на следующем уроке.' },
      { type: 'dom', demo: 'one', tag: 'по шагам', section: 'querySelector', title: 'Находим и <em>читаем</em>', lead: 'Слева код. Справа — что нашлось на странице и что в консоли.', minutes: 4, notes: 'На каждом шаге спрашивайте до клика: «что подсветится?». На последнем — главный вывод: со страницы всегда приходят строки.' },
      { type: 'cards', tag: 'селекторы', section: 'querySelector', title: 'Пять <em>селекторов</em> на каждый день', lead: 'Всё как в CSS — те же правила.', minutes: 2,
        cards: [['h1', 'по тегу', '"h1" · "button"', 'Все такие теги. Первый — `querySelector`.', '`qs("h1")`', '#7b45d6'], ['.card', 'по классу', '".card" · ".price"', 'Точка перед именем класса.', '`qs(".card")`', '#3f8a12'], ['#count', 'по id', '"#count" · "#total"', 'Решётка. id на странице один.', '`qs("#count")`', '#c2531d'], ['.a .b', 'внутри', '".card .price"', 'Пробел — «где-то внутри».', '`qs(".card h2")`', '#1d7fb8'], ['.a.b', 'два класса', '".card.sale"', 'Без пробела — у одного элемента.', '`qs(".card.sale")`', '#c8364a']],
        notes: 'В карточках `qs` — сокращение для `document.querySelector`, только на слайде. В коде пишем полностью.' },
      { type: 'quiz', tag: 'проверка', section: 'querySelector', title: 'Какая <em>цена</em>?', lead: 'На странице три карточки: 180, 250, 220.', minutes: 1,
        code: 'const price = document.querySelector(".price");\nconsole.log(price.textContent);', question: 'Что выведется?', choices: ['180', '650', '220', '["180", "250", "220"]'], correct: 0,
        explain: '`querySelector` возвращает только ПЕРВЫЙ подходящий элемент — цену «Чая», `"180"`. Чтобы получить все — `querySelectorAll`.', notes: '' },
      { type: 'theory', tag: 'null', section: 'null', title: 'Не нашлось — <em>null</em>', lead: 'Самая частая ошибка новичков в DOM. Разберём, откуда она.', minutes: 3,
        code: 'const box = document.querySelector(".nope");\nconsole.log(box);           // null\n\nbox.textContent;\n// TypeError: Cannot read properties\n// of null (reading \'textContent\')\n\nif (box === null) {\n  console.log("Элемент не найден");\n}',
        items: [['null — пусто', '`querySelector` ничего не нашёл → `null`. Сам по себе он не ошибка.', 'null — ничего не найдено'], ['Ошибка — потом', 'Ошибка возникает, когда у `null` просим свойство: `null.textContent`.', 'TypeError — ошибка типа'], ['Причины', 'Опечатка в селекторе, забыли точку или решётку, скрипт запустился раньше HTML.', 'debugging — отладка']],
        notes: 'Пусть запишут фразу «Cannot read properties of null» в тетрадь: увидел — проверяй селектор и место подключения скрипта.' },
      { type: 'dom', demo: 'none', tag: 'ошибка', section: 'null', title: 'Ошибка <em>по шагам</em>', lead: 'Одна буква в селекторе — и скрипт падает.', minutes: 3, notes: 'Обратите внимание: ошибка возникает не на строке поиска, а на строке, где читаем свойство. Это сбивает с толку — поэтому смотрим, ЧТО было null.' },
      { type: 'theory', tag: 'querySelectorAll', section: 'querySelectorAll', title: '<em>querySelectorAll</em> — найти все', lead: 'Возвращает список всех совпадений — NodeList. Он похож на массив, но не совсем.', minutes: 3,
        code: 'const cards = document.querySelectorAll(".card");\n\ncards.length;            // 3\ncards[0];                // первая карточка\ncards.forEach((card) => console.log(card));\n\ncards.map(...)           // ✗ у NodeList нет map\n[...cards].map(...)      // ✓ превратили в массив\nArray.from(cards).filter(...) // ✓ тоже можно',
        items: [['NodeList', 'Список элементов. Есть `length`, индексы `[0]` и `forEach`.', 'NodeList — список узлов'], ['Не массив', 'Нет `map`, `filter`, `find`. Нужны — превращаем: `[...cards]` или `Array.from(cards)`.', 'array-like — похож на массив'], ['Ничего не нашлось', 'Вернётся ПУСТОЙ список с `length` 0, а не `null`.', 'empty NodeList — пустой список']],
        notes: 'Связь с уроком 13: [...cards] — тот самый spread. Здесь он делает настоящий массив из списка.' },
      { type: 'dom', demo: 'all', tag: 'по шагам', section: 'querySelectorAll', title: 'Все цены — <em>в одну сумму</em>', lead: 'Находим все элементы и проходим по ним forEach.', minutes: 4, notes: 'Спросите перед последним шагом: «что будет без Number?» — склейка строк, как в уроке 2.' },
      { type: 'quiz', tag: 'проверка', section: 'querySelectorAll', title: 'Почему <em>ошибка</em>?', lead: 'Хотели получить массив названий.', minutes: 1,
        code: 'const titles = document.querySelectorAll(".card h2");\nconst names = titles.map((t) => t.textContent);', question: 'Почему этот код упадёт с ошибкой?', choices: ['Селектор неверный', 'У NodeList нет метода map', 'textContent не существует', 'Нужно querySelector'], correct: 1,
        explain: 'У NodeList нет `map`. Решение: `[...titles].map(...)`.', notes: 'Ошибка в консоли: titles.map is not a function.' },
      { type: 'theory', tag: 'свойства', section: 'Свойства', title: 'Что можно <em>прочитать</em>', lead: 'Найденный элемент — объект. У него много свойств.', minutes: 2,
        code: 'const card = document.querySelector(".card.sale");\n\ncard.textContent    // "Какао 220 Купить"\ncard.className      // "card sale"\ncard.tagName        // "ARTICLE"\ncard.children.length // 3 — дочерних элемента\n\nconst count = document.querySelector("#count");\ncount.id            // "count"\nNumber(count.textContent) // 0 — уже число',
        items: [['textContent', 'Весь текст внутри элемента и его детей.', 'textContent — текст'], ['className, id, tagName', 'Класс, id и имя тега — строками. Тег — заглавными буквами.', 'properties — свойства'], ['children', 'Дочерние элементы — тоже список.', 'children — дети']],
        notes: 'console.log(элемент) в Chrome показывает HTML, а console.dir(элемент) — объект со всеми свойствами. Покажите вживую в F12.' },
      { type: 'theory', tag: 'defer', section: 'Подключение', title: 'Скрипт <em>ждёт HTML</em>', lead: 'Если скрипт запустится раньше, чем браузер прочитал HTML, — найдёт только null.', minutes: 3, lang: 'html', file: 'index.html',
        code: '<head>\n  <!-- ✗ скрипт выполнится до body → null -->\n  <script src="script.js"></script>\n\n  <!-- ✓ defer: подождать, пока HTML загрузится -->\n  <script src="script.js" defer></script>\n</head>\n<body>\n  <h1>Витрина «Утро»</h1>\n  <!-- или ✓ подключить в самом конце body -->\n</body>',
        items: [['Порядок чтения', 'Браузер читает HTML сверху вниз. Скрипт в `head` выполняется, когда `body` ещё нет.', 'parsing — разбор HTML'], ['defer', 'Атрибут «отложить»: скрипт выполнится, когда весь HTML готов. Так делаем всегда.', 'defer — отложенная загрузка'], ['Или в конце body', 'Старый способ: тег `<script>` перед `</body>`.', 'script placement — место скрипта']],
        notes: 'Покажите вживую: уберите defer — в консоли null и TypeError. Верните — работает.' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Что <em>вернёт</em>?', lead: 'qs — querySelector, qsa — querySelectorAll. Страница — витрина из демо.', minutes: 4, notes: 'Главная пара: qs(".nope") → null, а qsa(".nope") → пустой список с length 0. Пусть объяснят разницу.' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не находит</em>?', lead: 'Сначала группа объясняет причину. Потом откройте исправление.', minutes: 4, notes: 'Требуйте называть причину словами: «забыли точку», «у списка нет textContent».' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>ревизия витрины</em>', lead: 'Страница уже свёрстана. По ТЗ находим элементы и собираем отчёт в консоли.', minutes: 25, notes: 'Сценарий — teacher/JOINT-GUIDE.md. VS Code слева, браузер с консолью справа. После каждого шага: Ctrl+S → F5 → сверить с «Проверкой».' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>плейлист</em>', lead: 'Те же приёмы на другой странице. Подглядывать в витрину можно.', minutes: 15, notes: 'Не подсказывайте код — спрашивайте: «один элемент или все?», «какой селектор?», «строка или число?».' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: отчёт по меню кафе. Страница готова, ТЗ в комментариях script.js.' },
    ],

    bugs: [
      { title: 'Карточка не нашлась', problem: 'Хотели найти карточку на странице, а querySelector вернул null.', ask: 'Чего не хватает в селекторе?', task: 'Найти карточку на странице.', got: 'null.', bad: 'const card = document.querySelector("card");\nconsole.log(card);\n// null', good: 'const card = document.querySelector(".card");\nconsole.log(card);\n// <article class="card">', why: 'Без точки ищется ТЕГ `<card>`, а его нет. Класс — с точкой, как в CSS.' },
      { title: 'Цена не нашлась', problem: 'Хотели найти элемент с ценой, а querySelector вернул null.', ask: 'Это класс или id?', task: 'Найти элемент с ценой.', got: 'null.', bad: 'document.querySelector("#price");\n// null', good: 'document.querySelector(".price");', why: '`#` — это id. У цены класс `price`, а не id. Смотрите в HTML: `class=` → точка, `id=` → решётка.' },
      { title: 'Ничего не нашлось', problem: 'Все поиски элементов из script.js возвращают null, хотя элементы на странице есть.', ask: 'Когда выполнился скрипт?', task: 'Найти элементы страницы из script.js.', got: 'Все поиски вернули null.', bad: '<head>\n  <script src="script.js"></script>\n</head>\n<!-- в консоли: null -->', good: '<head>\n  <script src="script.js" defer></script>\n</head>', why: 'Скрипт в head выполнился раньше, чем браузер прочитал body. `defer` — ждать HTML.', lang: 'html' },
      { title: 'Текст — undefined', problem: 'Хотели вывести текст всех цен, а вывелось undefined.', ask: 'Что лежит в prices — один элемент или список?', task: 'Вывести текст всех цен.', got: 'undefined.', bad: 'const prices = document.querySelectorAll(".price");\nconsole.log(prices.textContent);\n// undefined', good: 'const prices = document.querySelectorAll(".price");\nprices.forEach((p) => console.log(p.textContent));', why: 'У СПИСКА нет `textContent` — он есть у каждого элемента. Перебираем через `forEach`.' },
      { title: 'map — ошибка', problem: 'Хотели массив текстов всех заголовков, а получили TypeError: items.map is not a function.', ask: 'Почему у списка нет map?', task: 'Массив текстов всех заголовков.', got: 'TypeError: items.map is not a function.', bad: 'const items = document.querySelectorAll("h2");\nitems.map((h) => h.textContent);\n// TypeError: items.map is not a function', good: 'const items = document.querySelectorAll("h2");\n[...items].map((h) => h.textContent);', why: 'NodeList — не массив. Для `map` / `filter` превращаем: `[...items]` или `Array.from(items)`.' },
      { title: 'Сумма склеилась', problem: 'Хотели сумму цен со страницы — 650. А получилось «0180250220».', ask: 'Что приходит со страницы — числа или строки?', task: 'Сумма цен со страницы: 650.', got: '«0180250220».', bad: 'let sum = 0;\nprices.forEach((p) => {\n  sum += p.textContent;\n});\n// "0180250220"', good: 'let sum = 0;\nprices.forEach((p) => {\n  sum += Number(p.textContent);\n});\n// 650', why: 'Со страницы приходят строки. `+=` со строкой склеивает. Сначала `Number()`.' },
    ],

    practice: {
      joint: {
        title: 'Ревизия витрины', files: 'index.html · script.js', tip: 'Страница уже свёрстана — HTML и CSS не трогаем. В <b>script.js</b> только ТЗ в комментариях. Код пишем под каждым шагом.',
        tasks: [
          ['Заголовок', 'querySelector("h1")', 'НОВОЕ: querySelector'],
          ['Счётчик', 'querySelector("#count")', 'урок 2: typeof'],
          ['Первая цена', '".card .price"', 'НОВОЕ: селектор внутри'],
          ['Сколько товаров', 'querySelectorAll(".card")', 'НОВОЕ: NodeList'],
          ['Названия', 'titles.forEach(...)', 'урок 11: forEach'],
          ['Сумма цен', 'sum += Number(...)', 'урок 3: +='],
          ['Со скидкой', '".card.sale"', 'НОВОЕ: два класса'],
          ['Нет элемента', 'if (el === null)', 'урок 4: if + null'],
        ],
      },
      solo: {
        title: 'Плейлист', files: 'index.html · script.js', tip: 'Страница уже свёрстана — HTML и CSS не трогаем. В <b>script.js</b> только ТЗ в комментариях.',
        tasks: [
          ['Название', 'querySelector("h1")', 'как в витрине'],
          ['Сейчас играет', '"#now"', 'id'],
          ['Сколько треков', 'querySelectorAll', 'length'],
          ['Названия', 'forEach', 'перебор'],
          ['Прослушивания', 'Number(...)', 'сумма'],
          ['Избранные', '".track.fav"', 'два класса'],
          ['Самый популярный', 'Math.max(...arr)', 'spread'],
          ['Нет элемента', '=== null', 'проверка'],
        ],
      },
    },

    glossary: [
      ['Объектная модель документа', 'DOM', '«дом»', 'document'],
      ['Элемент', 'element', '«элемент», «нода»', '<h1>'],
      ['Узел', 'node', '«нода»', 'document.body'],
      ['Селектор', 'selector', '«селектор»', '".card .price"'],
      ['Найти один', 'querySelector', '«квери селектор»', 'qs("h1")'],
      ['Найти все', 'querySelectorAll', '«квери селектор олл»', 'qsa(".card")'],
      ['Список узлов', 'NodeList', '«нод лист»', 'cards.length'],
      ['Похож на массив', 'array-like', '«псевдомассив»', '[...cards]'],
      ['Текстовое содержимое', 'textContent', '«текст контент»', 'el.textContent'],
      ['Родитель · ребёнок', 'parent · child', '«родитель», «дочерний»', 'el.children'],
      ['Ничего не найдено', 'null', '«нал»', 'qs(".nope")'],
      ['Ошибка типа', 'TypeError', '«тайп эррор»', 'null.textContent'],
      ['Отложенный скрипт', 'defer', '«дефер»', '<script defer>'],
      ['Дерево документа', 'DOM tree', '«дерево»', 'html → body → h1'],
    ],

    summary: [
      ['DOM', 'Document Object Model', ['Браузер строит из HTML дерево объектов.', 'Каждый тег — элемент-объект со свойствами.', '`document` — вход в дерево.']],
      ['Найти один', 'querySelector', ['`document.querySelector("селектор")`.', 'Возвращает ПЕРВЫЙ подходящий элемент.', 'Не нашёл — `null`.']],
      ['Найти все', 'querySelectorAll', ['Возвращает `NodeList` — список.', 'Есть `length`, `[0]`, `forEach`.', 'Нет `map` / `filter` → `[...list]`.']],
      ['Селекторы', 'CSS selectors', ['`"h1"` — тег, `".card"` — класс, `"#count"` — id.', '`".card .price"` — внутри (пробел).', '`".card.sale"` — два класса у одного элемента.']],
      ['Читаем', 'properties', ['`el.textContent` — текст внутри.', '`el.className`, `el.id`, `el.tagName`.', 'Текст со страницы — строка → `Number()`.']],
      ['Подключение', 'defer', ['`<script src="script.js" defer>` — ждать HTML.', 'Без defer в head — `null`.', 'Или скрипт в конце body.']],
    ],
    exceptions: [
      '`querySelector("card")` — ищет тег `<card>`. Класс — с точкой: `".card"`.',
      '`#` — для id, `.` — для класса. Перепутали — `null`.',
      '`null` — не ошибка. Ошибка — когда читаем свойство у `null`.',
      'Текст ошибки «Cannot read properties of null» → проверьте селектор и `defer`.',
      '`querySelector` возвращает только первый элемент, даже если подходят десять.',
      '`querySelectorAll` без совпадений → пустой список (`length` 0), а не `null`.',
      'У NodeList нет `textContent` — читаем у каждого элемента через `forEach`.',
      'У NodeList нет `map` и `filter`: `[...list].map(...)`.',
      '`textContent` всегда строка: `"180" + "250"` → `"180250"`.',
      '`tagName` пишется заглавными: `"ARTICLE"`, а не `"article"`.',
    ],
  };
})();
