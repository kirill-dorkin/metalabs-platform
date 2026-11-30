/* JavaScript #15. DOM: изменение страницы. Стандарт 2 (как js/22): цели, пример из жизни, «Как думаете», пропуски — страница меняется на слайде. */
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

Страница товара уже свёрстана, но «мёртвая»: старые данные, нет скидки, кнопка не учитывает склад. С помощью JavaScript обновите карточку: текст, картинку, классы, атрибуты и цену из data-атрибутов.

Как делать:
1. Скачайте homework.zip и распакуйте.
2. Откройте папку в VS Code, а index.html — в браузере. Консоль: F12 → Console.
3. HTML и CSS не трогаем. Весь код — в script.js, 9 шагов. В каждом шаге:
   «Что:» — что сделать;
   «Проверка:» — что увидеть на странице и в консоли.
   В шагах 1–2 есть «Как:» — заготовка, вместо ___ впишите своё.
   В шагах 3–9 заготовки нет — пишете сами.
4. После каждого шага: Ctrl+S → F5 → смотрите и на страницу, и в консоль.

Что нужно сделать (9 шагов):
• поменять текст через textContent;
• вставить разметку через innerHTML;
• добавить, убрать и переключить классы через classList;
• поменять картинку и ссылку (src, alt, href);
• прочитать цену из data-атрибутов (dataset) и посчитать скидку;
• выключить кнопку, если товара нет на складе.

