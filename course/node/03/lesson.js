/* Node.js #3. Express: маршруты и REST API
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0: цели и главное для итога, две разминки
   голосованием, «без кода» шаблоном движка (секретарь раскладывает запросы), у каждой темы вопрос до объяснения и действие после.
   Свои виды «как Express ищет маршрут» и «REST» оставлены внутри тем. Задания практики и домашнее задание прежние. */
(() => {
  const CODE = 'const app = express();\napp.use(express.json());\napp.get("/", (req, res) => res.send("Привет!"));\napp.get("/menu", (req, res) => res.json(menu));\napp.get("/menu/:id", (req, res) => { …req.params.id… });\napp.post("/menu", (req, res) => { …req.body… });\napp.patch("/menu/:id", (req, res) => { … });\napp.delete("/menu/:id", (req, res) => { … });\napp.use((req, res) => res.status(404).json({ error: "Не найдено" }));';
  const ROUTES = ['use · json()', 'GET /', 'GET /menu', 'GET /menu/:id', 'POST /menu', 'PATCH /menu/:id', 'DELETE /menu/:id', 'use · 404'];
  // marks: для каждой строки маршрутов — '' (не дошли), 'pass' (не подошёл / пропустил дальше), 'hit' (обработал)
  const R = [
    { req: 'GET /menu', marks: ['pass', 'pass', 'hit', '', '', '', '', ''], line: [2, 4], info: [['req.query', '{}']], res: '200 · [3 напитка]', ok: true,
      say: 'Express проверяет маршруты СВЕРХУ ВНИЗ. express.json() пропустил дальше (у GET нет тела), «GET /» не подошёл, «GET /menu» — подошёл и ответил.', term: 'routing — маршрутизация' },
    { req: 'GET /menu/2', marks: ['pass', 'pass', 'pass', 'hit', '', '', '', ''], line: [5], info: [['req.params', '{ id: "2" }']], res: '200 · { title: "Раф" }', ok: true,
      say: '«:id» — переменная часть пути. Express кладёт её в req.params — СТРОКОЙ, поэтому Number(req.params.id).', term: 'route params' },
    { req: 'GET /menu?max=250', marks: ['pass', 'pass', 'hit', '', '', '', '', ''], line: [4], info: [['req.query', '{ max: "250" }']], res: '200 · [2 напитка]', ok: true,
      say: '?строка не влияет на выбор маршрута — это всё ещё /menu. Параметры — в req.query, тоже строки.', term: 'query params' },
    { req: 'POST /menu\n{"title":"Флэт уайт","price":260}', marks: ['pass', 'pass', 'pass', 'pass', 'hit', '', '', ''], line: [2, 6], info: [['req.body', '{ title: "Флэт уайт", price: 260 }']], res: '201 · { id: 4, … }', ok: true,
      say: 'express.json() прочитал и разобрал тело (в Node #2 мы писали readBody руками). Маршрут получил готовый req.body.', term: 'middleware · body parser' },
    { req: 'PATCH /menu/4\n{"price":270}', marks: ['pass', 'pass', 'pass', 'pass', 'pass', 'hit', '', ''], line: [7], info: [['req.params', '{ id: "4" }'], ['req.body', '{ price: 270 }']], res: '200 · { …price: 270 }', ok: true,
      say: 'Тот же путь /menu/:id, но другой МЕТОД — другой обработчик. Метод + путь = маршрут.', term: 'method + path' },
    { req: 'GET /nope', marks: ['pass', 'pass', 'pass', 'pass', 'pass', 'pass', 'pass', 'hit'], line: [9], info: [], res: '404 · { error: "Не найдено" }', ok: false,
      say: 'Ни один маршрут не подошёл — дошли до последнего app.use: «всё остальное». Поэтому он стоит В КОНЦЕ.', term: 'fallback 404' },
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

REST API заметок на Express: роутер /api/notes, фильтр по тегу, поиск, сортировка, постраничный вывод с заголовком X-Total-Count, создание с проверкой, изменение, удаление, список тегов и 404.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm run dev — http://localhost:3000
4. Проверка: во втором терминале npm run check:api — сравните строки с «Проверка:».
5. ТЗ — в src/app.ts, маршруты — в src/notes.ts. Проверка типов: npm run check.

Что нужно сделать (10 шагов):
• express.Router и app.use("/api/notes", …);
• ?tag, ?q, ?sort, ?page и ?limit + X-Total-Count;
• GET по id, POST с проверкой, PATCH, DELETE;
• /api/tags — уникальные теги;
• 404 для всего остального.

В конце app.ts письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Переписать сервер на Express', 'routes', '`app.get("/menu", (req, res) => res.json(menu))` одной строкой'],
        ['Взять данные из пути, строки запроса и тела', 'request', '`req.params` из пути, `req.query` после ?, `req.body` из JSON'],
        ['Назвать пути API по правилам REST', 'rest', 'Путь это ресурс во множественном числе, действие выбирает метод'],
        ['Разложить маршруты по Router', 'router', '`express.Router()` на ресурс и `app.use("/api/notes", router)`'],
      ],
    },
    end: {
      next: 'Node.js #4: middleware и слоёная архитектура: логгер, ошибки, контроллеры и сервисы.',
    },

    // «Без кода» (шаблон движка scene): сами разбирали каждую записку, теперь секретарь раскладывает по ящикам
    scene: { main: { steps: [{ art: 'form', label: 'Сами разбираем', title: 'ЗАПРОС', rows: [['Метод', 'GET'], ['Путь', '/menu']], say: 'В Node #2 мы сами читали каждую записку: метод, путь, тело. Много одинакового кода.' }, { art: 'board', label: 'Секретарь', screen: true, title: 'МАРШРУТЫ', rows: [['GET /menu', 'меню'], ['POST /orders', 'заказ']], say: 'Express как секретарь: раскладывает запросы по ящикам. Нам остаётся написать, что делать в каждом.' }, { art: 'editor', label: 'Express', ok: true, lines: ['app.get("/menu", list);', 'app.post("/orders", add);'], bad: [2, 0, 8], tip: 'маршрут', say: 'Маршрут это метод, путь и функция-обработчик одной строкой. Всё остальное Express делает сам.' }], sum: 'Express раскладывает запросы по маршрутам, мы пишем только ответы.', term: 'route — маршрут' } },

    views: {
      // Как Express ищет маршрут
      express(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, R.length - 1)), t = R[i];
        const routes = ROUTES.map((r, k) => '<div class="ex-route ' + t.marks[k] + '"><code>' + h.esc(r) + '</code><span>' + (t.marks[k] === 'hit' ? '✓ обработал' : t.marks[k] === 'pass' ? '→ дальше' : '') + '</span></div>').join('');
        const info = t.info.length ? t.info.map(([k, v]) => '<div><code>' + k + '</code><b>' + h.esc(v) + '</b></div>').join('') : '<div><em>ничего не разобрано</em></div>';
        return '<div class="pair ex-pair"><div class="pane left"><div class="pane-heading"><span>app.ts</span><span>ШАГ ' + (i + 1) + ' / ' + R.length + '</span></div>' + h.codeWindow(CODE, { active: t.line }) + h.stepButtons(i, R.length) + '</div>'
          + '<div class="pane right"><div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>'
          + '<div class="ex-req"><span class="caps">запрос</span><pre>' + h.esc(t.req) + '</pre></div>'
          + '<div class="ex-grid"><div class="ex-routes"><span class="caps">маршруты по порядку</span>' + routes + '</div>'
          + '<div class="ex-side"><div class="ex-info"><span class="caps">что разобрал Express</span>' + info + '</div><div class="ex-res ' + (t.ok ? 'ok' : 'err') + '"><span class="caps">ответ</span><b>' + h.esc(t.res) + '</b></div></div></div></div></div>';
      },
    },

    slides: [
      { self: 'Тема урока: Express. Тот же сервер короче, данные из пути, строки запроса и тела, правила REST для путей и маршруты по файлам.\n\nНа обложке четыре умения: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1, notes: 'Прочитайте вслух четыре пункта. Сервер из Node #2 сегодня станет в три раза короче.' },
      { self: 'Разминка по уроку Node #2: req.url включает строку запроса после ?. Поэтому сравнение с "/menu" не сработает для /menu?max=250.\n\nВ Express путь и строка запроса разобраны заранее.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>Node #2</em>', lead: 'Запрос со строкой ?max.', minutes: 2,
        code: 'if (req.url === "/menu" && req.method === "GET") {\n  sendJson(res, 200, menu);\n}\n// пришёл запрос GET /menu?max=250',
        question: 'Что произойдёт?', choices: ['Вернётся меню', 'Вернутся дешёвые', 'Условие не сработает', 'Ошибка сервера'], correct: 2,
        explain: 'req.url это "/menu?max=250", и сравнение с "/menu" ложно. Нужен разбор через URL: pathname отдельно, searchParams отдельно.',
        notes: 'Голосование.' },
      { self: 'Разминка по уроку React #7: часть пути с двоеточием это параметр, и приходит он строкой.\n\nСегодня на сервере то же: /menu/:id и req.params.id.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>:id</em>', lead: 'Урок React #7: параметр в адресе.', minutes: 2,
        code: '<Route path="product/:id" element={<ProductPage />} />\n// открыли /product/2\nconst { id } = useParams();', question: 'Что в id?',
        choices: ['"2", строка', '2, число', 'undefined', '{ id: 2 }'], correct: 0,
        explain: 'Из адреса всё приходит строкой. На сервере так же: req.params.id это "2", число получают через Number.', notes: 'Голосование.' },
      { self: 'Express похож на секретаря: раньше вы сами читали каждую записку, а теперь секретарь раскладывает запросы по ящикам.\n\nВам остаётся написать, что делать в каждом ящике: маршрут это метод, путь и функция.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Express: <em>секретарь для запросов</em>',
        lead: 'Запросы разложены по маршрутам.', minutes: 2, notes: 'Без кода. Спросите: «сколько строк было в сервере Node #2?» Сегодня станет меньше.' },
      { self: 'Сравните: в Node #2 сами проверяли метод и путь, писали заголовок и превращали данные в JSON.\n\nВ Express маршрут одной строкой: app.get(путь, обработчик). res.json сам ставит Content-Type и превращает данные в JSON.\n\nВнутри Express тот же node:http: он просто делает рутину за нас.',
        id: 'routes', focus: [[1, 5], [8, 12], [10, 11]], type: 'theory', tag: 'тема 1 из 4', section: 'Express', title: 'Было в Node, <em>стало в Express</em>',
        lead: 'Тот же ответ втрое короче.', minutes: 3, file: 'app.ts',
        code: '// Node #2\nif (req.method === "GET" && path === "/menu") {\n  res.writeHead(200, { "Content-Type": "…/json" });\n  res.end(JSON.stringify(menu));\n}\n\n// Express\nimport express from "express";\nconst app = express();\napp.get("/menu", (req, res) => {\n  res.json(menu);\n});\napp.listen(3000);',
        items: [['Было', 'Сами проверяли метод и путь, писали заголовок.', 'node:http — чистый Node'], ['app.get', 'Метод, путь и обработчик одной строкой.', 'route — маршрут'], ['res.json', 'Content-Type и JSON сам.', 'response helper — помощник ответа']],
        notes: 'Express ставят командой npm i express, он уже в package.json практики.' },
      { self: 'Проверьте себя: как в Express ответить списком меню в формате JSON?', type: 'quiz', vote: true, tag: 'проверка', section: 'Express',
        title: 'Ответить <em>JSON</em>', lead: 'Маршрут GET /menu.', minutes: 2, question: 'Как ответить списком меню в JSON?',
        choices: ['res.json(menu)', 'res.end(menu)', 'return menu', 'res.writeHead(menu)'], correct: 0,
        explain: 'res.json сам ставит Content-Type и превращает массив в JSON. return из обработчика ничего не отправит.', notes: 'Голосование.' },
      { self: 'Пройдите по шагам, как Express ищет маршрут: идёт по списку сверху вниз и берёт первый подошедший. Смотрите, что будет, если ничего не подошло.', type: 'express', tag: 'маршруты', section: 'Express', title: 'Как Express <em>ищет</em> маршрут', lead: 'Нажимайте «Следующий шаг»: какой маршрут ответит.', minutes: 3, steps: R.length, notes: 'Главное: порядок важен, 404 — последним. Метод + путь — вместе.' },
      { self: 'Проверьте себя до объяснения: пришёл запрос PATCH /menu/4?notify=true с телом {"price":270}. Где взять число 4?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Запрос', title: 'Где <em>id</em>?', lead: 'PATCH /menu/4?notify=true', minutes: 2, question: 'Где взять 4 из /menu/4?',
        choices: ['req.params.id', 'req.query.id', 'req.body.id', 'req.url'], correct: 0,
        explain: 'Часть пути с двоеточием (:id) лежит в req.params. После ? это req.query, тело JSON это req.body.', notes: 'Голосование до объяснения.' },
      { self: 'Данные приходят из трёх мест. params: обязательная часть пути, какой ресурс. query: необязательные уточнения после ?, фильтр, страница. body: данные для создания и изменения, JSON в теле.\n\nЧтобы body появился, подключают express.json(). Не нашли ресурс: status(404).',
        id: 'request', focus: [[5, 5], [6, 6], [1, 1]], type: 'theory', tag: 'тема 2 из 4', section: 'Запрос', title: 'params, query <em>и body</em>',
        lead: 'Три места, откуда приходят данные.', minutes: 3, file: 'menu.ts',
        code: 'app.use(express.json());   // иначе req.body пустой\n\n// PATCH /menu/4?notify=true   тело: {"price":270}\napp.patch("/menu/:id", (req, res) => {\n  req.params.id;      // "4": из пути\n  req.query.notify;   // "true": после ?\n  req.body.price;     // 270: из тела JSON\n\n  if (!drink) return res.status(404).json({ error: "нет" });\n  res.json(updated);   // 200 по умолчанию\n});',
        items: [['params', 'Обязательная часть пути: какой ресурс.', 'path params — параметры пути'], ['query', 'Уточнения после ?: фильтр, страница.', 'query string — строка запроса'], ['body', 'Данные из тела, нужен express.json().', 'request body — тело запроса']],
        notes: 'params и query всегда строки: Number(req.params.id).' },
      { self: 'Попробуйте сами: возьмите id из пути, max из строки запроса и цену из тела.', type: 'try', tag: 'пропуски', section: 'Запрос',
        title: 'Возьмите <em>данные</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// PATCH /menu/7?max=300\n//   тело: {"price": 250}\n// id из пути, max после ?,\n// price из тела']], file: 'menu.ts',
        task: 'Что вписать вместо каждого ___?', how: 'const id = Number(req.___.id);\nconst max = Number(req.___.max);\nconst price = req.___.price;',
        answer: 'const id = Number(req.params.id);\nconst max = Number(req.query.max);\nconst price = req.body.price;',
        lines: [['req.params', 'часть пути :id.'], ['req.query', 'после знака ?.'], ['req.body', 'тело JSON, если подключён express.json().']],
        notes: 'Доп. вопрос: «а почему Number?» params и query всегда строки.' },
      { self: 'Проверьте себя до объяснения: как назвать путь, по которому удаляют заказ номер 5?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'REST', title: 'Путь <em>удаления</em>', lead: 'Удалить заказ 5.', minutes: 2, question: 'Как назвать путь удаления заказа 5?',
        choices: ['DELETE /orders/5', 'GET /deleteOrder?id=5', 'POST /orders/delete/5', 'DELETE /order-5'], correct: 0,
        explain: 'Путь называет ресурс: /orders/5. Что сделать, говорит метод DELETE. Глаголы в пути не нужны.', notes: 'Голосование до объяснения.' },
      { self: 'REST это договорённость, как называть пути. Путь называет ресурс существительным во множественном числе, а действие выбирает метод.\n\nСравните пять методов: что делает каждый и какой статус отвечает.', id: 'rest', type: 'cards', tag: 'тема 3 из 4', section: 'REST', title: 'REST — <em>договорённость</em>', lead: 'Как называть пути, чтобы API понимали без документации.', minutes: 4,
        cards: [
          ['GET', 'читать', '/notes · /notes/3', 'Список и один элемент. Ничего не меняет.', '200', '#5fa04e'],
          ['POST', 'создать', '/notes', 'Тело — новая запись. Ответ — созданная.', '201', '#61dafb'],
          ['PATCH', 'изменить часть', '/notes/3', 'Только переданные поля.', '200', '#f2a33a'],
          ['PUT', 'заменить', '/notes/3', 'Все поля целиком.', '200', '#7956f7'],
          ['DELETE', 'удалить', '/notes/3', 'Без тела в ответе.', '204', '#e5484d'],
        ],
        notes: 'Пути — существительные во множественном числе. Не /getNotes, а GET /notes.' },
      { self: 'Проверьте себя: заказ успешно создан через POST. Какой статус вернуть?', type: 'quiz', vote: true, tag: 'проверка', section: 'REST',
        title: 'Статус <em>создания</em>', lead: 'POST /orders прошёл.', minutes: 2, question: 'Какой статус после успешного создания?',
        choices: ['201', '200', '204', '404'], correct: 0,
        explain: '201 Created значит «создано», в ответе новая запись. 204 для удаления без тела, 200 для обычного успеха.', notes: 'Голосование.' },
      { self: 'Проверьте себя до объяснения: все маршруты заметок и заказов в одном app.ts на 300 строк. Чем это плохо?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Router', title: 'Один файл <em>на всё</em>', lead: 'app.ts на 300 строк.', minutes: 2,
        question: 'Чем плох один файл на все маршруты?',
        choices: ['Тесно команде и пути повторяются', 'Ничем', 'Express так не позволит', 'Сервер станет медленнее'], correct: 0,
        explain: 'В одном файле двоим тесно, а префикс /api/notes повторяется в каждом маршруте. Маршруты ресурса выносят в свой Router.',
        notes: 'Голосование до объяснения.' },
      { self: 'Router это группа маршрутов одного ресурса в своём файле. Внутри пути короче: "/" и "/:id".\n\nВ app.ts роутер монтируют с префиксом: app.use("/api/notes", notesRouter).\n\nВ конце общий ответ 404 для всех путей, которым ничего не подошло.',
        id: 'router', focus: [[2, 5], [8, 9], [10, 10]], type: 'theory', tag: 'тема 4 из 4', section: 'Router', title: 'Router: <em>группа маршрутов</em>',
        lead: 'Файл на ресурс.', minutes: 3, file: 'notes.ts',
        code: '// notes.ts\nexport const notesRouter = express.Router();\nnotesRouter.get("/", …);         // GET  /api/notes\nnotesRouter.get("/:id", …);      // GET  /api/notes/3\nnotesRouter.post("/", …);        // POST /api/notes\n\n// app.ts\napp.use("/api/notes", notesRouter);\napp.use("/api/orders", ordersRouter);\napp.use((req, res) => res.status(404).json(notFound));',
        items: [['Router', 'Маршруты одного ресурса в своём файле.', 'Router — роутер'], ['Монтирование', 'app.use(префикс, роутер): пути внутри короче.', 'mount — подключение'], ['404 в конце', 'Ответ для путей, которым ничего не подошло.', 'fallback — запасной ответ']],
        notes: 'Порядок важен: 404 ставят последним, иначе он перехватит всё.' },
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
        notes: 'Каждый раз спрашивайте: «какой маршрут сработал? что пришло в req?»' },
      { type: 'type', tag: 'на время', section: 'Практика', title: 'Печатаем <em>код</em>', lead: 'Код из тем урока: наберите его сами и сравните с прошлым разом.', minutes: 5, self: "Нажмите на код и печатайте прямо по нему, пока идёт время. Ещё не набранное — бледное, набранное верно — ярким цветом, ошибка — красным. Раскладка — английская. Отступы в начале строк можно не ставить. Результат — знаков в минуту: в следующий раз сравните с собой.", notes: 'Выберите время на код (− и +) и нажмите «Старт» — у всех пойдёт время; самим печатать не нужно. Под кодом видно, кто сколько набрал. «Закончить» — остановить раньше, «Следующий код» — дальше. Цель — привычка печатать код быстро, а не соревнование: результат каждый видит только свой.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm run dev. Во втором терминале npm run check:api.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>REST API меню</em>',
        lead: 'get, :id, query, express.json, POST, PATCH, DELETE, 404.', minutes: 35, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока. Дальше самостоятельная работа и домашнее задание.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное. Потом тест урока.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: API задач. Router, фильтр, PATCH против PUT и ответ 204.\n\nПосле каждого шага проверяйте запросом из requests.http. В конце npm run check:api.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>API задач</em>',
        lead: 'Router, фильтр, PATCH против PUT, 204.', minutes: 15, notes: 'Для тех, кто сделал практику урока раньше. Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'req.body — undefined', problem: 'Хотели прочитать title из запроса, а req.body — undefined.', ask: 'Кто разбирает тело запроса?', bad: 'const app = express();\napp.post("/menu", (req, res) => {\n  req.body.title;   // TypeError\n});', good: 'app.use(express.json());   // до маршрутов', why: 'Тело разбирает middleware express.json(). Без него — undefined.' },
      { title: 'Всё отвечает 404', problem: 'Хотели меню по /menu, а все запросы отвечают 404.', ask: 'Что не так с порядком?', bad: 'app.use((req, res) => res.status(404).json(…));\napp.get("/menu", …);', good: 'app.get("/menu", …);\napp.use((req, res) => res.status(404).json(…));', why: 'Express идёт сверху вниз — «всё остальное» должно быть последним.' },
      { title: 'Не находит по id', problem: 'Хотели найти напиток по id, а find ничего не находит.', ask: 'Какого типа req.params.id?', bad: 'menu.find((d) => d.id === req.params.id)', good: 'menu.find((d) => d.id === Number(req.params.id))', why: 'Параметры пути — строки. 2 !== "2".' },
      { title: 'Headers already sent', problem: 'Хотели ответить 404, если напитка нет, а получили «Headers already sent».', ask: 'Почему ответ ушёл дважды?', bad: 'if (!drink) res.status(404).json(…);\nres.json(drink);', good: 'if (!drink) return res.status(404).json(…);\nres.json(drink);', why: 'После ответа — return. Второй ответ — ошибка.' },
      { title: 'Глагол в пути', problem: 'Маршруты работают, но так API в команде не называют.', ask: 'Что в REST означает метод, а что путь?', bad: 'app.post("/createNote", …)\napp.get("/deleteNote/:id", …)', good: 'app.post("/notes", …)\napp.delete("/notes/:id", …)', why: 'REST: действие — это метод, путь — ресурс.' },
      { title: 'Запрос висит', problem: 'Хотели удалить напиток, а запрос висит без ответа.', ask: 'Что на самом деле делает status()?', bad: 'app.delete("/menu/:id", (req, res) => {\n  menu = menu.filter(…);\n  res.status(204);\n});', good: 'res.status(204).end();', why: 'status() только ставит код. Ответ отправляют json/send/end.' },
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
      ['Приложение', 'app', ['`const app = express()`.', '`app.use(express.json())` — до маршрутов.', '`app.listen(3000)`.']],
      ['Маршруты', 'routes', ['`app.get/post/patch/put/delete(path, fn)`.', 'Метод + путь = маршрут.', 'Сверху вниз, 404 — последним.']],
      ['Данные', 'request', ['`req.params` — из пути (строки).', '`req.query` — из ?строки.', '`req.body` — из JSON-тела.']],
      ['Ответ', 'response', ['`res.json(x)` — 200 + JSON.', '`res.status(201).json(x)`.', '`res.status(204).end()`.']],
      ['REST', 'REST', ['Пути — ресурсы во множ. числе.', 'Действия — методами.', '201 создано, 204 удалено.']],
      ['Router', 'router', ['`express.Router()` в своём файле.', '`app.use("/api/notes", router)`.', 'Пути внутри — относительные.']],
    ],
    exceptions: [
      'Без express.json() req.body — undefined.',
      '404-обработчик — после всех маршрутов.',
      'req.params и req.query — строки: Number().',
      'После ответа — return, иначе «headers already sent».',
      'res.status() не отправляет ответ — нужен json/send/end.',
      '?строка не влияет на выбор маршрута.',
      'В Router путь "/" = путь монтирования.',
      'Глаголы в путях — не REST: действие задаёт метод.',
      'PUT без всех полей — 400.',
      'Данные в памяти пропадут при перезапуске (npm run dev).',
    ],
  };
})();
