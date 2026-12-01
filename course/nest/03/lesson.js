/* NestJS #3. Внедрение зависимостей и модули
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0: цели и главное для итога, две разминки
   голосованием, «без кода» шаблоном движка (отделы одной компании), у каждой темы вопрос до объяснения и действие после.
   Свой вид «карта модулей» оставлен в первой теме; токены, useClass и useFactory объединены в одну тему. Задания прежние. */
(() => {
  const CODE = '@Global()\n@Module({\n  providers: [LoggerService,\n    { provide: APP_CONFIG, useValue: config }],\n  exports: [LoggerService, APP_CONFIG],\n})\nexport class CommonModule {}\n@Module({ providers: [ProductsService],\n          exports: [ProductsService] })\nexport class ProductsModule {}\n@Module({\n  imports: [ProductsModule],\n  providers: [OrdersService,\n    { provide: PRICING, useClass: SalePricing }],\n})\nexport class OrdersModule {}';
  // mods — коробки модулей; в каждой — провайдеры: [текст, класс] (exp — отдаётся наружу, new — только что, bad — ошибка)
  const M = (common, products, orders) => [
    { name: 'CommonModule', tag: common.tag, items: common.items },
    { name: 'ProductsModule', tag: products.tag, items: products.items },
    { name: 'OrdersModule', tag: orders.tag, items: orders.items },
  ];
  const D = [
    { line: [7, 10, 16], mods: M({ items: [] }, { items: [] }, { items: [] }), wire: 'AppModule собирает дерево: три модуля', say: 'Приложение — дерево модулей. Каждый модуль — отдельная коробка со своими сервисами.', term: 'module tree' },
    { line: [8, 12, 13], mods: M({ items: [] }, { items: [['ProductsService #1', '']] }, { items: [['OrdersService ← ProductsService ?', 'bad']] }), err: 'Nest can\'t resolve dependencies of the OrdersService (?)', wire: 'ProductsService заперт в своём модуле', say: 'Без exports сервис виден только внутри своего модуля. OrdersModule его не находит — приложение не запускается.', term: 'encapsulation' },
    { line: [9, 12], mods: M({ items: [] }, { items: [['ProductsService #1', 'exp']] }, { items: [['OrdersService ← ProductsService #1', 'new']] }), wire: 'exports → imports: модуль заказов получил склад', say: 'Склад отдаёт сервис (exports), заказы его берут (imports). Nest передаёт тот же объект #1.', term: 'exports / imports' },
    { line: [8], mods: M({ items: [] }, { items: [['ProductsService #1', 'exp'], ['ProductsController ← #1', '']] }, { items: [['OrdersService ← #1', '']] }), wire: 'заказ: stock 40 → 38 — и склад видит 38', say: 'Сервис создаётся один раз. Контроллер склада и сервис заказов держат один и тот же объект — данные общие.', term: 'singleton' },
    { line: [1, 2, 3, 4, 5], mods: M({ tag: '@Global', items: [['LoggerService', 'exp'], ['APP_CONFIG = { maxQty: 5 }', 'exp']] }, { items: [['ProductsService #1 ← Logger', 'exp']] }, { items: [['OrdersService ← #1, Logger, APP_CONFIG', 'new']] }), wire: 'глобальный модуль — без imports в каждом', say: '@Global делает экспорт CommonModule видимым всем. Настройки — простой объект по токену APP_CONFIG (useValue).', term: 'useValue · @Global' },
    { line: [14], mods: M({ tag: '@Global', items: [['LoggerService', 'exp'], ['APP_CONFIG', 'exp']] }, { items: [['ProductsService #1', 'exp']] }, { items: [['PRICING → SalePricing', 'new'], ['OrdersService ← PRICING', '']] }), wire: 'Сок × 3 = 243 сом (скидка 10%)', say: 'OrdersService просит «что-то, что умеет считать сумму» по токену PRICING. Какой класс подставить — решает модуль: useClass.', term: 'useClass' },
    { line: [14], mods: M({ tag: '@Global', items: [['LoggerService', 'exp'], ['APP_CONFIG', 'exp']] }, { items: [['ProductsService #1', 'exp']] }, { items: [['PRICING → RegularPricing', 'new'], ['OrdersService ← PRICING', '']] }), wire: 'Сок × 3 = 270 сом — код сервиса не меняли', say: 'Поменяли одну строку в модуле — поменялось поведение. Так в тестах подставляют «ненастоящую» оплату или почту.', term: 'swap implementation' },
  ];

  window.LESSON = {
    track: 'nest', n: 3, title: 'Внедрение зависимостей и модули', standard: 2,
    methods: ['Module', 'Injectable', 'Inject', 'Global', 'Optional', 'useValue', 'useClass', 'useFactory', 'exports', 'imports', 'provide'],
    materials: {
      joint: { title: 'Практика: магазин из модулей', files: ['src/TASK.ts', 'src/products/products.module.ts', 'src/orders/orders.service.ts', 'src/orders/pricing.ts', 'src/config.ts', 'src/check.ts', 'package.json'] },
      solo: { title: 'Дополнительно: школа', files: ['src/TASK.ts', 'src/students/students.module.ts', 'src/grades/grades.service.ts', 'src/grades/grading.ts', 'src/config.ts', 'src/check.ts', 'package.json'] },
      homework: { title: 'Домашнее задание: модуль статистики', files: ['src/TASK.ts', 'src/products/products.module.ts', 'src/orders/orders.module.ts', 'src/config.ts', 'src/check.ts', 'package.json'] },
    },
    platform: {
      homework: `«Модуль статистики»

Модуль статистики, который берёт данные у двух других модулей. Починить запуск (exports), собрать StatsModule с imports, посчитать сводку и самый популярный товар, вынести настройки в глобальный модуль (useValue), собрать форматтер денег фабрикой (useFactory) и убедиться, что все модули видят одни и те же данные.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm start — http://localhost:3000 (сначала прочитайте ошибку — это шаг 1).
4. Проверка: npm run check:api — сравните строки с «Проверка:» в src/TASK.ts.
5. Проверка типов: npm run check — 0 ошибок.

Что нужно сделать (6 шагов):
• exports в ProductsModule и OrdersModule;
• StatsModule: GET /stats и /stats/top;
• @Global CommonModule с CONFIG (useValue), /stats/low-stock;
• MONEY через useFactory, /stats/revenue;
• проверить, что статистика видит новый заказ.

В конце TASK.ts письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Связать модули через exports и imports', 'modules', 'Модуль закрыт: exports отдаёт сервис, imports берёт'],
        ['Объяснить, почему сервис один на всех', 'singleton', 'Nest создаёт сервис один раз: изменения видны всем модулям'],
        ['Внедрить значение или другую реализацию по токену', 'tokens', '`useValue`, `useClass`, `useFactory` и `@Inject(ТОКЕН)`'],
        ['Сделать общий модуль глобальным', 'global', '`@Global` для логгера и настроек, `@Optional` для необязательного'],
      ],
    },
    end: {
      next: 'NestJS #4: DTO, проверка данных и Swagger.',
    },

    // «Без кода» (шаблон движка scene): отделы компании работают у себя, склад общий; модули и сервисы так же
    scene: { main: { steps: [{ art: 'houses', names: ['products', 'orders', 'common'], label: 'Отделы', say: 'Компания из отделов: склад, заказы, общий отдел. Каждый работает у себя и чужое не трогает.' }, { art: 'cells', title: 'ОБЩИЙ СКЛАД', items: ['чай 38', 'кофе 4', 'сок 11'], mark: 1, nums: false, label: 'Общий склад', say: 'Склад один на всю компанию. Заказ уменьшил остаток, и это сразу видят все отделы.' }, { art: 'editor', label: 'NestJS', ok: true, lines: ['exports: [ProductsService]', 'imports: [ProductsModule]'], bad: [2, 0, 7], tip: 'взять у соседа', say: 'В Nest модуль отдаёт сервис через exports, а другой берёт его через imports. Сервис один на всех.' }], sum: 'Модули делятся сервисами явно, а сервис один на всё приложение.', term: 'module — модуль' } },

    views: {
      // Карта модулей: кто что отдаёт и кто что получает
      di(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, D.length - 1)), t = D[i];
        const box = (m) => '<div class="di-mod"><div class="di-head"><b>' + h.esc(m.name) + '</b>' + (m.tag ? '<span>' + h.esc(m.tag) + '</span>' : '') + '</div>'
          + (m.items.length ? m.items.map(([x, c]) => '<div class="di-item ' + c + '">' + h.esc(x) + (c === 'exp' ? '<i>exports</i>' : '') + '</div>').join('') : '<em>пока пусто</em>') + '</div>';
        return '<div class="pair ns-pair"><div class="pane left"><div class="pane-heading"><span>модули</span><span>ШАГ ' + (i + 1) + ' / ' + D.length + '</span></div>' + h.codeWindow(CODE, { active: t.line, caption: 'common · products · orders' }) + h.stepButtons(i, D.length) + '</div>'
          + '<div class="pane right"><div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>'
          + '<div class="di-grid">' + t.mods.map(box).join('') + '</div>'
          + '<div class="ns-res' + (t.err ? ' err' : '') + '"><span class="caps">' + (t.err ? 'запуск' : 'итог') + '</span><b>' + h.esc(t.err || t.wire) + '</b></div></div></div>';
      },
    },

    slides: [
      { self: 'Тема урока: модули и внедрение зависимостей. Связываем модули, разбираем, почему сервис один на всех, внедряем значения по токену и делаем общий модуль.\n\nНа обложке четыре умения: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1,
        notes: 'Прочитайте вслух четыре пункта. В NestJS #1 модуль был один. Сегодня их несколько, и они делятся сервисами.' },
      { self: 'Разминка по уроку NestJS #1: Nest создаёт только те сервисы, что перечислены в providers модуля. Иначе при запуске ошибка.\n\nСегодня сервисы будут ходить между модулями.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>providers</em>', lead: 'Урок NestJS #1: внедрение.', minutes: 2,
        code: '@Module({ controllers: [MenuController] })\nexport class MenuModule {}\n\n// MenuController просит MenuService\n// в конструкторе',
        question: 'Что будет при запуске?', choices: ['Всё работает', 'Nest can\'t resolve dependencies', 'Маршруты 404', '500 на запросе'], correct: 1,
        explain: 'MenuService нет в providers: Nest не знает, откуда его взять, и падает при запуске с этой ошибкой.', notes: 'Голосование.' },
      { self: 'Разминка по уроку TS #2: интерфейс это договор. Любой класс с нужными методами ему подходит.\n\nСегодня так будем подставлять разные реализации одного договора.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>интерфейс</em>', lead: 'Урок TS #2: договор о форме.', minutes: 2,
        code: 'interface Pricing {\n  total(price: number, qty: number): number;\n}\nclass SalePricing implements Pricing { … }\nclass RegularPricing implements Pricing { … }',
        question: 'Что даёт интерфейс Pricing?', choices: ['Договор: подойдёт любой класс с методом total', 'Готовую реализацию', 'Ничего', 'Ошибку'],
        correct: 0, explain: 'Интерфейс описывает форму, а не код. Обе цены подходят, и одну можно подставить вместо другой.', notes: 'Голосование.' },
      { self: 'Модули похожи на отделы одной компании: каждый работает у себя, а склад один на всех.\n\nВ Nest модуль отдаёт сервис через exports, другой берёт через imports, и сервис один на всё приложение.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Экспорт и импорт модуля: <em>отделы компании</em>',
        lead: 'Каждый у себя, склад общий.', minutes: 2, notes: 'Без кода. Спросите: «что будет, если у каждого отдела свой склад?» Остатки разойдутся.' },
      { self: 'Модуль закрыт по умолчанию: его сервисы видны только внутри. exports говорит, что модуль отдаёт другим.\n\nДругой модуль берёт это через imports. После этого сервис можно просить в конструкторе.',
        id: 'modules', focus: [[3, 4], [9, 9], [14, 14]], type: 'theory', tag: 'тема 1 из 4', section: 'Модули', title: 'Модуль <em>закрыт</em> по умолчанию',
        lead: 'Отдать через exports, взять через imports.', minutes: 3, file: 'orders.module.ts',
        code: '@Module({\n  controllers: [ProductsController],\n  providers: [ProductsService],\n  exports: [ProductsService],      // отдать наружу\n})\nexport class ProductsModule {}\n\n@Module({\n  imports: [ProductsModule],       // взять\n  providers: [OrdersService],\n})\nexport class OrdersModule {}\n// OrdersService\nconstructor(private readonly products: ProductsService) {}',
        items: [['exports', 'Что модуль отдаёт другим.', 'exports — экспорт'], ['imports', 'Чьи экспорты модуль берёт.', 'imports — импорт'], ['В конструкторе', 'После imports сервис можно просить.', 'injection — внедрение']],
        notes: 'Связь с JS #21: export и import, только на уровне модулей Nest.' },
      { self: 'Проверьте себя: OrdersService просит ProductsService, а запуск падает. Почему?', type: 'quiz', vote: true, tag: 'проверка', section: 'Модули',
        title: 'Что <em>не так</em>?', lead: 'Запуск падает.', minutes: 2,
        code: '@Module({\n  controllers: [ProductsController],\n  providers: [ProductsService],\n})\nexport class ProductsModule {}\n\n// OrdersService:\n// constructor(private products: ProductsService) {}',
        question: 'Почему запуск падает?', choices: ['ProductsService не в exports', 'Нужен @Global', 'Нужен @Inject', 'Нет контроллера'], correct: 0,
        explain: 'Модуль закрыт: без exports его сервис не виден снаружи. Даже если OrdersModule импортирует ProductsModule.', notes: 'Голосование.' },
      { self: 'Пройдите по шагам карту модулей: кто что экспортирует, кто что импортирует и откуда сервис попадает в конструктор.', type: 'di', tag: 'карта', section: 'Модули', title: 'Карта <em>модулей</em>', lead: 'Нажимайте «Следующий шаг»: кто что отдаёт и кто что получает.', minutes: 3, steps: D.length, notes: 'Главное: без exports — ошибка запуска; сервис один (#1) на всех; useClass меняет поведение одной строкой.' },
      { self: 'Проверьте себя до объяснения: OrdersService создал себе new ProductsService(). Заказ уменьшил остаток. Что покажет GET /products?', type: 'quiz',
        vote: true, tag: 'как думаете', section: 'Один на всех', title: 'Свой <em>new</em>', lead: 'new ProductsService() в заказах.', minutes: 2,
        code: '// OrdersService\nprivate products = new ProductsService();\nthis.products.take(1, 2);   // stock 40 → 38\n\n// GET /products/1',
        question: 'Какой остаток покажет GET /products/1?', choices: ['Старый, 40: у заказов свой отдельный склад', 'Новый, 38', 'Ошибку', '404'], correct: 0,
        explain: 'new создал второй объект со своими данными. Заказ уменьшил остаток в нём, а контроллер товаров смотрит в первый.',
        notes: 'Голосование до объяснения.' },
      { self: 'Nest создаёт сервис один раз на всё приложение (singleton). Все, кто его просит, получают тот же объект.\n\nПоэтому изменение в одном модуле видно во всех.\n\nnew руками создаёт отдельный объект со своими данными, и всё расходится.',
        id: 'singleton', focus: [[1, 2], [4, 5], [7, 10]], type: 'theory', tag: 'тема 2 из 4', section: 'Один на всех', title: 'Сервис <em>один на всех</em>',
        lead: 'Один объект на приложение.', minutes: 2, file: 'orders.service.ts',
        code: '// OrdersService.create\nconst product = this.products.take(1, 2);  // stock 40 → 38\n\n// GET /products/1  (ProductsController)\n// → { title: "Чай", stock: 38 }\n\n// ✗ так нельзя: свой отдельный склад\nprivate products = new ProductsService();\n// заказ уменьшит stock в «своём» складе,\n// а /products покажет старые 40',
        items: [['Singleton', 'Один объект на приложение.', 'singleton — одиночка'], ['Общие данные', 'Изменение видно всем модулям.', 'shared state — общее состояние'], ['Без new', 'Иначе свой объект и свои данные.', 'no manual new — без new']],
        notes: 'Пока данные в массиве в памяти, это особенно заметно. С базой данных в NestJS #8 то же правило.' },
      { self: 'Проверьте себя: сколько экземпляров ProductsService создаёт Nest по умолчанию?', type: 'quiz', vote: true, tag: 'проверка',
        section: 'Один на всех', title: 'Сколько <em>экземпляров</em>?', lead: 'По умолчанию.', minutes: 2,
        question: 'Сколько экземпляров сервиса создаёт Nest?',
        choices: ['Один на приложение', 'Один на каждый запрос', 'Один на каждый модуль-импортёр', 'Сколько контроллеров'], correct: 0,
        explain: 'По умолчанию один на всё приложение. Поэтому сервис хранит общие данные, а не данные одного запроса.', notes: 'Голосование.' },
      { self: 'Проверьте себя до объяснения: в сервис нужно передать настройки { maxQty: 5 }. Это не класс. Как их внедрить?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Токены', title: 'Внедрить <em>не класс</em>', lead: 'Настройки объектом.', minutes: 2,
        question: 'Как внедрить объект настроек?', choices: ['Провайдер с токеном и useValue', 'new в конструкторе', 'Глобальная переменная', 'Никак'],
        correct: 0, explain: 'Провайдер можно описать вручную: токен (имя) и значение. Nest передаст его по этому имени.', notes: 'Голосование до объяснения.' },
      { self: 'Провайдер можно описать вручную: provide это токен, имя, по которому его ищут.\n\nuseValue даёт готовое значение. useClass подставляет нужную реализацию договора. useFactory собирает значение функцией из других провайдеров.\n\nУ строки-токена нет типа, поэтому в конструкторе пишут @Inject(ТОКЕН).',
        id: 'tokens', focus: [[3, 3], [4, 6], [10, 13]], type: 'theory', tag: 'тема 3 из 4', section: 'Токены', title: 'Провайдер <em>по токену</em>',
        lead: 'Значение, реализация или фабрика.', minutes: 3, file: 'common.module.ts',
        code: 'export const APP_CONFIG = "APP_CONFIG";\n@Module({ providers: [\n  { provide: APP_CONFIG, useValue: { maxQty: 5 } },\n  { provide: PRICING, useClass: SalePricing },\n  { provide: MONEY, inject: [APP_CONFIG],\n    useFactory: (cfg) => (n: number) => n + " сом" },\n] })\nexport class CommonModule {}\n\n// там, где нужно: у строки нет типа\nconstructor(\n  @Inject(APP_CONFIG) private readonly cfg: AppConfig,\n) {}',
        items: [['useValue', 'Готовое значение: объект, число, функция.', 'useValue — значение'], ['useClass · useFactory', 'Другая реализация или сборка функцией.', 'custom provider — свой провайдер'], ['@Inject', 'У строки нет типа: указываем токен явно.', 'injection token — токен']],
        notes: 'useClass удобен для тестов и акций: подменили класс цены в одном месте.' },
      { self: 'Попробуйте сами: внедрите настройки магазина по токену.', type: 'try', tag: 'пропуски', section: 'Токены', title: 'Внедрите <em>настройки</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// настройки { maxQty: 5 }:\n//   провайдер с токеном APP_CONFIG\n//   готовое значение\n//   в сервисе: по токену']],
        file: 'common.module.ts', task: 'Что вписать вместо каждого ___?',
        how: '{ provide: APP_CONFIG, ___: { maxQty: 5 } }\n\nconstructor(\n  @___(APP_CONFIG) private readonly cfg: AppConfig,\n) {}',
        answer: '{ provide: APP_CONFIG, useValue: { maxQty: 5 } }\n\nconstructor(\n  @Inject(APP_CONFIG) private readonly cfg: AppConfig,\n) {}',
        lines: [['useValue', 'готовое значение провайдера.'], ['@Inject(APP_CONFIG)', 'взять провайдер по токену.']],
        notes: 'Доп. вопрос: «а без exports?» Другие модули его не увидят.' },
      { self: 'Проверьте себя до объяснения: логгер нужен во всех десяти модулях. Импортировать CommonModule в каждый?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Глобальный', title: 'Логгер <em>везде</em>', lead: 'Десять модулей.', minutes: 2,
        question: 'Как дать логгер всем модулям?', choices: ['Сделать модуль @Global один раз', 'Только импортом в каждый', 'Никак', 'Через new'], correct: 0,
        explain: '@Global делает экспорт модуля видимым всем. Его подключают в AppModule один раз.', notes: 'Голосование до объяснения.' },
      { self: '@Global делает экспорт модуля видимым во всех модулях. Его подключают один раз в AppModule. Только для общего: логгер, настройки.\n\n@Optional делает зависимость необязательной: нет провайдера, и вместо ошибки undefined.\n\nГлобальным всё подряд не делают: так не видно, кто от кого зависит.',
        id: 'global', focus: [[1, 6], [8, 11], [1, 1]], type: 'theory', tag: 'тема 4 из 4', section: 'Глобальный', title: '@Global и <em>@Optional</em>',
        lead: 'Общее всем и необязательное.', minutes: 2, file: 'common.module.ts',
        code: '@Global()            // экспорт виден всем модулям\n@Module({\n  providers: [LoggerService, ConfigService],\n  exports: [LoggerService, ConfigService],\n})\nexport class CommonModule {}   // в AppModule один раз\n\n// необязательная зависимость\nconstructor(\n  @Optional() private readonly mailer?: MailerService,\n) {}\n// нет провайдера → undefined, без ошибки',
        items: [['@Global', 'Только для общего: логгер, настройки.', 'global module — глобальный модуль'], ['@Optional', 'Нет провайдера: undefined вместо ошибки.', 'optional dependency — необязательная зависимость'], ['Не злоупотреблять', 'Глобальное прячет связи между модулями.', 'explicit imports — явные импорты']],
        notes: 'Правило: глобальным делают то, что нужно почти всем и почти не меняется.' },
      { self: 'Проверьте себя: почему не делать глобальными все модули подряд?', type: 'quiz', vote: true, tag: 'проверка', section: 'Глобальный',
        title: 'Всё <em>глобальным</em>?', lead: 'Удобно же.', minutes: 2, question: 'Чем плохо делать глобальным всё?',
        choices: ['Не видно, кто от кого зависит', 'Работает медленнее', 'Nest запрещает', 'Ничем'], correct: 0,
        explain: 'По imports видно связи модулей. Когда всё глобальное, их не видно, и любая правка задевает неизвестно кого.', notes: 'Голосование.' },
      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала читаем ошибку Nest при запуске.', minutes: 3,
        notes: 'Каждый раз спрашивайте: «сервис в providers? в exports? модуль в imports?»' },
      { type: 'type', tag: 'на время', section: 'Практика', title: 'Печатаем <em>код</em>', lead: 'Код из тем урока: наберите его сами и сравните с прошлым разом.', minutes: 5, self: "Наберите код в поле под ним, пока идёт время. Ещё не набранное — бледное, верно набранное — ярким цветом, ошибка — красным. Отступы в начале строк можно не ставить. Результат — знаков в минуту: в следующий раз сравните с собой.", notes: 'Выберите время на код (− и +) и нажмите «Старт» — у всех пойдёт время; самим печатать не нужно. Под кодом видно, кто сколько набрал. «Закончить» — остановить раньше, «Следующий код» — дальше. Цель — привычка печатать код быстро, а не соревнование: результат каждый видит только свой.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm run start:dev. Во втором терминале npm run check:api.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>магазин из модулей</em>',
        lead: 'exports и imports, один склад, настройки по токену, общий журнал, useClass.', minutes: 35, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока. Дальше самостоятельная работа и домашнее задание.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное. Потом тест урока.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: школа. Оценки берут учеников из другого модуля, настройки школы по токену, шкала оценок через useClass.\n\nПосле каждого шага запускайте приложение. В конце npm run check:api.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>школа</em>',
        lead: 'Ученики из другого модуля, настройки, шкала через useClass.', minutes: 15, notes: 'Для тех, кто сделал практику урока раньше. Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'Забыли exports', problem: 'OrdersService не может получить ProductsService: «can\'t resolve dependencies».', ask: 'Отдал ли ProductsModule свой сервис?', bad: '@Module({ providers: [ProductsService] })\nexport class ProductsModule {}\n// Nest can\'t resolve dependencies\n// of the OrdersService (?)', good: '@Module({\n  providers: [ProductsService],\n  exports: [ProductsService],\n})', why: 'Сервис виден снаружи, только если модуль его отдал.' },
      { title: 'Забыли imports', problem: 'ProductsModule отдал сервис, а OrdersModule всё равно его не видит.', ask: 'Что OrdersModule забыл подключить?', bad: '@Module({ providers: [OrdersService] })\nexport class OrdersModule {}', good: '@Module({\n  imports: [ProductsModule],\n  providers: [OrdersService],\n})', why: 'Экспорт работает только для тех, кто импортировал модуль.' },
      { title: 'Токен без @Inject', problem: 'Хотели внедрить конфиг AppConfig, а Nest пишет «can\'t resolve dependencies (?)».', ask: 'Чем внедрять то, что не класс?', bad: 'constructor(private cfg: AppConfig) {}\n// can\'t resolve dependencies (?)', good: 'constructor(\n  @Inject(APP_CONFIG) private cfg: AppConfig,\n) {}', why: 'AppConfig — тип, его нет после компиляции. Нужен токен.' },
      { title: 'Свой new', problem: 'Заказ списал товар, а склад его не видит — данные разошлись.', ask: 'Почему у сервисов разные данные?', bad: 'export class OrdersService {\n  private products = new ProductsService();\n}', good: 'constructor(\n  private readonly products: ProductsService,\n) {}', why: 'Свой объект — свои данные: склад и заказы «разошлись».' },
      { title: 'Фабрика без inject', problem: 'Хотели функцию форматирования денег, а фабрика падает: «reading \'currency\'».', ask: 'Что фабрика получает на вход?', bad: '{ provide: MONEY,\n  useFactory: (cfg: Config) =>\n    (n: number) => n + cfg.currency }\n// TypeError: reading \'currency\'', good: '{ provide: MONEY,\n  useFactory: (cfg: Config) => …,\n  inject: [CONFIG] }', why: 'Nest передаёт в фабрику только то, что перечислено в inject.' },
      { title: 'Всё глобальное', problem: 'Все модули глобальные — и уже не видно, кто от кого зависит.', ask: 'Чем плох @Global везде?', bad: '@Global() @Module(…) ProductsModule\n@Global() @Module(…) OrdersModule\n@Global() @Module(…) StatsModule', good: '@Global — только CommonModule\nостальные — через imports', why: 'Глобальное прячет связи: не видно, какой модуль от чего зависит.' },
    ],

    practice: {
      joint: {
        title: 'Магазин из модулей', files: 'src/TASK.ts',
        tasks: [
          ['Заказ', 'exports · imports', 'НОВОЕ'],
          ['Один склад', 'singleton', 'проверка'],
          ['Правило', 'take', '409'],
          ['Настройки', 'useValue', '@Global'],
          ['Журнал', 'LoggerService', 'общий'],
          ['Подмена', 'useClass', 'PRICING'],
          ['Итог', 'GET', 'проверка'],
          ['Слои', 'проверить', 'правило в складе'],
        ],
      },
      solo: {
        title: 'Школа', files: 'src/TASK.ts',
        tasks: [
          ['Оценки', 'exports · imports', '404'],
          ['Настройки', '@Global', 'useValue'],
          ['Отчёт', 'useClass', 'GRADING'],
          ['Журнал', 'LoggerService', 'logs'],
          ['Подмена', 'PassFailGrading', 'сдал'],
          ['Проверка', 'check:api', '8 строк'],
          ['Ошибка', 'убрать exports', 'прочитать'],
          ['Итог', 'типы', 'npm run check'],
        ],
      },
    },

    glossary: [
      ['Внедрение зависимостей', 'dependency injection', '«ди-ай»', 'constructor(…)'],
      ['Провайдер', 'provider', '«провайдер»', 'providers: [ … ]'],
      ['Экспорт', 'exports', '«экспортс»', 'отдать наружу'],
      ['Импорт модуля', 'imports', '«импортс»', 'взять чужой экспорт'],
      ['Один экземпляр', 'singleton', '«синглтон»', 'один объект на всех'],
      ['Токен', 'injection token', '«токен»', 'APP_CONFIG'],
      ['Готовое значение', 'useValue', '«юз вэлью»', '{ provide, useValue }'],
      ['Подменить класс', 'useClass', '«юз класс»', '{ provide, useClass }'],
      ['Фабрика', 'useFactory', '«фактори»', '{ useFactory, inject }'],
      ['Глобальный модуль', 'global module', '«глобал»', '@Global()'],
      ['Необязательная зависимость', 'optional', '«опшнл»', '@Optional()'],
      ['Реализация', 'implementation', '«имплементейшн»', 'SalePricing'],
      ['Инкапсуляция', 'encapsulation', '«инкапсуляция»', 'модуль закрыт'],
      ['Циклическая зависимость', 'circular dependency', '«циркуляр»', 'A ← B ← A'],
    ],

    summary: [
      ['Модули', 'modules', ['`providers` — внутри модуля.', '`exports` — отдать наружу.', '`imports` — взять чужой экспорт.']],
      ['Один на всех', 'singleton', ['Провайдер создаётся один раз.', 'Все модули видят одни данные.', 'Никакого `new Service()`.']],
      ['Токены', 'tokens', ['`{ provide: APP_CONFIG, useValue: config }`.', '`@Inject(APP_CONFIG)` в конструкторе.', 'Для класса токен — сам класс.']],
      ['Подмена', 'useClass', ['`{ provide: PRICING, useClass: SalePricing }`.', 'Сервис зависит от интерфейса.', 'Поменять — одна строка в модуле.']],
      ['Фабрика', 'useFactory', ['`useFactory: (cfg) => …`.', '`inject: [CONFIG]` — аргументы.', 'Собрать провайдер из других.']],
      ['@Global', 'global', ['Экспорт виден всем без imports.', 'Только логгер и настройки.', '`@Optional()` — можно без провайдера.']],
    ],
    exceptions: [
      'Сервис не в exports — другие модули его не видят: can\'t resolve dependencies.',
      'Модуль не в imports — его экспорт недоступен.',
      'Токен-строка — нужен @Inject(TOKEN), тип TS после сборки исчезает.',
      'new Service() — отдельный объект и отдельные данные.',
      'Фабрика получает только то, что перечислено в inject.',
      'useValue — один и тот же объект у всех: изменили поле — изменилось везде.',
      '@Global действует, только если модуль подключён в AppModule.',
      '@Global — для логгера и настроек, остальное — через imports.',
      'Модули A и B импортируют друг друга — циклическая зависимость, ошибка запуска.',
      'Подсказка «(?, LoggerService)» — знак вопроса показывает, какой аргумент не найден.',
    ],
  };
})();