В конце файла письменно ответьте на 3 вопроса и сделайте «Своё задание».
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Страница<br><span>оживает</span>',
      sub: 'Меняем текст, классы, стили и атрибуты найденных элементов — и страница меняется сразу, без перезагрузки.',
      goals: [
        ['Поменять текст на странице', 'text', "`el.textContent = \"…\"` меняет текст сразу, без перезагрузки"],
        ['Вставить разметку на страницу', 'html', "`innerHTML` вставляет разметку, чужой текст только через textContent"],
        ['Переключать оформление классом', 'class', "`classList.add`, `remove`, `toggle` меняют оформление классом"],
        ['Задать стиль из JavaScript', 'style', "`el.style.fontSize = \"40px\"`: свойство слитно, значение с единицей"],
        ['Поменять картинку и ссылку на странице', 'attr', "`img.src` меняет картинку, `dataset.price` читает `data-price`"],
      ],
    },
    end: {
      next: 'события — страница будет меняться не сразу, а по клику, вводу и наведению.',
    },

    dom: {
      change: {
        html: SHOP, css: CSS,
        code: 'const title = document.querySelector("h1");\ntitle.textContent = "Витрина «Вечер»";\n\nconst count = document.querySelector("#count");\ncount.textContent = 3;\n\nconst cocoa = document.querySelector(".card.sale");\ncocoa.classList.add("hit");\ncocoa.classList.remove("sale");\n\nconst btn = document.querySelector(".card button");\nbtn.textContent = "В корзине ✓";\nbtn.disabled = true;',
        steps: [
          { line: 1, sel: 'h1', logs: [], label: 'Сначала находим элемент — как на прошлом уроке.' },
          { line: 2, sel: 'h1', apply: 'document.querySelector("h1").textContent = "Витрина «Вечер»"', logs: [], label: '`textContent =` — записываем новый текст. Страница поменялась сразу, без перезагрузки.', term: 'textContent — текст элемента' },
          { line: 5, sel: '#count', apply: 'document.querySelector("#count").textContent = 3', logs: [], label: 'Можно записать и число — на странице оно станет текстом «3».' },
          { line: 7, sel: '.card.sale', logs: [], label: 'Нашли карточку «Какао».' },
          { line: 8, sel: '.card.hit', apply: 'document.querySelector(".card.sale").classList.add("hit")', logs: [], label: '`classList.add` — добавили класс `hit`. Внешний вид описан в CSS: рамка и значок «ХИТ».', term: 'classList — список классов' },
          { line: 9, sel: '.card.hit', apply: 'document.querySelector(".card.hit").classList.remove("sale")', logs: [], label: '`classList.remove` — убрали класс `sale`: скидка пропала, остальные классы на месте.' },
          { line: 11, sel: '.card button', logs: [], label: 'Первая кнопка «Купить».' },
          { line: 12, sel: '.card button', apply: 'document.querySelector(".card button").textContent = "В корзине ✓"', logs: [], label: 'Поменяли текст кнопки.' },
          { line: 13, sel: '.card button', apply: 'document.querySelector(".card button").disabled = true', logs: [], label: '`disabled = true` — кнопка выключена. Это свойство-атрибут, оно есть у кнопок и полей.', term: 'disabled — выключенный элемент' },
        ],
      },
      style: {
        html: SHOP, css: CSS,
        code: 'const title = document.querySelector("h1");\n\ntitle.style.color = "tomato";\ntitle.style.backgroundColor = "#fff4e6";\ntitle.style.fontSize = "40px";\n\nconsole.log(title.style.color);\n\n// лучше — класс, описанный в CSS\ndocument.querySelector(".card").classList.add("sold");',
        steps: [
          { line: 3, sel: 'h1', apply: 'document.querySelector("h1").style.color = "tomato"', logs: [], label: '`style.color` — как CSS-свойство `color`, только в JS.', term: 'inline style — стиль в атрибуте style' },
          { line: 4, sel: 'h1', apply: 'document.querySelector("h1").style.backgroundColor = "#fff4e6"', logs: [], label: 'CSS `background-color` в JS пишется слитно: `backgroundColor`. Дефис означал бы минус.', term: 'camelCase — верблюжий регистр' },
          { line: 5, sel: 'h1', apply: 'document.querySelector("h1").style.fontSize = "40px"', logs: [], label: 'Значение — строка с единицами: `"40px"`. Просто `40` не сработает.' },
          { line: 7, sel: 'h1', logs: [['tomato', 'string']], label: '`style` читает только то, что записали через JS или атрибут `style`.' },
          { line: 10, sel: '.card.sold', apply: 'document.querySelector(".card").classList.add("sold")', logs: [['tomato', 'string']], label: 'Правило команды: внешний вид — в CSS-классах, а JS только включает и выключает классы. Так проще поддерживать.', term: 'separation of concerns — разделение ответственности' },
        ],
      },
      data: {
        html: SHOP, css: CSS,
        code: 'const cards = document.querySelectorAll(".card");\n\ncards.forEach((card) => {\n  const price = Number(card.dataset.price);\n  const newPrice = price * 0.9;\n  card.querySelector(".price").textContent = newPrice;\n  card.classList.add("sale");\n});\n\nconsole.log(cards[0].dataset.price);',
        steps: [
          { line: 1, sel: '.card', all: true, logs: [], label: 'Все карточки. У каждой в HTML есть атрибут `data-price`.' },
          { line: 4, sel: '.card', all: true, logs: [], label: '`card.dataset.price` читает `data-price`. Как и всё в DOM — строка, поэтому `Number()`.', term: 'dataset — data-атрибуты' },
          { line: 6, sel: '.price', all: true, apply: 'document.querySelectorAll(".card").forEach(function(c){ c.querySelector(".price").textContent = Number(c.dataset.price) * 0.9; })', logs: [], label: '`card.querySelector` ищет ВНУТРИ карточки — у каждой своя цена. Скидка 10% на все.' },
          { line: 7, sel: '.card.sale', all: true, apply: 'document.querySelectorAll(".card").forEach(function(c){ c.classList.add("sale"); })', logs: [], label: 'Всем — класс `sale`. Если класс уже есть, `add` ничего не ломает.' },
          { line: 10, sel: '.card', logs: [['180', 'string']], label: 'Исходная цена осталась в `data-price` — текст поменяли, а данные целы.' },
        ],
      },
    },

    views: {
      // textContent или innerHTML: одна строка — два результата
      html(s, st, h) {
        const picks = s.picks, i = st.pick ?? 1, v = picks[i];
        return '<div class="hv-wrap"><div class="conv-picks"><span class="caps">строка =</span>' + picks.map((p, k) => '<button class="conv-pick ' + (k === i ? 'on' : '') + '" data-action="conv" data-value="' + k + '">' + h.esc(p) + '</button>').join('') + '</div>'
          + '<div class="hv-grid"><div class="hv-col"><div class="hv-code">' + h.inlineCode('el.textContent = ' + JSON.stringify(v)) + '</div><div class="hv-box text">' + h.esc(v) + '</div><p>Теги показаны как обычный текст. Безопасно всегда.</p></div>'
          + '<div class="hv-col"><div class="hv-code">' + h.inlineCode('el.innerHTML = ' + JSON.stringify(v)) + '</div><div class="hv-box">' + v + '</div><p>Строка разобрана как HTML — теги работают. Только для своего, проверенного текста.</p></div></div></div>';
      },
    },

    guess: {
      // угадываем ДО объяснения: у каждой карточки свой вопрос и «почему»; код — не длиннее 4 строк
      text: {
        prompt: 'что станет?', cols: 2,
        items: [
          ['const h = document.querySelector("h1");\nh.textContent = "Вечер";', 'заголовок «Вечер»', 'string', 'Что станет на странице?', 'Записали новый текст — страница поменялась сразу, без перезагрузки.'],
          ['document.querySelector("#count").textContent = 2 + 1;', '«3»', 'string', 'Что покажет счётчик?', 'Сначала посчиталось 3, потом стало текстом на странице.'],
          ['const h = document.querySelector("h1");\nh.textContent = "Вечер";\nconsole.log(h.textContent);', 'Вечер', 'string', 'Что выведется?', 'Читаем то, что только что записали.'],
          ['const btn = document.querySelector("button");\nbtn.disabled = true;', 'кнопка выключена', 'boolean', 'Что станет с кнопкой?', '`disabled = true` — кнопку нельзя нажать, она серая.'],
        ],
      },
      html: {
        prompt: 'что увидит человек?', cols: 2,
        items: [
          ['box.textContent = "<b>Чай</b>";', '<b>Чай</b> — с тегами', 'string', 'Что увидит человек?', '`textContent` ничего не разбирает — теги покажутся как текст.'],
          ['box.innerHTML = "<b>Чай</b>";', 'жирное «Чай»', 'element', 'Что увидит человек?', '`innerHTML` разбирает строку как HTML — тег сработал.'],
          ['menu.innerHTML = "<li>Чай</li><li>Кофе</li>";', 'два пункта списка', 'element', 'Что появится в списке?', 'Через `innerHTML` можно вставить сразу несколько элементов.'],
          ['// message — текст, который человек написал в чат\nbox.innerHTML = message;', 'опасно', 'error', 'Можно ли так?', 'Человек может вписать в сообщение свой код. Чужой текст — только `textContent`.'],
        ],
      },
      class: {
        prompt: 'какие классы?', cols: 2,
        items: [
          ['card.classList.add("hit");', '"card hit"', 'string', 'У карточки класс "card". Что станет?', 'Остальные классы не трогаются — добавился ещё один.'],
          ['card.classList.toggle("hit");\ncard.classList.toggle("hit");\nconsole.log(card.classList.contains("hit"));', 'false', 'boolean', 'Сначала класса hit нет. Что выведется?', 'Первый `toggle` добавил, второй убрал.'],
          ['card.className = "hit";', '"hit" — card пропал', 'error', 'Было "card sale". Что станет?', '`className =` заменяет ВСЕ классы. Для одного — `classList`.'],
          ['card.classList.remove("sale");', '"card"', 'string', 'Было "card sale". Что станет?', 'Убрали только `sale`, остальные на месте.'],
        ],
      },
      style: {
        prompt: 'сработает?', cols: 2,
        items: [
          ['title.style.color = "tomato";', 'заголовок красный', 'string', 'Что станет?', 'Как CSS-свойство `color`, только записано из JavaScript.'],
          ['title.style.fontSize = 40;', 'ничего', 'error', 'Что станет?', 'Нужна строка с единицами, как в CSS: `"40px"`.'],
          ['title.style.background-color = "red";', 'SyntaxError', 'error', 'Что будет?', 'Дефис в JavaScript — это минус. Свойство пишется слитно: `backgroundColor`.'],
          ['title.style.backgroundColor = "#fff4e6";', 'светлый фон', 'string', 'Что станет?', '`background-color` в JavaScript — `backgroundColor`.'],
        ],
      },
      attr: {
        prompt: 'что вернёт?', cols: 2,
        items: [
          ['img.src = "tea.png";', 'другая картинка', 'string', 'Что станет?', 'У `img` свойство `src` — путь к картинке. Поменяли — картинка новая.'],
          ['// <article data-price="180">\ncard.dataset.price', '"180"', 'string', 'Что вернёт?', '`data-price` читается через `dataset.price`. Как всё со страницы — строка.'],
          ['// <div data-old-price="200">\ncard.dataset.oldPrice', '"200"', 'string', 'Что вернёт?', 'Дефис в имени становится заглавной буквой: `oldPrice`.'],
          ['block.hidden = true;', 'блок спрятан', 'boolean', 'Что станет?', '`hidden` — спрятать элемент, как будто его нет.'],
        ],
      },
    },

    // «Без кода» (шаблон движка scene, docs/STANDARD.md §2.6.2): переведён со своего вида 27.11
    scene: { main: { steps: [{ art: 'board', screen: true, title: 'ВЫЛЕТ', rows: [['Ош', '10:20'], ['Москва', 'задержан']], bad: 2, label: 'Табло аэропорта', say: 'Рейс задержали: диспетчер меняет одну строчку, и табло обновляется сразу. Новое табло никто не печатает.' }, { art: 'sign', closed: true, label: 'Табличка', say: 'Кафе закрылось, и табличку переворачивают. Её не рисуют заново: у неё уже есть две стороны.' }, { art: 'editor', label: 'JavaScript', ok: true, lines: ['title.textContent = "…";', 'sign.classList.toggle(', '  "closed");'], bad: [3, 2, 10], tip: 'один класс', say: 'Страницу не собирают заново: меняют текст или класс одного элемента.' }], sum: 'Страницу не пересобирают: меняют одно место, текст или класс.', term: 'DOM manipulation — изменение страницы' } },

    slides: [
      { self: "Тема урока — меняем найденные элементы: текст, классы, стили и атрибуты. Страница меняется сразу, без перезагрузки. По клику — на следующем уроке.\n\nНа обложке — что вы сможете после урока. В конце вернётесь к этому списку и проверите себя.", type: 'cover', section: 'Начало', minutes: 1, notes: 'На прошлом уроке нашли элементы — сегодня меняем их. Всё происходит при загрузке страницы; по клику — на уроке про события. Прочитайте 5 пунктов «вы сможете».' },
      { self: "Разминка по уроку 14: `querySelector` без совпадений отдаёт `null`, а `querySelectorAll` — пустой список с длиной 0.", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>поиск</em>', lead: 'Урок 14: что вернёт, если ничего нет?', minutes: 2,
        code: 'const a = document.querySelector(".nope");\nconst b = document.querySelectorAll(".nope");\nconsole.log(a, b.length);', question: 'Что выведется?', choices: ['null 0', 'null null', 'undefined 0', 'Ошибка'], correct: 0,
        explain: '`querySelector` без совпадений → `null`, `querySelectorAll` → пустой список с `length` 0.', notes: 'Голосование с устройств (кнопка на слайде).' },
      { self: "Разминка по уроку 13: `b = a` — не копия, а вторая ссылка на тот же объект. Меняем через `b` — видно через `a`.\n\nСегодня так же: элемент в переменной — ссылка на элемент на странице.", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>ссылки</em>', lead: 'Урок 13 — сегодня так меняем страницу.', minutes: 2,
        code: 'const a = { title: "Чай" };\nconst b = a;\nb.title = "Кофе";\nconsole.log(a.title);', question: 'Что выведется?', choices: ['Кофе', 'Чай', 'undefined', 'Ошибка'], correct: 0,
        explain: '`a` и `b` — ссылки на один объект. Сегодня в переменной будет ссылка на элемент страницы: поменяли через неё — поменялась страница.', notes: 'Если много «Чай» — вернитесь к уроку 13, слайд «Ссылка или ксерокопия».' },

      // ── без кода
      { self: "Прежде чем писать код — как вообще меняют страницу. Табло в аэропорту не печатают заново — меняют одну строчку. Табличку «Открыто / Закрыто» не рисуют — переворачивают.\n\nСо страницей так же: находим элемент и меняем у него одно — текст или класс.\n\nЛистайте шаги кнопкой «Следующий шаг».", type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Изменение DOM: <em>табло и табличка</em>', lead: 'Страницу не собирают заново — меняют одно место.', minutes: 2, notes: 'Без кода. Спросите: «как сайт показывает новое сообщение — перезагружает страницу?» Нет — меняет одно место.' },

      // ── тема 1: textContent
      { self: "Это новая запись — её ещё не объясняли. Подумайте, что станет на странице, и только потом откройте карточку — под ответом будет объяснение. Ошибиться не страшно: когда сначала думаешь сам, объяснение запоминается лучше.", type: 'guess', demo: 'text', tag: 'как думаете', section: 'Текст', title: 'Что станет <em>на странице</em>?', lead: 'Новое: запись — элемент.textContent = "…".', minutes: 2, notes: 'Главное: то же свойство, что читали на уроке 14, теперь слева от =.' },
      { id: 'text', focus: [[7, 7], [4, 4], [7, 10]], self: "В переменной лежит не копия, а ссылка на элемент на странице (урок 13). Поэтому, записав в свойство, мы меняем сам элемент — и браузер сразу перерисовывает страницу.\n\nСправа от `=` — читаем (урок 14), слева — записываем: `title.textContent = \"Витрина «Вечер»\"`.\n\nТак же работают `disabled` у кнопки и другие свойства: `btn.disabled = true` — кнопку нельзя нажать.", type: 'theory', tag: 'тема 1 из 5', section: 'Текст', title: 'textContent — <em>записать текст</em>', lead: 'Как табло: поменяли строчку — табло обновилось.', minutes: 3,
        code: 'const title = document.querySelector("h1");\n\n// читаем (урок 14)\nconsole.log(title.textContent);\n\n// записываем (сегодня)\ntitle.textContent = "Витрина «Вечер»";\n\n// страница поменялась сразу —\n// перезагрузка не нужна',
        items: [['Как читать', '`title.textContent = "…"` — «запиши в заголовок новый текст».', 'textContent — текст элемента'], ['Чтение и запись', 'Справа от `=` — читаем, слева — записываем.', 'getter / setter — чтение / запись'], ['Без перезагрузки', 'Браузер сразу перерисовывает страницу. Так работают все современные сайты.', 'DOM manipulation — изменение страницы']],
        notes: 'Свяжите с уроком 13: элемент в переменной — ссылка, как объект в памяти.' },
      { optional: true, self: "Слева код, справа — живая витрина. Каждый шаг — изменение. Нажимайте «Дальше» и до нажатия угадывайте: что изменится на странице?", type: 'dom', demo: 'change', tag: 'по шагам', section: 'Текст', title: 'Меняем <em>витрину</em>', lead: 'Слева код, справа — живая страница.', minutes: 3, notes: 'Перед каждым шагом спрашивайте: «что изменится на странице?». Особенно — шаг с remove("sale"): у карточки остались классы card и hit.' },
      { self: "Откройте VS Code и напишите сами. Под данными — витрина. Справа: что сделать и заготовка, где вместо ___ впишите своё. Нажмите «Показать решение» — витрина на слайде поменяется.", type: 'try', tag: 'заполните пропуски', section: 'Текст', title: 'Вечерняя <em>витрина</em>', lead: 'Какое свойство и какой селектор вписать?', minutes: 2, lang: 'js', file: 'script.js', zoom: 0.9,
        code: [['index.html', '<h1>Витрина «Утро»</h1>\n<p>В корзине: <span id="count">0</span></p>']], task: 'Поменяйте заголовок на «Витрина «Вечер»» и поставьте в корзину 3. Выведите новый заголовок в консоль.',
        how: 'const title = document.querySelector("h1");\ntitle.___ = "Витрина «Вечер»";\ndocument.querySelector("___").textContent = 3;\nconsole.log(title.textContent);', answer: 'const title = document.querySelector("h1");\ntitle.textContent = "Витрина «Вечер»";\ndocument.querySelector("#count").textContent = 3;\nconsole.log(title.textContent);', expect: ['Витрина «Вечер»'],
        page: PAGE, pageOpen: run('const title = document.querySelector("h1");\ntitle.textContent = "Витрина «Вечер»";\ndocument.querySelector("#count").textContent = 3;'), base: TRY_CSS + CSS,
        lines: [['title.textContent = …', 'новый текст заголовка.'], ['"#count"', 'счётчик корзины по id.'], ['= 3', 'число станет текстом «3».']], notes: 'Покажите: решение поменяло витрину прямо на слайде.' },

      // ── тема 2: innerHTML
      { self: "Новое: `innerHTML` — вставить не текст, а разметку. Подумайте, что увидит человек, и только потом откройте карточку.", type: 'guess', demo: 'html', tag: 'как думаете', section: 'innerHTML', title: 'Тег <em>или текст</em>?', lead: 'Новое: innerHTML — вставить разметку.', minutes: 2, notes: 'Последняя карточка — про безопасность. Пусть объяснят, почему опасно.' },
      { id: 'html', focus: [[3, 4], [6, 7], [9, 11]], self: "`textContent` и `innerHTML` оба меняют содержимое элемента. Разница — что делать с тегами внутри строки.\n\n`textContent` показывает всё как текст — теги видны. `innerHTML` разбирает строку как HTML — теги становятся элементами: так можно вставить сразу список.\n\nВажно: текст, который ввёл человек, — только через `textContent`. Иначе он может вписать свой код, и тот выполнится на странице.", type: 'theory', tag: 'тема 2 из 5', section: 'innerHTML', title: 'innerHTML — <em>разметка</em>', lead: 'Как вставить в рамку готовую картинку, а не надпись о ней.', minutes: 2,
        code: 'const box = document.querySelector("#box");\n\nbox.textContent = "<b>Чай</b>";\n// на странице: <b>Чай</b> — теги видны\n\nbox.innerHTML = "<b>Чай</b>";\n// на странице: жирное Чай\n\n// текст от человека — только textContent\nconst message = "<img src=x onerror=alert(1)>";\nbox.textContent = message;',
        items: [['Как читать', '`box.innerHTML = "<b>Чай</b>"` — «вставь внутрь эту разметку».', 'innerHTML — HTML внутри'], ['textContent', 'Всё — просто текст. Безопасно для любых данных.', 'textContent — текст'], ['Безопасность', 'Чужой текст в `innerHTML` — дыра: туда подсунут код.', 'XSS — межсайтовый скриптинг']],
        notes: 'XSS — главная уязвимость фронтенда. Правило простое: чужой текст — только через textContent.' },
      { self: "Выберите строку сверху и сравните, что покажет страница через `textContent` и через `innerHTML`.", type: 'html', tag: 'сравнение', section: 'innerHTML', title: 'Одна строка — <em>два результата</em>', lead: 'Выберите вариант сверху — слева и справа разная картина.', minutes: 2, picks: ['Чай', '<b>Чай</b>', '<i>скидка</i> 10%', '<ul><li>Чай</li><li>Кофе</li></ul>', '5 < 10'],
        notes: 'Последний пример «5 < 10» — знак < в innerHTML может «съесть» текст. textContent показывает как есть.' },
      { self: "Откройте VS Code и напишите сами: на витрине есть пустой список `#menu`. Нажмите «Показать решение» — в нём появятся пункты.", type: 'try', tag: 'заполните пропуски', section: 'innerHTML', title: 'Меню <em>одной строкой</em>', lead: 'Какое свойство вставит теги как элементы?', minutes: 2, lang: 'js', file: 'script.js', zoom: 0.9,
        code: [['index.html', '<!-- под витриной пустой список -->\n<ul id="menu"></ul>']], task: 'Вставьте в `#menu` два пункта: Чай и Кофе. Выведите, сколько элементов стало внутри.',
        how: 'const menu = document.querySelector("#menu");\nmenu.___ = "<li>Чай</li><li>Кофе</li>";\nconsole.log(menu.children.___);', answer: 'const menu = document.querySelector("#menu");\nmenu.innerHTML = "<li>Чай</li><li>Кофе</li>";\nconsole.log(menu.children.length);', expect: ['2'],
        page: PAGE, pageOpen: run('document.querySelector("#menu").innerHTML = "<li>Чай</li><li>Кофе</li>";'), base: TRY_CSS + CSS,
        lines: [['menu.innerHTML = …', 'строка разобрана как HTML.'], ['<li>…</li><li>…</li>', 'два новых пункта списка.'], ['children.length', 'внутри — 2 элемента.']], notes: 'Спросите: «а через textContent?» → один пункт с видимыми тегами.' },
      { optional: true, self: "Проверьте себя: строку с тегами записали через `textContent`. Что будет на странице?", type: 'quiz', vote: true, tag: 'проверка', section: 'innerHTML', title: 'Что увидит <em>человек</em>?', lead: 'Вставили строку с тегами.', minutes: 2,
        code: 'const box = document.querySelector("#box");\nbox.textContent = "<b>Скидка</b>";', question: 'Что будет на странице?', choices: ['жирное «Скидка»', 'текст <b>Скидка</b> вместе с тегами', 'пусто', 'ошибка'], correct: 1,
        explain: '`textContent` ничего не разбирает — теги покажутся как текст. Жирным было бы через `innerHTML`.', notes: 'Голосование с устройств.' },

      // ── тема 3: classList
      { self: "Новое: менять оформление классами. Подумайте, какие классы останутся, и только потом откройте карточку.", type: 'guess', demo: 'class', tag: 'как думаете', section: 'Классы', title: 'Какие <em>классы</em> останутся?', lead: 'Новое: classList — добавить, убрать, переключить.', minutes: 2, notes: 'Третья карточка — ловушка: className заменяет все классы.' },
      { id: 'class', focus: [[3, 3], [5, 6], [9, 9]], self: "Внешний вид описан в CSS-классах, а JavaScript только включает и выключает классы. Это пульт.\n\n`add` — добавить класс, `remove` — убрать, `toggle` — переключить (был — убрать, не было — добавить), `contains` — проверить, есть ли. Остальные классы не трогаются.\n\n`className = \"…\"` заменяет ВСЕ классы сразу — для одного класса не годится.", type: 'theory', tag: 'тема 3 из 5', section: 'Классы', title: 'classList — <em>пульт классов</em>', lead: 'Как выключатели в комнате: свет и музыку включают по отдельности.', minutes: 2,
        code: 'const card = document.querySelector(".card");\n\ncard.classList.add("hit");        // добавить\ncard.classList.remove("sale");    // убрать\ncard.classList.toggle("sold");    // есть → убрать,\n                                  // нет → добавить\ncard.classList.contains("hit");   // true / false\n\ncard.className = "card";  // заменит ВСЕ классы',
        items: [['Как читать', '`card.classList.add("hit")` — «добавь карточке класс hit». Остальные на месте.', 'classList — список классов'], ['toggle', 'Переключатель: был — убрать, не было — добавить. Основа «избранного» и тёмной темы.', 'toggle — переключить'], ['className', '`className =` заменяет все классы. Для одного — `classList`.', 'className — все классы строкой']],
        notes: 'toggle — основа «избранное», «тёмная тема», «открыть меню». Это будет на уроке про события.' },
      { self: "Откройте VS Code и напишите сами: отметьте «Какао» как хит. Нажмите «Показать решение» — на витрине появится значок «ХИТ».", type: 'try', tag: 'заполните пропуски', section: 'Классы', title: 'Какао — <em>хит</em>', lead: 'Какие два метода classList вписать?', minutes: 2, lang: 'js', file: 'script.js', zoom: 0.9,
        code: [['index.html', '<article class="card sale" data-price="220">\n  <h2>Какао</h2> …\n</article>']], task: 'У карточки `.card.sale` добавьте класс `hit` и уберите `sale`. Выведите классы карточки.',
        how: 'const cocoa = document.querySelector(".card.sale");\ncocoa.classList.___("hit");\ncocoa.classList.___("sale");\nconsole.log(cocoa.className);', answer: 'const cocoa = document.querySelector(".card.sale");\ncocoa.classList.add("hit");\ncocoa.classList.remove("sale");\nconsole.log(cocoa.className);', expect: ['card hit'],
        page: PAGE, pageOpen: run('const cocoa = document.querySelector(".card.sale");\ncocoa.classList.add("hit");\ncocoa.classList.remove("sale");'), base: TRY_CSS + CSS,
        lines: [['classList.add("hit")', 'появилась рамка и «ХИТ» — так описано в CSS.'], ['classList.remove("sale")', 'скидка пропала.'], ['className', 'осталось «card hit».']], notes: 'Спросите: «а className = "hit"?» → карточка потеряет оформление card.' },
      { optional: true, self: "Проверьте себя: два `toggle` подряд. Есть ли класс в конце?", type: 'quiz', vote: true, tag: 'проверка', section: 'Классы', title: 'Дважды <em>toggle</em>', lead: 'У карточки сначала нет класса hit.', minutes: 2,
        code: 'const card = document.querySelector(".card");\ncard.classList.toggle("hit");\ncard.classList.toggle("hit");\nconsole.log(card.classList.contains("hit"));', question: 'Что выведется?', choices: ['true', 'false', '"hit"', 'Ошибка'], correct: 1,
        explain: 'Первый `toggle` добавил класс, второй — убрал. `contains` → `false`.', notes: 'Голосование с устройств.' },

      // ── тема 4: style
      { self: "Новое: задать стиль прямо из JavaScript. Подумайте, сработает ли, и только потом откройте карточку.", type: 'guess', demo: 'style', tag: 'как думаете', section: 'Стили', title: 'Сработает <em>ли стиль</em>?', lead: 'Новое: style — CSS прямо из JavaScript.', minutes: 2, notes: 'Две ловушки: без "px" и с дефисом.' },
      { id: 'style', focus: [[3, 3], [4, 5], [7, 7]], self: "`элемент.style.свойство = \"значение\"` — задать CSS прямо из JavaScript.\n\nСвойства с дефисом пишутся слитно, с заглавной буквой: `background-color` → `backgroundColor`, `font-size` → `fontSize` — дефис в JS означал бы минус. Значение — строка, как в CSS: `\"40px\"`.\n\nПравило команды: постоянное оформление — в CSS-классах, а `style` — для значений, которые считает JavaScript.", type: 'theory', tag: 'тема 4 из 5', section: 'Стили', title: 'style — <em>CSS из кода</em>', lead: 'Как поправить одну деталь на месте, не перекрашивая всю комнату.', minutes: 2,
        code: 'const title = document.querySelector("h1");\n\ntitle.style.color = "tomato";\ntitle.style.backgroundColor = "#fff4e6"; // не background-color\ntitle.style.fontSize = "40px";            // с единицами!\n\ntitle.style.fontSize = 40;   // ничего не будет\n\n// правило: стиль — в CSS-класс,\n// JavaScript — classList.add("big")',
        items: [['Как читать', '`title.style.color = "tomato"` — «у заголовка свойство CSS color сделай tomato».', 'inline style — стиль в атрибуте'], ['Слитно', '`background-color` → `backgroundColor`, `font-size` → `fontSize`.', 'camelCase — верблюжий регистр'], ['С единицами', 'Значение — как в CSS: `"40px"`. Число без единиц не сработает.', 'CSS units — единицы']],
        notes: 'Когда style оправдан: ширина полоски прогресса в процентах, позиция при перетаскивании — значения, которые вычисляются.' },
      { optional: true, self: "Меняем цвет, фон и размер заголовка. Нажимайте «Дальше» и следите за витриной справа.", type: 'dom', demo: 'style', tag: 'по шагам', section: 'Стили', title: 'Стиль из <em>JavaScript</em>', lead: 'Меняем цвет, фон и размер заголовка.', minutes: 2, notes: 'В конце — правило команды: внешний вид в классах.' },
      { self: "Откройте VS Code и напишите сами: нажмите «Показать решение» — заголовок витрины станет крупным и красным.", type: 'try', tag: 'заполните пропуски', section: 'Стили', title: 'Крупный <em>красный заголовок</em>', lead: 'Какое свойство и какое значение вписать?', minutes: 2, lang: 'js', file: 'script.js', zoom: 0.9,
        code: [['index.html', '<h1>Витрина «Утро»</h1>']], task: 'Сделайте заголовок цветом `tomato` и размером 40 пикселей. Выведите размер в консоль.',
        how: 'const title = document.querySelector("h1");\ntitle.style.___ = "tomato";\ntitle.style.fontSize = "___";\nconsole.log(title.style.fontSize);', answer: 'const title = document.querySelector("h1");\ntitle.style.color = "tomato";\ntitle.style.fontSize = "40px";\nconsole.log(title.style.fontSize);', expect: ['40px'],
        page: PAGE, pageOpen: run('const title = document.querySelector("h1");\ntitle.style.color = "tomato";\ntitle.style.fontSize = "40px";'), base: TRY_CSS + CSS,
        lines: [['style.color', 'цвет текста.'], ['"40px"', 'строка с единицами, как в CSS.'], ['style.fontSize', 'читаем то, что записали.']], notes: 'Спросите: «а fontSize = 40?» → ничего не поменяется.' },

      // ── тема 5: атрибуты
      { self: "Новое: картинки, ссылки и свои данные в HTML. Подумайте, что вернёт, и только потом откройте карточку.", type: 'guess', demo: 'attr', tag: 'как думаете', section: 'Атрибуты', title: 'Что внутри <em>атрибута</em>?', lead: 'Новое: src, href, hidden и свои data-поля.', minutes: 2, notes: 'Третья карточка: дефис в имени data-атрибута превращается в заглавную букву.' },
      { id: 'attr', focus: [[6, 7], [11, 12], [12, 12]], self: "У многих атрибутов есть свойство с тем же именем: `img.src` — картинка, `img.alt` — подпись, `link.href` — адрес ссылки, `btn.disabled` — выключить кнопку, `block.hidden` — спрятать.\n\nСвои данные можно хранить прямо в HTML: `data-price=\"180\"`. Читают их через `dataset`: `card.dataset.price`. Имя через дефис становится слитным: `data-old-price` → `dataset.oldPrice`. Значение — строка.", type: 'theory', tag: 'тема 5 из 5', section: 'Атрибуты', title: 'Картинки, ссылки, <em>data-</em>', lead: 'Как бирка на товаре: цена записана прямо на нём.', minutes: 2,
        code: 'const img = document.querySelector("img");\nconst link = document.querySelector("a");\nconst btn = document.querySelector("button");\nconst card = document.querySelector(".card");\n\nimg.src = "img/tea.png";\nimg.alt = "Чашка чая";\nlink.href = "https://instagram.com/utro";\nbtn.disabled = true;\n\n// <article data-price="180" data-old-price="200">\nconsole.log(card.dataset.price);      // "180"\nconsole.log(card.dataset.oldPrice);   // "200"',
        items: [['Как читать', '`img.src = "…"` — «поменяй картинке путь». Как атрибут в HTML, только из JS.', 'attribute — атрибут'], ['dataset', '`data-price` → `dataset.price`. Свои данные прямо в HTML.', 'dataset — data-атрибуты'], ['Слитно и строкой', '`data-old-price` → `dataset.oldPrice`. Значение — всегда строка.', 'camelCase — верблюжий регистр']],
        notes: 'getAttribute / setAttribute тоже есть — для редких атрибутов. Для основных удобнее свойства.' },
      { optional: true, self: "Цены лежат в атрибутах `data-price` — пересчитываем все карточки сразу. Нажимайте «Дальше» и следите за ценами справа.", type: 'dom', demo: 'data', tag: 'по шагам', section: 'Атрибуты', title: 'Скидка из <em>data-price</em>', lead: 'Цены лежат в атрибутах — пересчитываем все карточки сразу.', minutes: 3, notes: 'card.querySelector — поиск внутри элемента, а не во всём документе.' },
      { self: "Откройте VS Code и напишите сами: нажмите «Показать решение» — у первой карточки цена станет со скидкой.", type: 'try', tag: 'заполните пропуски', section: 'Атрибуты', title: 'Скидка <em>на чай</em>', lead: 'Какой ключ dataset и какой множитель вписать?', minutes: 2, lang: 'js', file: 'script.js', zoom: 0.9,
        code: [['index.html', '<article class="card" data-price="180">\n  <h2>Чай</h2>\n  <span class="price">180</span>\n</article>']], task: 'Прочитайте цену первой карточки из `data-price`, посчитайте цену со скидкой 10% и запишите в её `.price`. Выведите новую цену.',
        how: 'const card = document.querySelector(".card");\nconst price = Number(card.dataset.___);\ncard.querySelector(".price").textContent = price * ___;\nconsole.log(card.querySelector(".price").textContent);', answer: 'const card = document.querySelector(".card");\nconst price = Number(card.dataset.price);\ncard.querySelector(".price").textContent = price * 0.9;\nconsole.log(card.querySelector(".price").textContent);', expect: ['162'],
        page: PAGE, pageOpen: run('const card = document.querySelector(".card");\ncard.querySelector(".price").textContent = Number(card.dataset.price) * 0.9;'), base: TRY_CSS + CSS,
        lines: [['card.dataset.price', '«180» — строка из атрибута.'], ['Number(…) * 0.9', '162 — скидка 10%.'], ['card.querySelector(".price")', 'цена именно этой карточки.']], notes: 'Спросите: «а что в data-price после этого?» → по-прежнему 180: данные целы.' },

      { id: 'debug', self: "Шесть типичных ошибок при изменении страницы. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.", type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не меняется</em>?', lead: 'Сначала причина — словами. Потом исправление.', minutes: 3, notes: 'Требуйте называть причину словами.' },
      { type: 'type', tag: 'на время', section: 'Практика', title: 'Печатаем <em>код</em>', lead: 'Код из тем урока: наберите его сами и сравните с прошлым разом.', minutes: 5, self: "Нажмите на код и печатайте прямо по нему, пока идёт время. Ещё не набранное — бледное, набранное верно — ярким цветом, ошибка — красным. Раскладка — английская. Отступы в начале строк можно не ставить. Результат — знаков в минуту: в следующий раз сравните с собой.", notes: 'Выберите время на код (− и +) и нажмите «Старт» — у всех пойдёт время; самим печатать не нужно. Под кодом видно, кто сколько набрал. «Закончить» — остановить раньше, «Следующий код» — дальше. Цель — привычка печатать код быстро, а не соревнование: результат каждый видит только свой.' },
      { self: "В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code, а `index.html` — в браузере. Консоль: F12 → Console. HTML и CSS не трогаем — весь код в `script.js`. «Как:» — заготовка: вместо ___ впишите своё.\n\nПосле каждого шага: Ctrl+S → F5 → смотрите и на страницу, и в консоль.", type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Распродажа <em>на витрине</em>', lead: 'Решите до шага: текстом, классом или атрибутом.', minutes: 18, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете. После каждого шага смотрим И на страницу, И в консоль. Сценарий — teacher/JOINT-GUIDE.md.' },
      { self: "Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены — нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока — так преподаватель увидит, что тема закрыта. Дальше — самостоятельная работа и домашнее задание.", type: 'end', section: 'Итог', minutes: 3, notes: 'Пусть каждый про себя ответит на 5 пунктов. Потом тест урока. Домашка: карточка товара оживает.' },
      { self: "Весь урок на одном экране. Если какая-то строка непонятна — вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).", type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>', lead: 'Сфотографируйте или скачайте — она есть в архиве.', minutes: 1, notes: 'Не читайте — покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: "Дополнительное задание: профиль игрока. Те же приёмы на другой странице. Перед каждым шагом спросите себя: менять текстом, классом или атрибутом? где лежит число?\n\nПодсказка «Как:» есть только в первом шаге — дальше пишите сами.", type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Профиль <em>игрока</em>', lead: 'Те же приёмы на другой странице.', minutes: 13, notes: 'Для тех, кто сделал практику урока раньше. Спрашивайте: «текст или классом?», «где лежит число?».' },
    ],

    bugs: [
      { title: 'Размер не изменился', problem: 'Хотели заголовок размером 40px, а размер не изменился.', ask: 'Как CSS-значение пишется в JS?', task: 'Заголовок 40px.', got: 'Размер прежний.', bad: 'const title = document.querySelector("h1");\ntitle.style.fontSize = 40;\n// размер не изменился', good: 'const title = document.querySelector("h1");\ntitle.style.fontSize = "40px";', why: 'Значения CSS пишутся как в CSS — строкой с единицами.' },
      { title: 'Код не запускается', problem: 'Хотели красный фон заголовка, а код не запустился: SyntaxError.', ask: 'Как в JS пишутся CSS-свойства с дефисом?', task: 'Красный фон заголовка.', got: 'SyntaxError.', bad: 'const title = document.querySelector("h1");\ntitle.style.background-color = "red";\n// SyntaxError', good: 'const title = document.querySelector("h1");\ntitle.style.backgroundColor = "red";', lint: { allow: ['color'] }, why: 'Дефис в JS — это минус. Свойства CSS в JS — camelCase.' },
      { title: 'Пропали классы', problem: 'Хотели добавить карточке класс hit, а классы card и sale пропали.', ask: 'Что сделал className =?', task: 'Добавить карточке класс hit.', got: 'Классы card и sale пропали.', bad: 'const card = document.querySelector(".card.sale");\ncard.className = "hit";\n// было "card sale" → стало "hit"', good: 'const card = document.querySelector(".card.sale");\ncard.classList.add("hit");\n// "card sale hit"', why: '`className =` заменяет ВСЕ классы. Для одного класса — `classList`.' },
      { title: 'Цены не поменялись', problem: 'Хотели поставить 0 во всех ценах, а ничего не изменилось.', ask: 'У кого есть textContent — у списка или у элемента?', task: 'Все цены — 0.', got: 'Ничего не изменилось.', bad: 'const prices = document.querySelectorAll(".price");\nprices.textContent = "0";\n// ничего не поменялось', good: 'const prices = document.querySelectorAll(".price");\nprices.forEach((p) => {\n  p.textContent = "0";\n});', why: 'У NodeList нет `textContent`. Меняем каждый элемент через `forEach`.' },
      { title: 'Старая цена — undefined', problem: 'Хотели прочитать старую цену из data-old-price, а получили undefined.', ask: 'Как dataset называет ключ с дефисом?', task: 'Прочитать старую цену из data-атрибута.', got: 'undefined.', bad: '// <article class="card" data-old-price="200">\nconst card = document.querySelector(".card");\ncard.dataset["old-price"];\n// undefined', good: 'const card = document.querySelector(".card");\ncard.dataset.oldPrice;\n// "200"', why: '`data-old-price` в `dataset` превращается в camelCase: `oldPrice`.' },
      { title: 'Опасный комментарий', problem: 'Комментарий пользователя показывается, но пользователь может вставить на страницу свой код.', ask: 'Чем безопасно выводить текст пользователя?', task: 'Показать комментарий пользователя.', got: 'Пользователь может вставить свой код на страницу.', bad: 'const comment = document.querySelector("#comment");\nconst userText = "<img src=x onerror=alert(1)>";\ncomment.innerHTML = userText;\n// код пользователя выполнится', good: 'const comment = document.querySelector("#comment");\nconst userText = "<img src=x onerror=alert(1)>";\ncomment.textContent = userText;', why: 'Текст от пользователя — только `textContent`. innerHTML разбирает теги — это дыра в безопасности (XSS).' },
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
      ['Текст', 'textContent', ['`el.textContent = "…"` — заменить текст.', 'Теги в строке показываются как текст.', 'Для любого ввода пользователя.']],
      ['HTML', 'innerHTML', ['`el.innerHTML = "<b>…</b>"` — вставить разметку.', 'Строка разбирается как HTML.', 'Только свой текст — иначе XSS.']],
      ['Классы', 'classList', ['`add` / `remove` — добавить / убрать.', '`toggle` — переключить, `contains` — проверить.', '`className =` заменяет ВСЕ классы.']],
      ['Стили', 'style', ['`el.style.color = "tomato"`.', 'camelCase: `backgroundColor`, `fontSize`.', 'Значение — строка с единицами: `"40px"`.']],
      ['Атрибуты', 'attributes', ['`img.src`, `img.alt`, `link.href`.', '`btn.disabled = true`, `box.hidden = true`.', 'Редкие — `setAttribute(имя, значение)`.']],
      ['Данные в HTML', 'dataset', ['`data-price="180"` → `card.dataset.price`.', '`data-old-price` → `dataset.oldPrice`.', 'Значение — строка → `Number()`.']],
    ],
    exceptions: [
      '`style.fontSize = 40` не работает — нужно `"40px"`.',
      '`style.background-color` — синтаксическая ошибка. Пишем `backgroundColor`.',
      '`className = "hit"` стирает все остальные классы.',
      '`classList.toggle` возвращает `true`, если класс ПОЯВИЛСЯ, и `false`, если исчез.',
      '`style.color` читает только встроенный стиль, а не цвет из CSS-файла.',
      'У NodeList нет `textContent` и `classList` — меняем каждый через `forEach`.',
      '`dataset` всегда отдаёт строку: `"180" + 20` → `"18020"`.',
      '`card.querySelector(".price")` ищет только внутри карточки.',
      'Текст от пользователя — только через `textContent`, не `innerHTML`.',
      'Изменения в DOM не сохраняются в файле — после F5 страница снова исходная.',
    ],
  };
})();
