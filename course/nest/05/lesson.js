/* NestJS #5. Жизненный цикл запроса
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0: цели и главное для итога, две разминки
   голосованием, «без кода» шаблоном движка (этапы в аэропорту), у каждой темы вопрос до объяснения и действие после.
   Свои виды «пять мест» и «конвейер» оставлены в первой теме; свои декораторы вошли в тему guard. Задания прежние.
   23.12 (Кирилл: «чтобы темы понятно разбирались даже для новичка»): пять тем с кодом из практики урока, у каждой вопрос до
   и действие после; первая тема показывает, где в коде стоит каждый этап; «без кода» на одном табло (аэропорт → запрос);
   @Public, «куда положить проверку» и конвейер стали необязательными: в 40 минут объяснения не помещаются.
   01.01: вместо набора кода проект «Закрытый клуб» (project/), домашнее по программе docs/PRACTICE.md. */
(() => {
  // код темы 1 «Путь запроса в коде»: конвейер подсвечивает в нём строку этапа
  const CODE = '@Module({\n  providers: [{ provide: APP_FILTER, useClass: HttpErrorFilter }],\n})\nexport class AppModule implements NestModule {\n  configure(consumer: MiddlewareConsumer) {\n    consumer.apply(RequestIdMiddleware).forRoutes("products");\n  }\n}\n// products.controller.ts\n@UseGuards(ApiKeyGuard)\n@UseInterceptors(TimingInterceptor)\n@Controller("products")\nexport class ProductsController {\n  @Get(":id") findOne(@Param("id", ParseIdPipe) id: number) {}\n}';
  const STAGES = [['middleware', [6]], ['guard', [10]], ['interceptor: до', [11]], ['pipe', [14]], ['обработчик', [14]], ['interceptor: после', [11]], ['filter', [2]]];
  // st — состояние каждого этапа: o — прошёл, x — остановил, s — пропущен, h — ответил сам, f — поймал ошибку
  const C = [
    { req: 'GET /products/2', st: 'oooooos', at: 5, res: '200 · { id: 2, title: "Кофе" }', say: 'Полный путь: middleware, guard, interceptor, pipe, обработчик и снова interceptor. Ошибок нет, фильтр не нужен.', term: 'request lifecycle — жизненный цикл запроса' },
    { req: 'POST /products  (без x-api-key)', st: 'ox----f', at: 1, err: true, res: '401 · { error: { message: "Нужен ключ API" } }', say: 'Guard бросил исключение: дальше запрос не идёт. Исключение поймал фильтр и ответил клиенту.', term: 'guard — охранник' },
    { req: 'GET /products/abc', st: 'ooox--f', at: 3, err: true, res: '400 · { error: { message: "id: положительное число" } }', say: 'Pipe не смог превратить «abc» в id. Обработчик не вызывался.', term: 'pipe — проверка параметра' },
    { req: 'GET /products/99', st: 'oooox-f', at: 4, err: true, res: '404 · { error: { message: "Нет товара 99" } }', say: 'Сервис бросил NotFoundException. «Interceptor: после» не сработал: ответ строит фильтр.', term: 'exception filter — фильтр исключений' },
    { req: 'GET /rates  (второй раз)', st: 'ooh---s', at: 2, res: '200 · из кэша, обработчик не вызывали', say: 'Interceptor может ответить сам: нашёл значение в кэше и не пустил запрос к обработчику.', term: 'cache — кэш' },
    { req: 'GET /boom  (throw new Error)', st: 'oooox-f', at: 6, err: true, res: '500 · { error: { message: "Ошибка сервера" } }', say: 'Неожиданная ошибка: фильтр с @Catch() отвечает 500 без подробностей, а текст пишет в журнал.', term: '@Catch() — поймать всё' },
  ];

  window.LESSON = {
    track: 'nest', n: 5, title: 'Жизненный цикл запроса', standard: 2,
    methods: ['NestMiddleware', 'MiddlewareConsumer', 'CanActivate', 'ExecutionContext', 'NestInterceptor', 'CallHandler', 'PipeTransform', 'ExceptionFilter', 'Catch', 'ArgumentsHost', 'UseGuards', 'UseInterceptors', 'APP_GUARD', 'APP_INTERCEPTOR', 'APP_FILTER', 'createParamDecorator', 'SetMetadata', 'Reflector'],
    materials: {
      joint: { title: 'Практика: магазин под охраной', files: ['src/TASK.ts', 'src/products/products.module.ts', 'src/common/trace.service.ts', 'src/app.module.ts', 'src/check.ts', 'package.json'] },
      solo: { title: 'Дополнительно: заметки', files: ['src/TASK.ts', 'src/notes/notes.module.ts', 'src/app.module.ts', 'src/check.ts', 'package.json'] },
      homework: { title: 'Домашнее задание: фильтры и интерсепторы', files: ['src/TASK.ts', 'src/app.module.ts', 'src/common/keys.ts', 'src/common/errors.service.ts', 'src/check.ts', 'package.json'] },
    },
    platform: {
      homework: `«Фильтры и интерсепторы»

Магазин отдаёт заказы всем подряд, а ошибки у него разные. Вы ставите охрану на всё приложение, общий вид ответов и ошибок, свой формат номера заказа и журнал поломок.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm start, адрес http://localhost:3000 (после изменений Ctrl+C и снова npm start).
4. Проверка: npm run check:api. Сравните строки с «Проверка:» в src/TASK.ts.
5. Проверка типов: npm run check, должно быть 0 ошибок.

Что нужно сделать (6 шагов):
• WrapInterceptor: каждый ответ лежит в поле data;
• ApiKeyGuard на всё приложение: ключ ищем в списке, 401 и 403;
• декоратор @Public(): три адреса открыты без ключа;
• OrderNumberPipe: из «ORD-2» получается номер 2;
• ErrorsFilter: у всех ошибок один вид;
• неожиданная ошибка: клиенту «Ошибка сервера», подробности в журнал.

В шагах написано, какой нужен результат, а код вы пишете сами. В конце есть бонус по желанию: курс из памяти на interceptor.

В конце TASK.ts письменно ответьте на 3 вопроса.
Если что-то забыли: презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Назвать порядок шагов запроса в Nest', 'order', 'middleware, guard, interceptor, pipe, обработчик; ошибки в filter'],
        ['Закрыть маршруты guard-ом', 'guard', '`canActivate`: true пропускает, исключение даёт 401 или 403'],
        ['Выполнить код до и после обработчика в interceptor', 'interceptor', 'Код до `next.handle()` идёт до обработчика, в `tap` после'],
        ['Написать свой pipe для параметра', 'pipe', '`transform` возвращает новое значение или бросает 400'],
        ['Задать один формат ошибок фильтром', 'filter', '`@Catch` ловит исключения, ответ всегда одного вида'],
      ],
    },
    end: {
      next: 'NestJS #6: безопасность и загрузка файлов.',
    },

    // «Без кода» (шаблон движка scene): одно табло на всех шагах. Пассажир проходит этапы по порядку → досмотр не пустил,
    // посадки не будет → у запроса в Nest такое же табло: guard не пустил, обработчик не вызван. Меняются только строки
    scene: { main: { steps: [
      { art: 'board', screen: true, title: 'РЕЙС 12:40', rows: [['Регистрация', 'ОК'], ['Досмотр', 'ОК'], ['Посадка', 'ждёт']], label: 'Этапы по порядку',
        say: 'Пассажир проходит этапы по порядку: регистрация, досмотр, посадка. Пропустить этап или поменять местами нельзя.' },
      { art: 'board', screen: true, title: 'РЕЙС 12:40', rows: [['Регистрация', 'ОК'], ['Досмотр', 'СТОП'], ['Посадка', '']], bad: 2, label: 'Досмотр не пустил',
        say: 'На досмотре в сумке нашли нож. Пассажира дальше не пускают: на посадку он не попадёт, хотя билет есть.' },
      { art: 'board', screen: true, title: 'POST /products', rows: [['middleware', 'ОК'], ['guard', 'ОК'], ['interceptor', 'ОК'], ['pipe', '400'], ['обработчик', '']], bad: 4, label: 'Запрос в Nest',
        say: 'Запрос в Nest идёт так же, по пяти этапам. Pipe нашёл ошибку в данных и вернул 400, поэтому обработчик не вызывался.' },
    ], sum: 'Запрос проходит этапы по порядку, и любой этап может его остановить.', term: 'request lifecycle — жизненный цикл запроса' } },

    views: {
      // Конвейер: какие этапы прошёл запрос и где остановился
      cycle(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, C.length - 1)), t = C[i];
        const LABEL = { o: '✓', x: '✗', s: '·', h: '↩', f: '⚑', '-': '—' };
        const rows = STAGES.map(([name], k) => {
          const v = t.st[k] || '-';
          return '<div class="lc-stage ' + ({ o: 'ok', x: 'bad', s: 'skip', h: 'hit', f: 'flt', '-': 'off' }[v]) + (k === t.at ? ' now' : '') + '"><b>' + LABEL[v] + '</b><span>' + h.esc(name) + '</span></div>';
        }).join('');
        return '<div class="pair ns-pair"><div class="pane left"><div class="pane-heading"><span>app.module · products.controller</span><span>ШАГ ' + (i + 1) + ' / ' + C.length + '</span></div>' + h.codeWindow(CODE, { active: STAGES[t.at][1], caption: 'app.module.ts · products.controller.ts' }) + h.stepButtons(i, C.length) + '</div>'
          + '<div class="pane right"><div class="cr-req"><span class="caps">запрос</span><b>' + h.esc(t.req) + '</b></div>'
          + '<div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>'
          + '<div class="lc-line">' + rows + '</div>'
          + '<div class="ns-res' + (t.err ? ' err' : '') + '"><span class="caps">ответ</span><b>' + h.esc(t.res) + '</b></div></div></div>';
      },
    },

    slides: [
      { self: 'Тема урока: путь запроса в Nest. В каком порядке работают его части, как guard не пускает без ключа, как interceptor засекает время, как свой pipe проверяет id и как фильтр отвечает на все ошибки одинаково.\n\nНа обложке пять умений: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1, notes: 'Прочитайте вслух пять пунктов. Скажите: сегодня пишем пять маленьких классов, каждый встаёт в своё место пути запроса. Все они пригодятся в практике и в домашнем задании.' },
      { self: 'Разминка по уроку Node #4: ошибка из маршрута пропускает остальные middleware и попадает в обработчик ошибок с четырьмя аргументами.\n\nВ Nest у этого есть своё место: filter.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>Express</em>', lead: 'Урок Node #4: порядок цепочки.', minutes: 2, file: 'app.js',
        code: 'app.use(logger);\napp.use(express.json());\napp.use("/products", productsRouter);\napp.use(notFound);\napp.use(errorHandler);   // (err, req, res, next)\n\n// в productsRouter бросили HttpError(404)',
        question: 'Кто ответит клиенту?', choices: ['logger', 'productsRouter', 'notFound', 'errorHandler'], correct: 3,
        explain: 'Ошибка ушла в next(err): Express пропускает обычные middleware и вызывает обработчик ошибок. Сегодня в Nest то же место займёт filter.', notes: 'Голосование. После ответа: «запомните, что ошибки идут в одно место, сегодня это будет filter».' },
      { self: 'Разминка по уроку NestJS #4: ValidationPipe включают для всех запросов через токен APP_PIPE.\n\nСегодня так же включают filter для всех: APP_FILTER. Для guard и interceptor есть APP_GUARD и APP_INTERCEPTOR.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>APP_PIPE</em>', lead: 'Урок NestJS #4: pipe для всех.', minutes: 1,
        code: '// app.module.ts\nproviders: [\n  { provide: ???, useClass: ValidationPipe },\n],', question: 'Как включить ValidationPipe для всех запросов?',
        choices: ['Провайдер с токеном APP_PIPE', '@UsePipes над каждым методом', 'new ValidationPipe() в сервисе', 'Никак'], correct: 0,
        explain: 'Провайдер с токеном APP_PIPE применяет pipe ко всем маршрутам. Для guard, interceptor и filter есть такие же токены.', notes: 'Голосование. Мостик: ValidationPipe это готовый pipe, сегодня напишем свой.' },
      { self: 'Пассажир в аэропорту проходит этапы по порядку: регистрация, досмотр, посадка. Если досмотр не пустил, посадки не будет.\n\nЗапрос в Nest проходит этапы так же: middleware, guard, interceptor, pipe, обработчик. Любой этап может его остановить.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Жизненный цикл запроса: <em>этапы</em>',
        lead: 'Табло рейса и табло запроса.', minutes: 2, notes: 'Без кода. На втором шаге спросите: «пассажира не пустили на досмотре. Он сядет в самолёт?» Нет. На третьем: «запрос без ключа. Обработчик вызовется?» Нет, guard остановил раньше.' },

      // ── Тема 1. Порядок: где в коде стоит каждый этап
      { self: 'Каждый этап это маленький класс, который вы напишете сегодня. Здесь видно, где его подключают.\n\nMiddleware вы знаете по Express (Node #4): функция use(req, res, next), в конце обязательно next(). В Nest его подключают в модуле, в методе configure, и он работает первым. Guard и interceptor ставят над контроллером, pipe у параметра. Потом вызывается обработчик.\n\nОшибку с любого этапа ловит filter: его подключают в модуле для всех.',
        id: 'order', focus: [[4, 8], [9, 15], [1, 3]], type: 'theory', tag: 'тема 1 из 5', section: 'Путь запроса', title: 'Путь запроса <em>в коде</em>',
        lead: 'Порядок один.', minutes: 3, file: 'app.module.ts · products.controller.ts',
        code: CODE,
        items: [
          ['Middleware', 'Как в Express, с `next()`. Стоит в `configure`.', 'middleware — промежуточный обработчик'],
          ['Контроллер', 'guard → interceptor → pipe → обработчик.', 'request lifecycle — жизненный цикл'],
          ['Ошибки', 'Исключение с любого этапа ловит filter.', 'exception filter — фильтр исключений'],
        ],
        notes: 'Не объясняйте пока, как написан каждый класс: это следующие темы. Здесь только «где стоит» и «в каком порядке сработает». Спросите: «порядок зависит от того, в каком порядке написаны строки?» Нет, порядок задаёт Nest.' },
      { self: 'Проверьте себя: запрос без ключа API и с id «abc». Guard требует ключ, pipe проверяет id. Какой ответ получит клиент?', type: 'quiz', vote: true, tag: 'проверка', section: 'Путь запроса',
        title: 'Кто <em>остановит</em>?', lead: 'Две ошибки в одном запросе.', minutes: 2, file: 'products.controller.ts',
        code: '@UseGuards(ApiKeyGuard)          // нет ключа: 401\n@Controller("products")\nexport class ProductsController {\n  @Delete(":id")                  // не число: 400\n  remove(@Param("id", ParseIdPipe) id: number) {}\n}\n\n// DELETE /products/abc   (заголовка x-api-key нет)',
        question: 'Какой ответ получит клиент?', choices: ['401: нужен ключ', '400: id не число', 'Оба: 401 и 400', '404: нет товара'], correct: 0,
        explain: 'Guard стоит раньше pipe. Он остановил запрос, и до проверки id дело не дошло. Клиент получает одну ошибку: первую на пути.', notes: 'Голосование. Кто выбрал 400, спросите: «кто работает раньше, guard или pipe?»' },

      // ── Тема 2. Guard
      { self: 'Проверьте себя до объяснения: в запросе нет ключа API совсем. Какой код ответа вернуть?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'Guard', title: 'Ключа <em>нет</em>', lead: 'Запрос без x-api-key.', minutes: 2, file: 'запрос',
        code: 'POST /products\nContent-Type: application/json\n\n{ "title": "Вафли" }\n\n// заголовка x-api-key нет совсем',
        question: 'Какой код вернуть без ключа?', choices: ['401', '403', '404', '500'], correct: 0,
        explain: '401 значит «кто вы? представьтесь». 403 значит «знаю, кто вы, но нельзя»: это для неверного ключа.', notes: 'Голосование до объяснения. Пример из жизни: 401 это «покажите пропуск», 403 это «пропуск есть, но в этот кабинет вам нельзя».' },
      { self: 'Guard решает, пускать ли запрос. Nest вызывает его метод canActivate перед обработчиком.\n\nВернул true: запрос идёт дальше. Бросил исключение: запрос остановился, клиент получил ошибку. Нет ключа: 401, ключ не тот: 403.\n\nGuard подключают над контроллером: @UseGuards(ApiKeyGuard).',
        id: 'guard', focus: [[3, 5], [6, 9], [10, 14]], type: 'theory', tag: 'тема 2 из 5', section: 'Guard', title: 'Guard: <em>пускать или нет</em>',
        lead: 'true пускает дальше.', minutes: 3, file: 'api-key.guard.ts',
        code: '@Injectable()\nexport class ApiKeyGuard implements CanActivate {\n  canActivate(context: ExecutionContext): boolean {\n    const req = context.switchToHttp().getRequest();\n    if (req.method === "GET") return true;\n    const key = req.headers["x-api-key"];\n    if (!key) throw new UnauthorizedException("Нужен ключ API");\n    if (key !== "secret")\n      throw new ForbiddenException("Неверный ключ API");\n    return true;\n  }\n}\n\n// над контроллером: @UseGuards(ApiKeyGuard)',
        items: [
          ['canActivate', 'Nest вызывает до обработчика. `true` пускает.', 'CanActivate — «можно пройти?»'],
          ['401 и 403', 'Нет ключа: 401. Не тот ключ: 403.', 'Unauthorized / Forbidden'],
          ['@UseGuards', 'Над контроллером: проверяет все маршруты.', 'UseGuards — подключить guard'],
        ],
        notes: 'Спросите: «а если вместо исключения написать return false?» Nest ответит 403 «Forbidden resource» без понятного текста. Поэтому бросаем исключение со своим текстом.' },
      { self: 'Попробуйте сами: guard для заметок пускает только того, кто прислал заголовок x-user.', type: 'try', tag: 'пропуски', section: 'Guard', title: 'Guard <em>по x-user</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// GET /notes\n//   с заголовком x-user: bek  → пускаем\n//   без заголовка x-user     → 401']], file: 'user.guard.ts',
        task: 'Что вписать вместо каждого ___?',
        how: 'canActivate(context: ExecutionContext): boolean {\n  const req = context.switchToHttp().___();\n  if (!req.headers["x-user"])\n    throw new ___Exception("Кто вы?");\n  return ___;\n}',
        answer: 'canActivate(context: ExecutionContext): boolean {\n  const req = context.switchToHttp().getRequest();\n  if (!req.headers["x-user"])\n    throw new UnauthorizedException("Кто вы?");\n  return true;\n}',
        lines: [['getRequest()', 'достать запрос, тот же req, что в Express.'], ['UnauthorizedException', '401: человек не представился.'], ['true', 'пустить запрос дальше.']],
        notes: 'Доп. вопрос: «почему не ForbiddenException?» 403 для того, кого знаем, но не пускаем. Здесь человек вообще не назвался.' },
      { self: 'Свой декоратор @Public() помечает маршрут «сюда можно без ключа». SetMetadata записывает на метод метку isPublic.\n\nМетка сама ничего не делает. Guard читает её через Reflector и, если она есть, пропускает запрос без ключа.\n\nЭто понадобится в домашнем задании: там guard работает для всего приложения, а несколько адресов открыты всем.',
        id: 'public', focus: [[1, 2], [4, 6], [7, 14]], type: 'theory', tag: 'свой декоратор', section: 'Guard', title: 'Метка <em>@Public()</em>',
        lead: 'Маршрут без ключа.', minutes: 2, file: 'public.decorator.ts · api-key.guard.ts',
        code: '// public.decorator.ts\nexport const Public = () => SetMetadata("isPublic", true);\n\n@Public()\n@Get()\nfindAll() { return this.products.findAll(); }\n// api-key.guard.ts\nconstructor(private reflector: Reflector) {}\ncanActivate(context: ExecutionContext): boolean {\n  const isPublic = this.reflector.getAllAndOverride("isPublic",\n    [context.getHandler(), context.getClass()]);\n  if (isPublic) return true;\n  // дальше проверка ключа, как раньше\n}',
        items: [
          ['SetMetadata', 'Записывает на метод метку `isPublic`.', 'metadata — метка'],
          ['@Public()', 'Над маршрутом, открытым без ключа.', 'decorator — декоратор'],
          ['Reflector', 'Guard читает метку и пускает без ключа.', 'Reflector — читает метки'],
        ],
        notes: 'Если не успели на уроке: скажите, что слайд есть в презентации и он нужен для домашнего задания. Частая ошибка: метку поставили, а guard её не читает.' },

      // ── Тема 3. Interceptor
      { self: 'Проверьте себя до объяснения: нужно засечь время каждого запроса, до и после обработчика. Что подходит?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Interceptor', title: 'Засечь <em>время</em>', lead: 'До и после обработчика.', minutes: 2, file: 'журнал',
        code: '// журнал каждого запроса:\n// GET /products  12 мс\n// POST /orders   48 мс\n// время = после − до',
        question: 'Что умеет работать до и после обработчика?', choices: ['interceptor', 'guard', 'pipe', 'filter'], correct: 0,
        explain: 'Guard и pipe работают только до обработчика, filter только при ошибке. Interceptor оборачивает обработчик целиком.',
        notes: 'Голосование до объяснения.' },
      { self: 'Interceptor оборачивает обработчик. Код до next.handle() выполняется до обработчика: запомнили время начала.\n\nnext.handle() вызывает обработчик. Его ответ приходит потоком (Observable из библиотеки rxjs), к потоку цепляют .pipe(…). Это слово совпало случайно: к нашим pipe для параметров оно отношения не имеет.\n\nВнутри tap код выполняется после обработчика: считаем, сколько прошло. map вместо tap заменяет ответ. А return of(cached) вместо next.handle() отвечает сам, и обработчик не вызывается: так делают кэш.',
        id: 'interceptor', focus: [[3, 4], [5, 5], [6, 14]], type: 'theory', tag: 'тема 3 из 5', section: 'Interceptor',
        title: 'Interceptor: <em>до и после</em>', lead: 'Обёртка вокруг обработчика.', minutes: 3, file: 'timing.interceptor.ts',
        code: '@Injectable()\nexport class TimingInterceptor implements NestInterceptor {\n  intercept(context: ExecutionContext, next: CallHandler) {\n    const started = Date.now();          // до обработчика\n    return next.handle().pipe(\n      tap(() => {                        // после обработчика\n        const ms = Date.now() - started;\n        console.log("Ответ за " + ms + " мс");\n      }),\n    );\n  }\n}\n// заменить ответ:   map((data) => ({ data }))\n// ответить из кэша: return of(cached)',
        items: [
          ['До next.handle()', 'Запоминаем время начала.', 'NestInterceptor — перехватчик'],
          ['next.handle()', 'Вызывает обработчик. `.pipe(…)` здесь не pipe параметров.', 'Observable — поток rxjs'],
          ['tap, map, of', '`tap` смотрит, `map` заменяет, `of` отвечает сам.', 'tap — подсмотреть'],
        ],
        notes: 'tap, map и of из библиотеки rxjs, она уже есть в проекте Nest. Спросите: «если забыть return перед next.handle()?» Nest получит undefined вместо потока: обработчик не вызовется, клиент получит 500. Кэш через of(cached) ждёт в бонусе домашнего задания.' },
      { self: 'Попробуйте сами: оберните каждый ответ в { data }.', type: 'try', tag: 'пропуски', section: 'Interceptor', title: 'Оберните <em>ответ</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// ответ обработчика:\n//   [1, 2, 3]\n// клиент получает:\n//   { data: [1, 2, 3] }']], file: 'wrap.interceptor.ts',
        task: 'Что вписать вместо каждого ___?',
        how: 'intercept(context: ExecutionContext, next: CallHandler) {\n  return next.___().pipe(map((data) => ({ ___ })));\n}',
        answer: 'intercept(context: ExecutionContext, next: CallHandler) {\n  return next.handle().pipe(map((data) => ({ data })));\n}',
        lines: [['next.handle()', 'вызвать обработчик.'], ['({ data })', 'то же, что { data: data }: объект с полем data. Скобки вокруг, чтобы стрелка вернула объект.']],
        notes: 'Доп. вопрос: «а tap вместо map?» Ответ не изменится: tap только смотрит.' },

      // ── Тема 4. Свой pipe
      { self: 'Проверьте себя до объяснения: свой pipe проверил id и бросил BadRequestException. Вызовется ли обработчик?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Pipe', title: 'Pipe <em>бросил</em>', lead: 'id не прошёл проверку.', minutes: 2, file: 'products.controller.ts',
        code: '// GET /products/abc\n@Get(":id")\nfindOne(@Param("id", ParseIdPipe) id: number) {}\n// ParseIdPipe: Number("abc") → NaN → throw',
        question: 'Вызовется ли обработчик?', choices: ['Нет: ответ 400, обработчик не вызывается', 'Да', 'Да, но без id', 'Ответ 500'], correct: 0,
        explain: 'Pipe работает до обработчика. Исключение останавливает запрос, и Nest отвечает кодом исключения.', notes: 'Голосование до объяснения.' },
      { self: 'В NestJS #1 вы писали @Param("id", ParseIntPipe): готовый pipe делает из строки число. Свой pipe нужен, когда правила свои: например, id целое и больше 0.\n\nPipe это класс с методом transform: получает значение из адреса и возвращает новое. Не подходит: бросает BadRequestException, клиент получает 400, обработчик не вызывается.\n\nСвой pipe ставят на место ParseIntPipe.',
        id: 'pipe', focus: [[3, 4], [5, 7], [11, 12]], type: 'theory', tag: 'тема 4 из 5', section: 'Pipe', title: 'Свой <em>pipe</em>',
        lead: 'Проверить и превратить значение.', minutes: 3, file: 'parse-id.pipe.ts',
        code: '@Injectable()\nexport class ParseIdPipe implements PipeTransform {\n  transform(value: string): number {\n    const id = Number(value);\n    if (!Number.isInteger(id) || id < 1)\n      throw new BadRequestException("id: положительное число");\n    return id;\n  }\n}\n\n@Get(":id")\nfindOne(@Param("id", ParseIdPipe) id: number) {}',
        items: [
          ['transform', 'Строку из адреса делает числом.', 'PipeTransform — pipe'],
          ['Проверка', '«abc», 2.5, 0: ошибка 400.', 'BadRequestException — 400'],
          ['Где ставят', 'В `@Param` вместо `ParseIntPipe`.', 'ParseIntPipe — готовый pipe'],
        ],
        notes: 'Спросите до второго шага: «что вернёт Number("abc")?» NaN. «А Number.isInteger(NaN)?» false: проверка ловит и это.' },
      { self: 'Попробуйте сами: pipe делает из строки число и не пускает дробные, отрицательные и ноль.', type: 'try', tag: 'пропуски', section: 'Pipe',
        title: 'Допишите <em>pipe</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// pipe для количества товара:\n//   строка из адреса → число\n//   не целое или меньше 1: 400']], file: 'parse-qty.pipe.ts',
        task: 'Что вписать вместо каждого ___?',
        how: 'transform(value: string): ___ {\n  const qty = Number(value);\n  if (!Number.isInteger(qty) || qty < 1)\n    throw new ___Exception("qty: целое от 1");\n  return ___;\n}',
        answer: 'transform(value: string): number {\n  const qty = Number(value);\n  if (!Number.isInteger(qty) || qty < 1)\n    throw new BadRequestException("qty: целое от 1");\n  return qty;\n}',
        lines: [['number', 'pipe возвращает уже число.'], ['BadRequestException', '400: клиент прислал не то.'], ['qty', 'это значение получит обработчик.']],
        notes: 'Доп. вопрос: «а если вернуть value?» TypeScript подчеркнёт: метод обещал number, а value строка. Без `: number` ошибки не было бы, и обработчик получил бы строку "3".' },

      // ── Тема 5. Фильтр исключений
      { self: 'Проверьте себя до объяснения: фронтенду нужны все ошибки в одном формате { error: { status, message } }. Где это сделать?', type: 'quiz',
        vote: true, tag: 'как думаете', section: 'Filter', title: 'Один <em>формат</em>', lead: 'Все ошибки одинаково.', minutes: 2, file: 'ответы сервера',
        code: '// сейчас ошибки разные:\n{ "statusCode": 404, "message": "Not Found" }\n{ "message": "Нужен ключ" }\n\n// нужно всегда:\n{ "error": { "status": 404, "message": "…" } }',
        question: 'Где задать формат всех ошибок?', choices: ['В фильтре исключений, один раз', 'В каждом контроллере', 'В guard', 'В pipe'], correct: 0,
        explain: 'Фильтр ловит исключения из любого места и отвечает в одном формате. В контроллерах ничего менять не нужно.',
        notes: 'Голосование до объяснения.' },
      { self: 'Фильтр исключений ловит ошибки и сам строит ответ. Это тот же обработчик ошибок с четырьмя аргументами из Express, только в Nest он класс.\n\n@Catch(HttpException) говорит, какие ошибки ловить: все ошибки Nest с кодом (400, 401, 404). host.switchToHttp() даёт запрос и ответ.\n\nОтвет всегда один: { error: { status, message, path } }. Для всех маршрутов фильтр подключают в модуле через APP_FILTER.',
        id: 'filter', focus: [[1, 3], [4, 5], [6, 12]], type: 'theory', tag: 'тема 5 из 5', section: 'Filter', title: 'Фильтр <em>исключений</em>',
        lead: 'Один формат ошибок.', minutes: 3, file: 'http-error.filter.ts',
        code: '@Catch(HttpException)\nexport class HttpErrorFilter implements ExceptionFilter {\n  catch(exception: HttpException, host: ArgumentsHost) {\n    const ctx = host.switchToHttp();\n    const status = exception.getStatus();\n    ctx.getResponse().status(status).json({\n      error: { status, message: exception.message,\n               path: ctx.getRequest().url },\n    });\n  }\n}\n// app.module.ts: { provide: APP_FILTER, useClass: HttpErrorFilter }',
        items: [
          ['@Catch', '`HttpException`: все ошибки Nest с кодом, от `NotFoundException` до `UnauthorizedException`.', 'Catch — поймать'],
          ['ArgumentsHost', 'Достаёт запрос и ответ.', 'host — доступ к запросу'],
          ['Один формат', 'Ответ `{ error: { status, message, path } }`.', 'APP_FILTER — для всех'],
        ],
        notes: 'Связь с Node #4: обработчик ошибок с четырьмя аргументами, только в Nest это класс. Покажите на примере: NotFoundException("Нет товара 99") → { error: { status: 404, message: "Нет товара 99", path: "/products/99" } }.' },
      { self: 'Проверьте себя: что ловит фильтр с @Catch() без аргумента?', type: 'quiz', vote: true, tag: 'проверка', section: 'Filter',
        title: '@Catch <em>без аргумента</em>', lead: 'Фильтр для всех ошибок.', minutes: 2, file: 'all-errors.filter.ts',
        code: '@Catch()\nexport class AllErrorsFilter implements ExceptionFilter {\n  catch(exception: unknown, host: ArgumentsHost) {}\n}\n\n// в сервисе: throw new Error("База не отвечает")',
        question: 'Что ловит @Catch() без аргумента?', choices: ['Все исключения', 'Только HttpException', 'Ничего', 'Только 404'], correct: 0,
        explain: 'Без аргумента фильтр ловит всё, в том числе обычный Error. Что ответить, решает его метод catch: обычно 500 «Ошибка сервера», а подробности в журнал.', notes: 'Голосование. Это нужно в домашнем задании: фильтр для всех ошибок и журнал неожиданных.' },
      { optional: true, self: 'Пройдите по шагам конвейер запроса: middleware, guard, interceptor до обработчика, pipe, обработчик, interceptor после и filter. Смотрите, где запрос может остановиться и кто отвечает клиенту.', type: 'cycle', tag: 'конвейер', section: 'Filter', title: 'Конвейер <em>запроса</em>', lead: 'Нажимайте «Следующий шаг»: какие этапы прошёл запрос и где остановился.', minutes: 3, steps: C.length, notes: 'Повторение всех тем, если осталось время. На каждом шаге спрашивайте до нажатия: «где остановится этот запрос?»' },
      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала смотрим, на каком этапе остановился запрос.', minutes: 3,
        notes: 'Каждый раз спрашивайте: «на каком этапе остановился запрос? кто ответил?»' },
      { type: 'type', project: 'Закрытый клуб', tag: 'проект урока', section: 'Практика', title: 'Проект <em>«Закрытый клуб»</em>', lead: 'Клуб, куда сова пускает по паролю, а в VIP-комнату только по списку.', minutes: 15, self: 'Нажмите «Собрать проект»: код печатают поверх бледного образца, а ответы сервера видны рядом после каждого шага. Ответы записаны с настоящего запуска. В конце проект можно скачать: на http://localhost:3000 откроется дверь клуба с совой, и друзья смогут угадывать ваш пароль.', notes: 'Каждый печатает в своём темпе. На слайде видно, сколько собрал каждый. Ждать всех не нужно: не успели, продолжат дома с того же места. После третьего шага спросите: «почему того, кто пришёл без пароля, счётчик не посчитал?» Guard остановил запрос раньше, до interceptor дело не дошло. После последнего: «мы не трогали ни один guard, почему ответ изменился?» Исключения отовсюду ловит filter.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm start. Во втором терминале npm run check:api.\n\nГлавное: шаги с 1 по 5. Шаг 6 делайте, если успели.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>магазин под охраной</em>',
        lead: 'Middleware, guard, interceptor, свой pipe и журнал порядка. Успели: фильтр.', minutes: 22, notes: 'Главное: шаги с 1 по 5, фильтр для тех, кто успел. Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nДальше самостоятельная работа. Домашнее задание ждёт в кабинете.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: заметки. Guard по заголовку x-user, свой декоратор @User(), чужая заметка даёт 403, один формат ошибок и журнал.\n\nПосле каждого шага проверяйте запросом. В конце npm run check:api.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>заметки</em>',
        lead: 'Guard x-user, свой @User(), чужое 403, формат ошибок, журнал.', minutes: 13, notes: 'Для тех, кто сделал практику урока раньше. Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'Запрос повис', file: 'request-id.middleware.ts', problem: 'Подключили middleware с заголовком, и все запросы повисли.', ask: 'Чего не хватает middleware?', bad: 'use(req: any, res: any, next: () => void) {\n  res.setHeader("X-Request-Id", id);\n}', good: 'use(req: any, res: any, next: () => void) {\n  res.setHeader("X-Request-Id", id);\n  next();\n}', why: 'Без next() запрос не идёт дальше: клиент ждёт, пока не кончится время ожидания.' },
      { title: 'Guard вернул false', file: 'api-key.guard.ts', problem: 'Без ключа клиент получает непонятный 403 «Forbidden resource».', ask: 'Как вернуть понятную ошибку?', bad: 'if (!key) return false;\n// 403 «Forbidden resource», без объяснений', good: 'if (!key)\n  throw new UnauthorizedException("Нужен ключ API");', why: 'false даёт общий 403. Исключение даёт нужный код и понятный текст.' },
      { title: 'Ответ 500', file: 'wrap.interceptor.ts', problem: 'Подключили interceptor-обёртку { data }, и каждый запрос отвечает 500.', ask: 'Что interceptor должен вернуть?', bad: 'intercept(ctx, next) {\n  next.handle().pipe(map((d) => ({ data: d })));\n}', good: 'intercept(ctx, next) {\n  return next.handle().pipe(\n    map((d) => ({ data: d })));\n}', why: 'Interceptor обязан вернуть поток. Без return Nest получает undefined: обработчик не вызывается, клиент получает 500.' },
      { title: '@Public не работает', file: 'api-key.guard.ts', problem: 'Пометили маршрут @Public, а guard всё равно требует ключ.', ask: 'Кто читает эту метку?', bad: 'export const Public = () => SetMetadata("isPublic", true);\n// guard не смотрит на метку', good: 'const isPublic = this.reflector\n  .getAllAndOverride("isPublic",\n    [context.getHandler(), context.getClass()]);\nif (isPublic) return true;', why: 'Метка это только данные. Читает её guard через Reflector.' },
      { title: 'Фильтр поймал не всё', file: 'http-error.filter.ts', problem: 'Фильтр ошибок ловит HttpException, а обычный Error уходит стандартным 500.', ask: 'Что именно ловит @Catch(HttpException)?', bad: '@Catch(HttpException)\n// throw new Error("…") → стандартный 500', good: '@Catch()\n// не-HttpException → свой 500 + журнал', why: 'Обычный Error не HttpException: фильтр его пропустит.' },
      { title: 'Права в guard', file: 'user.guard.ts', problem: 'Guard сам ищет заметку в данных, чтобы проверить владельца.', ask: 'Где место проверке по данным?', bad: 'canActivate(ctx) {\n  const note = notes.find(…);   // данные в guard\n  return note.owner === user;\n}', good: '// guard: кто пришёл\n// сервис: чья заметка → ForbiddenException', why: 'Guard решает по запросу. Решения по данным принимает сервис.' },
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
          ['Filter', 'APP_FILTER', 'если успели'],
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
      ['Middleware', 'middleware', ['`use(req, res, next)`: не забыть `next()`.', '`consumer.apply(M).forRoutes("x")`.', 'Не знает, какой метод вызовется.']],
      ['Guard', 'guard', ['`canActivate` → true или исключение.', '401: нет ключа, 403: нельзя.', '`@UseGuards` или `APP_GUARD`.']],
      ['Interceptor', 'interceptor', ['До `next.handle()`: до, в `tap`: после.', '`map`: заменить ответ.', '`of(value)`: ответить без обработчика.']],
      ['Pipe и filter', 'pipe · filter', ['`PipeTransform.transform(value)`.', '`@Catch()` + `host.switchToHttp()`.', '`APP_FILTER`: для всех.']],
      ['Декораторы', 'decorators', ['`createParamDecorator` → `@User()`.', '`SetMetadata` → `@Public()`.', 'Reflector читает метку в guard.']],
    ],
    exceptions: [
      'Middleware без next(): запрос висит.',
      'Guard с return false даёт общий 403. Бросайте исключение с текстом.',
      'Interceptor обязан вернуть next.handle() (с pipe), иначе 500 и обработчик не вызывается.',
      'Ошибки interceptor не оборачивает: их ловит фильтр.',
      'Middleware работает и для запросов, которые guard потом не пустит.',
      'Pipe бросил ошибку: обработчик не вызывается.',
      '@Catch(HttpException) не ловит обычный Error.',
      'Клиенту «Ошибка сервера», подробности только в журнал.',
      '@Public без Reflector в guard остаётся меткой и ничего не делает.',
      'Решения по данным (чья заметка) принимает сервис, не guard.',
    ],
  };
})();
