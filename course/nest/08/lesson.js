/* NestJS #8. Prisma в NestJS
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0: цели и главное для итога, две разминки
   голосованием, «без кода» шаблоном движка (журнал вместо доски), у каждой темы вопрос до объяснения и действие после.
   «Зачем база» ушло в разминку и «без кода»; свой вид «таблицы и запросы» в теме запросов. Задания прежние. */
(() => {
  const CODE = 'model Category {\n  id       Int       @id @default(autoincrement())\n  name     String\n  slug     String    @unique\n  products Product[]\n}\n\nmodel Product {\n  id         Int      @id @default(autoincrement())\n  title      String\n  price      Int\n  categoryId Int\n  category   Category @relation(fields: [categoryId],\n                                references: [id])\n}';
  const C1 = [1, 'Напитки', 'drinks'], C2 = [2, 'Снеки', 'snacks'];
  const P1 = [1, 'Чай', 60, 1], P2 = [2, 'Кофе', 120, 1], P3 = [3, 'Чипсы', 80, 2];
  // cats / prods — строки таблиц; hc / hp — подсвеченные id; call — вызов Prisma; sql — что ушло в базу
  const Q = [
    { line: [1, 8], cats: [], prods: [], call: 'npm run db  (prisma db push)', sql: 'CREATE TABLE "Category" (…); CREATE TABLE "Product" (…)', res: 'таблицы созданы, клиент сгенерирован', say: 'Схема → таблицы. Каждая модель — таблица, каждое поле — колонка. Prisma ещё и пишет TypeScript-клиент под ваши модели.', term: 'schema → tables' },
    { line: [3, 4], cats: [C1], prods: [], hc: [1], call: 'prisma.category.create({ data: { name: "Напитки", slug: "drinks" } })', sql: 'INSERT INTO "Category" ("name","slug") VALUES (?,?)', res: '{ id: 1, name: "Напитки", slug: "drinks" }', say: 'create добавляет строку. id выдала база — @default(autoincrement()).', term: 'create' },
    { line: [4], cats: [C1], prods: [], hc: [1], call: 'prisma.category.create({ data: { …, slug: "drinks" } })', sql: 'INSERT … → UNIQUE constraint failed: Category.slug', res: 'P2002 → 409 · Slug drinks уже занят', err: true, say: '@unique проверяет сама база. Prisma бросает ошибку с кодом P2002 — мы превращаем её в 409.', term: 'P2002 · unique' },
    { line: [12, 13, 14], cats: [C1, C2], prods: [P1, P2, P3], hp: [1, 2, 3], call: 'prisma.product.create({ data: { title, price, categoryId: 1 } })', sql: 'INSERT INTO "Product" (…, "categoryId") VALUES (…, 1)', res: '3 товара в двух категориях', say: 'categoryId — ссылка на строку в Category. Это связь «один ко многим»: у категории много товаров.', term: 'relation · foreign key' },
    { line: [12], cats: [C1, C2], prods: [P1, P2, P3], call: 'prisma.product.create({ data: { …, categoryId: 9 } })', sql: 'INSERT … → FOREIGN KEY constraint failed', res: 'P2003 → 404 · Нет категории 9', err: true, say: 'Категории 9 нет — база не даст сослаться на пустоту. Код P2003.', term: 'P2003 · foreign key' },
    { line: [12], cats: [C1, C2], prods: [P1, P2, P3], hp: [1, 2], call: 'prisma.product.findMany({ where: { categoryId: 1 } })', sql: 'SELECT … FROM "Product" WHERE "categoryId" = 1', res: '[Чай, Кофе]', say: 'where — фильтр прямо в базе. Не загружаем всё, чтобы потом filter.', term: 'findMany · where' },
    { line: [13, 14], cats: [C1, C2], prods: [P1, P2, P3], hp: [1], hc: [1], call: 'prisma.product.findUnique({ where: { id: 1 }, include: { category: true } })', sql: 'SELECT … FROM "Product" WHERE id = 1; SELECT … FROM "Category" WHERE id IN (1)', res: '{ id: 1, title: "Чай", category: { name: "Напитки" } }', say: 'include — «приложи связанную запись». Товар приходит вместе со своей категорией.', term: 'include' },
    { line: [5], cats: [C1, C2], prods: [P1, P2, P3], hc: [1, 2], call: 'prisma.category.findMany({ include: { _count: { select: { products: true } } } })', sql: 'SELECT …, COUNT("Product"."id") … GROUP BY "Category"."id"', res: 'Напитки (2), Снеки (1)', say: '_count — посчитать связанные записи. Считает база.', term: '_count' },
    { line: [1, 8], cats: [C1, C2], prods: [P1, P2, P3], call: 'сервер перезапущен', sql: 'файл prisma/dev.db остался на диске', res: 'GET /products → 3 шт.', say: 'Память сервера очистилась, а таблицы — в файле. Данные на месте.', term: 'persistence' },
  ];

  window.LESSON = {
    track: 'nest', n: 8, title: 'Prisma в NestJS', standard: 2,
    methods: ['PrismaClient', 'PrismaService', 'OnModuleInit', 'findMany', 'findUnique', 'create', 'update', 'delete', 'count', 'aggregate', '$transaction', 'include', '_count', 'where', 'orderBy', 'skip', 'take', 'PrismaClientKnownRequestError'],
    materials: {
      joint: { title: 'Практика: склад в базе', files: ['src/TASK.ts', 'prisma/schema.prisma', 'src/catalog/catalog.service.ts', 'src/catalog/catalog.module.ts', '.env', 'package.json'] },
      solo: { title: 'Дополнительно: библиотека в базе', files: ['src/TASK.ts', 'prisma/schema.prisma', 'src/library/library.module.ts', 'src/prisma/prisma.service.ts', 'package.json'] },
      homework: { title: 'Домашнее задание: схема базы проекта', files: ['src/TASK.ts', 'prisma/schema.prisma', 'src/kino/kino.module.ts', 'src/prisma/prisma.service.ts', 'package.json'] },
    },
    platform: {
      homework: `«Схема базы проекта»

Переносим «Кинотеку» в базу данных: схема из трёх моделей со связями и onDelete: Cascade, фильмы страницами через $transaction, отзывы и средний рейтинг через aggregate, избранное с @@unique (409 на повтор), карточка фильма с include и _count, удаление фильма вместе с отзывами и сводка. Данные переживают перезапуск сервера.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm start — создаст базу prisma/dev.db. Таблицы: npm run studio.
4. Проверка: npm run check:api (очищает базу) — сравните строки с «Проверка:» в src/TASK.ts.
5. Проверка типов: npm run check — 0 ошибок.

Что нужно сделать (6 шагов):
• модели Movie, Review, Favorite;
• страницы: findMany + count в $transaction;
• отзывы и aggregate;
• избранное: P2002 → 409;
• include и _count;
• delete с Cascade и сводка.

В конце TASK.ts письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Описать модель в schema.prisma', 'schema', '`model` с `@id`, `@unique` и `@relation`: из схемы таблицы и клиент'],
        ['Подключить Prisma к Nest', 'service', '`PrismaService extends PrismaClient`, модуль `@Global()`: один на всех'],
        ['Написать запросы Prisma', 'queries', '`findMany` с `where`, `create`, `update`, `delete`: всегда с `await`'],
        ['Загрузить связанные записи', 'relations', '`include: { category: true }` и `_count`: одним запросом'],
        ['Перевести ошибки базы в HTTP', 'errors', '`P2002` в 409, `P2025` в 404; внутри try нужен `return await`'],
      ],
    },
    end: {
      next: 'NestJS #9: миграции, сиды и CRUD через Prisma.',
    },

    // «Без кода» (шаблон движка scene): доску мелом стирают, журнал хранится; графы журнала это схема; запрос пишем через Prisma
    scene: { main: { steps: [{ art: 'board', label: 'Доска мелом', title: 'ЗАКАЗЫ', rows: [['Чай', '60'], ['Кофе', '120'], ['Чипсы', '80']], say: 'Заказы записаны мелом на доске. Вечером доску стёрли, и всё пропало. Так живёт массив в памяти сервера.' }, { art: 'cells', label: 'Журнал', title: 'ЖУРНАЛ ЗАКАЗОВ', items: ['1 Чай', '2 Кофе', '3 Чипсы'], mark: 0, nums: false, say: 'В журнале у каждой записи свой номер, и журнал хранится годами. Так таблица в базе данных.' }, { art: 'form', label: 'Графы', title: 'ГРАФЫ ТОВАРА', rows: [['Название', 'текст'], ['Цена', 'число'], ['Категория', '№ категории']], edit: 3, say: 'Журнал разлинован: у каждой графы название и тип, а категория записана номером. Так схема Prisma.' }, { art: 'editor', label: 'NestJS', ok: true, lines: ['// схема → таблицы', 'prisma.product.findMany()'], bad: [2, 0, 25], tip: 'запрос к базе', say: 'В Nest с базой говорят через Prisma: пишем на TypeScript, а Prisma переводит запрос в SQL.' }], sum: 'База хранит записи на диске, схема задаёт графы, Prisma пишет запросы.', term: 'database — база данных' } },

    views: {
      // Таблицы и запросы: что делает каждый вызов Prisma
      orm(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, Q.length - 1)), t = Q[i];
        const table = (name, head, rows, hit) => '<div class="db-table"><span class="caps">' + name + '</span><table><thead><tr>' + head.map((x) => '<th>' + x + '</th>').join('') + '</tr></thead><tbody>'
          + (rows.length ? rows.map((r) => '<tr class="' + ((hit || []).includes(r[0]) ? 'hit' : '') + '">' + r.map((c) => '<td>' + h.esc(String(c)) + '</td>').join('') + '</tr>').join('') : '<tr><td colspan="' + head.length + '" class="empty">пусто</td></tr>') + '</tbody></table></div>';
        return '<div class="pair ns-pair"><div class="pane left"><div class="pane-heading"><span>prisma/schema.prisma</span><span>ШАГ ' + (i + 1) + ' / ' + Q.length + '</span></div>' + h.codeWindow(CODE, { active: t.line, caption: 'schema.prisma' }) + h.stepButtons(i, Q.length) + '</div>'
          + '<div class="pane right"><div class="cr-req"><span class="caps">prisma</span><b>' + h.esc(t.call) + '</b></div>'
          + '<div class="db-sql"><span class="caps">sql</span><b>' + h.esc(t.sql) + '</b></div>'
          + '<div class="db-tables">' + table('Category', ['id', 'name', 'slug'], t.cats, t.hc) + table('Product', ['id', 'title', 'price', 'categoryId'], t.prods, t.hp) + '</div>'
          + '<div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>'
          + '<div class="ns-res' + (t.err ? ' err' : '') + '"><span class="caps">итог</span><b>' + h.esc(t.res) + '</b></div></div></div>';
      },
    },

    slides: [
      { self: 'Тема урока: база данных через Prisma. Описать модели в схеме, подключить Prisma к Nest, писать запросы, загружать связанные записи и переводить ошибки базы в ответы HTTP.\n\nНа обложке пять умений: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1,
        notes: 'Прочитайте вслух пять пунктов. Всё, что мы делали с массивами в сервисах, сегодня переезжает в базу.' },
      { self: 'Разминка по урокам NestJS #1–6: данные лежали в массиве сервиса. Массив живёт в памяти, и после перезапуска сервера он пустой.\n\nСегодня данные переезжают в базу: она хранит их на диске.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Где живут <em>данные</em>?', lead: 'Сервис с прошлых уроков.', minutes: 2,
        code: '@Injectable()\nexport class ProductsService {\n  private products: Product[] = [];\n  create(dto) { this.products.push(…); }\n}\n\n// создали 3 товара → Ctrl+C → npm start\n// GET /products → ?',
        question: 'Сколько товаров вернётся?', choices: ['3', '0', 'Ошибка', 'undefined'], correct: 1,
        explain: 'Массив живёт в памяти процесса. Перезапуск, и память чистая. Нужна база данных: она хранит данные на диске.',
        notes: 'Голосование. Мост: сегодня то же API, но данные в файле базы.' },
      { self: 'Разминка по уроку NestJS #3: провайдер создаёт Nest, один на всё приложение, и отдаёт его через конструктор.\n\nСегодня так же работает PrismaService: одно подключение к базе на всех.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>провайдер</em>',
        lead: 'Урок NestJS #3: внедрение через конструктор.', minutes: 2,
        code: '@Injectable()\nexport class OrdersService {\n  constructor(private readonly products: ProductsService) {}\n}',
        question: 'Кто создаёт ProductsService?', choices: ['Nest, один на всё приложение', 'OrdersService через new', 'Контроллер', 'Каждый запрос свой'],
        correct: 0, explain: 'Провайдер создаёт Nest и отдаёт через конструктор всем, кому он нужен. PrismaService сегодня работает так же.',
        notes: 'Голосование.' },
      { self: 'База данных похожа на журнал вместо доски. Мел стирают, а журнал хранится годами: у каждой записи номер, графы одинаковые.\n\nВ Nest с базой говорят через Prisma: схема задаёт графы, а запросы пишем на TypeScript.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'База данных: <em>журнал вместо доски</em>',
        lead: 'Записи с номерами, графы одинаковые.', minutes: 2, notes: 'Без кода. Спросите: «где заказы будут завтра: на доске или в журнале?»' },
      { self: 'Проверьте себя до объяснения: slug категории помечен @unique. Что сделает база, если два раза создать slug "drinks"?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Схема', title: 'Два <em>одинаковых</em>', lead: 'slug с @unique.', minutes: 2,
        code: 'model Category {\n  id   Int    @id @default(autoincrement())\n  slug String @unique\n}\n\n// create slug "drinks"  → готово\n// create slug "drinks"  → ?',
        question: 'Что сделает база во второй раз?', choices: ['Откажет: такой slug уже есть', 'Создаст вторую', 'Заменит первую', 'Удалит обе'], correct: 0,
        explain: '@unique проверяет сама база: второй такой записи не будет. Prisma бросит ошибку с кодом P2002, о ней в последней теме.',
        notes: 'Голосование до объяснения.' },
      { self: 'В schema.prisma описывают модели. Модель станет таблицей, поле колонкой, запись строкой.\n\n@id это первичный ключ, @default значение по умолчанию, @unique запрещает повторы. categoryId хранит номер категории, а category это сама запись.\n\nnpm run db (prisma db push) строит таблицы и TypeScript-клиент.',
        id: 'schema', focus: [[6, 10], [7, 7], [11, 13]], type: 'theory', tag: 'тема 1 из 5', section: 'Схема', title: 'schema.<em>prisma</em>',
        lead: 'Описываем модели, Prisma строит таблицы.', minutes: 3, file: 'prisma/schema.prisma',
        code: 'datasource db {\n  provider = "sqlite"\n  url      = env("DATABASE_URL")   // file:./dev.db\n}\n\nmodel Product {\n  id         Int      @id @default(autoincrement())\n  title      String\n  price      Int\n  stock      Int      @default(0)\n  categoryId Int\n  category   Category @relation(fields: [categoryId],\n                                references: [id])\n}',
        items: [['model', 'Модель это таблица, поле это колонка.', 'table — таблица'], ['@id @default', 'Ключ и значение по умолчанию.', 'primary key — ключ'], ['@relation', 'categoryId номер, category сама запись.', 'relation — связь']],
        notes: 'SQLite это база в одном файле prisma/dev.db, сервер не нужен. В уроке 16 то же на PostgreSQL. Миграции в уроке 9.' },
      { self: 'Попробуйте сами: опишите модель категории с уникальным slug.', type: 'try', tag: 'пропуски', section: 'Схема', title: 'Модель <em>категории</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// категория товаров:\n//   id выдаёт база\n//   name: строка\n//   slug: строка без повторов']], file: 'schema.prisma',
        task: 'Что вписать вместо каждого ___?', how: 'model Category {\n  id   Int    @___ @default(autoincrement())\n  name String\n  slug String @___\n}',
        answer: 'model Category {\n  id   Int    @id @default(autoincrement())\n  name String\n  slug String @unique\n}',
        lines: [['@id', 'первичный ключ: номер записи.'], ['@unique', 'повтор slug база не пустит.']],
        notes: 'Доп. вопрос: «а как добавить товары категории?» Поле products Product[]: обратная сторона связи.' },
      { self: 'Проверьте себя до объяснения: пять модулей работают с базой. Сколько подключений к базе нужно?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'Подключение', title: 'Сколько <em>подключений</em>?', lead: 'Пять модулей и одна база.', minutes: 2,
        code: '// ProductsModule, OrdersModule, UsersModule…\n// в каждом сервисе:\nconst prisma = new PrismaClient();   // ?',
        question: 'Сколько подключений нужно?', choices: ['Одно на всё приложение', 'По одному на модуль', 'На каждый запрос', 'Ни одного'], correct: 0,
        explain: 'Подключение к базе дорогое. Одно на всё приложение даёт провайдер PrismaService: его внедряют, как сервисы в уроке 3.',
        notes: 'Голосование до объяснения.' },
      { self: 'PrismaService наследует PrismaClient: сервис и есть клиент базы. onModuleInit подключается при старте.\n\nPrismaModule с @Global() отдаёт его всем модулям. В сервисе его получают через конструктор, как в уроке 3.\n\nnpm run studio открывает таблицы в браузере.',
        id: 'service', focus: [[2, 3], [4, 4], [7, 10]], type: 'theory', tag: 'тема 2 из 5', section: 'Подключение', title: 'Prisma<em>Service</em>',
        lead: 'Одно подключение на всё приложение.', minutes: 2, file: 'prisma.service.ts',
        code: '@Injectable()\nexport class PrismaService extends PrismaClient\n  implements OnModuleInit {\n  async onModuleInit() { await this.$connect(); }\n}\n\n@Global()\n@Module({ providers: [PrismaService],\n          exports: [PrismaService] })\nexport class PrismaModule {}\n\n// в сервисе:\nconstructor(private readonly prisma: PrismaService) {}',
        items: [['extends PrismaClient', 'Сервис и есть клиент базы.', 'PrismaClient — клиент'], ['onModuleInit', 'Подключиться при старте.', 'lifecycle hook — хук'], ['@Global', 'Один модуль на всё приложение.', 'global module — общий']],
        notes: 'Покажите Prisma Studio (npm run studio) после каждого шага практики.' },
      { self: 'Проверьте себя: что не так с этим сервисом?', type: 'quiz', vote: true, tag: 'проверка', section: 'Подключение', title: 'Что <em>не так</em>?',
        lead: 'Сервис товаров.', minutes: 2,
        code: '@Injectable()\nexport class ProductsService {\n  private prisma = new PrismaClient();\n  findAll() { return this.prisma.product.findMany(); }\n}',
        question: 'Что не так с этим сервисом?',
        choices: ['Своё подключение вместо PrismaService', 'findMany не существует', 'Нужен async у findAll', 'Всё верно'], correct: 0,
        explain: 'Каждый такой сервис открывает своё подключение. Нужно получить PrismaService через конструктор. А Promise из findAll Nest дождётся сам.',
        notes: 'Голосование.' },
      { self: 'Проверьте себя до объяснения: в запросе забыли await. Что получится?', type: 'quiz', vote: true, tag: 'как думаете', section: 'Запросы',
        title: 'Забыли <em>await</em>', lead: 'Запрос к базе без await.', minutes: 2,
        code: 'async count() {\n  const list = this.prisma.product.findMany();\n  return list.length;\n}', question: 'Что получится?',
        choices: ['Ошибка TypeScript: list это Promise', 'Число товаров', '0', 'Пустой массив'], correct: 0,
        explain: 'Все запросы Prisma асинхронные: без await в переменной Promise, а у Promise нет length. TypeScript подчеркнёт это сразу.',
        notes: 'Голосование до объяснения.' },
      { self: 'Запросы Prisma похожи на то, что мы делали с массивами, только работают в базе: where фильтрует, orderBy сортирует, skip и take дают страницу.\n\nfindUnique вернёт null, если записи нет. create, update и delete меняют данные.\n\nВсе запросы асинхронные: всегда await.',
        id: 'queries', focus: [[3, 3], [5, 5], [7, 7]], type: 'theory', tag: 'тема 3 из 5', section: 'Запросы', title: 'Основные <em>запросы</em>',
        lead: 'Все асинхронные: async и await.', minutes: 2, file: 'products.service.ts',
        code: 'const db = this.prisma.product;\nawait db.findMany({\n  where: { categoryId: 1, price: { lte: 100 } },\n  orderBy: { price: "asc" },\n  skip: 0, take: 10,                  // страница\n});\nawait db.findUnique({ where: { id } });     // или null\nawait db.create({ data: { title, price, categoryId } });\nawait db.update({ where: { id }, data: { stock: 0 } });\nawait db.delete({ where: { id } });\nawait db.count({ where: { categoryId: 1 } });',
        items: [['where', 'Фильтр прямо в базе: равно, lte, contains.', 'filter — фильтр'], ['skip и take', 'Страница прямо в базе.', 'pagination — страницы'], ['findUnique', 'Нет записи: null, не ошибка.', 'null — пусто']],
        notes: 'Не загружаем всё, чтобы потом filter: фильтр и страница работают в базе.' },
      { self: 'Пройдите по шагам: схема становится таблицами, create добавляет строку, повтор slug база не пускает, where и include работают прямо в базе, а после перезапуска данные на месте. Справа видно, какой SQL ушёл в базу.', type: 'orm', tag: 'таблицы', section: 'Запросы', title: 'Таблицы и <em>запросы</em>', lead: 'Нажимайте «Следующий шаг»: что делает каждый вызов Prisma.', minutes: 2, steps: Q.length, notes: 'Главное: каждый вызов — SQL. Ошибки базы приходят с кодами.' },
      { self: 'Попробуйте сами: товары не дороже 100, сначала дешёвые.', type: 'try', tag: 'пропуски', section: 'Запросы', title: 'Найдите <em>товары</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// список товаров:\n//   цена не больше 100\n//   сначала дешёвые']], file: 'products.service.ts',
        task: 'Что вписать вместо каждого ___?',
        how: 'return await this.prisma.product.___({\n  where: { price: { ___: 100 } },\n  orderBy: { price: "___" },\n});',
        answer: 'return await this.prisma.product.findMany({\n  where: { price: { lte: 100 } },\n  orderBy: { price: "asc" },\n});',
        lines: [['findMany', 'список записей.'], ['lte: 100', 'меньше или равно 100.'], ['"asc"', 'по возрастанию цены.']],
        notes: 'Доп. вопрос: «а только первые 5?» take: 5.' },
      { self: 'Проверьте себя до объяснения: товар загрузили через findUnique. Будет ли в ответе его категория?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'Связи', title: 'Где <em>категория</em>?', lead: 'Товар без include.', minutes: 2,
        code: 'const product = await this.prisma.product.findUnique({\n  where: { id: 1 },\n});\n// { id: 1, title: "Чай", categoryId: 1, … }\n// а product.category?',
        question: 'Будет ли в ответе категория?', choices: ['Нет: связь не загружена', 'Да, вся категория', 'Только её название', 'Ошибка базы'], correct: 0,
        explain: 'Без include Prisma возвращает только поля самой записи: categoryId есть, а самой категории нет.', notes: 'Голосование до объяснения.' },
      { self: 'Связанные записи сами не загружаются. include: { category: true } прикладывает категорию к товару одним запросом.\n\n_count считает связанные записи прямо в базе, не загружая их: сколько товаров в каждой категории.',
        id: 'relations', focus: [[4, 4], [10, 10], [6, 6]], type: 'theory', tag: 'тема 4 из 5', section: 'Связи', title: 'include и <em>_count</em>',
        lead: 'Связанные записи одним запросом.', minutes: 2, file: 'products.service.ts',
        code: '// товар и его категория\nprisma.product.findUnique({\n  where: { id: 1 },\n  include: { category: true },\n});\n// { id: 1, title: "Чай", category: { name: "Напитки" } }\n\n// категории и сколько в них товаров\nprisma.category.findMany({\n  include: { _count: { select: { products: true } } },\n});\n// [{ name: "Напитки", _count: { products: 2 } }, …]',
        items: [['include', 'Приложить связанную запись.', 'include — приложить'], ['_count', 'Посчитать связанные, не загружая.', '_count — количество'], ['Без include', 'Связи в ответе нет.', 'relation — связь']],
        notes: 'Внутри include можно сортировать: include: { products: { orderBy: { price: "asc" } } }.' },
      { self: 'Проверьте себя: нужны категории и число товаров в каждой. Что подставить вместо ???', type: 'quiz', vote: true, tag: 'проверка', section: 'Связи',
        title: 'Сколько <em>товаров</em>?', lead: 'Категории и число товаров.', minutes: 2,
        code: 'prisma.category.findMany({\n  include: { ??? },\n});\n// нужно: «Напитки (2)», «Снеки (1)»', question: 'Что подставить вместо ???',
        choices: ['_count: { select: { products: true } }', 'products: true', 'count: true', 'products: { length: true }'], correct: 0,
        explain: '_count считает в базе. products: true загрузит все товары целиком, а нужно только число.', notes: 'Голосование.' },
      { self: 'Проверьте себя до объяснения: update для товара, которого нет. Что сделает Prisma?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'Коды ошибок', title: 'Товара <em>нет</em>', lead: 'update для id 999.', minutes: 2,
        code: 'await this.prisma.product.update({\n  where: { id: 999 },     // такого нет\n  data: { stock: 0 },\n});', question: 'Что сделает Prisma?',
        choices: ['Бросит ошибку P2025', 'Вернёт null', 'Создаст товар 999', 'Ничего, ответ 200'], correct: 0,
        explain: 'update и delete бросают ошибку с кодом P2025, если записи нет. Её переводят в 404.', notes: 'Голосование до объяснения.' },
      { self: 'База отвечает на ошибки кодами. P2002: нарушен @unique, отвечаем 409. P2003: ссылка на запись, которой нет. P2025: update или delete не нашли запись, отвечаем 404.\n\nВнутри try нужен return await: без await ошибка случится уже после catch.\n\nОстальные ошибки пропускаем дальше: это 500.',
        id: 'errors', focus: [[4, 4], [7, 8], [9, 10]], type: 'theory', tag: 'тема 5 из 5', section: 'Коды ошибок', title: 'Коды <em>ошибок</em>',
        lead: 'База отвечает кодами, переводим в HTTP.', minutes: 3, file: 'categories.service.ts',
        code: 'import { Prisma } from "@prisma/client";\n\ntry {\n  return await this.prisma.category.create({ data });\n} catch (e) {\n  if (e instanceof Prisma.PrismaClientKnownRequestError) {\n    if (e.code === "P2002")\n      throw new ConflictException("Slug занят");     // 409\n    if (e.code === "P2025")\n      throw new NotFoundException("Нет записи");     // 404\n  }\n  throw e;   // остальное: 500\n}',
        items: [['return await', 'Без await ошибка пройдёт мимо catch.', 'await — дождаться'], ['P2002', 'Повтор @unique: 409.', 'unique — уникальность'], ['P2003 и P2025', 'Нет связи или записи: 404.', 'not found — нет записи']],
        notes: 'Сообщения Prisma подробные: читайте их вместе с группой.' },
      { self: 'Проверьте себя: повторный slug, а клиент получил 500 вместо 409. Почему?', type: 'quiz', vote: true, tag: 'проверка', section: 'Коды ошибок',
        title: 'Почему <em>500</em>?', lead: 'Повторный slug.', minutes: 2,
        code: 'try {\n  return this.prisma.category.create({ data });\n} catch (e) {\n  if (e.code === "P2002")\n    throw new ConflictException("Slug занят");\n  throw e;\n}',
        question: 'Почему ответ 500, а не 409?',
        choices: ['Нет await: ошибка случилась уже после try', 'P2002 не тот код', 'Нужен @unique в DTO', 'ConflictException не существует'], correct: 0,
        explain: 'return без await отдаёт Promise наружу: его ошибка не попадает в этот catch. Нужно return await.', notes: 'Голосование.' },
      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Ошибки первого дня с Prisma.', minutes: 3,
        notes: 'Сообщения Prisma подробные: читаем их вместе.' },
      { type: 'type', tag: 'на время', section: 'Практика', title: 'Печатаем <em>код</em>', lead: 'Код из тем урока: наберите его сами и сравните с прошлым разом.', minutes: 5, self: "Нажмите на код и печатайте прямо по нему, пока идёт время. Ещё не набранное — бледное, набранное верно — ярким цветом, ошибка — красным. Раскладка — английская. Отступы в начале строк можно не ставить. Результат — знаков в минуту: в следующий раз сравните с собой.", notes: 'Выберите время на код (− и +) и нажмите «Старт» — у всех пойдёт время; самим печатать не нужно. Под кодом видно, кто сколько набрал. «Закончить» — остановить раньше, «Следующий код» — дальше. Цель — привычка печатать код быстро, а не соревнование: результат каждый видит только свой.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), npm run db, потом npm start. Во втором терминале npm run check:api.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>склад в базе</em>',
        lead: 'Схема, PrismaService, create с P2002, where, include, _count, перезапуск.', minutes: 30, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока. Дальше самостоятельная работа и домашнее задание.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное. Потом тест урока.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: библиотека в базе. Авторы и книги, уникальная пара, коды P2002, P2003 и P2025, нельзя удалить автора с книгами.\n\nПосле каждого шага проверяйте запросом. В конце npm run check:api.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>библиотека в базе</em>',
        lead: 'Авторы и книги, @@unique, P2002 · P2003 · P2025, нельзя удалить автора с книгами.', minutes: 10,
        notes: 'Для тех, кто сделал практику урока раньше. Подглядывать в склад можно. Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'Promise вместо данных', problem: 'Хотели количество товаров, а получили undefined.', ask: 'Что вернул findMany без await?', bad: 'const list = this.prisma.product.findMany();\nreturn list.length;  // undefined', good: 'const list = await this.prisma.product.findMany();\nreturn list.length;', why: 'Все запросы Prisma асинхронные. Без await — Promise.' },
      { title: 'Property does not exist', problem: 'Добавили поле color в схему, а TS не даёт его записать.', ask: 'Что нужно сделать после изменения схемы?', bad: '// добавили поле в схему\nthis.prisma.product.update({ data: { color } })\n// Object literal may only specify known properties', good: '// после изменения схемы:\nnpm run db', why: 'Клиент генерируется из схемы. Изменили схему — сгенерируйте заново.' },
      { title: 'category = undefined', problem: 'Хотели название категории товара, а получили TypeError: undefined.', ask: 'Загружаются ли связи сами?', bad: 'const p = await prisma.product.findUnique({\n  where: { id } });\np.category.name;  // TypeError', good: 'await prisma.product.findUnique({\n  where: { id },\n  include: { category: true },\n});', why: 'Связи сами не загружаются — только через include.' },
      { title: '500 вместо 409', problem: 'Хотели ответить 409 на повтор, а сервер отвечает 500.', ask: 'Почему catch не поймал ошибку?', bad: 'try {\n  return this.prisma.category.create(…);\n} catch (e) { … P2002 … }', good: 'try {\n  return await this.prisma.category.create(…);\n} catch (e) { … }', why: 'Без await ошибка случится после выхода из try.' },
      { title: 'findUnique по не-уникальному', problem: 'Хотели найти категорию по имени через findUnique, а TS ругается.', ask: 'По каким полям работает findUnique?', bad: 'prisma.category.findUnique({\n  where: { name: "Напитки" } })\n// TS: name is not unique', good: 'prisma.category.findFirst({\n  where: { name: "Напитки" } })', why: 'findUnique — только по @id или @unique. Иначе findFirst.' },
      { title: 'База потерялась', problem: 'Файл базы создаётся то в одной папке, то в другой.', ask: 'От чего считается путь к SQLite?', bad: '# .env\nDATABASE_URL="file:dev.db"\n# файл создаётся то тут, то там', good: '# .env\nDATABASE_URL="file:./dev.db"\n# путь — от папки prisma/', why: 'Путь к SQLite считается от schema.prisma. Пишите ./ явно.' },
    ],

    practice: {
      joint: {
        title: 'Склад в базе', files: 'src/TASK.ts',
        tasks: [
          ['Схема', 'model · @unique', 'НОВОЕ'],
          ['База', 'npm run db', 'studio'],
          ['Подключение', 'PrismaService', '@Global'],
          ['Создать', 'create', 'P2002 → 409'],
          ['Связь', 'categoryId', '404'],
          ['Читать', 'where · include', '_count'],
          ['Перезапуск', 'данные на месте', 'проверка'],
          ['Studio', 'смотрим таблицы', 'вживую'],
        ],
      },
      solo: {
        title: 'Библиотека в базе', files: 'src/TASK.ts',
        tasks: [
          ['Схема', '@@unique', 'Author · Book'],
          ['Авторы', 'include books', 'orderBy'],
          ['Книги', 'P2002 · P2003', '409 · 404'],
          ['Изменить', 'update', 'P2025'],
          ['Фильтр', 'available', 'where'],
          ['Удалить', 'P2003', '409'],
          ['Перезапуск', 'книги на месте', 'проверка'],
          ['Итог', 'check:api', '14 строк'],
        ],
      },
    },

    glossary: [
      ['База данных', 'database', '«дата бейс»', 'SQLite · PostgreSQL'],
      ['Таблица', 'table', '«тейбл»', 'model Product'],
      ['Запись · строка', 'row · record', '«роу»', '{ id: 1, … }'],
      ['Объектно-реляционное отображение', 'ORM', '«о-эр-эм»', 'Prisma'],
      ['Схема', 'schema', '«схема»', 'schema.prisma'],
      ['Первичный ключ', 'primary key', '«праймари ки»', '@id'],
      ['Уникальное поле', 'unique', '«юник»', '@unique'],
      ['Внешний ключ', 'foreign key', '«форин ки»', 'categoryId'],
      ['Связь', 'relation', '«релейшн»', '@relation'],
      ['Каскадное удаление', 'cascade', '«каскад»', 'onDelete: Cascade'],
      ['Агрегация', 'aggregate', '«агрегейт»', '_avg · _count'],
      ['Транзакция', 'transaction', '«транзакция»', '$transaction'],
      ['Переменная окружения', 'environment variable', '«енв»', 'DATABASE_URL'],
      ['Язык запросов', 'SQL', '«эс-кью-эл»', 'SELECT … WHERE'],
    ],

    summary: [
      ['Схема', 'schema', ['`model` → таблица, поле → колонка.', '`@id @default(autoincrement())`, `@unique`.', 'Связь: `categoryId` + `@relation`.']],
      ['База', 'database', ['SQLite: `.env` → `file:./dev.db`.', '`npm run db` — таблицы и клиент.', '`npm run studio` — посмотреть.']],
      ['Nest', 'service', ['`PrismaService extends PrismaClient`.', '`@Global` PrismaModule.', 'В сервисе — `this.prisma.model…`.']],
      ['Запросы', 'queries', ['`findMany({ where, orderBy, skip, take })`.', '`findUnique` → null, `create`, `update`, `delete`.', '`count`, `aggregate`, `$transaction([…])`.']],
      ['Связи', 'relations', ['`include: { category: true }`.', '`_count: { select: { products: true } }`.', '`onDelete: Cascade` — удалить вместе.']],
      ['Ошибки', 'errors', ['P2002 — unique → 409.', 'P2003 — нет связи → 404/409.', 'P2025 — нет записи → 404.']],
    ],
    exceptions: [
      'Все запросы Prisma асинхронные — без await получите Promise.',
      'return await внутри try — иначе catch не поймает ошибку.',
      'Изменили схему — npm run db, иначе клиент старый.',
      'findUnique ищет только по @id или @unique, иначе findFirst.',
      'findUnique не нашёл — null, а update/delete — ошибка P2025.',
      'Связи без include не загружаются.',
      'Путь SQLite считается от папки prisma/: file:./dev.db.',
      'npm run check:api очищает базу — не держите там важное.',
      'Удалить родителя с детьми нельзя (P2003), если нет onDelete: Cascade.',
      'Данные в базе переживают перезапуск, массивы в сервисе — нет.',
    ],
  };
})();
