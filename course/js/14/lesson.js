/* JavaScript #14. DOM: поиск элементов — первый урок, где JS работает со страницей. Стандарт 2 (как js/22). */
(() => {
  // «Заполните пропуски»: та же витрина живой страницей рядом с заготовкой
  const TRY_CSS = 'body{margin:0;padding:16px 18px;font:16px/1.4 Inter,Arial,sans-serif;color:#1d1f24;background:#fff}';
  // Одна страница на весь урок: витрина кофейни
  const SHOP = '<h1>Витрина «Утро»</h1>\n<p>В корзине: <span id="count">0</span></p>\n<main class="catalog">\n  <article class="card">\n    <h2>Чай</h2>\n    <span class="price">180</span>\n    <button>Купить</button>\n  </article>\n  <article class="card">\n    <h2>Кофе</h2>\n    <span class="price">250</span>\n    <button>Купить</button>\n  </article>\n  <article class="card sale">\n    <h2>Какао</h2>\n    <span class="price">220</span>\n    <button>Купить</button>\n  </article>\n</main>';
  const SHOP_CSS = 'h1{margin:0 0 4px;font-size:30px;letter-spacing:-.02em}p{margin:0 0 16px;color:#555}#count{display:inline-block;min-width:22px;padding:0 6px;border-radius:6px;background:#f1efe8;text-align:center;font-weight:700}'
    + '.catalog{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}.card{border:1px solid #e4e2da;border-radius:14px;padding:14px;background:#fffdf8}.card h2{margin:0 0 6px;font-size:20px}'
    + '.price{display:block;font-weight:800;font-size:18px;margin-bottom:10px}.price::after{content:" сом";font-weight:500;color:#888}.card button{border:0;border-radius:9px;padding:7px 12px;background:#1d1f24;color:#fff;font:600 13px Inter,sans-serif}'
    + '.sale{background:#fff4e6;border-color:#f3c99a}.sale h2::after{content:" −10%";color:#c2531d;font-size:14px}';

  window.LESSON = {
    track: 'js', n: 14, title: 'DOM: поиск элементов', standard: 2,
    methods: ['getElementsByClassName', 'NodeList', 'HTMLElement'],
    materials: {
      joint: { title: 'Практика: ревизия витрины', files: ['script.js', 'index.html', 'style.css'] },
      solo: { title: 'Дополнительно: плейлист', files: ['script.js', 'index.html', 'style.css'] },
      homework: { title: 'Домашнее задание: отчёт по меню кафе', files: ['script.js', 'index.html', 'style.css'] },
    },
    platform: {
      homework: `«Отчёт по меню кафе»

Страница меню уже свёрстана. Нужно с помощью JavaScript найти на ней элементы и собрать отчёт в консоли: сколько блюд, сколько стоит всё меню, средняя цена, вегетарианские блюда и что на странице не найдено.

Как делать:
1. Скачайте homework.zip и распакуйте.
2. Откройте папку в VS Code, а index.html — в браузере. Консоль: F12 → Console.
3. HTML и CSS не трогаем. Весь код — в script.js, 9 шагов. В каждом шаге:
   «Что:» — что сделать;
   «Проверка:» — что должно появиться в консоли.
   В шагах 1–2 есть «Как:» — заготовка, вместо ___ впишите своё.
   В шагах 3–9 заготовки нет — пишете сами.
4. После каждого шага: Ctrl+S → F5 → сверьте вывод с «Проверкой».

Что нужно сделать (9 шагов):
• найти заголовок и текст по селектору querySelector;
• найти все блюда через querySelectorAll и посчитать их;
• вывести названия блюд через forEach;
• посчитать сумму и среднюю цену — тексты со страницы превратить в числа;
• найти блюда по двум классам сразу;
• найти самое дешёвое блюдо;
• безопасно обработать элемент, которого на странице нет (null).

В конце файла письменно ответьте на 3 вопроса и сделайте «Своё задание».
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'JS видит<br><span>страницу</span>',
      sub: 'До сих пор JavaScript жил только в консоли. Сегодня он впервые находит элементы на странице — один или все сразу — и читает, что в них написано.',
      goals: [
        ['Найти элемент на странице', 'qs', "`querySelector` находит первый элемент по селектору"],
        ['Обработать случай, когда элемент не найден', 'null', "Не нашёл, вернёт `null`: проверьте до того, как брать свойство"],
        ['Найти все подходящие элементы', 'all', "`querySelectorAll` находит все элементы, перебор через `forEach`"],
        ['Подключить скрипт так, чтобы он видел страницу', 'defer', "С `defer` скрипт запускается, когда HTML уже загружен"],
      ],
    },
    end: {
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
      // угадываем ДО объяснения: у каждой карточки свой вопрос и «почему»; код — не длиннее 4 строк
      qs: {
        prompt: 'что вернёт?', cols: 2,
        items: [
          ['document.querySelector(".price").textContent', '"180"', 'string', 'Цены на витрине: 180, 250, 220. Что вернёт?', '`querySelector` берёт только ПЕРВЫЙ подходящий. И текст со страницы — строка.'],
          ['document.querySelector("card")', 'null', 'null', 'Что вернёт?', 'Без точки ищется ТЕГ `<card>` — такого нет. Класс — с точкой, как в CSS.'],
          ['document.querySelector("#count").textContent', '"0"', 'string', 'В корзине 0. Что вернёт?', 'С решёткой — поиск по id. Со страницы приходит строка, даже если там цифра.'],
          ['typeof document.querySelector("h1")', '"object"', 'string', 'Какой тип?', 'Найденный элемент — объект со свойствами: `textContent`, `id`, `className`.'],
        ],
      },
      null: {
        prompt: 'что будет?', cols: 2,
        items: [
          ['const box = document.querySelector(".nope");\nconsole.log(box);', 'null', 'null', 'Что выведется?', 'Ничего не нашлось — `null`. Сам по себе он не ошибка.'],
          ['const box = document.querySelector(".nope");\nconsole.log(box.textContent);', 'TypeError', 'error', 'Что будет?', 'У `null` нет свойств. Ошибка — на строке, где читаем свойство, а не где искали.'],
          ['const box = document.querySelector(".nope");\nconsole.log(box?.textContent);', 'undefined', 'undefined', 'А так?', '`?.` (урок 11) останавливается на `null` без ошибки.'],
          ['document.querySelector(".prise")', 'null', 'null', 'На странице класс price. Что вернёт?', 'Одна буква в селекторе — и элемент не найден.'],
        ],
      },
      all: {
        prompt: 'что вернёт?', cols: 2,
        items: [
          ['document.querySelectorAll(".card").length', '3', 'number', 'Что вернёт?', '`querySelectorAll` находит ВСЕ — три карточки.'],
          ['document.querySelectorAll(".nope").length', '0', 'number', 'Что вернёт?', 'Ничего не нашлось — пустой список, а не `null`. Длина 0.'],
          ['const titles = document.querySelectorAll("h2");\ntitles.map((t) => t.textContent);', 'TypeError', 'error', 'Что будет?', 'Список элементов — не массив: у него нет `map`. Нужен `[...titles]`.'],
          ['const prices = document.querySelectorAll(".price");\nconsole.log(prices.textContent);', 'undefined', 'undefined', 'Что выведется?', 'У СПИСКА нет `textContent` — он у каждого элемента. Перебираем `forEach`.'],
        ],
      },
      defer: {
        prompt: 'найдёт h1?', cols: 2, lang: 'html',
        items: [
          ['<head>\n  <script src="script.js"></script>\n</head>', 'null', 'null', 'Скрипт в head. Найдёт ли он h1?', 'Скрипт выполнился раньше, чем браузер прочитал body: заголовка ещё нет.'],
          ['<head>\n  <script src="script.js" defer></script>\n</head>', 'найдёт', 'element', 'А так?', '`defer` — «подожди, пока HTML загрузится». Теперь всё на месте.'],
          ['<body>\n  <h1>Витрина</h1>\n  <script src="script.js"></script>\n</body>', 'найдёт', 'element', 'Скрипт в конце body. Найдёт?', 'Перед скриптом браузер уже прочитал заголовок.'],
          ['<script src="script.js"></script>\n<h1>Витрина</h1>', 'null', 'null', 'Скрипт выше заголовка. Найдёт?', 'Браузер читает сверху вниз: в момент запуска заголовка ещё нет.'],
        ],
      },
    },

    // «Без кода» (шаблон движка scene, docs/STANDARD.md §2.6.2): переведён со своего вида 27.11
    scene: { main: { steps: [{ art: 'plan', tag: 'index.html', label: 'Чертёж: HTML', say: 'HTML-файл это чертёж: «здесь заголовок, здесь карточки». Сам по себе он ничего не умеет.' }, { art: 'houses', names: ['h1', '.card', '.card'], label: 'Дом: DOM', say: 'Браузер строит по чертежу страницу из объектов. JavaScript ходит по этому дому и находит нужную комнату.' }, { art: 'editor', label: 'JavaScript', ok: true, lines: ['document', '  .querySelector("h1")'], bad: [2, 3, 16], tip: 'найти элемент', say: 'document это вход в построенную страницу, а querySelector находит в ней элемент.' }], sum: 'JavaScript работает с построенной страницей, DOM, а не с текстом файла.', term: 'DOM — Document Object Model, модель документа' } },

    slides: [
      { self: "Тема урока — JavaScript впервые работает со страницей: находит на ней элементы и читает их текст. Менять страницу будем на следующем уроке.\n\nНа обложке — что вы сможете после урока. В конце вернётесь к этому списку и проверите себя.", type: 'cover', section: 'Начало', minutes: 1, notes: 'Урок 14 — переломный: 13 уроков JS работал только в консоли, сегодня он впервые «видит» страницу. Прочитайте 4 пункта «вы сможете».' },
      { self: "Разминка по уроку 13: `find` возвращает первый подходящий элемент массива.\n\nСегодня будем так же искать — только не в массиве, а на странице.", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>find</em>', lead: 'Урок 13: первый подходящий.', minutes: 2,
        code: 'const cards = [\n  { title: "Чай", price: 180 },\n  { title: "Кофе", price: 250 },\n];\nconst found = cards.find((c) => c.price > 200);\nconsole.log(found.title);', question: 'Что выведется?', choices: ['Чай', 'Кофе', 'undefined', 'Ошибка'], correct: 1,
        explain: '`find` вернул первый подходящий — «Кофе». Сегодня `querySelector` будет искать так же, только на странице.', notes: 'Голосование с устройств (кнопка на слайде). Подводка: find — первый или undefined, querySelector — первый или null.' },
      { self: "Разминка по уроку 2: `Number(\"180\")` превращает текст в число. А без него `+` склеивает строки.\n\nСегодня пригодится: всё, что берём со страницы, — строки.", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>Number</em>', lead: 'Урок 2 — текст со страницы надо превращать в число.', minutes: 2,
        code: 'const a = "180";\nconst b = "250";\nconsole.log(a + b, Number(a) + Number(b));', question: 'Что выведется?', choices: ['180250 430', '430 430', '180250 180250', 'NaN 430'], correct: 0,
        explain: 'Строки `+` склеивает: «180250». После `Number` — числа и сумма 430.', notes: 'Если много ошибок — напомните урок 2: строка + строка = склейка.' },

      // ── без кода: чертёж и дом
      { self: "Прежде чем писать код — что такое DOM. HTML-файл — это чертёж: просто текст. По нему браузер строит страницу из объектов, как дом по чертежу.\n\nJavaScript ходит по построенному дому: находит нужную комнату и смотрит, что внутри.\n\nЛистайте шаги кнопкой «Следующий шаг».", type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Что такое DOM', title: 'DOM: <em>чертёж и дом</em>', lead: 'HTML — план, а браузер по нему строит то, с чем работает JS.', minutes: 2, notes: 'Без кода. Спросите: «можно ли открыть дверь на чертеже?» — нет, только в доме. Так и JS: работает не с текстом HTML, а с построенной страницей.' },
      { self: "Слева — HTML витрины, справа — дерево, которое строит браузер. Нажимайте «Следующий шаг»: подсветятся узлы, которые найдёт каждый селектор. Это те же селекторы, что в CSS.", type: 'tree', demo: 'shop', tag: 'по шагам', section: 'Что такое DOM', title: 'Как браузер видит <em>страницу</em>', lead: 'Слева HTML, справа — дерево узлов.', minutes: 3, notes: 'Сначала пусть ученики сами покажут на дереве родителя и детей. Затем пройдите селекторы — это повторение CSS, но теперь они нужны в JS.' },

      // ── тема 1: querySelector
      { self: "Это новая запись — её ещё не объясняли. Страница — витрина из трёх карточек: Чай 180, Кофе 250, Какао 220. Подумайте, что вернёт, и только потом откройте карточку.", type: 'guess', demo: 'qs', tag: 'как думаете', section: 'querySelector', title: 'Что найдёт <em>браузер</em>?', lead: 'Новое: document.querySelector — поиск по селектору.', minutes: 2, notes: 'Главное: только первый, и текст — строка.' },
      { id: 'qs', focus: [[1, 5], [2, 2], [7, 8]], self: "`document` — вся страница, вход в дерево. `document.querySelector(\"селектор\")` ищет по CSS-селектору и возвращает ПЕРВЫЙ подходящий элемент: точка — класс, решётка — id, пробел — «внутри».\n\nНайденный элемент — объект. Его кладут в переменную и читают свойства: `textContent` — текст внутри.\n\nВсё, что берём со страницы, — строки. Для расчётов — `Number()`.", type: 'theory', tag: 'тема 1 из 4', section: 'querySelector', title: 'querySelector — <em>найти один</em>', lead: 'Как отыскать в доме комнату по табличке на двери.', minutes: 3,
        code: 'document.querySelector("h1");           // по тегу\ndocument.querySelector(".card");        // по классу\ndocument.querySelector("#count");       // по id\ndocument.querySelector(".card .price"); // цена внутри карточки\ndocument.querySelector(".card.sale");   // два класса сразу\n\nconst title = document.querySelector("h1");\nconsole.log(title.textContent);         // Витрина «Утро»',
        items: [['Как читать', '`document.querySelector(".card")` — «на странице найди первый элемент с классом card».', 'CSS selector — CSS-селектор'], ['Только первый', 'Подходит несколько — вернётся первый сверху.', 'first match — первое совпадение'], ['Текст — строка', '`el.textContent` — текст внутри. Для расчётов — `Number()`.', 'textContent — текстовое содержимое']],
        notes: 'Элемент в переменной — ссылка на объект на странице (урок 13!). Изменим через переменную — изменится страница. Это на следующем уроке.' },
      { self: "Слева код, справа — витрина. Нажимайте «Дальше» и до нажатия угадывайте: что подсветится на странице и что появится в консоли?", type: 'dom', demo: 'one', tag: 'по шагам', section: 'querySelector', title: 'Находим <em>и читаем</em>', lead: 'Слева код. Справа — что нашлось на странице и что в консоли.', minutes: 3, notes: 'На последнем шаге главный вывод: со страницы всегда приходят строки.' },
      { self: "Откройте VS Code и напишите сами. Слева — начало HTML витрины, ниже — сама страница. Справа: что сделать и заготовка, где вместо ___ впишите своё. Сверьте консоль с «Проверкой», только потом откройте решение.", type: 'try', tag: 'заполните пропуски', section: 'querySelector', title: 'Заголовок <em>и корзина</em>', lead: 'Какой метод, какое свойство и какой селектор?', minutes: 2, lang: 'js', file: 'script.js', zoom: 0.9,
        code: [['index.html', '<h1>Витрина «Утро»</h1>\n<p>В корзине: <span id="count">0</span></p>\n<!-- три карточки .card: h2 и .price -->']], task: 'Выведите текст заголовка и сколько товаров в корзине — это элемент с id `count`.',
        how: 'const title = document.___("h1");\nconsole.log(title.___);\nconst count = document.querySelector("___");\nconsole.log(count.textContent);', answer: 'const title = document.querySelector("h1");\nconsole.log(title.textContent);\nconst count = document.querySelector("#count");\nconsole.log(count.textContent);', expect: ['Витрина «Утро»', '0'],
        page: SHOP, base: TRY_CSS + SHOP_CSS,
        lines: [['document.querySelector("h1")', 'первый h1 на странице.'], ['title.textContent', 'текст внутри — «Витрина «Утро»».'], ['"#count"', 'по id — с решёткой.']], notes: 'Спросите: «а если написать "count" без решётки?» → null.' },
      { optional: true, self: "Проверьте себя: на странице три цены. Что вернёт `querySelector`?", type: 'quiz', vote: true, tag: 'проверка', section: 'querySelector', title: 'Какая <em>цена</em>?', lead: 'На странице три карточки: 180, 250, 220.', minutes: 2,
        code: 'const price = document.querySelector(".price");\nconsole.log(price.textContent);', question: 'Что выведется?', choices: ['180', '650', '220', '["180", "250", "220"]'], correct: 0,
        explain: '`querySelector` возвращает только ПЕРВЫЙ подходящий элемент — цену чая, «180». Чтобы получить все — `querySelectorAll`.', notes: 'Голосование с устройств. Если разброс — вернитесь к «Находим и читаем».' },

      // ── тема 2: null
      { self: "Новое: что, если элемента на странице нет? Подумайте, что будет, и только потом откройте карточку.", type: 'guess', demo: 'null', tag: 'как думаете', section: 'null', title: 'Нашлось <em>ли что-то</em>?', lead: 'Новое: null — «ничего не найдено».', minutes: 2, notes: 'Вторая карточка — самая частая ошибка с DOM. Пусть запомнят её текст.' },
      { id: 'null', focus: [[1, 2], [4, 6], [8, 11]], self: "Если `querySelector` ничего не нашёл, он возвращает `null` — «пусто». Сам по себе `null` не ошибка.\n\nОшибка появляется на следующей строке, когда у `null` просят свойство: «Cannot read properties of null». Увидели такую — ищите опечатку в селекторе или проверьте, что HTML уже загружен.\n\nЗащита: проверить `if (box === null)` или читать через `?.`.", type: 'theory', tag: 'тема 2 из 4', section: 'null', title: 'Не нашлось — <em>null</em>', lead: 'Как прийти по адресу, а там пустой участок: дом не построен.', minutes: 3,
        code: 'const box = document.querySelector(".nope");\nconsole.log(box);           // null\n\nbox.textContent;\n// TypeError: Cannot read properties\n// of null (reading \'textContent\')\n\nif (box === null) {\n  console.log("Элемент не найден");\n}\nconsole.log(box?.textContent);   // undefined',
        items: [['Как читать', '`querySelector` ничего не нашёл → `null`. Ошибка будет, только когда попросим у `null` свойство.', 'null — ничего не найдено'], ['Причины', 'Опечатка, забыли точку или решётку, скрипт запустился раньше HTML.', 'debugging — отладка'], ['Защита', '`if (box === null)` или `box?.textContent`.', 'guard — проверка']],
        notes: 'Пусть запишут фразу «Cannot read properties of null» в тетрадь: увидел — проверяй селектор и место подключения скрипта.' },
      { optional: true, self: "Одна буква в селекторе — и скрипт падает. Нажимайте «Дальше» и следите: на какой строке появится ошибка — где искали или где читали?", type: 'dom', demo: 'none', tag: 'по шагам', section: 'null', title: 'Где <em>падает</em>?', lead: 'Одна буква в селекторе — и скрипт ломается.', minutes: 3, notes: 'Ошибка возникает не на строке поиска, а там, где читаем свойство. Это сбивает с толку — поэтому смотрим, ЧТО было null.' },
      { self: "Откройте VS Code и напишите сами: на витрине нет элемента со скидкой `.discount`. Сверьте консоль с «Проверкой», потом откройте решение.", type: 'try', tag: 'заполните пропуски', section: 'null', title: 'Скидки <em>нет — не падаем</em>', lead: 'Что вписать, чтобы код не упал на пустом поиске?', minutes: 2, lang: 'js', file: 'script.js', zoom: 0.9,
        code: [['index.html', '<!-- на витрине нет элемента .discount -->\n<main class="catalog">…</main>']], task: 'Найдите `.discount`. Если его нет — выведите «Скидок нет», иначе — его текст.',
        how: 'const discount = document.querySelector(".discount");\nif (discount === ___) {\n  console.log("Скидок нет");\n} else {\n  console.log(discount.___);\n}', answer: 'const discount = document.querySelector(".discount");\nif (discount === null) {\n  console.log("Скидок нет");\n} else {\n  console.log(discount.textContent);\n}', expect: ['Скидок нет'],
        page: SHOP, base: TRY_CSS + SHOP_CSS,
        lines: [['querySelector(".discount")', 'ничего не нашёл — null.'], ['discount === null', 'проверили, прежде чем читать свойство.'], ['«Скидок нет»', 'вместо красной ошибки — понятный текст.']], notes: 'Спросите: «а если убрать if и сразу discount.textContent?» → TypeError.' },

      // ── тема 3: querySelectorAll
      { self: "Новое: найти не один элемент, а все сразу. Подумайте, что вернёт, и только потом откройте карточку.", type: 'guess', demo: 'all', tag: 'как думаете', section: 'querySelectorAll', title: 'Один <em>или все</em>?', lead: 'Новое: querySelectorAll — найти все сразу.', minutes: 2, notes: 'Главная пара: querySelector(".nope") → null, а querySelectorAll(".nope") → пустой список с length 0.' },
      { id: 'all', focus: [[1, 1], [5, 5], [7, 8]], self: "`querySelectorAll` находит ВСЕ подходящие элементы и возвращает список. У списка есть `length`, номера `[0]` и `forEach`.\n\nНо это не массив: `map` и `filter` у него нет. Нужны — превращаем в массив тремя точками: `[...cards]` (урок 13).\n\nНичего не нашлось — пустой список с `length` 0, а не `null`.", type: 'theory', tag: 'тема 3 из 4', section: 'querySelectorAll', title: 'querySelectorAll — <em>найти все</em>', lead: 'Как собрать ключи от всех комнат одного вида.', minutes: 3,
        code: 'const cards = document.querySelectorAll(".card");\n\nconsole.log(cards.length);      // 3\nconsole.log(cards[0]);          // первая карточка\ncards.forEach((card) => console.log(card.textContent));\n\n// cards.map(…) — у списка нет map\nconst names = [...cards].map((card) => card.textContent);',
        items: [['Как читать', '`document.querySelectorAll(".card")` — «найди все элементы с классом card». Результат — список.', 'NodeList — список элементов'], ['Перебор', '`forEach` есть — перебираем и читаем каждый.', 'forEach — перебор'], ['Не массив', 'Нет `map`, `filter`. Нужны — `[...cards]`.', 'array-like — похож на массив']],
        notes: 'Связь с уроком 13: [...cards] — те самые три точки. Здесь они делают настоящий массив из списка.' },
      { optional: true, self: "Находим все цены и складываем. Нажимайте «Дальше» и до последнего шага спросите себя: что будет без `Number`?", type: 'dom', demo: 'all', tag: 'по шагам', section: 'querySelectorAll', title: 'Все цены — <em>в одну сумму</em>', lead: 'Находим все элементы и проходим по ним forEach.', minutes: 3, notes: 'Спросите перед последним шагом: «что будет без Number?» — склейка строк, как в уроке 2.' },
      { self: "Откройте VS Code и напишите сами: посчитайте сумму всех цен на витрине. Сверьте консоль с «Проверкой», потом откройте решение.", type: 'try', tag: 'заполните пропуски', section: 'querySelectorAll', title: 'Сумма <em>всех цен</em>', lead: 'Какой метод и что сделать с текстом цены?', minutes: 2, lang: 'js', file: 'script.js', zoom: 0.9,
        code: [['index.html', '<!-- цены на витрине: -->\n<span class="price">180</span>\n<span class="price">250</span>\n<span class="price">220</span>']], task: 'Найдите все цены, сложите их и выведите сумму.',
        how: 'const prices = document.___(".price");\nlet sum = 0;\nprices.forEach((p) => {\n  sum += ___(p.textContent);\n});\nconsole.log(sum);', answer: 'const prices = document.querySelectorAll(".price");\nlet sum = 0;\nprices.forEach((p) => {\n  sum += Number(p.textContent);\n});\nconsole.log(sum);', expect: ['650'],
        page: SHOP, base: TRY_CSS + SHOP_CSS,
        lines: [['querySelectorAll(".price")', 'все три цены.'], ['Number(p.textContent)', 'текст → число.'], ['sum', '180 + 250 + 220 = 650.']], notes: 'Спросите: «а без Number?» → 0180250220.' },
      { optional: true, self: "Проверьте себя: хотели массив названий из списка элементов. Почему код упадёт?", type: 'quiz', vote: true, tag: 'проверка', section: 'querySelectorAll', title: 'Почему <em>ошибка</em>?', lead: 'Хотели получить массив названий.', minutes: 2,
        code: 'const titles = document.querySelectorAll(".card h2");\nconst names = titles.map((t) => t.textContent);', question: 'Почему этот код упадёт с ошибкой?', choices: ['Селектор неверный', 'У списка элементов нет map', 'textContent не существует', 'Нужно querySelector'], correct: 1,
        explain: 'У списка элементов нет `map`. Решение: `[...titles].map(...)`.', notes: 'Голосование с устройств. Ошибка в консоли: titles.map is not a function.' },

      // ── тема 4: defer
      { self: "Новое: важно, где в HTML подключён скрипт. Подумайте, найдёт ли он заголовок, и только потом откройте карточку.", type: 'guess', demo: 'defer', tag: 'как думаете', section: 'Подключение', title: 'Найдёт <em>или опоздает</em>?', lead: 'Новое: где подключить скрипт.', minutes: 2, notes: 'Браузер читает HTML сверху вниз — это ключ ко всем четырём карточкам.' },
      { id: 'defer', focus: [[5, 6], [1, 3], [8, 11]], self: "Браузер читает HTML сверху вниз. Скрипт в `head` выполняется сразу — когда `body` ещё не прочитан, поэтому все поиски дают `null`.\n\nАтрибут `defer` — «отложить»: скрипт выполнится, когда весь HTML готов. Так подключаем всегда.\n\nСтарый способ — тег `<script>` в самом конце `body`.", type: 'theory', tag: 'тема 4 из 4', section: 'Подключение', title: 'Скрипт <em>ждёт HTML</em>', lead: 'Как прийти на новоселье, когда дом уже достроен, а не на стройку.', minutes: 2, lang: 'html', file: 'index.html',
        code: '<head>\n  <!-- ✗ скрипт выполнится до body → null -->\n  <script src="script.js"></script>\n\n  <!-- ✓ defer: подождать, пока HTML загрузится -->\n  <script src="script.js" defer></script>\n</head>\n<body>\n  <h1>Витрина «Утро»</h1>\n  <!-- или ✓ подключить в самом конце body -->\n</body>',
        items: [['Как читать', '`<script src="script.js" defer>` — «загрузи скрипт, но выполни, когда HTML готов».', 'defer — отложенный запуск'], ['Порядок чтения', 'Браузер читает сверху вниз. Скрипт в `head` без `defer` не видит `body`.', 'parsing — разбор HTML'], ['Или в конце body', 'Старый способ: `<script>` перед `</body>`.', 'script placement — место скрипта']],
        notes: 'Покажите вживую: уберите defer — в консоли null и TypeError. Верните — работает.' },
      { self: "Проверьте себя: скрипт подключён в `head` без `defer`. Что он выведет?", type: 'quiz', vote: true, tag: 'проверка', section: 'Подключение', title: 'Где <em>заголовок</em>?', lead: 'В script.js: console.log(document.querySelector("h1"))', minutes: 2, lang: 'html', file: 'index.html',
        code: '<head>\n  <script src="script.js"></script>\n</head>\n<body>\n  <h1>Витрина «Утро»</h1>\n</body>', question: 'Что выведет скрипт?', choices: ['null', 'заголовок h1', 'undefined', 'ошибка загрузки'], correct: 0,
        explain: 'Скрипт выполнился раньше, чем браузер прочитал `body`. Добавьте `defer` — и заголовок найдётся.', notes: 'Голосование с устройств.' },

      { id: 'debug', self: "Шесть типичных ошибок поиска на странице. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.", type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не находит</em>?', lead: 'Сначала причина — словами. Потом исправление.', minutes: 3, notes: 'Требуйте называть причину словами: «забыли точку», «у списка нет textContent».' },
      { type: 'type', tag: 'на время', section: 'Практика', title: 'Печатаем <em>код</em>', lead: 'Код из тем урока: наберите его сами и сравните с прошлым разом.', minutes: 5, self: "Нажмите на код и печатайте прямо по нему, пока идёт время. Ещё не набранное — бледное, набранное верно — ярким цветом, ошибка — красным. Раскладка — английская. Отступы в начале строк можно не ставить. Результат — знаков в минуту: в следующий раз сравните с собой.", notes: 'Выберите время на код (− и +) и нажмите «Старт» — у всех пойдёт время; самим печатать не нужно. Под кодом видно, кто сколько набрал. «Закончить» — остановить раньше, «Следующий код» — дальше. Цель — привычка печатать код быстро, а не соревнование: результат каждый видит только свой.' },
      { self: "В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code, а `index.html` — в браузере. Консоль: F12 → Console. HTML и CSS не трогаем — весь код в `script.js`. «Как:» — заготовка: вместо ___ впишите своё.\n\nПосле каждого шага: Ctrl+S → F5 → сравните вывод в консоли со строкой «Проверка».", type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Ревизия <em>витрины</em>', lead: 'Решите до шага: один элемент или все, какой селектор.', minutes: 19, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете. Где многие застряли, покажите шаг на экране и спросите: «один или все?», «какой селектор?», «строка или число?». Сценарий — teacher/JOINT-GUIDE.md.' },
      { self: "Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены — нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока — так преподаватель увидит, что тема закрыта. Дальше — самостоятельная работа и домашнее задание.", type: 'end', section: 'Итог', minutes: 3, notes: 'Пусть каждый про себя ответит на 4 пункта. Потом тест урока. Домашка: отчёт по меню кафе.' },
      { self: "Весь урок на одном экране. Если какая-то строка непонятна — вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).", type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>', lead: 'Сфотографируйте или скачайте — она есть в архиве.', minutes: 1, notes: 'Не читайте — покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: "Дополнительное задание: плейлист. Те же приёмы на другой странице — подглядывать в витрину можно. Перед каждым шагом спросите себя: один элемент или все? какой селектор? строка или число?\n\nПодсказка «Как:» есть только в первом шаге — дальше пишите сами.", type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Плейлист', lead: 'Те же приёмы на другой странице.', minutes: 14, notes: 'Для тех, кто сделал практику урока раньше. Не подсказывайте код — спрашивайте: «один элемент или все?», «какой селектор?», «строка или число?».' },
    ],

    bugs: [
      { title: 'Карточка не нашлась', problem: 'Хотели найти карточку на странице, а querySelector вернул null.', ask: 'Чего не хватает в селекторе?', task: 'Найти карточку на странице.', got: 'null.', bad: 'const card = document.querySelector("card");\nconsole.log(card);\n// null', good: 'const card = document.querySelector(".card");\nconsole.log(card);\n// <article class="card">', why: 'Без точки ищется ТЕГ `<card>`, а его нет. Класс — с точкой, как в CSS.' },
      { title: 'Цена не нашлась', problem: 'Хотели найти элемент с ценой, а querySelector вернул null.', ask: 'Это класс или id?', task: 'Найти элемент с ценой.', got: 'null.', bad: 'document.querySelector("#price");\n// null', good: 'document.querySelector(".price");', why: '`#` — это id. У цены класс `price`, а не id. Смотрите в HTML: `class=` → точка, `id=` → решётка.' },
      { title: 'Ничего не нашлось', problem: 'Все поиски элементов из script.js возвращают null, хотя элементы на странице есть.', ask: 'Когда выполнился скрипт?', task: 'Найти элементы страницы из script.js.', got: 'Все поиски вернули null.', bad: '<head>\n  <script src="script.js"></script>\n</head>\n<!-- в консоли: null -->', good: '<head>\n  <script src="script.js" defer></script>\n</head>', why: 'Скрипт в head выполнился раньше, чем браузер прочитал body. `defer` — ждать HTML.', lang: 'html', lint: { parse: false } },
      { title: 'Текст — undefined', problem: 'Хотели вывести текст всех цен, а вывелось undefined.', ask: 'Что лежит в prices — один элемент или список?', task: 'Вывести текст всех цен.', got: 'undefined.', bad: 'const prices = document.querySelectorAll(".price");\nconsole.log(prices.textContent);\n// undefined', good: 'const prices = document.querySelectorAll(".price");\nprices.forEach((p) => console.log(p.textContent));', why: 'У СПИСКА нет `textContent` — он есть у каждого элемента. Перебираем через `forEach`.' },
      { title: 'map — ошибка', problem: 'Хотели массив текстов всех заголовков, а получили TypeError: items.map is not a function.', ask: 'Почему у списка нет map?', task: 'Массив текстов всех заголовков.', got: 'TypeError: items.map is not a function.', bad: 'const items = document.querySelectorAll("h2");\nitems.map((h) => h.textContent);\n// TypeError: items.map is not a function', good: 'const items = document.querySelectorAll("h2");\n[...items].map((h) => h.textContent);', why: 'NodeList — не массив. Для `map` / `filter` превращаем: `[...items]` или `Array.from(items)`.' },
      { title: 'Сумма склеилась', problem: 'Хотели сумму цен со страницы — 650. А получилось «0180250220».', ask: 'Что приходит со страницы — числа или строки?', task: 'Сумма цен со страницы: 650.', got: '«0180250220».', bad: 'const prices = document.querySelectorAll(".price");\nlet sum = 0;\nprices.forEach((p) => {\n  sum += p.textContent;\n});\n// "0180250220"', good: 'const prices = document.querySelectorAll(".price");\nlet sum = 0;\nprices.forEach((p) => {\n  sum += Number(p.textContent);\n});\n// 650', why: 'Со страницы приходят строки. `+=` со строкой склеивает. Сначала `Number()`.' },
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
