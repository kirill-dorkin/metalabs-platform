/* JavaScript #23. fetch, API и JSON. Стандарт 2 (как js/22): цели, пример из жизни, «Как думаете», пропуски с проверкой. */
(() => {
  // Без кода, один экран: кафе (официант и кухня) и сайт (fetch и сервер) — устроены одинаково
  const LIFE = [
    [['🧑', 'Вы', 'заказываете: «плов, пожалуйста»'], ['🏃', 'Официант', 'уносит заказ на кухню'], ['👨‍🍳', 'Кухня', 'готовит — или «плова нет»'], ['🍽', 'На столе', 'блюдо — или «извините, нет»']],
    [['🖥', 'Браузер', 'fetch("menu.json")'], ['🌐', 'Запрос', 'уходит на сервер по адресу'], ['🗄', 'Сервер', 'находит файл — или 404'], ['📦', 'Ответ', 'JSON-текст → массив — или ok: false']],
  ];
  const LIFE_CSS = '<style>.cf-cols{flex:1;min-height:0;display:grid;grid-template-columns:1fr 1fr;gap:24px}'
    + '.cf-col{--c:var(--warn);display:flex;flex-direction:column;gap:12px;border-radius:22px;border:2.5px solid var(--c);background:color-mix(in srgb,var(--c) 7%,var(--surface));padding:18px 24px}.cf-col.site{--c:var(--good)}.cf-col h3{margin:0 0 4px;font-size:32px}'
    + '.cf-row{display:flex;align-items:center;gap:16px;padding:10px 14px;border-radius:14px;background:var(--surface);border:2px solid var(--line)}.cf-row i{font-style:normal;font-size:38px;width:48px;text-align:center}.cf-row b{display:block;font-size:27px}.cf-row span{font-size:23px;color:var(--muted)}.cf-row code{font:700 23px var(--mono,monospace);color:var(--text)}'
    + '.cf-arrow{text-align:center;color:var(--c);font-size:24px;line-height:.6}</style>';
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
    track: 'js', n: 23, title: 'fetch, API и JSON', standard: 2,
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
3. В script.js 10 шагов, JSON-файлы не меняйте — это «сервер». В каждом шаге:
   «Что:» — что сделать;
   «Проверка:» — что должно появиться в консоли.
   В шагах 1–2 есть «Как:» — заготовка, вместо ___ впишите своё.
   В шагах 3–10 заготовки нет — пишете сами.
4. После каждого шага: Ctrl+S → обновить → сверьте вывод с «Проверкой».

Что нужно сделать (10 шагов):
• JSON.stringify и JSON.parse;
• функция getJSON: fetch → проверка res.ok → res.json();
• фильтры и подсчёты по загруженным данным;
• Promise.all — два файла сразу;
• try / catch / finally — ошибка 404.

В конце файла письменно ответьте на 3 вопроса и сделайте «Своё задание».
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Данные<br><span>с сервера</span>',
      sub: 'До сих пор данные лежали прямо в коде. В жизни их присылает сервер: лента, каталог, прогноз погоды. Сегодня — как их попросить и получить.',
      goals: [
        ['Превратить объект в текст и обратно', 'json', "`JSON.stringify` делает текст из объекта, `JSON.parse` наоборот"],
        ['Загрузить данные с сервера', 'fetch', "Два `await`: ответ `fetch`, потом тело `res.json()`"],
        ['Сообщить пользователю, что данных нет', 'errors', "Если `res.ok` ложно, бросаем ошибку и ловим в `catch`"],
        ['Загрузить два файла одновременно', 'all', "`Promise.all` ждёт оба запроса сразу, ответы в том же порядке"],
      ],
    },
    end: {
      next: 'итоговый проект: состояние, интерфейс и localStorage — приложение, которое помнит данные.',
    },

    views: {
      // Без кода: кафе и сайт рядом — просьба, ожидание, ответ (или «нет»)
      life(s, st, h) {
        const col = (k, cls, title) => '<div class="cf-col ' + cls + '"><h3>' + title + '</h3>' + LIFE[k].map(([i, b, t], j) => (j ? '<div class="cf-arrow">↓</div>' : '') + '<div class="cf-row"><i>' + i + '</i><div><b>' + b + '</b>' + (/[()]/.test(t) ? '<code>' + h.esc(t) + '</code>' : '<span>' + h.esc(t) + '</span>') + '</div></div>').join('') + '</div>';
        return LIFE_CSS + '<div class="cf-cols">' + col(0, 'cafe', 'В кафе') + col(1, 'site', 'На сайте') + '</div><div class="mem-step">' + h.rich('`fetch` — как официант: уносит запрос и возвращается с ответом, а страница тем временем работает (урок 22). Если «блюда нет» — сервер отвечает 404. Заметить это — наша работа: `res.ok`.') + h.term('client · server — клиент · сервер') + '</div>';
      },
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
      // угадываем ДО объяснения: у каждой карточки свой вопрос и «почему»; код — не длиннее 4 строк
      json: {
        prompt: 'что получится?', cols: 2,
        items: [
          ['JSON.stringify({ name: "Чай" })', '\'{"name":"Чай"}\'', 'string', 'Что получится?', '`stringify` превращает объект в ТЕКСТ: ключи в двойных кавычках, всё одной строкой.'],
          ['typeof JSON.stringify([1, 2])', '"string"', 'string', 'Какой тип?', 'Результат `stringify` — всегда строка, даже если внутри массив.'],
          ['JSON.parse(\'{"price":60}\').price', '60', 'number', 'Что получится?', '`parse` делает из текста снова объект — у него можно взять `.price`.'],
          ['JSON.parse("{ price: 60 }")', 'SyntaxError', 'error', 'Что будет?', 'В JSON ключи — только в двойных кавычках. `{ price: 60 }` — запись JavaScript, а не JSON.'],
        ],
      },
      fetch: {
        prompt: 'что выведется?', cols: 2,
        items: [
          ['const p = fetch("menu.json");\nconsole.log(p);', 'Promise', 'object', 'Что выведется сразу?', '`fetch` не ждёт ответа: сразу отдаёт обещание (урок 22). Ответ будет потом.'],
          ['const res = await fetch("menu.json");\nconsole.log(res.status);', '200', 'number', 'Файл есть. Что выведется?', '200 — код «всё хорошо»: сервер нашёл файл и прислал его.'],
          ['const res = await fetch("menu.json");\nconst data = res.json();\nconsole.log(data.length);', 'undefined', 'undefined', 'Что выведется?', '`res.json()` — тоже обещание. Без второго `await` в `data` не массив, а Promise.'],
          ['const res = await fetch("menu.json");\nconst data = await res.json();\nconsole.log(data[0].name);', 'Плов', 'string', 'Первым в menu.json — Плов. Что выведется?', 'Два `await`: ответ, потом тело. Дальше — обычный массив объектов.'],
        ],
      },
      errors: {
        prompt: 'что будет?', cols: 2,
        items: [
          ['const res = await fetch("нет.json");\nconsole.log(res.status, res.ok);', '404 false', 'string', 'Файла нет. Что выведется?', '`fetch` НЕ падает на 404: отдаёт ответ со статусом 404 и `ok: false`.'],
          ['const res = await fetch("нет.json");\nconst data = await res.json();', 'SyntaxError', 'error', 'Что будет?', 'На 404 сервер прислал HTML-страницу «не найдено», а не JSON — `res.json()` не может её разобрать.'],
          ['try { throw new Error("HTTP 404"); }\ncatch (error) { console.log(error.message); }', 'HTTP 404', 'string', 'Что выведется?', '`throw` бросает ошибку, `catch` её ловит (урок 22). Так мы сами превращаем 404 в ошибку.'],
          ['if (!res.ok) {\n  throw new Error("HTTP " + res.status);\n}', 'не 200–299', 'string', 'Когда сработает throw?', '`res.ok` — true только для кодов 200–299. 404 и 500 — false, и мы бросаем ошибку.'],
        ],
      },
      all: {
        prompt: 'что будет?', cols: 2,
        items: [
          ['const [a, b] = await Promise.all([\n  getJSON("menu.json"),\n  getJSON("cafe.json"),\n]);', 'a — меню, b — кафе', 'string', 'Что попадёт в a и b?', 'Результаты — в том же порядке, что запросы. Распаковка `[a, b]` — урок 20.'],
          ['// menu.json грузится 1 с, cafe.json — 2 с\nawait Promise.all([\n  getJSON("menu.json"), getJSON("cafe.json"),\n]);', '≈ 2 с', 'number', 'Сколько ждать?', 'Оба запроса идут одновременно — ждём самый долгий, а не сумму.'],
          ['await Promise.all([\n  getJSON("menu.json"),\n  getJSON("нет.json"),\n]);', 'ошибка', 'error', 'Что будет?', 'Один запрос упал — `Promise.all` падает целиком. Ловим через `try / catch`.'],
          ['const menu = await getJSON("menu.json");\nconst cafe = await getJSON("cafe.json");', 'по очереди', 'string', 'Вместе или по очереди?', 'Два `await` подряд: второй запрос уходит только после первого. Вместе — `Promise.all`.'],
        ],
      },
    },

    slides: [
      { self: "Тема урока — данные с сервера: как их попросить, дождаться и превратить в обычные объекты.\n\nНа обложке — что вы сможете после урока. В конце вернётесь к этому списку и проверите себя.", type: 'cover', section: 'Начало', minutes: 1, notes: 'Спросите: «откуда в Instagram берётся лента? она же не написана в коде приложения». Сегодня — как данные приходят с сервера. Нужен Live Server — проверьте у всех заранее. Прочитайте 4 пункта «вы сможете».' },
      { self: "Разминка по уроку 22: функция с `async` всегда отдаёт обещание. Чтобы достать значение, нужен `await`.\n\nСегодня `fetch` — тоже обещание: ответ сервера будет потом.", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>await</em>', lead: 'Урок 22: что отдаёт функция с async?', minutes: 2,
        code: 'async function load() {\n  return "данные";\n}\nconst result = load();\nconsole.log(typeof result);', question: 'Что выведется?', choices: ['"string"', '"object"', '"undefined"', '"function"'], correct: 1,
        explain: 'Функция с `async` всегда отдаёт Promise — это объект. Чтобы получить «данные», нужен `await`. `fetch` — тоже Promise.', notes: 'Голосование с устройств (кнопка на слайде). 30–70% верных — минута обсудить с соседом и переголосовать.' },
      { self: "Разминка по уроку 12: `filter` отбирает элементы, `map` делает из каждого новое значение.\n\nСегодня так же будем разбирать меню, которое пришло с сервера.", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>filter и map</em>', lead: 'Урок 12 — пригодится для данных с сервера.', minutes: 2,
        code: 'const menu = [\n  { name: "Чай", price: 60 },\n  { name: "Плов", price: 350 },\n];\nconst cheap = menu.filter((d) => d.price < 100).map((d) => d.name);\nconsole.log(cheap);', question: 'Что выведется?', choices: ['["Чай"]', '["Чай", "Плов"]', '[60]', '[]'], correct: 0,
        explain: '`filter` оставил только Чай (60 меньше 100), `map` взял у него `name`. С данными с сервера — точно так же.', notes: 'Если много ошибок — напомните: filter возвращает объекты, map — то, что вернула стрелка.' },

      // ── без кода: откуда данные
      { self: "Прежде чем писать код — откуда вообще берутся данные. В кафе вы просите официанта, он уносит заказ на кухню и возвращается с блюдом — или говорит, что его нет.\n\nСайт устроен так же: браузер просит, сервер отвечает. Просьба называется запросом, `fetch` — тот, кто её несёт.", type: 'life', id: 'life', tag: 'без кода', section: 'Откуда данные', title: 'Откуда берутся <em>данные</em>?', lead: 'Кафе и сайт устроены одинаково: просьба, ожидание, ответ.', minutes: 3, notes: 'Без кода. Спросите: «а если плова нет — официант падает в обморок?» Нет, приходит и говорит. Так и сервер: 404 — не поломка, а ответ «нет такого». Заметить его — наша работа.' },

      // ── тема 1: JSON
      { self: "Это новая запись — её ещё не объясняли. Подумайте, что получится, и только потом откройте карточку — под ответом будет объяснение. Ошибиться не страшно: когда сначала думаешь сам, объяснение запоминается лучше.", type: 'guess', demo: 'json', tag: 'как думаете', section: 'JSON', title: 'Объект или <em>текст</em>?', lead: 'Новое: JSON.stringify и JSON.parse.', minutes: 2, notes: 'Главная — последняя карточка: { price: 60 } — не JSON, ключ без кавычек.' },
      { id: 'json', focus: [[7, 8], [2, 5], [8, 8]], self: "По сети и в файлах данные хранятся текстом. Формат этого текста — JSON. Он похож на объект JavaScript, но строже: ключи только в двойных кавычках, нет функций, `undefined`, комментариев и запятой в конце.\n\n`JSON.stringify(объект)` — сделать из объекта текст: чтобы отправить или сохранить. `JSON.parse(текст)` — сделать из текста объект: чтобы с ним работать.", type: 'theory', tag: 'тема 1 из 4', section: 'JSON', title: 'JSON — <em>текст с данными</em>', lead: 'Как бланк заказа: всё записано строго по правилам, чтобы понял любой.', minutes: 3,
        code: '// menu.json — файл на сервере\n[\n  { "id": 1, "name": "Плов", "price": 350 },\n  { "id": 2, "name": "Чай", "price": 60 }\n]\n\nJSON.stringify({ name: "Чай" });  // \'{"name":"Чай"}\' — в текст\nJSON.parse(\'{"name":"Чай"}\');    // { name: "Чай" } — из текста',
        items: [['Как читать', '`JSON.stringify(obj)` — «сделай из объекта текст», `JSON.parse(text)` — «сделай из текста объект».', 'JSON — JavaScript Object Notation'], ['Правила', 'Ключи — только в двойных кавычках. Нет функций, `undefined`, комментариев и запятой в конце.', 'valid JSON — правильный JSON'], ['Зачем parse', 'С сервера приходит текст. Чтобы взять `.price` или сделать `filter`, его разбирают.', 'parse — разбор']],
        notes: 'Покажите любой .json из папки практики — это просто текст. Хвостовая запятая в JSON запрещена — частая ошибка.' },
      { self: "Откройте VS Code и напишите сами. Слева данные — перепишите их в script.js. Справа: что сделать и заготовка, где вместо ___ впишите своё. Сверьте консоль с «Проверкой», только потом откройте решение.", type: 'try', tag: 'заполните пропуски', section: 'JSON', title: 'Заказ — <em>в текст и обратно</em>', lead: 'Какие два метода вписать вместо ___?', minutes: 2,
        code: 'const order = { name: "Чай", price: 60 };', task: 'Превратите `order` в JSON-текст и выведите. Потом из текста `{"name":"Кофе","price":250}` получите объект и выведите его цену.',
        how: 'const text = JSON.___(order);\nconsole.log(text);\nconst coffee = JSON.___(\'{"name":"Кофе","price":250}\');\nconsole.log(coffee.___);', answer: 'const text = JSON.stringify(order);\nconsole.log(text);\nconst coffee = JSON.parse(\'{"name":"Кофе","price":250}\');\nconsole.log(coffee.price);', expect: ['{"name":"Чай","price":60}', '250'],
        lines: [['JSON.stringify(order)', 'объект → текст: ключи в двойных кавычках.'], ['JSON.parse(…)', 'текст → объект: теперь есть `.price`.'], ['coffee.price', '250 — число, а не текст.']], notes: 'Спросите: «а что выведет typeof text?» → "string".' },

      // ── тема 2: fetch
      { self: "Новое: `fetch` — запрос на сервер. Подумайте, что выведется, и только потом откройте карточку.", type: 'guess', demo: 'fetch', tag: 'как думаете', section: 'fetch', title: 'Что пришло <em>с сервера</em>?', lead: 'Новое: fetch — запрос по адресу.', minutes: 2, notes: 'Третья карточка — главная ошибка урока: забыли второй await.' },
      { id: 'fetch', focus: [[2, 3], [5, 6], [8, 8]], self: "`fetch(адрес)` отправляет запрос и сразу отдаёт обещание. `await` дожидается ответа: в нём код (`res.status`, 200 — всё хорошо) и тело.\n\nТело читают вторым `await`: `await res.json()` — прочитать и сразу разобрать JSON. Дальше — обычный массив объектов: `map`, `filter`, `find`.\n\nВажно: `fetch` работает, только если страница открыта через Live Server. Двойной щелчок по `index.html` (адрес `file://`) — браузер не даст загрузить файл.", type: 'theory', tag: 'тема 2 из 4', section: 'fetch', title: 'fetch — <em>запрос на сервер</em>', lead: 'Как официант: унёс заказ на кухню и вернулся с блюдом.', minutes: 3,
        code: 'async function loadMenu() {\n  const res = await fetch("menu.json");   // 1. ответ\n  console.log(res.status);                 // 200\n\n  const data = await res.json();           // 2. тело → массив\n  console.log(data.length);                // 4\n\n  const hot = data.filter((d) => d.price > 100);  // урок 12\n}\n\nloadMenu();',
        items: [['Как читать', '`await fetch(url)` — «сходи по адресу и дождись ответа». В ответе — код и тело.', 'request · response — запрос · ответ'], ['Два await', '`await fetch` — ответ пришёл. `await res.json()` — тело прочитано и разобрано.', 'response body — тело ответа'], ['Дальше — массив', '`map`, `filter`, `find` — как в уроках 12–13.', 'data — данные']],
        notes: 'Почему два await? Ответ приходит частями: сначала код и заголовки, потом тело. Покажите вживую: F12 → Network → menu.json → Status и Response.' },
      { self: "Здесь видно, что происходит между браузером и сервером. Нажимайте «Дальше» и до нажатия угадывайте: что сейчас в `res` и что появится в консоли?\n\nПоследний шаг — файла нет: `fetch` не падает, а приносит ответ с кодом 404.", type: 'http', tag: 'по шагам', section: 'fetch', title: 'Между браузером <em>и сервером</em>', lead: 'Запрос уходит, ответ приходит — и ещё одно ожидание.', minutes: 3, steps: HTTP.length, notes: 'Покажите то же вживую: DevTools → Network → menu.json → Status, Response.' },
      { self: "Откройте VS Code и напишите сами. Файл `cafe.json` лежит в папке практики «Вместе» — запускайте через Live Server. Сверьте консоль с «Проверкой», потом откройте решение.", type: 'try', tag: 'заполните пропуски', section: 'fetch', title: 'Часы <em>работы кафе</em>', lead: 'Что вписать вместо ___, чтобы дождаться ответа и тела?', minutes: 2,
        code: '// cafe.json на сервере:\n// { "name": "Navat", "open": true, "hours": "10:00–23:00" }', task: 'Загрузите `cafe.json` и выведите название и часы работы.',
        how: 'async function main() {\n  const res = await ___("cafe.json");\n  const cafe = await res.___();\n  console.log(cafe.name, cafe.___);\n}\nmain();', answer: 'async function main() {\n  const res = await fetch("cafe.json");\n  const cafe = await res.json();\n  console.log(cafe.name, cafe.hours);\n}\nmain();', expect: ['Navat 10:00–23:00'],
        lines: [['await fetch("cafe.json")', 'дождались ответа сервера.'], ['await res.json()', 'дождались тела и разобрали JSON.'], ['cafe.hours', 'дальше — обычный объект.']], notes: 'Если «Failed to fetch» — страница открыта не через Live Server.' },
      { self: "Проверьте себя: `await` ставит на паузу только саму функцию. Какая строка появится раньше?", type: 'quiz', vote: true, tag: 'проверка', section: 'fetch', title: 'Кто <em>раньше</em>?', lead: 'Урок 22: пауза — только у функции с await.', minutes: 2,
        code: 'async function main() {\n  const res = await fetch("menu.json");\n  console.log("ответ пришёл");\n}\nmain();\nconsole.log("main вызвана");', question: 'В каком порядке?', choices: ['main вызвана, потом ответ пришёл', 'ответ пришёл, потом main вызвана', 'только «ответ пришёл»', 'ошибка'], correct: 0,
        explain: '`main` встала на паузу на `await fetch`, а обычный код пошёл дальше. Ответ сервера приходит позже.', notes: 'Голосование с устройств. Если разброс — вернитесь на «Между браузером и сервером».' },

      // ── тема 3: ошибки
      { self: "Новое: а если файла на сервере нет? Подумайте, что будет, и только потом откройте карточку.", type: 'guess', demo: 'errors', tag: 'как думаете', section: 'Ошибки', title: 'А если файла <em>нет</em>?', lead: 'Новое: res.ok и код ответа 404.', minutes: 2, notes: 'Первая карточка удивляет: fetch не падает на 404. Отсюда вся тема.' },
      { id: 'errors', focus: [[3, 5], [1, 7], [10, 15]], self: "Если файла нет, сервер отвечает кодом 404, а если сломался сам — 500. `fetch` при этом НЕ падает: он приносит ответ, у которого `res.ok` — `false`. Заметить это — наша работа: проверяем `res.ok` и бросаем ошибку сами.\n\nЧтобы не писать это каждый раз, делают помощник `getJSON`: запрос + проверка + `res.json()`.\n\n`try / catch` вокруг ловит и нашу ошибку, и пропавший интернет («Failed to fetch»).\n\nКоды ответа: 2xx — всё хорошо, 4xx — ошибка запроса (404 — нет такого), 5xx — ошибка сервера.", type: 'theory', tag: 'тема 3 из 4', section: 'Ошибки', title: 'res.ok — <em>проверить ответ</em>', lead: 'Как официант говорит «такого блюда нет» — и не падает в обморок.', minutes: 3,
        code: 'async function getJSON(url) {\n  const res = await fetch(url);\n  if (!res.ok) {\n    throw new Error("HTTP " + res.status);\n  }\n  return res.json();\n}\n\nasync function main() {\n  try {\n    const menu = await getJSON("menu.json");\n    console.log(menu.length);\n  } catch (error) {\n    console.log("Ошибка: " + error.message);\n  }\n}\nmain();',
        items: [['Как читать', '`if (!res.ok)` — «если код не 200–299» (404 — нет файла, 500 — сервер сломался), бросаем ошибку сами.', 'status code — код ответа'], ['getJSON', 'Свой помощник: запрос + проверка + `res.json()`. Пишем один раз — зовём везде.', 'helper — помощник'], ['try / catch', 'Ловит и нашу ошибку, и пропавший интернет («Failed to fetch»).', 'network error — ошибка сети']],
        notes: 'Коды: 200 — ок, 201 — создано, 400 — плохой запрос, 401 — не вошёл, 404 — нет, 500 — сервер упал.' },
      { self: "Откройте VS Code и напишите сами: файла `prices.json` в папке нет — сервер ответит 404. Сверьте консоль с «Проверкой», потом откройте решение.", type: 'try', tag: 'заполните пропуски', section: 'Ошибки', title: 'Цен нет — <em>скажем об этом</em>', lead: 'Что вписать, чтобы 404 стало понятной ошибкой?', minutes: 2,
        code: '// prices.json на сервере НЕТ — ответ 404', task: 'Допишите проверку в `getJSON`: если ответ не в порядке — ошибка с текстом «HTTP» и кодом. Ошибку выводит `catch`.',
        how: 'async function getJSON(url) {\n  const res = await fetch(url);\n  if (!res.___) throw new Error("HTTP " + res.___);\n  return res.json();\n}\ngetJSON("prices.json")\n  .catch((error) => console.log(error.message));', answer: 'async function getJSON(url) {\n  const res = await fetch(url);\n  if (!res.ok) throw new Error("HTTP " + res.status);\n  return res.json();\n}\ngetJSON("prices.json")\n  .catch((error) => console.log(error.message));', expect: ['HTTP 404'],
        lines: [['!res.ok', 'код не 200–299 — значит, что-то не так.'], ['res.status', '404 — «нет такого файла».'], ['.catch(…)', 'наша ошибка пойманная — понятный текст вместо красной.']], notes: 'Спросите: «а что было бы без проверки?» → res.json() упал бы с непонятным «Unexpected token <».' },
      { self: "Проверьте себя: `fetch` на несуществующий файл внутри `try`. Сработает ли `catch`?", type: 'quiz', vote: true, tag: 'проверка', section: 'Ошибки', title: 'Поймает <em>ли catch</em>?', lead: 'Файла нет, а res.ok никто не смотрит.', minutes: 2,
        code: 'async function main() {\n  try {\n    const res = await fetch("нет.json");\n    console.log("статус " + res.status);\n  } catch (error) {\n    console.log("поймали");\n  }\n}\nmain();', question: 'Что выведется?', choices: ['статус 404', 'поймали', 'оба', 'ничего'], correct: 0,
        explain: 'На 404 `fetch` не бросает ошибку — `catch` молчит. Поэтому проверяем `res.ok` и бросаем сами.', notes: 'Голосование с устройств. Это главная мысль темы — если много «поймали», вернитесь к теории.' },

      // ── тема 4: Promise.all
      { self: "Новое: несколько запросов сразу. Подумайте, что будет, и только потом откройте карточку.", type: 'guess', demo: 'all', tag: 'как думаете', section: 'Несколько запросов', title: 'Два запроса — <em>сразу или по очереди</em>?', lead: 'Promise.all из урока 22 — теперь с fetch.', minutes: 2, notes: 'getJSON — помощник с прошлой темы. Вторая карточка: ждём самый долгий, а не сумму.' },
      { id: 'all', focus: [[2, 5], [2, 2], [6, 9]], self: "Часто для страницы нужно несколько файлов: меню и данные кафе, товары и категории. Если писать два `await` подряд, второй запрос уйдёт только после первого.\n\n`Promise.all([…])` запускает все запросы сразу и ждёт, пока придут все. Результаты — массив в том же порядке; его удобно распаковать: `const [a, b] = …` (урок 20).\n\nЕсли хоть один запрос упал — падает весь `Promise.all`, ловим через `try / catch`.", type: 'theory', tag: 'тема 4 из 4', section: 'Несколько запросов', title: 'Promise.all — <em>два запроса сразу</em>', lead: 'Как заказать еду и напитки одновременно, а не ждать по очереди.', minutes: 2, lint: { allow: ['getJSON'] },
        code: 'async function main() {\n  const [products, categories] = await Promise.all([\n    getJSON("products.json"),\n    getJSON("categories.json"),\n  ]);\n  for (const c of categories) {\n    const count = products.filter((p) => p.category === c).length;\n    console.log(c + ": " + count);\n  }\n}\nmain();',
        items: [['Как читать', '`await Promise.all([a, b])` — «запусти оба запроса и дождись обоих». Результаты — в том же порядке.', 'parallel requests — параллельные запросы'], ['Распаковка', '`const [products, categories] = …` — урок 20.', 'destructuring — распаковка'], ['Дальше — данные', 'Пришли оба файла — считаем, фильтруем, выводим.', 'fail-fast — один упал — упали все']],
        notes: 'Так грузят страницу профиля: пользователь + его посты + друзья.' },
      { self: "Откройте VS Code и напишите сами: `getJSON` — с прошлой темы, файлы `menu.json` и `cafe.json` — в папке практики «Вместе». Сверьте консоль с «Проверкой», потом откройте решение.", type: 'try', tag: 'заполните пропуски', section: 'Несколько запросов', title: 'Кафе и меню — <em>одним ожиданием</em>', lead: 'Что вписать, чтобы оба файла грузились вместе?', minutes: 2, lint: { allow: ['getJSON'] },
        code: '// getJSON — с прошлой темы\n// menu.json — 4 блюда\n// cafe.json — { "name": "Navat", … }', task: 'Загрузите `menu.json` и `cafe.json` одновременно и выведите название кафе и сколько блюд в меню.',
        how: 'async function main() {\n  const [menu, cafe] = await Promise.___([\n    getJSON("menu.json"),\n    getJSON("___"),\n  ]);\n  console.log(cafe.name, menu.___);\n}\nmain();', answer: 'async function main() {\n  const [menu, cafe] = await Promise.all([\n    getJSON("menu.json"),\n    getJSON("cafe.json"),\n  ]);\n  console.log(cafe.name, menu.length);\n}\nmain();', expect: ['Navat 4'],
        lines: [['Promise.all([…])', 'оба запроса уходят сразу.'], ['const [menu, cafe]', 'результаты — в том же порядке, что запросы.'], ['menu.length', '4 блюда.']], notes: 'Спросите: «а если поменять местами getJSON внутри?» → поменяются и menu с cafe.' },

      { id: 'debug', self: "Шесть типичных ошибок с запросами. В каждой: что хотели сделать, что получилось и вопрос к вам. Ответьте на вопрос до того, как откроете исправление, — так ошибка запомнится.", type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала причина — словами. Потом исправление.', minutes: 3, notes: 'Требуйте называть причину словами.' },
      { self: "В классе этот код пишет преподаватель на экране, а группа подсказывает. Сделайте его сами.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. Запуск — только через Live Server: правый клик по `index.html` → Open with Live Server. Консоль: F12 → Console. JSON-файлы не меняйте — это «сервер». «Как:» — заготовка: вместо ___ впишите своё.\n\nПосле каждого шага: Ctrl+S → обновить страницу → сравните вывод в консоли со строкой «Проверка».", type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Меню кафе <em>с сервера</em>', lead: 'Пишет преподаватель, вы подсказываете: где await и что выведется.', minutes: 24, notes: 'Пишете вы, группа подсказывает. Перед каждым шагом: «нужен ли тут await?» и «что выведется?». Сценарий — teacher/JOINT-GUIDE.md.' },
      { self: "Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены — нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока — так преподаватель увидит, что тема закрыта. Дальше — самостоятельная работа и домашнее задание.", type: 'end', section: 'Итог', minutes: 3, notes: 'Пусть каждый про себя ответит на 4 пункта. Потом тест урока. Дальше — самостоятельная до конца урока. Домашка: каталог с сервера — Live Server и не менять JSON-файлы.' },
      { self: "Весь урок на одном экране. Если какая-то строка непонятна — вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).", type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>', lead: 'Сфотографируйте или скачайте — она есть в архиве.', minutes: 1, notes: 'Не читайте — покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: "Самостоятельная практика: прогноз погоды из `weather.json`. Перед каждым шагом спросите себя: где тут нужен второй `await` и что делать, если файла нет?\n\nПодсказка «Как:» есть только в первом шаге — дальше пишите сами. Запуск — Live Server.", type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Прогноз <em>погоды</em>', lead: 'weather.json → город, дни, самый тёплый день.', minutes: 17, notes: 'Спрашивайте: «где тут нужен второй await?» Не успели — доделывают дома.' },
    ],

    bugs: [
      { title: 'Длина — undefined', problem: 'Хотели узнать, сколько блюд в меню, а вывелось undefined.', ask: 'Что вернул res.json() без await?', task: 'Сколько блюд в меню.', got: 'undefined.', bad: 'const res = await fetch("menu.json");\nconst data = res.json();\nconsole.log(data.length);\n// undefined', good: 'const res = await fetch("menu.json");\nconst data = await res.json();\nconsole.log(data.length);', why: '`res.json()` тоже возвращает Promise. Без await в data — обещание, а не массив.' },
      { title: 'json — ошибка', problem: 'Хотели загрузить меню, а получили TypeError: res.json is not a function.', ask: 'Что лежит в res без await?', task: 'Загрузить меню.', got: 'TypeError: res.json is not a function.', bad: 'const res = fetch("menu.json");\nres.json();\n// TypeError: res.json is not a function', good: 'const res = await fetch("menu.json");', why: 'fetch возвращает Promise, у него нет метода json.' },
      { title: 'Непонятная ошибка', problem: 'Хотели загрузить цены и сообщить, если файла нет, а получили «Unexpected token \'<\'».', ask: 'Что прислал сервер на 404 и что проверить сначала?', task: 'Загрузить цены; если файла нет — сказать об этом.', got: 'SyntaxError: Unexpected token \'<\'.', bad: 'const res = await fetch("prices.json");\nconst data = await res.json();\n// SyntaxError: Unexpected token \'<\'', good: 'const res = await fetch("prices.json");\nif (!res.ok) throw new Error("HTTP " + res.status);\nconst data = await res.json();', why: 'На 404 сервер прислал HTML-страницу ошибки, а не JSON. Сначала проверяем `res.ok`.' },
      { title: 'JSON не читается', problem: 'Хотели загрузить меню из файла, а res.json() упал с SyntaxError.', ask: 'Что не так с JSON в файле?', task: 'Загрузить меню из файла.', got: 'SyntaxError в res.json().', bad: '// menu.json\n[{ name: "Чай", price: 60, }]\n// SyntaxError в res.json()', good: '[{ "name": "Чай", "price": 60 }]', why: 'В JSON ключи — только в двойных кавычках, и нет запятой в конце.' },
      { title: 'Загрузка не работает', problem: 'Хотели загрузить меню из файла, а браузер пишет «Failed to fetch / CORS».', ask: 'Как нужно открывать страницу?', task: 'Загрузить меню из файла.', got: 'Failed to fetch / CORS.', bad: '// в адресе браузера: file:///Users/…/index.html\nconst res = await fetch("menu.json");\n// TypeError: Failed to fetch', good: '// правый клик по index.html → Open with Live Server\n// в адресе браузера: http://127.0.0.1:5500/index.html\nconst res = await fetch("menu.json");', why: 'Браузер не даёт fetch читать файлы с диска. Нужен http-сервер.' },
      { title: 'Меню — ошибка', problem: 'Хотели вывести, сколько блюд пришло, а получили TypeError: undefined.', ask: 'Когда выполнилась строка с menu.length?', task: 'Вывести, сколько блюд пришло.', got: 'TypeError: undefined.', bad: 'let menu;\nasync function loadMenu() {\n  const res = await fetch("menu.json");\n  menu = await res.json();\n}\nloadMenu();\nconsole.log(menu.length);\n// TypeError: undefined', good: 'async function loadMenu() {\n  const res = await fetch("menu.json");\n  return res.json();\n}\nasync function main() {\n  const menu = await loadMenu();\n  console.log(menu.length);\n}\nmain();', why: 'Строка ниже выполнилась раньше, чем пришёл ответ. Работаем с данными после await.' },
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
