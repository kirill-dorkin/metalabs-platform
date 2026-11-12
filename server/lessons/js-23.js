/* JavaScript #23. fetch, API и JSON */
(() => {
  const lit = (x) => (typeof x === 'string' ? '"' + x + '"' : Array.isArray(x) ? '[' + x.map(lit).join(', ') + ']' : x && typeof x === 'object' ? '{ ' + Object.entries(x).map(([k, v]) => k + ': ' + lit(v)).join(', ') + ' }' : String(x));
  const HTTP_CODE = 'async function loadMenu() {\n  const res = await fetch("menu.json");\n  console.log(res.status, res.ok);\n\n  const data = await res.json();\n  console.log(data[0].name);\n}\n\nloadMenu();';
  const HTTP = [
    { line: 9, msgs: [], vars: [], say: 'Вызвали async-функцию. Сейчас браузер пойдёт на сервер.' },
    { line: 2, msgs: [['req', 'GET /menu.json', 'запрос']], vars: [['res', 'ждём…']], say: '`fetch` отправляет ЗАПРОС по адресу. Метод GET — «дай мне».', term: 'request — запрос' },
    { line: 2, msgs: [['req', 'GET /menu.json', 'запрос'], ['res', '200 OK · application/json\n[{"name":"Плов","price":350}, …]', 'ответ']], vars: [['res', 'Response { status: 200, ok: true }']], say: 'Сервер нашёл файл и прислал ОТВЕТ: код статуса + тело-текст в формате JSON.', term: 'response · status code — ответ · код статуса' },
    { line: 3, msgs: [['req', 'GET /menu.json', 'запрос'], ['res', '200 OK · application/json\n[{"name":"Плов","price":350}, …]', 'ответ']], vars: [['res', 'Response { status: 200, ok: true }']], logs: ['200 true'], say: '`res.ok` — true, если статус 200–299. Тело ещё не прочитано!' },
    { line: 5, msgs: [['req', 'GET /menu.json', 'запрос'], ['res', '200 OK · application/json\n[{"name":"Плов","price":350}, …]', 'ответ']], vars: [['res', 'Response { status: 200, ok: true }'], ['data', '[{ name: "Плов", price: 350 }, …]']], logs: ['200 true'], say: '`res.json()` — второй await: читает тело и превращает JSON-текст в массив объектов.', term: 'parse — разобрать' },
    { line: 6, msgs: [['req', 'GET /menu.json', 'запрос'], ['res', '200 OK · application/json\n[{"name":"Плов","price":350}, …]', 'ответ']], vars: [['res', 'Response { status: 200, ok: true }'], ['data', '[{ name: "Плов", price: 350 }, …]']], logs: ['200 true', 'Плов'], say: 'Дальше — обычный массив объектов: map, filter, find из уроков 12–13.' },
    { line: 2, msgs: [['req', 'GET /prices.json', 'запрос'], ['err', '404 Not Found', 'нет файла']], vars: [['res', 'Response { status: 404, ok: false }']], say: 'А если файла нет? fetch НЕ падает — вернёт ответ со статусом 404 и `ok: false`. Проверяем сами.', term: '404 Not Found — не найдено' },
  ];

  window.LESSON = {
    track: 'js', n: 23, title: 'fetch, API и JSON',
    methods: ['fetch', 'JSON.parse', 'JSON.stringify', 'res.json', 'res.ok'],
    materials: {
      joint: { title: 'Вместе: меню кафе с сервера', files: ['script.js', 'menu.json', 'cafe.json', 'index.html'] },
      solo: { title: 'Самостоятельно: прогноз погоды', files: ['script.js', 'weather.json', 'index.html'] },
      homework: { title: 'Домашнее задание: каталог с сервера', files: ['script.js', 'products.json', 'categories.json', 'index.html'] },
    },
    platform: {
      homework: `«Каталог с сервера»

Загружаем каталог магазина из JSON-файлов, как с настоящего сервера: своя функция getJSON с проверкой ответа, фильтры и подсчёты, параллельная загрузка через Promise.all и обработка ошибки 404.

Как делать:
1. Скачайте homework.zip и распакуйте.
2. Откройте папку в VS Code. Запуск — только через Live Server: правый клик по index.html → Open with Live Server. Консоль: F12 → Console.
3. В script.js только задание в комментариях. Код пишите под каждым шагом. JSON-файлы не меняйте — это «сервер».
4. После каждого шага: Ctrl+S → обновить → сверьте вывод с «Проверкой».

Что нужно сделать (10 шагов):
• JSON.stringify и JSON.parse;
• функция getJSON: fetch → проверка res.ok → res.json();
• фильтры и подсчёты по загруженным данным;
• Promise.all — два файла сразу;
• try / catch / finally — ошибка 404.

В конце файла письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Данные<br><span>с сервера</span>',
      sub: 'fetch отправляет запрос, сервер отвечает JSON-текстом, мы превращаем его в объекты. Так работает любая лента, каталог и прогноз погоды.',
      pills: ['клиент ↔ сервер', 'API', 'JSON', 'fetch', 'await res.json()', 'res.ok', '404'],
      console: [['await fetch("menu.json")', 'Response', 'object'], ['res.status', '200', 'number'], ['await res.json()', '[{…}, {…}]', 'array'], ['JSON.stringify({ a: 1 })', '\'{"a":1}\'', 'string']],
      input: 'const data = await res.json();',
      caption: 'сеть',
    },
    end: {
      h1: 'Запрос — ответ —<br><em>данные на странице.</em>',
      p: 'fetch возвращает Promise с ответом сервера. Проверяем res.ok, читаем тело через await res.json() и дальше работаем как с обычным массивом. Ошибки сети и 404 ловим через try/catch.',
      tags: ['await fetch(url)', 'res.ok · res.status', 'await res.json()', 'JSON.parse(text)', 'JSON.stringify(obj)', 'try / catch'],
      next: 'итоговый проект: состояние, интерфейс и localStorage — приложение, которое помнит данные.',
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

    lab: {
      main: {
        var: 'value',
        picks: [['{ name: "Чай", price: 60 }', { name: 'Чай', price: 60 }], ['["Пн", "Вт"]', ['Пн', 'Вт']], ['"привет"', 'привет'], ['42', 42], ['{ ok: true, tags: [] }', { ok: true, tags: [] }]],
        rows: [
          ['JSON.stringify(value)', (v) => ["'" + JSON.stringify(v) + "'", 'string', 'объект → текст']],
          ['typeof JSON.stringify(value)', () => ['"string"', 'string', 'всегда строка']],
          ['JSON.parse(JSON.stringify(value))', (v) => [lit(JSON.parse(JSON.stringify(v))), Array.isArray(v) ? 'array' : typeof v, 'текст → снова значение']],
        ],
      },
    },

    guess: {
      main: {
        prompt: 'что вернёт?', cols: 4,
        items: [['JSON.stringify({ a: 1 })', '\'{"a":1}\'', 'string'], ['JSON.parse("[1, 2]").length', '2', 'number'], ['JSON.parse("{ a: 1 }")', 'SyntaxError — ключ без кавычек', 'error'], ['fetch("menu.json")', 'Promise', 'object'],
          ['res.status при отсутствии файла', '404', 'number'], ['res.ok при 404', 'false', 'boolean'], ['typeof await res.json()', '"object"', 'string'], ['fetch на file://', 'ошибка CORS', 'error']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 1, notes: 'Урок 23. До сих пор данные были в коде. В жизни они приходят с сервера. Сегодня fetch + JSON — и всё, что мы делали с массивами объектов, теперь с «настоящими» данными. Нужен Live Server. План: 5 — разминка, 35 — теория, 30 — вместе, 15 — сами, 5 — шпаргалка.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>await</em>', lead: 'Прошлый урок.', minutes: 2,
        code: 'async function load() {\n  return "данные";\n}\nconst r = load();\nconsole.log(typeof r);', question: 'Что выведется?', choices: ['"string"', '"object"', '"undefined"', '"function"'], correct: 1,
        explain: 'async-функция всегда возвращает Promise — это объект. Чтобы получить «данные», нужен await. fetch — тоже Promise.', notes: '' },
      { type: 'theory', tag: 'клиент-сервер', section: 'API', title: 'Клиент, сервер <em>и API</em>', lead: 'Браузер просит — сервер отвечает.', minutes: 3,
        code: '// клиент (браузер)          сервер\n//   GET /api/products   →\n//                       ←  200 OK\n//                          [{"id":1,"title":"Uno"}, …]\n\n// адреса бывают:\nfetch("menu.json");                              // файл рядом\nfetch("https://jsonplaceholder.typicode.com/users"); // чужой API',
        items: [['Клиент', 'Тот, кто просит: браузер, приложение в телефоне.', 'client — клиент'], ['Сервер', 'Тот, кто хранит данные и отвечает на запросы.', 'server — сервер'], ['API', 'Набор адресов, по которым сервер отдаёт данные. «Меню» для программ.', 'API — программный интерфейс']],
        links: [['JSONPlaceholder — учебный API', 'https://jsonplaceholder.typicode.com/']],
        notes: 'Аналогия: официант (fetch) несёт заказ на кухню (сервер) и возвращается с блюдом (JSON). Меню ресторана — это API.' },
      { type: 'theory', tag: 'JSON', section: 'JSON', title: 'JSON — <em>текст</em> с данными', lead: 'Формат, в котором данные путешествуют по сети.', minutes: 3,
        code: '// menu.json\n[\n  { "id": 1, "name": "Плов", "price": 350, "hot": true },\n  { "id": 2, "name": "Чай", "price": 60, "hot": false }\n]\n\nJSON.stringify({ name: "Чай" })   // \'{"name":"Чай"}\' — в текст\nJSON.parse(\'{"name":"Чай"}\')     // { name: "Чай" } — из текста',
        items: [['Почти как объект', 'Но ключи — ТОЛЬКО в двойных кавычках. Нет функций, undefined и комментариев.', 'JSON — JavaScript Object Notation'], ['stringify', 'Объект → строка. Чтобы отправить или сохранить.', 'serialize — сериализация'], ['parse', 'Строка → объект. Чтобы работать с данными.', 'parse — разбор']],
        notes: 'Покажите любой .json из папки — это просто текст. Хвостовая запятая в JSON запрещена — частая ошибка.' },
      { type: 'lab', tag: 'лаборатория', section: 'JSON', title: 'Лаборатория <em>JSON</em>', lead: 'Выберите значение — в текст и обратно.', minutes: 2, notes: 'Обратите внимание: результат stringify всегда в кавычках — это строка.' },
      { type: 'theory', tag: 'fetch', section: 'fetch', title: 'fetch — <em>запрос</em> на сервер', lead: 'Два await: сначала ответ, потом тело.', minutes: 4,
        code: 'async function loadMenu() {\n  const res = await fetch("menu.json");   // 1. ответ\n  console.log(res.status);                 // 200\n\n  const data = await res.json();           // 2. тело → массив\n  console.log(data.length);                // 4\n\n  const hot = data.filter((d) => d.hot);   // урок 12!\n}\n\nloadMenu();',
        items: [['fetch(url)', 'Отправляет запрос и возвращает Promise с ответом (Response).', 'fetch — запрос'], ['res.json()', 'Тоже Promise: читает тело и делает parse.', 'response body — тело ответа'], ['Дальше — массив', 'map, filter, find, reduce — всё как раньше.', 'data — данные']],
        notes: 'Почему два await? Ответ приходит частями: сначала заголовки и статус, потом тело.' },
      { type: 'http', tag: 'запрос', section: 'fetch', title: 'Запрос и ответ — <em>по шагам</em>', lead: 'Что происходит между браузером и сервером.', minutes: 4, steps: HTTP.length, notes: 'Покажите то же самое вживую: DevTools → Network → menu.json → Status, Response.' },
      { type: 'theory', tag: 'ошибки', section: 'Ошибки', title: 'Когда что-то <em>пошло не так</em>', lead: 'Два вида проблем — и обе ловим.', minutes: 3,
        code: 'async function getJSON(url) {\n  const res = await fetch(url);\n  if (!res.ok) {\n    throw new Error("HTTP " + res.status);\n  }\n  return res.json();\n}\n\ntry {\n  const posts = await getJSON("posts.json");\n} catch (err) {\n  console.log("Ошибка загрузки: " + err.message);\n} finally {\n  console.log("Спиннер скрыт");\n}',
        items: [['Нет файла / ошибка сервера', 'fetch НЕ падает: статус 404 или 500, `res.ok === false`. Бросаем ошибку сами.', 'HTTP status — код ответа'], ['Нет сети', 'fetch падает сам (TypeError: Failed to fetch).', 'network error — ошибка сети'], ['getJSON', 'Свой помощник: fetch + проверка + json. Пишем один раз.', 'helper — помощник']],
        notes: 'Коды: 200 — ок, 201 — создано, 400 — плохой запрос, 401 — не вошёл, 404 — нет, 500 — сервер упал.' },
      { type: 'cards', tag: 'коды', section: 'Ошибки', title: 'Коды <em>ответа</em>', lead: 'Первая цифра говорит главное.', minutes: 2,
        cards: [
          ['2xx', 'успех', '200 OK · 201 Created', 'Всё хорошо, данные пришли или созданы.', '`res.ok === true`', '#2caf8b'],
          ['3xx', 'перенаправление', '301 · 304', 'Ищи по другому адресу / не изменилось.', 'браузер решает сам', '#1f9fd0'],
          ['4xx', 'ошибка клиента', '400 · 401 · 404', 'Неверный запрос, не вошли, нет такого.', '`res.ok === false`', '#e0892c'],
          ['5xx', 'ошибка сервера', '500 · 503', 'Сервер сломался или перегружен.', '`res.ok === false`', '#d0569a'],
        ] },
      { type: 'theory', tag: 'Promise.all', section: 'Несколько запросов', title: 'Два запроса <em>сразу</em>', lead: 'Promise.all из прошлого урока — с fetch.', minutes: 2,
        code: 'const [products, categories] = await Promise.all([\n  getJSON("products.json"),\n  getJSON("categories.json"),\n]);\n\nconst report = categories.map((c) =>\n  c + ": " + products.filter((p) => p.category === c).length\n);',
        items: [['Параллельно', 'Оба запроса уходят одновременно — быстрее.', 'parallel requests'], ['Распаковка', '`const [a, b] = await Promise.all(…)` — урок 20.', 'destructuring'], ['Один упал — все', 'Если один файл 404 — catch получит ошибку.', 'fail-fast']],
        notes: 'Так грузят страницу профиля: пользователь + его посты + друзья.' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Что <em>вернёт</em>?', lead: 'Ученик отвечает — кликните по карточке.', minutes: 4, notes: 'Главное: 404 не бросает ошибку сам.' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала группа объясняет причину. Потом откройте исправление.', minutes: 4, notes: 'Требуйте называть причину словами.' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>меню кафе с сервера</em>', lead: 'JSON-файлы — наш «сервер». Запуск через Live Server.', minutes: 30, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>прогноз погоды</em>', lead: 'weather.json → город, дни, самый тёплый день.', minutes: 15, notes: 'Спрашивайте: «где тут нужен второй await?»' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: каталог с сервера. Напомните: Live Server и не менять JSON-файлы.' },
    ],

    bugs: [
      { title: 'Длина — undefined', problem: 'Хотели узнать, сколько блюд в меню, а вывелось undefined.', ask: 'Что вернул res.json() без await?', task: 'Сколько блюд в меню.', got: 'undefined.', bad: 'const res = await fetch("menu.json");\nconst data = res.json();\nconsole.log(data.length);\n// undefined', good: 'const data = await res.json();', why: '`res.json()` тоже возвращает Promise. Без await в data — обещание, а не массив.' },
      { title: 'json — ошибка', problem: 'Хотели загрузить меню, а получили TypeError: res.json is not a function.', ask: 'Что лежит в res без await?', task: 'Загрузить меню.', got: 'TypeError: res.json is not a function.', bad: 'const res = fetch("menu.json");\nres.json();\n// TypeError: res.json is not a function', good: 'const res = await fetch("menu.json");', why: 'fetch возвращает Promise, у него нет метода json.' },
      { title: 'Непонятная ошибка', problem: 'Хотели загрузить цены и сообщить, если файла нет, а получили «Unexpected token \'<\'».', ask: 'Что прислал сервер на 404 и что проверить сначала?', task: 'Загрузить цены; если файла нет — сказать об этом.', got: 'SyntaxError: Unexpected token \'<\'.', bad: 'const res = await fetch("prices.json");\nconst data = await res.json();\n// SyntaxError: Unexpected token \'<\'', good: 'if (!res.ok) throw new Error("HTTP " + res.status);', why: 'На 404 сервер прислал HTML-страницу ошибки, а не JSON. Сначала проверяем `res.ok`.' },
      { title: 'JSON не читается', problem: 'Хотели загрузить меню из файла, а res.json() упал с SyntaxError.', ask: 'Что не так с JSON в файле?', task: 'Загрузить меню из файла.', got: 'SyntaxError в res.json().', bad: '// menu.json\n[{ name: "Чай", price: 60, }]\n// SyntaxError в res.json()', good: '[{ "name": "Чай", "price": 60 }]', why: 'В JSON ключи — только в двойных кавычках, и нет запятой в конце.' },
      { title: 'Загрузка не работает', problem: 'Хотели загрузить меню из файла, а браузер пишет «Failed to fetch / CORS».', ask: 'Как нужно открывать страницу?', task: 'Загрузить меню из файла.', got: 'Failed to fetch / CORS.', bad: 'file:///…/index.html\n// Failed to fetch / CORS', good: 'Open with Live Server', why: 'Браузер не даёт fetch читать файлы с диска. Нужен http-сервер.' },
      { title: 'Меню — ошибка', problem: 'Хотели вывести, сколько блюд пришло, а получили TypeError: undefined.', ask: 'Когда выполнилась строка с menu.length?', task: 'Вывести, сколько блюд пришло.', got: 'TypeError: undefined.', bad: 'let menu;\nloadMenu();          // внутри menu = data\nconsole.log(menu.length);\n// TypeError: undefined', good: 'async function main() {\n  const menu = await loadMenu();\n  console.log(menu.length);\n}', why: 'Строка ниже выполнилась раньше, чем пришёл ответ. Работаем с данными после await.' },
    ],

    practice: {
      joint: {
        title: 'Меню кафе с сервера', files: 'index.html · script.js · menu.json · cafe.json',
        tasks: [
          ['В текст', 'JSON.stringify', 'НОВОЕ'],
          ['Из текста', 'JSON.parse', 'НОВОЕ'],
          ['Запрос', 'await fetch → status', 'НОВОЕ'],
          ['Кафе', 'await res.json()', 'НОВОЕ'],
          ['Меню', 'fetch + json', 'массив'],
          ['Названия', 'map + join', 'урок 12'],
          ['Напитки', 'filter + map', 'урок 12'],
          ['Нет файла', 'res.ok + try/catch', 'НОВОЕ: 404'],
        ],
      },
      solo: {
        title: 'Прогноз погоды', files: 'index.html · script.js · weather.json',
        tasks: [
          ['В текст', 'stringify', 'массив'],
          ['Тип', 'parse', 'число'],
          ['Ответ', 'res.ok', 'проверка'],
          ['Город', 'res.json()', 'объект'],
          ['Дни', 'map + join', 'массив'],
          ['Максимум', 'Math.max(...)', 'урок 20'],
          ['Тёплые', 'filter', 'отбор'],
          ['Нет прогноза', '404', 'ошибка'],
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
      ['Клиент и сервер', 'API', ['Клиент шлёт запрос, сервер отвечает.', 'API — адреса, по которым сервер отдаёт данные.', 'Данные ходят в формате JSON.']],
      ['JSON', 'формат', ['Ключи — в двойных кавычках.', 'Нет функций, undefined, комментариев.', 'Хвостовая запятая запрещена.']],
      ['stringify / parse', 'преобразование', ['`JSON.stringify(obj)` — объект → строка.', '`JSON.parse(text)` — строка → объект.', 'Так же сохраняют в localStorage.']],
      ['fetch', 'запрос', ['`const res = await fetch(url)`.', '`res.status`, `res.ok`.', '`const data = await res.json()`.']],
      ['Ошибки', 'errors', ['404/500 — fetch не падает, `res.ok` false.', 'Проверяем и `throw new Error(…)`.', 'Нет сети — fetch падает сам.']],
      ['getJSON', 'helper', ['fetch + проверка ok + json в одной функции.', '`Promise.all` — несколько запросов сразу.', 'try / catch / finally вокруг.']],
    ],
    exceptions: [
      'Два await: `await fetch(…)` и `await res.json()`.',
      'fetch НЕ бросает ошибку на 404 и 500 — проверяйте `res.ok`.',
      'Через file:// fetch не работает — нужен Live Server.',
      'В JSON ключи — только в двойных кавычках.',
      'Хвостовая запятая в JSON — SyntaxError.',
      '`JSON.parse` невалидного текста — SyntaxError.',
      '«Unexpected token <» — пришёл HTML вместо JSON (часто это 404).',
      'Данные доступны только после await — не снаружи функции.',
      '`JSON.stringify` теряет функции и undefined.',
      'Promise.all падает, если упал хоть один запрос.',
    ],
  };
})();
