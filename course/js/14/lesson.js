/* JavaScript #14. DOM: поиск элементов — первый урок, где JS работает со страницей. Стандарт 2 (как js/22).
   01.01.2027 вместо «Печатаем код» проект урока «Табло аэропорта», домашнее по ступени 2 (docs/PRACTICE.md). */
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
    methods: ['querySelector', 'querySelectorAll', 'NodeList', 'textContent', 'Number', 'round', 'min'],
    materials: {
      joint: { title: 'Практика: ревизия витрины', files: ['script.js', 'index.html', 'style.css'] },
      solo: { title: 'Дополнительно: плейлист', files: ['script.js', 'index.html', 'style.css'] },
      homework: { title: 'Домашнее задание: отчёт по меню кафе', files: ['script.js', 'index.html', 'style.css'] },
    },
    platform: {
      homework: `«Отчёт по меню кафе»

Страница меню уже свёрстана. Найдите на ней элементы с помощью JavaScript и соберите отчёт в консоли: сколько блюд, средняя цена, что есть без мяса, что недорого и чего на странице нет.

Как делать:
1. Скачайте homework.zip и распакуйте.
2. Откройте папку в VS Code, а index.html в браузере. Консоль: F12 → Console.
3. HTML и CSS не меняем, но смотрим в них классы и id. Весь код в script.js, под каждым шагом:
   «Что:» это описание, что сделать;
   «Как:» это заготовка, вместо ___ впишите своё. Она есть у четырёх шагов с новой темой, остальные пишете сами;
   «Проверка:» это то, что должно появиться в консоли.
4. После каждого шага: Ctrl+S → F5 → сверьте вывод с «Проверкой».

Что нужно сделать (9 шагов):
• найти заголовок и блюдо дня: querySelector;
• проверить, что элемента нет на странице: null;
• найти все блюда, посчитать их и вывести меню с номерами: querySelectorAll, length, forEach;
• посчитать сумму и среднюю цену: тексты со страницы превратить в числа;
• найти блюда по двум классам сразу и вывести одной строкой;
• посчитать, сколько блюд стоят недорого;
• написать функцию, которая возвращает текст элемента или «не указано».

После шага 9 письменно ответьте на 3 вопроса. В конце файла бонус по желанию (самое дешёвое блюдо) и «Своё задание».
Если что-то забыли: презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'JS видит<br><span>страницу</span>',
      sub: 'До сих пор JavaScript жил только в консоли. Сегодня он впервые находит элементы на странице, читает их текст и считает по нему.',
      goals: [
        ['Найти на странице элемент по селектору', 'qs', "`querySelector` отдаёт первый подходящий элемент"],
        ['Проверить, что элемент нашёлся', 'null', "Не нашёл: `null`, проверьте до чтения свойства"],
        ['Найти все подходящие элементы', 'all', "`querySelectorAll` отдаёт список: `length`, `forEach`"],
        ['Посчитать сумму и среднее по ценам со страницы', 'read', "Текст со страницы в число: `Number()`"],
        ['Подключить скрипт так, чтобы он видел страницу', 'defer', "С `defer` скрипт ждёт весь HTML"],
      ],
    },
    end: {
      next: 'DOM: изменение страницы. textContent, classList, style и атрибуты: найденное начнём менять.',
    },

    tree: {
      shop: {
        // компактнее, чем SHOP: заголовок и цена карточки в одной строке — код помещается без прокрутки
        html: SHOP.replace(/\n    <button>Купить<\/button>/g, '').replace(/<\/h2>\n    <span/g, '</h2> <span'),
        steps: [
          { label: 'Из HTML браузер строит дерево. Каждый тег в нём стал узлом, объектом со свойствами.', term: 'DOM — Document Object Model' },
          { line: 3, sel: 'main', label: '`main` родитель трёх карточек, карточки его дети.', term: 'parent / child — родитель / ребёнок' },
          { line: 1, sel: 'h1', label: 'Тег `h1` на странице один, найти его просто.', term: 'element — элемент страницы' },
          { line: [4, 7, 10], sel: '.card', all: true, label: 'Селектор `.card` подходит трём элементам. Их номера по порядку: 0, 1, 2.', term: 'class selector — селектор класса' },
          { line: 2, sel: '#count', label: '`#count` ищет по id. Такой id на странице один.', term: 'id selector — селектор id' },
          { line: [5, 8, 11], sel: '.card .price', all: true, label: '`.card .price` с пробелом: цена внутри карточки.', term: 'descendant selector — вложенный селектор' },
          { line: 10, sel: '.card.sale', label: '`.card.sale` без пробела: один элемент, у которого оба класса.', term: 'compound selector — составной селектор' },
        ],
      },
    },

    dom: {
      one: {
        html: SHOP, css: SHOP_CSS,
        code: 'const title = document.querySelector("h1");\nconst count = document.querySelector("#count");\nconst firstCard = document.querySelector(".card");\nconst firstPrice = document.querySelector(".card .price");\n\nconsole.log(title.textContent);\nconsole.log(count.textContent);\nconsole.log(firstPrice.textContent);\nconsole.log(typeof firstPrice.textContent);',
        steps: [
          { line: 1, sel: 'h1', logs: [], label: '`document` это вся страница. `querySelector("h1")` ищет по селектору CSS и отдаёт первый подходящий элемент.', term: 'document — объект страницы' },
          { line: 2, sel: '#count', logs: [], label: 'По id ищут с решёткой, как в CSS: `"#count"`.' },
          { line: 3, sel: '.card', logs: [], label: 'Карточек три, а `querySelector` отдаёт только первую, «Чай».', term: 'first match — первое совпадение' },
          { line: 4, sel: '.card .price', logs: [], label: 'Цена внутри карточки. Снова первая: 180.' },
          { line: 6, sel: 'h1', logs: [['Витрина «Утро»', 'string']], label: '`textContent` отдаёт текст внутри элемента.', term: 'textContent — текстовое содержимое' },
          { line: 7, sel: '#count', logs: [['Витрина «Утро»', 'string'], ['0', 'string']], label: 'В корзине «0». Посмотрим, число ли это.' },
          { line: 8, sel: '.card .price', logs: [['Витрина «Утро»', 'string'], ['0', 'string'], ['180', 'string']], label: 'Цена тоже пришла текстом.' },
          { line: 9, sel: '.card .price', logs: [['Витрина «Утро»', 'string'], ['0', 'string'], ['180', 'string'], ['string', 'string']], label: 'Всё, что берём со страницы, приходит строкой. Считать с ним будем в теме 4.', term: 'string from DOM — текст со страницы' },
        ],
      },
      all: {
        html: SHOP, css: SHOP_CSS,
        code: 'const cards = document.querySelectorAll(".card");\nconsole.log(cards.length);\n\nconst titles = document.querySelectorAll(".card h2");\nconsole.log(titles[1].textContent);\ntitles.forEach((t) => {\n  console.log(t.textContent);\n});',
        steps: [
          { line: 1, sel: '.card', all: true, logs: [], label: '`querySelectorAll` находит все подходящие элементы и отдаёт их списком.', term: 'NodeList — список элементов' },
          { line: 2, sel: '.card', all: true, logs: [['3', 'number']], label: '`length` говорит, сколько нашлось. Как у массива.' },
          { line: 4, sel: '.card h2', all: true, logs: [['3', 'number']], label: 'Теперь все заголовки внутри карточек: три `h2`.' },
          { line: 5, sel: '.card:nth-of-type(2) h2', logs: [['3', 'number'], ['Кофе', 'string']], label: 'Номер `[1]` это второй элемент списка, «Кофе». Счёт с нуля, как в массиве.' },
          { line: 7, sel: '.card h2', all: true, logs: [['3', 'number'], ['Кофе', 'string'], ['Чай', 'string'], ['Кофе', 'string'], ['Какао', 'string']], label: '`forEach` проходит по списку и читает текст каждого заголовка.', term: 'forEach — перебор списка' },
        ],
      },
      sum: {
        html: SHOP, css: SHOP_CSS,
        code: 'const prices = document.querySelectorAll(".price");\nlet sum = 0;\nprices.forEach((p) => {\n  sum += Number(p.textContent);\n});\nconsole.log(sum);\nconsole.log(sum / prices.length);\nconsole.log(Math.round(sum / prices.length));',
        steps: [
          { line: 1, sel: '.price', all: true, logs: [], label: 'Все три цены на странице.' },
          { line: 2, sel: '.price', all: true, logs: [], label: 'Копилка для суммы, как в уроке про циклы.' },
          { line: 4, sel: '.price', all: true, logs: [], label: '`Number` делает из текста «180» число 180 и добавляет в копилку. Так три раза: 180, 250, 220.', term: 'type conversion — преобразование типа' },
          { line: 6, sel: '.price', all: true, logs: [['650', 'number']], label: 'Сумма 650. Без `Number` получилась бы склейка `"0180250220"`.' },
          { line: 7, sel: '.price', all: true, logs: [['650', 'number'], ['216.66666666666666', 'number']], label: 'Среднее: сумма, делённая на количество цен. Получилась длинная дробь.', term: 'average — среднее' },
          { line: 8, sel: '.price', all: true, logs: [['650', 'number'], ['216.66666666666666', 'number'], ['217', 'number']], label: '`Math.round` округляет до целого (урок 3): 217 сом.' },
        ],
      },
    },

    guess: {
      // угадываем ДО объяснения: у каждой карточки свой вопрос и «почему»; код — не длиннее 4 строк
      qs: {
        prompt: 'что вернёт?', cols: 2,
        items: [
          ['document.querySelector(".price").textContent', '"180"', 'string', 'Цены на витрине: 180, 250, 220. Что вернёт?', '`querySelector` берёт только первый подходящий элемент. И текст со страницы приходит строкой.'],
          ['document.querySelector("card")', 'null', 'null', 'Что вернёт?', 'Без точки ищется тег `<card>`, а его нет. Класс пишут с точкой, как в CSS.'],
          ['document.querySelector("#count").textContent', '"0"', 'string', 'В корзине 0. Что вернёт?', 'Решётка значит поиск по id. Со страницы приходит строка, даже если в ней цифра.'],
          ['typeof document.querySelector("h1")', '"object"', 'string', 'Какой тип?', 'Найденный элемент это объект со свойствами, например `textContent`.'],
        ],
      },
      null: {
        prompt: 'что будет?', cols: 2,
        items: [
          ['const box = document.querySelector(".nope");\nconsole.log(box);', 'null', 'null', 'Что выведется?', 'Ничего не нашлось, значит `null`. Сам по себе он не ошибка.'],
          ['const box = document.querySelector(".nope");\nconsole.log(box.textContent);', 'TypeError', 'error', 'Что будет?', 'У `null` нет свойств. Ошибка на строке, где читаем свойство, а не там, где искали.'],
          ['const box = document.querySelector(".nope");\nconsole.log(box?.textContent);', 'undefined', 'undefined', 'А так?', '`?.` из урока 11 останавливается на `null` без ошибки.'],
          ['document.querySelector(".prise")', 'null', 'null', 'На странице класс price. Что вернёт?', 'Одна лишняя буква в селекторе, и элемент не найден.'],
        ],
      },
      all: {
        prompt: 'что вернёт?', cols: 2,
        items: [
          ['document.querySelectorAll(".card").length', '3', 'number', 'Что вернёт?', '`querySelectorAll` находит все карточки, их три.'],
          ['document.querySelectorAll(".nope").length', '0', 'number', 'Что вернёт?', 'Ничего не нашлось: пустой список с длиной 0, а не `null`.'],
          ['const titles = document.querySelectorAll("h2");\ntitles.map((t) => t.textContent);', 'TypeError', 'error', 'Что будет?', 'Список элементов не массив: у него нет `map`. Нужен `[...titles]`.'],
          ['const prices = document.querySelectorAll(".price");\nconsole.log(prices.textContent);', 'undefined', 'undefined', 'Что выведется?', 'У списка нет `textContent`, он есть у каждого элемента. Перебираем через `forEach`.'],
        ],
      },
      read: {
        prompt: 'что выведется?', cols: 2,
        items: [
          ['const price = document.querySelector(".price");\nconsole.log(price.textContent + 1);', '"1801"', 'string', 'Цена чая 180. Что выведется?', 'Текст плюс число склеиваются: «180» и «1» дают «1801».'],
          ['const price = document.querySelector(".price");\nconsole.log(Number(price.textContent) + 1);', '181', 'number', 'А так?', '`Number` сделал из текста число 180, и сложение сработало.'],
          ['Number("180 сом")', 'NaN', 'number', 'Если цена записана со словом «сом»?', '`Number` понимает только цифры. Поэтому на витрине «сом» добавлен через CSS, а в тексте цены одни цифры.'],
          ['const numbers = [180, 250, 220];\nconsole.log(Math.min(...numbers));', '180', 'number', 'Что выведется?', 'Три точки раскладывают массив на числа: получается `Math.min(180, 250, 220)`.'],
        ],
      },
      defer: {
        prompt: 'найдёт h1?', cols: 2, lang: 'html',
        items: [
          ['<head>\n  <script src="script.js"></script>\n</head>', 'null', 'null', 'Скрипт в head. Найдёт ли он h1?', 'Скрипт выполнился раньше, чем браузер прочитал body: заголовка ещё нет.'],
          ['<head>\n  <script src="script.js" defer></script>\n</head>', 'найдёт', 'element', 'А так?', '`defer` значит «подожди, пока HTML прочитан». Теперь всё на месте.'],
          ['<body>\n  <h1>Витрина</h1>\n  <script src="script.js"></script>\n</body>', 'найдёт', 'element', 'Скрипт в конце body. Найдёт?', 'До скрипта браузер уже прочитал заголовок.'],
          ['<script src="script.js"></script>\n<h1>Витрина</h1>', 'null', 'null', 'Скрипт выше заголовка. Найдёт?', 'Браузер читает сверху вниз: в момент запуска заголовка ещё нет.'],
        ],
      },
    },

    // «Без кода» (шаблон движка scene, docs/STANDARD.md §2.6.2). 23.12: дома с табличками вместо «чертежа и дома» с кодом в конце —
    // одна аналогия на весь урок: страница это улица домов-объектов, селектор это табличка, null это «дома с такой табличкой нет»
    scene: { main: { steps: [
      { art: 'plan', tag: 'index.html', label: 'Чертёж: HTML', say: 'index.html это чертёж страницы, обычный текст: где заголовок, где карточки. Браузер читает его сверху вниз.' },
      { art: 'houses', mixed: true, names: ['h1', '#count', '.card', '.card', '.card'], label: 'Дома: DOM', say: 'По чертежу браузер строит страницу из объектов, по одному на каждый тег. У каждого объекта своя табличка: тег, id или класс.' },
      { art: 'houses', mixed: true, names: ['h1', '#count', '.card', '.card', '.card'], mark: 2, label: 'Найти по табличке', ok: true, lines: ['document', '  .querySelector(".card")'], bad: [2, 18, 23], tip: 'первая карточка', say: 'JavaScript ищет объект по табличке. Карточек на витрине три, querySelector отдаёт первую сверху.' },
      { art: 'houses', mixed: true, names: ['h1', '#count', '.card', '.card', '.prise'], empty: 4, label: 'Не нашлось: null', lines: ['document', '  .querySelector(".prise")'], bad: [2, 18, 24], tip: 'null: такого нет', say: 'Объекта с табличкой «.prise» на странице нет. Тогда поиск возвращает null, «ничего не нашлось».' },
    ], sum: 'Браузер строит DOM из HTML, JavaScript находит в нём элементы по селектору.', term: 'DOM — Document Object Model, модель документа' } },

    slides: [
      { self: "Тема урока: JavaScript впервые работает со страницей. Он находит на ней элементы, читает их текст и считает по нему. Менять страницу будем на следующем уроке.\n\nНа обложке написано, что вы сможете после урока. В конце вернётесь к этому списку и проверите себя.", type: 'cover', section: 'Начало', minutes: 1, notes: 'Урок 14 переломный: 13 уроков JS работал только в консоли, сегодня он впервые «видит» страницу. Прочитайте 5 пунктов «вы сможете».' },
      { self: "Разминка по уроку 13: `find` возвращает первый подходящий элемент массива.\n\nСегодня будем искать так же, только не в массиве, а на странице.", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>find</em>', lead: 'Урок 13: первый подходящий.', minutes: 2,
        code: 'const cards = [\n  { title: "Чай", price: 180 },\n  { title: "Кофе", price: 250 },\n];\nconst found = cards.find((c) => c.price > 200);\nconsole.log(found.title);', question: 'Что выведется?', choices: ['Чай', 'Кофе', 'undefined', 'Ошибка'], correct: 1,
        explain: '`find` вернул первый подходящий, «Кофе». Сегодня `querySelector` будет искать так же, только на странице.', notes: 'Голосование с устройств (кнопка на слайде). Подводка: find отдаёт первый подходящий или undefined, querySelector отдаёт первый подходящий или null.' },
      { self: "Разминка по уроку 2: `Number(\"180\")` превращает текст в число. Без него `+` склеивает строки.\n\nСегодня это пригодится: всё, что берём со страницы, приходит строкой.", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>Number</em>', lead: 'Урок 2: текст превращаем в число.', minutes: 2,
        code: 'const a = "180";\nconst b = "250";\nconsole.log(a + b, Number(a) + Number(b));', question: 'Что выведется?', choices: ['180250 430', '430 430', '180250 180250', 'NaN 430'], correct: 0,
        explain: 'Строки `+` склеивает: «180250». После `Number` это числа, и сумма 430.', notes: 'Если много ошибок, напомните урок 2: строка плюс строка даёт склейку.' },

      // ── без кода: улица домов с табличками
      { self: "Прежде чем писать код, разберём, что такое DOM.\n\nHTML-файл это чертёж, обычный текст. По нему браузер строит страницу из объектов, как дома по чертежу. У каждого дома своя табличка: тег, класс или id.\n\nJavaScript ищет на этой улице дом по табличке. Если дома с такой табличкой нет, поиск вернёт `null`.\n\nЛистайте шаги кнопкой «Следующий шаг».", type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Что такое DOM', title: 'DOM: <em>страница из объектов</em>', lead: 'Браузер строит DOM по HTML, а JavaScript ищет в нём элементы.', minutes: 2, notes: 'Без кода. Спросите на втором шаге: «Как почтальон находит нужный дом?» По табличке с адресом. Так и JavaScript: селектор это табличка. На четвёртом шаге: «А если такой таблички нет?» Почтальон вернётся ни с чем, это null.' },
      { self: "Слева HTML витрины, справа дерево, которое строит браузер. Нажимайте «Следующий шаг»: подсветятся узлы, которые найдёт каждый селектор. Это те же селекторы, что в CSS.", type: 'tree', demo: 'shop', tag: 'по шагам', section: 'Что такое DOM', title: 'Как браузер видит <em>страницу</em>', lead: 'Слева HTML, справа дерево узлов.', minutes: 2, notes: 'Сначала пусть ученики сами покажут на дереве родителя и детей. Затем пройдите селекторы: это повторение CSS, теперь они нужны в JS.' },

      // ── тема 1: querySelector
      { self: "Это новая запись, её ещё не объясняли. На странице витрина из трёх карточек: Чай 180, Кофе 250, Какао 220. Подумайте, что вернёт каждая строка, и только потом откройте карточку.", type: 'guess', demo: 'qs', tag: 'как думаете', section: 'querySelector', title: 'Что найдёт <em>браузер</em>?', lead: 'Новое: document.querySelector ищет по селектору.', minutes: 2, notes: 'Главное: только первый, и текст приходит строкой.' },
      { id: 'qs', focus: [[1, 5], [2, 2], [7, 8]], self: "`document` это вся страница, вход в DOM. `document.querySelector(\"селектор\")` ищет по тому же селектору, что и CSS, и возвращает первый подходящий элемент. Точка значит класс, решётка значит id, пробел значит «внутри».\n\nНайденный элемент это объект. Его кладут в переменную и читают свойства: `textContent` хранит текст внутри элемента.\n\nВсё, что берём со страницы, приходит строкой. Считать с ним будем в теме 4.", type: 'theory', tag: 'тема 1 из 5', section: 'querySelector', title: 'querySelector: <em>найти один</em>', lead: 'Отдаёт первый подходящий элемент.', minutes: 3,
        code: 'document.querySelector("h1");           // по тегу\ndocument.querySelector(".card");        // по классу\ndocument.querySelector("#count");       // по id\ndocument.querySelector(".card .price"); // цена внутри карточки\ndocument.querySelector(".card.sale");   // два класса сразу\n\nconst title = document.querySelector("h1");\nconsole.log(title.textContent);         // Витрина «Утро»',
        items: [['Как читать', '`querySelector(".card")`: первый элемент с классом card.', 'CSS selector — CSS-селектор'], ['Только первый', 'Из трёх карточек вернётся верхняя.', 'first match — первое совпадение'], ['Текст внутри', '`textContent`: текст элемента.', 'textContent — текстовое содержимое']],
        notes: 'В переменной лежит ссылка на элемент страницы, как ссылка на объект в уроке 13. Изменим через переменную, изменится страница: это следующий урок.' },
      { optional: true, self: "Слева код, справа витрина. Нажимайте «Дальше» и до нажатия угадывайте: что подсветится на странице и что появится в консоли?", type: 'dom', demo: 'one', tag: 'по шагам', section: 'querySelector', title: 'Находим <em>и читаем</em>', lead: 'Слева код. Справа то, что нашлось на странице, и консоль.', minutes: 2, notes: 'На последнем шаге главный вывод: со страницы всегда приходят строки.' },
      { self: "Откройте VS Code и напишите сами. Слева начало HTML витрины, ниже сама страница. Справа задание и заготовка: вместо ___ впишите своё. Сверьте консоль с «Проверкой», только потом откройте решение.", type: 'try', tag: 'заполните пропуски', section: 'querySelector', title: 'Заголовок <em>и корзина</em>', lead: 'Какой метод, какое свойство и какой селектор?', minutes: 2, lang: 'js', file: 'script.js', zoom: 0.9,
        code: [['index.html', '<h1>Витрина «Утро»</h1>\n<p>В корзине: <span id="count">0</span></p>\n<!-- три карточки .card: h2 и .price -->']], task: 'Выведите текст заголовка и число товаров в корзине: это элемент с id `count`.',
        how: 'const title = document.___("h1");\nconsole.log(title.___);\nconst count = document.querySelector("___");\nconsole.log(count.textContent);', answer: 'const title = document.querySelector("h1");\nconsole.log(title.textContent);\nconst count = document.querySelector("#count");\nconsole.log(count.textContent);', expect: ['Витрина «Утро»', '0'],
        page: SHOP, base: TRY_CSS + SHOP_CSS,
        lines: [['document.querySelector("h1")', 'первый h1 на странице.'], ['title.textContent', 'текст внутри заголовка: Витрина «Утро».'], ['"#count"', 'по id ищут с решёткой.']], notes: 'Спросите: «а если написать "count" без решётки?» Будет null.' },

      // ── тема 2: null
      { self: "Новое: что будет, если элемента на странице нет? Подумайте, и только потом откройте карточку.", type: 'guess', demo: 'null', tag: 'как думаете', section: 'null', title: 'Нашлось <em>ли что-то</em>?', lead: 'Новое: null значит «ничего не найдено».', minutes: 2, notes: 'Вторая карточка показывает самую частую ошибку с DOM. Пусть запомнят её текст.' },
      { id: 'null', focus: [[1, 2], [4, 6], [8, 13]], self: "Если `querySelector` ничего не нашёл, он возвращает `null`, «пусто». Сам по себе `null` не ошибка.\n\nОшибка появляется дальше, когда у `null` просят свойство: «Cannot read properties of null». Скрипт падает на этой строке, и строки ниже уже не выполняются. Увидели такой текст: ищите опечатку в селекторе или проверьте, что HTML уже прочитан (тема 5).\n\nЗащита: сначала проверить `if (box === null)`, потом читать свойство. Короткий вариант из урока 11: `box?.textContent` вернёт `undefined` без ошибки.", type: 'theory', tag: 'тема 2 из 5', section: 'null', title: 'null: <em>не нашлось</em>', lead: 'Элемента нет: поиск вернул null.', minutes: 3,
        code: 'const box = document.querySelector(".nope");\nconsole.log(box);                 // null\n\n// ✗ без проверки скрипт упадёт:\n// box.textContent\n// TypeError: Cannot read properties of null\n\n// ✓ сначала проверить, потом читать\nif (box === null) {\n  console.log("Элемент не найден");\n} else {\n  console.log(box.textContent);\n}',
        items: [['Как читать', 'Не нашёл: `null`, ещё не ошибка.', 'null — ничего не найдено'], ['Где падает', 'Там, где у `null` читают свойство.', 'TypeError — ошибка типа'], ['Защита', 'Сначала `if`, потом читать.', 'guard — проверка']],
        notes: 'Пусть запишут фразу «Cannot read properties of null» в тетрадь: увидел, проверяй селектор и место подключения скрипта.' },
      { self: "Откройте VS Code и напишите сами: на витрине нет элемента со скидкой `.discount`. Сверьте консоль с «Проверкой», потом откройте решение.", type: 'try', tag: 'заполните пропуски', section: 'null', title: 'Скидки нет: <em>не падаем</em>', lead: 'Что вписать, чтобы код не упал на пустом поиске?', minutes: 2, lang: 'js', file: 'script.js', zoom: 0.9,
        code: [['index.html', '<!-- на витрине нет элемента .discount -->\n<main class="catalog">…</main>']], task: 'Найдите `.discount`. Если его нет, выведите «Скидок нет», иначе его текст.',
        how: 'const discount = document.querySelector(".discount");\nif (discount === ___) {\n  console.log("Скидок нет");\n} else {\n  console.log(discount.___);\n}', answer: 'const discount = document.querySelector(".discount");\nif (discount === null) {\n  console.log("Скидок нет");\n} else {\n  console.log(discount.textContent);\n}', expect: ['Скидок нет'],
        page: SHOP, base: TRY_CSS + SHOP_CSS,
        lines: [['querySelector(".discount")', 'ничего не нашёл: null.'], ['discount === null', 'проверили, прежде чем читать свойство.'], ['«Скидок нет»', 'понятный текст вместо красной ошибки.']], notes: 'Спросите: «а если убрать if и сразу написать discount.textContent?» Будет TypeError.' },

      // ── тема 3: querySelectorAll
      { self: "Новое: найти не один элемент, а все сразу. Подумайте, что вернёт каждая строка, и только потом откройте карточку.", type: 'guess', demo: 'all', tag: 'как думаете', section: 'querySelectorAll', title: 'Один <em>или все</em>?', lead: 'Новое: querySelectorAll находит все сразу.', minutes: 2, notes: 'Главная пара: querySelector(".nope") даёт null, а querySelectorAll(".nope") даёт пустой список с length 0.' },
      { id: 'all', focus: [[1, 2], [4, 8], [10, 12]], self: "`querySelectorAll` находит все подходящие элементы и возвращает список. У списка есть `length` (сколько нашлось), номера `[0]`, `[1]` и `forEach`.\n\nЧитать текст нужно у каждого элемента: у самого списка `textContent` нет. Поэтому список перебирают через `forEach`, как массив в уроке 12.\n\nНо это не массив: `map` и `filter` у него нет. Если они нужны, список превращают в массив тремя точками: `[...titles]` (урок 13).\n\nНичего не нашлось: пустой список с `length` 0, а не `null`.", type: 'theory', tag: 'тема 3 из 5', section: 'querySelectorAll', title: 'querySelectorAll: <em>найти все</em>', lead: 'Отдаёт списком все подходящие элементы.', minutes: 3,
        code: 'const cards = document.querySelectorAll(".card");\nconsole.log(cards.length);           // 3\n\nconst titles = document.querySelectorAll(".card h2");\ntitles.forEach((t) => {\n  console.log(t.textContent);        // Чай, Кофе, Какао\n});\nconsole.log(titles[0].textContent);  // Чай\n\n// titles.map(…) не сработает: это не массив\nconst names = [...titles].map((t) => t.textContent);\nconsole.log(names);                  // ["Чай", "Кофе", "Какао"]',
        items: [['Как читать', '`querySelectorAll`: все подходящие, списком.', 'NodeList — список элементов'], ['Перебор', '`forEach` перебирает, `[0]` первый.', 'forEach — перебор'], ['Не массив', '`map` и `filter` нет. Массив из списка: `[...titles]`.', 'array-like — похож на массив']],
        notes: 'Связь с уроком 13: [...titles] это те самые три точки. Здесь они делают настоящий массив из списка элементов.' },
      { optional: true, self: "Находим все карточки и все заголовки. Нажимайте «Дальше» и до нажатия угадывайте, что подсветится и что появится в консоли.", type: 'dom', demo: 'all', tag: 'по шагам', section: 'querySelectorAll', title: 'Все заголовки <em>по очереди</em>', lead: 'Находим все элементы и проходим по ним forEach.', minutes: 2, notes: 'Спросите на шаге с [1]: «Почему Кофе, а не Чай?» Счёт с нуля, как в массиве.' },
      { self: "Откройте VS Code и напишите сами: выведите, сколько товаров на витрине, и название каждого. Сверьте консоль с «Проверкой», потом откройте решение.", type: 'try', tag: 'заполните пропуски', section: 'querySelectorAll', title: 'Названия <em>всех товаров</em>', lead: 'Какой метод, какое свойство списка и какое у элемента?', minutes: 2, lang: 'js', file: 'script.js', zoom: 0.9,
        code: [['index.html', '<article class="card"><h2>Чай</h2>…</article>\n<article class="card"><h2>Кофе</h2>…</article>\n<article class="card sale"><h2>Какао</h2>…</article>']], task: 'Найдите все заголовки карточек. Выведите, сколько их, и текст каждого.',
        how: 'const titles = document.___(".card h2");\nconsole.log(titles.___);\ntitles.forEach((t) => {\n  console.log(t.___);\n});', answer: 'const titles = document.querySelectorAll(".card h2");\nconsole.log(titles.length);\ntitles.forEach((t) => {\n  console.log(t.textContent);\n});', expect: ['3', 'Чай', 'Кофе', 'Какао'],
        page: SHOP, base: TRY_CSS + SHOP_CSS,
        lines: [['querySelectorAll(".card h2")', 'все заголовки внутри карточек.'], ['titles.length', 'сколько нашлось: 3.'], ['t.textContent', 'текст у каждого элемента, не у списка.']], notes: 'Спросите: «а если написать titles.textContent?» Будет undefined: у списка текста нет.' },

      // ── тема 4: числа со страницы
      { self: "Новое: считаем по тому, что прочитали на странице. Подумайте, что выведет каждая строка, и только потом откройте карточку.", type: 'guess', demo: 'read', tag: 'как думаете', section: 'Числа со страницы', title: 'Число <em>или текст</em>?', lead: 'Новое: считаем по ценам со страницы.', minutes: 2, notes: 'Главное: со страницы приходит текст. Последняя карточка готовит к Math.min(...numbers) в объяснении.' },
      { id: 'read', focus: [[3, 6], [7, 8], [10, 12]], self: "`textContent` всегда отдаёт текст, даже если внутри одни цифры. С текстом `+` склеивает: «0» и «180» дают «0180». Поэтому каждую цену сначала превращаем в число через `Number` (урок 2).\n\nСреднее это сумма, делённая на количество. Количество даёт `prices.length`, а `Math.round` из урока 3 округляет 216,67 до 217.\n\nДля самой низкой цены нужен массив чисел. `[...prices].map(...)` делает его из списка. `Math.min` ждёт числа через запятую, поэтому массив раскладываем тремя точками: `Math.min(...numbers)`.", type: 'theory', tag: 'тема 4 из 5', section: 'Числа со страницы', title: 'Цены со страницы: <em>считаем</em>', lead: 'Цена приходит текстом «180».', minutes: 3,
        code: 'const prices = document.querySelectorAll(".price");\n\nlet sum = 0;\nprices.forEach((p) => {\n  sum += Number(p.textContent);                // "180" → 180\n});\nconsole.log(sum);                              // 650\nconsole.log(Math.round(sum / prices.length));  // 217\n\nconst numbers = [...prices].map((p) => Number(p.textContent));\nconsole.log(numbers);                          // [180, 250, 220]\nconsole.log(Math.min(...numbers));             // 180',
        items: [['Текст в число', '`Number(...)`: «180» стал числом.', 'type conversion — преобразование типа'], ['Среднее', 'Делим на `length`, `Math.round` округляет.', 'average — среднее'], ['Самая низкая', 'Массив чисел, потом `Math.min(...numbers)`.', 'spread — три точки']],
        notes: 'Спросите до строки 5: «что будет без Number?» Склейка «0180250220». Это же есть в домашнем задании: сумма, средняя цена и самое дешёвое блюдо.' },
      { optional: true, self: "Складываем все цены и считаем среднее. Нажимайте «Дальше» и до последнего шага спросите себя: что будет без `Number`?", type: 'dom', demo: 'sum', tag: 'по шагам', section: 'Числа со страницы', title: 'Все цены <em>в одну сумму</em>', lead: 'Находим все цены, складываем и делим.', minutes: 2, notes: 'Спросите перед шагом с суммой: «что будет без Number?» Склейка строк, как в уроке 2.' },
      { self: "Откройте VS Code и напишите сами: посчитайте сумму всех цен и среднюю цену. Сверьте консоль с «Проверкой», потом откройте решение.", type: 'try', tag: 'заполните пропуски', section: 'Числа со страницы', title: 'Сумма <em>и средняя цена</em>', lead: 'Что сделать с текстом цены и на что делить сумму?', minutes: 2, lang: 'js', file: 'script.js', zoom: 0.9,
        code: [['index.html', '<!-- цены на витрине: -->\n<span class="price">180</span>\n<span class="price">250</span>\n<span class="price">220</span>']], task: 'Найдите все цены, выведите их сумму и среднюю цену, округлённую до целого.',
        how: 'const prices = document.querySelectorAll(".price");\nlet sum = 0;\nprices.forEach((p) => {\n  sum += ___(p.textContent);\n});\nconsole.log(sum);\nconsole.log(Math.round(sum / prices.___));', answer: 'const prices = document.querySelectorAll(".price");\nlet sum = 0;\nprices.forEach((p) => {\n  sum += Number(p.textContent);\n});\nconsole.log(sum);\nconsole.log(Math.round(sum / prices.length));', expect: ['650', '217'],
        page: SHOP, base: TRY_CSS + SHOP_CSS,
        lines: [['Number(p.textContent)', 'текст «180» стал числом.'], ['sum', '180 + 250 + 220 = 650.'], ['Math.round(sum / prices.length)', '650 / 3 = 216,67, округлили до 217.']], notes: 'Спросите: «а без Number?» Будет 0180250220, и среднее выйдет NaN.' },

      // ── тема 5: defer
      { self: "Новое: важно, где в HTML подключён скрипт. Подумайте, найдёт ли он заголовок, и только потом откройте карточку.", type: 'guess', demo: 'defer', tag: 'как думаете', section: 'Подключение', title: 'Найдёт <em>или опоздает</em>?', lead: 'Новое: где подключить скрипт.', minutes: 2, notes: 'Браузер читает HTML сверху вниз: этим объясняются все четыре карточки.' },
      { id: 'defer', focus: [[2, 3], [5, 6], [10, 10]], self: "Браузер читает HTML сверху вниз. Скрипт в `head` выполняется сразу, когда `body` ещё не прочитан. Поэтому все поиски дают `null`.\n\nАтрибут `defer` значит «отложить»: браузер скачает скрипт сразу, а выполнит, когда прочитает весь HTML. Так подключаем всегда, так подключён скрипт и в практике.\n\nСтарый способ: тег `<script>` в самом конце `body`.", type: 'theory', tag: 'тема 5 из 5', section: 'Подключение', title: 'defer: <em>скрипт ждёт HTML</em>', lead: 'Сначала HTML, потом поиск.', minutes: 2, lang: 'html', file: 'index.html',
        code: '<head>\n  <!-- ✗ скрипт выполнится до body → null -->\n  <script src="script.js"></script>\n\n  <!-- ✓ defer: ждать, пока HTML прочитан -->\n  <script src="script.js" defer></script>\n</head>\n<body>\n  <h1>Витрина «Утро»</h1>\n  <!-- или ✓ подключить в самом конце body -->\n</body>',
        items: [['Без defer', 'Скрипт выполнился до `body`, поиск даёт `null`.', 'parsing — разбор'], ['Атрибут defer', 'Выполнить скрипт после HTML.', 'defer — отложенный запуск'], ['В конце body', 'Старый способ: `<script>` перед `</body>`.', 'placement — место']],
        notes: 'Покажите вживую: уберите defer, в консоли null и TypeError. Верните, и всё работает.' },

      { id: 'debug', self: "Шесть типичных ошибок поиска на странице. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.", type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не находит</em>?', lead: 'Сначала причина словами. Потом исправление.', minutes: 3, notes: 'Требуйте называть причину словами: «забыли точку», «у списка нет textContent».' },
      { type: 'type', project: 'Табло аэропорта', tag: 'проект урока', section: 'Практика', title: 'Табло <em>аэропорта</em>', lead: 'Печатаете поиск, и найденные рейсы загораются на экране.', minutes: 12, self: 'Нажмите «Собрать проект»: код печатают поверх бледного образца, каждый шаг сразу работает. После последнего шага нажимайте на билеты и смотрите, какой рейс нашёлся. В конце проект можно скачать.', notes: 'Каждый печатает в своём темпе. На слайде видно, сколько собрал каждый. Ждать всех не нужно: не успели, продолжат дома с того же места. После шага «Опоздавшие красным» спросите: «что найдёт .flight .late с пробелом?» Ничего: пробел значит «внутри». Функции light, say и showDelay готовые, менять страницу самим будем на следующем уроке.' },
      { self: "В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code, а `index.html` в браузере. Консоль: F12 → Console. HTML и CSS не трогаем, весь код в `script.js`. «Как:» это заготовка, вместо ___ впишите своё. Она есть в шагах 1, 2, 3 и 7. Остальное пишете сами: такой код уже был на слайдах.\n\nПосле каждого шага: Ctrl+S → F5 → сравните вывод в консоли со строкой «Проверка».", type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Ревизия <em>витрины</em>', lead: 'Решите до шага: один элемент или все, какой селектор.', minutes: 15, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете. Где многие застряли, покажите шаг на экране и спросите: «один или все?», «какой селектор?», «строка или число?». Заготовки «Как» нет в шагах 4, 5, 6 и 8: этот код уже был на слайдах «Заполните пропуски», там можно подсмотреть. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: "Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nДальше самостоятельная работа. Домашнее задание ждёт в кабинете.", type: 'end', section: 'Итог', minutes: 3, notes: 'Пусть каждый про себя ответит на 5 пунктов. Домашнее задание: отчёт по меню кафе.' },
      { self: "Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).", type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>', lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте, покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: "Дополнительное задание: плейлист. Те же приёмы на другой странице — подглядывать в витрину можно. Перед каждым шагом спросите себя: один элемент или все? какой селектор? строка или число?\n\nПодсказка «Как:» есть только в первом шаге — дальше пишите сами.", type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Плейлист', lead: 'Те же приёмы на другой странице.', minutes: 14, notes: 'Для тех, кто сделал практику урока раньше. Не подсказывайте код — спрашивайте: «один элемент или все?», «какой селектор?», «строка или число?».' },
    ],

    bugs: [
      { title: 'Карточка не нашлась', problem: 'Хотели найти карточку на странице, а querySelector вернул null.', ask: 'Чего не хватает в селекторе?', task: 'Найти карточку на странице.', got: 'null.', bad: 'const card = document.querySelector("card");\nconsole.log(card);\n// null', good: 'const card = document.querySelector(".card");\nconsole.log(card);\n// <article class="card">', why: 'Без точки ищется тег `<card>`, а его нет. Класс пишут с точкой, как в CSS.' },
      { title: 'Цена не нашлась', problem: 'Хотели найти элемент с ценой, а querySelector вернул null.', ask: 'Это класс или id?', task: 'Найти элемент с ценой.', got: 'null.', bad: 'document.querySelector("#price");\n// null', good: 'document.querySelector(".price");', why: 'Решётка ищет id. У цены класс `price`, а не id. Смотрите в HTML: `class=` значит точка, `id=` значит решётка.' },
      { title: 'Ничего не нашлось', problem: 'Все поиски элементов из script.js возвращают null, хотя элементы на странице есть.', ask: 'Когда выполнился скрипт?', task: 'Найти элементы страницы из script.js.', got: 'Все поиски вернули null.', bad: '<head>\n  <script src="script.js"></script>\n</head>\n<!-- в консоли: null -->', good: '<head>\n  <script src="script.js" defer></script>\n</head>', why: 'Скрипт в head выполнился раньше, чем браузер прочитал body. С `defer` он ждёт, пока HTML прочитан.', lang: 'html', lint: { parse: false } },
      { title: 'Текст: undefined', problem: 'Хотели вывести текст всех цен, а вывелось undefined.', ask: 'Что лежит в prices: один элемент или список?', task: 'Вывести текст всех цен.', got: 'undefined.', bad: 'const prices = document.querySelectorAll(".price");\nconsole.log(prices.textContent);\n// undefined', good: 'const prices = document.querySelectorAll(".price");\nprices.forEach((p) => console.log(p.textContent));', why: 'У списка нет `textContent`, он есть у каждого элемента. Перебираем через `forEach`.' },
      { title: 'map не работает', problem: 'Хотели массив текстов всех заголовков, а получили TypeError: items.map is not a function.', ask: 'Почему у списка нет map?', task: 'Массив текстов всех заголовков.', got: 'TypeError: items.map is not a function.', bad: 'const items = document.querySelectorAll("h2");\nitems.map((h) => h.textContent);\n// TypeError: items.map is not a function', good: 'const items = document.querySelectorAll("h2");\n[...items].map((h) => h.textContent);', why: 'Список элементов (NodeList) не массив. Для `map` и `filter` его превращают в массив: `[...items]`.' },
      { title: 'Сумма склеилась', problem: 'Хотели сумму цен со страницы, 650. А получилось «0180250220».', ask: 'Что приходит со страницы: числа или строки?', task: 'Сумма цен со страницы: 650.', got: '«0180250220».', bad: 'const prices = document.querySelectorAll(".price");\nlet sum = 0;\nprices.forEach((p) => {\n  sum += p.textContent;\n});\n// "0180250220"', good: 'const prices = document.querySelectorAll(".price");\nlet sum = 0;\nprices.forEach((p) => {\n  sum += Number(p.textContent);\n});\n// 650', why: 'Со страницы приходят строки. `+=` со строкой склеивает. Сначала `Number()`.' },
    ],

    practice: {
      joint: {
        title: 'Ревизия витрины', files: 'index.html · script.js', tip: 'Страница уже свёрстана — HTML и CSS не трогаем. В <b>script.js</b> только ТЗ в комментариях. Код пишем под каждым шагом.',
        tasks: [
          ['Заголовок', 'querySelector("h1")', 'НОВОЕ: querySelector'],
          ['Счётчик', 'querySelector("#count")', 'урок 2: typeof'],
          ['Первая цена', '".card .price"', 'НОВОЕ: селектор внутри'],
          ['Сколько товаров', 'querySelectorAll(".card")', 'НОВОЕ: NodeList'],
          ['Названия', 'names.forEach(...)', 'урок 12: forEach'],
          ['Сумма цен', 'sum += Number(...)', 'урок 3: +='],
          ['Со скидкой', '".card.sale"', 'НОВОЕ: два класса'],
          ['Нет элемента', 'if (el === null)', 'урок 5: if + null'],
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
      ['Найти один', 'querySelector', '«квери селектор»', 'document.querySelector("h1")'],
      ['Найти все', 'querySelectorAll', '«квери селектор олл»', 'document.querySelectorAll(".card")'],
      ['Список узлов', 'NodeList', '«нод лист»', 'cards.length'],
      ['Похож на массив', 'array-like', '«псевдомассив»', '[...cards]'],
      ['Текстовое содержимое', 'textContent', '«текст контент»', 'el.textContent'],
      ['Родитель · ребёнок', 'parent · child', '«родитель», «дочерний»', 'main → .card'],
      ['Ничего не найдено', 'null', '«нал»', 'document.querySelector(".nope")'],
      ['Ошибка типа', 'TypeError', '«тайп эррор»', 'null.textContent'],
      ['Среднее', 'average', '«эверидж»', 'Math.round(sum / prices.length)'],
      ['Отложенный скрипт', 'defer', '«дефер»', '<script defer>'],
      ['Дерево документа', 'DOM tree', '«дерево»', 'html → body → h1'],
    ],

    summary: [
      ['DOM', 'Document Object Model', ['Браузер строит из HTML дерево объектов.', 'Каждый тег стал элементом со свойствами.', '`document`: вход в дерево.']],
      ['Найти один', 'querySelector', ['`document.querySelector("селектор")`.', 'Отдаёт первый подходящий элемент.', '`el.textContent`: текст внутри.']],
      ['Не нашлось', 'null', ['Нет элемента: `querySelector` вернул `null`.', 'Ошибка на строке, где читают свойство у `null`.', 'Сначала `if (el === null)`, потом читаем.']],
      ['Найти все', 'querySelectorAll', ['Отдаёт `NodeList`, список элементов.', 'Есть `length`, `[0]`, `forEach`.', 'Нет `map` и `filter`: `[...list]`.']],
      ['Числа со страницы', 'Number', ['Текст со страницы строка: `Number(el.textContent)`.', 'Среднее: `Math.round(sum / list.length)`.', 'Минимум: `Math.min(...numbers)`.']],
      ['Подключение', 'defer', ['`<script src="script.js" defer>`: ждать HTML.', 'Без defer в head поиск даёт `null`.', 'Или скрипт в конце body.']],
    ],
    exceptions: [
      '`querySelector("card")` ищет тег `<card>`. Класс пишут с точкой: `".card"`.',
      'Решётка `#` для id, точка для класса. Перепутали: `null`.',
      '`null` сам не ошибка. Ошибка, когда у `null` читают свойство.',
      'Текст ошибки «Cannot read properties of null»: проверьте селектор и `defer`.',
      '`querySelector` возвращает только первый элемент, даже если подходят десять.',
      '`querySelectorAll` без совпадений даёт пустой список (`length` 0), а не `null`.',
      'У NodeList нет `textContent`: читаем у каждого элемента через `forEach`.',
      'У NodeList нет `map` и `filter`: `[...list].map(...)`.',
      '`textContent` всегда строка: `"180" + "250"` даёт `"180250"`.',
      '`Number("180 сом")` даёт `NaN`: в тексте цены должны быть только цифры.',
    ],
  };
})();
