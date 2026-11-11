/* Node.js #3. Express: маршруты и REST API */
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
    track: 'node', n: 3, title: 'Express: маршруты и REST API',
    methods: ['express', 'Router', 'get', 'post', 'patch', 'put', 'delete', 'use', 'json', 'status', 'send', 'set', 'end', 'listen'],
    materials: {
      joint: { title: 'Вместе: REST API меню', files: ['src/app.ts', 'src/check.ts', 'src/main.ts', 'package.json'] },
      solo: { title: 'Самостоятельно: API задач с Router', files: ['src/app.ts', 'src/check.ts', 'src/main.ts', 'package.json'] },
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
      h1: 'Express —<br><span>сервер короче</span>',
      sub: 'То же, что в Node #2, но без ручного разбора: маршруты одной строкой, параметры и тело уже готовы. И правила REST — как называть пути.',
      pills: ['app.get', ':id', 'req.query', 'express.json', 'Router', 'REST'],
      console: [['req.params.id', '"2"', 'string'], ['req.query.max', '"250"', 'string'], ['req.body', '{ title, price }', 'element'], ['res.status(201)', 'Created', 'number']],
      input: 'app.get("/menu/:id", handler)',
      caption: 'express',
    },
    end: {
      h1: 'Метод + путь =<br><em>маршрут.</em>',
      p: 'Express проверяет маршруты сверху вниз и вызывает первый подходящий. Параметры пути — в req.params, строки запроса — в req.query, тело — в req.body после express.json(). REST: ресурсы во множественном числе, действия — методами.',
      tags: ['app.get("/menu/:id", …)', 'app.use(express.json())', 'res.status(201).json(x)', 'express.Router()', 'app.use((req, res) => 404)'],
      next: 'middleware и слоёная архитектура: логгер, ошибки, контроллеры и сервисы.',
    },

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

    guess: {
      main: {
        prompt: 'что будет?', cols: 4,
        items: [['typeof req.params.id', '"string"', 'string'], ['req.body без express.json()', 'undefined', 'undefined'], ['404-обработчик первым', 'всё отвечает 404', 'error'], ['res.json дважды', '✗ headers already sent', 'error'],
          ['GET /menu?max=1 на app.get("/menu")', 'подходит', 'boolean'], ['app.post на GET-запрос', 'не подходит', 'boolean'], ['res.status(201) без .json', 'запрос висит', 'error'], ['Router с путём "/"', '= путь монтирования', 'string']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 1, notes: 'Node.js #3. В прошлый раз мы руками разбирали URL и тело. Express делает это за нас — но теперь вы знаете, что внутри. План: 5 — разминка, 30 — теория и схема, 35 — вместе, 15 — сами, 5 — итог.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>Node #2</em>', lead: 'Чистый http-сервер.', minutes: 2,
        code: 'if (req.url === "/menu" && req.method === "GET") {\n  sendJson(res, 200, menu);\n}\n// пришёл запрос GET /menu?max=250', question: 'Что произойдёт?', choices: ['вернётся меню', 'вернутся дешёвые', 'условие не сработает', 'ошибка сервера'], correct: 2,
        explain: 'req.url содержит ?max=250 — строка не совпала. Приходилось писать new URL(…). Express разбирает это сам: путь — отдельно, req.query — отдельно.', notes: 'Сегодня — меньше ручной работы.' },
      { type: 'theory', tag: 'express', section: 'Express', title: 'Было в Node — <em>стало в Express</em>', lead: 'Одно и то же, только короче.', minutes: 4,
        code: '// Node #2\nif (req.method === "GET" && path === "/menu") {\n  res.writeHead(200, { "Content-Type": "application/json…" });\n  res.end(JSON.stringify(menu));\n}\n\n// Express\nimport express from "express";\nconst app = express();\napp.get("/menu", (req, res) => {\n  res.json(menu);\n});\napp.listen(3000);',
        items: [['app.get', 'Метод + путь + обработчик — одной строкой.', 'route'], ['res.json', 'Content-Type и stringify — сам.', 'response helper'], ['Тот же HTTP', 'Внутри Express — тот же node:http.', 'framework']],
        notes: 'npm i express, типы — @types/express (уже в package.json).' },
      { type: 'express', tag: 'маршруты', section: 'Express', title: 'Как Express <em>ищет</em> маршрут', lead: 'Нажимайте «Следующий шаг»: какой маршрут ответит.', minutes: 6, steps: R.length, notes: 'Главное: порядок важен, 404 — последним. Метод + путь — вместе.' },
      { type: 'theory', tag: 'запрос', section: 'Данные запроса', title: 'params, query, <em>body</em>', lead: 'Три места, откуда приходят данные.', minutes: 5,
        code: 'app.use(express.json());              // без этого req.body = undefined\n\n// PATCH /menu/4?notify=true   тело: {"price":270}\napp.patch("/menu/:id", (req, res) => {\n  req.params.id;      // "4"     — из пути\n  req.query.notify;   // "true"  — из ?строки\n  req.body.price;     // 270     — из тела (JSON)\n\n  if (!drink) return res.status(404).json({ error: "Нет напитка" });\n  res.json(updated);   // 200 по умолчанию\n});',
        items: [['params', 'Обязательная часть пути: какой ресурс.', 'path params'], ['query', 'Необязательные уточнения: фильтр, страница.', 'query string'], ['body', 'Данные для создания и изменения.', 'request body']],
        notes: 'Всё из адреса — строки. Number() не забывайте.' },
      { type: 'cards', tag: 'REST', section: 'REST', title: 'REST — <em>договорённость</em>', lead: 'Как называть пути, чтобы API понимали без документации.', minutes: 4,
        cards: [
          ['GET', 'читать', '/notes · /notes/3', 'Список и один элемент. Ничего не меняет.', '200', '#5fa04e'],
          ['POST', 'создать', '/notes', 'Тело — новая запись. Ответ — созданная.', '201', '#61dafb'],
          ['PATCH', 'изменить часть', '/notes/3', 'Только переданные поля.', '200', '#f2a33a'],
          ['PUT', 'заменить', '/notes/3', 'Все поля целиком.', '200', '#7956f7'],
          ['DELETE', 'удалить', '/notes/3', 'Без тела в ответе.', '204', '#e5484d'],
        ],
        notes: 'Пути — существительные во множественном числе. Не /getNotes, а GET /notes.' },
      { type: 'theory', tag: 'Router', section: 'REST', title: 'Router — <em>группа маршрутов</em>', lead: 'Всё про один ресурс — в своём файле.', minutes: 3,
        code: '// notes.ts\nexport const notesRouter = express.Router();\nnotesRouter.get("/", …);         // GET  /api/notes\nnotesRouter.get("/:id", …);      // GET  /api/notes/3\nnotesRouter.post("/", …);        // POST /api/notes\n\n// app.ts\napp.use(express.json());\napp.use("/api/notes", notesRouter);\napp.use("/api/orders", ordersRouter);\napp.use((req, res) => res.status(404).json({ error: "Не найдено" }));',
        items: [['Монтирование', 'app.use(префикс, роутер) — пути внутри короче.', 'mount'], ['Файл на ресурс', 'notes.ts, orders.ts — команда не мешает друг другу.', 'modules'], ['Префикс /api', 'Отличает API от страниц и статики.', 'API prefix']],
        notes: 'В NestJS это станет контроллером: @Controller("notes").' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Что <em>будет</em>?', lead: 'Ученик отвечает — кликните по карточке.', minutes: 4, notes: 'Главные: body без express.json, 404 первым, params — строка.' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Ошибки в Express.', minutes: 4, notes: 'check:api показывает статус и тело — по ним сразу видно, что не так.' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>REST API меню</em>', lead: 'get, :id, query, express.json, POST, PATCH, DELETE, 404.', minutes: 35, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>API задач</em>', lead: 'Router, фильтр, PATCH против PUT, 204.', minutes: 15, notes: 'Спрашивайте: «какой метод и путь по REST?»' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: API заметок.' },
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
