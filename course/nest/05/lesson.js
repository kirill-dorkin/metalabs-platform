/* NestJS #5. Жизненный цикл запроса */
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
    track: 'nest', n: 5, title: 'Жизненный цикл запроса',
    methods: ['NestMiddleware', 'MiddlewareConsumer', 'CanActivate', 'ExecutionContext', 'NestInterceptor', 'CallHandler', 'PipeTransform', 'ExceptionFilter', 'Catch', 'ArgumentsHost', 'UseGuards', 'UseInterceptors', 'APP_GUARD', 'APP_INTERCEPTOR', 'APP_FILTER', 'createParamDecorator', 'SetMetadata', 'Reflector'],
    materials: {
      joint: { title: 'Вместе: магазин под охраной', files: ['src/TASK.ts', 'src/products/products.module.ts', 'src/common/trace.service.ts', 'src/app.module.ts', 'src/check.ts', 'package.json'] },
      solo: { title: 'Самостоятельно: заметки', files: ['src/TASK.ts', 'src/notes/notes.module.ts', 'src/app.module.ts', 'src/check.ts', 'package.json'] },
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
      h1: 'Путь<br><span>запроса</span>',
      sub: 'Пять мест, где можно вмешаться в запрос: middleware, guard, interceptor, pipe и фильтр ошибок. В каком порядке они работают и что куда класть.',
      pills: ['middleware', 'guard', 'interceptor', 'pipe', 'filter', '@Public()'],
      console: [['guard', '401 · 403', 'error'], ['pipe', '"abc" → 400', 'error'], ['interceptor', 'кэш · время', 'element'], ['filter', '{ error: … }', 'string']],
      input: '@UseGuards(ApiKeyGuard)',
      caption: 'nestjs',
    },
    end: {
      h1: 'Каждой задаче —<br><em>своё место.</em>',
      p: 'Middleware — до всего, guard решает «пускать ли», interceptor оборачивает обработчик, pipe превращает и проверяет параметры, фильтр делает из любой ошибки понятный ответ.',
      tags: ['middleware → guard', 'interceptor → pipe', 'handler → filter', 'APP_GUARD', '@Catch()'],
      next: 'безопасность и загрузка файлов.',
    },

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

    guess: {
      main: {
        prompt: 'кто это сделает?', cols: 4,
        items: [['пустить только с ключом', 'guard', 'element'], ['"abc" → 400 для id', 'pipe', 'element'], ['время ответа в заголовок', 'interceptor', 'element'], ['единый формат ошибок', 'filter', 'element'],
          ['номер каждого запроса', 'middleware', 'element'], ['кэш на 60 секунд', 'interceptor', 'element'], ['@Public() без ключа', 'guard + Reflector', 'element'], ['ответ { data: … }', 'interceptor', 'element']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 1, notes: 'NestJS #5. Запрос проходит через несколько «ворот». Сегодня — какие они, в каком порядке и что в какие класть. План: 5 — разминка, 30 — теория и схема, 35 — вместе, 15 — сами, 5 — итог.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>Express</em>', lead: 'Node #4.', minutes: 2,
        code: 'app.use(logger);\napp.use(express.json());\napp.use("/products", productsRouter);\napp.use(notFound);\napp.use(errorHandler);   // (err, req, res, next)\n\n// в productsRouter бросили HttpError(404)', question: 'Кто ответит клиенту?', choices: ['logger', 'productsRouter', 'notFound', 'errorHandler'], correct: 3,
        explain: 'Ошибка уходит в обработчик ошибок. В Nest его роль играет exception filter — а у middleware появились «братья»: guard, interceptor, pipe.', notes: 'Мост: в Express всё — middleware. В Nest у каждой задачи своё место.' },
      { type: 'cards', tag: 'путь', section: 'Путь запроса', title: 'Пять мест <em>вмешаться</em>', lead: 'Каждое — для своей задачи.', minutes: 5,
        cards: [
          ['Middleware', 'до всего', 'NestMiddleware', 'Как в Express: req, res, next. Номер запроса, журнал.', 'request-id.middleware.ts', '#7956f7'],
          ['Guard', 'пускать?', 'CanActivate', 'true — дальше, исключение — 401 или 403.', 'api-key.guard.ts', '#e0234e'],
          ['Interceptor', 'до и после', 'NestInterceptor', 'Оборачивает обработчик: время, кэш, обёртка ответа.', 'timing.interceptor.ts', '#61dafb'],
          ['Pipe', 'параметры', 'PipeTransform', 'Превращает и проверяет: ParseIntPipe, ValidationPipe.', 'parse-id.pipe.ts', '#f5a524'],
          ['Filter', 'ошибки', 'ExceptionFilter', 'Любое исключение → понятный ответ.', 'http-error.filter.ts', '#5fa04e'],
        ],
        notes: 'Pipe и ValidationPipe вы уже знаете. Сегодня — свои.' },
      { type: 'cycle', tag: 'конвейер', section: 'Путь запроса', title: 'Конвейер <em>запроса</em>', lead: 'Нажимайте «Следующий шаг»: какие ворота прошёл запрос и где остановился.', minutes: 7, steps: C.length, notes: 'Главное: порядок middleware → guard → interceptor → pipe → обработчик → interceptor; любая ошибка — в фильтр.' },
      { type: 'theory', tag: 'middleware', section: 'Ворота', title: 'Middleware и <em>guard</em>', lead: 'Первые на пути: подготовить запрос и решить, пускать ли.', minutes: 5,
        code: '@Injectable()\nexport class ApiKeyGuard implements CanActivate {\n  canActivate(context: ExecutionContext): boolean {\n    const req = context.switchToHttp().getRequest();\n    if (req.method === "GET") return true;\n    const key = req.headers["x-api-key"];\n    if (!key) throw new UnauthorizedException("Нужен ключ API");\n    if (key !== "secret") throw new ForbiddenException("Неверный ключ");\n    return true;\n  }\n}\n\n@UseGuards(ApiKeyGuard)   // над контроллером или методом\n// для всех: { provide: APP_GUARD, useClass: ApiKeyGuard }',
        items: [['Middleware', 'consumer.apply(…).forRoutes("products"). Не забыть next().', 'NestMiddleware'], ['Guard', 'Вернул true — дальше; бросил исключение — стоп.', 'CanActivate'], ['401 и 403', '401 — «кто вы?», 403 — «знаю, но нельзя».', 'Unauthorized / Forbidden']],
        notes: 'Guard знает, какой обработчик вызовется (ExecutionContext) — middleware этого не знает. Поэтому права — в guard.' },
      { type: 'theory', tag: 'interceptor', section: 'Ворота', title: 'Interceptor — <em>до и после</em>', lead: 'Оборачивает обработчик, как подарочная упаковка.', minutes: 5,
        code: 'intercept(context: ExecutionContext, next: CallHandler) {\n  const started = Date.now();            // ДО обработчика\n  return next.handle().pipe(\n    tap(() => console.log(Date.now() - started + "ms")), // ПОСЛЕ\n  );\n}\n\n// изменить ответ\nreturn next.handle().pipe(map((data) => ({ data })));\n\n// ответить самому — обработчик не вызывается\nif (cached) return of(cached);',
        items: [['next.handle()', 'Вызов обработчика. Результат — поток rxjs.', 'CallHandler'], ['tap и map', 'tap — посмотреть, map — изменить ответ.', 'rxjs'], ['of(…)', 'Ответить без обработчика — кэш.', 'short-circuit']],
        notes: 'Из rxjs нужны только три функции: tap, map, of. Подробнее rxjs не изучаем.' },
      { type: 'theory', tag: 'pipe', section: 'Ворота', title: 'Свой <em>pipe</em>', lead: 'Превратить и проверить один параметр.', minutes: 3,
        code: '@Injectable()\nexport class ParseIdPipe implements PipeTransform<string, number> {\n  transform(value: string): number {\n    const id = Number(value);\n    if (!Number.isInteger(id) || id < 1)\n      throw new BadRequestException("id: положительное число");\n    return id;\n  }\n}\n\n@Get(":id")\nfindOne(@Param("id", ParseIdPipe) id: number) {}',
        items: [['transform', 'Получает значение, возвращает новое.', 'PipeTransform'], ['Ошибка', 'Бросить — и обработчик не вызовется.', 'BadRequestException'], ['Где', 'У параметра, у метода или для всех (APP_PIPE).', 'scope']],
        notes: 'ParseIntPipe и ValidationPipe — такие же классы, просто готовые.' },
      { type: 'theory', tag: 'filter', section: 'Ошибки', title: 'Фильтр <em>исключений</em>', lead: 'Один формат ошибок на весь API.', minutes: 5,
        code: '@Catch(HttpException)       // @Catch() — ловить вообще всё\nexport class HttpErrorFilter implements ExceptionFilter {\n  catch(exception: HttpException, host: ArgumentsHost) {\n    const ctx = host.switchToHttp();\n    const status = exception.getStatus();\n    ctx.getResponse().status(status).json({\n      error: { status, message: exception.message,\n               path: ctx.getRequest().url },\n    });\n  }\n}\n// { provide: APP_FILTER, useClass: HttpErrorFilter }',
        items: [['@Catch', 'Какие исключения ловить. Без аргумента — все.', 'Catch'], ['ArgumentsHost', 'Достать req и res.', 'host'], ['500', 'Неожиданное — «Ошибка сервера», подробности — в журнал.', 'safe errors']],
        notes: 'Фильтр ловит ошибки из guard, pipe, interceptor и сервиса — отовсюду.' },
      { type: 'theory', tag: 'декораторы', section: 'Ошибки', title: 'Свои <em>декораторы</em>', lead: 'Короче код и метки для guard.', minutes: 4,
        code: '// параметр: @User() user — имя из заголовка\nexport const User = createParamDecorator(\n  (_data: unknown, ctx: ExecutionContext) =>\n    ctx.switchToHttp().getRequest().headers["x-user"],\n);\n\n// метка: @Public() — можно без ключа\nexport const Public = () => SetMetadata("isPublic", true);\n\n// в глобальном guard\nconst isPublic = this.reflector.getAllAndOverride<boolean>(\n  "isPublic", [context.getHandler(), context.getClass()]);\nif (isPublic) return true;',
        items: [['createParamDecorator', 'Свой @Param: достать что-то из запроса.', 'param decorator'], ['SetMetadata', 'Повесить метку на метод.', 'metadata'], ['Reflector', 'Guard читает метку.', 'Reflector']],
        notes: 'Это основа @Public() и @Roles() в уроках про JWT и роли (12–13).' },
      { type: 'quiz', tag: 'проверка', section: 'Закрепление', title: 'Куда <em>положить</em>?', lead: 'Нужно: удалять заметку может только её автор.', minutes: 2,
        code: '// DELETE /notes/7\n// заголовок x-user: bek\n// заметка 7 принадлежит aiperi', question: 'Где проверять, что заметка своя?', choices: ['middleware', 'guard', 'в сервисе', 'фильтр'], correct: 2,
        explain: 'Guard знает, КТО пришёл. Чья заметка — знает только сервис: ему нужны данные из хранилища.', notes: 'Типичная ошибка — тащить данные в guard.' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Кто это <em>сделает</em>?', lead: 'Ученик отвечает — кликните по карточке.', minutes: 4, notes: 'Главное — объяснить «почему не другое».' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Ошибки guard, interceptor и фильтров.', minutes: 4, notes: 'Сначала группа объясняет причину.' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>магазин под охраной</em>', lead: 'Middleware, guard, interceptor, свой pipe, фильтр — и журнал порядка.', minutes: 35, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>заметки</em>', lead: 'Guard x-user, свой @User(), чужое — 403, формат ошибок, журнал.', minutes: 15, notes: 'Подглядывать в магазин можно.' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: фильтры и интерсепторы.' },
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
