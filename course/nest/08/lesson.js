/* NestJS #8. Prisma в NestJS
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0: цели и главное для итога, две разминки
   голосованием, «без кода» шаблоном движка (журнал вместо доски), у каждой темы вопрос до объяснения и действие после.
   «Зачем база» ушло в разминку и «без кода»; свой вид «таблицы и запросы» в теме запросов. Задания прежние.
   23.12 (Кирилл: «чтобы темы понятно разбирались даже для новичка… особенно на этапе объяснения с картинкой»): «без кода»
   в четыре шага (доска мелом, стёртая доска, журнал, графы журнала), у каждой темы 3 минуты и код из работы, «было → стало»
   от массива к базе. @relation в одну строку: перенос внутри @relation Prisma не принимает (проверено prisma validate).
   01.01: вместо набора кода проект «Плейлист вечеринки» (project/), домашнее по программе docs/PRACTICE.md. */
(() => {
  const CODE = 'model Category {\n  id       Int       @id @default(autoincrement())\n  name     String\n  slug     String    @unique\n  products Product[]\n}\n\nmodel Product {\n  id         Int      @id @default(autoincrement())\n  title      String\n  price      Int\n  categoryId Int\n  category   Category @relation(fields: [categoryId], references: [id])\n}';
  const C1 = [1, 'Напитки', 'drinks'], C2 = [2, 'Снеки', 'snacks'];
  const P1 = [1, 'Чай', 60, 1], P2 = [2, 'Кофе', 120, 1], P3 = [3, 'Чипсы', 80, 2];
  // cats / prods — строки таблиц; hc / hp — подсвеченные id; call — вызов Prisma; sql — что ушло в базу
  const Q = [
    { line: [1, 8], cats: [], prods: [], call: 'npm run db  (prisma db push)', sql: 'CREATE TABLE "Category" (…); CREATE TABLE "Product" (…)', res: 'таблицы созданы, клиент сгенерирован', say: 'Модель стала таблицей, поле колонкой. Справа SQL: язык, на котором говорят с базой. Его пишет Prisma, а мы пишем TypeScript.', term: 'SQL — язык запросов к базе' },
    { line: [3, 4], cats: [C1], prods: [], hc: [1], call: 'prisma.category.create({ data: { name: "Напитки", slug: "drinks" } })', sql: 'INSERT INTO "Category" ("name","slug") VALUES (?,?)', res: '{ id: 1, name: "Напитки", slug: "drinks" }', say: 'create добавляет строку. id мы не передавали: его выдала база по @default(autoincrement()).', term: 'create — создать запись' },
    { line: [4], cats: [C1], prods: [], hc: [1], call: 'prisma.category.create({ data: { …, slug: "drinks" } })', sql: 'INSERT … → UNIQUE constraint failed: Category.slug', res: 'P2002 → 409 · Slug drinks уже занят', err: true, say: '@unique проверяет сама база. Prisma бросает ошибку с кодом P2002, а мы отвечаем клиенту 409.', term: 'P2002 · unique' },
    { line: [12, 13], cats: [C1, C2], prods: [P1, P2, P3], hp: [1, 2, 3], call: 'prisma.product.create({ data: { title, price, categoryId: 1 } })', sql: 'INSERT INTO "Product" (…, "categoryId") VALUES (…, 1)', res: '3 товара в двух категориях', say: 'categoryId хранит номер строки из Category. У одной категории много товаров: связь «один ко многим».', term: 'foreign key — внешний ключ' },
    { line: [12], cats: [C1, C2], prods: [P1, P2, P3], call: 'prisma.product.create({ data: { …, categoryId: 9 } })', sql: 'INSERT … → FOREIGN KEY constraint failed', res: 'P2003 → 404 · Нет категории 9', err: true, say: 'Категории 9 нет, и база не даст сослаться на пустую строку. Код ошибки P2003.', term: 'P2003 · foreign key' },
    { line: [12], cats: [C1, C2], prods: [P1, P2, P3], hp: [1, 2], call: 'prisma.product.findMany({ where: { categoryId: 1 } })', sql: 'SELECT … FROM "Product" WHERE "categoryId" = 1', res: '[Чай, Кофе]', say: 'where фильтрует прямо в базе: сервер получает только чай и кофе, а не всю таблицу.', term: 'findMany · where' },
    { line: [13], cats: [C1, C2], prods: [P1, P2, P3], hp: [1], hc: [1], call: 'prisma.product.findUnique({ where: { id: 1 }, include: { category: true } })', sql: 'SELECT … FROM "Product" WHERE id = 1; SELECT … FROM "Category" WHERE id IN (1)', res: '{ id: 1, title: "Чай", category: { name: "Напитки" } }', say: 'include значит «приложи связанную запись». Prisma сделала два SELECT и собрала товар вместе с категорией.', term: 'include — приложить' },
    { line: [5], cats: [C1, C2], prods: [P1, P2, P3], hc: [1, 2], call: 'prisma.category.findMany({ include: { _count: { select: { products: true } } } })', sql: 'SELECT …, COUNT("Product"."id") … GROUP BY "Category"."id"', res: 'Напитки (2), Снеки (1)', say: '_count считает товары каждой категории прямо в базе: сами товары на сервер не едут.', term: '_count — количество' },
    { line: [1, 8], cats: [C1, C2], prods: [P1, P2, P3], call: 'сервер перезапущен', sql: 'файл prisma/dev.db остался на диске', res: 'GET /products → 3 шт.', say: 'Память сервера очистилась, а таблицы лежат в файле dev.db. Все три товара на месте.', term: 'persistence — данные сохраняются' },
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

«Кинотека» забывает всё после перезапуска: данные лежали в массиве. Вы переносите в базу фильмы, отзывы и избранное. Список отдаёте страницами, к фильму прикладываете отзывы, повторную отметку встречаете ответом 409, а вместе с фильмом удаляете всё, что с ним связано. В конце собираете список любимых фильмов, и он переживает перезапуск сервера.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm start, он создаст базу prisma/dev.db. Изменили схему: npm run db. Посмотреть таблицы: npm run studio.
4. Проверка: npm run check:api (очищает базу). Сравните строки с «Проверка:» в src/TASK.ts.
5. Проверка типов: npm run check, должно быть 0 ошибок.

Что нужно сделать (7 шагов):
• дописать модель Movie, подключить PrismaService и добавить первый фильм;
• список страницами: findMany и count;
• отзывы: модель Review, код P2003 превращается в 404;
• карточка фильма с отзывами через include;
• избранное: модель Favorite с @@unique, код P2002 превращается в 409;
• удаление фильма вместе с отзывами и отметками: onDelete: Cascade;
• любимые фильмы: _count, map, filter и sort.

В шагах с новой темой есть «Как» с пропусками, остальное вы пишете сами. В конце есть бонус по желанию: средняя оценка и сводка.

В конце TASK.ts письменно ответьте на 3 вопроса.
Если что-то забыли: презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Описать модель в schema.prisma', 'schema', '`model` с `@id`, `@unique` и `@relation`: из схемы таблицы и клиент'],
        ['Подключить Prisma к Nest', 'service', '`PrismaService extends PrismaClient`, модуль `@Global()`: один на всех'],
        ['Написать запросы к базе через Prisma', 'queries', '`findMany` с `where`, `create`, `update`, `delete`: всегда с `await`'],
        ['Загрузить связанные записи', 'relations', '`include: { category: true }` и `_count`: одним вызовом Prisma'],
        ['Перевести ошибки базы в ответы HTTP', 'errors', '`P2002` в 409, `P2025` в 404; внутри try нужен `return await`'],
      ],
    },
    end: {
      next: 'NestJS #9: миграции, сиды и CRUD через Prisma.',
    },

    // «Без кода» (шаблон движка scene): доска мелом это массив в памяти, её стирают (перезапуск); журнал с номерами это таблица
    // в файле базы; разлинованные графы журнала это схема. Prisma и SQL в «без кода» не входят: они в темах 2 и 3
    scene: { main: { steps: [
      { art: 'board', label: 'Доска мелом', title: 'ТОВАРЫ', rows: [['Чай', '60'], ['Кофе', '120'], ['Чипсы', '80']], say: 'Товары магазина записали мелом на доске. Так сервис с прошлых уроков держит товары в массиве, в памяти сервера.' },
      { art: 'board', label: 'Доску стёрли', title: 'ТОВАРЫ', wiped: true, say: 'Вечером доску стёрли, товаров на ней нет. Так после перезапуска сервера массив пустой: товаров ноль.' },
      { art: 'ledger', label: 'Журнал', title: 'ЖУРНАЛ', head: ['№', 'Товар', 'Цена'], rows: [['1', 'Чай', '60'], ['2', 'Кофе', '120'], ['3', 'Чипсы', '80']], mark: 3, say: 'Журнал хранят в шкафу годами, у каждой записи свой номер. Так база данных хранит товары в файле на диске.' },
      { art: 'ledger', label: 'Графы', title: 'ЖУРНАЛ', head: ['№', 'Товар', 'Цена'], rows: [['1', 'Чай', '60'], ['2', 'Кофе', '120'], ['3', 'Чипсы', '80']], markHead: true, types: ['число', 'текст', 'число'], say: 'Графы журнала подписаны заранее: номер числом, товар текстом, цена числом. Это схема: она задаёт колонки таблицы.' },
    ], sum: 'Массив стирается при перезапуске, а база хранит записи на диске.', term: 'database — база данных' } },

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
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Где живут <em>данные</em>?', file: 'products.service.ts', lead: 'Сервис с прошлых уроков.', minutes: 2,
        code: '@Injectable()\nexport class ProductsService {\n  private products: Product[] = [];\n  create(dto) { this.products.push(…); }\n}\n\n// создали 3 товара → Ctrl+C → npm start\n// GET /products → ?',
        question: 'Сколько товаров вернётся?', choices: ['3', '0', 'Ошибка', 'undefined'], correct: 1,
        explain: 'Массив живёт в памяти процесса. Перезапуск, и память чистая. Нужна база данных: она хранит данные на диске.',
        notes: 'Голосование. Мост: сегодня то же API, но данные в файле базы.' },
      { self: 'Разминка по уроку NestJS #3: провайдер создаёт Nest, один на всё приложение, и отдаёт его через конструктор.\n\nСегодня так же работает PrismaService: одно подключение к базе на всех.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>провайдер</em>', file: 'orders.service.ts',
        lead: 'Урок NestJS #3: внедрение через конструктор.', minutes: 1,
        code: '@Injectable()\nexport class OrdersService {\n  constructor(private readonly products: ProductsService) {}\n}',
        question: 'Кто создаёт ProductsService?', choices: ['Nest, один на всё приложение', 'OrdersService через new', 'Контроллер', 'Каждый запрос свой'],
        correct: 0, explain: 'Провайдер создаёт Nest и отдаёт через конструктор всем, кому он нужен. PrismaService сегодня работает так же.',
        notes: 'Короткое голосование, минута: эту мысль подробно разберём во второй теме (PrismaService).' },
      { self: 'Где записать товары магазина: на доске мелом или в журнале? Мел стирают, а журнал хранят годами, у каждой записи в нём свой номер, и графы подписаны заранее.\n\nТак же различаются массив в памяти сервера и база данных. Массив пропадает при перезапуске, база хранит записи в файле на диске.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'База данных: <em>записи на диске</em>',
        lead: 'Где записать товары магазина: на доске мелом или в журнале?', minutes: 2,
        notes: 'Без кода. До шагов спросите: «где товары будут завтра: на доске или в журнале?» Шаг 2 свяжите с разминкой: Ctrl+C и npm start стирают доску. Шаг 4 мост к первой теме: графы журнала сегодня запишем в файл schema.prisma.' },
      { self: 'Проверьте себя до объяснения: slug категории помечен @unique. Что сделает база, если два раза создать slug "drinks"?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Схема', title: 'Два <em>одинаковых</em>', file: 'schema.prisma', lead: 'slug: короткое имя в адресе, /categories/drinks.', minutes: 2,
        code: 'model Category {\n  id   Int    @id @default(autoincrement())\n  slug String @unique\n}\n\n// create slug "drinks"  → готово\n// create slug "drinks"  → ?',
        question: 'Что сделает база во второй раз?', choices: ['Откажет: такой slug уже есть', 'Создаст вторую', 'Заменит первую', 'Удалит обе'], correct: 0,
        explain: '@unique проверяет сама база: второй такой записи не будет. Prisma бросит ошибку с кодом P2002, о ней в последней теме.',
        notes: 'Голосование до объяснения. slug это короткое имя для адреса: /categories/drinks. Двух одинаковых быть не должно, иначе адрес приведёт к двум категориям.' },
      { self: 'Prisma: библиотека, через которую сервер на TypeScript работает с базой данных. Она создаёт таблицы по схеме и даёт методы для запросов.\n\nРаньше форму товара описывал interface в TypeScript. Теперь её описывает model в файле prisma/schema.prisma: модель станет таблицей в базе, поле колонкой, каждая запись строкой.\n\nТип пишут после имени поля: Int целое число, String текст. @id это номер записи (первичный ключ), @default(autoincrement()) значит «база выдаёт номер сама: 1, 2, 3». @unique не пускает две одинаковые записи в этой колонке.\n\nСвязь: categoryId хранит номер категории, а category по этому номеру даёт саму запись. В Category ей отвечает products Product[], список товаров категории: Prisma требует обе стороны связи.\n\nПосле изменения схемы: npm run db (prisma db push) создаёт таблицы и клиент: объект с методами под ваши модели, например prisma.product.findMany().',
        id: 'schema', focus: [[1, 6], [2, 4], [12, 13]], type: 'theory', tag: 'тема 1 из 5', section: 'Схема', title: 'Модели в <em>schema.prisma</em>',
        lead: 'Было interface, стало model.', minutes: 3, file: 'prisma/schema.prisma',
        code: CODE,
        items: [['model', 'Модель станет таблицей, поле колонкой.', 'table — таблица'], ['@id и @unique', 'Номер записи выдаёт база, повтор запрещён.', 'primary key — первичный ключ'], ['@relation', '`categoryId` номер, `category` сама запись.', 'relation — связь']],
        notes: 'Сначала одной фразой: Prisma это библиотека, которая по схеме создаёт таблицы и даёт методы для запросов. Спросите: «чем model похожа на interface?» Поля и типы те же, но по model база строит таблицу. Шаг 3: покажите products Product[] в Category, без него prisma db push не пройдёт. @relation пишут в одну строку: перенос внутри скобок Prisma не принимает. SQLite это база в одном файле prisma/dev.db, сервер базы не нужен (адрес в .env, DATABASE_URL). Миграции в уроке 9.' },
      { self: 'Попробуйте сами: опишите модель отзыва о товаре и свяжите её с товаром.', type: 'try', tag: 'пропуски', section: 'Схема', title: 'Модель <em>отзыва</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// отзыв о товаре:\n//   id выдаёт база\n//   text: строка\n//   rating: целое число\n//   productId: номер товара']], file: 'schema.prisma',
        task: 'Что вписать вместо каждого ___?', how: 'model Review {\n  id        Int     @___ @default(autoincrement())\n  text      String\n  rating    ___\n  productId Int\n  product   Product @relation(fields: [___], references: [id])\n}\n// и в model Product: reviews ___[]',
        answer: 'model Review {\n  id        Int     @id @default(autoincrement())\n  text      String\n  rating    Int\n  productId Int\n  product   Product @relation(fields: [productId], references: [id])\n}\n// и в model Product: reviews Review[]',
        lines: [['@id', 'номер отзыва выдаёт база.'], ['rating Int', 'оценка целым числом.'], ['fields: [productId]', 'по этой колонке отзыв находит свой товар.'], ['reviews Review[]', 'обратная сторона: у товара список отзывов.']],
        notes: 'Спрашивайте про каждый ___ по очереди. Частая ошибка: забыть reviews Review[] в Product, тогда prisma db push не пройдёт: «missing an opposite relation field». В домашнем задании так же устроены Review и Movie.' },
      { self: 'Проверьте себя до объяснения: пять модулей работают с базой. Сколько подключений к базе нужно?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'Подключение', title: 'Сколько <em>подключений</em>?', file: 'products.service.ts', lead: 'Пять модулей и одна база.', minutes: 2,
        code: '// ProductsModule, OrdersModule, UsersModule…\n// в каждом сервисе:\nconst prisma = new PrismaClient();   // ?',
        question: 'Сколько подключений нужно?', choices: ['Одно на всё приложение', 'По одному на модуль', 'На каждый запрос', 'Ни одного'], correct: 0,
        explain: 'Каждый new PrismaClient() открывает свои соединения с базой, а база держит их ограниченное число. Одно подключение на всё приложение даёт провайдер PrismaService.',
        notes: 'Голосование до объяснения. Мост от второй разминки: провайдер Nest создаёт один раз.' },
      { self: 'PrismaService это обычный провайдер Nest, как сервисы с урока 3. extends PrismaClient значит: он умеет всё, что умеет клиент Prisma, поэтому в нём есть this.product и this.category.\n\nonModuleInit Nest вызывает один раз при старте: в нём подключаемся к базе ($connect).\n\nPrismaModule с @Global() и exports отдаёт PrismaService всем модулям, imports в каждом писать не нужно. В сервисе товаров вместо массива теперь constructor(private readonly prisma: PrismaService).\n\nnpm run studio открывает таблицы базы в браузере.',
        id: 'service', focus: [[1, 2], [3, 3], [6, 14]], type: 'theory', tag: 'тема 2 из 5', section: 'Подключение', title: 'Prisma<em>Service</em>',
        lead: 'Одно подключение на всё приложение.', minutes: 3, file: 'prisma.service.ts',
        code: '@Injectable()\nexport class PrismaService extends PrismaClient implements OnModuleInit {\n  async onModuleInit() { await this.$connect(); }\n}\n\n@Global()\n@Module({ providers: [PrismaService], exports: [PrismaService] })\nexport class PrismaModule {}\n\n// products.service.ts: вместо массива\n@Injectable()\nexport class ProductsService {\n  constructor(private readonly prisma: PrismaService) {}\n}',
        items: [['extends PrismaClient', 'Сервис и есть клиент базы.', 'PrismaClient — клиент базы'], ['onModuleInit', 'Подключиться к базе при старте.', 'lifecycle hook — хук запуска'], ['@Global', 'Виден всем модулям без imports.', 'global module — общий модуль']],
        notes: 'Спросите: «кто создаст PrismaService?» Nest, один раз, как во второй разминке. PrismaModule подключают в imports AppModule один раз. Покажите Prisma Studio (npm run studio) после каждого шага практики.' },
      { self: 'Проверьте себя: что не так с этим сервисом?', type: 'quiz', vote: true, tag: 'проверка', section: 'Подключение', title: 'Что <em>не так</em>?', file: 'products.service.ts',
        lead: 'Сервис товаров.', minutes: 2,
        code: '@Injectable()\nexport class ProductsService {\n  private prisma = new PrismaClient();\n  findAll() { return this.prisma.product.findMany(); }\n}',
        question: 'Что не так с этим сервисом?',
        choices: ['Своё подключение вместо PrismaService', 'findMany не существует', 'Нужен async у findAll', 'Всё верно'], correct: 0,
        explain: 'Каждый такой сервис открывает своё подключение. Нужно получить PrismaService через конструктор. А Promise из findAll Nest дождётся сам.',
        notes: 'Голосование.' },
      { self: 'Проверьте себя до объяснения: в запросе забыли await. Что получится?', type: 'quiz', vote: true, tag: 'как думаете', section: 'Запросы',
        title: 'Забыли <em>await</em>', file: 'products.service.ts', lead: 'Запрос к базе без await.', minutes: 2,
        code: 'async count() {\n  const list = this.prisma.product.findMany();\n  return list.length;\n}', question: 'Что получится?',
        choices: ['Ошибка TypeScript: list это Promise', 'Число товаров', '0', 'Пустой массив'], correct: 0,
        explain: 'Все запросы Prisma асинхронные: без await в переменной Promise, а у Promise нет length. TypeScript подчеркнёт это сразу.',
        notes: 'Голосование до объяснения. Текст ошибки: «Property \'length\' does not exist on type \'PrismaPromise<…>\'». Promise и await были в JavaScript #22.' },
      { self: 'Раньше товары искали в массиве: this.products.filter(…). Теперь тот же вопрос задаём базе: findMany({ where }). where фильтрует (lte значит «меньше или равно»), orderBy сортирует ("asc" по возрастанию, "desc" по убыванию), skip и take дают страницу: пропустить 0, взять 10.\n\nfindUnique ищет одну запись по id или по полю с @unique. Нет такой записи: вернёт null.\n\ncreate добавляет запись из data, update меняет запись из where на data, delete удаляет. Все запросы асинхронные: перед каждым await.\n\nPrisma переводит каждый вызов в SQL, язык запросов к базе, и сама отправляет его в базу.',
        id: 'queries', focus: [[1, 6], [7, 8], [10, 12]], type: 'theory', tag: 'тема 3 из 5', section: 'Запросы', title: 'Запросы <em>к базе</em>',
        lead: 'Было filter, стало where.', minutes: 3, file: 'products.service.ts',
        code: '// было: this.products.filter((p) => p.categoryId === 1)\nconst cheap = await this.prisma.product.findMany({\n  where: { categoryId: 1, price: { lte: 100 } },\n  orderBy: { price: "asc" },\n  skip: 0, take: 10,          // первые 10\n});\nconst one = await this.prisma.product.findUnique({ where: { id } });\n// нет такого id: null\n\nawait this.prisma.product.create({ data: dto });\nawait this.prisma.product.update({ where: { id }, data: { price: 70 } });\nawait this.prisma.product.delete({ where: { id } });',
        items: [['where', 'Фильтр в базе, `lte`: не больше.', 'filter — фильтр'], ['findUnique', 'Нет записи: `null`, не ошибка.', 'null — пусто'], ['data и where', 'Что записать и какую запись.', 'CRUD — создать, читать, менять, удалять']],
        notes: 'Сравните с массивом: filter, sort, slice стали where, orderBy, skip и take. Разница: база отдаёт серверу только нужные строки, а не всю таблицу. dto это DTO из урока о валидации. Если останется время, слайд «Таблицы и запросы» покажет SQL каждого вызова.' },
      { optional: true, self: 'Пройдите по шагам: схема становится таблицами, create добавляет строку, повтор slug база не пускает, where и include работают прямо в базе, а после перезапуска данные на месте. Справа видно, какой SQL ушёл в базу.', type: 'orm', tag: 'таблицы', section: 'Запросы', title: 'Таблицы и <em>запросы</em>', lead: 'Нажимайте «Следующий шаг»: что делает каждый вызов Prisma.', minutes: 2, steps: Q.length, notes: 'Показ, если осталось время. Главное: каждый вызов Prisma становится SQL, а ошибки базы приходят с кодами.' },
      { self: 'Попробуйте сами: товары не дороже 100, сначала дешёвые.', type: 'try', tag: 'пропуски', section: 'Запросы', title: 'Найдите <em>товары</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// список товаров:\n//   цена не больше 100\n//   сначала дешёвые']], file: 'products.service.ts',
        task: 'Что вписать вместо каждого ___?',
        how: 'return await this.prisma.product.___({\n  where: { price: { ___: 100 } },\n  orderBy: { price: "___" },\n});',
        answer: 'return await this.prisma.product.findMany({\n  where: { price: { lte: 100 } },\n  orderBy: { price: "asc" },\n});',
        lines: [['findMany', 'список записей.'], ['lte: 100', 'меньше или равно 100.'], ['"asc"', 'по возрастанию цены, а "desc" по убыванию.']],
        notes: 'Доп. вопрос: «а только первые 5?» take: 5.' },
      { self: 'Проверьте себя до объяснения: товар загрузили через findUnique. Будет ли в ответе его категория?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'Связи', title: 'Где <em>категория</em>?', file: 'products.service.ts', lead: 'Товар без include.', minutes: 2,
        code: 'const product = await this.prisma.product.findUnique({\n  where: { id: 1 },\n});\n// { id: 1, title: "Чай", categoryId: 1, … }\n// а product.category?',
        question: 'Будет ли в ответе категория?', choices: ['Нет: связь не загружена', 'Да, вся категория', 'Только её название', 'Ошибка базы'], correct: 0,
        explain: 'Без include Prisma возвращает только поля самой записи: categoryId есть, а самой категории нет.', notes: 'Голосование до объяснения.' },
      { self: 'Раньше категорию товара искали руками: this.categories.find((c) => c.id === p.categoryId). Теперь include: { category: true } просит Prisma приложить категорию к товару, и она придёт в поле category.\n\nБез include связанные записи не загружаются: в ответе есть categoryId, а самой категории нет.\n\n_count считает связанные записи прямо в базе: сколько товаров в каждой категории. Сами товары на сервер не едут.',
        id: 'relations', focus: [[2, 5], [6, 6], [8, 12]], type: 'theory', tag: 'тема 4 из 5', section: 'Связи', title: 'include и <em>_count</em>',
        lead: 'Связанные записи одним вызовом.', minutes: 3, file: 'products.service.ts',
        code: '// товар вместе с его категорией\nconst product = await this.prisma.product.findUnique({\n  where: { id: 1 },\n  include: { category: true },\n});\n// { id: 1, title: "Чай", …, category: { name: "Напитки", … } }\n\n// категории и сколько в каждой товаров\nconst cats = await this.prisma.category.findMany({\n  include: { _count: { select: { products: true } } },\n});\n// [{ name: "Напитки", _count: { products: 2 } }, …]',
        items: [['include', 'Приложить связанную запись.', 'include — приложить'], ['Ответ', 'Категория пришла в поле `category`.', 'relation — связь'], ['_count', 'Посчитать связанные, не загружая.', '_count — количество']],
        notes: 'Спросите: «как мы искали категорию товара, когда всё лежало в массивах?» (find по categoryId). Prisma делает два SELECT, но для нас это один вызов. Внутри include можно сортировать: include: { reviews: { orderBy: { id: "asc" } } }. "desc" вместо "asc" перевернёт порядок. Это понадобится в домашнем задании.' },
      { self: 'Проверьте себя: нужны категории и число товаров в каждой. Что подставить вместо ???', type: 'quiz', vote: true, tag: 'проверка', section: 'Связи',
        title: 'Сколько <em>товаров</em>?', file: 'categories.service.ts', lead: 'Категории и число товаров.', minutes: 2,
        code: 'prisma.category.findMany({\n  include: { ??? },\n});\n// нужно: «Напитки (2)», «Снеки (1)»', question: 'Что подставить вместо ???',
        choices: ['_count: { select: { products: true } }', 'products: true', 'count: true', 'products: { length: true }'], correct: 0,
        explain: '_count считает в базе. products: true загрузит все товары целиком, а нужно только число.', notes: 'Голосование.' },
      { self: 'Проверьте себя до объяснения: update для товара, которого нет. Что сделает Prisma?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'Коды ошибок', title: 'Товара <em>нет</em>', file: 'products.service.ts', lead: 'update для id 999.', minutes: 2,
        code: 'await this.prisma.product.update({\n  where: { id: 999 },     // такого нет\n  data: { price: 0 },\n});', question: 'Что сделает Prisma?',
        choices: ['Бросит ошибку P2025', 'Вернёт null', 'Создаст товар 999', 'Ничего, ответ 200'], correct: 0,
        explain: 'update и delete бросают ошибку с кодом P2025, если записи нет. Её переводят в 404.', notes: 'Голосование до объяснения.' },
      { self: 'Раньше повтор проверяли сами: if (this.categories.some(…)) throw new ConflictException(…). Теперь повтор ловит база и бросает ошибку с кодом. Мы ловим её в catch и отвечаем клиенту понятным HTTP-кодом. В примере update категории: он может получить и повтор slug, и id, которого нет.\n\nP2002: нарушен @unique, отвечаем 409. P2003: ссылка на запись, которой нет (категория 9), отвечаем 404. P2025: update или delete не нашли запись, отвечаем 404.\n\nВнутри try нужен return await: без await функция выходит из try раньше, чем база ответит, и ошибка проходит мимо catch.\n\nОстальные ошибки бросаем дальше (throw e): клиент получит 500.',
        id: 'errors', focus: [[4, 4], [7, 8], [9, 10]], type: 'theory', tag: 'тема 5 из 5', section: 'Коды ошибок', title: 'Коды <em>ошибок</em>',
        lead: 'База бросает ошибку с кодом, мы отвечаем HTTP-кодом.', minutes: 3, file: 'categories.service.ts',
        code: 'import { Prisma } from "@prisma/client";\n\ntry {\n  return await this.prisma.category.update({ where: { id }, data });\n} catch (e) {\n  if (e instanceof Prisma.PrismaClientKnownRequestError) {\n    if (e.code === "P2002")\n      throw new ConflictException("Slug занят");     // 409\n    if (e.code === "P2025")\n      throw new NotFoundException("Нет записи");     // 404\n  }\n  throw e;   // остальное: 500\n}',
        items: [['return await', 'Без await ошибка пройдёт мимо catch.', 'await — дождаться'], ['P2002', 'Повтор @unique: 409.', 'unique — уникальность'], ['P2025', 'update не нашёл запись: 404.', 'not found — нет записи']],
        notes: 'Спросите: «как мы отвечали 409 на повтор, когда данные были в массиве?» (some и throw). Prisma.PrismaClientKnownRequestError это класс известных ошибок Prisma: у них есть code. Сообщения Prisma подробные: читайте их вместе с группой.' },
      { self: 'Проверьте себя: повторный slug, а клиент получил 500 вместо 409. Почему?', type: 'quiz', vote: true, tag: 'проверка', section: 'Коды ошибок',
        title: 'Почему <em>500</em>?', file: 'categories.service.ts', lead: 'Повторный slug.', minutes: 2,
        code: 'try {\n  return this.prisma.category.create({ data });\n} catch (e) {\n  if (e instanceof Prisma.PrismaClientKnownRequestError\n      && e.code === "P2002")\n    throw new ConflictException("Slug занят");\n  throw e;\n}',
        question: 'Почему ответ 500, а не 409?',
        choices: ['Нет await: ошибка случилась уже после try', 'P2002 не тот код для повтора slug', 'Нужен @unique ещё и в DTO', 'ConflictException нет в NestJS'], correct: 0,
        explain: 'return без await отдаёт Promise наружу: его ошибка не попадает в этот catch. Нужно return await.', notes: 'Голосование.' },
      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Ошибки первого дня с Prisma.', minutes: 3,
        notes: 'Сообщения Prisma подробные: читаем их вместе.' },
      { type: 'type', project: 'Плейлист вечеринки', tag: 'проект урока', section: 'Практика', title: 'Проект <em>«Плейлист вечеринки»</em>', lead: 'Гости заказывают песни, а база следит, чтобы ни одна не повторилась.', minutes: 12, self: 'Нажмите «Собрать проект»: код печатают поверх бледного образца, а ответы сервера видны рядом после каждого шага. Ответы записаны с настоящего запуска. В конце проект можно скачать, вписать имена друзей и заказывать песни с пульта диджея на http://localhost:3000.', notes: 'Каждый печатает в своём темпе. На слайде видно, сколько собрал каждый. Ждать всех не нужно: не успели, продолжат дома с того же места. После второго шага спросите: «почему повтор песни дал 500, хотя проверку мы не писали?» Отказала сама база: у title стоит @unique, причину видно в терминале сервера. После четвёртого: «что было бы в ответе без include?» Только guestId, без имени.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале один раз: npm install. Потом сделайте шаг 1, модели в schema.prisma: пока их нет, остальные команды остановятся с ошибкой. После шага 1: npm run db и npm start, а во втором терминале npm run check:api.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>склад в базе</em>',
        lead: 'Схема, PrismaService, create с P2002, where, include, _count, перезапуск.', minutes: 23, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nДальше самостоятельная работа. Домашнее задание ждёт в кабинете.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: библиотека в базе. Авторы и книги, уникальная пара, коды P2002, P2003 и P2025, нельзя удалить автора с книгами.\n\nПосле каждого шага проверяйте запросом. В конце npm run check:api.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>библиотека в базе</em>',
        lead: 'Авторы и книги, @@unique, P2002 · P2003 · P2025, нельзя удалить автора с книгами.', minutes: 10,
        notes: 'Для тех, кто сделал практику урока раньше. Подглядывать в склад можно. Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'Promise вместо данных', file: 'products.service.ts', problem: 'Хотели количество товаров, а TypeScript подчеркнул length.', ask: 'Что вернул findMany без await?', bad: 'const list = this.prisma.product.findMany();\nreturn list.length;\n// Property \'length\' does not exist\n// on type \'PrismaPromise<…>\'', good: 'const list = await this.prisma.product.findMany();\nreturn list.length;', why: 'Все запросы Prisma асинхронные. Без await в переменной Promise, а не массив.' },
      { title: 'Property does not exist', file: 'products.service.ts', problem: 'Добавили поле color в схему, а TypeScript не даёт его записать.', ask: 'Что нужно сделать после изменения схемы?', bad: '// добавили поле в схему\nthis.prisma.product.update({\n  where: { id }, data: { color } })\n// Object literal may only specify known properties', good: '// в терминале, после изменения схемы:\nnpm run db', why: 'Клиент Prisma строится из схемы. Изменили схему: запустите npm run db, он обновит таблицы и клиент.' },
      { title: 'Нет поля category', file: 'products.service.ts', problem: 'Хотели название категории товара, а TypeScript пишет, что поля category нет.', ask: 'Загружаются ли связи сами?', bad: 'const p = await prisma.product.findUnique({\n  where: { id } });\np.category.name;  // Property \'category\' does not exist', good: 'await prisma.product.findUnique({\n  where: { id },\n  include: { category: true },\n});', why: 'Связи сами не загружаются, только через include.' },
      { title: '500 вместо 409', file: 'categories.service.ts', problem: 'Хотели ответить 409 на повтор, а сервер отвечает 500.', ask: 'Почему catch не поймал ошибку?', bad: 'try {\n  return this.prisma.category.create(…);\n} catch (e) { … P2002 … }', good: 'try {\n  return await this.prisma.category.create(…);\n} catch (e) { … }', why: 'Без await функция выходит из try раньше, чем база ответит: ошибка проходит мимо catch.' },
      { title: 'findUnique по обычному полю', file: 'categories.service.ts', problem: 'Хотели найти категорию по имени через findUnique, а TypeScript ругается.', ask: 'По каким полям работает findUnique?', bad: 'prisma.category.findUnique({\n  where: { name: "Напитки" } })\n// name нет среди уникальных полей', good: 'prisma.category.findFirst({\n  where: { name: "Напитки" } })', why: 'findUnique ищет только по @id или @unique. По другим полям: findFirst.' },
      { title: '200 вместо 404', file: 'products.service.ts', problem: 'Запросили товар 999, которого нет, а сервер ответил 200 с пустым телом.', ask: 'Что вернул findUnique, когда записи нет?', bad: 'findOne(id: number) {\n  return this.prisma.product.findUnique({\n    where: { id } });\n}\n// GET /products/999 → 200, пусто', good: 'const p = await this.prisma.product.findUnique({\n  where: { id } });\nif (!p) throw new NotFoundException("Нет товара");\nreturn p;', why: 'findUnique не бросает ошибку: нет записи, вернёт null. 404 бросаем сами.' },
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
      ['База', 'database', ['SQLite: `.env` → `file:./dev.db`.', '`npm run db` создаёт таблицы и клиент.', '`npm run studio` показывает таблицы.']],
      ['Nest', 'service', ['`PrismaService extends PrismaClient`.', '`@Global` PrismaModule.', 'В сервисе: `this.prisma.product…`.']],
      ['Запросы', 'queries', ['`findMany({ where, orderBy, skip, take })`.', '`orderBy`: `"asc"` по возрастанию, `"desc"` по убыванию.', '`findUnique` → null, `create`, `update`, `delete`.', '`count`, `aggregate`, `$transaction([…])`.']],
      ['Связи', 'relations', ['`include: { category: true }`.', '`_count: { select: { products: true } }`.', '`onDelete: Cascade` удаляет вместе.']],
      ['Ошибки', 'errors', ['P2002: повтор `@unique` → 409.', 'P2003: нет связанной записи → 404/409.', 'P2025: нет записи → 404.']],
    ],
    exceptions: [
      'Все запросы Prisma асинхронные: без await получите Promise.',
      'Внутри try пишите return await, иначе catch не поймает ошибку.',
      'Изменили схему: npm run db, иначе клиент старый.',
      'findUnique ищет только по @id или @unique, иначе findFirst.',
      'findUnique не нашёл: null, а update и delete бросают P2025.',
      'Связи без include не загружаются.',
      'Путь SQLite считается от папки prisma/: file:./dev.db.',
      'npm run check:api очищает базу: все записи из неё пропадут.',
      'Удалить родителя с детьми нельзя (P2003), если нет onDelete: Cascade.',
      'Данные в базе переживают перезапуск, массив в сервисе нет.',
    ],
  };
})();
