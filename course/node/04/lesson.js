/* Node.js #4. Middleware и слоёная архитектура
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0.
   23.12 доработан для новичков: пять тем с настоящим кодом практики (свой middleware, порядок подключения, ошибки в одном
   месте, слои, async-маршруты), каждая от знакомого из Node #3 и TS #5, с вопросом до и действием после. «Без кода» заново:
   заказ в кофейне проходит посты (касса, оплата, бариста), один и тот же бланк на шагах. Исправлен факт: async-ошибка
   без обёртки в Express 4 на Node 15+ не «вешает запрос», а останавливает весь сервер (проверено на Node 24 и Express 4.21).
   «Путь запроса», фабрика validate и «Почему не так» стали необязательными: в 40 минут объяснения они не входят.
   Практика и самостоятельная работа прежние.
   01.01: вместо «Печатаем код» проект урока «Хит-парад вечеринки», домашнее задание по ступени 3 (docs/PRACTICE.md). */
(() => {
  const CODE = 'function logger(req, res, next) {\n  console.log("[лог] " + req.method + " " + req.originalUrl);\n  next();\n}\nfunction requireKey(req, res, next) {\n  if (req.get("x-api-key") !== "secret")\n    return next(new HttpError(401, "Нужен ключ API"));\n  next();\n}\nfunction errorHandler(err, req, res, next) {\n  if (err instanceof HttpError)\n    return res.status(err.status).json({ error: err.message });\n  console.log("[ошибка] " + err.message);\n  res.status(500).json({ error: "Ошибка сервера" });\n}\nconst asyncHandler = (fn) => (req, res, next) => fn(req, res).catch(next);';
  const STAGES = ['logger', 'express.json()', 'requireKey', 'controller', 'service', 'repository', 'errorHandler'];
  // m: состояние каждой ступени: ok (прошёл), here (тут ответили), err (ошибка тут), skip (перепрыгнули), '' (не дошли)
  const L = [
    { req: 'GET /menu', m: ['ok', 'ok', '', 'here', 'ok', 'ok', ''], line: [1, 2, 3], res: '200 · 3 шт.', logs: ['[лог] GET /menu'], code: 200,
      say: 'logger записал запрос и вызвал next(), express.json() пропустил. Контроллер позвал сервис, сервис взял данные из хранилища, контроллер ответил.', term: 'middleware chain — цепочка middleware' },
    { req: 'GET /menu/9', m: ['ok', 'ok', '', 'ok', 'err', 'skip', 'here'], line: [10, 11, 12], res: '404 · Нет напитка 9', logs: ['[лог] GET /menu/9'], code: 404,
      say: 'Сервис не нашёл напиток и бросил HttpError(404). Express перепрыгнул всё остальное, сразу к обработчику ошибок: тот берёт код и текст из ошибки.', term: 'error handler — обработчик ошибок' },
    { req: 'POST /menu · без ключа', m: ['ok', 'ok', 'err', 'skip', 'skip', 'skip', 'here'], line: [5, 6, 7], res: '401 · Нужен ключ API', logs: ['[лог] POST /menu'], code: 401,
      say: 'requireKey стоит только на POST. Ключа нет: next(ошибка). До контроллера запрос не дошёл.', term: 'route middleware — middleware маршрута' },
    { req: 'POST /menu · ключ ✓', m: ['ok', 'ok', 'ok', 'here', 'ok', 'ok', ''], line: [8], res: '201 · Флэт уайт', logs: ['[лог] POST /menu'], code: 201,
      say: 'Ключ есть: next() без аргумента, запрос идёт дальше. Контроллер взял req.body, сервис проверил, хранилище сохранило.', term: 'next() — пустить дальше' },
    { req: 'GET /boom', m: ['ok', 'ok', '', 'err', 'skip', 'skip', 'here'], line: [13, 14], res: '500 · Ошибка сервера', logs: ['[лог] GET /boom', '[ошибка] Сломалось'], code: 500,
      say: 'Неожиданная ошибка, не HttpError: подробности в терминал для разработчика, клиенту общий ответ 500. Сервер работает дальше.', term: '500 Internal Server Error — ошибка сервера' },
    { req: 'GET /crash · async без обёртки', m: ['ok', 'ok', '', 'err', '', '', ''], line: [16], res: '✗ сервер остановлен', logs: ['[лог] GET /crash', 'Error: База недоступна', 'процесс Node остановлен'], code: 0,
      say: 'Express 4 не видит ошибку внутри async-функции. Node считает её необработанной и останавливает весь сервер: ответа нет никому.', term: 'unhandled rejection — необработанная ошибка Promise' },
    { req: 'GET /crash · asyncHandler', m: ['ok', 'ok', '', 'err', 'skip', 'skip', 'here'], line: [16, 13, 14], res: '500 · Ошибка сервера', logs: ['[лог] GET /crash', '[ошибка] База недоступна'], code: 500,
      say: 'asyncHandler ловит отклонённый Promise и передаёт ошибку в next(err). Дальше всё как с обычной ошибкой: 500, сервер жив.', term: 'async wrapper — обёртка' },
  ];

  window.LESSON = {
    track: 'node', n: 4, title: 'Middleware и слоёная архитектура', standard: 2,
    methods: ['use', 'next', 'status', 'json', 'get', 'set', 'Router', 'catch', 'asyncHandler', 'validate', 'requireKey', 'logger', 'errorHandler', 'notFound'],
    materials: {
      joint: { title: 'Практика: меню по слоям', files: ['src/app.ts', 'src/check.ts', 'src/main.ts', 'package.json'] },
      solo: { title: 'Дополнительно: задачи по слоям', files: ['src/app.ts', 'src/middleware/errors.ts', 'src/todos/todos.repository.ts', 'src/check.ts'] },
      homework: { title: 'Домашнее задание: API по слоям', files: ['src/app.ts', 'src/products/products.repository.ts', 'src/orders/orders.repository.ts', 'src/middleware/errors.ts', 'src/check.ts'] },
    },
    platform: {
      homework: `«API по слоям»

Сервер магазина на Express, разложенный по слоям: маршруты с контроллерами, сервисы с правилами, хранилища с данными. Заказ уменьшает остаток на складе, отмена возвращает товар, ошибка в async-маршруте не роняет сервер.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Задание лежит в src/app.ts. Сначала сделайте шаг 1: до него сервер не запустится, функции createApp ещё нет.
4. Запуск: npm run dev, адрес http://localhost:3000
5. Проверка: во втором терминале npm run check:api. Сравните строки с «Проверка».
6. Проверка типов: npm run check, должно быть 0 ошибок.

Что нужно сделать (7 шагов). Файлы уже созданы, код в них пишете сами:
• шаг 1: собрать приложение, подключить всё в верном порядке;
• шаг 2: обёртка asyncHandler, ошибка async-маршрута даёт ответ 500;
• шаг 3: маршруты товаров на готовом сервисе;
• шаг 4: ключ и свой middleware, который проверяет тело заказа;
• шаг 5: создать заказ, правила склада в сервисе;
• шаг 6: список заказов и один заказ;
• шаг 7: отмена заказа возвращает товар на склад.
Бонус по желанию: фабрика validate и привоз товара.

В конце app.ts письменно ответьте на 3 вопроса.
Если что-то забыли, откройте презентацию урока или шпаргалку SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение: главное по теме одной строкой, его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Написать свой middleware', 'mw', 'Middleware это функция `(req, res, next)`: `next()` пускает дальше'],
        ['Подключить middleware в нужном порядке', 'order', 'Запрос идёт по `app.use` сверху вниз, 404 стоит последним'],
        ['Собрать ошибки в одном обработчике', 'errors', '`HttpError` несёт статус, обработчик ошибок узнают по 4 параметрам'],
        ['Разложить код сервера по слоям', 'layers', 'Маршрут, контроллер, сервис, хранилище: у каждого слоя одно дело'],
        ['Передать ошибку async-обработчика в next', 'async', '`asyncHandler` ловит ошибку async-функции и отдаёт её в `next`'],
      ],
    },
    end: {
      next: 'Node.js #5: проверка тела запроса схемой zod, защита сервера и секреты в .env.',
    },

    // «Без кода» (шаблон движка scene): заказ в кофейне проходит посты по очереди. Один и тот же бланк на шагах 1 и 2:
    // все посты пройдены → заказ остановлен на оплате. Касса это logger, оплата это requireKey, бариста это маршрут
    scene: { main: {
      steps: [
        { art: 'form', big: true, label: 'Пост за постом', title: 'ПУТЬ ЗАКАЗА', rows: [['Касса', 'записала ✓'], ['Оплата', 'есть ✓'], ['Бариста', 'готовит']], edit: 3,
          say: 'Заказ в кофейне проходит посты по очереди: касса записала, оплату проверили, бариста готовит. Каждый пост передаёт заказ дальше.' },
        { art: 'form', big: true, label: 'Стоп на оплате', title: 'ПУТЬ ЗАКАЗА', rows: [['Касса', 'записала ✓'], ['Оплата', 'нет'], ['Бариста', '']], stop: 2,
          say: 'Оплаты нет: этот пост сам отвечает гостю «сначала оплатите». До бариста заказ не доходит.' },
        { art: 'editor', label: 'В Express', ok: true, lines: ['app.use(logger);', 'app.use(requireKey);', 'app.get("/menu", list);'], bad: [2, 8, 18], tip: 'пустит дальше или ответит 401',
          say: 'В Express такой пост называется middleware. Это функция: она вызывает next(), чтобы пустить запрос дальше, или отвечает сама.' },
      ],
      sum: 'Запрос проходит middleware по очереди: next() пускает дальше, ответ останавливает.',
      term: 'middleware — промежуточный обработчик',
    } },

    guess: {
      // «Как думаете» перед темой 2: порядок строк решает, кто увидит запрос. Код карточки не длиннее 4 строк
      order: {
        prompt: 'что будет?', cols: 2, file: 'app.ts',
        items: [
          ['app.get("/menu", list);\napp.use(logger);\n// пришёл GET /menu', 'ничего', 'undefined', 'Что запишет `logger`?', 'Маршрут `/menu` ответил первым. До `logger`, который ниже, запрос не дошёл.'],
          ['app.use(logger);\napp.get("/menu", list);\n// пришёл GET /menu', '[лог] GET /menu', 'string', 'Что запишет `logger`?', '`logger` выше маршрута: сначала запись и `next()`, потом ответ меню.'],
          ['app.use((req, res) => res.status(404).json(…));\napp.get("/menu", list);\n// пришёл GET /menu', '404', 'error', 'Что получит клиент?', 'Ответ «не найдено» стоит первым и отвечает на любой запрос. До маршрута меню очередь не доходит.'],
          ['app.get("/menu", list);\napp.post("/menu", requireKey, create);\n// пришёл GET /menu без ключа', '200 и меню', 'string', 'Что получит клиент?', '`requireKey` стоит только в маршруте POST. Запрос GET через него не идёт.'],
        ],
      },
    },

    views: {
      // Путь запроса через middleware и слои: повторение всех тем на одном экране
      layers(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, L.length - 1)), t = L[i];
        // у middleware «прошёл» значит next(), у слоя значит «его вызвали»
        const LBL = (k, m) => ({ ok: k < 3 ? '→ next()' : '✓ вызван', here: 'ответил', err: '✗ ошибка', skip: 'пропущен', '': '' })[m];
        const stages = STAGES.map((n, k) => '<div class="ly-stage ' + (t.m[k] || 'idle') + (k === 6 ? ' handler' : '') + (k >= 3 && k <= 5 ? ' layer' : '') + '"><code>' + n + '</code><span>' + LBL(k, t.m[k]) + '</span></div>').join('');
        const cls = t.code === 0 ? 'hang' : t.code < 400 ? 'ok' : 'err';
        return '<div class="pair ly-pair"><div class="pane left"><div class="pane-heading"><span>middleware</span><span>ШАГ ' + (i + 1) + ' / ' + L.length + '</span></div>' + h.codeWindow(CODE, { active: t.line }) + h.stepButtons(i, L.length) + '</div>'
          + '<div class="pane right"><div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>'
          + '<div class="ly-grid"><div class="ly-chain"><div class="ly-req">' + h.esc(t.req) + '</div>' + stages + '</div>'
          + '<div class="ly-side"><div class="ly-res ' + cls + '"><span class="caps">ответ</span><b>' + h.esc(t.res) + '</b></div><div class="ly-logs"><span class="caps">терминал сервера</span>' + t.logs.map((x) => '<code class="' + (/^(\[ошибка\]|Error|процесс)/.test(x) ? 'bad' : '') + '">' + h.esc(x) + '</code>').join('') + '</div></div></div></div></div>';
      },
    },

    slides: [
      { self: 'Тема урока: как устроен сервер на Express изнутри. Свой middleware, порядок подключения, ошибки в одном месте, слои кода и ошибки async-маршрутов.\n\nНа обложке пять умений: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1,
        notes: 'Прочитайте вслух пять пунктов. В Node #3 весь сервер жил в одном файле app.ts. Сегодня раскладываем его по местам, как в настоящем проекте.' },
      { self: 'Разминка по уроку Node #3: express.json() разбирает тело, но только для маршрутов, которые стоят после него. Здесь он ниже маршрута, поэтому req.body пустой, и ответ пустой.\n\nexpress.json() подключали через app.use. Сегодня такие функции назовём middleware и разберём, почему порядок важен.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>Express</em>', lead: 'Урок Node #3: express.json().', minutes: 2, file: 'app.ts',
        code: 'const app = express();\napp.post("/menu", (req, res) => {\n  res.json(req.body);\n});\napp.use(express.json());',
        question: 'Что вернёт POST с JSON-телом?', choices: ['То же тело', 'Пустой ответ', 'Ошибку 500', '{}'], correct: 1,
        explain: 'Маршрут стоит выше express.json(): когда запрос дошёл до него, тело ещё не разобрано, req.body пустой. Порядок строк важен.',
        notes: 'Голосование. Проверено на Express 4: ответ 200 с пустым телом. Мостик: «express.json() это чужой middleware, сегодня напишем свой».' },
      { self: 'Разминка по уроку TS #5: класс-наследник через extends получает всё от родителя и добавляет своё.\n\nСегодня так сделаем свою ошибку HttpError: это обычный Error и ещё код статуса.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>extends</em>', lead: 'Урок TS #5: наследование.', minutes: 2,
        code: 'class User { name = "Ая"; }\nclass Admin extends User { canBan = true; }\nconst a = new Admin();', question: 'Что есть у a?',
        choices: ['name и canBan', 'Только canBan', 'Только name', 'Ничего'], correct: 0,
        explain: 'Наследник получает всё от родителя и добавляет своё. HttpError получит всё от Error (текст ошибки) и добавит status.', notes: 'Голосование. Мостик к теме 3: «своя ошибка тоже будет наследником».' },

      // ── «Без кода»
      { self: 'Заказ в кофейне проходит посты: касса записала, оплату проверили, бариста готовит. Любой пост может остановить заказ и ответить гостю сам.\n\nЗапрос к серверу проходит middleware так же. next() пускает к следующему, ответ останавливает цепочку.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Middleware <em>пропускает или отвечает</em>',
        lead: 'Запрос проходит посты по очереди.', minutes: 2,
        notes: 'Без кода. Касса это logger (записала и пропустила), оплата это requireKey (может остановить), бариста это маршрут (готовит ответ). Спросите: «что будет, если кассир записал заказ и забыл передать дальше?» Гость стоит и ждёт. Так и забытый next().' },

      // ── Тема 1. Свой middleware
      { self: 'express.json() из Node #3 это middleware, который написали за нас. Свой пишется так же: функция с тремя параметрами req, res и next. RequestHandler это тип из Express для такой функции, его берут через import type (TS #2).\n\nlogger пишет в терминал метод и путь запроса (req.originalUrl) и вызывает next(): «пустить дальше». requireKey проверяет заголовок x-api-key (req.get читает заголовок запроса). Ключа нет: отвечает 401 сам, и цепочка заканчивается.\n\napp.use подключает middleware для всех запросов. В маршруте его ставят между путём и обработчиком: тогда он работает только для этого маршрута.',
        id: 'mw', focus: [[1, 5], [7, 11], [13, 14]], type: 'theory', tag: 'тема 1 из 5', section: 'Middleware', title: 'Свой <em>middleware</em>',
        lead: 'Пост на пути запроса.', minutes: 3, file: 'app.ts',
        code: 'import type { RequestHandler } from "express";\nconst logger: RequestHandler = (req, res, next) => {\n  console.log("[лог] " + req.method + " " + req.originalUrl);\n  next();   // пустить дальше\n};\n\nconst requireKey: RequestHandler = (req, res, next) => {\n  if (req.get("x-api-key") !== "secret")\n    return res.status(401).json({ error: "Нужен ключ API" });\n  next();\n};\n\napp.use(logger);                           // все запросы\nmenuRouter.post("/", requireKey, create);  // только POST',
        items: [['Пустить дальше', '`next()` передаёт запрос следующему.', 'next — следующий'], ['Пустить или ответить', 'Нет ключа: 401. Есть: `next()`.', 'middleware — промежуточный обработчик'], ['Где подключить', '`app.use`: все запросы. В маршруте: только он.', 'route middleware — для маршрута']],
        notes: 'RequestHandler это тип из Express: функция (req, res, next). В ТЗ практики то же записано функцией с типами Request, Response, NextFunction: их тоже берут через import type из express. req.originalUrl это путь запроса целиком, вместе с ?. Спросите: «что будет без return перед res.status?» Ответ уйдёт, а код дойдёт до next(), и Express попробует ответить второй раз.' },
      { self: 'Попробуйте сами: middleware не пускает к созданию напитка запрос без названия.\n\nВспомните код статуса из Node #3 для неверных данных.', type: 'try', tag: 'пропуски', section: 'Middleware',
        title: 'Проверка <em>названия</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// middleware requireTitle:\n//   в теле нет title: ответ 400 и стоп\n//   иначе пустить дальше\n// подключить только к POST /menu']],
        file: 'menu.routes.ts', task: 'Что вписать вместо каждого ___?',
        how: 'const requireTitle: RequestHandler = (req, res, next) => {\n  if (!req.body.title)\n    return res.status(___).json({ error: "Нужно название" });\n  ___();\n};\nmenuRouter.post("/", ___, create);',
        answer: 'const requireTitle: RequestHandler = (req, res, next) => {\n  if (!req.body.title)\n    return res.status(400).json({ error: "Нужно название" });\n  next();\n};\nmenuRouter.post("/", requireTitle, create);',
        lines: [['400', 'неверные данные: ответ и стоп.'], ['next()', 'название есть: пустить к create.'], ['requireTitle', 'между путём и обработчиком: только для POST.']],
        notes: 'Доп. вопрос: «а если подключить через app.use(requireTitle)?» Тогда и GET /menu без тела получит 400: проверка встанет на все запросы.' },

      // ── Тема 2. Порядок подключения
      { self: 'Новое: от порядка строк зависит, кто увидит запрос. Подумайте над каждой карточкой и только потом откройте её.', type: 'guess', demo: 'order',
        tag: 'как думаете', section: 'Порядок', title: 'Кто увидит <em>запрос</em>?', lead: 'Express идёт по строкам app.ts сверху вниз.', minutes: 2,
        notes: 'Пусть 2–3 человека скажут версии до открытия. Главное в первой и третьей карточке: кто ответил первым, дальше запрос не пускает.' },
      { self: 'Express передаёт запрос по app.use и маршрутам в том порядке, в каком они написаны в app.ts.\n\nПоэтому logger и express.json() стоят первыми: они должны сработать до маршрутов. Маршрут, который ответил, дальше запрос не пускает.\n\nОтвет 404 стоит последним: до него доходит только запрос, на который никто не ответил.',
        id: 'order', focus: [[3, 4], [5, 5], [7, 10]], type: 'theory', tag: 'тема 2 из 5', section: 'Порядок', title: 'Порядок <em>подключения</em>',
        lead: 'Сверху вниз по app.ts.', minutes: 3, file: 'app.ts',
        code: 'const app = express();\n\napp.use(logger);               // записать каждый запрос\napp.use(express.json());       // разобрать тело\napp.use("/menu", menuRouter);  // маршруты меню\n\n// сюда доходит, только если никто не ответил\napp.use((req, res) => {\n  res.status(404).json({ error: "Не найдено" });\n});\n\napp.listen(3000);',
        items: [['Общие первыми', '`logger` и `express.json()` до маршрутов.', 'global middleware — общий'], ['Ответил, значит стоп', 'Ниже этот запрос уже не пойдёт.', 'pipeline — цепочка'], ['404 последним', 'Сюда доходит запрос без ответа.', 'fallback — запасной ответ']],
        notes: 'Роутер и 404 знакомы по Node #3. В теме 3 после 404 встанет ещё одна строка: обработчик ошибок, он самый последний.' },
      { self: 'Проверьте себя: logger подключён после маршрутов. На GET /menu он молчит, а на GET /nope пишет строку. Почему?', type: 'quiz', vote: true, tag: 'проверка', section: 'Порядок',
        title: 'Почему <em>logger молчит</em>?', lead: 'GET /menu без записи, GET /nope с записью.', minutes: 2, file: 'app.ts',
        code: 'app.use(express.json());\napp.use("/menu", menuRouter);\napp.use(logger);\napp.use(notFound);   // ответ 404',
        question: 'Почему на GET /menu нет записи?',
        choices: ['Роутер меню ответил раньше, чем запрос дошёл до logger', 'logger записывает только ошибки', 'express.json() перехватил запрос', 'logger работает только с app.get'], correct: 0,
        explain: 'На GET /menu ответил роутер меню, и дальше запрос не пошёл. GET /nope никто не обработал: он дошёл до logger, потом до 404. Поэтому logger ставят первым.',
        notes: 'Голосование. Проверено на Express 4. Если спорят, вернитесь к карточкам «Как думаете».' },

      // ── Тема 3. Ошибки в одном месте
      { self: 'Проверьте себя до объяснения: маршрут бросил ошибку, а своего обработчика ошибок в app.ts нет. Что получит клиент?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Обработчик ошибок', title: 'Ошибка <em>без обработчика</em>', lead: 'Пришёл GET /menu/9, напитка 9 нет.', minutes: 2, file: 'app.ts',
        code: 'app.get("/menu/:id", (req, res) => {\n  const drink = menu.find((d) => d.id === Number(req.params.id));\n  if (!drink) throw new Error("Нет напитка");\n  res.json(drink);\n});',
        question: 'Что получит клиент на GET /menu/9?', choices: ['HTML-страницу 500 с путями к файлам сервера', 'JSON с ошибкой и кодом 404', 'Ничего: сервер выключится', 'Ответ 200 с пустым телом'], correct: 0,
        explain: 'Express ловит ошибку сам и отвечает своей HTML-страницей 500, а в режиме разработки (сервер запускается так по умолчанию) ещё и со стеком: путями к файлам и номерами строк. Клиенту нужен понятный JSON, а внутренности сервера показывать нельзя.',
        notes: 'Голосование до объяснения. Проверено на Express 4: статус 500, HTML со стеком. Сервер не выключается: обычную ошибку Express ловит. С async-ошибкой так не будет, это тема 5.' },
      { self: 'HttpError это ошибка, которая знает свой код статуса. Её делают наследником Error, как в разминке. public status в конструкторе сразу создаёт поле status (TS #5).\n\nСервис просто бросает её: throw new HttpError(404, …). Middleware отдаёт её через next(err). Express сразу прыгает к обработчику ошибок.\n\nОбработчик ошибок стоит в app.ts самым последним, после 404. Express узнаёт его по четырём параметрам: первый это ошибка. err instanceof HttpError проверяет, наша ли это ошибка. HttpError отвечает своим статусом, любая другая ошибка получает 500 без подробностей.',
        id: 'errors', focus: [[1, 5], [6, 6], [8, 14]], type: 'theory', tag: 'тема 3 из 5', section: 'Обработчик ошибок', title: 'Ошибки <em>в одном месте</em>',
        lead: 'Один обработчик на все ошибки.', minutes: 3, file: 'errors.ts',
        code: 'export class HttpError extends Error {\n  constructor(public status: number, message: string) {\n    super(message);\n  }\n}\nthrow new HttpError(404, "Нет напитка 9");   // в сервисе\n\nconst errorHandler: ErrorRequestHandler = (err, req, res, next) => {\n  if (err instanceof HttpError)\n    return res.status(err.status).json({ error: err.message });\n  console.log("[ошибка] " + err.message);\n  res.status(500).json({ error: "Ошибка сервера" });\n};\napp.use(errorHandler);   // самым последним',
        items: [['HttpError', 'Наследник `Error` с полем `status`.', 'custom error — своя ошибка'], ['Бросить', 'Сервис: `throw`. Middleware: `next(err)`.', 'next(err) — передать ошибку'], ['Четыре параметра', 'Первый: ошибка. Чужая: 500 без подробностей.', 'error handler — обработчик']],
        notes: 'ErrorRequestHandler это тип из Express для функции (err, req, res, next). instanceof знаком по TS #5: проверяет, создан ли объект этим классом. Подробности чужой ошибки пишем в терминал сервера (console.log), а не в ответ.' },
      { self: 'Попробуйте сами: допишите обработчик ошибок. Наша ошибка отвечает своим статусом, любая другая общим 500.', type: 'try', tag: 'пропуски', section: 'Обработчик ошибок',
        title: 'Допишите <em>обработчик ошибок</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// обработчик ошибок:\n//   HttpError: её статус и текст\n//   любая другая ошибка:\n//     500 «Ошибка сервера»']],
        file: 'errors.ts', task: 'Что вписать вместо каждого ___?',
        how: 'const errorHandler: ErrorRequestHandler = (___, req, res, next) => {\n  if (err instanceof ___)\n    return res.status(err.___).json({ error: err.message });\n  res.status(___).json({ error: "Ошибка сервера" });\n};',
        answer: 'const errorHandler: ErrorRequestHandler = (err, req, res, next) => {\n  if (err instanceof HttpError)\n    return res.status(err.status).json({ error: err.message });\n  res.status(500).json({ error: "Ошибка сервера" });\n};',
        lines: [['err', 'первый из четырёх параметров: сама ошибка.'], ['HttpError', 'наша ошибка: статус известен.'], ['err.status', 'статус из ошибки: 404, 401, 400.'], ['500', 'чужая ошибка: общий ответ без подробностей.']],
        notes: 'Доп. вопрос: «сколько параметров, если убрать next?» Три, и Express примет функцию за обычный middleware: обработчик не сработает.' },

      // ── Тема 4. Слои
      { self: 'Проверьте себя до объяснения: в API десять маршрутов, и каждый сам ищет напитки в массиве. Меню переносят в базу данных. Сколько мест переписать?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Слои', title: 'Меню <em>переезжает в базу</em>', lead: 'Таких маршрутов десять, каждый ищет в массиве.', minutes: 2, file: 'menu.routes.ts',
        code: 'menuRouter.get("/:id", (req, res) => {\n  const drink = drinks.find((d) => d.id === Number(req.params.id));\n  if (!drink) return res.status(404).json({ error: "Нет напитка" });\n  res.json(drink);\n});',
        question: 'Меню переносят в базу данных. Сколько маршрутов переписать?',
        choices: ['Все десять', 'Один', 'Только app.ts, где подключён роутер', 'Только маршрут создания'], correct: 0,
        explain: 'Поиск в массиве повторён в каждом маршруте, значит меняется каждый. Если искать данные в одном месте, в хранилище, база данных меняет только его.',
        notes: 'Голосование до объяснения. Подводка: «сделаем так, чтобы при переезде менялось одно место».' },
      { self: 'Код сервера раскладывают по четырём файлам-слоям. На слайде три из них в одном окне, читаем снизу вверх, как идёт запрос.\n\nМаршрут: путь и метод, какой контроллер позвать. Контроллер: берёт данные из req, зовёт сервис, отвечает через res. Сервис: правила (нет напитка, значит 404), про req и res он не знает. Хранилище (repository): только достаёт и сохраняет данные.\n\nМеню переедет в базу данных: поменяется только хранилище.',
        id: 'layers', focus: [[14, 14], [9, 13], [1, 7], [3, 3]], type: 'theory', tag: 'тема 4 из 5', section: 'Слои', title: 'Слои <em>сервера</em>',
        lead: 'Один файл, одно дело.', minutes: 3, file: 'src/menu',
        code: 'export const menuService = {   // правила, без req и res\n  get(id: number) {\n    const drink = menuRepository.findById(id);   // хранилище\n    if (!drink) throw new HttpError(404, "Нет напитка " + id);\n    return drink;\n  },\n};\n\nexport const menuController = {   // HTTP: req → сервис → res\n  get(req: Request, res: Response) {\n    res.json(menuService.get(Number(req.params.id)));\n  },\n};\nmenuRouter.get("/:id", menuController.get);   // маршрут',
        items: [['Маршрут', 'Какой контроллер позвать.', 'routes — маршруты'], ['Контроллер', 'Взял из `req`, ответил через `res`.', 'controller — контроллер'], ['Сервис', 'Правила: нет напитка, значит 404.', 'service — сервис'], ['Хранилище', 'Только данные. Сейчас массив, потом база.', 'repository — хранилище']],
        notes: 'Читайте код снизу вверх, как идёт запрос: маршрут, контроллер, сервис, хранилище. Спросите: «где поменяется код, когда массив заменим базой данных?» Только в хранилище. «А где правило про скидку?» В сервисе. Это ровно шаги 2–5 практики.' },
      { self: 'Проверьте себя: в какой слой положить правило «скидка 10% от трёх чашек»?', type: 'quiz', vote: true, tag: 'проверка', section: 'Слои', title: 'Где <em>скидка</em>?',
        lead: 'Правило: скидка 10% от трёх чашек.', minutes: 2, question: 'В каком слое считать скидку?',
        choices: ['В сервисе', 'В контроллере', 'В хранилище', 'В маршрутах'], correct: 0,
        explain: 'Скидка это правило: место ему в сервисе. Контроллер только берёт данные из запроса и отвечает, хранилище только хранит, маршрут только выбирает контроллер.',
        notes: 'Голосование. Частая ошибка: «в контроллере». Спросите: «а если скидку надо проверить без HTTP, в тесте?» Сервис можно вызвать без req и res.' },

      // ── Тема 5. Ошибки async-маршрутов
      { self: 'Проверьте себя до объяснения: данные теперь в базе, поэтому сервис стал async. База не ответила, и в async-маршруте ошибка. Обёртки нет. Что будет в Express 4?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'async', title: 'Ошибка <em>в async-маршруте</em>', lead: 'Express 4, обработчик ошибок есть.', minutes: 2, file: 'menu.routes.ts',
        code: 'menuRouter.get("/", async (req, res) => {\n  res.json(await menuService.list());   // база не ответила\n});', question: 'Что будет, если база не ответила?',
        choices: ['Сервер остановится: ответа не будет никому', 'Обработчик ошибок ответит 500', 'Клиент получит 404', 'Ошибку пропустят, ответ 200'], correct: 0,
        explain: 'Express 4 не ловит ошибку внутри async-функции, до обработчика ошибок она не доходит. Node считает её необработанной и останавливает весь сервер.',
        notes: 'Голосование до объяснения. Проверено на Node 24 и Express 4.21: процесс завершается с ошибкой. На старом Node (до 15) запрос просто висел, поэтому в старых статьях пишут «висит».' },
      { self: 'asyncHandler это обёртка для async-маршрута. Маршрут отдают в asyncHandler(…), остальной код маршрута прежний. AsyncRoute в первой строке это тип: async-функция от req и res.\n\nВнутри: asyncHandler возвращает middleware, функцию (req, res, next) из темы 1. Она вызывает маршрут и ловит отклонённый Promise (тот, что завершился ошибкой) через .catch(next), как then и catch из JS #22.\n\nОшибка уходит в next, дальше обработчик ошибок из темы 3 отвечает 500. Сервер работает дальше.',
        id: 'async', focus: [[9, 12], [1, 5], [6, 7]], type: 'theory', tag: 'тема 5 из 5', section: 'async', title: 'Ошибки <em>async-маршрутов</em>',
        lead: 'Обёртка ловит ошибку.', minutes: 3, file: 'asyncHandler.ts',
        code: 'type AsyncRoute = (req: Request, res: Response) => Promise<unknown>;\n\n// обёртка: возвращает middleware\nconst asyncHandler = (fn: AsyncRoute): RequestHandler =>\n  (req, res, next) => {\n    fn(req, res).catch(next);   // ошибка → обработчик ошибок\n  };\n\n// маршрут заворачиваем в обёртку\nmenuRouter.get("/", asyncHandler(async (req, res) => {\n  res.json(await menuService.list());\n}));',
        items: [['Завернуть маршрут', 'Маршрут отдают в `asyncHandler(…)`.', 'async wrapper — обёртка'], ['Обёртка', 'Возвращает middleware, как в теме 1.', 'higher-order function — функция, которая возвращает функцию'], ['.catch(next)', 'Ошибка уходит в `next`, ответ 500.', 'catch — поймать ошибку']],
        notes: 'В Express 5 такая обёртка уже встроена. В проектах практики и домашнего задания Express 4, поэтому пишем её сами (шаг 2 домашнего задания).' },
      { self: 'Попробуйте сами: оберните async-маршрут, чтобы ошибка дошла до обработчика ошибок, а сервер не остановился.', type: 'try', tag: 'пропуски', section: 'async',
        title: 'Оберните <em>async-маршрут</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// маршрут GET /reviews (отзывы):\n//   async-функция\n//   ошибка должна дойти\n//   до обработчика ошибок']], file: 'reviews.routes.ts',
        task: 'Что вписать вместо каждого ___?',
        how: 'const asyncHandler = (fn: AsyncRoute): RequestHandler =>\n  (req, res, next) => { fn(req, res).catch(___); };\n\nreviewsRouter.get("/", ___(async (req, res) => {\n  res.json(await reviewsService.list());\n}));',
        answer: 'const asyncHandler = (fn: AsyncRoute): RequestHandler =>\n  (req, res, next) => { fn(req, res).catch(next); };\n\nreviewsRouter.get("/", asyncHandler(async (req, res) => {\n  res.json(await reviewsService.list());\n}));',
        lines: [['.catch(next)', 'ошибка уходит в next.'], ['asyncHandler(…)', 'обернуть async-маршрут.']],
        notes: 'Доп. вопрос: «а что сделает next(err)?» Передаст ошибку в обработчик с четырьмя параметрами из темы 3.' },

      // ── Необязательные: движок покажет, если останется время; ученик, который проходит урок сам, видит всегда
      { optional: true, self: 'Дополнительно (пригодится в бонусе домашнего задания). requireTitle из темы 1 проверяет только название. validate делает такой middleware под любое правило.\n\nПравило это функция: получает тело запроса и возвращает текст ошибки или null. validate(правило) возвращает готовый middleware: текст есть, значит next(new HttpError(400, текст)), иначе next(). Запись req.body ?? {} значит: тела нет, берём пустой объект.\n\nФункция, которая создаёт middleware, называется фабрикой.',
        type: 'theory', tag: 'дополнительно', section: 'async', title: 'Фабрика <em>validate</em>',
        lead: 'Одна функция делает проверку под любое правило.', minutes: 2, file: 'validate.ts', focus: [[1, 2], [4, 9], [11, 11]],
        code: '// правило: тело → текст ошибки или null\nconst needTitle = (b: any) => (b.title ? null : "Нужно название");\n\n// фабрика: получает правило, возвращает middleware\nconst validate = (check: (body: any) => string | null): RequestHandler =>\n  (req, res, next) => {\n    const msg = check(req.body ?? {});\n    msg ? next(new HttpError(400, msg)) : next();\n  };\n\nmenuRouter.post("/", validate(needTitle), asyncHandler(create));',
        items: [['Правило', 'Всё верно: `null`. Иначе текст ошибки.', 'check — проверка'], ['Фабрика', '`validate(правило)` возвращает middleware.', 'middleware factory — фабрика middleware'], ['В маршруте', 'Сначала проверка тела, потом обработчик.', 'pipeline — цепочка']],
        notes: 'Это бонус домашнего задания. В Node #5 вместо своих правил будет схема zod и validateBody(schema): та же фабрика.' },
      { optional: true, self: 'Повторение всех тем: пройдите по шагам путь запроса через цепочку. logger, разбор тела, проверка ключа, слои и обработчик ошибок. Смотрите, где цепочка останавливается и куда прыгает ошибка.', type: 'layers', tag: 'повторение', section: 'async', title: 'Путь запроса: <em>всё вместе</em>', lead: 'Нажимайте «Следующий шаг»: через что проходит запрос и где ловится ошибка.', minutes: 2, steps: L.length, notes: 'Повторение тем 1–5 на одном экране. Главное: ошибка перепрыгивает всё до обработчика ошибок. Async-ошибка без обёртки останавливает сервер.' },
      { optional: true, self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала смотрим статус и терминал сервера.', minutes: 2,
        notes: 'Каждый раз спрашивайте: «в каком порядке подключено? вызван ли next?»' },
      { type: 'type', project: 'Хит-парад вечеринки', tag: 'проект урока', section: 'Практика', title: 'Хит-парад <em>вечеринки</em>', lead: 'Гости ставят песни и голосуют, а правила пишете вы.', minutes: 16, self: 'Нажмите «Собрать проект»: код печатают поверх бледного образца. После каждого шага отправьте запросы в окне «Мой проект» и посмотрите, что ответил сервер и что он записал в терминал. Ответы записаны с настоящего сервера. В конце проект можно скачать и запустить у себя: там есть страница с хит-парадом.', notes: 'Каждый печатает в своём темпе. На слайде видно, сколько собрал каждый. Ждать всех не нужно: не успели, продолжат дома с того же места. После шага «Песня от гостя» спросите: «Baby Shark попала в хит-парад. Куда поставить проверку, чтобы она не дошла до маршрута?» Выше роутера: запрос идёт по main.ts сверху вниз.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm run dev. Во втором терминале npm run check:api.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>меню по слоям</em>',
        lead: 'logger, хранилище, HttpError, сервис, контроллер, обработчик ошибок, ключ.', minutes: 24, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nДальше самостоятельная работа. Домашнее задание ждёт в кабинете.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: задачи по слоям. Заголовок X-Request-Id, сервис, контроллер, маршруты и /stats раньше /:id.\n\nПосле каждого шага проверяйте запросом. В конце npm run check:api.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>задачи по слоям</em>',
        lead: 'X-Request-Id, сервис, контроллер, маршруты, /stats до /:id.', minutes: 15, notes: 'Для тех, кто сделал практику урока раньше. Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'Запрос висит', problem: 'Подключили логгер, и все запросы повисли.', ask: 'Чего не хватает в middleware?', bad: 'function logger(req, res, next) {\n  console.log(req.method, req.url);\n}', good: 'function logger(req, res, next) {\n  console.log(req.method, req.url);\n  next();\n}', why: 'Без next() и без ответа цепочка обрывается: клиент ждёт до тайм-аута.' },
      { title: 'Ошибки не ловятся', problem: 'Написали обработчик ошибок, а клиент всё равно видит HTML-страницу 500.', ask: 'Сколько параметров должно быть у обработчика ошибок?', bad: 'app.use((err, req, res) => {\n  res.status(500).json(…);\n});', good: 'app.use((err, req, res, next) => {\n  res.status(500).json(…);\n});', why: 'Express узнаёт обработчик ошибок по четырём параметрам. С тремя это обычный middleware.' },
      { title: 'Сервер упал', problem: 'Сервис бросил ошибку в async-маршруте, и сервер остановился: в терминале красный текст, остальные запросы без ответа.', ask: 'Видит ли Express 4 ошибку внутри async-функции?', bad: 'router.get("/", async (req, res) => {\n  res.json(await service.list());   // бросил\n});', good: 'router.get("/", asyncHandler(async (req, res) => {\n  res.json(await service.list());\n}));', why: 'Express 4 не ловит отклонённый Promise, и Node останавливает процесс. Обёртка отдаёт ошибку в next.' },
      { title: 'Сервис знает про HTTP', problem: 'Сервис отвечает клиенту сам, и его не вызвать без запроса.', ask: 'Чьё это дело: отвечать по HTTP?', bad: 'get(id, res) {\n  if (!drink) return res.status(404).json(…);\n}', good: 'get(id) {\n  if (!drink) throw new HttpError(404, "Нет напитка");\n  return drink;\n}', why: 'Сервис хранит правила и бросает ошибку. Отвечают контроллер и обработчик ошибок.' },
      { title: 'Подробности наружу', problem: 'При ошибке клиент видит путь к файлам и строки кода.', ask: 'Что нельзя показывать наружу?', bad: 'res.status(500).json({ error: err.stack });', good: 'console.log("[ошибка] " + err.message);\nres.status(500).json({ error: "Ошибка сервера" });', why: 'Стек и пути к файлам подсказывают злоумышленнику, как устроен сервер.' },
      { title: '/stats: «нет задачи»', problem: 'Запрос /stats отвечает «Нет задачи NaN».', ask: 'Какой маршрут его перехватил?', bad: 'router.get("/:id", get);\nrouter.get("/stats", stats);\n// GET /stats → Нет задачи NaN', good: 'router.get("/stats", stats);\nrouter.get("/:id", get);', why: 'Маршруты проверяются по порядку: «:id» подходит и к слову «stats».' },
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
      ['Сервис', 'service', '«сервис»', 'правила'],
      ['Хранилище', 'repository', '«репозиторий»', 'доступ к данным'],
      ['Бизнес-логика', 'business logic', '«бизнес-логика»', 'правила склада'],
      ['Разделение обязанностей', 'separation of concerns', '«сепарейшн оф концернс»', 'одно дело на слой'],
      ['Необработанная ошибка Promise', 'unhandled rejection', '«анхендлд реджекшн»', 'async без обёртки'],
      ['Фабрика', 'factory', '«фэктори»', 'validate(check)'],
      ['Конфликт', '409 Conflict', '«конфликт»', 'не хватает на складе'],
      ['Нет доступа', '401 Unauthorized', '«анаутхорайзд»', 'нужен ключ'],
    ],

    summary: [
      ['Middleware', 'пустить или ответить', ['`(req, res, next) => { …; next(); }`.', 'Ответил сам: цепочка закончилась.', 'В маршруте: только для него.']],
      ['Порядок', 'сверху вниз', ['Сверху вниз, как написано в app.ts.', '`logger` и `express.json()` до маршрутов.', '404, потом обработчик ошибок: последними.']],
      ['Ошибки', 'в одном месте', ['`throw new HttpError(404, "…")`.', '`next(err)` из middleware.', 'Обработчик: 4 параметра, клиенту без подробностей.']],
      ['Слои', 'одно дело на слой', ['Маршрут → контроллер → сервис → хранилище.', 'Сервис не знает `req` и `res`.', 'Хранилище не знает правил.']],
      ['async', 'ошибки async-маршрутов', ['Express 4 не ловит ошибку async: сервер падает.', '`asyncHandler(fn)` → `.catch(next)`.', '`validate(check)`: фабрика middleware.']],
      ['Коды', 'статусы ответа', ['400: плохие данные.', '401: нет ключа, 404: нет ресурса.', '409: конфликт, 500: наша ошибка.']],
    ],
    exceptions: [
      'Забыли next(): запрос висит.',
      'Обработчик ошибок без четвёртого параметра не работает.',
      'Порядок app.use важен: logger и json первыми, 404 и ошибки последними.',
      'async-маршрут без обёртки в Express 4 останавливает весь сервер.',
      'Клиенту «Ошибка сервера», подробности только в терминал.',
      'Сервис не отвечает через res: он бросает HttpError.',
      'Маршруты-«слова» (/stats) выше «/:id».',
      'next(err) и res.json в одном middleware: двойной ответ.',
      'Хранилище единственное знает, где лежат данные.',
      'Данные в памяти обнуляются при перезапуске сервера.',
    ],
  };
})();
