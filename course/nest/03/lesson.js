/* NestJS #3. Внедрение зависимостей и модули
   Переделан 27.11 по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0.
   23.12 (Кирилл: «чтобы темы понятно разбирались даже для новичка… особенно на этапе объяснения с картинкой»): пять тем
   вместо четырёх (токены и подмена разведены), у каждой темы настоящий код магазина из практики, вопрос до и действие после;
   «без кода» про отделы магазина и общий журнал остатков; карта модулей перенесена в конец объяснения как сводка.
   01.01: вместо набора кода проект «Обменник с весёлым кассиром» (project/), домашнее по программе docs/PRACTICE.md. */
(() => {
  const CODE = '@Global()\n@Module({\n  providers: [LoggerService,\n    { provide: APP_CONFIG, useValue: config }],\n  exports: [LoggerService, APP_CONFIG],\n})\nexport class CommonModule {}\n@Module({ providers: [ProductsService],\n          exports: [ProductsService] })\nexport class ProductsModule {}\n@Module({\n  imports: [ProductsModule],\n  providers: [OrdersService,\n    { provide: PRICING, useClass: SalePricing }],\n})\nexport class OrdersModule {}';
  // mods — коробки модулей; в каждой — провайдеры: [текст, класс] (exp — отдаётся наружу, bad — ошибка). Класс new не ставим:
  // в светлой теме у .di-item.new белый текст на белом фоне (engine.css), пункт не видно
  const M = (common, products, orders) => [
    { name: 'CommonModule', tag: common.tag, items: common.items },
    { name: 'ProductsModule', tag: products.tag, items: products.items },
    { name: 'OrdersModule', tag: orders.tag, items: orders.items },
  ];
  const D = [
    { line: [7, 10, 16], mods: M({ items: [['LoggerService', '']] }, { items: [['ProductsService', '']] }, { items: [['OrdersService', '']] }), wire: 'AppModule собирает три модуля', say: 'Приложение собрано из модулей. У каждого модуля свои сервисы, и снаружи их не видно.', term: 'module — модуль' },
    { line: [8, 12, 13], mods: M({ items: [] }, { items: [['ProductsService #1', '']] }, { items: [['OrdersService ← ProductsService ?', 'bad']] }), err: 'Nest can\'t resolve dependencies of the OrdersService (?)', wire: 'ProductsService заперт в своём модуле', say: 'Без exports сервис виден только внутри своего модуля. OrdersModule его не находит, и приложение не запускается.', term: 'encapsulation — закрытость модуля' },
    { line: [9, 12], mods: M({ items: [] }, { items: [['ProductsService #1', 'exp']] }, { items: [['OrdersService ← ProductsService #1', '']] }), wire: 'exports и imports: заказы получили склад', say: 'Склад отдаёт сервис (exports), заказы его берут (imports). Nest передаёт тот же объект #1.', term: 'exports / imports — отдать и взять' },
    { line: [8], mods: M({ items: [] }, { items: [['ProductsService #1', 'exp'], ['ProductsController ← #1', '']] }, { items: [['OrdersService ← #1', '']] }), wire: 'заказ: stock 40 → 38, и склад видит 38', say: 'Сервис создаётся один раз. Контроллер склада и сервис заказов держат один и тот же объект, данные у них общие.', term: 'singleton — один экземпляр' },
    { line: [1, 2, 3, 4, 5], mods: M({ tag: '@Global', items: [['LoggerService', 'exp'], ['APP_CONFIG = { maxQty: 5 }', 'exp']] }, { items: [['ProductsService #1 ← Logger', 'exp']] }, { items: [['OrdersService ← #1, Logger, APP_CONFIG', '']] }), wire: 'глобальный модуль: без imports в каждом', say: '@Global делает экспорт CommonModule видимым всем. Настройки лежат простым объектом под токеном APP_CONFIG (useValue).', term: 'useValue · @Global' },
    { line: [14], mods: M({ tag: '@Global', items: [['LoggerService', 'exp'], ['APP_CONFIG', 'exp']] }, { items: [['ProductsService #1', 'exp']] }, { items: [['PRICING → SalePricing', ''], ['OrdersService ← PRICING', '']] }), wire: 'Сок × 3 = 243 сом (скидка 10%)', say: 'OrdersService просит по токену PRICING то, что умеет считать сумму. Какой класс подставить, решает модуль: useClass.', term: 'useClass — подставить класс' },
    { line: [14], mods: M({ tag: '@Global', items: [['LoggerService', 'exp'], ['APP_CONFIG', 'exp']] }, { items: [['ProductsService #1', 'exp']] }, { items: [['PRICING → RegularPricing', ''], ['OrdersService ← PRICING', '']] }), wire: 'Сок × 3 = 270 сом, код сервиса не меняли', say: 'Поменяли одну строку в модуле, и поменялось поведение. Так в тестах подставляют ненастоящую оплату или почту.', term: 'implementation — реализация' },
  ];

  window.LESSON = {
    track: 'nest', n: 3, title: 'Внедрение зависимостей и модули', standard: 2,
    methods: ['Module', 'Injectable', 'Inject', 'Global', 'useValue', 'useClass', 'useFactory', 'exports', 'imports', 'provide'],
    materials: {
      joint: { title: 'Практика: магазин из модулей', files: ['src/TASK.ts', 'src/products/products.module.ts', 'src/orders/orders.service.ts', 'src/orders/pricing.ts', 'src/config.ts', 'src/check.ts', 'package.json'] },
      solo: { title: 'Дополнительно: школа', files: ['src/TASK.ts', 'src/students/students.module.ts', 'src/grades/grades.service.ts', 'src/grades/grading.ts', 'src/config.ts', 'src/check.ts', 'package.json'] },
      homework: { title: 'Домашнее задание: модуль статистики', files: ['src/TASK.ts', 'src/products/products.module.ts', 'src/orders/orders.module.ts', 'src/config.ts', 'src/check.ts', 'package.json'] },
    },
    platform: {
      homework: `«Модуль статистики»

Отчёт магазина, который берёт данные у двух других модулей: сколько заказали, на какую сумму, что пора заказать и что никто не купил. Заодно вы почините запуск и вынесете настройки в общий модуль.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm start, адрес http://localhost:3000. Сначала прочитайте ошибку, это шаг 1.
4. Проверка: npm run check:api. Сравните строки с «Проверка:» в src/TASK.ts.
5. Проверка типов: npm run check, должно быть 0 ошибок.

Что нужно сделать (5 шагов):
• починить запуск: модули отдают свои сервисы через exports;
• модуль статистики: GET /stats;
• что пора заказать, порог лежит в общем модуле настроек: GET /stats/low-stock;
• выручка, валюту приписывает функция из фабрики: GET /stats/revenue;
• товары, которых никто не купил: GET /stats/unsold.

Код вы пишете сами по описанию шага, готовых строк в задании нет. В конце есть бонус по желанию: самый популярный товар.

В конце TASK.ts письменно ответьте на 3 вопроса.
Если что-то забыли: презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Связать два модуля через exports и imports', 'modules', 'Модуль закрыт: `exports` отдаёт сервис, `imports` его берёт'],
        ['Объяснить, почему сервис один на всё приложение', 'singleton', 'Nest создаёт сервис один раз, и его данные видят все модули'],
        ['Внедрить настройки по токену', 'tokens', 'Значение кладут через `useValue`, берут через `@Inject(ТОКЕН)`'],
        ['Подменить реализацию сервиса в модуле', 'swap', '`useClass` выбирает класс, `useFactory` собирает значение функцией'],
        ['Сделать общий модуль глобальным', 'global', '`@Global` только для логгера и настроек, остальное через `imports`'],
      ],
    },
    end: {
      next: 'NestJS #4: DTO, проверка данных и Swagger.',
    },

    // «Без кода» (шаблон движка scene): отделы магазина закрыты, журнал остатков склада один на всех; своя копия журнала расходится.
    // Так же модули: exports и imports дают другим модулям тот же объект сервиса, new создаёт копию
    scene: { main: { steps: [
      { art: 'floor', areas: ['склад заказы'], mark: 'склад', put: ['склад', 'остатки'], label: 'Отдел закрыт', say: 'Приложение похоже на магазин из отделов. Остатки лежат на складе, и отдел заказов их не видит, пока склад не поделится.' },
      { art: 'docs', edit: true, who: ['склад', 'заказы'], rows: ['чай 40'], editRow: 'чай 38', label: 'Один журнал', say: 'Склад дал заказам свой журнал остатков. Заказ списал 2 пачки чая, и склад сразу видит 38: журнал один на двоих.' },
      { art: 'docs', copy: true, edit: true, who: ['склад', 'заказы'], rows: ['чай 40'], editRow: 'чай 38', label: 'Своя копия', say: 'Если заказы заведут свой журнал, списание попадёт только в него. Склад покажет старые 40, данные разошлись.' },
      { art: 'editor', label: 'В NestJS', ok: true, lines: ['exports: [ProductsService]', 'imports: [ProductsModule]'], bad: [1, 0, 7], tip: 'отдать и взять', say: 'В Nest так же: склад отдаёт сервис через exports, заказы берут через imports. Обоим Nest передаёт один объект.' },
    ], sum: 'Модуль сам решает, что отдать, а отданный сервис у всех один.', term: 'module — модуль' } },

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
      { self: 'Тема урока: модули и внедрение зависимостей. Связываем модули, разбираем, почему сервис один на всех, внедряем настройки по токену, подменяем реализацию и делаем общий модуль.\n\nНа обложке пять умений: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1,
        notes: 'Прочитайте вслух пять пунктов. В NestJS #1 модуль был один, в NestJS #2 тоже. Сегодня модулей три: склад, заказы и общий, и они делятся сервисами.' },
      { self: 'Разминка по уроку NestJS #1: Nest создаёт только те сервисы, что перечислены в providers модуля. Иначе при запуске ошибка.\n\nСегодня сервисы будут ходить между модулями.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>providers</em>', lead: 'Урок NestJS #1: контроллер получает сервис.', minutes: 2, file: 'menu.module.ts · menu.controller.ts',
        code: '@Module({\n  controllers: [MenuController],\n})\nexport class MenuModule {}\n\n// menu.controller.ts\nconstructor(private readonly menu: MenuService) {}',
        question: 'Что будет при запуске?', choices: ['Всё работает', 'Ошибка запуска: Nest can\'t resolve dependencies', 'GET /menu отвечает 404', 'Ошибка 500 на первом запросе'], correct: 1,
        explain: 'MenuService нет в providers: Nest не знает, откуда его взять, и падает при запуске с этой ошибкой.', notes: 'Голосование. Мостик: сегодня сервис будет лежать в providers другого модуля, и этого снова не хватит.' },
      { self: 'Разминка по уроку TS #5: интерфейс это договор, класс обещает его выполнить словом implements. Любой класс с нужным методом подходит.\n\nСегодня так будем подставлять разные способы считать цену.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>implements</em>', lead: 'Урок TS #5: класс по договору.', minutes: 2, file: 'pricing.ts',
        code: 'interface Pricing {\n  total(price: number, qty: number): number;\n}\nclass RegularPricing implements Pricing {\n  total(price: number, qty: number) { return price * qty; }\n}\nclass SalePricing implements Pricing {\n  total(price: number, qty: number) {\n    return qty >= 3 ? price * qty * 0.9 : price * qty;\n  }\n}',
        question: 'Что даёт интерфейс Pricing?', choices: ['Договор: подойдёт любой класс с методом total', 'Готовый код метода total', 'Объект, который создают через new', 'Проверку данных во время работы'],
        correct: 0, explain: 'Интерфейс описывает, что класс умеет, а не как. Оба класса подходят, и один можно поставить вместо другого.', notes: 'Голосование. Спросите: «где здесь код скидки?» В классе, а не в интерфейсе.' },
      { self: 'Модули похожи на отделы магазина: каждый работает у себя, а журнал остатков склада один на всех.\n\nВ Nest модуль отдаёт сервис через exports, другой берёт через imports, и сервис один на всё приложение.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Экспорт модуля: <em>один сервис на всех</em>',
        lead: 'Отдел закрыт, журнал общий.', minutes: 2, notes: 'Без кода. На третьем шаге спросите: «что будет, если у заказов свой журнал?» Остатки разойдутся: склад думает, что чая 40, а продали уже 2.' },

      // ── Тема 1. exports и imports
      { self: 'Проверьте себя до объяснения: модуль заказов подключил модуль склада через imports. Хватит этого, чтобы OrdersService получил ProductsService?',
        type: 'quiz', vote: true, tag: 'как думаете', section: 'Модули', title: 'Хватит <em>imports</em>?', lead: 'Заказы подключили склад.', minutes: 2, file: 'products.module.ts · orders.module.ts',
        code: '@Module({\n  providers: [ProductsService],\n})\nexport class ProductsModule {}\n\n@Module({\n  imports: [ProductsModule],\n  providers: [OrdersService],  // просит ProductsService\n})\nexport class OrdersModule {}',
        question: 'Запустится ли приложение?', choices: ['Да: imports хватает', 'Нет: Nest не найдёт ProductsService', 'Да, но ProductsService будет undefined', 'Нет: нужен new ProductsService()'], correct: 1,
        explain: 'Модуль закрыт: снаружи видно только то, что он перечислил в exports. У склада exports нет.', notes: 'Голосование до объяснения. Большинство выберет «да»: кажется, что imports подключает модуль целиком. Но и в JS #21 import видел только то, что файл отдал через export. В Nest так же: модуль сам решает, что отдать.' },
      { self: 'Модуль закрыт по умолчанию: его сервисы видны только внутри него. exports перечисляет, что модуль отдаёт другим.\n\nДругой модуль подключает его через imports. После этого сервис можно просить в конструкторе, как в NestJS #1.\n\nВ exports пишут сервис, в imports пишут модуль.',
        id: 'modules', focus: [[1, 5], [7, 11], [13, 14]], type: 'theory', tag: 'тема 1 из 5', section: 'Модули', title: 'exports <em>и imports</em>',
        lead: 'Склад отдаёт сервис, заказы его берут.', minutes: 3, file: 'products.module.ts · orders.module.ts',
        code: '@Module({\n  providers: [ProductsService],\n  exports: [ProductsService],   // отдаём наружу\n})\nexport class ProductsModule {}\n\n@Module({\n  imports: [ProductsModule],    // берём у склада\n  providers: [OrdersService],\n})\nexport class OrdersModule {}\n\n// orders.service.ts\nconstructor(private readonly products: ProductsService) {}',
        items: [['exports', 'Сервисы, которые модуль отдаёт. Остальное остаётся внутри.', 'exports — экспорт'], ['imports', 'Модули, чьи экспорты нужны. Пишут модуль, не сервис.', 'imports — импорт модуля'], ['Конструктор', 'Теперь Nest находит ProductsService для заказов.', 'injection — внедрение']],
        notes: 'Связь с JS #21: там export и import были у файлов. Здесь то же у модулей Nest, но импортируют модуль целиком, а получают только его exports. Спросите: «что будет, если убрать exports?» Ошибка с прошлого слайда.' },
      { self: 'Попробуйте сами: склад отдаёт ProductsService, заказы его берут. Скажите, что вписать вместо каждого ___.',
        type: 'try', tag: 'пропуски', section: 'Модули', title: 'Свяжите <em>модули</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['orders.service.ts', 'constructor(\n  private readonly products: ProductsService,\n) {}'], ['терминал: npm start', '// Nest can\'t resolve dependencies\n// of the OrdersService (?)']],
        file: 'products.module.ts · orders.module.ts', task: 'Что вписать вместо каждого ___?',
        how: '@Module({\n  providers: [ProductsService],\n  ___: [ProductsService],\n})\nexport class ProductsModule {}\n\n@Module({\n  ___: [ProductsModule],\n  providers: [OrdersService],\n})\nexport class OrdersModule {}',
        answer: '@Module({\n  providers: [ProductsService],\n  exports: [ProductsService],\n})\nexport class ProductsModule {}\n\n@Module({\n  imports: [ProductsModule],\n  providers: [OrdersService],\n})\nexport class OrdersModule {}',
        lines: [['exports: [ProductsService]', 'склад отдаёт сервис наружу.'], ['imports: [ProductsModule]', 'заказы подключают модуль склада, не сервис.']],
        notes: 'Частая ошибка: imports: [ProductsService]. Nest ответит, что это не модуль. В imports только модули.' },

      // ── Тема 2. Один на всех
      { self: 'Проверьте себя до объяснения: OrdersService не стал просить склад у Nest и создал себе new ProductsService(). Заказ списал 2 пачки чая. Что покажет GET /products/1?', type: 'quiz',
        vote: true, tag: 'как думаете', section: 'Один на всех', title: 'Свой <em>new</em>', lead: 'Заказы создали склад сами.', minutes: 2, file: 'orders.service.ts',
        code: 'export class OrdersService {\n  private products = new ProductsService();\n\n  create(id: number, qty: number) {\n    return this.products.take(id, qty);  // stock 40 → 38\n  }\n}\n// потом GET /products/1',
        question: 'Какой остаток чая покажет GET /products/1?', choices: ['40', '38', 'Ошибку запуска', '404: товара нет'], correct: 0,
        explain: 'new создал второй склад со своими данными. Заказ уменьшил остаток в нём, а контроллер склада смотрит в первый.',
        notes: 'Голосование до объяснения. Это шаг 3 картинки «без кода»: своя копия журнала.' },
      { self: 'Nest создаёт сервис один раз на всё приложение. Все, кто его просит, получают тот же объект.\n\nПоэтому заказ, который уменьшил остаток, и контроллер склада, который его показывает, работают с одними данными.\n\nОтсюда правило: в поле сервиса не хранят данные одного пользователя, их увидят все.',
        id: 'singleton', focus: [[1, 6], [7, 11], [12, 14]], type: 'theory', tag: 'тема 2 из 5', section: 'Один на всех', title: 'Сервис <em>один на всех</em>',
        lead: 'Заказы и склад держат один объект.', minutes: 3, file: 'склад, заказы и контроллер',
        code: '// products.service.ts\ntake(id: number, qty: number) {\n  const product = this.findOne(id);\n  product.stock -= qty;              // 40 → 38\n  return product;\n}\n// orders.service.ts: склад от Nest\nconstructor(private readonly products: ProductsService) {}\ncreate(id: number, qty: number) {\n  return this.products.take(id, qty);\n}\n// products.controller.ts: тот же склад\nconstructor(private readonly products: ProductsService) {}\n// GET /products/1 → { title: "Чай", stock: 38 }',
        items: [['Данные в сервисе', 'Остатки лежат в поле склада: take меняет stock 40 → 38.', 'state — данные объекта'], ['Тот же объект', 'Nest создал склад один раз и отдал заказам.', 'singleton — один экземпляр'], ['Видно всем', 'Контроллер склада держит тот же объект: 38.', 'shared state — общие данные']],
        notes: 'Пока данные в массиве в памяти, это особенно заметно. С базой данных в NestJS #8 то же правило. Спросите: «можно ли держать корзину покупателя в поле сервиса?» Следующий слайд.' },
      { self: 'Проверьте себя: корзину положили в поле сервиса. Аня добавила чай, потом Бек открыл свою корзину. Что он увидит?', type: 'quiz', vote: true, tag: 'проверка',
        section: 'Один на всех', title: 'Чья <em>корзина</em>?', lead: 'Два покупателя, один сервис.', minutes: 2, file: 'cart.service.ts',
        code: '@Injectable()\nexport class CartService {\n  private items: string[] = [];\n  add(item: string) { this.items.push(item); }\n  all() { return this.items; }\n}\n// Аня: POST /cart  { item: "Чай" }\n// Бек: GET /cart',
        question: 'Что увидит Бек в GET /cart?',
        choices: ['["Чай"]: корзина Ани', '[]: у каждого запроса свой CartService', '[]: Nest очищает поле после ответа', 'Ошибку: корзина занята'], correct: 0,
        explain: 'Сервис один на приложение, значит и поле items одно. Корзину каждого хранят отдельно: по id покупателя или в базе.', notes: 'Голосование. Это частая ошибка в первых проектах: в сервис кладут «текущего пользователя».' },

      // ── Тема 3. Настройки по токену
      { self: 'Проверьте себя до объяснения: настройки магазина описаны типом AppConfig. Сервис просит их в конструкторе, как обычный сервис. Что скажет Nest при запуске?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Токены', title: 'Настройки <em>по типу</em>?', lead: 'AppConfig это тип, а не класс.', minutes: 2, file: 'config.ts · orders.service.ts',
        code: 'export type AppConfig = {\n  currency: string;\n  maxQty: number;\n};\n\n// orders.service.ts\nconstructor(private readonly cfg: AppConfig) {}',
        question: 'Что будет при запуске?', choices: ['Ошибка: Nest не найдёт, что передать', 'Nest передаст пустой объект {}', 'Nest создаст AppConfig через new', 'Всё заработает'],
        correct: 0, explain: 'Типы TypeScript после сборки исчезают. Nest ищет провайдер по имени, а у типа имени в собранном коде нет.', notes: 'Голосование до объяснения. Вспомните TS #1: в JavaScript после сборки типов нет.' },
      { self: 'Через провайдер можно отдать не только сервис, но и объект настроек, число или функцию. Их кладут под именем, это имя называют токеном.\n\nprovide это токен, useValue это готовое значение.\n\nВ конструкторе пишут @Inject(ТОКЕН): по типу Nest искать не может, тип исчезает после сборки.',
        id: 'tokens', focus: [[2, 2], [7, 7], [12, 14]], type: 'theory', tag: 'тема 3 из 5', section: 'Токены', title: 'Настройки <em>по токену</em>',
        lead: 'Значение под именем и @Inject по имени.', minutes: 3, file: 'config.ts · common.module.ts · orders.service.ts',
        code: '// config.ts\nexport const APP_CONFIG = "APP_CONFIG";   // токен\nexport type AppConfig = { currency: string; maxQty: number };\nexport const config: AppConfig = { currency: "сом", maxQty: 5 };\n// common.module.ts\n@Module({\n  providers: [{ provide: APP_CONFIG, useValue: config }],\n  exports: [APP_CONFIG],\n})\nexport class CommonModule {}\n// orders.service.ts\nconstructor(\n  @Inject(APP_CONFIG) private readonly cfg: AppConfig,\n) {}',
        items: [['Токен', 'Имя провайдера. У сервиса имя это класс, у настроек строка.', 'injection token — токен'], ['useValue', 'Под этим именем лежит готовый объект.', 'useValue — готовое значение'], ['@Inject', 'Берём значение по имени, а не по типу.', '@Inject — внедрить по токену']],
        notes: 'Зачем настройки в провайдере, а не import config: в тестах под тот же токен положат другие значения, а код сервиса не изменится. Спросите: «где ещё в уроке строка-токен?» PRICING в следующей теме.' },
      { self: 'Попробуйте сами: внедрите настройки магазина по токену.', type: 'try', tag: 'пропуски', section: 'Токены', title: 'Внедрите <em>настройки</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['config.ts', 'export const APP_CONFIG = "APP_CONFIG";\nexport type AppConfig = { currency: string; maxQty: number };\nexport const config: AppConfig = { currency: "сом", maxQty: 5 };'], ['common.module.ts', '@Module({\n  providers: [ /* настройки сюда */ ],\n  exports: [APP_CONFIG],\n})\nexport class CommonModule {}']],
        file: 'common.module.ts · orders.service.ts', task: 'Что вписать вместо каждого ___?',
        how: '{ provide: APP_CONFIG, ___: config }\n\nconstructor(\n  @___(APP_CONFIG) private readonly cfg: AppConfig,\n) {}\n\nif (qty > this.cfg.___) {\n  throw new BadRequestException("Не больше 5 шт.");\n}',
        answer: '{ provide: APP_CONFIG, useValue: config }\n\nconstructor(\n  @Inject(APP_CONFIG) private readonly cfg: AppConfig,\n) {}\n\nif (qty > this.cfg.maxQty) {\n  throw new BadRequestException("Не больше 5 шт.");\n}',
        lines: [['useValue: config', 'под токеном лежит готовый объект.'], ['@Inject(APP_CONFIG)', 'взять провайдер по токену.'], ['this.cfg.maxQty', 'настройки читаем как обычный объект: 5.']],
        notes: 'Дополнительный вопрос: «OrdersModule видит APP_CONFIG без imports?» Пока нет: CommonModule нужно импортировать. В теме 5 это уберём.' },

      // ── Тема 4. Подмена: useClass и useFactory
      { self: 'Проверьте себя до объяснения: в модуле заказов SalePricing заменили на RegularPricing. Сок стоит 90 сом. Сколько теперь стоит заказ Сок × 3 и что пришлось поменять в OrdersService?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Подмена', title: 'Акция <em>закончилась</em>', lead: 'Сок × 3, цена 90 сом.', minutes: 2, file: 'orders.module.ts · orders.service.ts',
        code: '// было\n{ provide: PRICING, useClass: SalePricing },     // 243 сом\n// стало\n{ provide: PRICING, useClass: RegularPricing },\n\n// orders.service.ts\nconstructor(@Inject(PRICING) private readonly pricing: Pricing) {}',
        question: 'Сколько стоит Сок × 3 и что меняли?', choices: ['270 сом, OrdersService не меняли', '243 сом: сервис помнит старый класс', '270 сом, но нужно поправить конструктор', 'Ошибка запуска'], correct: 0,
        explain: 'Сервис просит «то, что лежит под PRICING» и знает только договор Pricing. Какой класс там лежит, решает модуль.', notes: 'Голосование до объяснения. Разминка про implements была как раз для этого.' },
      { self: 'Под токен можно положить не только значение. useClass говорит: создай этот класс. Сервис знает только договор Pricing, поэтому другой класс подставляют одной строкой в модуле.\n\nuseFactory: Nest один раз вызывает функцию и кладёт под токен то, что она вернула. Здесь она вернула функцию денег: money(270) даст «270 сом». Что передать в фабрику, перечисляют в inject.',
        id: 'swap', focus: [[8, 8], [13, 14], [9, 11]], type: 'theory', tag: 'тема 4 из 5', section: 'Подмена', title: 'useClass <em>и useFactory</em>',
        lead: 'Модуль решает, что положить под токен.', minutes: 3, file: 'pricing.ts · orders.module.ts · orders.service.ts',
        code: '// pricing.ts\nexport interface Pricing {\n  total(price: number, qty: number): number;\n}\n// orders.module.ts\nproviders: [\n  OrdersService,\n  { provide: PRICING, useClass: SalePricing },\n  { provide: MONEY, inject: [APP_CONFIG],\n    useFactory: (cfg: AppConfig) =>\n      (n: number) => n + " " + cfg.currency },\n],\n// orders.service.ts\nconstructor(@Inject(PRICING) private readonly pricing: Pricing) {}',
        items: [['useClass', 'Под PRICING Nest создаст SalePricing. Сменить класс: одна строка.', 'useClass — подставить класс'], ['Сервис тот же', 'Он знает только договор: total(90, 3) даст 243 или 270.', 'implementation — реализация'], ['useFactory', 'Функция берёт настройки из inject и возвращает money: money(270) → "270 сом".', 'factory — фабрика']],
        notes: 'Где это в жизни: акция на неделю, ненастоящая оплата в тестах, разные способы доставки. Фабрика понадобится в домашнем задании: MONEY из CONFIG.' },
      { self: 'Попробуйте сами: акция закончилась, нужна обычная цена. И соберите функцию денег из настроек.', type: 'try', tag: 'пропуски', section: 'Подмена', title: 'Подмените <em>цену</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['pricing.ts', 'export const PRICING = "PRICING";\nclass RegularPricing implements Pricing { … }  // price * qty\nclass SalePricing implements Pricing { … }    // от 3 шт. −10%'], ['config.ts', 'export const MONEY = "MONEY";   // токен функции денег\n// нужно: money(270) → "270 сом"']],
        file: 'orders.module.ts', task: 'Что вписать вместо каждого ___?',
        how: '// акция закончилась: обычная цена\n{ provide: PRICING, ___: RegularPricing },\n\n// деньги из настроек\n{ provide: MONEY, ___: [APP_CONFIG],\n  useFactory: (cfg: AppConfig) =>\n    (n: number) => n + " " + cfg.currency },',
        answer: '// акция закончилась: обычная цена\n{ provide: PRICING, useClass: RegularPricing },\n\n// деньги из настроек\n{ provide: MONEY, inject: [APP_CONFIG],\n  useFactory: (cfg: AppConfig) =>\n    (n: number) => n + " " + cfg.currency },',
        lines: [['useClass: RegularPricing', 'Сок × 3 теперь 270 сом, OrdersService не трогали.'], ['inject: [APP_CONFIG]', 'фабрика получит настройки первым аргументом.']],
        notes: 'Спросите: «что будет без inject?» cfg придёт undefined, и money(270) упадёт: reading \'currency\'. Эта ошибка есть на слайде «Почему не так».' },

      // ── Тема 5. @Global
      { self: 'Проверьте себя до объяснения: логгер нужен во всех десяти модулях. Импортировать CommonModule в каждый?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Глобальный', title: 'Логгер <em>везде</em>', lead: 'Десять модулей, один логгер.', minutes: 2,
        question: 'Как дать логгер всем модулям?', choices: ['Сделать CommonModule глобальным', 'Только импортом в каждый модуль', 'Создать логгер через new в каждом сервисе', 'Никак: модуль закрыт'], correct: 0,
        explain: '@Global делает экспорт модуля видимым всем. Его подключают в AppModule один раз.', notes: 'Голосование до объяснения. Вариант с new уже разобрали в теме 2: будет десять разных журналов.' },
      { self: '@Global делает экспорт модуля видимым во всех модулях без imports. Сам модуль подключают один раз, в AppModule.\n\nГлобальным делают только то, что нужно почти всем: логгер, настройки. Склад и заказы связывают через imports, чтобы было видно, кто от кого зависит.',
        id: 'global', focus: [[2, 2], [8, 12], [13, 14]], type: 'theory', tag: 'тема 5 из 5', section: 'Глобальный', title: '@Global <em>для общего</em>',
        lead: 'Один раз в AppModule, виден всем.', minutes: 3, file: 'common.module.ts · app.module.ts · orders.service.ts',
        code: '// common.module.ts\n@Global()                 // экспорт виден всем модулям\n@Module({\n  providers: [LoggerService],\n  exports: [LoggerService],\n})\nexport class CommonModule {}\n// app.module.ts: подключаем один раз\n@Module({\n  imports: [CommonModule, ProductsModule, OrdersModule],\n})\nexport class AppModule {}\n// orders.service.ts: CommonModule в imports не нужен\nconstructor(private readonly logger: LoggerService) {}',
        items: [['@Global', 'Экспорт модуля виден всем модулям без imports.', 'global module — глобальный модуль'], ['Один раз', 'Подключают только в AppModule.', 'root module — корневой модуль'], ['Без imports', 'Заказы просят логгер, а CommonModule в их imports нет. Склад заказам по-прежнему дают через imports.', 'explicit imports — явные импорты']],
        notes: 'Правило: глобальным делают то, что нужно почти всем и почти не меняется. Частая ошибка: @Global поставили, а в AppModule не подключили, и Nest снова не находит LoggerService.' },
      { optional: true, self: 'Проверьте себя: почему не делать глобальными все модули подряд?', type: 'quiz', vote: true, tag: 'проверка', section: 'Глобальный',
        title: 'Всё <em>глобальным</em>?', lead: 'Тогда imports не нужны совсем.', minutes: 2, question: 'Чем плохо делать глобальным всё?',
        choices: ['Не видно, кто от кого зависит', 'Приложение работает медленнее', 'Nest разрешает только один глобальный модуль', 'Ничем: так и задумано'], correct: 0,
        explain: 'По imports видно связи модулей. Когда всё глобальное, их не видно, и любая правка задевает неизвестно кого.', notes: 'Голосование.' },
      { optional: true, self: 'Пройдите по шагам карту модулей всего урока: кто что экспортирует, кто что импортирует, откуда сервис попадает в конструктор и как подмена меняет сумму.', type: 'di', tag: 'карта', section: 'Карта', title: 'Карта <em>модулей</em>', lead: 'Весь урок по шагам: кто что отдаёт и кто что получает.', minutes: 3, steps: D.length, notes: 'Сводка перед практикой. Главное: без exports ошибка запуска; сервис один (#1) на всех; useClass меняет поведение одной строкой.' },
      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала читаем ошибку Nest при запуске.', minutes: 3,
        notes: 'Каждый раз спрашивайте: «сервис в providers? в exports? модуль в imports?» Знак вопроса в «(?, LoggerService)» показывает, какой аргумент конструктора Nest не нашёл.' },
      { type: 'type', project: 'Обменник с весёлым кассиром', tag: 'проект урока', section: 'Практика', title: 'Обменник <em>с весёлым кассиром</em>', lead: 'Печатаете модуль и сразу видите ответ сервера.', minutes: 15, self: 'Нажмите «Собрать проект»: код печатают поверх бледного образца. После каждого шага отправьте запросы в окне «Мой проект» и посмотрите, что ответил сервер. Ответы записаны с настоящего сервера. В конце проект можно скачать, вписать своё любимое блюдо и запустить у себя.', notes: 'Каждый печатает в своём темпе. На слайде видно, сколько собрал каждый. Ждать всех не нужно: не успели, продолжат дома с того же места. После шага «Кассир на месте» спросите: «что поменять, чтобы кассир стал строгим?» Одно слово в useClass, контроллер не трогаем. После «Курс меняется»: «почему обмен узнал новый курс?» RatesService один на всё приложение.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm start. Во втором терминале npm run check:api.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>магазин из модулей</em>',
        lead: 'exports и imports, один склад, настройки по токену, общий журнал, useClass.', minutes: 25, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nДальше самостоятельная работа. Домашнее задание ждёт в кабинете.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: школа. Оценки берут учеников из другого модуля, настройки школы по токену, шкала оценок через useClass.\n\nПосле каждого шага запускайте приложение. В конце npm run check:api.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>школа</em>',
        lead: 'Ученики из другого модуля, настройки, шкала через useClass.', minutes: 15, notes: 'Для тех, кто сделал практику урока раньше. Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'Забыли exports', file: 'products.module.ts', problem: 'OrdersService не может получить ProductsService: «can\'t resolve dependencies».', ask: 'Отдал ли ProductsModule свой сервис?', bad: '@Module({ providers: [ProductsService] })\nexport class ProductsModule {}\n// Nest can\'t resolve dependencies\n// of the OrdersService (?)', good: '@Module({\n  providers: [ProductsService],\n  exports: [ProductsService],\n})', why: 'Сервис виден снаружи, только если модуль его отдал.' },
      { title: 'Забыли imports', file: 'orders.module.ts', problem: 'ProductsModule отдал сервис, а OrdersModule всё равно его не видит.', ask: 'Что OrdersModule забыл подключить?', bad: '@Module({ providers: [OrdersService] })\nexport class OrdersModule {}', good: '@Module({\n  imports: [ProductsModule],\n  providers: [OrdersService],\n})', why: 'Экспорт получают только те модули, которые импортировали склад.' },
      { title: 'Токен без @Inject', file: 'orders.service.ts', problem: 'Хотели внедрить настройки AppConfig, а Nest пишет «can\'t resolve dependencies (?)».', ask: 'Чем внедрять то, что не класс?', bad: 'constructor(private cfg: AppConfig) {}\n// can\'t resolve dependencies (?)', good: 'constructor(\n  @Inject(APP_CONFIG) private cfg: AppConfig,\n) {}', why: 'AppConfig это тип, после сборки его нет. Nest ищет по токену.' },
      { title: 'Свой new', file: 'orders.service.ts', problem: 'Заказ списал товар, а склад показывает старый остаток: данные разошлись.', ask: 'Почему у сервисов разные данные?', bad: 'export class OrdersService {\n  private products = new ProductsService();\n}', good: 'constructor(\n  private readonly products: ProductsService,\n) {}', why: 'new создал второй склад со своими данными. Склад от Nest один на всех.' },
      { title: 'Фабрика без inject', file: 'orders.module.ts', problem: 'Хотели функцию денег из настроек, а вызов money(270) падает: «reading \'currency\'».', ask: 'Что фабрика получает на вход?', bad: '{ provide: MONEY,\n  useFactory: (cfg: AppConfig) =>\n    (n: number) => n + " " + cfg.currency }\n// TypeError: Cannot read properties\n// of undefined (reading \'currency\')', good: '{ provide: MONEY,\n  inject: [APP_CONFIG],\n  useFactory: (cfg: AppConfig) => … }', why: 'Nest передаёт в фабрику только то, что перечислено в inject. Без него cfg undefined.' },
      { title: 'Всё глобальное', file: 'модули приложения', problem: 'Все модули глобальные, и уже не видно, кто от кого зависит.', ask: 'Чем плох @Global везде?', bad: '@Global() @Module(…) ProductsModule\n@Global() @Module(…) OrdersModule\n@Global() @Module(…) StatsModule', good: '@Global() только у CommonModule\n// остальные связаны через imports', why: 'Глобальное прячет связи: не видно, какой модуль от чего зависит.' },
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
        ],
      },
      solo: {
        title: 'Школа', files: 'src/TASK.ts',
        tasks: [
          ['Оценки', 'exports · imports', '404'],
          ['Настройки', '@Global', 'useValue'],
          ['Отчёт', 'useClass', 'GRADING'],
          ['Журнал', 'LoggerService', 'logs'],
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
      ['Реализация', 'implementation', '«имплементейшн»', 'SalePricing'],
      ['Инкапсуляция', 'encapsulation', '«инкапсуляция»', 'модуль закрыт'],
      ['Циклическая зависимость', 'circular dependency', '«циркуляр»', 'A ← B ← A'],
    ],

    summary: [
      ['Модули', 'modules', ['`providers`: сервисы внутри модуля.', '`exports`: что модуль отдаёт.', '`imports`: чьи экспорты модуль берёт.']],
      ['Один на всех', 'singleton', ['Nest создаёт сервис один раз.', 'Все модули видят одни данные.', 'Без `new Service()` и без данных одного пользователя.']],
      ['Токены', 'tokens', ['`{ provide: APP_CONFIG, useValue: config }`.', '`@Inject(APP_CONFIG)` в конструкторе.', 'У сервиса токен это сам класс.']],
      ['Подмена', 'swap', ['`{ provide: PRICING, useClass: SalePricing }`.', 'Сервис знает только интерфейс.', '`useFactory` и `inject: [APP_CONFIG]`: собрать значение.']],
      ['@Global', 'global', ['Экспорт виден всем без imports.', 'Подключить один раз в AppModule.', 'Только логгер и настройки.']],
    ],
    exceptions: [
      'Сервис не в exports: другие модули его не видят, can\'t resolve dependencies.',
      'Модуль не в imports: его экспорт недоступен.',
      'Токен-строка: нужен @Inject(ТОКЕН), тип TS после сборки исчезает.',
      'new Service(): отдельный объект и отдельные данные.',
      'Фабрика получает только то, что перечислено в inject.',
      'useValue: один и тот же объект у всех. Изменили поле, изменилось везде.',
      '@Global действует, только если модуль подключён в AppModule.',
      '@Global для логгера и настроек, остальное через imports.',
      'Модули A и B импортируют друг друга: циклическая зависимость, ошибка запуска.',
      'Подсказка «(?, LoggerService)»: знак вопроса показывает, какой аргумент не найден.',
    ],
  };
})();
