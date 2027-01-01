/* JavaScript #15. DOM: изменение страницы. Стандарт 2 (как js/22): цели, пример из жизни, «Как думаете», пропуски; страница меняется на слайде. */
(() => {
  const SHOP = '<h1>Витрина «Утро»</h1>\n<p>В корзине: <span id="count">0</span></p>\n<main class="catalog">\n  <article class="card" data-price="180">\n    <h2>Чай</h2>\n    <span class="price">180</span>\n    <button>Купить</button>\n  </article>\n  <article class="card" data-price="250">\n    <h2>Кофе</h2>\n    <span class="price">250</span>\n    <button>Купить</button>\n  </article>\n  <article class="card sale" data-price="220">\n    <h2>Какао</h2>\n    <span class="price">220</span>\n    <button>Купить</button>\n  </article>\n</main>';
  const CSS = 'h1{margin:0 0 4px;font-size:30px;letter-spacing:-.02em}p{margin:0 0 16px;color:#555}#count{display:inline-block;min-width:22px;padding:0 6px;border-radius:6px;background:#f1efe8;text-align:center;font-weight:700}'
    + '.catalog{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}.card{position:relative;border:1px solid #e4e2da;border-radius:14px;padding:14px;background:#fffdf8;transition:all .3s}.card h2{margin:0 0 6px;font-size:20px}'
    + '.price{display:block;font-weight:800;font-size:18px;margin-bottom:10px}.card button{border:0;border-radius:9px;padding:7px 12px;background:#1d1f24;color:#fff;font:600 13px Inter,sans-serif}.card button:disabled{background:#c9c6bd;color:#666}'
    + '.sale{background:#fff4e6;border-color:#f3c99a}.sale h2::after{content:" −10%";color:#c2531d;font-size:14px}'
    + '.hit{box-shadow:0 0 0 3px #7b45d6}.hit::before{content:"ХИТ";position:absolute;top:-10px;right:10px;background:#7b45d6;color:#fff;font:700 11px/20px Inter;padding:0 8px;border-radius:10px}.sold{opacity:.45}';
  // «Заполните пропуски»: витрина живой страницей; после «Показать решение» решение выполняется на ней
  const TRY_CSS = 'body{margin:0;padding:16px 18px;font:16px/1.4 Inter,Arial,sans-serif;color:#1d1f24;background:#fff}#menu{margin:12px 0 0;padding-left:22px}';
  const PAGE = SHOP + '\n<ul id="menu"></ul>';
  const run = (answer) => PAGE + '<script>' + answer + '<\/script>';

  window.LESSON = {
    track: 'js', n: 15, title: 'DOM: изменение страницы', standard: 2,
    methods: ['setAttribute', 'getAttribute', 'disabled', 'hidden', 'src', 'alt', 'href', 'backgroundColor', 'fontSize', 'color'],
    materials: {
      joint: { title: 'Практика: распродажа на витрине', files: ['script.js', 'index.html', 'style.css'] },
      solo: { title: 'Дополнительно: профиль игрока', files: ['script.js', 'index.html', 'style.css'] },
      homework: { title: 'Домашнее задание: карточка товара оживает', files: ['script.js', 'index.html', 'style.css'] },
    },
    platform: {
      homework: `«Карточка товара оживает»

Страница товара уже свёрстана, но она «мёртвая»: старое название и фото, скидки нет, кнопка «Купить» не знает, сколько осталось на складе. Оживите её с помощью JavaScript.

Как делать:
1. Скачайте homework.zip и распакуйте.
2. Откройте папку в VS Code, а index.html в браузере. Консоль: F12 → Console.
3. HTML и CSS не меняем, но смотрим в них id, классы и data-атрибуты. Весь код в script.js, под каждым шагом:
   «Что:» это описание, что сделать;
   «Как:» это заготовка, вместо ___ впишите своё. Она есть у четырёх шагов с новой темой, остальные пишете сами;
   «Проверка:» это то, что должно появиться в консоли.
4. После каждого шага: Ctrl+S → F5 → смотрите и на страницу, и в консоль.

Что нужно сделать (8 шагов):
• записать новое название: textContent;
• прочитать две цены из data-атрибутов и посчитать скидку: dataset;
• вставить значок со скидкой: innerHTML;
• выбрать цвет цены по размеру скидки: classList и if;
• поменять фото и подпись: src, alt;
• выключить кнопки цветов, которых нет: disabled;
• задать ширину полоски склада: style;
• написать функцию, которая считает сумму заказа и не даёт купить больше, чем есть.

После шага 8 письменно ответьте на 3 вопроса. В конце файла бонус по желанию (галочки, ссылка, «В избранное») и «Своё задание».
Если что-то забыли: презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Страница<br><span>оживает</span>',
      sub: 'Меняем текст, классы, стили и атрибуты найденных элементов. Страница меняется сразу, без перезагрузки.',
      goals: [
        ['Поменять текст элемента на странице', 'text', "`el.textContent = \"…\"` меняет текст сразу, без перезагрузки"],
        ['Вставить на страницу готовую разметку', 'html', "`innerHTML` разбирает теги, чужой текст только через `textContent`"],
        ['Переключить оформление элемента классом', 'class', "`classList.add`, `remove`, `toggle` меняют один класс, другие на месте"],
        ['Задать стиль элемента из JavaScript', 'style', "`el.style.fontSize = \"40px\"`: имя слитно, значение с единицей"],
        ['Поменять атрибуты элемента из JavaScript', 'attr', "`img.src` меняет картинку, `dataset.price` читает `data-price`"],
      ],
    },
    end: {
      next: 'события. Страница будет меняться по клику, вводу и наведению.',
    },

    dom: {
      change: {
        html: SHOP, css: CSS,
        code: 'const title = document.querySelector("h1");\ntitle.textContent = "Витрина «Вечер»";\n\nconst count = document.querySelector("#count");\ncount.textContent = Number(count.textContent) + 1;\n\nconst btn = document.querySelector(".card button");\nbtn.textContent = "В корзине ✓";',
        steps: [
          { line: 1, sel: 'h1', logs: [], label: 'Сначала находим элемент, как на прошлом уроке.' },
          { line: 2, sel: 'h1', apply: 'document.querySelector("h1").textContent = "Витрина «Вечер»"', logs: [], label: '`textContent =` записывает новый текст. Страница поменялась сразу, без перезагрузки.', term: 'textContent — текст элемента' },
          { line: 4, sel: '#count', logs: [], label: 'Счётчик корзины. В нём строка "0".' },
          { line: 5, sel: '#count', apply: 'var c = document.querySelector("#count"); c.textContent = Number(c.textContent) + 1', logs: [], label: 'Прочитали "0", сделали числом, прибавили 1 и записали обратно. На странице «1».', term: 'Number() — строка в число' },
          { line: 7, sel: '.card button', logs: [], label: 'Первая кнопка «Купить».' },
          { line: 8, sel: '.card button', apply: 'document.querySelector(".card button").textContent = "В корзине ✓"', logs: [], label: 'Текст кнопки поменялся. Другие кнопки остались «Купить»: `querySelector` нашёл только первую.' },
        ],
      },
      style: {
        html: SHOP, css: CSS,
        code: 'const title = document.querySelector("h1");\n\ntitle.style.color = "tomato";\ntitle.style.backgroundColor = "#fff4e6";\ntitle.style.fontSize = "40px";\n\nconsole.log(title.style.color);\n\n// постоянный вид: класс, описанный в CSS\ndocument.querySelector(".card").classList.add("sold");',
        steps: [
          { line: 3, sel: 'h1', apply: 'document.querySelector("h1").style.color = "tomato"', logs: [], label: '`style.color` это CSS-свойство `color`, только записанное из JavaScript.', term: 'inline style — стиль в атрибуте style' },
          { line: 4, sel: 'h1', apply: 'document.querySelector("h1").style.backgroundColor = "#fff4e6"', logs: [], label: 'CSS `background-color` в JavaScript пишется слитно: `backgroundColor`. Дефис означал бы минус.', term: 'camelCase — верблюжий регистр' },
          { line: 5, sel: 'h1', apply: 'document.querySelector("h1").style.fontSize = "40px"', logs: [], label: 'Значение пишут строкой с единицами: `"40px"`. Просто `40` браузер пропустит.' },
          { line: 7, sel: 'h1', logs: [['tomato', 'string']], label: '`style` читает только то, что записали из JavaScript или в атрибуте `style`. Цвет из CSS-файла он не видит.' },
          { line: 10, sel: '.card.sold', apply: 'document.querySelector(".card").classList.add("sold")', logs: [['tomato', 'string']], label: 'Постоянный вид описывают в CSS-классе, JavaScript его только включает. Цвет карточки потом меняют в одном CSS-файле.', term: 'separation of concerns — разделение ответственности' },
        ],
      },
      data: {
        html: SHOP, css: CSS,
        code: 'const cards = document.querySelectorAll(".card");\n\ncards.forEach((card) => {\n  const price = Number(card.dataset.price);\n  const newPrice = price * 0.9;\n  card.querySelector(".price").textContent = newPrice;\n  card.classList.add("sale");\n});\n\nconsole.log(cards[0].dataset.price);',
        steps: [
          { line: 1, sel: '.card', all: true, logs: [], label: 'Все три карточки. У каждой в HTML есть атрибут `data-price`.' },
          { line: 4, sel: '.card', all: true, logs: [], label: '`card.dataset.price` читает `data-price`. Оттуда приходит строка, поэтому `Number()`.', term: 'dataset — data-атрибуты' },
          { line: 6, sel: '.price', all: true, apply: 'document.querySelectorAll(".card").forEach(function(c){ c.querySelector(".price").textContent = Number(c.dataset.price) * 0.9; })', logs: [], label: '`card.querySelector` ищет только внутри этой карточки, поэтому у каждой своя цена. Скидка 10%: 162, 225, 198.' },
          { line: 7, sel: '.card.sale', all: true, apply: 'document.querySelectorAll(".card").forEach(function(c){ c.classList.add("sale"); })', logs: [], label: 'Всем карточкам класс `sale`. У «Какао» он уже был: `add` второй раз ничего не добавит.' },
          { line: 10, sel: '.card', logs: [['180', 'string']], label: 'Исходная цена осталась в `data-price`: поменяли текст на странице, а данные целы.' },
        ],
      },
    },

    views: {
      // textContent или innerHTML: одна строка, два результата
      html(s, st, h) {
        const picks = s.picks, i = st.pick ?? 1, v = picks[i];
        return '<div class="hv-wrap"><div class="conv-picks"><span class="caps">строка =</span>' + picks.map((p, k) => '<button class="conv-pick ' + (k === i ? 'on' : '') + '" data-action="conv" data-value="' + k + '">' + h.esc(p) + '</button>').join('') + '</div>'
          + '<div class="hv-grid"><div class="hv-col"><div class="hv-code">' + h.inlineCode('el.textContent = ' + JSON.stringify(v)) + '</div><div class="hv-box text">' + h.esc(v) + '</div><p>Строка показана буква в букву, теги видны. Подходит для любого текста.</p></div>'
          + '<div class="hv-col"><div class="hv-code">' + h.inlineCode('el.innerHTML = ' + JSON.stringify(v)) + '</div><div class="hv-box">' + v + '</div><p>Строка разобрана как HTML, теги стали элементами. Только для своего, проверенного текста.</p></div></div></div>';
      },
    },

    guess: {
      // угадываем ДО объяснения: у каждой карточки свой вопрос и «почему»; код не длиннее 4 строк
      text: {
        prompt: 'что станет?', cols: 2,
        items: [
          ['const h = document.querySelector("h1");\nh.textContent = "Вечер";', 'заголовок «Вечер»', 'string', 'Что станет на странице?', 'Записали новый текст, и страница поменялась сразу, без перезагрузки.'],
          ['document.querySelector("#count").textContent = 2 + 1;', '«3»', 'string', 'Что покажет счётчик?', 'Сначала посчиталось 3, потом число стало текстом на странице.'],
          ['const h = document.querySelector("h1");\nh.textContent = "Вечер";\nconsole.log(h.textContent);', 'Вечер', 'string', 'Что выведется?', 'Читаем то, что только что записали.'],
          ['// в счётчике сейчас «0»\nconst count = document.querySelector("#count");\ncount.textContent = count.textContent + 1;', '«01»', 'string', 'Что покажет счётчик?', '`textContent` отдаёт строку: "0" + 1 склеивается в "01". Нужен `Number()`, как на уроке 14.'],
        ],
      },
      html: {
        prompt: 'что увидит человек?', cols: 2,
        items: [
          ['box.textContent = "<b>Чай</b>";', '<b>Чай</b> с тегами', 'string', 'Что увидит человек?', '`textContent` ничего не разбирает: теги покажутся как текст.'],
          ['box.innerHTML = "<b>Чай</b>";', 'жирное «Чай»', 'element', 'Что увидит человек?', '`innerHTML` разбирает строку как HTML, и тег сработал.'],
          ['menu.innerHTML = "<li>Чай</li><li>Кофе</li>";', 'два пункта списка', 'element', 'Что появится в списке?', 'Через `innerHTML` вставляют сразу несколько элементов.'],
          ['// message: текст, который человек написал в чат\nbox.innerHTML = message;', 'опасно', 'error', 'Можно ли так?', 'В сообщение можно вписать HTML с кодом, и код выполнится. Чужой текст только через `textContent`.'],
        ],
      },
      class: {
        prompt: 'какие классы?', cols: 2,
        items: [
          ['card.classList.add("hit");', '"card hit"', 'string', 'У карточки класс "card". Что станет?', 'Остальные классы не трогаются, добавился ещё один.'],
          ['card.classList.toggle("hit");\ncard.classList.toggle("hit");\nconsole.log(card.classList.contains("hit"));', 'false', 'boolean', 'Сначала класса hit нет. Что выведется?', 'Первый `toggle` добавил класс, второй убрал.'],
          ['card.className = "hit";', '"hit", card пропал', 'error', 'Было "card sale". Что станет?', '`className =` заменяет ВСЕ классы. Для одного класса есть `classList`.'],
          ['card.classList.remove("sale");', '"card"', 'string', 'Было "card sale". Что станет?', 'Убрали только `sale`, остальные на месте.'],
        ],
      },
      style: {
        prompt: 'сработает?', cols: 2,
        items: [
          ['title.style.color = "tomato";', 'заголовок красный', 'string', 'Что станет?', 'Это CSS-свойство `color`, только записанное из JavaScript.'],
          ['title.style.fontSize = 40;', 'ничего', 'error', 'Что станет?', 'Нужна строка с единицами, как в CSS: `"40px"`.'],
          ['title.style.background-color = "red";', 'SyntaxError', 'error', 'Что будет?', 'Дефис в JavaScript означает минус. Свойство пишется слитно: `backgroundColor`.'],
          ['title.style.backgroundColor = "#fff4e6";', 'светлый фон', 'string', 'Что станет?', '`background-color` в JavaScript пишется `backgroundColor`.'],
        ],
      },
      attr: {
        prompt: 'что вернёт?', cols: 2,
        items: [
          ['img.src = "tea.png";', 'другая картинка', 'string', 'Что станет?', 'У `img` свойство `src` хранит адрес картинки. Поменяли адрес, картинка новая.'],
          ['// <article data-price="180">\ncard.dataset.price', '"180"', 'string', 'Что вернёт?', '`data-price` читается через `dataset.price`. Как всё со страницы, это строка.'],
          ['// <div data-old-price="200">\ncard.dataset.oldPrice', '"200"', 'string', 'Что вернёт?', 'Дефис в имени пропадает, следующая буква становится заглавной: `oldPrice`.'],
          ['block.hidden = true;', 'блок спрятан', 'boolean', 'Что станет?', '`hidden = true` прячет элемент, как будто его нет. `false` показывает обратно.'],
        ],
      },
    },

    // «Без кода» (шаблон движка scene, docs/STANDARD.md §2.6.2): пара «из жизни → в коде» для текста и для класса
    scene: { main: { steps: [
      { art: 'board', screen: true, title: 'ВЫЛЕТ', rows: [['Ош', '10:20'], ['Москва', 'задержан'], ['Стамбул', '11:05']], mark: 2, label: 'Табло аэропорта', say: 'Рейс в Москву задержали. Диспетчер поменял одну строку, остальные остались. Табло не выключали и не печатали заново.' },
      { art: 'editor', ok: true, lines: ['title.textContent =', '  "Витрина «Вечер»";'], bad: [2, 2, 19], tip: 'новый текст', label: 'Текст в JavaScript', say: 'На странице так же: нашли заголовок и записали в него новый текст. Остальная страница осталась как была.' },
      { art: 'sign', closed: true, flip: true, label: 'Табличка кафе', say: 'Кафе закрылось, и табличку перевернули. Обе стороны, «Открыто» и «Закрыто», напечатали заранее. Каждый вечер табличку не рисуют.' },
      { art: 'editor', ok: true, lines: ['// card: карточка «Чай»','card.classList.add("sold");'], bad: [2, 15, 26], tip: 'вид описан в CSS', label: 'Класс в JavaScript', say: 'Карточке «Чай» добавили класс `sold` (продано), и она стала бледной. Как выглядит этот класс, заранее написано в CSS. JavaScript только включает и выключает класс.' },
    ], sum: 'Меняем один элемент: его текст или класс. Перезагрузка не нужна.', term: 'DOM manipulation — изменение страницы' } },

    slides: [
      { self: "Тема урока: меняем найденные элементы. Текст, классы, стили и атрибуты меняются сразу, без перезагрузки. Менять по клику будем на следующем уроке.\n\nНа обложке то, что вы сможете после урока. В конце вернётесь к этому списку и проверите себя.", type: 'cover', section: 'Начало', minutes: 1, notes: 'На прошлом уроке элементы нашли, сегодня их меняем. Весь код выполняется при загрузке страницы; по клику будет на уроке про события. Прочитайте вслух 5 пунктов «вы сможете».' },
      { self: "Разминка по уроку 14: `querySelector` без совпадений отдаёт `null`, а `querySelectorAll` отдаёт пустой список длиной 0.", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>поиск</em>', lead: 'Урок 14: что вернёт querySelector, если ничего не нашлось?', minutes: 2,
        code: 'const a = document.querySelector(".nope");\nconst b = document.querySelectorAll(".nope");\nconsole.log(a, b.length);', question: 'Что выведется?', choices: ['null 0', 'null null', 'undefined 0', 'Ошибка'], correct: 0,
        explain: '`querySelector` без совпадений отдаёт `null`, `querySelectorAll` отдаёт пустой список с `length` 0. Сегодня меняем то, что нашлось.', notes: 'Голосование с устройств (кнопка на слайде). Мостик: менять можно только найденный элемент, у `null` менять нечего.' },
      { self: "Разминка по уроку 13: `b = a` не делает копию. Это вторая ссылка на тот же объект: меняем через `b`, видно через `a`.\n\nСегодня так же: в переменной лежит ссылка на элемент страницы.", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>ссылки</em>', lead: 'Урок 13: две переменные, один объект.', minutes: 1,
        code: 'const a = { title: "Чай" };\nconst b = a;\nb.title = "Кофе";\nconsole.log(a.title);', question: 'Что выведется?', choices: ['Кофе', 'Чай', 'undefined', 'Ошибка'], correct: 0,
        explain: '`a` и `b` ссылаются на один объект. Сегодня в переменной будет ссылка на элемент страницы: поменяли через неё, и поменялась страница.', notes: 'Если много «Чай», вернитесь к уроку 13, слайд «Ссылка или ксерокопия».' },

      // ── без кода
      { self: "Прежде чем писать код, посмотрим, как вообще меняют страницу. Табло в аэропорту не печатают заново: меняют одну строку. Табличку «Открыто / Закрыто» не рисуют: переворачивают.\n\nСо страницей так же: находим элемент и меняем у него текст или класс. Остальная страница остаётся как была.\n\nЛистайте шаги кнопкой «Следующий шаг».", type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Изменение DOM: <em>меняем один элемент</em>', lead: 'Страницу не собирают заново, меняют одно место.', minutes: 2, notes: 'Без кода. Спросите: «Когда в Telegram приходит сообщение, страница перезагружается?» Нет, добавляется одно место. На табличке: обе стороны напечатаны заранее, как класс в CSS; JavaScript только переворачивает.' },

      // ── тема 1: textContent
      { self: "Эту запись ещё не объясняли. Подумайте, что станет на странице, и только потом откройте карточку: под ответом будет объяснение. Ошибиться не страшно: свою догадку потом сравните с объяснением, так оно и запоминается.", type: 'guess', demo: 'text', tag: 'как думаете', section: 'Текст', title: 'Что станет <em>на странице</em>?', lead: 'Новое: запись в свойство, элемент.textContent = "…".', minutes: 2, notes: 'Главное: то же свойство, что читали на уроке 14, теперь стоит слева от =. Последняя карточка про урок 14: строка "0" + 1 даёт "01".' },
      { id: 'text', focus: [[4, 5], [7, 8], [10, 12]], self: "В переменной `title` лежит ссылка на заголовок страницы, как ссылка на объект в уроке 13. Записали в свойство, и браузер сразу перерисовал заголовок.\n\nСправа от `=` и в `console.log` свойство читают (урок 14). Слева от `=` в него записывают: `title.textContent = \"Витрина «Вечер»\"`.\n\nСчётчик корзины меняют так: прочитать текст, сделать числом, прибавить 1, записать обратно. Без `Number()` получится «01».\n\nМеняется только открытая страница. Файл index.html остаётся прежним, после F5 всё как было.", type: 'theory', tag: 'тема 1 из 5', section: 'Текст', title: 'textContent: <em>записать текст</em>', lead: 'Как табло: поменяли одну строку.', minutes: 3,
        code: 'const title = document.querySelector("h1");\nconst count = document.querySelector("#count");\n\n// читаем (урок 14)\nconsole.log(title.textContent);   // Витрина «Утро»\n\n// записываем (сегодня)\ntitle.textContent = "Витрина «Вечер»";\n\n// счётчик: прочитать, прибавить 1, записать\ncount.textContent = Number(count.textContent) + 1;\nconsole.log(count.textContent);   // 1',
        items: [['Чтение', 'Свойство в `console.log` или справа от `=` читают, как на уроке 14.', 'getter — чтение свойства'], ['Запись', 'Свойство слева от `=`: страница меняется сразу. После F5 всё как было.', 'setter — запись в свойство'], ['Число в тексте', '`textContent` это строка: без `Number()` будет «01».', 'type conversion — приведение типа']],
        notes: 'Свяжите с уроком 13: элемент в переменной это ссылка, как объект в памяти. Спросите: «Что будет после F5?» Всё вернётся: файл мы не меняли, только страницу в браузере.' },
      { optional: true, self: "Слева код, справа живая витрина. Каждый шаг меняет одно место. Нажимайте «Дальше» и до нажатия угадывайте, что изменится на странице.", type: 'dom', demo: 'change', tag: 'по шагам', section: 'Текст', title: 'Меняем <em>витрину</em>', lead: 'Слева код, справа живая страница.', minutes: 2, notes: 'Перед каждым шагом спрашивайте: «Что изменится на странице?» На последнем шаге: почему поменялась только первая кнопка? querySelector отдаёт первый найденный элемент.' },
      { self: "Откройте VS Code и напишите сами. Слева HTML витрины, справа задача и заготовка: вместо ___ впишите своё. Нажмите «Показать решение», и витрина на слайде поменяется.", type: 'try', tag: 'заполните пропуски', section: 'Текст', title: 'Вечерняя <em>витрина</em>', lead: 'Какое свойство и какую функцию вписать?', minutes: 2, lang: 'js', file: 'script.js', zoom: 0.9,
        code: [['index.html', '<h1>Витрина «Утро»</h1>\n<p>В корзине: <span id="count">0</span></p>']], task: 'Поменяйте заголовок на «Витрина «Вечер»». Прибавьте 1 к счётчику корзины `#count`. Выведите счётчик в консоль.',
        how: 'const title = document.querySelector("h1");\ntitle.___ = "Витрина «Вечер»";\nconst count = document.querySelector("#count");\ncount.textContent = ___(count.textContent) + 1;\nconsole.log(count.textContent);', answer: 'const title = document.querySelector("h1");\ntitle.textContent = "Витрина «Вечер»";\nconst count = document.querySelector("#count");\ncount.textContent = Number(count.textContent) + 1;\nconsole.log(count.textContent);', expect: ['1'],
        page: PAGE, pageOpen: run('const title = document.querySelector("h1");\ntitle.textContent = "Витрина «Вечер»";\nconst count = document.querySelector("#count");\ncount.textContent = Number(count.textContent) + 1;'), base: TRY_CSS + CSS,
        lines: [['title.textContent = …', 'новый текст заголовка.'], ['Number(count.textContent)', 'строка "0" стала числом 0.'], ['+ 1', '0 + 1 = 1, на странице «1».']], notes: 'Покажите: решение поменяло витрину прямо на слайде. Спросите: «Что будет без Number()?» В счётчике «01».' },

      // ── тема 2: innerHTML
      { self: "Новое: `innerHTML` вставляет разметку, теги в строке становятся элементами. Подумайте, что увидит человек, и только потом откройте карточку.", type: 'guess', demo: 'html', tag: 'как думаете', section: 'innerHTML', title: 'Тег <em>или текст</em>?', lead: 'Новое: innerHTML вставляет разметку.', minutes: 2, notes: 'Последняя карточка про безопасность. Пусть объяснят, почему опасно.' },
      { id: 'html', focus: [[3, 4], [6, 7], [9, 11]], self: "`textContent` и `innerHTML` оба меняют содержимое элемента. Разница в том, что происходит с тегами внутри строки.\n\n`textContent` показывает строку буква в букву, теги видны. `innerHTML` разбирает строку как HTML, теги становятся элементами. Так вставляют жирный текст, список, целую карточку.\n\nТекст, который ввёл человек (имя, комментарий), выводят только через `textContent`. Строка `<img src=x onerror=alert(1)>` похожа на картинку. Через `innerHTML` браузер создаст картинку с адресом `x`, она не загрузится, и браузер выполнит код из `onerror`. Через `textContent` эта строка просто покажется буквами.", type: 'theory', tag: 'тема 2 из 5', section: 'innerHTML', title: 'innerHTML: <em>вставить разметку</em>', lead: 'textContent пишет буквы, а второй способ строит теги.', minutes: 3,
        code: 'const banner = document.querySelector("#banner");\n\nbanner.textContent = "<b>Скидка 10%</b>";\n// на странице: <b>Скидка 10%</b>, теги видны\n\nbanner.innerHTML = "<b>Скидка 10%</b>";\n// на странице: жирное «Скидка 10%»\n\n// имя ввёл человек: только textContent\nconst name = "<img src=x onerror=alert(1)>";\nbanner.textContent = "Привет, " + name;',
        items: [['textContent', 'Строка показывается буква в букву, теги видны. Подходит для любых данных.', 'textContent — текст элемента'], ['innerHTML', '`banner.innerHTML = "<b>…</b>"`: «вставь внутрь эту разметку».', 'innerHTML — HTML внутри элемента'], ['Чужой текст', 'Имя или комментарий в `innerHTML`: туда можно подсунуть код.', 'XSS — межсайтовый скриптинг']],
        notes: 'Строка с onerror: картинка с адресом x не загрузится, и браузер выполнит код из onerror. Так через innerHTML взламывают сайты (XSS). Правило: чужой текст только через textContent.' },
      { optional: true, self: "Выберите строку сверху и сравните, что покажет страница через `textContent` и через `innerHTML`.", type: 'html', tag: 'сравнение', section: 'innerHTML', title: 'Одна строка, <em>два результата</em>', lead: 'Выберите вариант сверху: слева и справа разная картина.', minutes: 1, picks: ['Чай', '<b>Чай</b>', '<i>скидка</i> 10%', '<ul><li>Чай</li><li>Кофе</li></ul>', 'Тег <b> делает жирным'],
        notes: 'Последний пример: innerHTML принял <b> за тег. Слово «<b>» пропало, а остальное стало жирным. textContent показывает строку как есть.' },
      { self: "Откройте VS Code и напишите сами: на витрине есть пустой список `#menu`. Нажмите «Показать решение», и в нём появятся пункты.", type: 'try', tag: 'заполните пропуски', section: 'innerHTML', title: 'Меню <em>одной строкой</em>', lead: 'Какое свойство вставит теги как элементы?', minutes: 2, lang: 'js', file: 'script.js', zoom: 0.9,
        code: [['index.html', '<!-- под витриной пустой список -->\n<ul id="menu"></ul>']], task: 'Вставьте в `#menu` два пункта: Чай и Кофе. Выведите, сколько элементов стало внутри.',
        how: 'const menu = document.querySelector("#menu");\nmenu.___ = "<li>Чай</li><li>Кофе</li>";\nconsole.log(menu.children.___);', answer: 'const menu = document.querySelector("#menu");\nmenu.innerHTML = "<li>Чай</li><li>Кофе</li>";\nconsole.log(menu.children.length);', expect: ['2'],
        page: PAGE, pageOpen: run('document.querySelector("#menu").innerHTML = "<li>Чай</li><li>Кофе</li>";'), base: TRY_CSS + CSS,
        lines: [['menu.innerHTML = …', 'строка разобрана как HTML.'], ['<li>…</li><li>…</li>', 'два новых пункта списка.'], ['children.length', 'внутри 2 элемента.']], notes: 'Спросите: «А через textContent?» Будет один пункт текста с видимыми тегами, `children.length` 0.' },
      { optional: true, self: "Проверьте себя: строку с тегами записали через `textContent`. Что будет на странице?", type: 'quiz', vote: true, tag: 'проверка', section: 'innerHTML', title: 'Что увидит <em>человек</em>?', lead: 'Вставили строку с тегами.', minutes: 1,
        code: 'const box = document.querySelector("#box");\nbox.textContent = "<b>Скидка</b>";', question: 'Что будет на странице?', choices: ['жирное «Скидка»', 'текст <b>Скидка</b> вместе с тегами', 'пусто', 'ошибка'], correct: 1,
        explain: '`textContent` ничего не разбирает, теги покажутся как текст. Жирным было бы через `innerHTML`.', notes: 'Голосование с устройств.' },

      // ── тема 3: classList
      { self: "Новое: менять оформление классами. Подумайте, какие классы останутся, и только потом откройте карточку.", type: 'guess', demo: 'class', tag: 'как думаете', section: 'Классы', title: 'Какие <em>классы</em> останутся?', lead: 'Новое: classList умеет добавить, убрать и переключить.', minutes: 2, notes: 'Третья карточка с ловушкой: className заменяет все классы.' },
      { id: 'class', focus: [[3, 3], [5, 6], [9, 9]], self: "Как выглядит карточка-хит, уже написано в CSS: класс `.hit` даёт рамку и значок. JavaScript только включает и выключает классы, как переворачивают табличку.\n\n`add` добавляет класс, `remove` убирает, `toggle` переключает (был: убрать, не было: добавить), `contains` проверяет, есть ли. Остальные классы не трогаются.\n\n`className = \"…\"` заменяет ВСЕ классы сразу, поэтому для одного класса он не подходит.", type: 'theory', tag: 'тема 3 из 5', section: 'Классы', title: 'classList: <em>включить и выключить класс</em>', lead: 'Как табличка: обе стороны готовы, её переворачивают.', minutes: 3,
        code: 'const card = document.querySelector(".card");\n\ncard.classList.add("hit");        // добавить\ncard.classList.remove("sale");    // убрать\ncard.classList.toggle("sold");    // есть → убрать,\n                                  // нет → добавить\ncard.classList.contains("hit");   // true / false\n\ncard.className = "card";  // заменит ВСЕ классы',
        items: [['Как читать', '`card.classList.add("hit")`: «добавь карточке класс hit». Остальные классы на месте.', 'classList — список классов'], ['toggle', 'Был класс: убрать, не было: добавить. Так работают «избранное» и тёмная тема.', 'toggle — переключить'], ['className', '`className =` заменяет все классы. Для одного класса есть `classList`.', 'className — все классы строкой']],
        notes: 'toggle работает в «избранном», тёмной теме, открытии меню. По клику это будет на уроке про события.' },
      { self: "Откройте VS Code и напишите сами: отметьте «Какао» как хит. Нажмите «Показать решение», и на витрине появится значок «ХИТ».", type: 'try', tag: 'заполните пропуски', section: 'Классы', title: 'Какао: <em>хит</em>', lead: 'Какие два метода classList вписать?', minutes: 2, lang: 'js', file: 'script.js', zoom: 0.9,
        code: [['index.html', '<article class="card sale" data-price="220">\n  <h2>Какао</h2> …\n</article>']], task: 'У карточки `.card.sale` добавьте класс `hit` и уберите `sale`. Выведите классы карточки.',
        how: 'const cocoa = document.querySelector(".card.sale");\ncocoa.classList.___("hit");\ncocoa.classList.___("sale");\nconsole.log(cocoa.className);', answer: 'const cocoa = document.querySelector(".card.sale");\ncocoa.classList.add("hit");\ncocoa.classList.remove("sale");\nconsole.log(cocoa.className);', expect: ['card hit'],
        page: PAGE, pageOpen: run('const cocoa = document.querySelector(".card.sale");\ncocoa.classList.add("hit");\ncocoa.classList.remove("sale");'), base: TRY_CSS + CSS,
        lines: [['classList.add("hit")', 'появились рамка и «ХИТ», так описано в CSS.'], ['classList.remove("sale")', 'скидка пропала.'], ['className', 'осталось «card hit».']], notes: 'Спросите: «А className = "hit"?» Карточка потеряет класс card и всё его оформление.' },
      { optional: true, self: "Проверьте себя: два `toggle` подряд. Есть ли класс в конце?", type: 'quiz', vote: true, tag: 'проверка', section: 'Классы', title: 'Дважды <em>toggle</em>', lead: 'У карточки сначала нет класса hit.', minutes: 1,
        code: 'const card = document.querySelector(".card");\ncard.classList.toggle("hit");\ncard.classList.toggle("hit");\nconsole.log(card.classList.contains("hit"));', question: 'Что выведется?', choices: ['true', 'false', '"hit"', 'Ошибка'], correct: 1,
        explain: 'Первый `toggle` добавил класс, второй убрал. `contains` отдаёт `false`.', notes: 'Голосование с устройств.' },

      // ── тема 4: style
      { self: "Новое: задать стиль прямо из JavaScript. Подумайте, сработает ли, и только потом откройте карточку.", type: 'guess', demo: 'style', tag: 'как думаете', section: 'Стили', title: 'Сработает <em>ли стиль</em>?', lead: 'Новое: style задаёт CSS прямо из JavaScript.', minutes: 2, notes: 'Две ловушки: без "px" и с дефисом.' },
      { id: 'style', focus: [[3, 3], [4, 5], [7, 10]], self: "`элемент.style.свойство = \"значение\"` задаёт CSS прямо из JavaScript.\n\nСвойства с дефисом пишутся слитно, второе слово с заглавной буквы: `background-color` → `backgroundColor`, `font-size` → `fontSize`. Дефис в JavaScript означает минус. Значение пишут строкой, как в CSS: `\"40px\"`.\n\nПостоянный вид (цвет хита, значок) описывают в CSS-классе и включают через `classList`. `style` нужен для чисел, которые считает код: ширина полоски прогресса, место при перетаскивании.", type: 'theory', tag: 'тема 4 из 5', section: 'Стили', title: 'style: <em>CSS из кода</em>', lead: 'Цвет известен заранее, это класс. Ширину считает код и пишет прямо в элемент.', minutes: 3,
        code: 'const title = document.querySelector("h1");\n\ntitle.style.color = "tomato";\ntitle.style.backgroundColor = "#fff4e6"; // не background-color\ntitle.style.fontSize = "40px";            // с единицами\n\n// заполнено 3 шага из 5: ширину считает код\nconst bar = document.querySelector(".progress");\nconst percent = 3 / 5 * 100;              // 60\nbar.style.width = percent + "%";          // "60%"',
        items: [['Как читать', '`title.style.color = "tomato"`: «у заголовка CSS-свойство color сделай tomato».', 'inline style — стиль в атрибуте style'], ['Слитно', '`background-color` → `backgroundColor`, `font-size` → `fontSize`.', 'camelCase — верблюжий регистр'], ['Число от кода', '`percent + "%"` даёт строку `"60%"`: число и единица вместе.', 'CSS units — единицы измерения']],
        notes: 'Спросите: «Почему ширину полоски не написать в CSS заранее?» Её заранее не знают: сегодня 3 шага из 5, завтра 4. Цвет и рамку хита знают заранее, поэтому они в классе.' },
      { optional: true, self: "Меняем цвет, фон и размер заголовка. Нажимайте «Дальше» и следите за витриной справа.", type: 'dom', demo: 'style', tag: 'по шагам', section: 'Стили', title: 'Стиль из <em>JavaScript</em>', lead: 'Меняем цвет, фон и размер заголовка.', minutes: 2, notes: 'В конце правило: постоянный вид в классах, style для чисел, которые считает код.' },
      { self: "Откройте VS Code и напишите сами. Нажмите «Показать решение», и заголовок витрины станет крупным и красным.", type: 'try', tag: 'заполните пропуски', section: 'Стили', title: 'Крупный <em>красный заголовок</em>', lead: 'Какое свойство и какое значение вписать?', minutes: 2, lang: 'js', file: 'script.js', zoom: 0.9,
        code: [['index.html', '<h1>Витрина «Утро»</h1>']], task: 'Сделайте заголовок цветом `tomato` и размером 40 пикселей. Выведите размер в консоль.',
        how: 'const title = document.querySelector("h1");\ntitle.style.___ = "tomato";\ntitle.style.fontSize = "___";\nconsole.log(title.style.fontSize);', answer: 'const title = document.querySelector("h1");\ntitle.style.color = "tomato";\ntitle.style.fontSize = "40px";\nconsole.log(title.style.fontSize);', expect: ['40px'],
        page: PAGE, pageOpen: run('const title = document.querySelector("h1");\ntitle.style.color = "tomato";\ntitle.style.fontSize = "40px";'), base: TRY_CSS + CSS,
        lines: [['style.color', 'цвет текста.'], ['"40px"', 'строка с единицами, как в CSS.'], ['style.fontSize', 'читаем то, что записали.']], notes: 'Спросите: «А fontSize = 40?» Ничего не поменяется: браузер пропустит число без единиц.' },

      // ── тема 5: атрибуты
      { self: "Новое: картинки, ссылки и свои данные в HTML. Подумайте, что вернёт код, и только потом откройте карточку.", type: 'guess', demo: 'attr', tag: 'как думаете', section: 'Атрибуты', title: 'Что внутри <em>атрибута</em>?', lead: 'Новое: src, hidden и собственные data-поля.', minutes: 2, notes: 'Третья карточка: дефис в имени data-атрибута пропадает, следующая буква становится заглавной.' },
      { id: 'attr', focus: [[6, 9], [11, 13], [14, 14]], self: "У многих атрибутов HTML есть свойство с тем же именем. `img.src` хранит адрес картинки, `img.alt` подпись к ней, `link.href` адрес ссылки. `btn.disabled = true` выключает кнопку, `block.hidden = true` прячет элемент.\n\n`link.href` отдаёт полный адрес, а `link.getAttribute(\"href\")` ровно то, что записано в HTML.\n\nСвои данные хранят прямо в HTML: `data-price=\"180\"`. Читают их через `dataset`: `card.dataset.price`. Имя через дефис пишется слитно: `data-old-price` → `dataset.oldPrice`.\n\nИз `dataset` всегда приходит строка, как из `textContent`. Чтобы посчитать скидку, нужен `Number()`.", type: 'theory', tag: 'тема 5 из 5', section: 'Атрибуты', title: 'Атрибуты и <em>data-</em>', lead: 'Как бирка на товаре: цена записана прямо на нём.', minutes: 3,
        code: 'const img = document.querySelector("img");\nconst link = document.querySelector("a");\nconst btn = document.querySelector("button");\nconst card = document.querySelector(".card");\n\nimg.src = "img/tea.png";\nimg.alt = "Чашка чая";\nlink.href = "https://instagram.com/utro";\nbtn.disabled = true;   // кнопку нельзя нажать\n\n// <article data-price="180" data-old-price="200">\nconsole.log(card.dataset.price);      // "180"\nconsole.log(card.dataset.oldPrice);   // "200"\nconst price = Number(card.dataset.price); // 180',
        items: [['Как читать', '`img.src = "…"`: «поменяй картинке адрес». Прочитать, как записано в HTML: `link.getAttribute("href")`.', 'attribute — атрибут'], ['dataset', '`data-price` читают через `dataset.price`, `data-old-price` через `dataset.oldPrice`.', 'dataset — data-атрибуты'], ['Строка', 'Из `dataset` приходит строка. Для расчёта нужен `Number()`.', 'type conversion — приведение типа']],
        notes: 'Обычно хватает свойств src, href, disabled. getAttribute("href") нужен, чтобы увидеть адрес так, как он записан в HTML: свойство href отдаёт полный адрес. setAttribute записывает атрибуты, у которых нет своего свойства.' },
      { optional: true, self: "Цены лежат в атрибутах `data-price`: пересчитываем все карточки сразу. Нажимайте «Дальше» и следите за ценами справа.", type: 'dom', demo: 'data', tag: 'по шагам', section: 'Атрибуты', title: 'Скидка из <em>data-price</em>', lead: 'Цены лежат в атрибутах, пересчитываем все карточки сразу.', minutes: 2, notes: 'card.querySelector ищет внутри карточки, а не во всём документе.' },
      { self: "Откройте VS Code и напишите сами. Нажмите «Показать решение», и у первой карточки цена станет со скидкой.", type: 'try', tag: 'заполните пропуски', section: 'Атрибуты', title: 'Скидка <em>на чай</em>', lead: 'Какой ключ dataset и какой множитель вписать?', minutes: 2, lang: 'js', file: 'script.js', zoom: 0.9,
        code: [['index.html', '<article class="card" data-price="180">\n  <h2>Чай</h2>\n  <span class="price">180</span>\n</article>']], task: 'Прочитайте цену первой карточки из `data-price`, посчитайте цену со скидкой 10% и запишите в её `.price`. Выведите новую цену.',
        how: 'const card = document.querySelector(".card");\nconst price = Number(card.dataset.___);\ncard.querySelector(".price").textContent = price * ___;\nconsole.log(card.querySelector(".price").textContent);', answer: 'const card = document.querySelector(".card");\nconst price = Number(card.dataset.price);\ncard.querySelector(".price").textContent = price * 0.9;\nconsole.log(card.querySelector(".price").textContent);', expect: ['162'],
        page: PAGE, pageOpen: run('const card = document.querySelector(".card");\ncard.querySelector(".price").textContent = Number(card.dataset.price) * 0.9;'), base: TRY_CSS + CSS,
        lines: [['card.dataset.price', 'строка «180» из атрибута.'], ['Number(…) * 0.9', '162, скидка 10%.'], ['card.querySelector(".price")', 'цена именно этой карточки.']], notes: 'Спросите: «Что в data-price после этого?» По-прежнему 180: поменяли текст, данные целы.' },

      { id: 'debug', self: "Шесть типичных ошибок при изменении страницы. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.", type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не меняется</em>?', lead: 'Сначала причину словами, потом исправление.', minutes: 3, notes: 'Требуйте называть причину словами.' },
      { type: 'type', project: 'Конструктор плаката', tag: 'проект урока', section: 'Практика', title: 'Конструктор <em>плаката</em>', lead: 'Печатаете код, и плакат «Разыскивается» меняется на глазах.', minutes: 11, self: 'Нажмите «Собрать проект»: код печатают поверх бледного образца, каждый шаг сразу работает. После последнего шага нарядите кота: выберите бумагу, шляпу, очки и усы. В конце проект можно скачать.', notes: 'Каждый печатает в своём темпе. На слайде видно, сколько собрал каждый. Ждать всех не нужно: не успели, продолжат дома с того же места. После шага «Открываем фото» спросите: «что станет, если написать poster.className = "stamped"?» Класс secret тоже пропадёт, результат похож, но пропал бы и любой другой класс плаката. Функции paint и dress вызывают готовые кнопки из panel.js: как ловить клик самим, будет на следующем уроке.' },
      { self: "В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code, а `index.html` — в браузере. Консоль: F12 → Console. HTML и CSS не трогаем — весь код в `script.js`. «Как:» — заготовка: вместо ___ впишите своё.\n\nПосле каждого шага: Ctrl+S → F5 → смотрите и на страницу, и в консоль.", type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Распродажа <em>на витрине</em>', lead: 'Решите до шага: текстом, классом или атрибутом.', minutes: 15, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете. После каждого шага смотрим И на страницу, И в консоль. Сценарий — teacher/JOINT-GUIDE.md.' },
      { self: "Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nДальше самостоятельная работа. Домашнее задание ждёт в кабинете.", type: 'end', section: 'Итог', minutes: 2, notes: 'Пусть каждый про себя ответит на 5 пунктов. Домашка: карточка товара оживает.' },
      { self: "Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).", type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>', lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте вслух: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: "Дополнительное задание: профиль игрока. Те же приёмы на другой странице. Перед каждым шагом спросите себя: менять текстом, классом или атрибутом? где лежит число?\n\nПодсказка «Как:» есть только в первом шаге — дальше пишите сами.", type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Профиль <em>игрока</em>', lead: 'Те же приёмы на другой странице.', minutes: 13, notes: 'Для тех, кто сделал практику урока раньше. Спрашивайте: «текст или классом?», «где лежит число?».' },
    ],

    bugs: [
      { title: 'Размер не изменился', problem: 'Хотели заголовок размером 40px, а размер не изменился.', ask: 'Как CSS-значение пишется в JS?', task: 'Заголовок 40px.', got: 'Размер прежний.', bad: 'const title = document.querySelector("h1");\ntitle.style.fontSize = 40;\n// размер не изменился', good: 'const title = document.querySelector("h1");\ntitle.style.fontSize = "40px";', why: 'Значения пишутся как в CSS: строкой с единицами.' },
      { title: 'Код не запускается', problem: 'Хотели красный фон заголовка, а код не запустился: SyntaxError.', ask: 'Как в JS пишутся CSS-свойства с дефисом?', task: 'Красный фон заголовка.', got: 'SyntaxError.', bad: 'const title = document.querySelector("h1");\ntitle.style.background-color = "red";\n// SyntaxError', good: 'const title = document.querySelector("h1");\ntitle.style.backgroundColor = "red";', lint: { allow: ['color'] }, why: 'Дефис в JavaScript означает минус. Свойства CSS пишутся слитно: backgroundColor.' },
      { title: 'Пропали классы', problem: 'Хотели добавить карточке класс hit, а классы card и sale пропали.', ask: 'Что сделал className =?', task: 'Добавить карточке класс hit.', got: 'Классы card и sale пропали.', bad: 'const card = document.querySelector(".card.sale");\ncard.className = "hit";\n// было "card sale" → стало "hit"', good: 'const card = document.querySelector(".card.sale");\ncard.classList.add("hit");\n// "card sale hit"', why: '`className =` заменяет ВСЕ классы. Для одного класса есть `classList`.' },
      { title: 'Цены не поменялись', problem: 'Хотели поставить 0 во всех ценах, а ничего не изменилось.', ask: 'У кого есть textContent: у списка или у элемента?', task: 'Во всех ценах 0.', got: 'Ничего не изменилось.', bad: 'const prices = document.querySelectorAll(".price");\nprices.textContent = "0";\n// ничего не поменялось', good: 'const prices = document.querySelectorAll(".price");\nprices.forEach((p) => {\n  p.textContent = "0";\n});', why: 'У NodeList нет `textContent`. Меняем каждый элемент через `forEach`.' },
      { title: 'Старая цена: undefined', problem: 'Хотели прочитать старую цену из data-old-price, а получили undefined.', ask: 'Как dataset называет ключ с дефисом?', task: 'Прочитать старую цену из data-атрибута.', got: 'undefined.', bad: '// <article class="card" data-old-price="200">\nconst card = document.querySelector(".card");\ncard.dataset["old-price"];\n// undefined', good: 'const card = document.querySelector(".card");\ncard.dataset.oldPrice;\n// "200"', why: '`data-old-price` в `dataset` превращается в camelCase: `oldPrice`.' },
      { title: 'Опасный комментарий', problem: 'Комментарий пользователя показывается, но пользователь может вставить на страницу свой код.', ask: 'Чем безопасно выводить текст пользователя?', task: 'Показать комментарий пользователя.', got: 'Пользователь может вставить свой код на страницу.', bad: 'const comment = document.querySelector("#comment");\nconst userText = "<img src=x onerror=alert(1)>";\ncomment.innerHTML = userText;\n// код пользователя выполнится', good: 'const comment = document.querySelector("#comment");\nconst userText = "<img src=x onerror=alert(1)>";\ncomment.textContent = userText;', why: 'Текст от пользователя выводят только через `textContent`. innerHTML разбирает теги, и через них выполняется чужой код (XSS).' },
    ],

    practice: {
      joint: {
        title: 'Распродажа на витрине', files: 'index.html · style.css · script.js', tip: 'Страница уже свёрстана — HTML и CSS не трогаем. В <b>script.js</b> только ТЗ. После шага смотрим и на страницу, и в консоль.',
        tasks: [
          ['Заголовок', 'title.textContent = …', 'НОВОЕ: запись текста'],
          ['Корзина', 'count.textContent = 2', 'НОВОЕ'],
          ['Хит продаж', 'classList.add("hit")', 'НОВОЕ: classList'],
          ['Снять скидку', 'classList.remove("sale")', 'НОВОЕ'],
          ['Переключатель', 'classList.toggle("sold")', 'НОВОЕ: toggle'],
          ['Кнопка', 'btn.disabled = true', 'НОВОЕ: атрибуты'],
          ['Скидка всем', 'dataset.price * 0.8', 'урок 3 + forEach'],
          ['Баннер', 'innerHTML = "<b>…</b>"', 'НОВОЕ: innerHTML'],
        ],
      },
      solo: {
        title: 'Профиль игрока', files: 'index.html · style.css · script.js', tip: 'Страница уже свёрстана — HTML и CSS не трогаем. В <b>script.js</b> только ТЗ.',
        tasks: [
          ['Ник', 'textContent', 'запись'],
          ['Уровень', 'dataset.level + 1', 'dataset'],
          ['Статус онлайн', 'classList.add', 'класс'],
          ['Аватар', 'img.src, img.alt', 'атрибуты'],
          ['Ссылка', 'link.href', 'атрибут'],
          ['Значки', 'forEach + toggle', 'все сразу'],
          ['Цвет ника', 'style.color', 'style'],
          ['Бан-кнопка', 'disabled', 'кнопка'],
        ],
      },
    },

    glossary: [
      ['Изменение DOM', 'DOM manipulation', '«манипуляция с домом»', 'el.textContent = "…"'],
      ['Текст элемента', 'textContent', '«текст контент»', 'h1.textContent'],
      ['HTML внутри', 'innerHTML', '«иннер эйчтиэмэль»', 'box.innerHTML'],
      ['Список классов', 'classList', '«класс лист»', 'card.classList'],
      ['Добавить · убрать', 'add · remove', '«эдд», «ремув»', 'classList.add("hit")'],
      ['Переключить', 'toggle', '«тогл»', 'classList.toggle("sold")'],
      ['Встроенный стиль', 'inline style', '«инлайн-стиль»', 'el.style.color'],
      ['Верблюжий регистр', 'camelCase', '«кэмел кейс»', 'backgroundColor'],
      ['Атрибут', 'attribute', '«атрибут»', 'img.src'],
      ['Data-атрибуты', 'dataset', '«датасет»', 'card.dataset.price'],
      ['Выключенный', 'disabled', '«дизейблд»', 'btn.disabled = true'],
      ['Скрытый', 'hidden', '«хидден»', 'box.hidden = true'],
      ['Межсайтовый скриптинг', 'XSS', '«икс-эс-эс»', 'innerHTML = userText'],
      ['Разделение ответственности', 'separation of concerns', '«каждому своё»', 'CSS + classList'],
    ],

    summary: [
      ['Текст', 'textContent', ['`el.textContent = "…"` заменяет текст.', 'Теги в строке показываются как текст.', 'Подходит для любого ввода пользователя.']],
      ['HTML', 'innerHTML', ['`el.innerHTML = "<b>…</b>"` вставляет разметку.', 'Строка разбирается как HTML.', 'Только свой текст, иначе XSS.']],
      ['Классы', 'classList', ['`add` добавляет, `remove` убирает.', '`toggle` переключает, `contains` проверяет.', '`className =` заменяет ВСЕ классы.']],
      ['Стили', 'style', ['`el.style.color = "tomato"`.', 'camelCase: `backgroundColor`, `fontSize`.', 'Значение строкой с единицами: `"40px"`.']],
      ['Атрибуты', 'attributes', ['`img.src`, `img.alt`, `link.href`.', '`btn.disabled = true`, `box.hidden = true`.', '`getAttribute("href")` читает, как в HTML, `setAttribute(имя, значение)` записывает.']],
      ['Данные в HTML', 'dataset', ['`data-price="180"` → `card.dataset.price`.', '`data-old-price` → `dataset.oldPrice`.', 'Приходит строка: нужен `Number()`.']],
    ],
    exceptions: [
      '`style.fontSize = 40` не работает, нужно `"40px"`.',
      '`style.background-color` даёт синтаксическую ошибку. Пишем `backgroundColor`.',
      '`className = "hit"` стирает все остальные классы.',
      '`classList.toggle` возвращает `true`, если класс ПОЯВИЛСЯ, и `false`, если исчез.',
      '`style.color` читает только встроенный стиль, а не цвет из CSS-файла.',
      'У NodeList нет `textContent` и `classList`: меняем каждый через `forEach`.',
      '`dataset` всегда отдаёт строку: `"180" + 20` → `"18020"`.',
      '`card.querySelector(".price")` ищет только внутри карточки.',
      'Текст от пользователя выводят только через `textContent`, не `innerHTML`.',
      'Изменения в DOM не сохраняются в файле: после F5 страница снова исходная.',
    ],
  };
})();
