/* NestJS #5. Жизненный цикл запроса
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0: цели и главное для итога, две разминки
   голосованием, «без кода» шаблоном движка (этапы в аэропорту), у каждой темы вопрос до объяснения и действие после.
   Свои виды «пять мест» и «конвейер» оставлены в первой теме; свои декораторы вошли в тему guard. Задания прежние. */
(() => {
  const CODE = '// AppModule\nconsumer.apply(RequestIdMiddleware)\n  .forRoutes("products");\n{ provide: APP_FILTER, useClass: HttpErrorFilter }\n\n@Controller("products")\n@UseGuards(ApiKeyGuard)\n@UseInterceptors(TimingInterceptor)\nexport class ProductsController {\n  @Get(":id")\n  findOne(@Param("id", ParseIdPipe) id: number) {\n    return this.products.findOne(id);\n  }\n}';
  const STAGES = [['middleware', [2, 3]], ['guard', [7]], ['interceptor: до', [8]], ['pipe', [11]], ['обработчик', [12]], ['interceptor: после', [8]], ['filter', [4]]];
  // st — состояние каждого этапа: o — прошёл, x — остановил, s — пропущен, h — ответил сам, f — поймал ошибку
  const C = [
    { req: 'GET /products/2', st: 'ooooos', at: 4, res: '200 · { id: 2, title: "Кофе" }', say: 'Полный путь: middleware → guard → interceptor → pipe → обработчик → interceptor. Фильтр не нужен — ошибок нет.', term: 'request lifecycle' },
    { req: 'POST /products  (без x-api-key)', st: 'ox----f', at: 1, err: true, res: '401 · { error: { message: "Нужен ключ API" } }', say: 'Guard ответил «нельзя» — дальше запрос не идёт. Исключение подхватил фильтр.', term: 'guard' },
    { req: 'GET /products/abc', st: 'ooox--f', at: 3, err: true, res: '400 · { error: { message: "id: положительное число" } }', say: 'Pipe не смог превратить «abc» в id. Обработчик не вызывался.', term: 'pipe' },
    { req: 'GET /products/99', st: 'oooox-f', at: 4, err: true, res: '404 · { error: { message: "Нет товара 99" } }', say: 'Сервис бросил NotFoundException. «Interceptor: после» не сработал — ответ строит фильтр.', term: 'exception filter' },
    { req: 'GET /rates  (второй раз)', st: 'ooh---s', at: 2, res: '200 · из кэша — обработчик не вызывали', say: 'Interceptor может ответить сам: нашёл значение в кэше и не пустил запрос к обработчику.', term: 'interceptor' },
    { req: 'GET /boom  (throw new Error)', st: 'oooox-f', at: 6, err: true, res: '500 · { error: { message: "Ошибка сервера" } }', say: 'Неожиданная ошибка — фильтр с @Catch() отвечает 500 без подробностей, а текст пишет в журнал.', term: '@Catch()' },
  ];

  window.LESSON = {
    track: 'nest', n: 5, title: 'Жизненный цикл запроса', standard: 2,
    methods: ['NestMiddleware', 'MiddlewareConsumer', 'CanActivate', 'ExecutionContext', 'NestInterceptor', 'CallHandler', 'PipeTransform', 'ExceptionFilter', 'Catch', 'ArgumentsHost', 'UseGuards', 'UseInterceptors', 'APP_GUARD', 'APP_INTERCEPTOR', 'APP_FILTER', 'createParamDecorator', 'SetMetadata', 'Reflector'],
    materials: {
      joint: { title: 'Практика: магазин под охраной', files: ['src/TASK.ts', 'src/products/products.module.ts', 'src/common/trace.service.ts', 'src/app.module.ts', 'src/check.ts', 'package.json'] },
      solo: { title: 'Дополнительно: заметки', files: ['src/TASK.ts', 'src/notes/notes.module.ts', 'src/app.module.ts', 'src/check.ts', 'package.json'] },
      homework: { title: 'Домашнее задание: фильтры и интерсепторы', files: ['src/TASK.ts', 'src/app.module.ts', 'src/common/errors.service.ts', 'src/check.ts', 'package.json'] },
    },
    platform: {
      homework: `«Фильтры и интерсепторы»

Глобальная охрана и обработка ответов: guard с ключом API для всего приложения и декоратор @Public() через Reflector, interceptor-обёртка { data }, кэш на interceptor, фильтр @Catch() — единый формат ошибок, 500 без подробностей и журнал неожиданных ошибок.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm start — http://localhost:3000 (после изменений — Ctrl+C и снова npm start).
4. Проверка: npm run check:api — сравните строки с «Проверка:» в src/TASK.ts.
5. Проверка типов: npm run check — 0 ошибок.

Что нужно сделать (5 шагов):
• ApiKeyGuard через APP_GUARD и фильтр @Catch() через APP_FILTER;
• WrapInterceptor: ответы → { data };
• @Public() — SetMetadata + Reflector;
• CacheInterceptor для /rates;
• журнал неожиданных ошибок.

В конце TASK.ts письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Назвать порядок шагов запроса в Nest', 'order', 'middleware, guard, interceptor, pipe, обработчик, filter'],
        ['Закрыть маршруты guard-ом', 'guard', '`canActivate`: true пропускает, исключение даёт 401 или 403'],
        ['Обернуть обработчик interceptor-ом', 'interceptor', '`next.handle().pipe(…)`: tap смотрит ответ, map меняет'],
        ['Написать свой pipe', 'pipe', '`transform(value)` возвращает новое значение или бросает 400'],
        ['Задать один формат ошибок фильтром', 'filter', '`@Catch(HttpException)` и `ArgumentsHost`: ответ одного вида'],
      ],
    },
    end: {
      next: 'NestJS #6: безопасность и загрузка файлов.',
    },

    // «Без кода» (шаблон движка scene): этапы в аэропорту в одном порядке, досмотр может не пустить; запрос в Nest так же
    scene: { main: { steps: [{ art: 'board', label: 'Этапы', screen: true, title: 'ВЫЛЕТ 12:40', rows: [['Регистрация', '✓'], ['Досмотр', '…'], ['Посадка', '']], say: 'В аэропорту пассажир проходит этапы в одном порядке: регистрация, досмотр, посадка. Порядок не меняется.' }, { art: 'lights', label: 'Стоп на досмотре', on: 'red', say: 'Досмотр может не пустить дальше: на посадку такой пассажир не попадёт, до самолёта не дойдёт.' }, { art: 'editor', label: 'NestJS', ok: true, lines: ['@UseGuards(ApiKeyGuard)', '@UseInterceptors(Timing)'], bad: [2, 0, 16], tip: 'этап запроса', say: 'В Nest у запроса тоже этапы: middleware, guard, interceptor, pipe, обработчик. Каждый можно настроить.' }], sum: 'Запрос проходит этапы в одном порядке, и каждый может остановить.', term: 'request lifecycle — жизненный цикл запроса' } },

    views: {
      // Конвейер: какие этапы прошёл запрос и где остановился
      cycle(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, C.length - 1)), t = C[i];
        const LABEL = { o: '✓', x: '✗', s: '·', h: '↩', f: '⚑', '-': '—' };
        const rows = STAGES.map(([name], k) => {
          const v = t.st[k] || '-';
          return '<div class="lc-stage ' + ({ o: 'ok', x: 'bad', s: 'skip', h: 'hit', f: 'flt', '-': 'off' }[v]) + (k === t.at ? ' now' : '') + '"><b>' + LABEL[v] + '</b><span>' + h.esc(name) + '</span></div>';
        }).join('');
        return '<div class="pair ns-pair"><div class="pane left"><div class="pane-heading"><span>app.module · products.controller</span><span>ШАГ ' + (i + 1) + ' / ' + C.length + '</span></div>' + h.codeWindow(CODE, { active: STAGES[t.at][1], caption: 'products.controller.ts' }) + h.stepButtons(i, C.length) + '</div>'
          + '<div class="pane right"><div class="cr-req"><span class="caps">запрос</span><b>' + h.esc(t.req) + '</b></div>'
          + '<div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>'
          + '<div class="lc-line">' + rows + '</div>'
          + '<div class="ns-res' + (t.err ? ' err' : '') + '"><span class="caps">ответ</span><b>' + h.esc(t.res) + '</b></div></div></div>';
      },
    },

    slides: [
      { self: 'Тема урока: путь запроса в Nest. Порядок шагов, guard для доступа, interceptor до и после обработчика, свой pipe и один формат ошибок.\n\nНа обложке пять умений: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1, notes: 'Прочитайте вслух пять пунктов. Урок плотный: на каждую тему один вопрос и одно действие.' },
      { self: 'Разминка по уроку Node #4: ошибка из маршрута пропускает остальные middleware и попадает в обработчик ошибок с четырьмя аргументами.\n\nВ Nest у этого есть своё место: filter.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>Express</em>', lead: 'Урок Node #4: порядок цепочки.', minutes: 2,
        code: 'app.use(logger);\napp.use(express.json());\napp.use("/products", productsRouter);\napp.use(notFound);\napp.use(errorHandler);   // (err, req, res, next)\n\n// в productsRouter бросили HttpError(404)',
        question: 'Кто ответит клиенту?', choices: ['logger', 'productsRouter', 'notFound', 'errorHandler'], correct: 3,
        explain: 'Ошибка ушла в next(err): Express пропускает обычные middleware и вызывает обработчик ошибок.', notes: 'Голосование.' },
      { self: 'Разминка по уроку NestJS #4: ValidationPipe включают для всех запросов через токен APP_PIPE.\n\nСегодня так же включают guard, interceptor и filter: APP_GUARD, APP_INTERCEPTOR, APP_FILTER.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>APP_PIPE</em>', lead: 'Урок NestJS #4: pipe для всех.', minutes: 2,
        code: '// app.module.ts\nproviders: [\n  { provide: ???, useClass: ValidationPipe },\n],', question: 'Как включить ValidationPipe для всех запросов?',
        choices: ['Провайдер с токеном APP_PIPE', '@UsePipes над каждым методом', 'new ValidationPipe() в сервисе', 'Никак'], correct: 0,
        explain: 'Провайдер с токеном APP_PIPE применяет pipe ко всем маршрутам. Для guard, interceptor и filter есть такие же токены.', notes: 'Голосование.' },
      { self: 'Путь запроса похож на этапы в аэропорту: регистрация, досмотр, посадка, всегда в одном порядке. Досмотр может не пустить дальше.\n\nВ Nest у запроса тоже этапы, и на каждом можно вмешаться или остановить.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Жизненный цикл запроса: <em>этапы в аэропорту</em>',
        lead: 'Порядок один, остановить может любой.', minutes: 2, notes: 'Без кода. Спросите: «можно ли пройти досмотр после посадки?» Нет: порядок один.' },
      { self: 'У запроса в Nest пять мест, где можно вмешаться, и порядок у них всегда один: middleware, guard, interceptor, pipe, обработчик. Ошибки ловит filter.\n\nСравните, что делает каждое место.', id: 'order', type: 'cards', tag: 'тема 1 из 5', section: 'Путь запроса', title: 'Пять мест <em>вмешаться</em>', lead: 'Каждое — для своей задачи.', minutes: 3,
        cards: [
          ['Middleware', 'до всего', 'NestMiddleware', 'Как в Express: req, res, next. Номер запроса, журнал.', 'request-id.middleware.ts', '#7956f7'],
          ['Guard', 'пускать?', 'CanActivate', 'true — дальше, исключение — 401 или 403.', 'api-key.guard.ts', '#e0234e'],
          ['Interceptor', 'до и после', 'NestInterceptor', 'Оборачивает обработчик: время, кэш, обёртка ответа.', 'timing.interceptor.ts', '#61dafb'],
          ['Pipe', 'параметры', 'PipeTransform', 'Превращает и проверяет: ParseIntPipe, ValidationPipe.', 'parse-id.pipe.ts', '#f5a524'],
          ['Filter', 'ошибки', 'ExceptionFilter', 'Любое исключение → понятный ответ.', 'http-error.filter.ts', '#5fa04e'],
        ],
        notes: 'Pipe и ValidationPipe вы уже знаете. Сегодня — свои.' },
      { self: 'Проверьте себя: что выполнится раньше, guard или pipe?', type: 'quiz', vote: true, tag: 'проверка', section: 'Путь запроса',
        title: 'Кто <em>раньше</em>?', lead: 'guard и pipe.', minutes: 2,
        code: '@UseGuards(ApiKeyGuard)\n@Get(":id")\nfindOne(@Param("id", ParseIdPipe) id: number) {}', question: 'Что выполнится раньше?',
        choices: ['guard', 'pipe', 'Одновременно', 'Как подключили'], correct: 0,
        explain: 'Порядок всегда один: middleware, guard, interceptor, pipe, обработчик. Сначала проверяют доступ, потом данные.', notes: 'Голосование.' },
      { self: 'Пройдите по шагам конвейер запроса: middleware, guard, interceptor до обработчика, pipe, обработчик, interceptor после и filter. Смотрите, где запрос может остановиться.', type: 'cycle', tag: 'конвейер', section: 'Путь запроса', title: 'Конвейер <em>запроса</em>', lead: 'Нажимайте «Следующий шаг»: какие ворота прошёл запрос и где остановился.', minutes: 3, steps: C.length, notes: 'Главное: порядок middleware → guard → interceptor → pipe → обработчик → interceptor; любая ошибка — в фильтр.' },
      { self: 'Проверьте себя до объяснения: в запросе нет ключа API совсем. Какой код ответа вернуть?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'Guard', title: 'Ключа <em>нет</em>', lead: 'Запрос без x-api-key.', minutes: 2,
        code: '// GET /products\n// заголовка x-api-key нет совсем\n\n// GET /products\n// x-api-key: wrong  (ключ неверный)',
        question: 'Какой код вернуть без ключа?', choices: ['401: кто вы?', '403', '404', '500'], correct: 0,
        explain: '401 значит «кто вы? представьтесь». 403 значит «знаю, кто вы, но нельзя»: это для неверного ключа.', notes: 'Голосование до объяснения.' },
      { self: 'Guard решает, пускать ли запрос. canActivate вернул true, и запрос идёт дальше. Бросил исключение, и запрос остановился.\n\n401 значит «кто вы?», 403 «знаю, но нельзя».\n\nСвоя метка @Public() вешается на метод через SetMetadata, а guard читает её через Reflector и пропускает такой маршрут без ключа.',
        id: 'guard', focus: [[4, 4], [10, 11], [5, 7]], type: 'theory', tag: 'тема 2 из 5', section: 'Guard', title: 'Guard: <em>пускать или нет</em>',
        lead: 'true пропускает, исключение останавливает.', minutes: 3, file: 'api-key.guard.ts',
        code: '@Injectable()\nexport class ApiKeyGuard implements CanActivate {\n  constructor(private reflector: Reflector) {}\n  canActivate(context: ExecutionContext): boolean {\n    const isPublic = this.reflector.get("isPublic",\n      context.getHandler());\n    if (isPublic) return true;   // метка @Public()\n    const key = context.switchToHttp().getRequest()\n      .headers["x-api-key"];\n    if (!key) throw new UnauthorizedException("Нужен ключ");\n    if (key !== "secret") throw new ForbiddenException();\n    return true;\n  }\n}',
        items: [['canActivate', 'true пропускает, исключение останавливает.', 'CanActivate — guard'], ['401 и 403', '401 «кто вы?», 403 «знаю, но нельзя».', 'Unauthorized / Forbidden'], ['@Public', 'Метка через SetMetadata, guard читает Reflector.', 'metadata — метка']],
        notes: 'Подключение: @UseGuards(ApiKeyGuard) над контроллером или для всех через APP_GUARD. Свой @User() делают через createParamDecorator, это в самостоятельной практике.' },
      { self: 'Проверьте себя: bek удаляет заметку 7, а она принадлежит aiperi. Где проверять, что заметка своя?', type: 'quiz', vote: true, tag: 'проверка',
        section: 'Guard', title: 'Куда <em>положить</em>?', lead: 'Своя ли заметка.', minutes: 2,
        code: '// DELETE /notes/7\n// заголовок x-user: bek\n// заметка 7 принадлежит aiperi', question: 'Где проверять, что заметка своя?',
        choices: ['middleware', 'guard', 'в сервисе', 'фильтр'], correct: 2,
        explain: 'Чтобы узнать владельца, надо достать заметку из данных: это работа сервиса. Guard проверяет только то, что видно по запросу.',
        notes: 'Голосование.' },
      { self: 'Проверьте себя до объяснения: нужно засечь время каждого запроса, до и после обработчика. Что подходит?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Interceptor', title: 'Засечь <em>время</em>', lead: 'До и после обработчика.', minutes: 2,
        code: '// журнал каждого запроса:\n// GET /products  12 мс\n// POST /orders   48 мс\n// время = после − до',
        question: 'Что умеет работать до и после обработчика?', choices: ['interceptor', 'guard', 'pipe', 'filter'], correct: 0,
        explain: 'Guard и pipe работают только до обработчика, filter только при ошибке. Interceptor оборачивает обработчик целиком.',
        notes: 'Голосование до объяснения.' },
      { self: 'Interceptor оборачивает обработчик: код до next.handle() выполняется до него, а pipe(…) после.\n\ntap смотрит на ответ, не меняя его: так засекают время. map меняет ответ: например, оборачивает в { data }.\n\nof(…) отвечает сам, без обработчика: так делают кэш.',
        id: 'interceptor', focus: [[2, 2], [3, 5], [7, 8]], type: 'theory', tag: 'тема 3 из 5', section: 'Interceptor',
        title: 'Interceptor: <em>до и после</em>', lead: 'Обёртка вокруг обработчика.', minutes: 2, file: 'timing.interceptor.ts',
        code: 'intercept(context: ExecutionContext, next: CallHandler) {\n  const started = Date.now();            // до обработчика\n  return next.handle().pipe(\n    tap(() => console.log(Date.now() - started)), // после\n  );\n}\n// изменить ответ\nreturn next.handle().pipe(map((data) => ({ data })));\n\n// ответить самому: обработчик не вызывается\nif (cached) return of(cached);',
        items: [['next.handle()', 'Вызов обработчика. Результат это поток.', 'CallHandler — обработчик'], ['tap и map', 'tap смотрит, map меняет ответ.', 'rxjs — потоки'], ['of(…)', 'Ответить без обработчика: кэш.', 'short-circuit — короткий путь']],
        notes: 'tap, map и of из библиотеки rxjs, она уже в проекте Nest.' },
      { self: 'Попробуйте сами: оберните каждый ответ в { data }.', type: 'try', tag: 'пропуски', section: 'Interceptor', title: 'Оберните <em>ответ</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// ответ обработчика:\n//   [1, 2, 3]\n// клиент получает:\n//   { data: [1, 2, 3] }']], file: 'wrap.interceptor.ts',
        task: 'Что вписать вместо каждого ___?',
        how: 'intercept(context: ExecutionContext, next: CallHandler) {\n  return next.___().pipe(map((data) => ({ ___ })));\n}',
        answer: 'intercept(context: ExecutionContext, next: CallHandler) {\n  return next.handle().pipe(map((data) => ({ data })));\n}',
        lines: [['next.handle()', 'вызвать обработчик.'], ['({ data })', 'новый ответ: объект с полем data.']],
        notes: 'Доп. вопрос: «а tap вместо map?» Ответ не изменится: tap только смотрит.' },
      { self: 'Проверьте себя до объяснения: свой pipe проверил id и бросил BadRequestException. Вызовется ли обработчик?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Pipe', title: 'Pipe <em>бросил</em>', lead: 'id не прошёл проверку.', minutes: 2,
        code: '// GET /notes/abc\n@Get(":id")\nfindOne(@Param("id", ParseIdPipe) id: number) {}\n// ParseIdPipe: Number("abc") → NaN → throw',
        question: 'Вызовется ли обработчик?', choices: ['Нет: ответ 400, обработчик не вызывается', 'Да', 'Да, но без id', 'Ответ 500'], correct: 0,
        explain: 'Pipe работает до обработчика. Исключение останавливает запрос, и Nest отвечает кодом исключения.', notes: 'Голосование до объяснения.' },
      { self: 'Свой pipe это класс с методом transform: получает значение и возвращает новое. Не подходит: бросает исключение, и обработчик не вызывается.\n\nPipe ставят у параметра, у метода или для всех через APP_PIPE.',
        id: 'pipe', focus: [[3, 4], [5, 6], [10, 11]], type: 'theory', tag: 'тема 4 из 5', section: 'Pipe', title: 'Свой <em>pipe</em>',
        lead: 'Проверить и превратить значение.', minutes: 2, file: 'parse-id.pipe.ts',
        code: '@Injectable()\nexport class ParseIdPipe implements PipeTransform {\n  transform(value: string): number {\n    const id = Number(value);\n    if (!Number.isInteger(id) || id < 1)\n      throw new BadRequestException("id: число больше 0");\n    return id;\n  }\n}\n\n@Get(":id")\nfindOne(@Param("id", ParseIdPipe) id: number) {}',
        items: [['transform', 'Получает значение, возвращает новое.', 'PipeTransform — pipe'], ['Исключение', 'Бросил, и обработчик не вызовется.', 'BadRequestException — 400'], ['Где', 'У параметра, у метода или для всех.', 'scope — область']],
        notes: 'Это как ParseIntPipe из NestJS #1, только свои правила.' },
      { self: 'Попробуйте сами: pipe делает из строки число и не пускает отрицательные.', type: 'try', tag: 'пропуски', section: 'Pipe',
        title: 'Допишите <em>pipe</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// pipe для количества:\n//   строка из адреса → число\n//   меньше 1: ошибка клиента']], file: 'parse-qty.pipe.ts',
        task: 'Что вписать вместо каждого ___?',
        how: 'transform(value: string): ___ {\n  const qty = Number(value);\n  if (qty < 1) throw new ___Exception("qty: от 1");\n  return qty;\n}',
        answer: 'transform(value: string): number {\n  const qty = Number(value);\n  if (qty < 1) throw new BadRequestException("qty: от 1");\n  return qty;\n}',
        lines: [['number', 'pipe возвращает уже число.'], ['BadRequestException', '400: клиент прислал не то.']],
        notes: 'Доп. вопрос: «а "abc"?» Number даст NaN: стоит проверить и это.' },
      { self: 'Проверьте себя до объяснения: фронтенду нужны все ошибки в одном формате { error: { status, message } }. Где это сделать?', type: 'quiz',
        vote: true, tag: 'как думаете', section: 'Filter', title: 'Один <em>формат</em>', lead: 'Все ошибки одинаково.', minutes: 2,
        code: '// сейчас ошибки разные:\n{ "statusCode": 404, "message": "Not Found" }\n{ "message": "Нужен ключ" }\n\n// нужно всегда:\n{ "error": { "status": 404, "message": "…" } }',
        question: 'Где задать формат всех ошибок?', choices: ['В фильтре исключений, один раз', 'В каждом контроллере', 'В guard', 'В pipe'], correct: 0,
        explain: 'Фильтр ловит исключения из любого места и отвечает в одном формате. В контроллерах ничего менять не нужно.',
        notes: 'Голосование до объяснения.' },
      { self: 'Фильтр исключений ловит ошибки и сам формирует ответ. @Catch говорит, какие исключения ловить, без аргумента ловит все.\n\nArgumentsHost даёт доступ к запросу и ответу.\n\nНеожиданную ошибку отдают общим текстом «Ошибка сервера», подробности пишут в журнал.',
        id: 'filter', focus: [[1, 1], [3, 4], [6, 9]], type: 'theory', tag: 'тема 5 из 5', section: 'Filter', title: 'Фильтр <em>исключений</em>',
        lead: 'Один формат ошибок.', minutes: 2, file: 'http-error.filter.ts',
        code: '@Catch(HttpException)       // @Catch(): ловить всё\nexport class HttpErrorFilter implements ExceptionFilter {\n  catch(exception: HttpException, host: ArgumentsHost) {\n    const ctx = host.switchToHttp();\n    const status = exception.getStatus();\n    ctx.getResponse().status(status).json({\n      error: { status, message: exception.message,\n               path: ctx.getRequest().url },\n    });\n  }\n}\n// для всех: provide APP_FILTER, useClass HttpErrorFilter',
        items: [['@Catch', 'Какие исключения ловить. Без аргумента все.', 'Catch — поймать'], ['ArgumentsHost', 'Достать запрос и ответ.', 'host — хозяин контекста'], ['Один формат', 'Все ошибки одинаковые для фронтенда.', 'error format — формат ошибки']],
        notes: 'Связь с Node #4: обработчик ошибок с четырьмя аргументами, только в Nest это класс.' },
      { self: 'Проверьте себя: что ловит фильтр с @Catch() без аргумента?', type: 'quiz', vote: true, tag: 'проверка', section: 'Filter',
        title: '@Catch <em>без аргумента</em>', lead: '@Catch()', minutes: 2,
        code: '@Catch()\nexport class AllErrorsFilter implements ExceptionFilter {\n  catch(exception: unknown, host: ArgumentsHost) {}\n}\n\n// в сервисе: throw new Error("База не отвечает")',
        question: 'Что ловит @Catch() без аргумента?', choices: ['Все исключения', 'Только HttpException', 'Ничего', 'Только 404'], correct: 0,
        explain: 'Без аргумента фильтр ловит всё, в том числе неожиданные ошибки. Для них ответ 500 и общий текст.', notes: 'Голосование.' },
      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала смотрим, на каком этапе остановился запрос.', minutes: 3,
        notes: 'Каждый раз спрашивайте: «на каком этапе остановился запрос? кто ответил?»' },
      { type: 'type', tag: 'на время', section: 'Практика', title: 'Печатаем <em>код</em>', lead: 'Код из тем урока: наберите его сами и сравните с прошлым разом.', minutes: 5, self: "Нажмите на код и печатайте прямо по нему, пока идёт время. Ещё не набранное — бледное, набранное верно — ярким цветом, ошибка — красным. Раскладка — английская. Отступы в начале строк можно не ставить. Результат — знаков в минуту: в следующий раз сравните с собой.", notes: 'Выберите время на код (− и +) и нажмите «Старт» — у всех пойдёт время; самим печатать не нужно. Под кодом видно, кто сколько набрал. «Закончить» — остановить раньше, «Следующий код» — дальше. Цель — привычка печатать код быстро, а не соревнование: результат каждый видит только свой.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm run start:dev. Во втором терминале npm run check:api.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>магазин под охраной</em>',
        lead: 'Middleware, guard, interceptor, свой pipe, фильтр и журнал порядка.', minutes: 32, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока. Дальше самостоятельная работа и домашнее задание.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное. Потом тест урока.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: заметки. Guard по заголовку x-user, свой декоратор @User(), чужая заметка даёт 403, один формат ошибок и журнал.\n\nПосле каждого шага проверяйте запросом. В конце npm run check:api.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>заметки</em>',
        lead: 'Guard x-user, свой @User(), чужое 403, формат ошибок, журнал.', minutes: 13, notes: 'Для тех, кто сделал практику урока раньше. Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'Запрос повис', problem: 'Подключили middleware с заголовком — и все запросы повисли.', ask: 'Чего не хватает middleware?', bad: 'use(req, res, next) {\n  res.setHeader("X-Request-Id", id);\n}', good: 'use(req, res, next) {\n  res.setHeader("X-Request-Id", id);\n  next();\n}', why: 'Без next() запрос не идёт дальше — клиент ждёт до таймаута.' },
      { title: 'Guard вернул false', problem: 'Без ключа клиент получает непонятный 403 «Forbidden resource».', ask: 'Как вернуть понятную ошибку?', bad: 'if (!key) return false;\n// 403 «Forbidden resource» — без объяснений', good: 'if (!key)\n  throw new UnauthorizedException("Нужен ключ API");', why: 'false даёт общий 403. Исключение — нужный код и понятный текст.' },
      { title: 'Ответ не изменился', problem: 'Хотели обернуть ответ в { data }, а ответ не изменился.', ask: 'Что interceptor должен вернуть?', bad: 'intercept(ctx, next) {\n  next.handle().pipe(map((d) => ({ data: d })));\n}', good: 'intercept(ctx, next) {\n  return next.handle().pipe(\n    map((d) => ({ data: d })));\n}', why: 'Interceptor обязан вернуть поток. Без return Nest ничего не получит.' },
      { title: '@Public не работает', problem: 'Пометили маршрут @Public, а guard всё равно требует ключ.', ask: 'Кто читает эту метку?', bad: 'export const Public = () => SetMetadata("isPublic", true);\n// guard не смотрит на метку', good: 'const isPublic = this.reflector\n  .getAllAndOverride("isPublic",\n    [context.getHandler(), context.getClass()]);\nif (isPublic) return true;', why: 'Метка — только данные. Читает её guard через Reflector.' },
      { title: 'Фильтр поймал не всё', problem: 'Фильтр ошибок ловит HttpException, а обычный Error уходит стандартным 500.', ask: 'Что именно ловит @Catch(HttpException)?', bad: '@Catch(HttpException)\n// throw new Error("…") → стандартный 500', good: '@Catch()\n// не-HttpException → свой 500 + журнал', why: 'Обычный Error — не HttpException, фильтр его пропустит.' },
      { title: 'Права в guard', problem: 'Guard сам ищет заметку в данных, чтобы проверить владельца.', ask: 'Где место проверке по данным?', bad: 'canActivate(ctx) {\n  const note = notes.find(…);   // данные в guard\n  return note.owner === user;\n}', good: '// guard: кто пришёл\n// сервис: чья заметка → ForbiddenException', why: 'Guard решает по запросу. Решения по данным — в сервисе.' },
    ],

    practice: {
      joint: {
        title: 'Магазин под охраной', files: 'src/TASK.ts',
        tasks: [
          ['Middleware', 'X-Request-Id', 'next()'],
          ['Guard', 'x-api-key', '401 · 403'],
          ['Interceptor', 'время', 'tap'],
          ['Pipe', 'ParseIdPipe', '400'],
          ['Порядок', '/trace', 'смотрим'],
          ['Filter', '{ error }', 'APP_FILTER'],
          ['Проверка', 'POST без ключа', 'формат'],
          ['Итог', 'check:api', '11 строк'],
        ],
      },
      solo: {
        title: 'Заметки', files: 'src/TASK.ts',
        tasks: [
          ['Guard', 'x-user', '401'],
          ['Декоратор', '@User()', 'НОВОЕ'],
          ['Чужое', 'сервис', '403'],
          ['Filter', '{ error }', 'APP_FILTER'],
          ['Журнал', 'middleware', 'forRoutes'],
          ['Порядок', 'первый 401', 'в журнале'],
          ['Проверка', 'check:api', '9 строк'],
          ['Итог', 'типы', 'npm run check'],
        ],
      },
    },

    glossary: [
      ['Жизненный цикл запроса', 'request lifecycle', '«лайфсайкл»', 'путь запроса'],
      ['Промежуточный обработчик', 'middleware', '«мидлвэр»', 'NestMiddleware'],
      ['Охранник', 'guard', '«гард»', 'CanActivate'],
      ['Перехватчик', 'interceptor', '«интерсептор»', 'NestInterceptor'],
      ['Канал преобразования', 'pipe', '«пайп»', 'PipeTransform'],
      ['Фильтр исключений', 'exception filter', '«эксепшн фильтр»', '@Catch()'],
      ['Контекст выполнения', 'ExecutionContext', '«экзекьюшн контекст»', 'switchToHttp()'],
      ['Не авторизован', 'Unauthorized', '«анаторайзд»', '401'],
      ['Запрещено', 'Forbidden', '«форбидден»', '403'],
      ['Метаданные', 'metadata', '«метадата»', 'SetMetadata'],
      ['Отражатель', 'Reflector', '«рефлектор»', 'getAllAndOverride'],
      ['Декоратор параметра', 'param decorator', '«парам декоратор»', 'createParamDecorator'],
      ['Кэш', 'cache', '«кэш»', 'of(cached)'],
      ['Поток', 'Observable', '«обзёрвабл»', 'next.handle()'],
    ],

    summary: [
      ['Порядок', 'lifecycle', ['middleware → guard → interceptor → pipe.', 'обработчик → interceptor (после).', 'Любая ошибка → filter.']],
      ['Middleware', 'middleware', ['`use(req, res, next)` — не забыть `next()`.', '`consumer.apply(M).forRoutes("x")`.', 'Не знает, какой метод вызовется.']],
      ['Guard', 'guard', ['`canActivate` → true или исключение.', '401 — нет ключа, 403 — нельзя.', '`@UseGuards` или `APP_GUARD`.']],
      ['Interceptor', 'interceptor', ['До `next.handle()` и в `tap` — после.', '`map` — изменить ответ.', '`of(value)` — ответить без обработчика.']],
      ['Pipe и filter', 'pipe · filter', ['`PipeTransform.transform(value)`.', '`@Catch()` + `host.switchToHttp()`.', '`APP_FILTER` — для всех.']],
      ['Декораторы', 'decorators', ['`createParamDecorator` → `@User()`.', '`SetMetadata` → `@Public()`.', 'Reflector читает метку в guard.']],
    ],
    exceptions: [
      'Middleware без next() — запрос висит.',
      'Guard с return false — общий 403. Бросайте исключение с текстом.',
      'Interceptor обязан вернуть next.handle() (с pipe) — иначе ответа нет.',
      'Ошибки interceptor не оборачивает — их ловит фильтр.',
      'Middleware работает и для запросов, которые guard потом не пустит.',
      'Pipe бросил ошибку — обработчик не вызывается.',
      '@Catch(HttpException) не ловит обычный Error.',
      'Клиенту — «Ошибка сервера», подробности — только в журнал.',
      '@Public без Reflector в guard — просто метка, ничего не делает.',
      'Решения по данным (чья заметка) — в сервисе, не в guard.',
    ],
  };
})();
