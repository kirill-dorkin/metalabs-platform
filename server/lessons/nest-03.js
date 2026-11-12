/* NestJS #3. Внедрение зависимостей и модули */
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
    track: 'nest', n: 3, title: 'Внедрение зависимостей и модули',
    methods: ['Module', 'Injectable', 'Inject', 'Global', 'Optional', 'useValue', 'useClass', 'useFactory', 'exports', 'imports', 'provide'],
    materials: {
      joint: { title: 'Вместе: магазин из модулей', files: ['src/TASK.ts', 'src/products/products.module.ts', 'src/orders/orders.service.ts', 'src/orders/pricing.ts', 'src/config.ts', 'src/check.ts', 'package.json'] },
      solo: { title: 'Самостоятельно: школа', files: ['src/TASK.ts', 'src/students/students.module.ts', 'src/grades/grades.service.ts', 'src/grades/grading.ts', 'src/config.ts', 'src/check.ts', 'package.json'] },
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
      h1: 'Модули<br><span>и DI</span>',
      sub: 'Как модули делятся сервисами, почему сервис один на всех и как подменить реализацию одной строкой — без правок в коде сервиса.',
      pills: ['exports', 'imports', 'singleton', '@Global', 'useValue', 'useClass · useFactory'],
      console: [['exports', 'отдать', 'string'], ['imports', 'взять', 'string'], ['сервис', 'один на всех', 'boolean'], ['useClass', 'подмена', 'element']],
      input: '{ provide: PRICING, … }',
      caption: 'nestjs',
    },
    end: {
      h1: 'Модуль отдаёт,<br><em>Nest приносит.</em>',
      p: 'Сервис виден снаружи, только если модуль его экспортирует, а другой — импортирует. Создаётся один раз и общий для всех. Токены и useValue / useClass / useFactory позволяют внедрять настройки, подменять реализации и собирать провайдеры из других.',
      tags: ['exports: [ProductsService]', 'imports: [ProductsModule]', '@Global()', '@Inject(APP_CONFIG)', '{ provide, useClass }'],
      next: 'DTO, валидация и Swagger.',
    },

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

    guess: {
      main: {
        prompt: 'что будет?', cols: 4,
        items: [['сервис не в exports', 'can\'t resolve', 'error'], ['модуль не в imports', 'can\'t resolve', 'error'], ['два модуля берут ProductsService', 'один объект', 'boolean'], ['@Inject(CONFIG) забыли', 'can\'t resolve', 'error'],
          ['useClass: RegularPricing', '270 сом', 'number'], ['@Global модуль', 'imports не нужен', 'boolean'], ['useFactory без inject', 'cfg = undefined', 'error'], ['new ProductsService()', 'свои данные', 'error']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 1, notes: 'NestJS #3. До сих пор был один модуль. Сегодня — несколько модулей, которые делятся сервисами, и способы подставлять зависимости. План: 5 — разминка, 30 — теория и схема, 35 — вместе, 15 — сами, 5 — итог.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>providers</em>', lead: 'Урок 1.', minutes: 2,
        code: '@Module({ controllers: [MenuController] })\nexport class MenuModule {}\n\n// MenuController просит MenuService\n// в конструкторе', question: 'Что будет при запуске?', choices: ['Всё работает', 'Nest can\'t resolve dependencies', 'Маршруты 404', '500 на запросе'], correct: 1,
        explain: 'Nest создаёт только то, что есть в providers. Сегодня то же правило — между модулями.', notes: 'Мост: providers — внутри модуля, exports/imports — между модулями.' },
      { type: 'theory', tag: 'модули', section: 'Модули', title: 'Модуль <em>закрыт</em> по умолчанию', lead: 'Сервис виден снаружи, только если его отдали.', minutes: 5,
        code: '@Module({\n  controllers: [ProductsController],\n  providers: [ProductsService],\n  exports: [ProductsService],      // отдать наружу\n})\nexport class ProductsModule {}\n\n@Module({\n  imports: [ProductsModule],       // взять\n  providers: [OrdersService],\n})\nexport class OrdersModule {}\n\n// OrdersService\nconstructor(private readonly products: ProductsService) {}',
        items: [['providers', 'Сервисы внутри модуля.', 'providers'], ['exports', 'Что модуль отдаёт другим.', 'exports'], ['imports', 'Чьи экспорты модуль берёт.', 'imports']],
        notes: 'Аналогия: модуль — отдел компании. Сотрудники (providers) работают внутри; наружу «выдаём» только тех, кого перечислили в exports.' },
      { type: 'di', tag: 'карта', section: 'Модули', title: 'Карта <em>модулей</em>', lead: 'Нажимайте «Следующий шаг»: кто что отдаёт и кто что получает.', minutes: 7, steps: D.length, notes: 'Главное: без exports — ошибка запуска; сервис один (#1) на всех; useClass меняет поведение одной строкой.' },
      { type: 'theory', tag: 'один на всех', section: 'Модули', title: 'Сервис — <em>один на всех</em>', lead: 'Nest создаёт провайдер один раз и раздаёт всем.', minutes: 3,
        code: '// OrdersService.create\nconst product = this.products.take(1, 2);  // stock 40 → 38\n\n// GET /products/1  (ProductsController)\n// → { title: "Чай", stock: 38 }\n\n// ✗ так нельзя — свой отдельный склад:\nprivate products = new ProductsService();\n// заказ уменьшит stock в «своём» складе,\n// а /products покажет старые 40',
        items: [['Singleton', 'Один объект на приложение.', 'singleton'], ['Общие данные', 'Изменение видно всем модулям.', 'shared state'], ['Без new', 'Иначе — свой объект и свои данные.', 'no manual new']],
        notes: 'Пока данные в памяти — это и есть наша «база». С Prisma (урок 8) сервис будет ходить в настоящую базу.' },
      { type: 'theory', tag: 'токены', section: 'Провайдеры', title: 'Внедрить <em>не класс</em>', lead: 'Настройки, функции, интерфейсы — по токену.', minutes: 5,
        code: 'export const APP_CONFIG = "APP_CONFIG";\n\n@Module({\n  providers: [{ provide: APP_CONFIG, useValue: { maxQty: 5 } }],\n  exports: [APP_CONFIG],\n})\nexport class CommonModule {}\n\n// там, где нужно\nconstructor(\n  @Inject(APP_CONFIG) private readonly cfg: AppConfig,\n) {}',
        items: [['Токен', 'Имя, по которому ищут провайдер: строка.', 'injection token'], ['useValue', 'Готовое значение: объект, число, функция.', 'useValue'], ['@Inject', 'У строки нет типа — указываем токен явно.', '@Inject']],
        notes: 'Для класса токен — сам класс, поэтому @Inject не нужен.' },
      { type: 'theory', tag: 'подмена', section: 'Провайдеры', title: 'useClass и <em>useFactory</em>', lead: 'Какой класс подставить и как собрать провайдер.', minutes: 5,
        code: 'export interface Pricing { total(price: number, qty: number): number }\n\n// модуль решает, какой класс подставить\n{ provide: PRICING, useClass: SalePricing }\n// { provide: PRICING, useClass: RegularPricing }\n\n// провайдер собирается из других\n{\n  provide: MONEY,\n  useFactory: (cfg: Config) => (n: number) => n + " " + cfg.currency,\n  inject: [CONFIG],\n}',
        items: [['useClass', 'Подставить другую реализацию.', 'useClass'], ['useFactory', 'Собрать значение функцией.', 'useFactory'], ['inject', 'Что передать в фабрику.', 'inject']],
        notes: 'Пример из жизни: в тестах PaymentService подменяют FakePayment — денег не списываем.' },
      { type: 'theory', tag: 'глобальный', section: 'Провайдеры', title: '@Global и <em>@Optional</em>', lead: 'Два декоратора, которые встретите в чужом коде.', minutes: 3,
        code: '@Global()            // экспорт виден всем модулям\n@Module({\n  providers: [LoggerService, ConfigService],\n  exports: [LoggerService, ConfigService],\n})\nexport class CommonModule {}   // в AppModule — один раз\n\n// необязательная зависимость\nconstructor(\n  @Optional() private readonly mailer?: MailerService,\n) {}\n// нет провайдера → undefined, без ошибки',
        items: [['@Global', 'Только для общего: логгер, настройки.', 'global module'], ['@Optional', 'Нет провайдера — undefined.', 'optional dependency'], ['Не злоупотреблять', 'Глобальное прячет связи между модулями.', 'explicit imports']],
        notes: 'Правило: всё по умолчанию через imports. @Global — 1–2 модуля на проект.' },
      { type: 'quiz', tag: 'проверка', section: 'Провайдеры', title: 'Что <em>не так</em>?', lead: 'OrdersModule импортирует ProductsModule.', minutes: 2,
        code: '@Module({\n  controllers: [ProductsController],\n  providers: [ProductsService],\n})\nexport class ProductsModule {}\n\n// OrdersService:\n// constructor(private products: ProductsService) {}', question: 'Почему запуск падает?', choices: ['ProductsService не в exports', 'Нужен @Global', 'Нужен @Inject', 'Нет контроллера'], correct: 0,
        explain: 'imports берёт только то, что модуль отдал через exports.', notes: '' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Что <em>будет</em>?', lead: 'Ученик отвечает — кликните по карточке.', minutes: 4, notes: 'Главные: нет exports, нет imports, забыли @Inject для токена.' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Ошибки модулей и DI.', minutes: 4, notes: 'Сообщение «can\'t resolve dependencies» показывает, какой аргумент (?) не найден. Учим читать.' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>магазин из модулей</em>', lead: 'exports/imports, один склад, настройки по токену, общий журнал, useClass.', minutes: 35, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>школа</em>', lead: 'Оценки берут учеников из другого модуля, настройки школы, шкала через useClass.', minutes: 15, notes: 'Подглядывать в магазин можно.' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: модуль статистики.' },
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
