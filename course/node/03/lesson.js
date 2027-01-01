/* Node.js #3. Express: маршруты и REST API
   Переделан 27.11 по образцу TypeScript #1 (docs/STANDARD.md §2.6.0). 23.12 доработан для новичков: пять тем с настоящим кодом
   (маршрут, данные запроса, код статуса, REST, Router), каждая строится от сервера Node #2; «без кода» заново: записка из Node #2,
   табло маршрутов сверху вниз, строка «всё другое» с 404 и маршрут в коде (рисунок совпадает с фразой). Практика прежняя.
   01.01: вместо «Печатаем код» проект урока «API любимых фильмов», домашнее задание по ступени 3 (docs/PRACTICE.md). */
(() => {
  const CODE = 'const app = express();\napp.use(express.json());\napp.get("/", (req, res) => res.send("Привет!"));\napp.get("/menu", (req, res) => res.json(menu));\napp.get("/menu/:id", (req, res) => { …req.params.id… });\napp.post("/menu", (req, res) => { …req.body… });\napp.patch("/menu/:id", (req, res) => { … });\napp.delete("/menu/:id", (req, res) => { … });\napp.use((req, res) => res.status(404).json({ error: "Не найдено" }));';
  const ROUTES = ['use · json()', 'GET /', 'GET /menu', 'GET /menu/:id', 'POST /menu', 'PATCH /menu/:id', 'DELETE /menu/:id', 'use · 404'];
  // marks: для каждой строки маршрутов: '' (не дошли), 'pass' (не подошёл или пропустил дальше), 'hit' (обработал)
  const R = [
    { req: 'GET /menu', marks: ['pass', 'pass', 'hit', '', '', '', '', ''], line: [2, 4], info: [['req.query', '{}']], res: '200 · [3 напитка]', ok: true,
      say: 'Express сверяет запрос с маршрутами сверху вниз. express.json() пропустил дальше: у GET нет тела. «GET /» не подошёл, «GET /menu» подошёл и ответил.', term: 'routing — маршрутизация' },
    { req: 'GET /menu/2', marks: ['pass', 'pass', 'pass', 'hit', '', '', '', ''], line: [5], info: [['req.params', '{ id: "2" }']], res: '200 · { title: "Раф" }', ok: true,
      say: '«:id» это переменная часть пути. Express кладёт её в req.params строкой, поэтому в коде Number(req.params.id).', term: 'route params — параметры пути' },
    { req: 'GET /menu?max=250', marks: ['pass', 'pass', 'hit', '', '', '', '', ''], line: [4], info: [['req.query', '{ max: "250" }']], res: '200 · [2 напитка]', ok: true,
      say: 'Строка после ? не влияет на выбор маршрута: это всё ещё /menu. Её части лежат в req.query, тоже строками.', term: 'query string — строка запроса' },
    { req: 'POST /menu\n{"title":"Флэт уайт","price":260}', marks: ['pass', 'pass', 'pass', 'pass', 'hit', '', '', ''], line: [2, 6], info: [['req.body', '{ title: "Флэт уайт", price: 260 }']], res: '201 · { id: 4, … }', ok: true,
      say: 'express.json() прочитал и разобрал тело: в Node #2 это делал наш readBody. Маршрут получил готовый req.body.', term: 'middleware · body parser' },
    { req: 'PATCH /menu/4\n{"price":270}', marks: ['pass', 'pass', 'pass', 'pass', 'pass', 'hit', '', ''], line: [7], info: [['req.params', '{ id: "4" }'], ['req.body', '{ price: 270 }']], res: '200 · { …price: 270 }', ok: true,
      say: 'Путь тот же, /menu/:id, а метод другой, поэтому и обработчик другой. Маршрут это метод и путь вместе.', term: 'method + path — маршрут' },
    { req: 'GET /nope', marks: ['pass', 'pass', 'pass', 'pass', 'pass', 'pass', 'pass', 'hit'], line: [9], info: [], res: '404 · { error: "Не найдено" }', ok: false,
      say: 'Ни один маршрут не подошёл, и запрос дошёл до последнего app.use: «всё остальное». Поэтому он стоит в самом конце.', term: 'fallback 404 — запасной ответ' },
  ];

  window.LESSON = {
    track: 'node', n: 3, title: 'Express: маршруты и REST API', standard: 2,
    methods: ['express', 'Router', 'get', 'post', 'patch', 'put', 'delete', 'use', 'json', 'status', 'send', 'set', 'end', 'listen'],
    materials: {
      joint: { title: 'Практика: REST API меню', files: ['src/app.ts', 'src/check.ts', 'src/main.ts', 'package.json'] },
      solo: { title: 'Дополнительно: API задач с Router', files: ['src/app.ts', 'src/check.ts', 'src/main.ts', 'package.json'] },
      homework: { title: 'Домашнее задание: API заметок', files: ['src/app.ts', 'src/check.ts', 'src/main.ts', 'package.json'] },
    },
    platform: {
      homework: `«API заметок»

REST API для приложения с заметками на Express: список с фильтром, поиском и страницами, одна заметка, создание с проверкой, изменение и удаление. Каждый ответ с верным кодом статуса.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Задание лежит в src/app.ts. Сначала сделайте шаг 1: до него сервер не запустится, функции createApp ещё нет.
4. Запуск: npm run dev, адрес http://localhost:3000
5. Проверка: во втором терминале npm run check:api. Сравните строки с «Проверка».
6. Маршруты заметок пишите в новом файле src/notes.ts.
7. Проверка типов: npm run check, должно быть 0 ошибок.

Что нужно сделать (9 шагов). Заготовок кода нет, пишете сами:
• шаги 1 и 2: приложение, общий ответ 404 и роутер /api/notes;
• шаги 3 и 4: фильтр ?tag и поиск ?q;
• шаг 5: одна заметка по номеру, 404, если её нет;
• шаг 6: создать заметку, 400 на пустые поля;
• шаги 7 и 8: изменить и удалить;
• шаг 9: страницы ?page и ?limit, заголовок X-Total-Count.
Бонус по желанию: список тегов и сортировка.

В конце app.ts письменно ответьте на 3 вопроса.
Если что-то забыли, откройте презентацию урока или шпаргалку SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение: главное по теме одной строкой, его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Переписать сервер на Express', 'routes', 'Маршрут это метод, путь и функция: `app.get("/menu", fn)`'],
        ['Взять данные из пути, строки запроса и тела', 'request', '`req.params` из пути, `req.query` после ?, `req.body` из JSON'],
        ['Ответить клиенту нужным кодом статуса', 'status', '201 создано, 400 неверные данные, 404 нет записи, 204 удалено'],
        ['Назвать пути API по правилам REST', 'rest', 'Путь это ресурс во множественном числе, действие выбирает метод'],
        ['Разложить маршруты по Router', 'router', '`express.Router()` на ресурс и `app.use("/api/notes", router)`'],
      ],
    },
    end: {
      next: 'Node.js #4: middleware и слоёная архитектура: логгер, ошибки, контроллеры и сервисы.',
    },

    // «Без кода» (шаблон движка scene), кофейня из Node #2: записка-запрос → табло маршрутов, сверка сверху вниз → строка «всё другое»
    // внизу отвечает 404 → та же строка табло в коде. Рисунок каждого шага показывает ровно то, что сказано во фразе
    scene: { main: { steps: [
      { art: 'form', label: 'Записка', title: 'ЗАПРОС', rows: [['Метод', 'GET'], ['Путь', '/menu/2']], say: 'Как в Node #2: приходит записка с методом и путём. Раньше мы сами сверяли её с каждым условием if.' },
      { art: 'board', label: 'Табло маршрутов', screen: true, title: 'МАРШРУТЫ', rows: [['GET /menu', 'меню'], ['GET /menu/:id', 'напиток'], ['POST /menu', 'новый']], ok: 2, say: 'В Express висит табло: метод и путь, рядом кто отвечает. Записку сверяют со строками сверху вниз, отвечает первая подошедшая.' },
      { art: 'pigeonholes', label: 'Нет строки', slots: ['GET /menu', 'GET /menu/:id', 'POST /menu', 'всё другое'], letter: 'DELETE /cats', hit: 4, stamp404: true, say: 'Для записки DELETE /cats строки нет. Её забирает нижняя строка «всё другое» и отвечает 404. Поэтому эту строку вешают последней.' },
      { art: 'editor', label: 'Маршрут в коде', ok: true, lines: ['app.get("/menu", list);', 'app.post("/menu", add);'], bad: [1, 0, 7], tip: 'метод, путь, функция', say: 'Строка табло в коде называется маршрутом: метод, путь и функция-обработчик. Сверку и разбор записки Express делает сам.' },
    ], sum: 'Express сверяет запрос с маршрутами сверху вниз и зовёт нужную функцию.', term: 'route — маршрут: метод, путь и функция' } },

    guess: {
      // «Как думаете» перед темой 2: ученики ещё не знают req.params, req.query, req.body и угадывают по названиям
      request: {
        prompt: 'что внутри?', cols: 2, file: 'app.ts',
        items: [
          ['// маршрут: app.get("/menu/:id", …)\n// пришёл:  GET /menu/2\nreq.params.id', '"2"', 'string', 'Что в `req.params.id`?', 'Часть пути на месте `:id` лежит в `req.params`. Из адреса всё приходит строкой.'],
          ['// маршрут: app.get("/menu", …)\n// пришёл:  GET /menu?max=250\nreq.query.max', '"250"', 'string', 'Что в `req.query.max`?', 'Всё после знака `?` лежит в `req.query`, тоже строками.'],
          ['// маршрут: app.get("/menu", …)\n// пришёл:  GET /menu?max=250\nreq.params.max', 'undefined', 'undefined', 'А в `req.params.max`?', 'В пути маршрута нет `:max`, поэтому в `req.params` его нет. Строка запроса живёт в `req.query`.'],
          ['// express.json() не подключён\n// пришёл: POST /menu {"price":260}\nreq.body', 'undefined', 'undefined', 'Что в `req.body`?', 'Тело само не разбирается. Его читает `express.json()`, без этой строки `req.body` равен `undefined`.'],
        ],
      },
    },

    views: {
      // Как Express ищет маршрут
      express(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, R.length - 1)), t = R[i];
        const routes = ROUTES.map((r, k) => '<div class="ex-route ' + t.marks[k] + '"><code>' + h.esc(r) + '</code><span>' + (t.marks[k] === 'hit' ? '✓ обработал' : t.marks[k] === 'pass' ? '→ дальше' : '') + '</span></div>').join('');
        const info = t.info.length ? t.info.map(([k, v]) => '<div><code>' + k + '</code><b>' + h.esc(v) + '</b></div>').join('') : '<div><em>ничего не разобрано</em></div>';
        return '<div class="pair ex-pair"><div class="pane left"><div class="pane-heading"><span>app.ts</span><span>ШАГ ' + (i + 1) + ' / ' + R.length + '</span></div>' + h.codeWindow(CODE, { active: t.line, caption: 'app.ts' }) + h.stepButtons(i, R.length) + '</div>'
          + '<div class="pane right"><div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>'
          + '<div class="ex-req"><span class="caps">запрос</span><pre>' + h.esc(t.req) + '</pre></div>'
          + '<div class="ex-grid"><div class="ex-routes"><span class="caps">маршруты по порядку</span>' + routes + '</div>'
          + '<div class="ex-side"><div class="ex-info"><span class="caps">что разобрал Express</span>' + info + '</div><div class="ex-res ' + (t.ok ? 'ok' : 'err') + '"><span class="caps">ответ</span><b>' + h.esc(t.res) + '</b></div></div></div></div></div>';
      },
    },

    slides: [
      { self: 'Тема урока: Express. Тот же сервер, что в Node #2, только короче. Данные из пути, строки запроса и тела, коды ответа, правила REST для путей и маршруты по файлам.\n\nНа обложке пять умений: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1, notes: 'Прочитайте вслух пять пунктов. Сервер кофейни из Node #2 сегодня станет втрое короче, а к концу урока у него будет полный набор: читать, создавать, менять, удалять.' },
      { self: 'Разминка по уроку Node #2: req.url включает строку запроса после ?. Поэтому сравнение с "/menu" не сработает для /menu?max=250.\n\nВ Express путь и строка запроса разобраны заранее.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>Node #2</em>', lead: 'Запрос со строкой ?max.', minutes: 2,
        code: 'if (req.url === "/menu" && req.method === "GET") {\n  sendJson(res, 200, menu);\n}\n// пришёл запрос GET /menu?max=250',
        question: 'Что произойдёт?', choices: ['Вернётся меню', 'Вернутся дешёвые', 'Условие не сработает', 'Ошибка сервера'], correct: 2,
        explain: 'req.url это "/menu?max=250", и сравнение с "/menu" ложно. Нужен разбор через URL: pathname отдельно, searchParams отдельно.',
        notes: 'Голосование. После ответа: «сегодня этот разбор Express сделает за нас».' },
      { self: 'Разминка по уроку React #7: часть пути с двоеточием это параметр, и приходит он строкой.\n\nСегодня на сервере то же: /menu/:id и req.params.id.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>:id</em>', lead: 'Урок React #7: параметр в адресе.', minutes: 2,
        code: '<Route path="product/:id" element={<ProductPage />} />\n// открыли /product/2\nconst { id } = useParams();', question: 'Что в id?',
        choices: ['"2", строка', '2, число', 'undefined', '{ id: 2 }'], correct: 0,
        explain: 'Из адреса всё приходит строкой. На сервере так же: req.params.id это "2", число получают через Number.', notes: 'Голосование.' },
      { self: 'В Node #2 сервер получал запрос и сам сверял метод и путь с каждым условием if.\n\nВ Express маршруты висят как табло: метод и путь, рядом функция, которая отвечает. Запрос сверяют со строками сверху вниз, отвечает первая подошедшая. Запрос без своей строки получает 404 от последней строки «всё другое».\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Маршруты <em>вместо if</em>',
        lead: 'Запрос сам находит свою строку.', minutes: 2, notes: 'Без кода. На втором шаге спросите: «куда пойдёт записка GET /menu/2?» Во вторую строку, GET /menu/:id. На третьем: «а DELETE /cats?» Вниз, в «всё другое», ответ 404. «Что будет, если повесить „всё другое“ первой строкой?» Она заберёт все записки.' },

      // ── Тема 1. Маршрут в Express
      { self: 'Сравните с сервером из Node #2: там мы сами проверяли метод и путь в if и звали свой sendJson.\n\nВ Express маршрут пишут одной строкой: app.get(путь, обработчик). Метод стоит в имени функции: get, post, patch, delete. Обработчик получает те же req и res. res.json сам ставит заголовок Content-Type и превращает данные в JSON.\n\nExpress это фреймворк: готовый каркас поверх того же node:http. Ставят его командой npm i express, в архиве практики он уже есть.',
        id: 'routes', focus: [[1, 4], [7, 9], [10, 10]], type: 'theory', tag: 'тема 1 из 5', section: 'Express', title: 'Маршрут <em>в Express</em>',
        lead: 'Тот же ответ без if.', minutes: 3, file: 'app.ts',
        code: '// Node #2: всё руками\nif (req.method === "GET" && url.pathname === "/menu") {\n  return sendJson(res, 200, menu);\n}\n\n// Express: то же маршрутом\nimport express from "express";\nconst app = express();\napp.get("/menu", (req, res) => {\n  res.json(menu);\n});\napp.listen(3000);',
        items: [['Было: if', 'Метод и путь сверяли руками.', 'node:http — модуль Node'], ['app.get', 'Метод в имени, первым путь, вторым обработчик.', 'route handler — обработчик маршрута'], ['res.json', 'Ставит Content-Type, делает JSON.', 'response — ответ сервера']],
        notes: 'Ведите по шагам подсветки: было в Node #2, маршрут, ответ. Спросите: «куда делся if?» Стал app.get. «А sendJson?» Стал res.json. Покажите строку 8: express() создаёт приложение, и строку 12: app.listen как server.listen в Node #2.' },
      { self: 'Попробуйте сами: перепишите маршрут из Node #2 на Express.', type: 'try', tag: 'пропуски', section: 'Express',
        title: 'Перепишите <em>на Express</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['было в Node #2', 'if (req.method === "GET"\n    && url.pathname === "/menu") {\n  return sendJson(res, 200, menu);\n}']], file: 'app.ts',
        task: 'Что вписать вместо каждого ___?', how: 'import express from "express";\nconst app = ___();\napp.___("/menu", (req, res) => {\n  res.___(menu);\n});\napp.___(3000);',
        answer: 'import express from "express";\nconst app = express();\napp.get("/menu", (req, res) => {\n  res.json(menu);\n});\napp.listen(3000);',
        lines: [['express()', 'создать приложение.'], ['app.get', 'метод GET и путь /menu.'], ['res.json', 'ответ JSON, статус 200.'], ['app.listen', 'слушать порт 3000.']],
        notes: 'Доп. вопрос: «как принять POST /menu?» app.post("/menu", …).' },

      // ── Тема 2. Данные запроса
      { self: 'Новое: req.params, req.query и req.body. Их ещё не объясняли. Подумайте над каждой карточкой по названиям и только потом откройте её.', type: 'guess', demo: 'request',
        tag: 'как думаете', section: 'Запрос', title: 'Что достанет <em>Express</em>?', lead: 'Подсказка: params значит «параметры», query «запрос», body «тело».', minutes: 2,
        notes: 'Пусть 2–3 человека скажут версии до открытия. Главное в третьей карточке: после ? это не params. В четвёртой: тело само не разбирается.' },
      { self: 'Данные приходят из трёх мест запроса.\n\nreq.params: часть пути на месте :id, например 2 из /menu/2. req.query: всё после знака ?, например max=250. Оба всегда строки, поэтому Number(…).\n\nreq.body: тело JSON у POST и PATCH. Его разбирает express.json() в строке 1, без неё req.body равен undefined.\n\nВ Node #2 то же делали new URL, searchParams и наш readBody.',
        id: 'request', focus: [[6, 9], [2, 5], [10, 14]], type: 'theory', tag: 'тема 2 из 5', section: 'Запрос', title: 'params, query <em>и body</em>',
        lead: 'Откуда берутся данные.', minutes: 3, file: 'app.ts',
        code: 'app.use(express.json());   // без него req.body: undefined\napp.get("/menu", (req, res) => {              // GET /menu?max=250\n  const max = Number(req.query.max ?? 1000);  // "250" → 250\n  res.json(menu.filter((d) => d.price <= max));\n});\napp.get("/menu/:id", (req, res) => {          // GET /menu/2\n  const id = Number(req.params.id);           // "2" → 2\n  res.json(menu.find((d) => d.id === id));\n});\napp.post("/menu", (req, res) => {             // тело JSON\n  const drink = { id: menu.length + 1, ...req.body };\n  menu.push(drink);\n  res.json(drink);\n});',
        items: [['req.params', 'Часть пути на месте :id, строкой.', 'route params — параметры пути'], ['req.query', 'Всё после ?: фильтр, поиск, страница.', 'query string — строка запроса'], ['req.body', 'Тело JSON, его разбирает express.json().', 'request body — тело запроса']],
        notes: 'Первый шаг подсветки: params, второй: query, третий: body, и покажите строку 1 с express.json(). Спросите: «что вернёт GET /menu/9?» Напитка нет, find даст undefined, ответ пустой со статусом 200. Это исправим в теме 3.' },
      { self: 'Попробуйте сами: возьмите id из пути, max из строки запроса и название из тела.', type: 'try', tag: 'пропуски', section: 'Запрос',
        title: 'Возьмите <em>данные</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// три запроса:\n//   GET /menu/7\n//   GET /menu?max=300\n//   POST /menu  тело {"title":"Чай"}']], file: 'app.ts',
        task: 'Что вписать вместо каждого ___?', how: '// GET /menu/7\nconst id = Number(req.___.id);\n// GET /menu?max=300\nconst max = Number(req.___.max);\n// POST /menu\nconst title = req.___.title;',
        answer: '// GET /menu/7\nconst id = Number(req.params.id);\n// GET /menu?max=300\nconst max = Number(req.query.max);\n// POST /menu\nconst title = req.body.title;',
        lines: [['req.params', 'часть пути :id.'], ['req.query', 'после знака ?.'], ['req.body', 'тело JSON, если подключён express.json().']],
        notes: 'Доп. вопрос: «почему у title нет Number?» Тело JSON уже разобрано: строка остаётся строкой, число числом.' },
      { optional: true, self: 'Пройдите по шагам, как Express ищет маршрут: идёт по списку сверху вниз и берёт первый подошедший. Смотрите, что он разобрал из запроса и что будет, если ничего не подошло.', type: 'express', tag: 'маршруты', section: 'Запрос', title: 'Как Express <em>ищет</em> маршрут', lead: 'Нажимайте «Следующий шаг»: какой маршрут ответит.', minutes: 3, steps: R.length, notes: 'Повторение тем 1 и 2 на одном экране. Главное: порядок важен, 404 последним; метод и путь работают вместе.' },

      // ── Тема 3. Код статуса
      { self: 'Проверьте себя до объяснения: клиент прислал новый напиток без названия. Что ему ответить?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Статус', title: 'Прислали <em>без названия</em>', lead: 'В теле запроса нет title.', minutes: 2,
        code: '// пришёл запрос\nPOST /menu\n{ "price": 260 }', question: 'Что ответить клиенту?', choices: ['400 и { error: "Нужны title и price" }', '201 и напиток без названия', '404 и «Не найдено»', '500 и «Ошибка сервера»'], correct: 0,
        explain: '400 значит «ошибка в запросе клиента», как неверный JSON в Node #2. 404 отвечают, когда нет самой записи, 500 когда сломался сервер.', notes: 'Голосование до объяснения. Вспомните Node #2: там 400 отвечали на неверный JSON.' },
      { self: 'В Node #2 код статуса передавали в sendJson(res, 201, order). В Express его ставит res.status(код), а отправляет json или end: res.status(201).json(drink).\n\nНеверные данные: 400 и сразу return, чтобы код ниже не создал напиток и не ответил второй раз. Запись создана: 201. Удалили: 204 и end(), тела у ответа нет.\n\nres.status() сам ничего не отправляет: без json или end клиент будет ждать.',
        id: 'status', focus: [[2, 5], [6, 8], [11, 13]], type: 'theory', tag: 'тема 3 из 5', section: 'Статус', title: 'Ответ: <em>код статуса</em>',
        lead: 'Три частых ответа.', minutes: 3, file: 'app.ts',
        code: 'app.post("/menu", (req, res) => {\n  const { title, price } = req.body;\n  if (!title || !price) {\n    return res.status(400).json({ error: "Нужны title и price" });\n  }\n  const drink = { id: menu.length + 1, title, price };\n  menu.push(drink);\n  res.status(201).json(drink);\n});\n\napp.delete("/menu/:id", (req, res) => {\n  menu = menu.filter((d) => d.id !== Number(req.params.id));\n  res.status(204).end();\n});',
        items: [['400 и return', 'Ответ 400, return останавливает код.', 'Bad Request — плохой запрос'], ['status(201)', 'status ставит код, json отправляет ответ.', 'Created — создано'], ['204 и end()', 'Тела нет, отправляет end().', 'No Content — без тела']],
        notes: 'Тот же POST, что в теме 2, теперь с проверкой. Спросите: «что будет без return на строке 4?» Код пойдёт дальше, создаст напиток без названия и ответит второй раз: ошибка «Cannot set headers after they are sent». В практике цену проверяют строже: price больше 0.' },
      { self: 'Попробуйте сами: если напитка с таким id нет, ответьте 404.', type: 'try', tag: 'пропуски', section: 'Статус',
        title: 'Нет напитка: <em>404</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// GET /menu/2 → 200 и напиток\n// GET /menu/9 → 404 и { error }\n// после ответа 404 дальше не идём']], file: 'app.ts',
        task: 'Что вписать вместо каждого ___?',
        how: 'app.get("/menu/:id", (req, res) => {\n  const id = Number(req.params.id);\n  const drink = menu.find((d) => d.id === id);\n  if (!drink) ___ res.status(___).json({ error: "Нет напитка" });\n  res.json(drink);\n});',
        answer: 'app.get("/menu/:id", (req, res) => {\n  const id = Number(req.params.id);\n  const drink = menu.find((d) => d.id === id);\n  if (!drink) return res.status(404).json({ error: "Нет напитка" });\n  res.json(drink);\n});',
        lines: [['return', 'выйти после ответа, иначе будет второй ответ.'], ['404', 'Not Found: записи с таким id нет.']],
        notes: 'Это шаг 3 практики. Доп. вопрос: «а почему не 400?» Запрос составлен верно, просто такой записи нет.' },

      // ── Тема 4. REST
      { self: 'Проверьте себя до объяснения: как назвать путь, по которому удаляют заказ номер 5?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'REST', title: 'Путь <em>удаления</em>', lead: 'Удалить заказ 5.', minutes: 2, question: 'Как назвать путь удаления заказа 5?',
        choices: ['DELETE /orders/5', 'GET /deleteOrder?id=5', 'POST /orders/delete/5', 'DELETE /order-5'], correct: 0,
        explain: 'Путь называет ресурс: /orders/5. Что сделать, говорит метод DELETE. Глагол в пути не нужен.', notes: 'Голосование до объяснения. Все варианты будут работать, вопрос в том, как договорились называть.' },
      { self: 'REST это договорённость, как называть пути API. Путь называет ресурс существительным во множественном числе: /notes, /notes/3. Что сделать, говорит метод: GET читает, POST создаёт, PATCH меняет присланные поля, PUT заменяет запись целиком, DELETE удаляет.\n\nВ комментариях справа код ответа каждого маршрута. Глаголы в пути (/getNotes, /deleteNote) лишние: действие уже сказано методом.\n\nПо таким правилам устроено большинство API, поэтому чужой API читается сразу: GET /users/7 это пользователь номер 7.',
        id: 'rest', focus: [[2, 3], [2, 7], [5, 6]], type: 'theory', tag: 'тема 4 из 5', section: 'REST', title: 'REST: <em>путь и метод</em>',
        lead: 'Договорённость, как называть пути.', minutes: 3, file: 'app.ts',
        code: '// ресурс «заметки»: один путь, разные методы\napp.get("/notes", list);             // все заметки       200\napp.get("/notes/:id", getOne);       // одна заметка      200\napp.post("/notes", create);          // создать           201\napp.patch("/notes/:id", update);     // поменять поля     200\napp.put("/notes/:id", replace);      // заменить целиком  200\napp.delete("/notes/:id", remove);    // удалить           204\n\n// не REST: действие уже сказано методом\n// app.get("/getNotes", …)\n// app.post("/deleteNote/3", …)',
        items: [['Путь', 'Ресурс во множественном числе: /notes, /notes/3.', 'resource — ресурс'], ['Метод', 'Действие: GET, POST, PATCH, PUT, DELETE.', 'method — метод'], ['PATCH и PUT', 'PATCH меняет поля, PUT заменяет всё.', 'PATCH — частичное изменение']],
        notes: 'list, getOne и остальные это обработчики (req, res) => {…}, их тела мы писали в темах 2 и 3. Спросите: «какой путь у списка, а какой у одной заметки?» /notes и /notes/:id.' },
      { self: 'Попробуйте сами: назовите маршруты заказов по правилам REST.', type: 'try', tag: 'пропуски', section: 'REST',
        title: 'Назовите <em>маршруты</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// ресурс: заказы\n//   показать заказ 5\n//   создать заказ\n//   отменить заказ 5']], file: 'app.ts',
        task: 'Что вписать вместо каждого ___?',
        how: 'app.___("/orders/:id", getOrder);      // показать\napp.___("/___", createOrder);          // создать\napp.___("/orders/:id", removeOrder);   // отменить',
        answer: 'app.get("/orders/:id", getOrder);      // показать\napp.post("/orders", createOrder);      // создать\napp.delete("/orders/:id", removeOrder);   // отменить',
        lines: [['get', 'читать один заказ: путь с :id.'], ['post /orders', 'создать: путь всего списка, без id.'], ['delete', 'удалить заказ по id.']],
        notes: 'Доп. вопрос: «каким кодом ответит createOrder?» 201. «А removeOrder?» 204.' },

      // ── Тема 5. Router
      { self: 'Проверьте себя до объяснения: все маршруты заметок и заказов в одном app.ts на 300 строк. Чем это плохо?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Router', title: 'Один файл <em>на всё</em>', lead: 'app.ts на 300 строк.', minutes: 2,
        question: 'Чем плох один файл на все маршруты?',
        choices: ['Его трудно читать, и пути повторяются', 'Ничем', 'Express так не позволит', 'Сервер станет медленнее'], correct: 0,
        explain: 'В длинном файле трудно найти нужный маршрут, двоим в нём тесно, а префикс /api/notes повторяется в каждой строке. Маршруты ресурса выносят в свой Router.',
        notes: 'Голосование до объяснения.' },
      { self: 'Router это группа маршрутов одного ресурса в своём файле. Внутри пути короче: "/" и "/:id".\n\nВ app.ts роутер подключают с префиксом: app.use("/api/notes", notesRouter). Префикс и путь внутри складываются: get("/:id") отвечает на GET /api/notes/3.\n\nВ самом конце общий ответ 404 для всех путей, которым ничего не подошло. Он стоит последним, потому что Express идёт сверху вниз.',
        id: 'router', focus: [[2, 6], [9, 11], [12, 14]], type: 'theory', tag: 'тема 5 из 5', section: 'Router', title: 'Router: <em>группа маршрутов</em>',
        lead: 'Файл на ресурс.', minutes: 3, file: 'notes.ts',
        code: '// notes.ts: маршруты заметок\nimport express from "express";\nexport const notesRouter = express.Router();\nnotesRouter.get("/", list);        // GET  /api/notes\nnotesRouter.get("/:id", getOne);   // GET  /api/notes/3\nnotesRouter.post("/", create);     // POST /api/notes\n\n// app.ts: приложение\nimport { notesRouter } from "./notes";\napp.use(express.json());\napp.use("/api/notes", notesRouter);\napp.use((req, res) => {\n  res.status(404).json({ error: "Не найдено" });\n});',
        items: [['Router', 'Маршруты одного ресурса в своём файле.', 'Router — роутер'], ['app.use', 'Подключает роутер с префиксом /api/notes.', 'mount — подключение'], ['404 в конце', 'Ответ для путей, которым ничего не подошло.', 'fallback — запасной ответ']],
        notes: 'Порядок важен: 404 ставят последним, иначе он перехватит всё. Это нужно в домашнем задании: роутер /api/notes.' },
      { self: 'Попробуйте сами: роутер заказов и его подключение с префиксом /api/orders.', type: 'try', tag: 'пропуски', section: 'Router',
        title: 'Подключите <em>роутер</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// роутер заказов:\n//   свой файл orders.ts\n//   GET / отдаёт все заказы\n//   подключить на /api/orders']], file: 'orders.ts',
        task: 'Что вписать вместо каждого ___?',
        how: 'export const ordersRouter = express.___();\nordersRouter.get("/", (req, res) => res.json(orders));\n\n// app.ts\napp.___("/api/orders", ordersRouter);',
        answer: 'export const ordersRouter = express.Router();\nordersRouter.get("/", (req, res) => res.json(orders));\n\n// app.ts\napp.use("/api/orders", ordersRouter);',
        lines: [['express.Router()', 'группа маршрутов ресурса.'], ['app.use("/api/orders", …)', 'подключить с префиксом.']],
        notes: 'Доп. вопрос: «какой полный путь у get("/")?» GET /api/orders.' },
      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала смотрим статус и терминал сервера.', minutes: 3,
        notes: 'Каждый раз спрашивайте: «какой маршрут сработал? что пришло в req?» Не успели на уроке: ошибки остаются в презентации для самостоятельного разбора.' },
      { type: 'type', project: 'API любимых фильмов', tag: 'проект урока', section: 'Практика', title: 'API <em>любимых фильмов</em>', lead: 'Печатаете маршрут и сразу видите ответ сервера.', minutes: 16, self: 'Нажмите «Собрать проект»: код печатают поверх бледного образца. После каждого шага отправьте запросы в окне «Мой проект» и посмотрите, что ответил сервер. Ответы записаны с настоящего сервера. В конце проект можно скачать и запустить у себя.', notes: 'Каждый печатает в своём темпе. На слайде видно, сколько собрал каждый. Ждать всех не нужно: не успели, продолжат дома с того же места. После шага «Что посмотреть вечером» спросите: «почему на 30 минут пришёл 404?» Таких коротких фильмов нет, find вернул undefined.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm run dev. Во втором терминале npm run check:api.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>REST API меню</em>',
        lead: 'get, :id, query, express.json, POST, PATCH, DELETE, 404.', minutes: 24, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nДальше самостоятельная работа. Домашнее задание ждёт в кабинете.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: API задач. Router, фильтр, PATCH против PUT и ответ 204.\n\nПосле каждого шага запускайте во втором терминале npm run check:api и сравнивайте строки с «Проверка».',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>API задач</em>',
        lead: 'Router, фильтр, PATCH против PUT, 204.', minutes: 15, notes: 'Для тех, кто сделал практику урока раньше. Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'req.body: undefined', problem: 'Хотели прочитать title из запроса, а req.body равен undefined.', ask: 'Кто разбирает тело запроса?', bad: 'const app = express();\napp.post("/menu", (req, res) => {\n  req.body.title;   // TypeError\n});', good: 'app.use(express.json());   // до маршрутов', why: 'Тело разбирает express.json(). Без него req.body равен undefined.' },
      { title: 'Всё отвечает 404', problem: 'Хотели меню по /menu, а все запросы отвечают 404.', ask: 'Что не так с порядком?', bad: 'app.use((req, res) => res.status(404).json(…));\napp.get("/menu", …);', good: 'app.get("/menu", …);\napp.use((req, res) => res.status(404).json(…));', why: 'Express идёт по маршрутам сверху вниз. Ответ «всё остальное» ставят последним.' },
      { title: 'Не находит по id', problem: 'Хотели найти напиток по id, а find ничего не находит.', ask: 'Какого типа req.params.id?', bad: 'menu.find((d) => d.id === req.params.id)', good: 'menu.find((d) => d.id === Number(req.params.id))', why: 'Параметры пути приходят строками, а 2 !== "2".' },
      { title: 'Headers already sent', problem: 'Хотели ответить 404, если напитка нет, а получили «Cannot set headers after they are sent».', ask: 'Почему ответ ушёл дважды?', bad: 'if (!drink) res.status(404).json(…);\nres.json(drink);', good: 'if (!drink) return res.status(404).json(…);\nres.json(drink);', why: 'После ответа нужен return. Второй ответ на тот же запрос даёт ошибку.' },
      { title: 'Глагол в пути', problem: 'Маршруты работают, но так API в команде не называют.', ask: 'Что в REST означает метод, а что путь?', bad: 'app.post("/createNote", …)\napp.get("/deleteNote/:id", …)', good: 'app.post("/notes", …)\napp.delete("/notes/:id", …)', why: 'В REST действие задаёт метод, а путь называет ресурс.' },
      { title: 'Запрос висит', problem: 'Хотели удалить напиток, а запрос висит без ответа.', ask: 'Что на самом деле делает status()?', bad: 'app.delete("/menu/:id", (req, res) => {\n  menu = menu.filter(…);\n  res.status(204);\n});', good: 'res.status(204).end();', why: 'status() только ставит код. Ответ отправляют json, send или end.' },
    ],

    practice: {
      joint: {
        title: 'REST API меню', files: 'src/app.ts',
        tasks: [
          ['Приложение', 'express()', 'НОВОЕ'],
          ['Список', 'res.json', 'GET'],
          ['Параметр', ':id', 'req.params'],
          ['Фильтр', '?max', 'req.query'],
          ['Создать', 'express.json + POST', '201'],
          ['Изменить', 'PATCH', 'spread'],
          ['Удалить', 'DELETE', '204'],
          ['404', 'app.use в конце', 'порядок'],
        ],
      },
      solo: {
        title: 'API задач с Router', files: 'src/app.ts',
        tasks: [
          ['Роутер', 'express.Router', 'НОВОЕ'],
          ['Фильтр', '?done', 'query'],
          ['Создать', 'POST', '400'],
          ['PATCH', 'часть полей', 'spread'],
          ['PUT', 'целиком', 'проверка'],
          ['Удалить', 'DELETE', '204'],
          ['Одна', 'GET /:id', '404'],
          ['Итог', 'GET', 'проверка'],
        ],
      },
    },

    glossary: [
      ['Фреймворк', 'framework', '«фреймворк»', 'Express'],
      ['Приложение', 'app', '«апп»', 'express()'],
      ['Маршрут', 'route', '«роут»', 'app.get(path, fn)'],
      ['Обработчик', 'handler', '«хендлер»', '(req, res) => …'],
      ['Параметры пути', 'route params', '«парамс»', 'req.params.id'],
      ['Параметры строки', 'query params', '«квери»', 'req.query.max'],
      ['Тело запроса', 'request body', '«боди»', 'req.body'],
      ['Промежуточный обработчик', 'middleware', '«мидлвар»', 'express.json()'],
      ['Роутер', 'router', '«роутер»', 'express.Router()'],
      ['Ресурс', 'resource', '«ресурс»', '/notes'],
      ['REST API', 'REST', '«рест»', 'GET · POST · PATCH · DELETE'],
      ['Частичное изменение', 'PATCH', '«патч»', 'только поля'],
      ['Замена целиком', 'PUT', '«пут»', 'все поля'],
      ['Постраничный вывод', 'pagination', '«пагинация»', '?page&limit'],
    ],

    summary: [
      ['Приложение', 'app', ['`const app = express()`.', '`app.use(express.json())` до маршрутов.', '`app.listen(3000)`.']],
      ['Маршруты', 'routes', ['`app.get(путь, (req, res) => …)`.', 'Маршрут: метод и путь вместе.', 'Сверху вниз, 404 последним.']],
      ['Данные', 'request', ['`req.params.id`: из пути, строка.', '`req.query.max`: после ?, строка.', '`req.body`: тело JSON.']],
      ['Ответ', 'status', ['`res.json(x)`: 200 и JSON.', '`res.status(201).json(x)`, на ошибку 400 и `return`.', '`res.status(204).end()`.']],
      ['REST', 'REST', ['Путь: ресурс во множественном числе.', 'Действие задаёт метод.', 'PATCH меняет поля, PUT заменяет всё.']],
      ['Router', 'router', ['`express.Router()` в своём файле.', '`app.use("/api/notes", router)`.', 'Пути внутри короче: "/" и "/:id".']],
    ],
    exceptions: [
      'Без express.json() req.body равен undefined.',
      'Ответ 404 «всё остальное» ставят после всех маршрутов.',
      'req.params и req.query всегда строки: Number().',
      'После ответа return, иначе «Cannot set headers after they are sent».',
      'res.status() не отправляет ответ: нужен json, send или end.',
      'Строка после ? не влияет на выбор маршрута.',
      'В Router путь "/" это путь подключения.',
      'Глаголы в путях не по REST: действие задаёт метод.',
      'PUT без всех полей: ответ 400.',
      'Данные в памяти пропадут при перезапуске (npm run dev).',
    ],
  };
})();
