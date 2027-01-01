/* JavaScript #23. fetch, API и JSON. Стандарт 2 (как js/22): цели, пример из жизни, «Как думаете», пропуски с проверкой.
   23.12: пять тем (добавлена «POST: отправить данные», навык js.fetch.post), «без кода» называет предмет урока, тексты без тире. */
(() => {
  const HTTP_CODE = 'async function loadMenu() {\n  const res = await fetch("menu.json");\n  console.log(res.status, res.ok);\n\n  const data = await res.json();\n  console.log(data[0].name);\n}\n\nloadMenu();';
  const HTTP = [
    { line: 9, msgs: [], vars: [], say: 'Вызвали async-функцию. Сейчас браузер пойдёт на сервер за меню.' },
    { line: 2, msgs: [['req', 'GET /menu.json', 'запрос']], vars: [['res', 'ждём…']], say: '`fetch` отправляет ЗАПРОС по адресу. Метод GET значит «дай мне».', term: 'request — запрос' },
    { line: 2, msgs: [['req', 'GET /menu.json', 'запрос'], ['res', '200 OK · application/json\n[{"name":"Плов","price":350}, …]', 'ответ']], vars: [['res', 'Response { status: 200, ok: true }']], say: 'Сервер нашёл файл и прислал ОТВЕТ: код 200 и тело. Тело это текст в формате JSON.', term: 'response · status code — ответ · код ответа' },
    { line: 3, msgs: [['req', 'GET /menu.json', 'запрос'], ['res', '200 OK · application/json\n[{"name":"Плов","price":350}, …]', 'ответ']], vars: [['res', 'Response { status: 200, ok: true }']], logs: ['200 true'], say: '`res.ok` равно true, если код от 200 до 299. Тело ещё не прочитано.' },
    { line: 5, msgs: [['req', 'GET /menu.json', 'запрос'], ['res', '200 OK · application/json\n[{"name":"Плов","price":350}, …]', 'ответ']], vars: [['res', 'Response { status: 200, ok: true }'], ['data', '[{ name: "Плов", price: 350 }, …]']], logs: ['200 true'], say: 'Второй await: `res.json()` читает тело и превращает JSON-текст в массив объектов.', term: 'parse — разобрать' },
    { line: 6, msgs: [['req', 'GET /menu.json', 'запрос'], ['res', '200 OK · application/json\n[{"name":"Плов","price":350}, …]', 'ответ']], vars: [['res', 'Response { status: 200, ok: true }'], ['data', '[{ name: "Плов", price: 350 }, …]']], logs: ['200 true', 'Плов'], say: 'Дальше обычный массив объектов: map, filter, find из уроков 12–13.' },
    { line: 2, msgs: [['req', 'GET /prices.json', 'запрос'], ['err', '404 Not Found', 'нет файла']], vars: [['res', 'Response { status: 404, ok: false }']], say: 'А если файла нет? fetch не падает: он приносит ответ с кодом 404 и `ok: false`. Проверять его будем сами.', term: '404 Not Found — не найдено' },
  ];

  window.LESSON = {
    track: 'js', n: 23, title: 'fetch, API и JSON', standard: 2,
    methods: ['fetch', 'JSON.parse', 'JSON.stringify', 'res.json', 'res.ok'],
    materials: {
      joint: { title: 'Практика: меню кафе с сервера', files: ['script.js', 'menu.json', 'cafe.json', 'index.html'] },
      solo: { title: 'Дополнительно: прогноз погоды', files: ['script.js', 'weather.json', 'osh.json', 'naryn.json', 'index.html'] },
      homework: { title: 'Домашнее задание: каталог с сервера', files: ['script.js', 'products.json', 'categories.json', 'cart.json', 'index.html'] },
    },
    platform: {
      homework: `«Каталог с сервера»

Магазин, у которого товары, категории и корзина лежат на «сервере», в JSON-файлах. Вы загружаете их, считаете цены и сумму заказа, сообщаете, если файла нет, и готовите заказ к отправке.

Как делать:
1. Скачайте homework.zip и распакуйте.
2. Откройте папку в VS Code. Запуск только через Live Server: правый клик по index.html → Open with Live Server. Консоль: F12 → Console.
3. В script.js 10 шагов и один бонус. JSON-файлы не меняйте: это «сервер». В каждом шаге:
   «Что:» что сделать;
   «Проверка:» что должно появиться в консоли.
   В шагах 1, 2, 3, 7 и 10 тема новая, там есть «Как:»: заготовка, вместо ___ впишите своё.
   В остальных шагах заготовки нет: пишете сами.
   Код шагов 4–10 пишите внутри функции main из шага 3: снаружи main данных с сервера нет.
4. После каждого шага: Ctrl+S → обновить страницу → сверьте вывод с «Проверкой».

Что нужно сделать (10 шагов):
• превратить объект в JSON-текст и обратно;
• функция getJSON: запрос, проверка ответа, тело;
• подсчёты по товарам: что есть в наличии, что дешевле 500, сколько стоит склад;
• загрузить два файла сразу через Promise.all;
• сообщить, что отзывов нет (ошибка 404);
• посчитать корзину с доставкой и подготовить заказ к отправке методом POST.

Бонус по желанию. В конце файла письменно ответьте на 3 вопроса и сделайте «Своё задание».
Если что-то забыли, откройте презентацию урока или шпаргалку SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Данные<br><span>с сервера</span>',
      sub: 'До сих пор данные лежали прямо в коде. В жизни их присылает сервер: лента, каталог, прогноз погоды. Сегодня учимся их просить, получать и отправлять.',
      goals: [
        ['Превратить объект в текст и обратно', 'json', "`JSON.stringify` делает из объекта текст, `JSON.parse` обратно"],
        ['Загрузить данные с сервера', 'fetch', "Два `await`: сначала ответ `fetch`, потом тело `res.json()`"],
        ['Сообщить пользователю, что данных нет', 'errors', "На 404 `fetch` не падает: проверяем `res.ok` и бросаем ошибку"],
        ['Загрузить два файла одновременно', 'all', "`Promise.all` ждёт оба запроса сразу, ответы в том же порядке"],
        ['Отправить данные на сервер', 'post', "Отправка: `method: \"POST\"` и `body: JSON.stringify(данные)`"],
      ],
    },
    end: {
      next: 'итоговый урок про состояние, интерфейс и localStorage. Соберём приложение, которое помнит данные.',
    },

    views: {
      // Запрос и ответ: браузер ↔ сервер
      http(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, HTTP.length - 1)), t = HTTP[i];
        const msgs = t.msgs.map(([k, text, cap]) => '<div class="hp-msg ' + k + '"><span class="caps">' + h.esc(cap) + '</span><pre>' + h.esc(text) + '</pre></div>').join('') || '<div class="hp-idle">пока тихо</div>';
        const vars = t.vars.map(([n, v]) => '<div class="vt-row"><code class="vt-name">' + h.esc(n) + '</code><span class="vt-val">' + h.hlJS(v) + '</span></div>').join('');
        const logs = (t.logs || []).map((l) => '<div class="log"><span class="log-string">' + h.esc(l) + '</span></div>').join('') || '<div class="log-empty">Пока пусто</div>';
        return '<div class="pair hp-pair"><div class="pane left"><div class="pane-heading"><span>script.js</span><span>ШАГ ' + (i + 1) + ' / ' + HTTP.length + '</span></div>' + h.codeWindow(HTTP_CODE, { active: [].concat(t.line) }) + '<div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>' + h.stepButtons(i, HTTP.length) + '</div>'
          + '<div class="pane right"><div class="hp-net"><div class="hp-side"><b>🖥 Браузер</b><span>клиент</span></div><div class="hp-wire">' + msgs + '</div><div class="hp-side"><b>🗄 Сервер</b><span>Live Server</span></div></div>'
          + '<div class="vt"><div class="caps">Переменные</div><div class="vt-grid">' + (vars || '<div class="vt-empty">Переменных пока нет</div>') + '</div></div>'
          + '<div class="console-box small"><div class="console-head"><span>Console</span><i>F12</i></div>' + logs + '</div></div></div>';
      },
    },

    guess: {
      // угадываем ДО объяснения: у каждой карточки свой вопрос и «почему»; код не длиннее 4 строк
      json: {
        prompt: 'что получится?', cols: 2,
        items: [
          ['JSON.stringify({ name: "Чай" })', '\'{"name":"Чай"}\'', 'string', 'Что получится?', '`stringify` превращает объект в ТЕКСТ: ключи в двойных кавычках, всё одной строкой.'],
          ['typeof JSON.stringify([1, 2])', '"string"', 'string', 'Какой тип?', 'Результат `stringify` всегда строка, даже если внутри был массив.'],
          ['JSON.parse(\'{"price":60}\').price', '60', 'number', 'Что получится?', '`parse` делает из текста снова объект, и у него можно взять `.price`.'],
          ['JSON.parse("{ price: 60 }")', 'SyntaxError', 'error', 'Что будет?', 'В JSON ключи пишут только в двойных кавычках. `{ price: 60 }` это запись JavaScript, а не JSON.'],
        ],
      },
      fetch: {
        prompt: 'что выведется?', cols: 2,
        items: [
          ['const p = fetch("menu.json");\nconsole.log(p);', 'Promise', 'object', 'Что выведется сразу?', '`fetch` не ждёт ответа: он сразу отдаёт обещание (урок 22). Ответ придёт потом.'],
          ['const res = await fetch("menu.json");\nconsole.log(res.status);', '200', 'number', 'Файл есть. Что выведется?', '200 это код «всё хорошо»: сервер нашёл файл и прислал его.'],
          ['const res = await fetch("menu.json");\nconst data = res.json();\nconsole.log(data.length);', 'undefined', 'undefined', 'Что выведется?', '`res.json()` тоже отдаёт обещание. Без второго `await` в `data` лежит Promise, а у него нет `length`.'],
          ['const res = await fetch("menu.json");\nconst data = await res.json();\nconsole.log(data[0].name);', 'Плов', 'string', 'Первым в menu.json стоит Плов. Что выведется?', 'Два `await`: сначала ответ, потом тело. Дальше обычный массив объектов.'],
        ],
      },
      errors: {
        prompt: 'что будет?', cols: 2,
        items: [
          ['const res = await fetch("нет.json");\nconsole.log(res.status, res.ok);', '404 false', 'string', 'Файла нет. Что выведется?', '`fetch` не падает на 404: он приносит ответ с кодом 404 и `ok: false`.'],
          ['const res = await fetch("нет.json");\nconst data = await res.json();', 'SyntaxError', 'error', 'Что будет?', 'На 404 сервер прислал HTML-страницу «не найдено», а не JSON. `res.json()` не может её разобрать.'],
          ['try { throw new Error("HTTP 404"); }\ncatch (error) { console.log(error.message); }', 'HTTP 404', 'string', 'Что выведется?', '`throw` бросает ошибку, `catch` её ловит (урок 22). Так мы сами превратим 404 в ошибку.'],
          ['if (!res.ok) {\n  throw new Error("HTTP " + res.status);\n}', 'код не 200–299', 'string', 'Когда сработает throw?', '`res.ok` равно true только для кодов от 200 до 299. На 404 и 500 оно false, и мы бросаем ошибку.'],
        ],
      },
      all: {
        prompt: 'что будет?', cols: 2,
        items: [
          ['const [a, b] = await Promise.all([\n  getJSON("menu.json"),\n  getJSON("cafe.json"),\n]);', 'a: меню, b: кафе', 'string', 'Что попадёт в a и b?', 'Результаты идут в том же порядке, что запросы. Распаковка `[a, b]` из урока 20.'],
          ['// menu.json грузится 1 с, cafe.json 2 с\nawait Promise.all([\n  getJSON("menu.json"), getJSON("cafe.json"),\n]);', '≈ 2 с', 'number', 'Сколько ждать?', 'Оба запроса идут одновременно, поэтому ждём самый долгий, а не сумму.'],
        ],
      },
      post: {
        prompt: 'что получится?', cols: 2,
        items: [
          ['await fetch("menu.json");', 'GET', 'string', 'Каким методом ушёл запрос?', 'Без второго аргумента `fetch` просит данные: метод GET. До сих пор мы только просили.'],
          ['const order = { dish: "Плов" };\nconsole.log(String(order));', '[object Object]', 'string', 'Что получится?', 'Объект, превращённый в строку без JSON, теряет все данные. Поэтому на сервер отправляют `JSON.stringify(order)`.'],
          ['// сервер ответил 201 «создано»\nconsole.log(res.ok);', 'true', 'boolean', 'Что выведется?', '`ok` равно true для всех кодов от 200 до 299. 201 тоже успех.'],
          ['const res = await fetch(url, { method: "POST", … });\nconst saved = res.json();\nconsole.log(saved.id);', 'undefined', 'undefined', 'Что выведется?', 'С POST ответ читают так же, как с GET: вторым `await`. Без него в `saved` лежит Promise.'],
        ],
      },
    },

    // «Без кода» (шаблон движка scene, docs/STANDARD.md §2.6.2): переведён со своего вида 27.11.
    // 23.12: у каждого шага один ответ кухни (есть или нет), последний шаг переводит кафе в код: 200 и 404
    scene: { main: { steps: [
      { art: 'form', title: 'ЗАКАЗ', rows: [['Блюдо', 'плов'], ['Стол', '4']], edit: 1, label: 'Запрос', say: 'Вы пишете на бланке: плов на стол 4. Официант уносит бланк на кухню, а вы пока разговариваете.' },
      { art: 'board', screen: true, title: 'КУХНЯ', rows: [['Плов', 'готов'], ['Стол', '4']], label: 'Ответ: есть', say: 'Кухня отвечает: плов готов. Официант приносит тарелку к вашему столу.' },
      { art: 'board', screen: true, title: 'КУХНЯ', rows: [['Манты', 'нет'], ['Стол', '4']], bad: 1, label: 'Ответ: нет', say: 'Заказали манты, а их нет. Официант не пропадает: он приходит и говорит «нет». Это тоже ответ.' },
      { art: 'editor', label: 'В JavaScript', ok: true, lines: ['const res = await', '  fetch("menu.json");', 'res.status // 200 или 404'], bad: [3, 0, 10], tip: 'код ответа', say: 'В коде официант это `fetch`, а кухня это сервер. Ответ с кодом 200 значит «есть», 404 значит «нет».' },
    ], sum: '`fetch` несёт запрос на сервер и всегда приносит ответ: данные или «нет».', term: 'request · response — запрос · ответ' } },

    slides: [
      { self: "Тема урока: данные с сервера. Как их попросить, дождаться, превратить в обычные объекты и как отправить свои.\n\nНа обложке написано, что вы сможете после урока. В конце вернётесь к этому списку и проверите себя.", type: 'cover', section: 'Начало', minutes: 1, notes: 'Спросите: «откуда в Instagram берётся лента? она же не написана в коде приложения». Сегодня разберём, как данные приходят с сервера и как их туда отправить. Нужен Live Server: проверьте у всех заранее. Для последней темы нужен интернет. Прочитайте 5 пунктов «вы сможете».' },
      { self: "Разминка по уроку 22: функция с `async` всегда отдаёт обещание. Чтобы достать значение, нужен `await`.\n\nСегодня `fetch` тоже отдаёт обещание: ответ сервера будет потом.", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>await</em>', lead: 'Урок 22: что отдаёт функция с async?', minutes: 2,
        code: 'async function load() {\n  return "данные";\n}\nconst result = load();\nconsole.log(typeof result);', question: 'Что выведется?', choices: ['"string"', '"object"', '"undefined"', '"function"'], correct: 1,
        explain: 'Функция с `async` всегда отдаёт Promise, а это объект. Чтобы получить «данные», нужен `await`. `fetch` тоже отдаёт Promise.', notes: 'Голосование с устройств (кнопка на слайде). Если верных от 30 до 70%, дайте минуту обсудить с соседом и переголосуйте.' },
      { self: "Разминка по уроку 12: `filter` отбирает элементы, `map` делает из каждого новое значение.\n\nСегодня так же будем разбирать меню, которое пришло с сервера.", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>filter и map</em>', lead: 'Урок 12, пригодится для данных с сервера.', minutes: 2,
        code: 'const menu = [\n  { name: "Чай", price: 60 },\n  { name: "Плов", price: 350 },\n];\nconst cheap = menu\n  .filter((d) => d.price < 100)\n  .map((d) => d.name);\nconsole.log(cheap);', question: 'Что выведется?', choices: ['["Чай"]', '["Чай", "Плов"]', '[60]', '[]'], correct: 0,
        explain: '`filter` оставил только Чай (60 меньше 100), `map` взял у него `name`. С меню, которое пришлёт сервер, работаем точно так же.', notes: 'Если много ошибок, напомните: filter возвращает объекты целиком, map возвращает то, что вернула стрелка.' },

      // ── без кода: откуда данные
      { self: "Прежде чем писать код, разберём, откуда вообще берутся данные. В кафе вы пишете заказ, официант уносит его на кухню и возвращается: с блюдом или со словом «нет».\n\nСайт устроен так же. Сервер это компьютер, где лежат данные, как еда на кухне. Браузер просит данные, сервер отвечает. Просьбу называют запросом, то, что вернулось, ответом. Носит их туда и обратно `fetch`.\n\nЛистайте шаги кнопкой «Следующий шаг».", type: 'scene', demo: 'main', steps: 4, id: 'life', tag: 'без кода', section: 'Откуда данные', title: 'Данные с сервера: <em>запрос и ответ</em>', lead: 'Браузер просит так же, как вы заказываете блюдо в кафе.', minutes: 2, notes: 'Без кода, 2 минуты. Спросите: «если мантов нет, официант исчезает?» Нет, он приходит и говорит. Так и сервер: 404 это не поломка, а ответ «нет такого». Заметить такой ответ должен наш код. Сервер (server) это компьютер, который хранит данные и отвечает на запросы; браузер, который просит, называют клиентом (client).' },

      // ── тема 1: JSON
      { self: "Это новая запись, её ещё не объясняли. Подумайте, что получится, и только потом откройте карточку: под ответом будет объяснение. Ошибиться не страшно: когда сначала думаешь сам, объяснение запоминается лучше.", type: 'guess', demo: 'json', tag: 'как думаете', section: 'JSON', title: 'Объект или <em>текст</em>?', lead: 'Новое: JSON.stringify и JSON.parse.', minutes: 2, notes: 'Главная карточка последняя: { price: 60 } не JSON, ключ без кавычек.' },
      { id: 'json', focus: [[3, 8], [2, 2], [3, 4]], self: "По сети и в файлах данные хранятся текстом. Формат этого текста называется JSON. Он похож на объект JavaScript, но строже: ключи и строки только в двойных кавычках, нет функций, `undefined`, комментариев и запятой в конце.\n\n`JSON.parse(текст)` делает из текста объект: только у объекта можно взять `.name` или вызвать `filter`. `JSON.stringify(объект)` делает обратное, объект превращается в текст: чтобы отправить на сервер или сохранить.", type: 'theory', tag: 'тема 1 из 5', section: 'JSON', title: 'JSON: <em>данные текстом</em>', lead: 'Приходит строка, не объект.', minutes: 2,
        code: '// с сервера пришёл текст\nconst fromServer = \'{ "name": "Navat", "open": true }\';\nconst cafe = JSON.parse(fromServer);\nconsole.log(cafe.name);             // Navat\n\n// отправить или сохранить: снова в текст\nconst dish = { name: "Чай", price: 60 };\nconsole.log(JSON.stringify(dish));  // {"name":"Чай","price":60}',
        items: [['Как читать', '`parse`: текст → объект, `stringify`: объект → текст.', 'JSON — «джейсон»'], ['Правила', 'Только двойные кавычки, без запятой в конце.', 'valid — правильный'], ['Зачем parse', 'У текста нет `.name`, у объекта есть.', 'parse — разобрать']],
        notes: 'Откройте cafe.json из папки практики: это просто текст. Спросите: «что выведет typeof fromServer?» → "string". Запятая в конце JSON запрещена, это частая ошибка.' },
      { self: "Откройте VS Code и напишите сами. Слева данные: перепишите их в script.js. Справа задача и заготовка, где вместо ___ нужно вписать своё. Сверьте консоль с «Проверкой», только потом откройте решение.", type: 'try', tag: 'заполните пропуски', section: 'JSON', title: 'Корзина: <em>в текст и обратно</em>', lead: 'Какие два метода вписать вместо ___?', minutes: 2,
        code: 'const cart = [\n  { name: "Плов", qty: 1 },\n  { name: "Чай", qty: 2 },\n];', task: 'Превратите корзину `cart` в JSON-текст и выведите. Потом из текста `{"name":"Кофе","price":250}` получите объект и выведите цену.',
        how: 'const text = JSON.___(cart);\nconsole.log(text);\nconst coffee = JSON.___(\'{"name":"Кофе","price":250}\');\nconsole.log(coffee.___);', answer: 'const text = JSON.stringify(cart);\nconsole.log(text);\nconst coffee = JSON.parse(\'{"name":"Кофе","price":250}\');\nconsole.log(coffee.price);', expect: ['[{"name":"Плов","qty":1},{"name":"Чай","qty":2}]', '250'],
        lines: [['JSON.stringify(cart)', 'массив объектов стал одной строкой текста.'], ['JSON.parse(…)', 'текст стал объектом, у него есть `.price`.'], ['coffee.price', '250: число, а не текст.']], notes: 'Так корзину сохраняют в памяти браузера: на следующем уроке это localStorage.' },

      // ── тема 2: fetch
      { self: "Новое: `fetch` отправляет запрос на сервер. Подумайте, что выведется, и только потом откройте карточку.", type: 'guess', demo: 'fetch', tag: 'как думаете', section: 'fetch', title: 'Что пришло <em>с сервера</em>?', lead: 'Новое: fetch, запрос по адресу.', minutes: 2, notes: 'Третья карточка показывает главную ошибку урока: забыли второй await.' },
      { id: 'fetch', focus: [[2, 3], [5, 6], [2, 2]], self: "`fetch(адрес)` отправляет запрос на сервер. Адрес может быть файлом рядом со страницей (`\"menu.json\"`) или адресом API. API это адреса, по которым сервер отдаёт данные, например `https://jsonplaceholder.typicode.com/users`.\n\nОтвет приходит не сразу, поэтому первый `await`. В ответе есть код (`res.status`, 200 значит «всё хорошо») и тело. Тело читают вторым `await`: `await res.json()` читает его и сразу разбирает JSON. Дальше обычный массив объектов.\n\n`fetch` работает, только если страница открыта через Live Server. Двойной щелчок по `index.html` открывает её как файл (`file://`), и браузер не даст загрузить данные.", type: 'theory', tag: 'тема 2 из 5', section: 'fetch', title: 'fetch: <em>запрос на сервер</em>', lead: 'Два ожидания: ответ и тело.', minutes: 3,
        code: 'async function loadMenu() {\n  const res = await fetch("menu.json");   // 1. ждём ответ\n  console.log(res.status);                // 200\n\n  const menu = await res.json();          // 2. ждём тело\n  console.log(menu.length);               // 4\n\n  const names = menu.map((d) => d.name);  // урок 12\n  console.log(names.join(", "));          // Плов, Лагман, Чай, Компот\n}\n\nloadMenu();',
        items: [['Как читать', '`await fetch(адрес)`: «сходи и дождись ответа».', 'request — запрос'], ['Два await', 'Первый ждёт ответ, второй тело.', 'body — тело'], ['Адрес', 'Файл рядом или адрес API.', 'API — адреса с данными']],
        notes: 'Почему два await? Ответ приходит частями: сначала код и заголовки, потом тело. Покажите вживую: F12 → Network → menu.json → Status и Response.' },
      { self: "Здесь видно, что происходит между браузером и сервером. Нажимайте «Дальше» и до нажатия угадывайте: что сейчас в `res` и что появится в консоли?\n\nПоследний шаг: файла нет. `fetch` не падает, а приносит ответ с кодом 404.", type: 'http', tag: 'по шагам', section: 'fetch', title: 'Между браузером <em>и сервером</em>', lead: 'Запрос уходит, ответ приходит, потом ещё одно ожидание: тело.', minutes: 2, steps: HTTP.length, notes: 'Покажите то же вживую: DevTools → Network → menu.json → Status, Response.' },
      { self: "Откройте VS Code и напишите сами. Файл `cafe.json` лежит в папке практики урока, запускайте через Live Server. Сверьте консоль с «Проверкой», потом откройте решение.", type: 'try', tag: 'заполните пропуски', section: 'fetch', title: 'Часы <em>работы кафе</em>', lead: 'Что вписать вместо ___, чтобы дождаться ответа и тела?', minutes: 2,
        code: '// cafe.json на сервере:\n// { "name": "Navat", "open": true, "hours": "10:00–23:00" }', task: 'Загрузите `cafe.json` и выведите название и часы работы.',
        how: 'async function main() {\n  const res = await ___("cafe.json");\n  const cafe = await res.___();\n  console.log(cafe.name, cafe.___);\n}\nmain();', answer: 'async function main() {\n  const res = await fetch("cafe.json");\n  const cafe = await res.json();\n  console.log(cafe.name, cafe.hours);\n}\nmain();', expect: ['Navat 10:00–23:00'],
        lines: [['await fetch("cafe.json")', 'дождались ответа сервера.'], ['await res.json()', 'дождались тела и разобрали JSON.'], ['cafe.hours', 'дальше обычный объект.']], notes: 'Если «Failed to fetch», страница открыта не через Live Server.' },
      { optional: true, self: "Проверьте себя: `await` ставит на паузу только саму функцию. Какая строка появится раньше?", type: 'quiz', vote: true, tag: 'проверка', section: 'fetch', title: 'Кто <em>раньше</em>?', lead: 'Урок 22: пауза только у функции с await.', minutes: 2,
        code: 'async function main() {\n  const res = await fetch("menu.json");\n  console.log("ответ пришёл");\n}\nmain();\nconsole.log("main вызвана");', question: 'В каком порядке?', choices: ['main вызвана, потом ответ пришёл', 'ответ пришёл, потом main вызвана', 'только «ответ пришёл»', 'ошибка'], correct: 0,
        explain: '`main` встала на паузу на `await fetch`, а обычный код пошёл дальше. Ответ сервера приходит позже.', notes: 'Голосование с устройств. Если разброс, вернитесь на «Между браузером и сервером».' },

      // ── тема 3: ошибки
      { self: "Новое: а если файла на сервере нет? Подумайте, что будет, и только потом откройте карточку.", type: 'guess', demo: 'errors', tag: 'как думаете', section: 'res.ok', title: 'А если файла <em>нет</em>?', lead: 'Новое: res.ok и код ответа 404.', minutes: 2, notes: 'Первая карточка удивляет: fetch не падает на 404. Из этого вырастает вся тема.' },
      { id: 'errors', focus: [[3, 3], [1, 5], [7, 11]], self: "Если файла нет, сервер отвечает кодом 404, а если сломался сам, кодом 500. `fetch` при этом не падает: он приносит ответ, у которого `res.ok` равно `false`. Заметить это должен наш код: проверяем `res.ok` и бросаем ошибку сами.\n\nЧтобы не писать проверку каждый раз, делают помощник `getJSON`: запрос, проверка и тело в одной функции.\n\n`try / catch` вокруг ловит и нашу ошибку, и пропавший интернет («Failed to fetch»).\n\nКоды ответа: на 2 начинаются успешные (200), на 4 ошибки в запросе (404: нет такого), на 5 ошибки на сервере (500).", type: 'theory', tag: 'тема 3 из 5', section: 'res.ok', title: 'res.ok: <em>проверить ответ</em>', lead: 'Ошибку из 404 делаем сами.', minutes: 3,
        code: 'async function getJSON(url) {\n  const res = await fetch(url);\n  if (!res.ok) throw new Error("HTTP " + res.status);\n  return await res.json();\n}\nasync function main() {\n  try {\n    const prices = await getJSON("prices.json");\n    console.log(prices.length);\n  } catch (error) {\n    console.log("Ошибка: " + error.message);  // Ошибка: HTTP 404\n  }\n}\nmain();',
        items: [['Как читать', '`!res.ok`: код не 200–299, бросаем ошибку.', 'status — код ответа'], ['getJSON', 'Запрос, проверка, тело: одна функция.', 'helper — помощник'], ['try / catch', 'Ловит нашу ошибку и обрыв сети.', 'offline — нет сети']],
        notes: 'Коды: 200 всё хорошо, 201 создано, 400 плохой запрос, 401 не вошёл, 404 нет такого, 500 сломался сервер.' },
      { self: "Откройте VS Code и напишите сами: файла `prices.json` в папке нет, и сервер ответит 404. Сверьте консоль с «Проверкой», потом откройте решение.", type: 'try', tag: 'заполните пропуски', section: 'res.ok', title: 'Цен нет: <em>скажем об этом</em>', lead: 'Что вписать, чтобы 404 стало понятной ошибкой?', minutes: 2,
        code: '// prices.json на сервере НЕТ, ответ 404', task: 'Допишите проверку в `getJSON`: если ответ не в порядке, бросьте ошибку с текстом «HTTP» и кодом. Ошибку выводит `catch`.',
        how: 'async function getJSON(url) {\n  const res = await fetch(url);\n  if (!res.___) throw new Error("HTTP " + res.___);\n  return await res.json();\n}\ngetJSON("prices.json")\n  .catch((error) => console.log(error.message));', answer: 'async function getJSON(url) {\n  const res = await fetch(url);\n  if (!res.ok) throw new Error("HTTP " + res.status);\n  return await res.json();\n}\ngetJSON("prices.json")\n  .catch((error) => console.log(error.message));', expect: ['HTTP 404'],
        lines: [['!res.ok', 'код не от 200 до 299, значит, что-то не так.'], ['res.status', '404: «нет такого файла».'], ['.catch(…)', 'поймали свою ошибку: понятный текст вместо красной строки.']], notes: 'Спросите: «а что было бы без проверки?» → res.json() упал бы с непонятным «Unexpected token <».' },
      { optional: true, self: "Проверьте себя: `fetch` на несуществующий файл внутри `try`. Сработает ли `catch`?", type: 'quiz', vote: true, tag: 'проверка', section: 'res.ok', title: 'Поймает <em>ли catch</em>?', lead: 'Файла нет, а res.ok никто не смотрит.', minutes: 2,
        code: 'async function main() {\n  try {\n    const res = await fetch("нет.json");\n    console.log("статус " + res.status);\n  } catch (error) {\n    console.log("поймали");\n  }\n}\nmain();', question: 'Что выведется?', choices: ['статус 404', 'поймали', 'оба', 'ничего'], correct: 0,
        explain: 'На 404 `fetch` не бросает ошибку, и `catch` молчит. Поэтому проверяем `res.ok` и бросаем сами.', notes: 'Голосование с устройств. Это главная мысль темы: если много «поймали», вернитесь к теории.' },

      // ── тема 4: Promise.all
      { self: "Несколько запросов сразу: `Promise.all` из урока 22, теперь с `fetch`. Подумайте, что будет, и только потом откройте карточку.", type: 'guess', demo: 'all', tag: 'как думаете', section: 'Несколько запросов', title: 'Два запроса: <em>сразу или по очереди</em>?', lead: 'Promise.all из урока 22, теперь с fetch.', minutes: 1, notes: 'getJSON это помощник с прошлой темы. Вторая карточка: ждём самый долгий запрос, а не сумму.' },
      { id: 'all', focus: [[2, 5], [2, 2], [2, 5]], self: "Часто странице нужно несколько файлов: меню и данные кафе, товары и категории. Если написать два `await` подряд, второй запрос уйдёт только после первого.\n\n`Promise.all([…])` запускает все запросы сразу и ждёт, пока придут все. Результаты приходят массивом в том же порядке, что запросы; его распаковывают: `const [a, b] = …` (урок 20).\n\nЕсли упал хоть один запрос, падает весь `Promise.all`, ловим через `try / catch`.", type: 'theory', tag: 'тема 4 из 5', section: 'Несколько запросов', title: 'Promise.all: <em>два запроса сразу</em>', lead: 'Ждём самый долгий из двух.', minutes: 2, lint: { allow: ['getJSON'] },
        code: 'async function main() {\n  const [products, categories] = await Promise.all([\n    getJSON("products.json"),\n    getJSON("categories.json"),\n  ]);\n  for (const c of categories) {\n    const count = products.filter((p) => p.category === c).length;\n    console.log(c + ": " + count);  // книги: 1, игры: 2, …\n  }\n}\nmain();',
        items: [['Как читать', '`await Promise.all([a, b])`: дождись обоих запросов.', 'parallel — параллельно'], ['Распаковка', 'Результаты в том же порядке, что запросы.', 'destructuring — распаковка'], ['Один упал', 'Ошибка в любом запросе роняет всё.', 'fail-fast — падает сразу']],
        notes: 'Так грузят страницу профиля: пользователь, его посты и друзья сразу. Два файла сразу ученики загрузят и в домашнем задании.' },
      { self: "Откройте VS Code и напишите сами: `getJSON` с прошлой темы, файлы `menu.json` и `cafe.json` лежат в папке практики урока. Сверьте консоль с «Проверкой», потом откройте решение.", type: 'try', tag: 'заполните пропуски', section: 'Несколько запросов', title: 'Кафе и меню: <em>одним ожиданием</em>', lead: 'Что вписать, чтобы оба файла грузились вместе?', minutes: 2, lint: { allow: ['getJSON'] },
        code: '// getJSON с прошлой темы\n// menu.json: 4 блюда\n// cafe.json: { "name": "Navat", … }', task: 'Загрузите `menu.json` и `cafe.json` одновременно и выведите название кафе и сколько блюд в меню.',
        how: 'async function main() {\n  const [menu, cafe] = await Promise.___([\n    getJSON("menu.json"),\n    getJSON("___"),\n  ]);\n  console.log(cafe.name, menu.___);\n}\nmain();', answer: 'async function main() {\n  const [menu, cafe] = await Promise.all([\n    getJSON("menu.json"),\n    getJSON("cafe.json"),\n  ]);\n  console.log(cafe.name, menu.length);\n}\nmain();', expect: ['Navat 4'],
        lines: [['Promise.all([…])', 'оба запроса уходят сразу.'], ['const [menu, cafe]', 'результаты в том же порядке, что запросы.'], ['menu.length', '4 блюда.']], notes: 'Спросите: «а если поменять местами getJSON внутри?» → поменяются и menu с cafe.' },

      // ── тема 5: POST
      { self: "До сих пор мы только просили данные. Теперь отправим их: заказ, отзыв, регистрацию. Подумайте, что получится, и только потом откройте карточку.", type: 'guess', demo: 'post', tag: 'как думаете', section: 'Отправка', title: 'Как отправить <em>заказ</em>?', lead: 'Новое: метод POST и тело запроса.', minutes: 2, notes: 'Главная карточка вторая: объект без JSON.stringify превращается в «[object Object]».' },
      { id: 'post', focus: [[4, 8], [6, 7], [9, 12]], self: "Чтобы отправить данные, `fetch` получает второй аргумент: объект настроек. `method: \"POST\"` значит «прими данные». По сети уходит только текст, поэтому объект превращаем в JSON: `body: JSON.stringify(order)`. Заголовки (`headers`) это служебные подписи к запросу. Заголовок `Content-Type` говорит серверу, что в теле JSON.\n\nСервер отвечает так же, как на GET: кодом и телом. Код 201 значит «создано», в теле сервер обычно возвращает сохранённую запись с номером `id`.\n\nВ примере учебный сервер jsonplaceholder: он принимает запросы и отвечает как настоящий, но ничего не сохраняет. Нужен интернет.", type: 'theory', tag: 'тема 5 из 5', section: 'Отправка', title: 'POST: <em>отправить данные</em>', lead: 'Тот же fetch, другой метод.', minutes: 3,
        code: 'const API = "https://jsonplaceholder.typicode.com";\n\nasync function sendOrder(order) {\n  const res = await fetch(API + "/posts", {\n    method: "POST",\n    headers: { "Content-Type": "application/json" },\n    body: JSON.stringify(order),\n  });\n  console.log(res.status);         // 201\n  const saved = await res.json();\n  console.log(saved.id);           // 101\n}\n\nsendOrder({ dish: "Плов", table: 4 });',
        items: [['Как читать', '`fetch(адрес, { … })`: второй аргумент говорит, как отправить.', 'method — метод запроса'], ['Тело', '`body`: текст `JSON.stringify(order)`, заголовок: «это JSON».', 'body — тело запроса'], ['Ответ', '201: «создано», сервер вернул `id`.', '201 Created — создано']],
        notes: 'Тема 1 пригодилась: stringify нужен, чтобы отправить. Так отправляют форму заказа, отзыв, регистрацию. Без интернета разберите код на экране, а пропуски заполните устно.' },
      { self: "Откройте VS Code и напишите сами. Нужен интернет: запрос уйдёт на учебный сервер. Сверьте консоль с «Проверкой», потом откройте решение.", type: 'try', tag: 'заполните пропуски', section: 'Отправка', title: 'Отправим <em>заказ</em>', lead: 'Что вписать вместо ___, чтобы данные дошли?', minutes: 2,
        code: '// учебный сервер: принимает и отвечает, но не сохраняет\nconst API = "https://jsonplaceholder.typicode.com";', task: 'Отправьте заказ `{ dish: "Манты", table: 2 }` методом POST и выведите код ответа и `id`, который дал сервер.',
        how: 'async function sendOrder(order) {\n  const res = await fetch(API + "/posts", {\n    method: "___",\n    headers: { "Content-Type": "application/json" },\n    body: JSON.___(order),\n  });\n  const saved = await res.json();\n  console.log(res.status, saved.___);\n}\nsendOrder({ dish: "Манты", table: 2 });', answer: 'async function sendOrder(order) {\n  const res = await fetch(API + "/posts", {\n    method: "POST",\n    headers: { "Content-Type": "application/json" },\n    body: JSON.stringify(order),\n  });\n  const saved = await res.json();\n  console.log(res.status, saved.id);\n}\nsendOrder({ dish: "Манты", table: 2 });', expect: ['201 101'],
        lines: [['method: "POST"', 'отправляем данные, а не просим.'], ['JSON.stringify(order)', 'объект стал текстом: по сети уходит только текст.'], ['saved.id', '101: номер, который дал сервер.']], notes: 'Спросите: «что получит сервер, если убрать JSON.stringify?» → «[object Object]», данные пропадут. Это первая ошибка на слайде «Почему не так».' },

      { id: 'debug', self: "Семь типичных ошибок с запросами. В каждой: что хотели сделать, что получилось и вопрос к вам. Ответьте на вопрос до того, как откроете исправление: так ошибка запомнится.", type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала причина словами, потом исправление.', minutes: 3, notes: 'Требуйте называть причину словами.' },
      { type: 'type', project: 'Афиша кино с сервера', tag: 'проект урока', section: 'Практика', title: 'Афиша кино <em>с сервера</em>', lead: 'Печатаете код, и фильмы приходят из файлов.', minutes: 15, self: 'Нажмите «Собрать проект»: код печатают поверх бледного образца, каждый шаг сразу работает. В конце проект можно скачать и запустить через Live Server.', notes: 'Каждый печатает в своём темпе. На слайде видно, сколько собрал каждый. Ждать всех не нужно: не успели, продолжат дома с того же места. После шага «Другие дни» спросите: «почему у воскресенья нет фильмов?» Файла sunday.json нет, сработал catch.' },
      { self: "В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. Запуск — только через Live Server: правый клик по `index.html` → Open with Live Server. Консоль: F12 → Console. JSON-файлы не меняйте — это «сервер». «Как:» — заготовка: вместо ___ впишите своё.\n\nПосле каждого шага: Ctrl+S → обновить страницу → сравните вывод в консоли со строкой «Проверка».", type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Меню кафе <em>с сервера</em>', lead: 'Решите до шага: где await и что выведется.', minutes: 15, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете. Где многие застряли, покажите шаг на экране и спросите: «нужен ли тут await?» и «что выведется?». Сценарий — teacher/JOINT-GUIDE.md.' },
      { self: "Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nДальше самостоятельная работа. Домашнее задание ждёт в кабинете.", type: 'end', section: 'Итог', minutes: 3, notes: 'Пусть каждый про себя ответит на 5 пунктов. Дальше самостоятельная до конца урока. Домашка: каталог с сервера, запуск через Live Server, JSON-файлы не менять.' },
      { self: "Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).", type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>', lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте, покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: "Дополнительное задание: прогноз погоды из `weather.json` и погода двух городов сразу. Перед каждым шагом спросите себя: где тут нужен второй `await` и что делать, если файла нет?\n\nПодсказка «Как:» есть только в первом шаге — дальше пишите сами. Запуск — Live Server.", type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Прогноз <em>погоды</em>', lead: 'Город, самый тёплый день, два города сразу и отправка.', minutes: 17, notes: 'Для тех, кто сделал практику урока раньше. Спрашивайте: «где тут нужен второй await?» Не успели — доделывают дома.' },
    ],

    bugs: [
      { title: 'Длина: undefined', problem: 'Хотели узнать, сколько блюд в меню, а вывелось undefined.', ask: 'Что вернул res.json() без await?', task: 'Сколько блюд в меню.', got: 'undefined.', bad: 'const res = await fetch("menu.json");\nconst data = res.json();\nconsole.log(data.length);\n// undefined', good: 'const res = await fetch("menu.json");\nconst data = await res.json();\nconsole.log(data.length);', why: '`res.json()` тоже возвращает Promise. Без await в data лежит обещание, а не массив.' },
      { title: 'res.json: ошибка', problem: 'Хотели загрузить меню, а получили TypeError: res.json is not a function.', ask: 'Что лежит в res без await?', task: 'Загрузить меню.', got: 'TypeError: res.json is not a function.', bad: 'const res = fetch("menu.json");\nres.json();\n// TypeError: res.json is not a function', good: 'const res = await fetch("menu.json");', why: 'fetch возвращает Promise, у него нет метода json.' },
      { title: 'Непонятная ошибка', problem: 'Хотели загрузить цены и сообщить, если файла нет, а получили «Unexpected token \'<\'».', ask: 'Что прислал сервер на 404 и что проверить сначала?', task: 'Загрузить цены, а если файла нет, сказать об этом.', got: 'SyntaxError: Unexpected token \'<\'.', bad: 'const res = await fetch("prices.json");\nconst data = await res.json();\n// SyntaxError: Unexpected token \'<\'', good: 'const res = await fetch("prices.json");\nif (!res.ok) throw new Error("HTTP " + res.status);\nconst data = await res.json();', why: 'На 404 сервер прислал HTML-страницу ошибки, а не JSON. Сначала проверяем `res.ok`.' },
      { title: 'JSON не читается', problem: 'Хотели загрузить меню из файла, а res.json() упал с SyntaxError.', ask: 'Что не так с JSON в файле?', task: 'Загрузить меню из файла.', got: 'SyntaxError в res.json().', bad: '// menu.json\n[{ name: "Чай", price: 60, }]\n// SyntaxError в res.json()', good: '[{ "name": "Чай", "price": 60 }]', why: 'В JSON ключи пишут только в двойных кавычках, и запятой в конце нет.' },
      { title: 'Загрузка не работает', problem: 'Хотели загрузить меню из файла, а браузер пишет «Failed to fetch / CORS».', ask: 'Как нужно открывать страницу?', task: 'Загрузить меню из файла.', got: 'Failed to fetch / CORS.', bad: '// в адресе браузера: file:///Users/…/index.html\nconst res = await fetch("menu.json");\n// TypeError: Failed to fetch', good: '// правый клик по index.html → Open with Live Server\n// в адресе браузера: http://127.0.0.1:5500/index.html\nconst res = await fetch("menu.json");', why: 'Браузер не даёт fetch читать файлы с диска. Нужен http-сервер.' },
      { title: 'Меню: ошибка', problem: 'Хотели вывести, сколько блюд пришло, а получили TypeError: Cannot read properties of undefined.', ask: 'Когда выполнилась строка с menu.length?', task: 'Вывести, сколько блюд пришло.', got: 'TypeError: Cannot read properties of undefined (reading \'length\').', bad: 'let menu;\nasync function loadMenu() {\n  const res = await fetch("menu.json");\n  menu = await res.json();\n}\nloadMenu();\nconsole.log(menu.length);\n// TypeError: Cannot read properties of undefined', good: 'async function loadMenu() {\n  const res = await fetch("menu.json");\n  return await res.json();\n}\nasync function main() {\n  const menu = await loadMenu();\n  console.log(menu.length);\n}\nmain();', why: 'Строка ниже выполнилась раньше, чем пришёл ответ. Работаем с данными после await.' },
      { lint: { allow: ['API', 'order'] }, title: 'Сервер получил [object Object]', problem: 'Хотели отправить заказ, а сервер ответил 500: вместо блюда и стола он получил текст «[object Object]».', ask: 'Что нужно сделать с объектом перед отправкой?', task: 'Отправить заказ на сервер.', got: 'Ответ 500: "[object Object]" is not valid JSON.', bad: 'await fetch(API + "/posts", {\n  method: "POST",\n  headers: { "Content-Type": "application/json" },\n  body: order,\n});\n// 500: "[object Object]" is not valid JSON', good: 'await fetch(API + "/posts", {\n  method: "POST",\n  headers: { "Content-Type": "application/json" },\n  body: JSON.stringify(order),\n});', why: 'По сети уходит только текст. Объект без `JSON.stringify` превращается в строку «[object Object]»: данные пропали, и сервер не может разобрать JSON.' },
    ],

    practice: {
      joint: {
        title: 'Меню кафе с сервера', files: 'index.html · script.js · menu.json · cafe.json',
        tasks: [
          ['Бронь в текст', 'JSON.stringify', 'НОВОЕ'],
          ['Блюдо из текста', 'JSON.parse', 'НОВОЕ'],
          ['Запрос', 'await fetch → status', 'НОВОЕ'],
          ['Кафе открыто?', 'await res.json()', 'НОВОЕ'],
          ['Меню', 'fetch + json', 'массив'],
          ['Горячее', 'filter + map', 'урок 12'],
          ['Напитки', 'filter + map', 'урок 12'],
          ['Десертов нет', 'getJSON + try/catch', 'НОВОЕ: 404'],
        ],
      },
      solo: {
        title: 'Прогноз погоды', files: 'index.html · script.js · weather.json · osh.json · naryn.json',
        tasks: [
          ['Ответ', 'res.ok', 'проверка'],
          ['Город', 'res.json()', 'объект'],
          ['Дни', 'map + join', 'массив'],
          ['Максимум', 'Math.max(...)', 'урок 20'],
          ['Тёплые', 'filter', 'отбор'],
          ['Нет прогноза', 'getJSON', '404'],
          ['Два города', 'Promise.all', 'сразу'],
          ['Отправить', 'method, body', 'POST'],
        ],
      },
    },

    glossary: [
      ['Клиент', 'client', '«клиент»', 'браузер'],
      ['Сервер', 'server', '«сервер»', 'Live Server'],
      ['Программный интерфейс', 'API', '«эй-пи-ай», «апи»', '/api/products'],
      ['Запрос', 'request', '«реквест»', 'fetch(url)'],
      ['Ответ', 'response', '«респонс»', 'Response'],
      ['Код ответа', 'status code', '«статус»', '200 · 404'],
      ['Тело ответа', 'response body', '«тело», «бади»', 'await res.json()'],
      ['Формат данных', 'JSON', '«джейсон»', '{"a":1}'],
      ['В строку', 'serialize · stringify', '«стрингифай»', 'JSON.stringify(obj)'],
      ['Разобрать', 'parse', '«парсить»', 'JSON.parse(text)'],
      ['Метод запроса', 'HTTP method', '«гет», «пост»', 'GET · POST'],
      ['Конечная точка', 'endpoint', '«эндпоинт»', '/users'],
      ['Ошибка сети', 'network error', '«фейлд ту фетч»', 'Failed to fetch'],
      ['Политика доступа', 'CORS', '«корс»', 'file:// → нельзя'],
    ],

    summary: [
      ['Клиент и сервер', 'API', ['Клиент (браузер) шлёт запрос, сервер отвечает.', 'API: адреса, по которым сервер отдаёт данные.', 'Через file:// fetch не работает, нужен Live Server.']],
      ['JSON', 'формат', ['Ключи и строки в двойных кавычках, запятой в конце нет.', '`JSON.stringify(obj)`: объект → текст.', '`JSON.parse(text)`: текст → объект.']],
      ['fetch', 'запрос', ['`const res = await fetch(url)`.', '`res.status`, `res.ok`.', '`const data = await res.json()`.']],
      ['Ошибки', 'errors', ['404 и 500: fetch не падает, `res.ok` равно false.', 'Проверяем и `throw new Error(…)`.', 'Нет сети: fetch падает сам.']],
      ['getJSON и Promise.all', 'helper', ['fetch, проверка ok и json в одной функции.', '`Promise.all` запускает несколько запросов сразу.', 'try / catch вокруг.']],
      ['POST', 'отправка', ['`fetch(url, { method: "POST", … })`.', 'Заголовок `"Content-Type": "application/json"`.', '`body: JSON.stringify(obj)`, ответ 201.']],
    ],
    exceptions: [
      'Два await: `await fetch(…)` и `await res.json()`.',
      'fetch не бросает ошибку на 404 и 500: проверяйте `res.ok`.',
      'Через file:// fetch не работает, нужен Live Server.',
      'В JSON ключи только в двойных кавычках.',
      'Запятая в конце JSON даёт SyntaxError.',
      '`JSON.parse` неправильного текста даёт SyntaxError.',
      '«Unexpected token <»: пришёл HTML вместо JSON (часто это 404).',
      'Данные доступны только после await, не снаружи функции.',
      '`JSON.stringify` теряет функции и undefined.',
      'Promise.all падает, если упал хоть один запрос.',
      'Объект в `body` без `JSON.stringify` уходит как «[object Object]».',
    ],
  };
})();
