/* Node.js #4. Middleware и слоёная архитектура
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0: цели и главное для итога, две разминки
   голосованием, «без кода» шаблоном движка (посты по пути гостя), у каждой темы вопрос до объяснения и действие после.
   Свои виды «путь запроса» и «четыре слоя» оставлены внутри тем. Задания практики и домашнее задание прежние. */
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
    track: 'node', n: 4, title: 'Middleware и слоёная архитектура', standard: 2,
    methods: ['use', 'next', 'status', 'json', 'get', 'set', 'Router', 'catch', 'asyncHandler', 'validate', 'requireKey', 'logger', 'errorHandler', 'notFound'],
    materials: {
      joint: { title: 'Практика: меню по слоям', files: ['src/app.ts', 'src/check.ts', 'src/main.ts', 'package.json'] },
      solo: { title: 'Дополнительно: задачи по слоям', files: ['src/app.ts', 'src/middleware/errors.ts', 'src/todos/todos.repository.ts', 'src/check.ts'] },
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
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Написать свой middleware', 'mw', 'Функция `(req, res, next)`: вызвать `next()` или ответить самой'],
        ['Собрать ошибки в одном обработчике', 'errors', '`HttpError` со статусом и обработчик с четырьмя аргументами'],
        ['Разложить код сервера по слоям', 'layers', 'Маршруты, контроллер, сервис, хранилище: каждый знает соседа снизу'],
        ['Передать ошибку async-обработчика в next', 'async', '`asyncHandler` ловит отклонённый Promise, `validate` проверяет тело'],
      ],
    },
    end: {
      next: 'Node.js #5: проверка данных, ошибки и безопасность, надёжный API.',
    },

    // «Без кода» (шаблон движка scene): гость проходит посты по очереди, любой может остановить; middleware так же
    scene: { main: { steps: [{ art: 'form', label: 'По очереди', title: 'ПУТЬ ГОСТЯ', rows: [['Пост 1', 'охрана ✓'], ['Пост 2', 'гардероб ✓'], ['Пост 3', 'зал']], edit: 2, say: 'Гость проходит посты по очереди: охрана, гардероб, зал. Каждый пост пропускает дальше или останавливает.' }, { art: 'lights', label: 'Стоп на посту', on: 'red', say: 'Охрана может остановить: без билета дальше не пройти. До зала такой гость не дойдёт.' }, { art: 'editor', label: 'Express', ok: true, lines: ['app.use(logger);', 'app.use(requireKey);'], bad: [2, 8, 18], tip: 'пост охраны', say: 'Middleware как пост: получает запрос и вызывает next(), чтобы пропустить дальше, или отвечает сам.' }], sum: 'Запрос проходит посты по очереди: next пропускает, ответ останавливает.', term: 'middleware — промежуточный обработчик' } },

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

    slides: [
      { self: 'Тема урока: устройство сервера. Свой middleware, ошибки в одном месте, код по слоям и ошибки async-обработчиков.\n\nНа обложке четыре умения: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1,
        notes: 'Прочитайте вслух четыре пункта. В Node #3 сервер был в одном файле. Сегодня раскладываем его по местам.' },
      { self: 'Разминка по уроку Node #3: express.json() разбирает тело, но только для маршрутов, подключённых после него. Здесь он стоит ниже маршрута, и req.body пустой.\n\nСегодня такие подключения назовём middleware и разберём их порядок.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>Express</em>', lead: 'Урок Node #3: express.json().', minutes: 2,
        code: 'const app = express();\napp.post("/menu", (req, res) => {\n  res.json(req.body);\n});\napp.use(express.json());',
        question: 'Что вернёт POST с JSON-телом?', choices: ['То же тело', 'Пустой ответ', 'Ошибку 500', '{}'], correct: 1,
        explain: 'Маршрут стоит выше express.json(): когда запрос дошёл до него, тело ещё не разобрано, req.body пустой. Порядок подключения важен.',
        notes: 'Голосование.' },
      { self: 'Разминка по уроку TS #5: класс-наследник через extends получает всё от родителя и добавляет своё.\n\nСегодня так сделаем свою ошибку HttpError: это Error со статусом.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>extends</em>', lead: 'Урок TS #5: наследование.', minutes: 2,
        code: 'class User { name = "Ая"; }\nclass Admin extends User { canBan = true; }\nconst a = new Admin();', question: 'Что есть у a?',
        choices: ['name и canBan', 'Только canBan', 'Только name', 'Ничего'], correct: 0,
        explain: 'Наследник получает всё от родителя и добавляет своё. HttpError получит всё от Error и добавит status.', notes: 'Голосование.' },
      { self: 'Middleware похож на посты по пути гостя: охрана, гардероб, зал. Каждый пост пропускает дальше или останавливает.\n\nЗапрос так же проходит цепочку middleware: next() пропускает к следующему, ответ останавливает цепочку.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Middleware: <em>посты по пути</em>',
        lead: 'Запрос проходит посты по очереди.', minutes: 2,
        notes: 'Без кода. Спросите: «что будет, если охранник забудет пропустить гостя?» Гость стоит. Так и забытый next().' },
      { self: 'Middleware это функция (req, res, next). Она что-то делает с запросом и выбирает одно из трёх: next() пропустить дальше, next(err) отдать ошибку, или ответить самой.\n\napp.use подключает её для всех запросов по порядку. В маршруте её ставят между путём и обработчиком: только для него.\n\nЗабыли next(), и запрос висит.',
        id: 'mw', focus: [[6, 7], [8, 8], [10, 13]], type: 'theory', tag: 'тема 1 из 4', section: 'Middleware', title: 'Middleware: <em>звено цепочки</em>',
        lead: 'Пропустить, отдать ошибку или ответить.', minutes: 3, file: 'app.ts',
        code: 'const logger: RequestHandler = (req, res, next) => {\n  console.log(req.method + " " + req.originalUrl);\n  next();   // дальше по цепочке\n};\n\napp.use(logger);   // для всех запросов\napp.use(express.json());   // тоже middleware\nrouter.post("/", requireKey, create);   // только тут\n\n// три варианта для любого middleware:\n//   next()       всё хорошо, дальше\n//   next(err)    беда: к обработчику ошибок\n//   res.json(…)  ответил сам, цепочка закончилась',
        items: [['app.use', 'Для всех запросов, по порядку подключения.', 'global middleware — общий'], ['В маршруте', 'Между путём и обработчиком: только для него.', 'route middleware — для маршрута'], ['Три варианта', 'next(), next(err) или ответ. Без них запрос висит.', 'next — следующий']],
        notes: 'express.json() тоже middleware: поэтому его ставят до маршрутов.' },
      { self: 'Попробуйте сами: middleware пропускает дальше только запросы с ключом.', type: 'try', tag: 'пропуски', section: 'Middleware',
        title: 'Пост <em>с ключом</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// middleware requireKey:\n//   заголовок x-key не "secret":\n//     ответ 401 и стоп\n//   иначе пропустить дальше']],
        file: 'auth.ts', task: 'Что вписать вместо каждого ___?',
        how: 'const requireKey: RequestHandler = (req, res, next) => {\n  if (req.get("x-key") !== "secret")\n    return res.status(___).json({ error: "Нет ключа" });\n  ___();\n};',
        answer: 'const requireKey: RequestHandler = (req, res, next) => {\n  if (req.get("x-key") !== "secret")\n    return res.status(401).json({ error: "Нет ключа" });\n  next();\n};',
        lines: [['401', 'нет доступа: ответ и стоп.'], ['next()', 'ключ верный: пропустить дальше.']],
        notes: 'Доп. вопрос: «а без return?» Ответ уйдёт, но код дойдёт до next(): ошибка «headers already sent».' },
      { self: 'Пройдите по шагам путь запроса через цепочку: логгер, разбор тела, проверка ключа, обработчик. Смотрите, где цепочка может остановиться.', type: 'layers', tag: 'цепочка', section: 'Middleware', title: 'Путь <em>запроса</em>', lead: 'Нажимайте «Следующий шаг»: через что проходит запрос и где ловится ошибка.', minutes: 3, steps: L.length, notes: 'Главное: ошибка перепрыгивает всё до обработчика ошибок. И async без обёртки — висит.' },
      { self: 'Проверьте себя до объяснения: сервис бросил ошибку, а своего обработчика ошибок нет. Что получит клиент?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Обработчик ошибок', title: 'Ошибка <em>без обработчика</em>', lead: 'Сервис бросил ошибку.', minutes: 2,
        question: 'Что получит клиент?', choices: ['Страницу 500 с подробностями сервера', 'Понятный JSON с ошибкой', 'Ничего', 'Ответ 200'], correct: 0,
        explain: 'Express по умолчанию отвечает HTML-страницей 500, в разработке с подробностями. Клиенту нужен понятный JSON, а внутренности сервера показывать нельзя.',
        notes: 'Голосование до объяснения.' },
      { self: 'HttpError это ошибка, которая знает свой статус. Сервис просто бросает её: throw new HttpError(404, …).\n\nВ самом конце app.ts обработчик ошибок. Express узнаёт его по четырём аргументам. HttpError отвечает своим статусом, остальные ошибки отвечают 500 без подробностей: внутренности сервера клиенту не показывают.',
        id: 'errors', focus: [[1, 5], [10, 10], [13, 13]], type: 'theory', tag: 'тема 2 из 4', section: 'Обработчик ошибок', title: 'Ошибки <em>в одном месте</em>',
        lead: 'Бросаем где угодно, отвечаем в одном месте.', minutes: 3, file: 'app.ts',
        code: 'export class HttpError extends Error {\n  constructor(public status: number, message: string) {\n    super(message);\n  }\n}\n// сервис просто бросает\nif (!drink) throw new HttpError(404, "Нет напитка");\n\n// app.ts: в самом конце, четыре аргумента\napp.use((e, req, res, next) => {\n  if (e instanceof HttpError)\n    return res.status(e.status).json({ error: e.message });\n  res.status(500).json({ error: "Ошибка сервера" });\n});',
        items: [['HttpError', 'Ошибка, которая знает свой статус.', 'custom error — своя ошибка'], ['4 аргумента', 'По ним Express узнаёт обработчик ошибок.', 'error handler — обработчик ошибок'], ['500 без подробностей', 'Внутренности сервера клиенту не показываем.', 'safe errors — безопасные ошибки']],
        notes: 'Подробности ошибки пишем в журнал сервера (console), а не в ответ.' },
      { self: 'Проверьте себя: как Express понимает, что функция это обработчик ошибок?', type: 'quiz', vote: true, tag: 'проверка', section: 'Обработчик ошибок',
        title: 'Как <em>узнать</em>?', lead: 'Обработчик ошибок.', minutes: 2, question: 'Как Express узнаёт обработчик ошибок?',
        choices: ['По четырём аргументам', 'По имени errorHandler', 'По месту в конце', 'По слову async'], correct: 0,
        explain: 'У обработчика ошибок первый аргумент ошибка, всего четыре. Ставят его в конце, но узнают по числу аргументов.', notes: 'Голосование.' },
      { self: 'Проверьте себя до объяснения: контроллер сам читает файл с меню, считает скидку и отвечает. Чем это плохо?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Слои', title: 'Всё <em>в контроллере</em>', lead: 'Файл, скидка и ответ в одной функции.', minutes: 2,
        question: 'Чем плох такой контроллер?',
        choices: ['Всё в одной куче: не проверить и не заменить по частям', 'Ничем', 'Так быстрее', 'Express так не позволит'], correct: 0,
        explain: 'Скидку не проверить без HTTP, а файл не заменить базой, не переписав контроллер. Код раскладывают по слоям.',
        notes: 'Голосование до объяснения.' },
      { self: 'Код сервера раскладывают по четырём слоям. Маршруты решают, какой контроллер. Контроллер достаёт данные из запроса и отвечает. Сервис хранит правила. Хранилище достаёт и сохраняет данные.\n\nКаждый слой знает только о соседе снизу.', id: 'layers', type: 'cards', tag: 'тема 3 из 4', section: 'Слои', title: 'Четыре <em>слоя</em>', lead: 'Каждый слой знает только о соседе снизу.', minutes: 4,
        cards: [
          ['routes', 'пути', 'GET /menu → list', 'Какой путь — какой контроллер, какие middleware.', 'menu.routes.ts', '#61dafb'],
          ['controller', 'HTTP', 'req → сервис → res', 'Достаёт данные из req, отвечает res. Правил не знает.', 'menu.controller.ts', '#f2a33a'],
          ['service', 'правила', 'проверки · 404 · склад', 'Бизнес-логика. Не знает про req и res.', 'menu.service.ts', '#7956f7'],
          ['repository', 'данные', 'findAll · create', 'Хранит и достаёт. Сегодня массив, завтра база.', 'menu.repository.ts', '#5fa04e'],
        ],
        notes: 'Спросите: «что поменяется, когда массив заменим базой данных?» — только репозиторий.' },
      { self: 'Проверьте себя: где считать скидку на заказ?', type: 'quiz', vote: true, tag: 'проверка', section: 'Слои', title: 'Где <em>скидка</em>?',
        lead: 'Правило: скидка 10% от трёх чашек.', minutes: 2, question: 'В каком слое считать скидку?',
        choices: ['В сервисе', 'В маршрутах', 'В хранилище', 'В логгере'], correct: 0,
        explain: 'Скидка это правило бизнеса: место ему в сервисе. Контроллер только достаёт данные из запроса, хранилище только хранит.', notes: 'Голосование.' },
      { self: 'Проверьте себя до объяснения: async-обработчик бросил ошибку, обёртки нет. Что будет в Express 4?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'async', title: 'Ошибка <em>в async</em>', lead: 'Express 4 без обёртки.', minutes: 2,
        code: 'router.get("/", async (req, res) => {\n  res.json(await service.list());   // бросил ошибку\n});', question: 'Что будет?',
        choices: ['Запрос зависнет: ошибка не дошла до обработчика', 'Сработает обработчик ошибок', 'Ответ 404', 'Ничего'], correct: 0,
        explain: 'Express 4 не ловит отклонённый Promise. Ошибка теряется, ответа нет. Её передают в next(err) обёрткой.', notes: 'Голосование до объяснения.' },
      { self: 'asyncHandler оборачивает async-обработчик: если Promise отклонён, ошибка уходит в next и попадает в общий обработчик ошибок.\n\nvalidate это фабрика: функция, которая возвращает middleware с нужной проверкой тела. Тело не прошло: ошибка 400.\n\nПорядок в маршруте: проверка тела, потом обработчик.',
        id: 'async', focus: [[2, 3], [10, 13], [14, 14]], type: 'theory', tag: 'тема 4 из 4', section: 'async', title: 'async <em>и проверка</em>',
        lead: 'Ошибки async в next, тело через фабрику.', minutes: 3, file: 'menu.routes.ts',
        code: '// ошибки async-функций передаём в next\nconst asyncHandler = (fn: AsyncFn) =>\n  (req, res, next) => { fn(req, res).catch(next); };\n\nrouter.get("/", asyncHandler(async (req, res) => {\n  res.json(await service.list());\n}));\n\n// фабрика: возвращает middleware с проверкой\nconst validate = (check: Check) => (req, res, next) => {\n  const msg = check(req.body ?? {});\n  msg ? next(new HttpError(400, msg)) : next();\n};\nrouter.post("/", validate(check), asyncHandler(create));',
        items: [['asyncHandler', 'Отклонённый Promise уходит в next(err).', 'async wrapper — обёртка'], ['Фабрика', 'Функция, которая создаёт middleware.', 'middleware factory — фабрика'], ['Порядок', 'Проверка тела, потом обработчик.', 'pipeline — цепочка']],
        notes: 'В Express 5 обёртка уже встроена. В проекте практики Express 4.' },
      { self: 'Попробуйте сами: оберните async-обработчик, чтобы ошибка дошла до обработчика ошибок.', type: 'try', tag: 'пропуски', section: 'async',
        title: 'Оберните <em>async</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// маршрут GET /orders:\n//   async-обработчик\n//   ошибка должна дойти\n//   до обработчика ошибок']], file: 'orders.routes.ts',
        task: 'Что вписать вместо каждого ___?',
        how: 'const asyncHandler = (fn: AsyncFn) =>\n  (req, res, next) => { fn(req, res).catch(___); };\n\nrouter.get("/", ___(async (req, res) => {\n  res.json(await orders.list());\n}));',
        answer: 'const asyncHandler = (fn: AsyncFn) =>\n  (req, res, next) => { fn(req, res).catch(next); };\n\nrouter.get("/", asyncHandler(async (req, res) => {\n  res.json(await orders.list());\n}));',
        lines: [['.catch(next)', 'ошибка уходит в next.'], ['asyncHandler(…)', 'обернуть async-обработчик.']],
        notes: 'Доп. вопрос: «а что сделает next(err)?» Отдаст ошибку в обработчик с четырьмя аргументами.' },
      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала смотрим статус и терминал сервера.', minutes: 3,
        notes: 'Каждый раз спрашивайте: «в каком порядке подключено? вызван ли next?»' },
      { type: 'type', tag: 'на время', section: 'Практика', title: 'Печатаем <em>код</em>', lead: 'Код из тем урока: наберите его сами и сравните с прошлым разом.', minutes: 5, self: "Нажмите на код и печатайте прямо по нему, пока идёт время. Ещё не набранное — бледное, набранное верно — ярким цветом, ошибка — красным. Раскладка — английская. Отступы в начале строк можно не ставить. Результат — знаков в минуту: в следующий раз сравните с собой.", notes: 'Выберите время на код (− и +) и нажмите «Старт» — у всех пойдёт время; самим печатать не нужно. Под кодом видно, кто сколько набрал. «Закончить» — остановить раньше, «Следующий код» — дальше. Цель — привычка печатать код быстро, а не соревнование: результат каждый видит только свой.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm run dev. Во втором терминале npm run check:api.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>меню по слоям</em>',
        lead: 'logger, хранилище, HttpError, сервис, контроллер, обработчик ошибок, ключ.', minutes: 35, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока. Дальше самостоятельная работа и домашнее задание.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное. Потом тест урока.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: задачи по слоям. Заголовок X-Request-Id, сервис, контроллер, маршруты и /stats раньше /:id.\n\nПосле каждого шага проверяйте запросом. В конце npm run check:api.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>задачи по слоям</em>',
        lead: 'X-Request-Id, сервис, контроллер, маршруты, /stats до /:id.', minutes: 15, notes: 'Для тех, кто сделал практику урока раньше. Не успели: по желанию дома.' },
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
