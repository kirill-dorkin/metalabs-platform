/* NestJS #9. Миграции, сиды и CRUD через Prisma
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0: цели и главное для итога, две разминки
   голосованием, «без кода» шаблоном движка (журнал изменений дома), у каждой темы вопрос до объяснения и действие после.
   «Много сразу» вошло в тему CRUD; свой вид «история базы» в теме команд. Задания прежние. */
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
    track: 'nest', n: 9, title: 'Миграции, сиды и CRUD через Prisma', standard: 2,
    methods: ['migrate dev', 'migrate deploy', 'migrate reset', 'upsert', 'createMany', 'updateMany', 'deleteMany', 'findFirst', 'select', 'contains', '$transaction', 'PartialType', 'ParseArrayPipe'],
    materials: {
      joint: { title: 'Практика: каталог — миграции и сид', files: ['src/TASK.ts', 'prisma/schema.prisma', 'src/seed.ts', 'src/catalog/catalog.service.ts', 'package.json'] },
      solo: { title: 'Дополнительно: задачи — миграции и сид', files: ['src/TASK.ts', 'prisma/schema.prisma', 'src/seed.ts', 'src/tasks/tasks.module.ts', 'package.json'] },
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
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Записать изменение схемы миграцией', 'migrations', '`migrate dev --name …`: SQL-файл в prisma/migrations, его коммитят'],
        ['Выбрать команду миграций', 'commands', '`dev` у себя, `deploy` на сервере и у товарищей, `reset` только у себя'],
        ['Заполнить базу сидом', 'seed', '`upsert` обновит запись или создаст: сид можно запускать много раз'],
        ['Написать CRUD через DTO и Prisma', 'crud', '`data: dto`, `select` нужных полей, `createMany` и `updateMany`'],
        ['Удалять мягко через deletedAt', 'soft', '`deletedAt` вместо delete, при чтении `where: { deletedAt: null }`'],
      ],
    },
    end: {
      next: 'NestJS #10: рефакторинг API на базу данных.',
    },

    // «Без кода» (шаблон движка scene): журнал изменений дома у каждой бригады, дома одинаковые; миграция это пункт журнала
    scene: { main: { steps: [{ art: 'cells', label: 'Журнал', title: 'ЖУРНАЛ ИЗМЕНЕНИЙ ДОМА', items: ['1 стены', '2 окно', '3 крыша'], mark: 1, nums: false, say: 'У прораба журнал изменений: каждое изменение дома записано отдельным пунктом, по порядку.' }, { art: 'docs', label: 'Копия у всех', copy: true, edit: true, say: 'Журнал есть у каждой бригады. Дописали новый пункт, и все получили его вместе с журналом.' }, { art: 'houses', label: 'Одинаковые дома', say: 'Новая бригада повторяет пункты по порядку и строит такой же дом, как у всех.' }, { art: 'editor', label: 'Prisma', ok: true, lines: ['# изменили schema.prisma', 'npm run db:migrate'], bad: [2, 0, 18], tip: 'новая миграция', say: 'В Prisma такой пункт это миграция: SQL-файл в prisma/migrations. Его коммитят, и база у всех одинаковая.' }], sum: 'Миграция это пункт журнала: по порядку, и у всех одинаково.', term: 'migration — миграция' } },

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

    slides: [
      { self: 'Тема урока: как меняют базу в команде. Миграции и команды для них, сид с одинаковыми данными у всех, CRUD через DTO и Prisma и мягкое удаление.\n\nНа обложке пять умений: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1,
        notes: 'Прочитайте вслух пять пунктов. На уроке 8 меняли схему через db push: для черновика годится. Сегодня как это делают в командах.' },
      { self: 'Разминка по уроку NestJS #8: db push меняет только вашу базу и не оставляет следа. Товарищ после git pull получит новую схему, но не новые колонки.\n\nСегодня изменения базы записываем миграциями: их получает вся команда.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'db push <em>в команде</em>', lead: 'Урок NestJS #8: npm run db.', minutes: 2,
        code: '// Айпери добавила в схему поле description\n// и сделала npm run db (db push) у себя\n\n// Бекзат сделал git pull и запустил сервер\n// GET /products/1 → ?',
        question: 'Что увидит Бекзат?', choices: ['Ошибку: в его базе нет колонки', 'Всё работает', 'Пустой список', 'Данные Айпери'], correct: 0,
        explain: 'db push меняет только вашу базу и не оставляет следа. Миграции записывают изменение в файл: его получит вся команда.',
        notes: 'Голосование. Это и есть мотивация урока.' },
      { self: 'Разминка по уроку NestJS #8: update и delete без записи бросают P2025, его переводят в 404.\n\nСегодня увидим updateMany и deleteMany: они ошибки не бросают, а возвращают count.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>P2025</em>', lead: 'Урок NestJS #8: коды ошибок.', minutes: 2,
        code: 'await this.prisma.product.update({\n  where: { id: 999 },     // такого нет\n  data: { stock: 0 },\n});', question: 'Что будет?',
        choices: ['Ошибка P2025, отвечаем 404', 'Вернёт null', 'Создаст запись 999', 'Ответ 200'], correct: 0,
        explain: 'update и delete без записи бросают P2025. Переводим в 404.', notes: 'Голосование.' },
      { self: 'Миграции похожи на журнал изменений дома. Каждое изменение записано пунктом по порядку, журнал есть у каждой бригады, и дома у всех одинаковые.\n\nВ Prisma пункт журнала это миграция: SQL-файл, который коммитят.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Миграция: <em>журнал изменений дома</em>',
        lead: 'Пункты по порядку, у всех одинаково.', minutes: 2,
        notes: 'Без кода. Спросите: «новая бригада получила только чертёж, без журнала. Построит такой же дом?»' },
      { self: 'Проверьте себя до объяснения: изменения схемы записаны в папку prisma/migrations. Что с ней делать?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Миграции', title: 'Папка <em>migrations</em>', lead: 'Что с ней делать?', minutes: 2,
        code: 'prisma/migrations/\n  20261029_init/migration.sql\n  20261030_product_details/migration.sql\n  migration_lock.toml',
        question: 'Что делать с папкой migrations?',
        choices: ['Коммитить вместе с кодом', 'Добавить в .gitignore', 'Удалять после применения', 'Хранить только на сервере'], correct: 0,
        explain: 'Миграции это история базы. Через git её получают товарищи и сервер и повторяют по порядку.', notes: 'Голосование до объяснения.' },
      { self: 'Миграция это шаг истории базы. Изменили schema.prisma, запустили migrate dev с коротким именем: Prisma сравнила схему с базой, записала разницу в SQL-файл и применила его.\n\nПапку migrations коммитят. В самой базе таблица _prisma_migrations помнит, какие миграции уже применены.',
        id: 'migrations', focus: [[1, 2], [2, 2], [4, 7]], type: 'theory', tag: 'тема 1 из 5', section: 'Миграции', title: 'Миграция: <em>шаг истории</em>',
        lead: 'Изменение схемы, SQL-файл, git, у всех одинаково.', minutes: 2, file: 'терминал',
        code: '# изменили schema.prisma\nnpm run db:migrate -- --name product_details\n\nprisma/migrations/\n  20261029_init/migration.sql\n  20261030_product_details/migration.sql   ← новая\n  migration_lock.toml\n\n# в базе таблица _prisma_migrations:\n# какие миграции уже применены',
        items: [['migrate dev', 'Сравнить, записать SQL, применить.', 'migrate dev — разработка'], ['--name', 'Короткое имя: что изменили.', 'migration name — имя'], ['В git', 'Папку коммитят вместе с кодом.', 'version control — история']],
        notes: 'Откройте migration.sql вместе: это обычный SQL, его можно читать.' },
      { self: 'Попробуйте сами: в модель добавили поле description. Создайте миграцию с понятным именем.', type: 'try', tag: 'пропуски', section: 'Миграции',
        title: 'Создайте <em>миграцию</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// в модель Product добавили\n//   description String?\n// нужна миграция\n// с понятным именем']], file: 'терминал',
        task: 'Что вписать вместо каждого ___?', how: 'npm run db:___ -- --___ add_description', answer: 'npm run db:migrate -- --name add_description',
        lines: [['db:migrate', 'наш скрипт: prisma migrate dev.'], ['--name add_description', 'короткое имя: что изменили.']],
        notes: 'Доп. вопрос: «а если поле без вопросительного знака и без default?» В старых строках его нечем заполнить: Prisma предупредит.' },
      { self: 'Проверьте себя до объяснения: что сделает migrate reset у вас на ноутбуке?', type: 'quiz', vote: true, tag: 'как думаете', section: 'Команды',
        title: 'Что делает <em>reset</em>?', lead: 'У себя на ноутбуке.', minutes: 2,
        code: '# у себя на ноутбуке\nnpm run db:reset\n#  = prisma migrate reset --force', question: 'Что станет с базой?',
        choices: ['Сотрёт и соберёт заново с сидом', 'Откатит последнюю миграцию', 'Ничего не изменит', 'Удалит папку migrations'], correct: 0,
        explain: 'reset удаляет базу, применяет все миграции по порядку и запускает сид. У себя удобно, на сервере никогда.',
        notes: 'Голосование до объяснения.' },
      { self: 'Четыре команды, у каждой своё место. migrate dev пишет новые миграции: только у разработчика. migrate deploy только применяет ещё не применённые: на сервере и у товарищей.\n\nmigrate reset стирает всё и собирает заново: только у себя. migrate status показывает, что применено.\n\nНаш npm start сам запускает deploy перед стартом.',
        id: 'commands', focus: [[1, 1], [2, 2], [3, 3]], type: 'theory', tag: 'тема 2 из 5', section: 'Команды', title: 'Четыре <em>команды</em>',
        lead: 'Какая и где.', minutes: 2, file: 'терминал · package.json',
        code: 'prisma migrate dev     # у себя: новая миграция\nprisma migrate deploy  # везде: применить новые\nprisma migrate reset   # у себя: с нуля и сид\nprisma migrate status  # что применено, что нет\n\n// наши npm-скрипты\n"db:migrate": "prisma migrate dev"\n"db:reset":   "tsc && prisma migrate reset --force"\n"start":      "prisma migrate deploy && node dist/main.js"',
        items: [['dev', 'Пишет миграции. Только у разработчика.', 'development — разработка'], ['deploy', 'Только применяет. Сервер и товарищи.', 'deployment — выкладка'], ['reset', 'Стирает всё. Никогда на сервере.', 'danger — опасно']],
        notes: 'Хостинги (урок 16) запускают migrate deploy перед стартом.' },
      { self: 'Пройдите по шагам историю базы: первая миграция, сид, сид ещё раз без дублей, вторая миграция с новыми полями, товарищ после git pull, reset у себя и что нельзя делать на сервере.', type: 'migr', tag: 'история', section: 'Команды', title: 'История <em>базы</em>', lead: 'Нажимайте «Следующий шаг»: миграции, сид и команда.', minutes: 2, steps: M.length, notes: 'Главное: dev — у себя, deploy — у всех и на сервере, reset — только у себя.' },
      { self: 'Проверьте себя: выкладываем новую версию на сервер, в базе заказы клиентов. Какую команду запустить?', type: 'quiz', vote: true, tag: 'проверка',
        section: 'Команды', title: 'Где <em>запускать</em>?', lead: 'Сервер в интернете, в базе заказы клиентов.', minutes: 2,
        code: '// добавили миграцию add_delivery\n// выкладываем новую версию на сервер', question: 'Какую команду запустить на сервере?',
        choices: ['prisma migrate deploy', 'prisma migrate reset', 'prisma db push --force-reset', 'prisma migrate dev'], correct: 0,
        explain: 'deploy только применяет новые миграции. reset и force-reset сотрут данные, dev для разработки.', notes: 'Голосование.' },
      { self: 'Проверьте себя до объяснения: сид создаёт категорию через create, slug уникальный. Что будет, если запустить сид дважды?', type: 'quiz',
        vote: true, tag: 'как думаете', section: 'Сид', title: 'Сид <em>дважды</em>', lead: 'create и уникальный slug.', minutes: 2,
        code: 'await prisma.category.create({\n  data: { name: "Напитки", slug: "drinks" },\n});\n// npm run seed\n// npm run seed   (ещё раз)',
        question: 'Что будет во второй раз?', choices: ['Ошибка P2002: slug уже есть', 'Две одинаковые категории', 'Ничего', 'Заменит первую'], correct: 0,
        explain: 'slug уникальный, и второй create упадёт с P2002. Без @unique были бы дубли. Поэтому сид пишут на upsert.', notes: 'Голосование до объяснения.' },
      { self: 'Сид заполняет пустую базу одинаковыми данными для всей команды. Пишут его на upsert: есть запись, обновить; нет, создать. Тогда сид можно запускать сколько угодно, дублей не будет.\n\nwhere в upsert только по @id или @unique. migrate reset запускает сид сам.',
        id: 'seed', focus: [[2, 6], [3, 3], [13, 13]], type: 'theory', tag: 'тема 3 из 5', section: 'Сид', title: 'Сид на <em>upsert</em>',
        lead: 'Одинаковые данные у всей команды.', minutes: 2, file: 'src/seed.ts',
        code: 'export async function seed(prisma: PrismaClient) {\n  await prisma.category.upsert({\n    where: { slug: "drinks" },\n    update: { name: "Напитки" },\n    create: { name: "Напитки", slug: "drinks" },\n  });\n}\n\nif (require.main === module) {        // node dist/seed.js\n  const prisma = new PrismaClient();\n  seed(prisma).finally(() => prisma.$disconnect());\n}\n// package.json: "prisma": { "seed": "node dist/seed.js" }',
        items: [['upsert', 'Есть, обновить; нет, создать.', 'upsert — создать или обновить'], ['where', 'Только по @id или @unique.', 'unique — уникальное'], ['Сам', 'migrate reset запускает сид.', 'prisma.seed — сид']],
        notes: 'Повторяемость (idempotent): запуск дважды даёт тот же результат.' },
      { self: 'Попробуйте сами: сид для категории «Снеки» без дублей.', type: 'try', tag: 'пропуски', section: 'Сид', title: 'Сид <em>без дублей</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// категория «Снеки», slug "snacks"\n// сид запускают много раз\n// дублей быть не должно']], file: 'src/seed.ts',
        task: 'Что вписать вместо каждого ___?',
        how: 'await prisma.category.___({\n  where: { slug: "snacks" },\n  ___: { name: "Снеки" },\n  create: { name: "Снеки", slug: "snacks" },\n});',
        answer: 'await prisma.category.upsert({\n  where: { slug: "snacks" },\n  update: { name: "Снеки" },\n  create: { name: "Снеки", slug: "snacks" },\n});',
        lines: [['upsert', 'создать или обновить.'], ['update', 'что поменять, если запись уже есть.']],
        notes: 'Доп. вопрос: «а where: { name: "Снеки" }?» Не сработает: name не уникальное.' },
      { self: 'Проверьте себя до объяснения: DTO отдали Prisma целиком, а клиент прислал лишнее поле id. Попадёт ли оно в базу?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'CRUD', title: 'Лишнее <em>поле</em>', lead: 'data: dto и whitelist.', minutes: 2,
        code: 'create(dto: CreateProductDto) {\n  return this.prisma.product.create({ data: dto });\n}\n// ValidationPipe({ whitelist: true })\n// POST { "title": "Чай", "price": 60, "id": 999 }',
        question: 'Попадёт ли id 999 в базу?', choices: ['Нет: whitelist выкинул id', 'Да, id станет 999', 'Ошибка P2002', 'Ошибка 500'], correct: 0,
        explain: 'whitelist оставляет только поля DTO, id в CreateProductDto нет. Поэтому DTO можно отдать целиком: data: dto.',
        notes: 'Голосование до объяснения. Связь с уроком 4.' },
      { self: 'CRUD на базе: DTO проверяет форму, сервис работает с Prisma. data: dto можно отдать целиком, потому что whitelist уже выкинул лишнее.\n\nselect отдаёт только нужные поля. contains ищет по части строки.\n\nupdate без записи даёт P2025: переводим в 404.',
        id: 'crud', focus: [[2, 2], [11, 11], [10, 10]], type: 'theory', tag: 'тема 4 из 5', section: 'CRUD', title: 'CRUD: <em>DTO и Prisma</em>',
        lead: 'Форма в DTO, база в сервисе.', minutes: 2, file: 'products.service.ts',
        code: 'create(dto: CreateProductDto) {\n  return this.prisma.product.create({ data: dto });\n}\nupdate(id: number, dto: UpdateProductDto) {\n  return this.prisma.product.update({\n    where: { id }, data: dto });       // P2025 → 404\n}\nlist(q: ListQuery) {\n  return this.prisma.product.findMany({\n    where: { title: { contains: q.q } },\n    select: { id: true, title: true, price: true },\n  });\n}',
        items: [['data: dto', 'whitelist уже выкинул лишнее.', 'DTO — форма данных'], ['select', 'Отдать только нужные поля.', 'select — выбор полей'], ['contains', 'Поиск по части строки.', 'contains — содержит']],
        notes: 'В SQLite contains различает регистр русских букв. В PostgreSQL есть mode: "insensitive".' },
      { self: 'Много записей сразу: createMany, updateMany и deleteMany. Один запрос вместо цикла.\n\nОни возвращают { count }, а не записи. Ничего не нашли: count: 0, ошибки P2025 нет.\n\ndeleteMany без where удалит всё.',
        id: 'batch', focus: [[1, 2], [4, 7], [9, 10]], type: 'theory', tag: 'много сразу', section: 'CRUD', title: 'Много <em>сразу</em>',
        lead: 'Один запрос вместо цикла.', minutes: 2, file: 'tasks.service.ts',
        code: 'await prisma.product.createMany({ data: [p1, p2, p3] });\n// { count: 3 }\n\nawait prisma.task.updateMany({\n  where: { done: false },\n  data: { done: true },\n});   // { count: 2 }\n\nawait prisma.task.deleteMany({ where: { done: true } });\n// { count: 5 } или { count: 0 }, ошибки нет',
        items: [['…Many', 'Возвращает { count }, не записи.', 'batch — пакетом'], ['Без P2025', 'Ничего не нашли: count: 0.', 'no error — без ошибки'], ['Без where', 'deleteMany удалит всё.', 'danger — опасно']],
        notes: 'Массив DTO в теле проверяет ParseArrayPipe({ items: CreateTaskDto }).' },
      { self: 'Проверьте себя: deleteMany ничего не нашёл. Что он вернёт?', type: 'quiz', vote: true, tag: 'проверка', section: 'CRUD',
        title: 'Ничего <em>не нашли</em>', lead: 'deleteMany без подходящих записей.', minutes: 2,
        code: 'await prisma.task.deleteMany({\n  where: { done: true },     // таких нет\n});', question: 'Что вернёт deleteMany?',
        choices: ['{ count: 0 }', 'Ошибку P2025', 'null', 'Пустой массив'], correct: 0,
        explain: '…Many не бросают P2025: ничего не нашли, и count: 0. Если нужен 404, проверьте count сами.', notes: 'Голосование.' },
      { self: 'Проверьте себя до объяснения: на фильм ссылаются старые заказы. Что будет при delete?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'Мягкое удаление', title: 'Удалить <em>фильм</em>', lead: 'На него ссылаются заказы.', minutes: 2,
        code: '// у фильма 7 есть заказы и отзывы\nawait prisma.movie.delete({ where: { id: 7 } });', question: 'Что будет?',
        choices: ['Ошибка P2003: на него ссылаются', 'Удалится вместе с заказами', 'Заказы останутся без фильма', 'Ничего'], correct: 0,
        explain: 'База не даст удалить запись, на которую ссылаются: P2003. Часто запись не удаляют, а помечают удалённой.', notes: 'Голосование до объяснения.' },
      { self: 'Мягкое удаление: запись остаётся, её просто не показывают. Поле deletedAt хранит, когда удалили; null значит запись живая.\n\nУдалить: update с deletedAt: new Date(). Читать: везде where: { deletedAt: null }. Забыли фильтр, и удалённое вернулось.\n\nfindUnique не умеет такие условия: для одной записи findFirst.',
        id: 'soft', focus: [[4, 5], [8, 9], [12, 13]], type: 'theory', tag: 'тема 5 из 5', section: 'Мягкое удаление', title: 'Мягкое <em>удаление</em>',
        lead: 'Запись остаётся, её не показывают.', minutes: 2, file: 'movies.service.ts',
        code: '// схема: deletedAt DateTime?   (null: живой)\n\n// удалить\nprisma.movie.update({ where: { id },\n  data: { deletedAt: new Date() } });\n\n// везде, где читаем\nprisma.movie.findMany({ where: { deletedAt: null } });\nprisma.movie.findFirst({ where: { id, deletedAt: null } });\n\n// корзина\nprisma.movie.findMany({\n  where: { deletedAt: { not: null } } });',
        items: [['deletedAt', 'Когда удалили. null: живой.', 'soft delete — мягкое удаление'], ['Фильтр везде', 'Забыли where, удалённое вернулось.', 'filter — фильтр'], ['Корзина', 'Удалённое можно вернуть.', 'restore — вернуть']],
        notes: 'Связи целы: старые заказы и отзывы не ломаются.' },
      { self: 'Попробуйте сами: удалите фильм мягко.', type: 'try', tag: 'пропуски', section: 'Мягкое удаление', title: 'Удалите <em>мягко</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// DELETE /movies/:id\n// запись остаётся в базе\n// но в списках её нет']], file: 'movies.service.ts',
        task: 'Что вписать вместо каждого ___?',
        how: 'remove(id: number) {\n  return this.prisma.movie.___({\n    where: { id },\n    data: { ___: new Date() },\n  });\n}',
        answer: 'remove(id: number) {\n  return this.prisma.movie.update({\n    where: { id },\n    data: { deletedAt: new Date() },\n  });\n}',
        lines: [['update', 'не delete: запись остаётся.'], ['deletedAt: new Date()', 'отметка, когда удалили.']],
        notes: 'Доп. вопрос: «как вернуть из корзины?» update с deletedAt: null.' },
      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Ошибки миграций и сида.', minutes: 3,
        notes: 'Сообщения Prisma подсказывают команду: читаем их.' },
      { type: 'type', tag: 'на время', section: 'Практика', title: 'Печатаем <em>код</em>', lead: 'Код из тем урока: наберите его сами и сравните с прошлым разом.', minutes: 5, self: "Нажмите на код и печатайте прямо по нему, пока идёт время. Ещё не набранное — бледное, набранное верно — ярким цветом, ошибка — красным. Раскладка — английская. Отступы в начале строк можно не ставить. Результат — знаков в минуту: в следующий раз сравните с собой.", notes: 'Выберите время на код (− и +) и нажмите «Старт» — у всех пойдёт время; самим печатать не нужно. Под кодом видно, кто сколько набрал. «Закончить» — остановить раньше, «Следующий код» — дальше. Цель — привычка печатать код быстро, а не соревнование: результат каждый видит только свой.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm start: он сам применит миграции. Во втором терминале npm run check:api.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>каталог, миграции и сид</em>',
        lead: 'Две миграции, сид на upsert, DTO, мягкое удаление, select, createMany.', minutes: 30, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока. Дальше самостоятельная работа и домашнее задание.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное. Потом тест урока.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: задачи. Свои миграции, сид, приоритет, DTO, updateMany и deleteMany.\n\nПосле каждого шага проверяйте запросом. В конце npm run check:api.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>задачи</em>',
        lead: 'Свои миграции, сид, приоритет, DTO, updateMany и deleteMany.', minutes: 10, notes: 'Для тех, кто сделал практику урока раньше. Подглядывать в каталог можно. Не успели: по желанию дома.' },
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
