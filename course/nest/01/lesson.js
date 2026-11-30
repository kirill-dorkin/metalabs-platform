/* NestJS #1. Зачем NestJS: модули, контроллеры, сервисы
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0: цели и главное для итога, две разминки
   голосованием, «без кода» шаблоном движка (франшиза кофейни), у каждой темы вопрос до объяснения и действие после.
   Свои виды «три кирпича» и «что делает Nest» оставлены внутри тем. Задания практики и домашнее задание прежние. */
(() => {
  const CODE = '@Module({ controllers: [MenuController], providers: [MenuService] })\nexport class MenuModule {}\n\n@Injectable()\nexport class MenuService { findOne(id: number) { … } }\n\n@Controller("menu")\nexport class MenuController {\n  constructor(private readonly menuService: MenuService) {}\n\n  @Get(":id")\n  findOne(@Param("id", ParseIntPipe) id: number) {\n    return this.menuService.findOne(id);\n  }\n}';
  // phase: start (запуск) / req (запрос); box: что в контейнере; routes; flow — шаги запроса
  const N = [
    { line: [1, 2], box: [], routes: [], flow: [], res: '',
      say: '`NestFactory.create(AppModule)` читает дерево модулей. Модуль — коробка: какие контроллеры и какие сервисы (providers) в ней живут.', term: 'module — модуль' },
    { line: [4, 5, 9], box: ['MenuService · создан 1 раз'], routes: [], flow: [], res: '',
      say: 'Конструктор контроллера просит MenuService. Nest видит это по типу, создаёт сервис ОДИН раз и хранит в контейнере.', term: 'DI container — контейнер' },
    { line: [7, 8, 9], box: ['MenuService · создан 1 раз', 'MenuController ← menuService'], routes: [], flow: [], res: '',
      say: 'Nest создаёт контроллер и сам передаёт ему сервис. new MenuService() мы не пишем — это внедрение зависимостей.', term: 'dependency injection' },
    { line: [7, 11], box: ['MenuService · создан 1 раз', 'MenuController ← menuService'], routes: ['GET /menu', 'GET /menu/:id', 'POST /menu'], flow: [], res: '',
      say: '@Controller("menu") + @Get(":id") → маршрут GET /menu/:id. Декораторы заменили app.get(…) из Express.', term: 'decorators — декораторы' },
    { line: [12, 13], box: ['MenuService · создан 1 раз', 'MenuController ← menuService'], routes: ['GET /menu', 'GET /menu/:id', 'POST /menu'], hit: 1, flow: ['GET /menu/2', 'ParseIntPipe: "2" → 2', 'controller.findOne(2)', 'menuService.findOne(2)'], res: '200 · { id: 2, title: "Раф" }',
      say: 'Запрос: pipe превратил строку в число, контроллер позвал сервис, сервис вернул объект. Nest сам сделал JSON и код 200.', term: 'request lifecycle' },
    { line: [13], box: ['MenuService · создан 1 раз', 'MenuController ← menuService'], routes: ['GET /menu', 'GET /menu/:id', 'POST /menu'], hit: 1, flow: ['GET /menu/9', 'ParseIntPipe: 9', 'menuService.findOne(9)', 'throw NotFoundException'], res: '404 · { statusCode: 404, message: "Нет напитка 9" }', err: true,
      say: 'Сервис бросил NotFoundException — Nest поймал и ответил 404 с JSON. Обработчик ошибок из Node #4 уже встроен.', term: 'built-in exceptions' },
    { line: [12], box: ['MenuService · создан 1 раз', 'MenuController ← menuService'], routes: ['GET /menu', 'GET /menu/:id', 'POST /menu'], hit: 1, flow: ['GET /menu/abc', 'ParseIntPipe: «abc» ✗'], res: '400 · Validation failed (numeric string is expected)', err: true,
      say: 'ParseIntPipe не пустил «abc» дальше — контроллер даже не вызывался. Проверку параметра сделал Nest.', term: 'pipe' },
  ];

  window.LESSON = {
    track: 'nest', n: 1, title: 'Зачем NestJS: модули, контроллеры, сервисы', standard: 2,
    methods: ['Module', 'Controller', 'Injectable', 'Get', 'Post', 'Patch', 'Delete', 'Param', 'Query', 'Body', 'HttpCode', 'ParseIntPipe', 'NotFoundException', 'BadRequestException', 'ConflictException', 'NestFactory'],
    materials: {
      joint: { title: 'Практика: меню на NestJS', files: ['src/TASK.ts', 'src/main.ts', 'src/check.ts', 'package.json'] },
      solo: { title: 'Дополнительно: модуль задач', files: ['src/TASK.ts', 'src/main.ts', 'src/check.ts', 'package.json'] },
      homework: { title: 'Домашнее задание: модуль категорий', files: ['src/TASK.ts', 'src/main.ts', 'src/check.ts', 'package.json'] },
    },
    platform: {
      homework: `«Модуль категорий»

Первый модуль на NestJS: категории магазина. Корневой контроллер с информацией об API, модуль с контроллером и сервисом, поиск, получение по id с ParseIntPipe, создание с проверкой и уникальным slug (409), изменение, статистика и удаление с кодом 204.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm start — http://localhost:3000 (после изменений — Ctrl+C и снова npm start).
4. Проверка: npm run check:api — сравните строки с «Проверка:» в src/TASK.ts.
5. Проверка типов: npm run check — 0 ошибок.

Что нужно сделать (10 шагов):
• AppController и модуль categories (module, controller, service);
• поиск ?q, GET по id, ParseIntPipe;
• создание: BadRequestException и ConflictException;
• PATCH, статистика выше :id;
• DELETE с @HttpCode(204).

В конце TASK.ts письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Собрать приложение из модуля, контроллера и сервиса', 'parts', 'Модуль собирает, контроллер принимает HTTP, сервис хранит правила'],
        ['Описать маршруты декораторами', 'decorators', '`@Get(":id")` и `@Param("id", ParseIntPipe)` вместо app.get'],
        ['Внедрить сервис в контроллер', 'di', 'Сервис в providers, контроллер получает его в constructor'],
        ['Ответить ошибкой через исключение Nest', 'exceptions', '`throw new NotFoundException(…)`, и Nest сам отвечает 404'],
      ],
    },
    end: {
      next: 'NestJS #2: контроллеры и маршруты, полный CRUD.',
    },

    // «Без кода» (шаблон движка scene): франшиза с готовым планом, у каждой точки одинаковое устройство; Nest так же
    scene: { main: { steps: [{ art: 'plan', tag: 'франшиза', label: 'Готовый план', say: 'Франшиза кофейни даёт готовый план: где зал, где кухня, кто за что отвечает. Его не изобретают заново.' }, { art: 'houses', names: ['menu', 'orders', 'users'], label: 'Модули', say: 'Каждая кофейня сети устроена одинаково. В Nest так же: у каждого модуля свой контроллер и свой сервис.' }, { art: 'editor', label: 'NestJS', ok: true, lines: ['@Controller("menu")', 'export class MenuController'], bad: [2, 13, 27], tip: 'контроллер', say: 'В коде роли называют декораторами: @Module, @Controller, @Injectable. Nest сам их связывает.' }], sum: 'Nest даёт готовую структуру: модуль, контроллер и сервис.', term: 'framework — фреймворк' } },

    views: {
      // Что делает Nest при запуске и на запрос
      nest(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, N.length - 1)), t = N[i];
        const box = t.box.length ? t.box.map((x) => '<div class="ns-obj">' + h.esc(x) + '</div>').join('') : '<em>пока пусто</em>';
        const routes = t.routes.length ? t.routes.map((r, k) => '<div class="ns-route' + (t.hit === k ? ' hit' : '') + '">' + h.esc(r) + '</div>').join('') : '<em>маршрутов ещё нет</em>';
        const flow = t.flow.length ? '<div class="ns-flow">' + t.flow.map((x, k) => '<span' + (t.err && k === t.flow.length - 1 ? ' class="bad"' : '') + '>' + h.esc(x) + '</span>').join('<i>→</i>') + '</div>' : '';
        return '<div class="pair ns-pair"><div class="pane left"><div class="pane-heading"><span>menu.module.ts · controller · service</span><span>ШАГ ' + (i + 1) + ' / ' + N.length + '</span></div>' + h.codeWindow(CODE, { active: t.line }) + h.stepButtons(i, N.length) + '</div>'
          + '<div class="pane right"><div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>'
          + '<div class="ns-grid"><div class="ns-box"><span class="caps">контейнер Nest</span>' + box + '</div><div class="ns-box routes"><span class="caps">маршруты</span>' + routes + '</div></div>'
          + flow + (t.res ? '<div class="ns-res' + (t.err ? ' err' : '') + '"><span class="caps">ответ</span><b>' + h.esc(t.res) + '</b></div>' : '') + '</div></div>';
      },
    },

    slides: [
      { self: 'Тема урока: NestJS. Приложение из модулей, контроллеров и сервисов, маршруты декораторами, внедрение сервиса и ошибки через исключения.\n\nНа обложке четыре умения: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1, notes: 'Прочитайте вслух четыре пункта. Всё из Node #4, только структуру теперь задаёт фреймворк.' },
      { self: 'Разминка по уроку Node #4: правила и проверки вроде «нет напитка» живут в сервисе. Контроллер только достаёт данные из запроса и отвечает.\n\nВ Nest те же слои, только с готовыми именами.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>слои</em>', lead: 'Урок Node #4: кто за что отвечает.', minutes: 2,
        code: 'routes → controller → service → repository\n\n// где проверять «нет напитка» и бросать 404?', question: 'В каком слое?',
        choices: ['routes', 'controller', 'service', 'repository'], correct: 2,
        explain: 'Это правило бизнеса: место ему в сервисе. Контроллер не знает, откуда данные, хранилище не знает правил.', notes: 'Голосование.' },
      { self: 'Разминка по уроку TS #5: private readonly в параметре конструктора сразу создаёт поле класса и записывает в него значение.\n\nТак в Nest контроллер получает сервис.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>конструктор</em>', lead: 'Урок TS #5: поле в параметре.',
        minutes: 2, code: 'class Cafe {\n  constructor(private readonly name: string) {}\n  hello() { return "Это " + this.name; }\n}',
        question: 'Что делает private readonly в параметре?',
        choices: ['Создаёт поле name и записывает значение', 'Ничего', 'Делает параметр необязательным', 'Ошибка'], correct: 0,
        explain: 'Короткая запись: поле объявлено и заполнено одной строкой. readonly значит, что его не поменять.', notes: 'Голосование.' },
      { self: 'NestJS похож на франшизу кофейни: готовый план, где зал, где кухня и кто за что отвечает. Каждая точка сети устроена одинаково.\n\nВ Nest такой план задают модуль, контроллер и сервис, а связывает их сам фреймворк.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'NestJS: <em>готовый план кофейни</em>',
        lead: 'Как франшиза с одинаковым устройством.', minutes: 2,
        notes: 'Без кода. Спросите: «зачем франшизе одинаковый план?» Новый сотрудник сразу знает, где что.' },
      { self: 'Приложение Nest собирают из трёх частей. Модуль перечисляет, из чего он состоит. Контроллер принимает HTTP-запрос и отвечает. Сервис хранит данные и правила.\n\nТо же разделение было в Node #4, только теперь его задаёт фреймворк.', id: 'parts', type: 'cards', tag: 'тема 1 из 4', section: 'NestJS', title: 'Три кирпича <em>Nest</em>', lead: 'Каждый файл — одна роль. Как слои из Node #4.', minutes: 4,
        cards: [
          ['Module', 'коробка', '@Module({ … })', 'Перечисляет контроллеры и сервисы. Приложение — дерево модулей.', 'menu.module.ts', '#e0234e'],
          ['Controller', 'пути', '@Controller · @Get · @Post', 'Принимает запрос, зовёт сервис, возвращает результат.', 'menu.controller.ts', '#61dafb'],
          ['Service', 'логика', '@Injectable()', 'Данные и правила. Бросает исключения с кодом.', 'menu.service.ts', '#7956f7'],
        ],
        notes: 'Nest — это Express внутри (platform-express) плюс правила и автоматизация.' },
      { self: 'Проверьте себя: кто в Nest принимает HTTP-запрос и отвечает на него?', type: 'quiz', vote: true, tag: 'проверка', section: 'NestJS',
        title: 'Кто <em>принимает</em>?', lead: 'Три части Nest.', minutes: 2, question: 'Кто принимает HTTP-запрос?',
        choices: ['Контроллер', 'Сервис', 'Модуль', 'main.ts'], correct: 0,
        explain: 'Контроллер принимает запрос и отвечает. Сервис хранит правила, модуль только перечисляет, из чего он состоит.', notes: 'Голосование.' },
      { self: 'Проверьте себя до объяснения: пришёл GET /menu/2, а id взяли через @Param("id") без ParseIntPipe. Что в id?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Контроллер', title: 'id <em>без pipe</em>', lead: 'GET /menu/2', minutes: 2,
        code: '@Get(":id")\nfindOne(@Param("id") id: number) { … }', question: 'Что на самом деле в id?',
        choices: ['"2", строка', '2, число', 'undefined', 'Ошибка 400'], correct: 0,
        explain: 'Из адреса всё приходит строкой, а тип number в TypeScript её не превращает. ParseIntPipe делает из строки число и проверяет его.',
        notes: 'Голосование до объяснения.' },
      { self: 'Вместо app.get маршруты описывают декораторами. @Controller("menu") задаёт префикс, @Get, @Post, @Delete над методом задают метод HTTP и путь.\n\n@Param, @Query и @Body достают данные из пути, строки запроса и тела. ParseIntPipe делает из строки число.\n\nreturn объекта даёт JSON, POST отвечает 201 сам, @HttpCode меняет статус.',
        id: 'decorators', focus: [[1, 6], [7, 10], [12, 13]], type: 'theory', tag: 'тема 2 из 4', section: 'Контроллер',
        title: 'Декораторы вместо <em>app.get</em>', lead: 'Метод, путь и данные над функцией.', minutes: 3, file: 'menu.controller.ts',
        code: '@Controller("menu")   // префикс /menu\nexport class MenuController {\n  @Get()   // GET /menu?max=250\n  findAll(@Query("max") max?: string) { … }\n\n  @Get(":id")   // GET /menu/2\n  findOne(@Param("id", ParseIntPipe) id: number) { … }\n\n  @Post()   // POST /menu → 201\n  create(@Body() body: CreateDrink) { … }\n\n  @Delete(":id") @HttpCode(204)\n  remove(@Param("id", ParseIntPipe) id: number) { … }\n}',
        items: [['@Controller · @Get', 'Префикс у класса, метод и путь над функцией.', 'route decorators — декораторы маршрутов'], ['@Param · @Query · @Body', 'Вместо req.params, req.query, req.body.', 'param decorators — декораторы параметров'], ['Ответ', 'return даёт JSON, POST отвечает 201, @HttpCode меняет.', 'response — ответ']],
        notes: 'Связь с Node #3: тот же REST, только записан декораторами.' },
      { self: 'Попробуйте сами: маршрут GET /tasks/:id с числовым id.', type: 'try', tag: 'пропуски', section: 'Контроллер', title: 'Опишите <em>маршрут</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// GET /tasks/:id\n//   id из пути\n//   нужен числом\n//   в контроллере TasksController']], file: 'tasks.controller.ts',
        task: 'Что вписать вместо каждого ___?', how: '@___(":id")\nfindOne(@Param("id", ___) id: number) {\n  return this.tasks.findOne(id);\n}',
        answer: '@Get(":id")\nfindOne(@Param("id", ParseIntPipe) id: number) {\n  return this.tasks.findOne(id);\n}',
        lines: [['@Get(":id")', 'метод GET и путь с параметром.'], ['ParseIntPipe', 'строка из адреса становится числом.']],
        notes: 'Доп. вопрос: «а GET /tasks/abc?» ParseIntPipe ответит 400.' },
      { self: 'Проверьте себя до объяснения: контроллеру нужен сервис меню. Кто его создаст?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'Внедрение', title: 'Кто создаст <em>сервис</em>?', lead: 'Контроллеру нужен MenuService.', minutes: 2,
        question: 'Кто создаёт сервис для контроллера?',
        choices: ['Nest сам, если сервис есть в providers модуля', 'Пишем new MenuService() в контроллере', 'main.ts', 'Никто'], correct: 0,
        explain: 'Это внедрение зависимостей: Nest сам создаёт сервис и передаёт его в конструктор контроллера. new писать не нужно.',
        notes: 'Голосование до объяснения.' },
      { self: 'Без внедрения зависимостей сервис создают и связывают руками через new. В Nest только объявляют.\n\n@Injectable() значит, что класс можно внедрять. В модуле его перечисляют в providers.\n\nКонтроллер просит сервис в конструкторе, и Nest передаёт его. Сервис один на всё приложение.',
        id: 'di', focus: [[6, 7], [12, 14], [10, 10]], type: 'theory', tag: 'тема 3 из 4', section: 'Внедрение', title: 'Внедрение <em>зависимостей</em>',
        lead: 'Объявляем, а создаёт Nest.', minutes: 3, file: 'menu.module.ts',
        code: '// без DI: сами создаём и связываем\nconst service = new MenuService();\nconst controller = new MenuController(service);\n\n// с DI: только объявляем\n@Injectable()\nexport class MenuService {}\n\nexport class MenuController {\n  constructor(private readonly menuService: MenuService) {}\n}\n@Module({ controllers: [MenuController],\n  providers: [MenuService] })\nexport class MenuModule {}',
        items: [['@Injectable', 'Класс можно внедрять.', 'provider — поставщик'], ['providers', 'Модуль знает, кого создавать.', 'registration — регистрация'], ['constructor', 'Контроллер просит сервис, Nest передаёт.', 'dependency injection — внедрение зависимостей']],
        notes: 'Сервис один на всё приложение: все контроллеры получают тот же объект.' },
      { self: 'Пройдите по шагам, что делает Nest при запуске и на запрос: собирает модули, создаёт сервисы, передаёт их контроллерам и находит нужный метод.', type: 'nest', tag: 'внутри', section: 'Внедрение', title: 'Что делает <em>Nest</em>', lead: 'Нажимайте «Следующий шаг»: запуск приложения и путь запроса.', minutes: 3, steps: N.length, notes: 'Главное: мы не пишем new. Nest создаёт и связывает — это DI.' },
      { self: 'Проверьте себя: MenuService забыли добавить в providers модуля. Что будет при запуске?', type: 'quiz', vote: true, tag: 'проверка',
        section: 'Внедрение', title: 'Забыли <em>providers</em>', lead: 'Сервиса нет в модуле.', minutes: 2, question: 'Что будет при запуске?',
        choices: ['Ошибка: Nest не может найти зависимость контроллера', 'Всё работает', 'Сервис создастся сам', 'Ответ 404'], correct: 0,
        explain: 'Nest пишет «Nest can\'t resolve dependencies of the MenuController»: он не знает, откуда взять сервис. Нужно добавить его в providers.',
        notes: 'Голосование.' },
      { self: 'Проверьте себя до объяснения: сервис бросил new NotFoundException("Нет напитка 9"). Что получит клиент?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Исключения', title: 'Исключение <em>Nest</em>', lead: 'NotFoundException в сервисе.', minutes: 2,
        question: 'Что получит клиент?', choices: ['404 и JSON с текстом ошибки', '500', 'Пустой ответ', '200'], correct: 0,
        explain: 'У исключений Nest есть свой код. Nest сам ловит их и отвечает этим кодом и JSON с message.', notes: 'Голосование до объяснения.' },
      { self: 'У Nest готовые исключения с кодом в имени: BadRequestException даёт 400, NotFoundException 404, ConflictException 409.\n\nNest отвечает сам, всегда одинаково: statusCode, message, error.\n\nНеожиданная ошибка (обычный throw new Error) даёт 500 без подробностей: внутренности сервера не показываются.',
        id: 'exceptions', focus: [[1, 3], [5, 8], [10, 11]], type: 'theory', tag: 'тема 4 из 4', section: 'Исключения', title: 'Исключения <em>с кодом</em>',
        lead: 'Бросаем, а отвечает Nest.', minutes: 2, file: 'menu.service.ts',
        code: 'throw new BadRequestException("Нужны поля");   // 400\nthrow new NotFoundException("Нет напитка 9");   // 404\nthrow new ConflictException("Имя занято");   // 409\n\n// Nest отвечает сам:\n// { "statusCode": 404,\n//   "message": "Нет напитка 9",\n//   "error": "Not Found" }\n\n// неожиданная ошибка (throw new Error):\n// 500 «Internal server error»',
        items: [['Готовые классы', 'Нужный код по имени исключения.', 'HttpException — исключение HTTP'], ['Формат', 'statusCode, message, error одинаково везде.', 'error format — формат ошибки'], ['500', 'Внутренности не показываются.', 'safe errors — безопасные ошибки']],
        notes: 'Связь с Node #4: HttpError мы писали сами, в Nest он встроен.' },
      { self: 'Попробуйте сами: задачи нет, ответьте 404, а пустое название 400.', type: 'try', tag: 'пропуски', section: 'Исключения',
        title: 'Бросьте <em>исключение</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// в TasksService:\n//   задачи с таким id нет: 404\n//   пустое название: 400']], file: 'tasks.service.ts',
        task: 'Что вписать вместо каждого ___?',
        how: 'if (!task) throw new ___Exception("Нет задачи " + id);\nif (!title) throw new ___Exception("Нужно название");',
        answer: 'if (!task) throw new NotFoundException("Нет задачи " + id);\nif (!title) throw new BadRequestException("Нужно название");',
        lines: [['NotFoundException', '404: такого нет.'], ['BadRequestException', '400: клиент прислал не то.']],
        notes: 'Доп. вопрос: «а повтор имени?» ConflictException, 409.' },
      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала читаем терминал Nest, потом исправляем.', minutes: 3,
        notes: 'Каждый раз спрашивайте: «сервис есть в providers? контроллер есть в модуле?»' },
      { type: 'type', tag: 'на время', section: 'Практика', title: 'Печатаем <em>код</em>', lead: 'Код из тем урока: наберите его сами и сравните с прошлым разом.', minutes: 5, self: "Нажмите на код и печатайте прямо по нему, пока идёт время. Ещё не набранное — бледное, набранное верно — ярким цветом, ошибка — красным. Раскладка — английская. Отступы в начале строк можно не ставить. Результат — знаков в минуту: в следующий раз сравните с собой.", notes: 'Выберите время на код (− и +) и нажмите «Старт» — у всех пойдёт время; самим печатать не нужно. Под кодом видно, кто сколько набрал. «Закончить» — остановить раньше, «Следующий код» — дальше. Цель — привычка печатать код быстро, а не соревнование: результат каждый видит только свой.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm run start:dev. Во втором терминале npm run check:api.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>меню на NestJS</em>',
        lead: 'Модуль, контроллер, сервис, внедрение, :id, ?max, POST, исключения.', minutes: 35, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока. Дальше самостоятельная работа и домашнее задание.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное. Потом тест урока.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: модуль задач. Полный набор для задач: фильтр, 404, 400, PATCH и DELETE с ответом 204.\n\nПосле каждого шага проверяйте запросом. В конце npm run check:api.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>модуль задач</em>',
        lead: 'Задачи: фильтр, 404, 400, PATCH, DELETE 204.', minutes: 15, notes: 'Для тех, кто сделал практику урока раньше. Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'Can\'t resolve dependencies', problem: 'Подключили MenuController, а Nest пишет «can\'t resolve dependencies».', ask: 'Где зарегистрирован MenuService?', bad: '@Module({ controllers: [MenuController] })\n// Nest can\'t resolve dependencies', good: '@Module({\n  controllers: [MenuController],\n  providers: [MenuService],\n})', why: 'Сервис надо зарегистрировать в providers модуля.' },
      { title: 'Все пути 404', problem: 'Сервер запустился, а все пути /menu отвечают 404.', ask: 'Знает ли AppModule про MenuModule?', bad: '@Module({ controllers: [AppController] })\nexport class AppModule {}\n// MenuModule не подключён', good: '@Module({\n  imports: [MenuModule],\n  controllers: [AppController],\n})', why: 'Модуль, которого нет в дереве, Nest не видит.' },
      { title: 'id — строка', problem: 'Хотели найти напиток по id 2, а find ничего не находит.', ask: 'Превращает ли тип number строку в число?', bad: 'findOne(@Param("id") id: number)\n// id === "2", find не находит', good: 'findOne(@Param("id", ParseIntPipe) id: number)', why: 'Тип в TS ничего не превращает. Превращает pipe.' },
      { title: 'new в контроллере', problem: 'Сервис работает, но у каждого контроллера свои данные.', ask: 'Кто должен создавать сервис?', bad: 'export class MenuController {\n  private menuService = new MenuService();\n}', good: 'constructor(\n  private menuService: MenuService,\n) {}', why: 'Иначе у каждого свой сервис и свои данные — DI не работает.' },
      { title: 'res.status вручную', problem: 'Отвечаем 404 вручную через res — и код усложнился.', ask: 'Как в Nest сообщают об ошибке?', bad: 'findOne(@Res() res) {\n  if (!drink) return res.status(404).json(…);\n}', good: 'if (!drink)\n  throw new NotFoundException("Нет напитка");\nreturn drink;', why: 'В Nest бросают исключения и возвращают значения — ответ строит фреймворк.' },
      { title: '"stats" — не число', problem: 'Запрос GET /categories/stats отвечает 400.', ask: 'Какой маршрут перехватил «stats»?', bad: '@Get(":id") findOne(…)\n@Get("stats") stats()\n// GET /categories/stats → 400', good: '@Get("stats") stats()\n@Get(":id") findOne(…)', why: 'Маршруты сверяются по порядку объявления, как в Express.' },
    ],

    practice: {
      joint: {
        title: 'Меню на NestJS', files: 'src/TASK.ts',
        tasks: [
          ['Корень', 'AppModule · AppController', 'НОВОЕ'],
          ['Сервис', '@Injectable', 'НОВОЕ'],
          ['Внедрение', 'constructor', 'DI'],
          ['Один', ':id + 404', 'исключение'],
          ['Pipe', 'ParseIntPipe', '400'],
          ['Фильтр', '@Query', 'max'],
          ['Создать', '@Post + @Body', '201'],
          ['404', 'сам', 'проверка'],
        ],
      },
      solo: {
        title: 'Модуль задач', files: 'src/TASK.ts',
        tasks: [
          ['Модуль', 'три файла', 'структура'],
          ['Фильтр', '@Query', 'done'],
          ['Один', 'ParseIntPipe', '404'],
          ['Создать', '@Post', '400'],
          ['Изменить', '@Patch', 'spread'],
          ['Удалить', '@HttpCode(204)', 'DELETE'],
          ['Итог', 'GET', 'проверка'],
          ['Слои', 'проверить', 'контроллер тонкий'],
        ],
      },
    },

    glossary: [
      ['Фреймворк', 'framework', '«фреймворк»', 'NestJS'],
      ['Модуль', 'module', '«модуль»', '@Module'],
      ['Контроллер', 'controller', '«контроллер»', '@Controller'],
      ['Сервис / провайдер', 'provider', '«провайдер»', '@Injectable'],
      ['Декоратор', 'decorator', '«декоратор»', '@Get()'],
      ['Внедрение зависимостей', 'dependency injection', '«ди-ай»', 'constructor(…)'],
      ['Контейнер', 'IoC container', '«контейнер»', 'Nest создаёт объекты'],
      ['Один экземпляр', 'singleton', '«синглтон»', 'один сервис на всех'],
      ['Канал преобразования', 'pipe', '«пайп»', 'ParseIntPipe'],
      ['Исключение', 'exception', '«эксепшн»', 'NotFoundException'],
      ['Конфликт', 'ConflictException', '«конфликт»', '409'],
      ['Код ответа', 'HttpCode', '«хттп код»', '@HttpCode(204)'],
      ['Корневой модуль', 'root module', '«рут модуль»', 'AppModule'],
      ['Запуск', 'bootstrap', '«бутстрап»', 'NestFactory.create'],
    ],

    summary: [
      ['Модуль', 'module', ['`@Module({ imports, controllers, providers })`.', 'AppModule — корень.', 'Фича — свой модуль.']],
      ['Контроллер', 'controller', ['`@Controller("menu")` — префикс.', '`@Get(":id")`, `@Post()`, `@Patch`, `@Delete`.', 'Только пути и вызовы сервиса.']],
      ['Параметры', 'params', ['`@Param("id", ParseIntPipe)`.', '`@Query("max")`, `@Body()`.', 'Строки из адреса — через pipe.']],
      ['Сервис', 'service', ['`@Injectable()`.', 'Данные и правила.', 'Бросает исключения.']],
      ['DI', 'injection', ['`constructor(private readonly s: S)`.', 'Сервис — в providers.', 'Один экземпляр на модуль.']],
      ['Ответы', 'responses', ['return объект → JSON 200.', 'POST → 201, `@HttpCode(204)`.', 'Исключения → код и JSON.']],
    ],
    exceptions: [
      'Сервис не в providers — приложение не запустится.',
      'Модуль не в imports — его маршруты 404.',
      'Тип number у @Param не превращает строку — нужен ParseIntPipe.',
      'new Service() в контроллере ломает DI.',
      'Порядок маршрутов важен: «stats» выше «:id».',
      'POST отвечает 201 сам, DELETE — @HttpCode(204).',
      'Не используйте @Res без нужды — Nest строит ответ сам.',
      'Неожиданная ошибка → 500 без подробностей.',
      'Nest собирается через tsc: изменили код — пересоберите (npm start).',
      'Декораторам нужен reflect-metadata и emitDecoratorMetadata.',
    ],
  };
})();
