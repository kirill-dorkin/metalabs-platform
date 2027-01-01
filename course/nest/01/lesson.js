/* NestJS #1. Зачем NestJS: модули, контроллеры, сервисы
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0.
   23.12 (Кирилл: «чтобы темы понятно разбирались даже для новичка», «минимум 5 нужных кусков кода»): пять тем по пути запроса
   (контроллер → данные запроса → модуль → сервис → исключения), у каждой код из практики «меню» и мостик от Express из Node #4;
   «без кода» теперь кафе: официант (контроллер), кухня (сервис), смена (модуль). Код тем проверен компиляцией с @nestjs/common 10.
   Задания практики прежние. 01.01: вместо набора кода проект «Цитатник друзей» (project/), домашнее по программе docs/PRACTICE.md. */
(() => {
  const CODE = '@Module({ controllers: [MenuController], providers: [MenuService] })\nexport class MenuModule {}\n\n@Injectable()\nexport class MenuService { findOne(id: number) { … } }\n\n@Controller("menu")\nexport class MenuController {\n  constructor(private readonly menuService: MenuService) {}\n\n  @Get(":id")\n  findOne(@Param("id", ParseIntPipe) id: number) {\n    return this.menuService.findOne(id);\n  }\n}';
  // box: что в контейнере; routes: маршруты; flow: шаги запроса
  const BOX = ['MenuService · создан 1 раз', 'MenuController ← menuService'], ROUTES = ['GET /menu/:id'];
  const N = [
    { line: [1, 2], box: [], routes: [], flow: [], res: '',
      say: 'При запуске `NestFactory.create(AppModule)` читает модули. Модуль это список: какие контроллеры и какие сервисы (providers) в нём.', term: 'module — модуль' },
    { line: [4, 5, 9], box: BOX.slice(0, 1), routes: [], flow: [], res: '',
      say: 'Конструктор контроллера просит MenuService. Nest видит это по типу, создаёт сервис один раз и кладёт в контейнер.', term: 'DI container — контейнер Nest' },
    { line: [7, 8, 9], box: BOX, routes: [], flow: [], res: '',
      say: 'Nest создаёт контроллер и сам передаёт ему сервис. `new MenuService()` мы не пишем: это внедрение зависимостей.', term: 'dependency injection — внедрение зависимостей' },
    { line: [7, 11], box: BOX, routes: ROUTES, flow: [], res: '',
      say: '`@Controller("menu")` и `@Get(":id")` дают маршрут GET /menu/:id. Сервер готов принимать запросы.', term: 'route — маршрут' },
    { line: [12, 13], box: BOX, routes: ROUTES, hit: 0, flow: ['GET /menu/2', 'ParseIntPipe: "2" → 2', 'controller.findOne(2)', 'menuService.findOne(2)'], res: '200 · { "id": 2, "title": "Раф", "price": 280 }',
      say: 'Запрос: pipe сделал из строки число, контроллер позвал сервис, сервис вернул объект. JSON и код 200 Nest сделал сам.', term: 'request — запрос' },
    { line: [13], box: BOX, routes: ROUTES, hit: 0, flow: ['GET /menu/9', 'ParseIntPipe: 9', 'menuService.findOne(9)', 'throw NotFoundException'], res: '404 · { "message": "Нет напитка 9", … }', err: true,
      say: 'Сервис бросил NotFoundException. Nest поймал его и ответил 404 с JSON. Обработчик ошибок из Node #4 тут уже встроен.', term: 'exception — исключение' },
    { line: [12], box: BOX, routes: ROUTES, hit: 0, flow: ['GET /menu/abc', 'ParseIntPipe: «abc» ✗'], res: '400 · Validation failed (numeric string is expected)', err: true,
      say: 'ParseIntPipe не пропустил «abc», и контроллер даже не вызывался. Проверку параметра сделал Nest.', term: 'pipe — пайп' },
  ];

  window.LESSON = {
    track: 'nest', n: 1, title: 'Зачем NestJS: модули, контроллеры, сервисы', standard: 2,
    methods: ['Module', 'Controller', 'Injectable', 'Get', 'Post', 'Patch', 'Delete', 'Param', 'Query', 'Body', 'HttpCode', 'ParseIntPipe', 'NotFoundException', 'BadRequestException', 'ConflictException', 'NestFactory'],
    materials: {
      joint: { title: 'Практика: меню на NestJS', files: ['src/TASK.ts', 'src/main.ts', 'src/check.ts', 'package.json'] },
      solo: { title: 'Дополнительно: модуль задач', files: ['src/TASK.ts', 'src/main.ts', 'src/check.ts', 'package.json'] },
      homework: { title: 'Домашнее задание: модуль категорий', files: ['src/TASK.ts', 'src/categories/categories.service.ts', 'src/main.ts', 'src/check.ts', 'package.json'] },
    },
    platform: {
      homework: `«Модуль категорий»

Первый модуль на NestJS: категории магазина. Приветствие API, модуль с контроллером и сервисом, одна категория по номеру, поиск, создание с проверкой полей и уникальным slug (409), статистика.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm start, адрес http://localhost:3000 (после изменений Ctrl+C и снова npm start).
4. Проверка: npm run check:api. Сравните строки с «Проверка:» в src/TASK.ts.
5. Проверка типов: npm run check, должно быть 0 ошибок.

Что нужно сделать (8 шагов):
• AppController и модуль categories (module, controller, service);
• одна категория по номеру: ParseIntPipe и ответ 404;
• поиск по названию;
• создание: новая категория, занятый slug (409), пустые поля (400);
• статистика через reduce.

В шагах с новой темой есть «Как» с пропусками, остальное вы пишете сами. В конце есть бонус по желанию: изменить и удалить категорию.

В конце TASK.ts письменно ответьте на 3 вопроса.
Если что-то забыли: презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Описать маршрут контроллера декораторами', 'controller', '`@Controller("menu")` и `@Get()` над методом, а `return` даёт JSON'],
        ['Получить данные запроса в методе контроллера', 'params', '`@Param` с `ParseIntPipe`, `@Query` и `@Body` вместо req'],
        ['Подключить модуль к приложению', 'module', 'Модуль перечисляет контроллеры, AppModule подключает его в imports'],
        ['Внедрить сервис в контроллер', 'di', 'Сервис в providers, контроллер получает его в constructor'],
        ['Ответить ошибкой через исключение Nest', 'exceptions', '`throw new NotFoundException(…)`, и Nest сам отвечает 404'],
      ],
    },
    end: {
      next: 'NestJS #2: контроллеры и маршруты, полный CRUD.',
    },

    // «Без кода» (шаблон движка scene): кафе. Официант принимает заказ (контроллер), кухня готовит (сервис), управляющий
    // составил смену и дал официанту кухню (модуль и внедрение). Роли в кафе совпадают с ролями классов Nest один к одному
    scene: { main: { steps: [
      { art: 'table', num: '4', waiter: [['Напиток', 'Раф'], ['Сахар', 'нет']], label: 'Официант', say: 'Официант принимает заказ у стола и несёт его на кухню. Кофе он не варит и рецептов не знает.' },
      { art: 'kitchen', tag: 'КУХНЯ', cook: true, out: ['Раф'], label: 'Кухня', say: 'Кухня готовит по рецептам и знает, чего нет на складе. С гостями она не разговаривает.' },
      { art: 'board', title: 'СМЕНА', rows: [['Зал', 'официант'], ['Кухня', 'повар']], label: 'Управляющий', say: 'Управляющий составил смену и поставил повара на кухню. Официант не ищет повара сам: кухня у него уже есть.' },
      { art: 'editor', label: 'NestJS', ok: true, lines: ['@Controller  // официант', '@Injectable  // кухня', '@Module      // смена'], bad: [3, 0, 7], tip: 'Nest связывает сам', say: 'В коде роли отмечают пометками со знаком @. Nest читает их и сам отдаёт кухню официанту.' },
    ], sum: 'Контроллер принимает запрос, сервис делает работу, модуль их собирает.', term: 'framework — фреймворк, каркас с готовыми ролями' } },

    guess: {
      // думаем ДО объяснения: у каждой карточки свой вопрос; адрес собирают из пути класса и пути метода, как в router.get
      routes: {
        prompt: 'какой адрес?', cols: 2, file: 'menu.controller.ts',
        items: [
          ['@Controller("menu")\nexport class MenuController {\n  @Get()\n  findAll() { … }', 'GET /menu', 'string', 'На какой адрес ответит?', 'Путь класса `menu`, у метода пути нет: остаётся `/menu`.'],
          ['@Controller("menu")\nexport class MenuController {\n  @Get("popular")\n  popular() { … }', 'GET /menu/popular', 'string', 'На какой адрес ответит?', 'Путь метода дописывается к пути класса: `/menu` и `/popular`.'],
          ['@Controller("menu")\nexport class MenuController {\n  @Post()\n  create() { … }', 'POST /menu', 'string', 'На какой запрос ответит?', '`@Post()` отвечает на POST, путь взят у класса: `/menu`.'],
          ['@Get()\nfindAll() {\n  return [{ id: 1, title: "Латте" }];\n}', '200 и JSON', 'object', 'Что получит клиент?', '`res.json` не нужен: Nest сам превратит массив в JSON и ответит 200.'],
        ],
      },
      // коды ошибок ученики знают по Node #3–4: имя исключения подсказывает код
      codes: {
        prompt: 'какой код?', cols: 2, file: 'menu.service.ts',
        items: [
          ['throw new NotFoundException(\n  "Нет напитка 9"\n);', '404', 'number', 'Какой код получит клиент?', 'Not Found: «не найдено». Как в Node #4, только класс уже готов.'],
          ['throw new BadRequestException(\n  "Нужно название"\n);', '400', 'number', 'Какой код получит клиент?', 'Bad Request: клиент прислал не то.'],
          ['throw new ConflictException(\n  "Имя занято"\n);', '409', 'number', 'Какой код получит клиент?', 'Conflict: такое уже есть, второе с тем же именем нельзя.'],
          ['throw new Error(\n  "сломалось"\n);', '500', 'error', 'Какой код получит клиент?', 'Обычную ошибку Nest не знает: ответит 500 «Internal server error» без подробностей.'],
        ],
      },
    },

    views: {
      // Что делает Nest при запуске и на запрос
      nest(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, N.length - 1)), t = N[i];
        const box = t.box.length ? t.box.map((x) => '<div class="ns-obj">' + h.esc(x) + '</div>').join('') : '<em>пока пусто</em>';
        const routes = t.routes.length ? t.routes.map((r, k) => '<div class="ns-route' + (t.hit === k ? ' hit' : '') + '">' + h.esc(r) + '</div>').join('') : '<em>маршрутов ещё нет</em>';
        // 23.12: путь запроса и ответ стоят на своих местах на всех шагах (раньше появлялись снизу и сжимали пустые коробки)
        const flow = t.flow.length ? t.flow.map((x, k) => '<div class="ns-obj"' + (t.err && k === t.flow.length - 1 ? ' style="color:var(--t-error)"' : '') + '>' + (k + 1) + '. ' + h.esc(x) + '</div>').join('') : '<em>запросов ещё не было</em>';
        return '<div class="pair ns-pair"><div class="pane left"><div class="pane-heading"><span>menu.module.ts · controller · service</span><span>ШАГ ' + (i + 1) + ' / ' + N.length + '</span></div>' + h.codeWindow(CODE, { active: t.line, caption: 'menu.module.ts' }) + h.stepButtons(i, N.length) + '</div>'
          + '<div class="pane right"><div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>'
          + '<div class="ns-grid" style="flex:0 0 auto"><div class="ns-box"><span class="caps">контейнер Nest</span>' + box + '</div><div class="ns-box routes"><span class="caps">маршруты</span>' + routes + '</div></div>'
          + '<div class="ns-box" style="flex:1;border-color:var(--line);background:none"><span class="caps">путь запроса</span>' + flow + '</div>'
          + '<div class="ns-res' + (t.err ? ' err' : '') + '"' + (t.res ? '' : ' style="border-color:var(--line)"') + '><span class="caps">ответ</span><b>' + (t.res ? h.esc(t.res) : '<em style="font-style:normal;color:var(--muted)">пока нет</em>') + '</b></div></div></div>';
      },
    },

    slides: [
      { self: 'Тема урока: NestJS, фреймворк для сервера на TypeScript. Сервер из Node #4 мы раскладывали по слоям руками, здесь те же слои задаёт Nest.\n\nНа обложке пять умений: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1, notes: 'Прочитайте вслух пять пунктов. Скажите: «Всё это вы уже делали в Express. Сегодня то же самое, только порядок задаёт фреймворк, и половину кода он пишет за нас».' },
      { self: 'Разминка по уроку Node #4: правила вроде «нет напитка» живут в сервисе. Контроллер только достаёт данные из запроса и отвечает.\n\nВ Nest те же слои, только у них готовые имена.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>слои</em>', lead: 'Урок Node #4: кто за что отвечает.', minutes: 2,
        file: 'слои сервера', code: 'routes → controller → service → repository\n\n// где проверять «нет напитка» и бросать 404?', question: 'В каком слое?',
        choices: ['routes', 'controller', 'service', 'repository'], correct: 2,
        explain: 'Это правило работы с данными: место ему в сервисе. Контроллер не знает, откуда данные, хранилище не знает правил.', notes: 'Голосование. Кто выбрал controller, спросите: «а если тот же напиток ищет второй маршрут, правило копировать?»' },
      { self: 'Разминка по уроку TS #5: private readonly в параметре конструктора сразу создаёт поле класса и записывает в него значение.\n\nИменно так в Nest контроллер получит сервис.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>конструктор</em>', lead: 'Урок TS #5: поле в параметре.',
        minutes: 2, file: 'cafe.ts', code: 'class Cafe {\n  constructor(private readonly name: string) {}\n  hello() { return "Это " + this.name; }\n}',
        question: 'Что делает private readonly в параметре?',
        choices: ['Создаёт поле name и записывает в него значение', 'Только проверяет тип, поле не создаёт', 'Делает параметр необязательным', 'Создаёт поле, но оставляет его пустым'], correct: 0,
        explain: 'Короткая запись: поле объявлено и заполнено одной строкой. readonly значит, что поле потом не поменять.', notes: 'Голосование. Спросите: «что вернёт new Cafe("Ош").hello()?» Ответ: «Это Ош».' },
      { self: 'Как устроено кафе: официант принимает заказ, кухня готовит, управляющий составил смену. Официант не ищет повара сам, кухня ему уже дана.\n\nВ NestJS так же: контроллер принимает запрос, сервис делает работу, модуль собирает их вместе, а связывает их сам фреймворк.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'NestJS делит работу <em>на три роли</em>',
        lead: 'Как в кафе: каждый делает своё.', minutes: 2,
        notes: 'Без кода. На каждом шаге спрашивайте: «что будет, если официант начнёт сам варить кофе?» Каждый стол ждёт, рецепты у всех разные. Это и есть код, где контроллер сам работает с данными.' },

      // ── Тема 1. Контроллер
      { self: 'Новое: пометки со знаком @ над классом и над методом. Угадайте по ним адрес, как угадали бы по router.get("/menu").\n\nСначала ответьте про себя, потом откройте карточку.',
        type: 'guess', demo: 'routes', tag: 'как думаете', section: 'Контроллер', title: 'На какой адрес <em>ответит</em>?', lead: 'Новое: пометки со знаком @. Похоже на router.get.', minutes: 2,
        notes: 'Карточки по одной. Подсказка, если молчат: «в Express было router.get("/menu/popular"). Где здесь menu, а где popular?»' },
      { self: 'В Express маршрут был функцией: router.get("/menu", (req, res) => res.json(menu)). В Nest маршрут это метод класса с пометкой.\n\nПометку со знаком @ называют декоратором. @Controller("menu") над классом задаёт начало пути для всех его методов. @Get() над методом говорит: метод отвечает на GET, а в скобках продолжение пути.\n\nМетод просто возвращает объект или массив. Nest сам отправит его клиенту как JSON с кодом 200.\n\nВсе пометки берут из пакета: import { Controller, Get } from "@nestjs/common". На слайдах этой строки нет, в своём файле она нужна.',
        id: 'controller', focus: [[1, 4], [5, 13], [6, 8]], type: 'theory', tag: 'тема 1 из 5', section: 'Контроллер',
        title: 'Контроллер <em>и маршруты</em>', lead: 'Пометки со знаком @ вместо router.get.', minutes: 3, file: 'menu.controller.ts',
        code: '// Express: router.get("/menu", (req, res) => res.json(menu));\n\n@Controller("menu")   // все пути класса с /menu\nexport class MenuController {\n  @Get()   // GET /menu\n  findAll() {\n    return [{ id: 1, title: "Латте", price: 250 }];\n  }\n\n  @Get("popular")   // GET /menu/popular\n  popular() {\n    return { id: 2, title: "Раф", price: 280 };\n  }\n}',
        items: [['@Controller', 'Начало пути для всех методов класса.', 'decorator — декоратор'], ['@Get()', 'Метод для GET, в скобках продолжение пути.', 'route — маршрут'], ['return', 'Nest сам отправит это как JSON, код 200.', 'handler — обработчик']],
        notes: 'Сначала строка 1: так было в Node #4. Потом покажите, что то же самое стало методом. Спросите: «где здесь res.json?» Его нет, Nest отвечает сам.' },
      { self: 'Попробуйте сами: раздел заказов. GET /orders отдаёт список заказов.', type: 'try', tag: 'пропуски', section: 'Контроллер', title: 'Маршрут <em>GET /orders</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// GET /orders\n//   отдаёт список заказов\n//   класс OrdersController']], file: 'orders.controller.ts',
        task: 'Что вписать вместо каждого ___?', how: '@___("orders")\nexport class OrdersController {\n  @___()\n  findAll() {\n    return [{ id: 1, table: 4 }];\n  }\n}',
        answer: '@Controller("orders")\nexport class OrdersController {\n  @Get()\n  findAll() {\n    return [{ id: 1, table: 4 }];\n  }\n}',
        lines: [['@Controller("orders")', 'все пути класса начинаются с /orders.'], ['@Get()', 'метод отвечает на GET /orders.']],
        notes: 'Доп. вопрос: «как сделать GET /orders/today?» Ещё один метод с @Get("today").' },

      // ── Тема 2. Данные из запроса
      { self: 'Проверьте себя до объяснения: пришёл GET /menu/2, а id взяли через @Param("id") без ParseIntPipe. @Param("id") достаёт :id из адреса, как req.params.id в Express. Что окажется в id?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Данные запроса', title: 'Что придёт <em>в id</em>?', lead: '@Param("id") это req.params.id из Express.', minutes: 2,
        file: 'menu.controller.ts', code: '@Get(":id")   // запрос GET /menu/2\nfindOne(@Param("id") id: number) { … }', question: 'Что на самом деле в id?',
        choices: ['"2", строка', '2, число', 'undefined', 'Ошибка 400'], correct: 0,
        explain: 'Из адреса всё приходит строкой, а тип number в TypeScript её не превращает. ParseIntPipe делает из строки число и проверяет его.',
        notes: 'Голосование до объяснения. Многие выберут «2, число»: напомните TS #1, тип проверяется до запуска, а данные приходят при запуске.' },
      { self: 'В Express данные запроса доставали из req: req.params, req.query, req.body. В Nest их просят пометкой прямо в параметре метода.\n\n@Param("id") берёт :id из пути. Из адреса всё приходит строкой, поэтому добавляют ParseIntPipe: он делает число, а на «abc» сам отвечает 400.\n\n@Query("max") берёт ?max=250 из строки запроса. @Body() берёт тело POST-запроса. На POST Nest отвечает 201.',
        id: 'params', focus: [[1, 4], [6, 9], [11, 14]], type: 'theory', tag: 'тема 2 из 5', section: 'Данные запроса',
        title: 'Данные <em>из запроса</em>', lead: 'Вместо req.params, req.query и req.body.', minutes: 3, file: 'menu.controller.ts',
        code: '@Get(":id")   // GET /menu/2\nfindOne(@Param("id", ParseIntPipe) id: number) {\n  return { id };   // { "id": 2 }: число\n}\n\n@Get()   // GET /menu?max=250\nfindAll(@Query("max") max?: string) {\n  return { max };   // { "max": "250" }: строка\n}\n\n@Post()   // POST /menu, ответ 201\ncreate(@Body() body: { title: string }) {\n  return body;\n}',
        items: [['@Param', ':id из пути, ParseIntPipe делает число.', 'pipe — пайп'], ['@Query', '?max=250 из строки запроса.', 'query string — строка запроса'], ['@Body()', 'Тело POST-запроса, ответ 201.', 'request body — тело запроса']],
        notes: 'Связь с Node #3: req.params, req.query, req.body. Спросите: «почему max строка, а id число?» У max нет pipe.' },
      { self: 'Попробуйте сами: GET /tasks/:id с числовым id и GET /tasks?done=true с флагом из строки запроса.', type: 'try', tag: 'пропуски', section: 'Данные запроса', title: 'Достаньте <em>id и done</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// GET /tasks/:id   id нужен числом\n// GET /tasks?done=true   флаг из строки запроса']], file: 'tasks.controller.ts',
        task: 'Что вписать вместо каждого ___?', how: '@Get(":id")\nfindOne(@___("id", ___) id: number) {\n  return { id };\n}\n\n@Get()\nfindAll(@___("done") done?: string) {\n  return { done };\n}',
        answer: '@Get(":id")\nfindOne(@Param("id", ParseIntPipe) id: number) {\n  return { id };\n}\n\n@Get()\nfindAll(@Query("done") done?: string) {\n  return { done };\n}',
        lines: [['@Param("id", ParseIntPipe)', 'id из пути, строка становится числом.'], ['@Query("done")', 'done из строки запроса, это строка "true".']],
        notes: 'Доп. вопрос: «а GET /tasks/abc?» ParseIntPipe ответит 400, метод не вызовется.' },

      // ── Тема 3. Модуль
      { self: 'Проверьте себя до объяснения: контроллер меню написан, сервер запустился, а GET /menu отвечает 404. В AppModule записан только AppController. Почему?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Модуль', title: 'Почему <em>404</em>?', lead: 'MenuController написан, сервер работает.', minutes: 2,
        file: 'app.module.ts', code: '// app.module.ts\n@Module({ controllers: [AppController] })\nexport class AppModule {}\n\n// menu.controller.ts: MenuController с @Get()',
        question: 'Почему GET /menu отвечает 404?',
        choices: ['MenuController не записан ни в один модуль', 'Сервер слушает только адрес /, без /menu', 'У метода findAll нет res.json, ответа нет', 'Файл контроллера должен называться menu.ts'], correct: 0,
        explain: 'Nest не ищет файлы сам. Он знает только то, что записано в модулях, начиная с AppModule.',
        notes: 'Голосование до объяснения.' },
      { self: 'Модуль это список частей одного раздела приложения: какие в нём контроллеры. Контроллер, которого нет ни в одном модуле, Nest не видит.\n\nAppModule это корень. Он подключает модули разделов в imports: меню, заказы, пользователи.\n\nmain.ts запускает приложение: NestFactory.create читает модули от корня, app.listen(3000) открывает порт. В практике этот файл уже готов.',
        id: 'module', focus: [[1, 3], [5, 7], [9, 14]], type: 'theory', tag: 'тема 3 из 5', section: 'Модуль',
        title: 'Модуль <em>и запуск</em>', lead: 'Nest знает только записанные классы.', minutes: 3, file: 'menu.module.ts · app.module.ts · main.ts',
        code: '// menu.module.ts: раздел меню\n@Module({ controllers: [MenuController] })\nexport class MenuModule {}\n\n// app.module.ts: корень приложения\n@Module({ imports: [MenuModule] })\nexport class AppModule {}\n\n// main.ts: запуск, уже готов\nasync function bootstrap() {\n  const app = await NestFactory.create(AppModule);\n  await app.listen(3000);\n}\nbootstrap();',
        items: [['controllers', 'Контроллеры раздела. Нет в списке: нет маршрутов.', 'module — модуль'], ['imports', 'AppModule подключает разделы.', 'root module — корневой модуль'], ['NestFactory', 'Читает модули от корня и запускает сервер.', 'bootstrap — запуск']],
        notes: 'Нарисуйте на доске дерево: AppModule сверху, под ним MenuModule и OrdersModule. Спросите: «новый раздел отзывов: что нужно, чтобы его увидел Nest?» Свой модуль и строка в imports.' },
      { self: 'Попробуйте сами: подключите раздел заказов к приложению.', type: 'try', tag: 'пропуски', section: 'Модуль', title: 'Подключите <em>заказы</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// OrdersController написан\n// нужен модуль заказов\n// и подключение к AppModule']], file: 'app.module.ts',
        task: 'Что вписать вместо каждого ___?', how: '// orders.module.ts\n@Module({ ___: [OrdersController] })\nexport class OrdersModule {}\n\n// app.module.ts\n@Module({ ___: [MenuModule, OrdersModule] })\nexport class AppModule {}',
        answer: '// orders.module.ts\n@Module({ controllers: [OrdersController] })\nexport class OrdersModule {}\n\n// app.module.ts\n@Module({ imports: [MenuModule, OrdersModule] })\nexport class AppModule {}',
        lines: [['controllers', 'модуль заказов знает свой контроллер.'], ['imports', 'корень подключает модуль заказов.']],
        notes: 'Частая путаница: OrdersController пишут в imports у AppModule. В imports только модули, контроллеры в controllers.' },

      // ── Тема 4. Сервис и внедрение
      { self: 'Проверьте себя до объяснения: данные меню переехали в MenuService, контроллеру он нужен. Кто создаст сервис?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'Внедрение', title: 'Кто создаст <em>сервис</em>?', lead: 'Контроллеру нужен MenuService.', minutes: 2,
        file: 'menu.controller.ts', code: 'export class MenuController {\n  constructor(private readonly menuService: MenuService) {}\n}',
        question: 'Кто создаёт сервис для контроллера?',
        choices: ['Nest сам: видит тип в конструкторе', 'Мы: пишем new MenuService() в контроллере', 'main.ts перед запуском сервера', 'Каждый запрос создаёт новый сервис'], correct: 0,
        explain: 'Nest видит в конструкторе тип MenuService, создаёт сервис и передаёт его. new писать не нужно.',
        notes: 'Голосование до объяснения. Напомните TS #5: OrderService получал логгер снаружи. Кто тогда писал new? Мы. Теперь это делает Nest.' },
      { self: 'Данные и правила живут в сервисе, как в Node #4. Пометка @Injectable() разрешает Nest создавать этот класс и отдавать его другим.\n\nКонтроллер просит сервис в конструкторе, как OrderService просил логгер в TS #5. То, без чего класс не работает, называют его зависимостью. Nest сам создаёт зависимость и передаёт её в конструктор: это и есть внедрение зависимостей.\n\nЧтобы Nest знал, что создавать, сервис записывают в providers модуля: это список классов, которые Nest создаёт сам. Он создаёт сервис один раз, и все получают один и тот же объект.',
        id: 'di', focus: [[1, 5], [9, 10], [12, 14]], type: 'theory', tag: 'тема 4 из 5', section: 'Внедрение', title: 'Сервис <em>через конструктор</em>',
        lead: 'Объявляем, а создаёт и передаёт Nest.', minutes: 3, file: 'menu.module.ts',
        code: '@Injectable()\nexport class MenuService {\n  private drinks = [{ id: 1, title: "Латте", price: 250 }];\n  findAll() { return this.drinks; }\n}\n\n@Controller("menu")\nexport class MenuController {\n  constructor(private readonly menuService: MenuService) {}\n  @Get() findAll() { return this.menuService.findAll(); }\n}\n@Module({ controllers: [MenuController],\n          providers: [MenuService] })\nexport class MenuModule {}',
        items: [['@Injectable()', 'Сервис: данные и правила.', 'provider — провайдер'], ['constructor', 'Просим зависимость, Nest передаёт.', 'dependency injection — внедрение зависимостей'], ['providers', 'Их Nest создаёт сам, один раз.', 'singleton — один экземпляр']],
        notes: 'Спросите: «почему не new MenuService() в контроллере?» Тогда у двух контроллеров будут два разных меню: добавили напиток в одном, в другом его нет.' },
      { self: 'Проверьте себя: MenuService забыли добавить в providers модуля. Что будет при запуске?', type: 'quiz', vote: true, tag: 'проверка',
        section: 'Внедрение', title: 'Забыли <em>providers</em>', lead: 'Сервиса нет в модуле.', minutes: 2,
        file: 'menu.module.ts', code: '@Module({ controllers: [MenuController] })\nexport class MenuModule {}', question: 'Что будет при запуске?',
        choices: ['Ошибка: Nest не может найти зависимость контроллера', 'Всё работает: Nest создаст сервис сам', 'Сервер запустится, GET /menu ответит 404', 'Сервер запустится, GET /menu ответит 500'], correct: 0,
        explain: 'Nest пишет «Nest can\'t resolve dependencies of the MenuController (?)» и не запускается: он не знает, откуда взять сервис. Нужно добавить его в providers.',
        notes: 'Голосование. Покажите текст ошибки целиком: «argument MenuService at index [0] is available in the MenuModule context». Nest прямо называет, чего не хватает.' },

      // ── Тема 5. Исключения
      { self: 'Новое: готовые исключения Nest. По имени угадайте, каким кодом ответит сервер. Коды 400, 404, 409 и 500 вы знаете по Node #3 и #4.', type: 'guess', demo: 'codes', tag: 'как думаете',
        section: 'Исключения', title: 'Какой код <em>получит клиент</em>?', lead: 'Имя исключения подсказывает код.', minutes: 2,
        notes: 'Карточки по одной. Последняя с подвохом: обычный Error Nest не знает и отвечает 500.' },
      { self: 'В Node #4 мы писали свой класс HttpError и свой обработчик ошибок. В Nest оба уже есть.\n\nСервис бросает готовое исключение: NotFoundException даёт 404, BadRequestException 400, ConflictException 409. Nest ловит его и сам отвечает JSON с полями message, error, statusCode.\n\nОбычный throw new Error Nest считает неожиданным: ответ 500 «Internal server error» без подробностей, чтобы внутренности сервера не ушли клиенту.',
        id: 'exceptions', focus: [[1, 5], [7, 12], [13, 14]], type: 'theory', tag: 'тема 5 из 5', section: 'Исключения', title: 'Исключения <em>с кодом</em>',
        lead: 'Вместо своего HttpError из Node #4.', minutes: 2, file: 'menu.service.ts',
        code: 'findOne(id: number) {\n  const drink = this.drinks.find((d) => d.id === id);\n  if (!drink) throw new NotFoundException("Нет напитка " + id);\n  return drink;\n}\n\ncreate(title: string, price: number) {\n  if (!title) throw new BadRequestException("Нужно название");\n  if (this.drinks.some((d) => d.title === title))\n    throw new ConflictException("Такой напиток уже есть");\n  this.drinks.push({ id: this.drinks.length + 1, title, price });\n}\n// GET /menu/9 → 404 { "message": "Нет напитка 9",\n//   "error": "Not Found", "statusCode": 404 }',
        items: [['NotFoundException', 'Такого нет: ответ 404.', 'exception — исключение'], ['400 и 409', 'Прислали не то: 400. Уже есть: 409.', 'HttpException — исключение HTTP'], ['Ответ', 'JSON: message, error, statusCode.', 'error format — формат ошибки']],
        notes: 'Связь с Node #4: HttpError мы писали сами, в Nest он встроен. Спросите: «почему 500 без подробностей?» Чтобы клиент не увидел пути файлов и запросы к базе.' },
      { self: 'Попробуйте сами: задачи нет, ответьте 404, а на пустое название 400.', type: 'try', tag: 'пропуски', section: 'Исключения',
        title: 'Бросьте <em>исключение</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// в TasksService:\n//   задачи с таким id нет: 404\n//   пустое название: 400']], file: 'tasks.service.ts',
        task: 'Что вписать вместо каждого ___?',
        how: 'if (!task) throw new ___Exception("Нет задачи " + id);\nif (!title) throw new ___Exception("Нужно название");',
        answer: 'if (!task) throw new NotFoundException("Нет задачи " + id);\nif (!title) throw new BadRequestException("Нужно название");',
        lines: [['NotFoundException', '404: такого нет.'], ['BadRequestException', '400: клиент прислал не то.']],
        notes: 'Доп. вопрос: «а задача с таким названием уже есть?» ConflictException, 409.' },
      { self: 'Пройдите по шагам, что делает Nest при запуске и на запрос: читает модули, создаёт сервис, передаёт его контроллеру, находит метод. Потом три запроса: успешный, 404 и 400.', type: 'nest', optional: true, tag: 'по шагам', section: 'Исключения', title: 'Путь запроса <em>в Nest</em>', lead: 'Старт приложения, потом ответы 200, 404 и 400.', minutes: 3, steps: N.length, notes: 'Если осталось время. Главное: new мы не пишем, Nest создаёт и связывает сам; ответ и код тоже строит он.' },
      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала читаем терминал Nest, потом исправляем.', minutes: 3,
        notes: 'Каждый раз спрашивайте: «сервис есть в providers? контроллер есть в модуле? модуль есть в imports?»' },
      { type: 'type', project: 'Цитатник друзей', tag: 'проект урока', section: 'Практика', title: 'Проект <em>«Цитатник друзей»</em>', lead: 'Печатаете код, и сервер начинает отвечать.', minutes: 14, self: 'Нажмите «Собрать проект»: код печатают поверх бледного образца, а ответы сервера видны рядом после каждого шага. Ответы записаны с настоящего запуска. В конце проект можно скачать, вписать цитаты своих друзей и запустить у себя.', notes: 'Каждый печатает в своём темпе. На слайде видно, сколько собрал каждый. Ждать всех не нужно: не успели, продолжат дома с того же места. После первого шага спросите: «контроллер написан, почему 404?» Его ещё нет в модуле. После третьего: «сколько раз Nest создал QuotesService?» Один, контроллеров два.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm start. Во втором терминале npm run check:api.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>меню на NestJS</em>',
        lead: 'Модуль, контроллер, сервис, внедрение, :id, ?max, POST, исключения.', minutes: 26, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nДальше самостоятельная работа. Домашнее задание ждёт в кабинете.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное.' },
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
      { title: 'id пришёл строкой', problem: 'Хотели найти напиток по id 2, а find ничего не находит.', ask: 'Превращает ли тип number строку в число?', bad: 'findOne(@Param("id") id: number)\n// id === "2", find не находит', good: 'findOne(@Param("id", ParseIntPipe) id: number)', why: 'Тип в TS ничего не превращает. Превращает pipe.' },
      { title: 'new в контроллере', problem: 'Сервис работает, но у каждого контроллера свои данные.', ask: 'Кто должен создавать сервис?', bad: 'export class MenuController {\n  private menuService = new MenuService();\n}', good: 'constructor(\n  private menuService: MenuService,\n) {}', why: 'Иначе у каждого контроллера свой сервис и свои данные: DI не работает.' },
      { title: 'res.status вручную', problem: 'Отвечаем 404 вручную через res, и код усложнился.', ask: 'Как в Nest сообщают об ошибке?', bad: 'findOne(@Res() res) {\n  if (!drink) return res.status(404).json(…);\n}', good: 'if (!drink)\n  throw new NotFoundException("Нет напитка");\nreturn drink;', why: 'В Nest бросают исключения и возвращают значения, а ответ строит фреймворк.' },
      { title: '«stats» вместо числа', problem: 'Запрос GET /categories/stats отвечает 400.', ask: 'Какой маршрут перехватил «stats»?', bad: '@Get(":id") findOne(…)\n@Get("stats") stats()\n// GET /categories/stats → 400', good: '@Get("stats") stats()\n@Get(":id") findOne(…)', why: 'Маршруты сверяются по порядку объявления, как в Express.' },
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
      ['Декоратор', 'decorator', '«декоратор»', '@Get()'],
      ['Контроллер', 'controller', '«контроллер»', '@Controller'],
      ['Модуль', 'module', '«модуль»', '@Module'],
      ['Сервис / провайдер', 'provider', '«провайдер»', '@Injectable'],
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
      ['Контроллер', 'controller', ['`@Controller("menu")`: начало пути.', '`@Get()`, `@Post()`, `@Patch`, `@Delete` над методом.', '`return` объекта даёт JSON и 200.']],
      ['Данные запроса', 'params', ['`@Param("id", ParseIntPipe)`: число из пути.', '`@Query("max")`: строка запроса.', '`@Body()`: тело, POST отвечает 201.']],
      ['Модуль', 'module', ['`@Module({ imports, controllers, providers })`.', 'AppModule это корень, разделы в imports.', 'main.ts: `NestFactory.create(AppModule)`.']],
      ['Сервис', 'service', ['`@Injectable()`: данные и правила.', '`constructor(private readonly s: S)`.', 'Сервис в providers, создан один раз.']],
      ['Исключения', 'exceptions', ['`NotFoundException` 404, `BadRequestException` 400.', '`ConflictException` 409.', '`throw new Error` даёт 500 без подробностей.']],
      ['Ответы', 'responses', ['GET отвечает 200, POST 201.', '`@HttpCode(204)` для DELETE.', 'Ответ строит Nest, `@Res` не нужен.']],
    ],
    exceptions: [
      'Сервис не в providers: приложение не запустится.',
      'Модуль не в imports: его маршруты отвечают 404.',
      'Тип number у @Param не превращает строку: нужен ParseIntPipe.',
      'new Service() в контроллере ломает DI.',
      'Порядок маршрутов важен: «stats» выше «:id».',
      'POST отвечает 201 сам, для DELETE пишут @HttpCode(204).',
      'Не используйте @Res без нужды: Nest строит ответ сам.',
      'Неожиданная ошибка даёт 500 без подробностей.',
      'Nest собирается через tsc: изменили код, пересоберите (npm start).',
      'Декораторам нужен reflect-metadata и emitDecoratorMetadata.',
    ],
  };
})();
