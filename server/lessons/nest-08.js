/* NestJS #8. Prisma в NestJS */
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
    track: 'nest', n: 8, title: 'Prisma в NestJS',
    methods: ['PrismaClient', 'PrismaService', 'OnModuleInit', 'findMany', 'findUnique', 'create', 'update', 'delete', 'count', 'aggregate', '$transaction', 'include', '_count', 'where', 'orderBy', 'skip', 'take', 'PrismaClientKnownRequestError'],
    materials: {
      joint: { title: 'Вместе: склад в базе', files: ['src/TASK.ts', 'prisma/schema.prisma', 'src/catalog/catalog.service.ts', 'src/catalog/catalog.module.ts', '.env', 'package.json'] },
      solo: { title: 'Самостоятельно: библиотека в базе', files: ['src/TASK.ts', 'prisma/schema.prisma', 'src/library/library.module.ts', 'src/prisma/prisma.service.ts', 'package.json'] },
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
      h1: 'Данные<br><span>в базе</span>',
      sub: 'Prisma: описываем модели в схеме — получаем таблицы SQLite и типизированный клиент. Данные больше не пропадают после перезапуска.',
      pills: ['schema.prisma', 'SQLite', 'PrismaService', 'findMany · create', 'include', 'P2002 · P2003'],
      console: [['model Product', 'таблица', 'element'], ['@unique', 'P2002 → 409', 'error'], ['include', 'со связью', 'element'], ['перезапуск', 'данные на месте', 'boolean']],
      input: 'prisma.product.findMany()',
      caption: 'prisma',
    },
    end: {
      h1: 'Схема — таблицы,<br><em>клиент — запросы.</em>',
      p: 'Модели в schema.prisma превращаются в таблицы и TypeScript-клиент. PrismaService — одно подключение на всё приложение. Запросы асинхронные, связи — через include, ошибки базы — по кодам.',
      tags: ['model · @id · @unique', 'npm run db', 'PrismaService', 'include · _count', 'P2002 → 409'],
      next: 'миграции, сиды и CRUD через Prisma.',
    },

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

    guess: {
      main: {
        prompt: 'что будет?', cols: 4,
        items: [['повтор @unique', 'P2002 → 409', 'error'], ['categoryId несуществующий', 'P2003', 'error'], ['update несуществующего', 'P2025', 'error'], ['findUnique не нашёл', 'null', 'boolean'],
          ['забыли await', 'Promise вместо данных', 'error'], ['include: { category: true }', 'товар + категория', 'element'], ['перезапуск сервера', 'данные на месте', 'boolean'], ['изменили схему без npm run db', 'старые таблицы', 'error']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 1, notes: 'NestJS #8. Всё, что мы делали с массивами в сервисах, переезжает в базу данных. План: 5 — разминка, 30 — теория и схема, 35 — вместе, 15 — сами, 5 — итог.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Где живут <em>данные</em>?', lead: 'Сервис с уроков 1–7.', minutes: 2,
        code: '@Injectable()\nexport class ProductsService {\n  private products: Product[] = [];\n  create(dto) { this.products.push(…); }\n}\n\n// создали 3 товара → Ctrl+C → npm start\n// GET /products → ?', question: 'Сколько товаров вернётся?', choices: ['3', '0', 'ошибка', 'undefined'], correct: 1,
        explain: 'Массив живёт в памяти процесса. Перезапуск — память чистая. Нужна база данных: она хранит данные на диске.', notes: 'Мост: сегодня то же API, но данные — в файле базы.' },
      { type: 'theory', tag: 'зачем', section: 'База', title: 'База и <em>ORM</em>', lead: 'Таблицы на диске + удобный способ с ними говорить.', minutes: 4,
        code: '-- база данных: таблицы, строки, колонки (SQL)\nSELECT * FROM "Product" WHERE "categoryId" = 1;\n\n// Prisma (ORM): тот же запрос — на TypeScript\nconst drinks = await this.prisma.product.findMany({\n  where: { categoryId: 1 },\n});\n// drinks: Product[] — с подсказками типов\n\n// SQLite — база в одном файле prisma/dev.db\n// PostgreSQL — то же, только на сервере (Neon, урок 16)',
        items: [['Таблица', 'Модель → таблица, поле → колонка, запись → строка.', 'table'], ['ORM', 'Пишем TypeScript — Prisma делает SQL.', 'ORM'], ['SQLite', 'Один файл, сервер не нужен. Для учёбы — идеально.', 'SQLite']],
        notes: 'SQL учить не обязательно, но полезно видеть, что Prisma отправляет в базу.' },
      { type: 'theory', tag: 'схема', section: 'База', title: 'schema.<em>prisma</em>', lead: 'Описываем модели — Prisma строит таблицы.', minutes: 5,
        code: 'datasource db {\n  provider = "sqlite"\n  url      = env("DATABASE_URL")     // .env: file:./dev.db\n}\n\nmodel Product {\n  id         Int      @id @default(autoincrement())\n  title      String\n  price      Int\n  stock      Int      @default(0)\n  createdAt  DateTime @default(now())\n  categoryId Int\n  category   Category @relation(fields: [categoryId], references: [id])\n}',
        items: [['Типы', 'Int, String, Boolean, DateTime. ? — может быть пустым.', 'scalar types'], ['@id @default', 'Первичный ключ и значение по умолчанию.', 'attributes'], ['@relation', 'categoryId — ссылка, category — сама запись.', 'relation']],
        notes: 'npm run db = prisma db push: сверяет схему с базой и генерирует клиент. Миграции — урок 9.' },
      { type: 'orm', tag: 'таблицы', section: 'База', title: 'Таблицы и <em>запросы</em>', lead: 'Нажимайте «Следующий шаг»: что делает каждый вызов Prisma.', minutes: 7, steps: Q.length, notes: 'Главное: каждый вызов — SQL. Ошибки базы приходят с кодами.' },
      { type: 'theory', tag: 'подключение', section: 'Nest', title: 'PrismaService', lead: 'Одно подключение на всё приложение — провайдер из урока 3.', minutes: 4,
        code: 'import { PrismaClient } from "@prisma/client";\n\n@Injectable()\nexport class PrismaService extends PrismaClient\n  implements OnModuleInit, OnModuleDestroy {\n  async onModuleInit() { await this.$connect(); }\n  async onModuleDestroy() { await this.$disconnect(); }\n}\n\n@Global()\n@Module({ providers: [PrismaService], exports: [PrismaService] })\nexport class PrismaModule {}\n\n// сервис: constructor(private readonly prisma: PrismaService) {}',
        items: [['extends PrismaClient', 'Сервис и есть клиент: this.prisma.product…', 'PrismaClient'], ['Хуки', 'Подключиться при старте, отключиться при выходе.', 'lifecycle hooks'], ['@Global', 'Подключение нужно всем модулям.', 'global module']],
        notes: 'npm run studio — Prisma Studio: таблицы в браузере. Покажите после каждого шага практики.' },
      { type: 'theory', tag: 'запросы', section: 'Nest', title: 'Основные <em>запросы</em>', lead: 'Все асинхронные — async и await.', minutes: 5,
        code: 'await prisma.product.findMany({\n  where: { categoryId: 1, price: { lte: 100 } },\n  orderBy: { price: "asc" },\n  skip: 0, take: 10,                 // страница\n});\nawait prisma.product.findUnique({ where: { id } });  // или null\nawait prisma.product.create({ data: { title, price, categoryId } });\nawait prisma.product.update({ where: { id }, data: { stock: 0 } });\nawait prisma.product.delete({ where: { id } });\nawait prisma.product.count({ where: { categoryId: 1 } });',
        items: [['where', 'Фильтр в базе: равно, lte, contains…', 'filter'], ['skip · take', 'Страница прямо в базе.', 'pagination'], ['findUnique', 'Нет записи — null, а не ошибка.', 'null']],
        notes: 'Без await в переменной окажется Promise — частая ошибка первого дня.' },
      { type: 'theory', tag: 'связи', section: 'Связи', title: 'include и <em>_count</em>', lead: 'Связанные записи — одним запросом.', minutes: 4,
        code: '// товар + его категория\nprisma.product.findUnique({\n  where: { id: 1 },\n  include: { category: true },\n});\n// { id: 1, title: "Чай", category: { id: 1, name: "Напитки" } }\n\n// категории + сколько в них товаров\nprisma.category.findMany({\n  include: { _count: { select: { products: true } } },\n});\n// [{ name: "Напитки", _count: { products: 2 } }, …]',
        items: [['include', 'Приложить связанную запись или список.', 'include'], ['_count', 'Посчитать связанные, не загружая их.', '_count'], ['orderBy внутри', 'include: { books: { orderBy: { year: "asc" } } }.', 'nested options']],
        notes: 'Без include связь не загружается — category будет undefined.' },
      { type: 'theory', tag: 'ошибки', section: 'Связи', title: 'Коды <em>ошибок</em>', lead: 'База отвечает кодами — переводим в HTTP.', minutes: 4,
        code: 'import { Prisma } from "@prisma/client";\n\ntry {\n  return await this.prisma.category.create({ data });\n} catch (e) {\n  if (e instanceof Prisma.PrismaClientKnownRequestError) {\n    if (e.code === "P2002") throw new ConflictException("Slug занят");\n    if (e.code === "P2003") throw new NotFoundException("Нет связи");\n    if (e.code === "P2025") throw new NotFoundException("Нет записи");\n  }\n  throw e;   // остальное — 500\n}',
        items: [['P2002', 'Нарушен @unique → 409.', 'unique'], ['P2003', 'Нет связанной записи → 404 или 409.', 'foreign key'], ['P2025', 'update/delete не нашли запись → 404.', 'not found']],
        notes: 'return await внутри try обязателен — иначе ошибка выскочит уже после catch.' },
      { type: 'quiz', tag: 'проверка', section: 'Связи', title: 'Почему <em>500</em>?', lead: 'Повторный slug.', minutes: 2,
        code: 'try {\n  return this.prisma.category.create({ data });\n} catch (e) {\n  if (e.code === "P2002")\n    throw new ConflictException("Slug занят");\n  throw e;\n}', question: 'Почему ответ 500, а не 409?', choices: ['Нет await — ошибка случилась уже после try', 'P2002 — не тот код', 'Нужен @unique в DTO', 'ConflictException не существует'], correct: 0,
        explain: 'return без await отдаёт Promise наружу — его ошибка не попадает в этот catch. Нужно return await.', notes: '' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Что <em>будет</em>?', lead: 'Ученик отвечает — кликните по карточке.', minutes: 4, notes: 'Главные: P2002/P2003/P2025, забытый await, схема без npm run db.' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Ошибки первого дня с Prisma.', minutes: 4, notes: 'Сообщения Prisma подробные — читаем их вместе.' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>склад в базе</em>', lead: 'Схема, PrismaService, create с P2002, where, include, _count, перезапуск.', minutes: 35, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>библиотека в базе</em>', lead: 'Авторы и книги, @@unique, P2002 · P2003 · P2025, нельзя удалить автора с книгами.', minutes: 15, notes: 'Подглядывать в склад можно.' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: схема базы проекта.' },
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
