/* NestJS #1. Зачем NestJS: модули, контроллеры, сервисы */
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
    track: 'nest', n: 1, title: 'Зачем NestJS: модули, контроллеры, сервисы',
    methods: ['Module', 'Controller', 'Injectable', 'Get', 'Post', 'Patch', 'Delete', 'Param', 'Query', 'Body', 'HttpCode', 'ParseIntPipe', 'NotFoundException', 'BadRequestException', 'ConflictException', 'NestFactory'],
    materials: {
      joint: { title: 'Вместе: меню на NestJS', files: ['src/TASK.ts', 'src/main.ts', 'src/check.ts', 'package.json'] },
      solo: { title: 'Самостоятельно: модуль задач', files: ['src/TASK.ts', 'src/main.ts', 'src/check.ts', 'package.json'] },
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
      h1: 'Express<br><span>с порядком</span>',
      sub: 'Всё, что в Node мы раскладывали по слоям руками, NestJS делает правилом: модули, контроллеры, сервисы и внедрение зависимостей.',
      pills: ['@Module', '@Controller', '@Injectable', 'DI', '@Get · @Post', 'исключения'],
      console: [['@Get(":id")', 'GET /menu/:id', 'string'], ['ParseIntPipe', '"2" → 2', 'number'], ['NotFoundException', '404', 'error'], ['new Service()', 'не нужно', 'boolean']],
      input: '@Controller("menu")',
      caption: 'nestjs',
    },
    end: {
      h1: 'Модуль собирает,<br><em>Nest связывает.</em>',
      p: 'Модуль перечисляет контроллеры и сервисы. Контроллер — пути через декораторы, сервис — данные и правила. Nest сам создаёт объекты и передаёт их друг другу, переводит параметры и превращает исключения в правильные ответы.',
      tags: ['@Module({ controllers, providers })', '@Controller("menu")', 'constructor(private s: MenuService)', '@Param("id", ParseIntPipe)', 'throw new NotFoundException(…)'],
      next: 'контроллеры и маршруты: полный CRUD.',
    },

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

    guess: {
      main: {
        prompt: 'что будет?', cols: 4,
        items: [['сервис не в providers', '✗ Nest can\'t resolve dependencies', 'error'], ['return объект из метода', 'JSON и 200', 'element'], ['POST без @HttpCode', '201', 'number'], ['throw new NotFoundException()', '404 JSON', 'error'],
          ['/menu/abc с ParseIntPipe', '400', 'error'], ['два контроллера с одним сервисом', 'один и тот же объект', 'boolean'], ['забыли импорт модуля в AppModule', 'маршруты 404', 'error'], ['@Get(":id") выше @Get("stats")', '"stats" → 400', 'error']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 1, notes: 'NestJS #1. В Node #4 мы руками раскладывали код по слоям — каждый как хотел. Nest делает это правилом для всей команды. План: 5 — разминка, 30 — теория и схема, 35 — вместе, 15 — сами, 5 — итог.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>слои</em>', lead: 'Node #4.', minutes: 2,
        code: 'routes → controller → service → repository\n\n// где проверять «нет напитка» и бросать 404?', question: 'В каком слое?', choices: ['routes', 'controller', 'service', 'repository'], correct: 2,
        explain: 'Правила — в сервисе. В Nest та же идея: контроллер — пути, сервис — логика. Только теперь это не наша договорённость, а устройство фреймворка.', notes: 'Мост к уроку: слои уже знакомы.' },
      { type: 'cards', tag: 'части', section: 'NestJS', title: 'Три кирпича <em>Nest</em>', lead: 'Каждый файл — одна роль. Как слои из Node #4.', minutes: 4,
        cards: [
          ['Module', 'коробка', '@Module({ … })', 'Перечисляет контроллеры и сервисы. Приложение — дерево модулей.', 'menu.module.ts', '#e0234e'],
          ['Controller', 'пути', '@Controller · @Get · @Post', 'Принимает запрос, зовёт сервис, возвращает результат.', 'menu.controller.ts', '#61dafb'],
          ['Service', 'логика', '@Injectable()', 'Данные и правила. Бросает исключения с кодом.', 'menu.service.ts', '#7956f7'],
        ],
        notes: 'Nest — это Express внутри (platform-express) плюс правила и автоматизация.' },
      { type: 'theory', tag: 'контроллер', section: 'NestJS', title: 'Декораторы вместо <em>app.get</em>', lead: 'Путь, метод и параметры — над методом класса.', minutes: 5,
        code: '@Controller("menu")              // префикс /menu\nexport class MenuController {\n  constructor(private readonly menuService: MenuService) {}\n\n  @Get()                         // GET /menu?max=250\n  findAll(@Query("max") max?: string) { … }\n\n  @Get(":id")                    // GET /menu/2\n  findOne(@Param("id", ParseIntPipe) id: number) { … }\n\n  @Post()                        // POST /menu → 201\n  create(@Body() body: CreateDrink) { … }\n\n  @Delete(":id") @HttpCode(204)\n  remove(@Param("id", ParseIntPipe) id: number) { … }\n}',
        items: [['@Get · @Post', 'Метод HTTP и путь.', 'route decorators'], ['@Param · @Query · @Body', 'req.params, req.query, req.body.', 'param decorators'], ['return', 'Объект → JSON, POST → 201 сам.', 'response']],
        notes: 'Декоратор — функция над классом/методом/параметром, которая добавляет описание. TS: experimentalDecorators.' },
      { type: 'nest', tag: 'внутри', section: 'Внедрение', title: 'Что делает <em>Nest</em>', lead: 'Нажимайте «Следующий шаг»: запуск приложения и путь запроса.', minutes: 6, steps: N.length, notes: 'Главное: мы не пишем new. Nest создаёт и связывает — это DI.' },
      { type: 'theory', tag: 'DI', section: 'Внедрение', title: 'Внедрение <em>зависимостей</em>', lead: 'Класс просит то, что ему нужно, — Nest приносит.', minutes: 4,
        code: '// без DI — сами создаём и связываем\nconst service = new MenuService();\nconst controller = new MenuController(service);\n\n// с DI — только объявляем\n@Injectable()\nexport class MenuService {}\n\n@Controller("menu")\nexport class MenuController {\n  constructor(private readonly menuService: MenuService) {}\n}\n\n@Module({ controllers: [MenuController], providers: [MenuService] })\nexport class MenuModule {}',
        items: [['@Injectable', 'Класс можно внедрять.', 'provider'], ['providers', 'Модуль знает, кого создавать.', 'registration'], ['Один экземпляр', 'Все получают один и тот же объект.', 'singleton']],
        notes: 'Подробно DI и модули — Nest #3.' },
      { type: 'theory', tag: 'исключения', section: 'Ошибки', title: 'Исключения <em>с кодом</em>', lead: 'Как HttpError из Node #4 — только уже готовые.', minutes: 3,
        code: 'throw new BadRequestException("Нужны title и price");   // 400\nthrow new NotFoundException("Нет напитка 9");           // 404\nthrow new ConflictException("Slug games уже занят");    // 409\n\n// Nest отвечает сам:\n// { "statusCode": 404, "message": "Нет напитка 9", "error": "Not Found" }\n\n// неожиданная ошибка (throw new Error) → 500 «Internal server error»',
        items: [['Готовые классы', 'Нужный код — по имени исключения.', 'HttpException'], ['Формат', 'statusCode, message, error — одинаково везде.', 'error format'], ['500', 'Внутренности не показываются.', 'safe errors']],
        notes: 'Свои фильтры исключений — Nest #5.' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Что <em>будет</em>?', lead: 'Ученик отвечает — кликните по карточке.', minutes: 4, notes: 'Главные: сервис не в providers, забытый импорт модуля.' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Ошибки первых Nest-проектов.', minutes: 4, notes: 'Сообщения Nest при запуске очень подробные — читайте их.' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>меню на NestJS</em>', lead: 'Модуль, контроллер, сервис, внедрение, :id, ?max, POST, исключения.', minutes: 35, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>модуль задач</em>', lead: 'CRUD задач: фильтр, 404, 400, PATCH, DELETE 204.', minutes: 15, notes: 'Спрашивайте: «это в контроллер или в сервис?»' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: модуль категорий.' },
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
