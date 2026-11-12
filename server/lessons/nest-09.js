/* NestJS #9. Миграции, сиды и CRUD через Prisma */
(() => {
  const SQL1 = '-- prisma/migrations/…_init/migration.sql\nCREATE TABLE "Category" (\n  "id" INTEGER PRIMARY KEY AUTOINCREMENT,\n  "name" TEXT NOT NULL,\n  "slug" TEXT NOT NULL\n);\nCREATE TABLE "Product" (\n  "id" INTEGER PRIMARY KEY AUTOINCREMENT,\n  "title" TEXT NOT NULL,\n  "price" INTEGER NOT NULL,\n  "categoryId" INTEGER NOT NULL,\n  FOREIGN KEY ("categoryId") REFERENCES "Category" ("id")\n);\nCREATE UNIQUE INDEX "Category_slug_key"\n  ON "Category"("slug");';
  const SQL2 = '-- prisma/migrations/…_product_details/migration.sql\n-- SQLite не умеет менять колонки — Prisma\n-- пересобирает таблицу и переносит данные\nCREATE TABLE "new_Product" (\n  "id" INTEGER PRIMARY KEY AUTOINCREMENT,\n  "title" TEXT NOT NULL,\n  "description" TEXT,\n  "price" INTEGER NOT NULL,\n  "isActive" BOOLEAN NOT NULL DEFAULT true,\n  "categoryId" INTEGER NOT NULL\n);\nINSERT INTO "new_Product" ("id","title","price","categoryId")\n  SELECT "id","title","price","categoryId" FROM "Product";\nDROP TABLE "Product";\nALTER TABLE "new_Product" RENAME TO "Product";';
  const SEED = '// src/seed.ts — запускается после reset или npm run seed\nfor (const c of categories) {\n  await prisma.category.upsert({\n    where: { slug: c.slug },   // есть такой slug?\n    update: { name: c.name },  // да — обновить\n    create: c,                 // нет — создать\n  });\n}\n// товары — так же, по id\n\n// package.json\n"prisma": { "seed": "node dist/seed.js" }';
  const CMD = '# у себя, когда меняете схему\nnpm run db:migrate -- --name product_details\n#  = prisma migrate dev: новая миграция + применить\n\n# товарищ сделал git pull\nnpm start\n#  = prisma migrate deploy: применить новые миграции\n\n# начать с чистой базы (только у себя!)\nnpm run db:reset\n#  = prisma migrate reset: удалить всё, все миграции, сид\n\n# сервер в интернете\nprisma migrate deploy      # ✓\nprisma migrate reset       # ✗ сотрёт данные клиентов';
  const C1 = ['id', 'title', 'price', 'categoryId'], C2 = ['id', 'title', 'description', 'price', 'isActive', 'categoryId'];
  // mig — миграции: [имя, состояние] (ok — применена, new — только что, wait — ждёт), cols — колонки Product, fresh — новые колонки
  const M = [
    { code: SQL1, line: [2, 7, 14], mig: [['init', 'new']], cols: C1, rows: '0 категорий, 0 товаров', cmd: 'npm run db:migrate -- --name init', say: 'migrate dev сравнил схему с базой и записал разницу в SQL-файл. Файл — в папке prisma/migrations, его коммитят в git.', term: 'migration' },
    { code: SEED, line: [3, 4, 5, 6], mig: [['init', 'ok']], cols: C1, rows: '3 категории, 6 товаров', cmd: 'npm run seed', say: 'Сид заполнил пустую базу данными для разработки. Каждый в команде получит одинаковые данные.', term: 'seed' },
    { code: SEED, line: [4, 5, 6], mig: [['init', 'ok']], cols: C1, rows: '3 категории, 6 товаров — дублей нет', cmd: 'npm run seed  (ещё раз)', say: 'upsert: есть запись — обновить, нет — создать. Сид можно запускать сколько угодно раз.', term: 'upsert · idempotent' },
    { code: SQL2, line: [4, 7, 9, 13, 14], mig: [['init', 'ok'], ['product_details', 'new']], cols: C2, fresh: ['description', 'isActive'], rows: '6 товаров на месте, description = null', cmd: 'npm run db:migrate -- --name product_details', say: 'Добавили два поля в схему — вторая миграция. Старые строки сохранились: description пустое, isActive = true.', term: 'schema change' },
    { code: CMD, line: [5, 6, 7], mig: [['init', 'ok'], ['product_details', 'new']], cols: C2, rows: 'у товарища: те же таблицы', cmd: 'git pull → npm start (migrate deploy)', say: 'Товарищ получил новую миграцию через git. migrate deploy применил только её — init у него уже была.', term: 'migrate deploy' },
    { code: CMD, line: [9, 10, 11], mig: [['init', 'ok'], ['product_details', 'ok']], cols: C2, rows: 'база с нуля: 3 категории, 6 товаров', cmd: 'npm run db:reset', say: 'reset удаляет базу, применяет все миграции по порядку и запускает сид. Удобно, когда данные испорчены.', term: 'migrate reset' },
    { code: CMD, line: [13, 14, 15], mig: [['init', 'ok'], ['product_details', 'ok']], cols: C2, rows: 'данные клиентов — бесценны', err: true, cmd: 'сервер в интернете', say: 'В проде — только migrate deploy. reset и db push там стирают или ломают данные.', term: 'production' },
  ];

  window.LESSON = {
    track: 'nest', n: 9, title: 'Миграции, сиды и CRUD через Prisma',
    methods: ['migrate dev', 'migrate deploy', 'migrate reset', 'upsert', 'createMany', 'updateMany', 'deleteMany', 'findFirst', 'select', 'contains', '$transaction', 'PartialType', 'ParseArrayPipe'],
    materials: {
      joint: { title: 'Вместе: каталог — миграции и сид', files: ['src/TASK.ts', 'prisma/schema.prisma', 'src/seed.ts', 'src/catalog/catalog.service.ts', 'package.json'] },
      solo: { title: 'Самостоятельно: задачи — миграции и сид', files: ['src/TASK.ts', 'prisma/schema.prisma', 'src/seed.ts', 'src/tasks/tasks.module.ts', 'package.json'] },
      homework: { title: 'Домашнее задание: каталог в базе', files: ['src/TASK.ts', 'prisma/schema.prisma', 'src/seed.ts', 'src/movies/movies.module.ts', 'package.json'] },
    },
    platform: {
      homework: `«Каталог в базе»

«Кинотека» на миграциях: первая миграция и сид (upsert), вторая миграция с описанием и датой удаления, список страницами с фильтром, сортировкой и числом отзывов, создание и изменение через DTO, корзина (мягкое удаление и восстановление), повторный сид без дублей.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Первая миграция: npm run db:migrate -- --name init (это шаг 1).
4. Проверка: npm run check:api (пересоздаёт базу) — сравните строки с «Проверка:» в src/TASK.ts.
5. Проверка типов: npm run check — 0 ошибок.

Что нужно сделать (6 шагов):
• миграция init и сид;
• миграция movie_details;
• список: страницы, жанр, сортировка, select и _count;
• DTO для POST и PATCH;
• корзина: DELETE, trash, restore;
• повторный сид без дублей.

В конце TASK.ts письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'История<br><span>базы</span>',
      sub: 'Миграции — изменения схемы в SQL-файлах, которые одинаково применяются у всей команды. Сид — данные для разработки. И полный CRUD на Prisma.',
      pills: ['migrate dev', 'migrate deploy', 'seed · upsert', 'createMany', 'select', 'мягкое удаление'],
      console: [['migrate dev', 'новый SQL', 'string'], ['upsert', 'без дублей', 'boolean'], ['deleteMany', '{ count }', 'number'], ['reset в проде', 'нельзя', 'error']],
      input: 'npm run db:migrate',
      caption: 'prisma',
    },
    end: {
      h1: 'Миграции — в git,<br><em>сид — повторяем.</em>',
      p: 'Каждое изменение схемы — миграция в папке prisma/migrations. Сид на upsert можно запускать сколько угодно. CRUD — DTO на входе, Prisma внутри, коды ошибок наружу.',
      tags: ['migrate dev --name', 'migrate deploy', 'upsert', 'select · contains', 'deletedAt'],
      next: 'рефакторинг API на базу данных и транзакции.',
    },

    views: {
      // История базы: миграции, колонки и данные
      migr(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, M.length - 1)), t = M[i];
        const migs = t.mig.map(([n, c]) => '<span class="mg-item ' + c + '">' + (c === 'ok' ? '✓ ' : c === 'new' ? '+ ' : '… ') + h.esc(n) + '</span>').join('<i>→</i>');
        const cols = t.cols.map((c) => '<span class="' + ((t.fresh || []).includes(c) ? 'fresh' : '') + '">' + h.esc(c) + '</span>').join('');
        return '<div class="pair ns-pair"><div class="pane left"><div class="pane-heading"><span>migration.sql · seed.ts · терминал</span><span>ШАГ ' + (i + 1) + ' / ' + M.length + '</span></div>' + h.codeWindow(t.code, { active: t.line, caption: 'prisma' }) + h.stepButtons(i, M.length) + '</div>'
          + '<div class="pane right"><div class="cr-req"><span class="caps">команда</span><b>' + h.esc(t.cmd) + '</b></div>'
          + '<div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>'
          + '<div class="mg-box"><span class="caps">prisma/migrations</span><div class="ns-flow mg-flow">' + migs + '</div></div>'
          + '<div class="mg-box"><span class="caps">колонки Product</span><div class="mg-cols">' + cols + '</div></div>'
          + '<div class="ns-res' + (t.err ? ' err' : '') + '"><span class="caps">данные</span><b>' + h.esc(t.rows) + '</b></div></div></div>';
      },
    },

    guess: {
      main: {
        prompt: 'что будет?', cols: 4,
        items: [['сид с create — дважды', 'дубли / P2002', 'error'], ['сид с upsert — дважды', 'без дублей', 'boolean'], ['migrate reset', 'база с нуля + сид', 'element'], ['поле без ? в новой миграции', 'старые строки мешают', 'error'],
          ['deleteMany без совпадений', '{ count: 0 }', 'number'], ['update несуществующего', 'P2025 → 404', 'error'], ['select: { id, title }', 'только эти поля', 'element'], ['migrate reset в проде', 'данные стёрты', 'error']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 1, notes: 'NestJS #9. На уроке 8 меняли схему через db push — для черновика годится. Сегодня — как это делают в командах: миграции и сид. План: 5 — разминка, 30 — теория и схема, 35 — вместе, 15 — сами, 5 — итог.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'db push <em>в команде</em>', lead: 'Урок 8.', minutes: 2,
        code: '// Айпери добавила в схему поле description\n// и сделала npm run db (db push) у себя\n\n// Бекзат сделал git pull и запустил сервер\n// GET /products/1 → ?', question: 'Что увидит Бекзат?', choices: ['Ошибку: в его базе нет колонки description', 'Всё работает', 'Пустой список', 'Данные Айпери'], correct: 0,
        explain: 'db push меняет только ТВОЮ базу и не оставляет следа. Миграции записывают изменение в файл — его получит вся команда.', notes: 'Это и есть мотивация урока.' },
      { type: 'theory', tag: 'миграции', section: 'Миграции', title: 'Миграция — <em>шаг истории</em>', lead: 'Изменение схемы → SQL-файл → git → у всех одинаково.', minutes: 5,
        code: '# изменили schema.prisma\nnpm run db:migrate -- --name product_details\n\nprisma/migrations/\n  20261029_init/migration.sql\n  20261030_product_details/migration.sql   ← новая\n  migration_lock.toml\n\n# в базе — таблица _prisma_migrations:\n# какие миграции уже применены',
        items: [['migrate dev', 'Сравнить схему с базой, записать SQL, применить.', 'migrate dev'], ['--name', 'Короткое имя: что изменили.', 'migration name'], ['В git', 'Папку migrations коммитят вместе с кодом.', 'version control']],
        notes: 'Откройте migration.sql вместе — это обычный SQL, его можно читать.' },
      { type: 'migr', tag: 'история', section: 'Миграции', title: 'История <em>базы</em>', lead: 'Нажимайте «Следующий шаг»: миграции, сид и команда.', minutes: 7, steps: M.length, notes: 'Главное: dev — у себя, deploy — у всех и на сервере, reset — только у себя.' },
      { type: 'theory', tag: 'команды', section: 'Миграции', title: 'Четыре <em>команды</em>', lead: 'Какая — где.', minutes: 3,
        code: 'prisma migrate dev     # у себя: новая миграция из изменений\nprisma migrate deploy  # везде: применить ещё не применённые\nprisma migrate reset   # у себя: с нуля + сид\nprisma migrate status  # что применено, что нет\n\n// наши npm-скрипты\n"db:migrate": "prisma migrate dev"\n"db:reset":   "tsc && prisma migrate reset --force"\n"start":      "prisma migrate deploy && tsc && node dist/main.js"',
        items: [['dev', 'Пишет новые миграции. Только у разработчика.', 'development'], ['deploy', 'Только применяет. На сервере и у товарищей.', 'deployment'], ['reset', 'Стирает всё. Никогда на сервере.', 'danger']],
        notes: 'Хостинги (урок 16) запускают migrate deploy перед стартом.' },
      { type: 'theory', tag: 'сид', section: 'Данные', title: 'Сид на <em>upsert</em>', lead: 'Одинаковые данные у всей команды.', minutes: 4,
        code: 'export async function seed(prisma: PrismaClient) {\n  await prisma.category.upsert({\n    where: { slug: "drinks" },\n    update: { name: "Напитки" },\n    create: { name: "Напитки", slug: "drinks" },\n  });\n}\n\nif (require.main === module) {        // node dist/seed.js\n  const prisma = new PrismaClient();\n  seed(prisma).finally(() => prisma.$disconnect());\n}\n// package.json: "prisma": { "seed": "node dist/seed.js" }',
        items: [['upsert', 'Есть — обновить, нет — создать.', 'upsert'], ['Повторяемый', 'Запуск дважды — тот же результат.', 'idempotent'], ['Автоматически', 'migrate reset сам запускает сид.', 'prisma.seed']],
        notes: 'where в upsert — только по @id или @unique, как у findUnique.' },
      { type: 'theory', tag: 'CRUD', section: 'Данные', title: 'CRUD: <em>DTO + Prisma</em>', lead: 'Проверка формы — DTO, работа с базой — сервис.', minutes: 4,
        code: 'create(dto: CreateProductDto) {\n  return this.prisma.product.create({ data: dto });\n}\nasync update(id: number, dto: UpdateProductDto) {\n  try {\n    return await this.prisma.product.update({ where: { id }, data: dto });\n  } catch (e) { /* P2025 → 404 */ }\n}\nlist(q) {\n  return this.prisma.product.findMany({\n    where: { title: { contains: q.q } },\n    select: { id: true, title: true, price: true },  // только нужное\n  });\n}',
        items: [['data: dto', 'DTO с whitelist — в базу не попадёт лишнее.', 'DTO → data'], ['select', 'Отдать только нужные поля.', 'select'], ['contains', 'Поиск по части строки.', 'contains']],
        notes: 'В SQLite contains по русским буквам различает регистр. В PostgreSQL есть mode: "insensitive".' },
      { type: 'theory', tag: 'много сразу', section: 'Данные', title: 'Много <em>сразу</em>', lead: 'Один запрос вместо цикла.', minutes: 3,
        code: 'await prisma.product.createMany({ data: [p1, p2, p3] });\n// { count: 3 }\n\nawait prisma.task.updateMany({\n  where: { done: false },\n  data: { done: true },\n});   // { count: 2 }\n\nawait prisma.task.deleteMany({ where: { done: true } });\n// { count: 5 } — или { count: 0 }, ошибки нет',
        items: [['…Many', 'Возвращает { count }, а не записи.', 'batch'], ['Без P2025', 'Ничего не нашли — count: 0.', 'no error'], ['ParseArrayPipe', 'Проверить массив DTO в теле.', 'array validation']],
        notes: 'deleteMany без where удалит ВСЁ — осторожно.' },
      { type: 'theory', tag: 'мягкое удаление', section: 'Данные', title: 'Мягкое <em>удаление</em>', lead: 'Запись остаётся — её просто не показывают.', minutes: 3,
        code: '// схема\ndeletedAt DateTime?\n\n// удалить\nprisma.movie.update({ where: { id }, data: { deletedAt: new Date() } });\n\n// везде, где читаем\nprisma.movie.findMany({ where: { deletedAt: null } });\nprisma.movie.findFirst({ where: { id, deletedAt: null } });\n\n// корзина и восстановление\nprisma.movie.findMany({ where: { deletedAt: { not: null } } });\nprisma.movie.update({ where: { id }, data: { deletedAt: null } });',
        items: [['deletedAt', 'Когда удалили. null — живой.', 'soft delete'], ['Фильтр везде', 'Забыли where — «удалённое» вернулось.', 'filter'], ['Связи целы', 'Старые заказы и отзывы не ломаются.', 'history']],
        notes: 'findUnique не умеет условия по не-уникальным полям — для «живого» используйте findFirst.' },
      { type: 'quiz', tag: 'проверка', section: 'Данные', title: 'Где <em>запускать</em>?', lead: 'Сервер в интернете, в базе заказы клиентов.', minutes: 2,
        code: '// добавили миграцию add_delivery\n// выкладываем новую версию на сервер', question: 'Какую команду запустить на сервере?', choices: ['prisma migrate deploy', 'prisma migrate reset', 'prisma db push --force-reset', 'prisma migrate dev'], correct: 0,
        explain: 'deploy только применяет новые миграции. reset и force-reset сотрут данные, dev — для разработки.', notes: '' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Что <em>будет</em>?', lead: 'Ученик отвечает — кликните по карточке.', minutes: 4, notes: 'Главные: create в сиде, reset в проде, deleteMany без where.' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Ошибки миграций и сида.', minutes: 4, notes: 'Сообщения Prisma подсказывают команду — читаем их.' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>каталог — миграции и сид</em>', lead: 'Две миграции, сид на upsert, DTO, мягкое удаление, select, createMany.', minutes: 35, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>задачи</em>', lead: 'Свои миграции, сид, приоритет, DTO, updateMany и deleteMany.', minutes: 15, notes: 'Подглядывать в каталог можно.' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: каталог в базе.' },
    ],

    bugs: [
      { title: 'Дубли после сида', problem: 'Запустили сид второй раз — ошибка P2002, дубли.', ask: 'Как сделать сид повторяемым?', bad: 'await prisma.category.create({\n  data: { name: "Напитки", slug: "drinks" },\n});\n// второй запуск — P2002', good: 'await prisma.category.upsert({\n  where: { slug: "drinks" },\n  update: {}, create: { … },\n});', why: 'Сид запускают много раз. upsert делает его повторяемым.' },
      { title: 'Обязательное поле в старых данных', problem: 'Добавили обязательное поле description — а миграция падает на старых данных.', ask: 'Что будет у старых строк в новой колонке?', bad: 'description String   // без ?\n// migrate dev: Added the required column\n// without a default value', good: 'description String?\n// или String @default("")', why: 'У старых строк значения нет. Поле должно быть необязательным или со значением по умолчанию.' },
      { title: 'Забыли закоммитить миграцию', problem: 'У вас всё работает, а у товарища в базе нет новой колонки.', ask: 'Что забыли закоммитить?', bad: 'git add src/ prisma/schema.prisma\n# у товарища: колонки нет', good: 'git add src/ prisma/\n# схема + папка migrations', why: 'Миграции — часть кода. Без них у команды разные базы.' },
      { title: '«Удалённое» вернулось', problem: 'Мягко удалили задачу, а она снова в списке.', ask: 'Чего не хватает в запросах чтения?', bad: 'findMany({ orderBy: { id: "asc" } })\n// после мягкого удаления', good: 'findMany({ where: { deletedAt: null },\n  orderBy: { id: "asc" } })', why: 'Мягкое удаление требует фильтра во ВСЕХ запросах чтения.' },
      { title: 'Удалили всё', problem: 'Хотели удалить только готовые задачи, а удалились все.', ask: 'Чего не хватает deleteMany?', bad: 'await prisma.task.deleteMany();\n// хотели только готовые', good: 'await prisma.task.deleteMany({\n  where: { done: true },\n});', why: '…Many без where — по всей таблице.' },
      { title: 'Правили старую миграцию', problem: 'Поправили старую миграцию — и migrate dev пишет «modified after it was applied».', ask: 'Как правильно менять схему?', bad: '// поменяли migration.sql в …_init\n// migrate dev: The migration was modified\n// after it was applied', good: '// старые миграции не трогаем —\n// новое изменение = новая миграция', why: 'Применённая миграция уже у всех. Меняем схему — пишем следующую.' },
    ],

    practice: {
      joint: {
        title: 'Каталог: миграции и сид', files: 'src/TASK.ts',
        tasks: [
          ['Миграция', 'init', 'НОВОЕ'],
          ['Сид', 'upsert', 'НОВОЕ'],
          ['Миграция 2', 'description · isActive', 'SQL'],
          ['DTO', 'create · update', 'P2003 · P2025'],
          ['Удалить', 'isActive = false', 'мягко'],
          ['Список', 'select · contains', 'страницы'],
          ['Много', 'createMany', 'count'],
          ['Сид ещё раз', 'без дублей', 'проверка'],
        ],
      },
      solo: {
        title: 'Задачи: миграции и сид', files: 'src/TASK.ts',
        tasks: [
          ['Миграция', 'init', 'Task'],
          ['Сид', 'upsert', '4 задачи'],
          ['Миграция 2', 'priority · dueDate', 'SQL'],
          ['Фильтр', '@Transform', 'done'],
          ['DTO', 'create · update', 'P2025'],
          ['Удалить готовые', 'deleteMany', 'count'],
          ['Завершить все', 'updateMany', 'count'],
          ['Итог', 'check:api', '11 строк'],
        ],
      },
    },

    glossary: [
      ['Миграция', 'migration', '«миграция»', 'migration.sql'],
      ['Применить миграции', 'deploy', '«деплой»', 'migrate deploy'],
      ['Сбросить базу', 'reset', '«ресет»', 'migrate reset'],
      ['Начальные данные', 'seed', '«сид»', 'seed.ts'],
      ['Создать или обновить', 'upsert', '«апсёрт»', 'prisma.x.upsert'],
      ['Повторяемый', 'idempotent', '«идемпотентный»', 'сид дважды'],
      ['Пакетная операция', 'batch', '«батч»', 'createMany'],
      ['Выбор полей', 'select', '«селект»', 'select: { id: true }'],
      ['Мягкое удаление', 'soft delete', '«софт делит»', 'deletedAt'],
      ['История схемы', 'schema history', '«хистори»', '_prisma_migrations'],
      ['Боевая среда', 'production', '«прод»', 'сервер в интернете'],
      ['Среда разработки', 'development', '«дев»', 'у себя'],
    ],

    summary: [
      ['Миграции', 'migrate', ['`npm run db:migrate -- --name x` — новая.', 'Папка `prisma/migrations` — в git.', 'Старые миграции не правим.']],
      ['Команды', 'commands', ['`migrate dev` — у себя.', '`migrate deploy` — товарищи и сервер.', '`migrate reset` — только у себя.']],
      ['Сид', 'seed', ['`src/seed.ts`, `prisma.seed` в package.json.', '`upsert` — без дублей.', 'reset запускает сид сам.']],
      ['CRUD', 'crud', ['DTO → `data: dto`.', '`select` — только нужные поля.', '`contains` — поиск, P2025 → 404.']],
      ['Много сразу', 'batch', ['`createMany`, `updateMany`, `deleteMany`.', 'Ответ — `{ count }`.', 'Без where — вся таблица!']],
      ['Мягкое удаление', 'soft delete', ['`deletedAt DateTime?` или `isActive`.', 'Фильтр во всех чтениях.', 'Корзина и восстановление.']],
    ],
    exceptions: [
      'db push не оставляет истории — команда не узнает об изменении.',
      'Новое обязательное поле без @default ломает миграцию со старыми строками.',
      'Применённые миграции не правим — пишем новую.',
      'migrate reset и db push --force-reset стирают данные — не на сервере.',
      'Сид через create падает на втором запуске — нужен upsert.',
      'upsert ищет только по @id или @unique.',
      '…Many-запросы не бросают P2025 и возвращают { count }.',
      'deleteMany и updateMany без where — по всей таблице.',
      'Мягко удалённое вернётся, если забыть фильтр в чтении.',
      'В SQLite contains различает регистр русских букв.',
    ],
  };
})();
