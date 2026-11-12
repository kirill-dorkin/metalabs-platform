/* Node.js #4. Middleware и слоёная архитектура */
(() => {
  const CODE = 'function logger(req, res, next) {\n  console.log("[лог] " + req.method + " " + req.originalUrl);\n  next();\n}\nfunction requireKey(req, res, next) {\n  if (req.get("x-api-key") !== "secret")\n    return next(new HttpError(401, "Нужен ключ API"));\n  next();\n}\nfunction errorHandler(err, req, res, next) {\n  if (err instanceof HttpError)\n    return res.status(err.status).json({ error: err.message });\n  console.log("[ошибка] " + err.message);\n  res.status(500).json({ error: "Ошибка сервера" });\n}\nconst asyncHandler = (fn) => (req, res, next) => fn(req, res).catch(next);';
  const STAGES = ['logger', 'express.json()', 'requireKey', 'controller', 'service', 'repository', 'errorHandler'];
  // m: состояние каждой ступени — ok (прошёл), here (тут ответили), err (ошибка тут), skip (перепрыгнули), '' (не дошли)
  const L = [
    { req: 'GET /menu', m: ['ok', 'ok', '', 'ok', 'ok', 'here', ''], line: [1, 2, 3], res: '200 · 3 шт.', logs: ['[лог] GET /menu'], code: 200,
      say: 'Запрос идёт по цепочке: logger напечатал и вызвал next(), express.json() пропустил, контроллер → сервис → репозиторий достал данные, ответ ушёл обратно.', term: 'middleware chain' },
    { req: 'GET /menu/9', m: ['ok', 'ok', '', 'ok', 'err', 'skip', 'here'], line: [10, 11, 12], res: '404 · Нет напитка 9', logs: ['[лог] GET /menu/9'], code: 404,
      say: 'Сервис бросил HttpError(404). Express перепрыгнул всё остальное — сразу в обработчик ошибок с 4 аргументами. Он знает код и текст.', term: 'error middleware' },
    { req: 'POST /menu · без ключа', m: ['ok', 'ok', 'err', 'skip', 'skip', 'skip', 'here'], line: [5, 6, 7], res: '401 · Нужен ключ API', logs: ['[лог] POST /menu'], code: 401,
      say: 'requireKey стоит только на POST. Ключа нет — next(ошибка). До контроллера запрос даже не дошёл.', term: 'route middleware' },
    { req: 'POST /menu · ключ ✓', m: ['ok', 'ok', 'ok', 'ok', 'ok', 'here', ''], line: [8], res: '201 · Флэт уайт', logs: ['[лог] POST /menu'], code: 201,
      say: 'Ключ есть — next() без аргумента: «всё хорошо, дальше». Контроллер взял req.body, сервис проверил, репозиторий сохранил.', term: 'next()' },
    { req: 'GET /boom', m: ['ok', 'ok', '', 'err', 'skip', 'skip', 'here'], line: [13, 14], res: '500 · Ошибка сервера', logs: ['[лог] GET /boom', '[ошибка] Сломалось'], code: 500,
      say: 'Неожиданная ошибка (не HttpError): лог для разработчика, а клиенту — общий 500 без подробностей. Сервер продолжает работать.', term: '500 Internal Server Error' },
    { req: 'GET /crash · async без обёртки', m: ['ok', 'ok', '', 'err', '', '', ''], line: [16], res: '… ждёт до таймаута', logs: ['[лог] GET /crash', 'UnhandledPromiseRejection'], code: 0,
      say: 'Express 4 не видит ошибки внутри async-функции: Promise отклонён, а next(err) никто не вызвал. Ответа нет — запрос висит.', term: 'unhandled rejection' },
    { req: 'GET /crash · asyncHandler', m: ['ok', 'ok', '', 'err', 'skip', 'skip', 'here'], line: [16, 13, 14], res: '500 · Ошибка сервера', logs: ['[лог] GET /crash', '[ошибка] База недоступна'], code: 500,
      say: 'asyncHandler ловит отклонённый Promise и передаёт его в next(err) — дальше всё как с обычной ошибкой.', term: 'async error handling' },
  ];

  window.LESSON = {
    track: 'node', n: 4, title: 'Middleware и слоёная архитектура',
    methods: ['use', 'next', 'status', 'json', 'get', 'set', 'Router', 'catch', 'asyncHandler', 'validate', 'requireKey', 'logger', 'errorHandler', 'notFound'],
    materials: {
      joint: { title: 'Вместе: меню по слоям', files: ['src/app.ts', 'src/check.ts', 'src/main.ts', 'package.json'] },
      solo: { title: 'Самостоятельно: задачи по слоям', files: ['src/app.ts', 'src/middleware/errors.ts', 'src/todos/todos.repository.ts', 'src/check.ts'] },
      homework: { title: 'Домашнее задание: API по слоям', files: ['src/app.ts', 'src/products/products.repository.ts', 'src/middleware/errors.ts', 'src/check.ts'] },
    },
    platform: {
      homework: `«API по слоям»

API заказов на Express, разложенный по слоям: маршруты → контроллер → сервис → репозиторий. Асинхронный репозиторий товаров (как база данных), обёртка asyncHandler, middleware-фабрика проверки тела, ключ API для изменений, правила склада (409), отмена заказа с возвратом товара и общий обработчик ошибок.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm run dev — http://localhost:3000
4. Проверка: во втором терминале npm run check:api — сравните строки с «Проверка:».
5. ТЗ — в src/app.ts. Проверка типов: npm run check.

Что нужно сделать (10 шагов):
• asyncHandler и validate(check);
• товары: сервис, маршруты через asyncHandler;
• заказы: репозиторий, сервис с правилами склада, маршруты с ключом;
• отмена заказа возвращает товар;
• ошибка в async — 500, а не зависший запрос; 404.

В конце app.ts письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Слои<br><span>и цепочки</span>',
      sub: 'Middleware — звенья, через которые проходит каждый запрос. Слои — порядок в коде: маршруты, контроллер, сервис, данные. Ошибки — в одном месте.',
      pills: ['(req, res, next)', 'logger', 'errorHandler', 'HttpError', 'controller · service', 'asyncHandler'],
      console: [['next()', 'дальше', 'string'], ['next(err)', '→ обработчик ошибок', 'error'], ['err.status', '404', 'number'], ['[лог]', 'GET /menu', 'string']],
      input: 'app.use(logger)',
      caption: 'middleware',
    },
    end: {
      h1: 'Каждый слой —<br><em>одна забота.</em>',
      p: 'Middleware получает (req, res, next): сделал своё — next(), беда — next(err). Обработчик ошибок с четырьмя аргументами — один на всё приложение. Маршруты → контроллер (HTTP) → сервис (правила) → репозиторий (данные).',
      tags: ['(req, res, next) => next()', 'next(new HttpError(401, …))', '(err, req, res, next)', 'routes → controller → service → repository', 'asyncHandler(fn)'],
      next: 'валидация, ошибки и безопасность — надёжный API.',
    },

    views: {
      // Путь запроса через middleware и слои
      layers(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, L.length - 1)), t = L[i];
        const LBL = { ok: '→ next()', here: 'ответил', err: '✗ ошибка', skip: 'пропущен', '': '' };
        const stages = STAGES.map((n, k) => '<div class="ly-stage ' + (t.m[k] || 'idle') + (k === 6 ? ' handler' : '') + (k >= 3 && k <= 5 ? ' layer' : '') + '"><code>' + n + '</code><span>' + LBL[t.m[k]] + '</span></div>').join('');
        const cls = t.code === 0 ? 'hang' : t.code < 400 ? 'ok' : 'err';
        return '<div class="pair ly-pair"><div class="pane left"><div class="pane-heading"><span>middleware</span><span>ШАГ ' + (i + 1) + ' / ' + L.length + '</span></div>' + h.codeWindow(CODE, { active: t.line }) + h.stepButtons(i, L.length) + '</div>'
          + '<div class="pane right"><div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>'
          + '<div class="ly-grid"><div class="ly-chain"><div class="ly-req">' + h.esc(t.req) + '</div>' + stages + '</div>'
          + '<div class="ly-side"><div class="ly-res ' + cls + '"><span class="caps">ответ</span><b>' + h.esc(t.res) + '</b></div><div class="ly-logs"><span class="caps">терминал сервера</span>' + t.logs.map((x) => '<code class="' + (x.startsWith('[ошибка]') || x.startsWith('Unhandled') ? 'bad' : '') + '">' + h.esc(x) + '</code>').join('') + '</div></div></div></div></div>';
      },
    },

    guess: {
      main: {
        prompt: 'что будет?', cols: 4,
        items: [['middleware без next()', 'запрос висит', 'error'], ['next(err)', '→ обработчик ошибок', 'error'], ['обработчик ошибок с 3 аргументами', 'Express не считает его обработчиком', 'error'], ['throw в синхронном маршруте', 'поймает errorHandler', 'boolean'],
          ['throw в async без обёртки', 'запрос висит', 'error'], ['logger после маршрутов', 'не печатает', 'error'], ['res.json в сервисе', '✗ сервис не знает про HTTP', 'error'], ['/:id раньше /stats', '"stats" станет id', 'error']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 1, notes: 'Node.js #4. Express-приложение из прошлого урока растёт: всё в одном файле — тяжело. Сегодня — middleware и слои. Это ровно то, что NestJS сделает «из коробки». План: 5 — разминка, 30 — теория и схема, 35 — вместе, 15 — сами, 5 — итог.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>Express</em>', lead: 'Node #3.', minutes: 2,
        code: 'const app = express();\napp.post("/menu", (req, res) => {\n  res.json(req.body);\n});\napp.use(express.json());', question: 'Что вернёт POST с JSON-телом?', choices: ['то же тело', 'пустой ответ', 'ошибку 500', '{}'], correct: 1,
        explain: 'express.json() подключён ПОСЛЕ маршрута — до маршрута он не дошёл, req.body = undefined, res.json(undefined) — пусто. Порядок middleware решает всё.', notes: 'Это мост к сегодняшней теме: express.json() — тоже middleware.' },
      { type: 'theory', tag: 'middleware', section: 'Middleware', title: 'Middleware — <em>звено цепочки</em>', lead: 'Функция с тремя аргументами. Сделала своё — передала дальше.', minutes: 5,
        code: 'function logger(req: Request, res: Response, next: NextFunction) {\n  console.log("[лог] " + req.method + " " + req.originalUrl);\n  next();                                // дальше по цепочке\n}\n\napp.use(logger);                         // для всех запросов\napp.use(express.json());                 // тоже middleware!\nmenuRouter.post("/", requireKey, controller.create);   // только тут\n\n// три варианта для любого middleware:\n//   next()        — всё хорошо, дальше\n//   next(err)     — беда → обработчик ошибок\n//   res.json(…)   — ответил сам, цепочка закончилась',
        items: [['app.use', 'Для всех запросов, по порядку подключения.', 'global middleware'], ['В маршруте', 'Между путём и обработчиком — только для него.', 'route middleware'], ['next', 'Забыли вызвать — запрос висит.', 'next()']],
        notes: 'Примеры из жизни: логи, CORS, ключи, разбор тела, лимиты запросов.' },
      { type: 'layers', tag: 'цепочка', section: 'Middleware', title: 'Путь <em>запроса</em>', lead: 'Нажимайте «Следующий шаг»: через что проходит запрос и где ловится ошибка.', minutes: 6, steps: L.length, notes: 'Главное: ошибка перепрыгивает всё до обработчика ошибок. И async без обёртки — висит.' },
      { type: 'theory', tag: 'ошибки', section: 'Ошибки', title: 'Ошибки — <em>в одном месте</em>', lead: 'Бросаем где угодно, отвечаем в одном обработчике.', minutes: 5,
        code: 'export class HttpError extends Error {\n  constructor(public status: number, message: string) { super(message); }\n}\n// сервис — просто бросает\nif (!drink) throw new HttpError(404, "Нет напитка " + id);\n\n// app.ts — в самом конце\napp.use((req, res, next) => next(new HttpError(404, "Не найдено")));\napp.use((err: Error, req: Request, res: Response, next: NextFunction) => {\n  if (err instanceof HttpError)\n    return res.status(err.status).json({ error: err.message });\n  console.log("[ошибка] " + err.message);   // для нас\n  res.status(500).json({ error: "Ошибка сервера" });   // для клиента\n});',
        items: [['HttpError', 'Ошибка, которая знает свой HTTP-код.', 'custom error'], ['4 аргумента', 'По ним Express узнаёт обработчик ошибок.', 'error handler'], ['500 без подробностей', 'Клиенту не показываем внутренности сервера.', 'safe errors']],
        notes: 'В NestJS это будет HttpException и фильтры исключений (Nest #5).' },
      { type: 'cards', tag: 'слои', section: 'Слои', title: 'Четыре <em>слоя</em>', lead: 'Каждый слой знает только о соседе снизу.', minutes: 4,
        cards: [
          ['routes', 'пути', 'GET /menu → list', 'Какой путь — какой контроллер, какие middleware.', 'menu.routes.ts', '#61dafb'],
          ['controller', 'HTTP', 'req → сервис → res', 'Достаёт данные из req, отвечает res. Правил не знает.', 'menu.controller.ts', '#f2a33a'],
          ['service', 'правила', 'проверки · 404 · склад', 'Бизнес-логика. Не знает про req и res.', 'menu.service.ts', '#7956f7'],
          ['repository', 'данные', 'findAll · create', 'Хранит и достаёт. Сегодня массив, завтра база.', 'menu.repository.ts', '#5fa04e'],
        ],
        notes: 'Спросите: «что поменяется, когда массив заменим базой данных?» — только репозиторий.' },
      { type: 'theory', tag: 'async', section: 'Слои', title: 'async и <em>валидация</em>', lead: 'Два помощника, которые нужны в каждом API.', minutes: 4,
        code: '// Express 4 не ловит ошибки async-функций — оборачиваем\nexport const asyncHandler = (fn) =>\n  (req, res, next) => { fn(req, res).catch(next); };\n\nrouter.get("/", asyncHandler(async (req, res) => {\n  res.json(await productsService.list());\n}));\n\n// фабрика: возвращает middleware с нужной проверкой\nexport const validate = (check: (body: any) => string | null) =>\n  (req, res, next) => {\n    const msg = check(req.body ?? {});\n    msg ? next(new HttpError(400, msg)) : next();\n  };\nrouter.post("/", validate(checkOrder), asyncHandler(create));',
        items: [['asyncHandler', 'Отклонённый Promise → next(err).', 'async wrapper'], ['Фабрика', 'Функция, которая создаёт middleware.', 'middleware factory'], ['Порядок', 'ключ → проверка тела → обработчик.', 'pipeline']],
        notes: 'В Express 5 async ловится сам. В NestJS — тоже. Но понимать, почему, — важно.' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Что <em>будет</em>?', lead: 'Ученик отвечает — кликните по карточке.', minutes: 4, notes: 'Главные: без next, 3 аргумента у обработчика ошибок, async без обёртки.' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Ошибки с middleware и слоями.', minutes: 4, notes: 'Лог «[лог]» сразу показывает, дошёл ли запрос.' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>меню по слоям</em>', lead: 'logger, репозиторий, HttpError, сервис, контроллер, обработчик ошибок, ключ.', minutes: 35, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>задачи по слоям</em>', lead: 'X-Request-Id, сервис, контроллер, маршруты, /stats до /:id.', minutes: 15, notes: 'Спрашивайте: «в каком слое это должно быть?»' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: API по слоям.' },
    ],

    bugs: [
      { title: 'Запрос висит', problem: 'Подключили логгер — и все запросы повисли.', ask: 'Чего не хватает в middleware?', bad: 'function logger(req, res, next) {\n  console.log(req.method, req.url);\n}', good: 'function logger(req, res, next) {\n  console.log(req.method, req.url);\n  next();\n}', why: 'Без next() и без ответа цепочка обрывается.' },
      { title: 'Ошибки не ловятся', problem: 'Написали обработчик ошибок, а Express его не вызывает.', ask: 'Сколько аргументов должно быть у обработчика ошибок?', bad: 'app.use((err, req, res) => {\n  res.status(500).json(…);\n});', good: 'app.use((err, req, res, next) => {\n  res.status(500).json(…);\n});', why: 'Express узнаёт обработчик ошибок по ЧЕТЫРЁМ аргументам.' },
      { title: 'async висит', problem: 'Сервис бросил ошибку — и запрос висит.', ask: 'Видит ли Express 4 ошибку в async-функции?', bad: 'router.get("/", async (req, res) => {\n  res.json(await service.list());   // бросил\n});', good: 'router.get("/", asyncHandler(async (req, res) => {\n  res.json(await service.list());\n}));', why: 'Express 4 не видит отклонённый Promise.' },
      { title: 'Сервис знает про HTTP', problem: 'Сервис отвечает клиенту сам, и его не переиспользовать.', ask: 'Чьё это дело — отвечать по HTTP?', bad: 'get(id, res) {\n  if (!drink) return res.status(404).json(…);\n}', good: 'get(id) {\n  if (!drink) throw new HttpError(404, "Нет напитка");\n  return drink;\n}', why: 'Сервис — правила. Ответы — дело контроллера и обработчика ошибок.' },
      { title: 'Подробности наружу', problem: 'При ошибке клиент видит путь к файлам и строки кода.', ask: 'Что нельзя показывать наружу?', bad: 'res.status(500).json({ error: err.stack });', good: 'console.log("[ошибка] " + err.message);\nres.status(500).json({ error: "Ошибка сервера" });', why: 'Стек и пути к файлам — подсказка злоумышленнику.' },
      { title: '/stats — «нет задачи»', problem: 'Запрос /stats отвечает «Нет задачи NaN».', ask: 'Какой маршрут его перехватил?', bad: 'router.get("/:id", get);\nrouter.get("/stats", stats);\n// GET /stats → Нет задачи NaN', good: 'router.get("/stats", stats);\nrouter.get("/:id", get);', why: 'Маршруты проверяются по порядку — «:id» съест «stats».' },
    ],

    practice: {
      joint: {
        title: 'Меню по слоям', files: 'src/app.ts',
        tasks: [
          ['Логгер', 'middleware', 'НОВОЕ'],
          ['Репозиторий', 'данные', 'слой'],
          ['HttpError', 'код + текст', 'класс'],
          ['Сервис', 'правила', 'слой'],
          ['Контроллер', 'req ↔ сервис', 'слой'],
          ['Ошибки', '4 аргумента', 'НОВОЕ'],
          ['Ключ', 'route middleware', 'next(err)'],
          ['500', 'сервер жив', 'проверка'],
        ],
      },
      solo: {
        title: 'Задачи по слоям', files: 'src/app.ts',
        tasks: [
          ['Номер', 'X-Request-Id', 'middleware'],
          ['Сервис', 'правила', '404 · 400'],
          ['Контроллер', 'маршруты', 'сборка'],
          ['Создать', 'POST', '201 · 400'],
          ['Действие', '/:id/done', 'PATCH'],
          ['Удалить', 'DELETE', '204'],
          ['Фильтр', '?done', 'boolean'],
          ['Статистика', '/stats до /:id', 'порядок'],
        ],
      },
    },

    glossary: [
      ['Промежуточный обработчик', 'middleware', '«мидлвар»', '(req, res, next)'],
      ['Дальше', 'next()', '«некст»', 'передать по цепочке'],
      ['Цепочка', 'pipeline', '«пайплайн»', 'logger → json → маршрут'],
      ['Обработчик ошибок', 'error handler', '«эррор хендлер»', '(err, req, res, next)'],
      ['Своя ошибка', 'custom error', '«кастом эррор»', 'HttpError'],
      ['Слой', 'layer', '«слой»', 'controller · service'],
      ['Контроллер', 'controller', '«контроллер»', 'req ↔ сервис'],
      ['Сервис', 'service', '«сервис»', 'бизнес-логика'],
      ['Репозиторий', 'repository', '«репозиторий»', 'доступ к данным'],
      ['Бизнес-логика', 'business logic', '«бизнес-логика»', 'правила склада'],
      ['Разделение ответственности', 'separation of concerns', '«сепарейшн»', 'одна забота'],
      ['Фабрика', 'factory', '«фабрика»', 'validate(check)'],
      ['Конфликт', '409 Conflict', '«конфликт»', 'не хватает на складе'],
      ['Нет доступа', '401 Unauthorized', '«анаутхорайзд»', 'нужен ключ'],
    ],

    summary: [
      ['Middleware', 'chain', ['`(req, res, next) => { …; next(); }`.', '`app.use(mw)` — для всех, по порядку.', 'В маршруте — только для него.']],
      ['Ошибки', 'errors', ['`throw new HttpError(404, "…")`.', '`next(err)` из middleware.', 'Обработчик — 4 аргумента, в конце.']],
      ['Слои', 'layers', ['routes → controller → service → repository.', 'Сервис не знает req/res.', 'Репозиторий не знает правил.']],
      ['async', 'async', ['Express 4 не ловит async-ошибки.', '`asyncHandler(fn)` → `.catch(next)`.', 'Сервисы и репозитории — async.']],
      ['Проверки', 'validate', ['`validate(check)` — фабрика middleware.', '400 с понятным текстом.', 'Ключ → проверка → обработчик.']],
      ['Коды', 'codes', ['400 — плохие данные.', '401 — нет ключа, 404 — нет ресурса.', '409 — конфликт, 500 — наша ошибка.']],
    ],
    exceptions: [
      'Забыли next() — запрос висит.',
      'Обработчик ошибок без четвёртого аргумента не работает.',
      'Порядок app.use важен: logger и json — первыми, 404 и ошибки — последними.',
      'async-маршрут без обёртки не передаёт ошибку дальше.',
      'Клиенту — «Ошибка сервера», подробности — только в лог.',
      'Сервис не отвечает res — он бросает HttpError.',
      'Маршруты-«слова» (/stats) — выше «/:id».',
      'next(err) и res.json в одном middleware — двойной ответ.',
      'Репозиторий — единственный, кто знает, где лежат данные.',
      'Данные в памяти обнуляются при перезапуске сервера.',
    ],
  };
})();
