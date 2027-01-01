/* NestJS #9. Миграции, сиды и CRUD через Prisma
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0: цели и главное для итога, две разминки
   голосованием, «без кода» шаблоном движка (журнал изменений дома), у каждой темы вопрос до объяснения и действие после.
   «Много сразу» вошло в тему CRUD. Задания прежние.
   23.12 для новичков: первая разминка без неверного факта (npm start урока 8 сам делает db push); «без кода» продолжает журнал
   урока 8 (графы это схема, листок изменения это миграция); тема миграций показывает schema.prisma → команда → migration.sql;
   команды по ситуациям; сид циклом по данным; «история базы» после сида и по желанию (в ней есть сид, до темы сида это прыжок).
   Факты слайдов проверены на Prisma 5.22 и SQLite: SQL миграций (migrate diff), P2002, P2025, P2003, { count }, contains.
   23.12 рецензия: пропуски миграции со своим полем (isActive), а не копия примера темы; у каждого шага подсветки свой пункт
   (package.json в шаге deploy, схема в шаге deletedAt, вернуть из корзины в коде); у ошибок верные имена файлов.
   01.01: вместо набора кода проект «Парк динозавров» (project/), домашнее по программе docs/PRACTICE.md. */
(() => {
  const SQL1 = '-- prisma/migrations/…_init/migration.sql\nCREATE TABLE "Category" (\n  "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,\n  "name" TEXT NOT NULL,\n  "slug" TEXT NOT NULL\n);\nCREATE TABLE "Product" (\n  "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,\n  "title" TEXT NOT NULL,\n  "price" INTEGER NOT NULL,\n  "categoryId" INTEGER NOT NULL,\n  FOREIGN KEY ("categoryId") REFERENCES "Category" ("id")\n);\nCREATE UNIQUE INDEX "Category_slug_key"\n  ON "Category"("slug");';
  const SQL2 = '-- prisma/migrations/…_product_details/migration.sql\n-- Prisma для SQLite пересобирает таблицу\n-- и переносит старые строки\nCREATE TABLE "new_Product" (\n  "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,\n  "title" TEXT NOT NULL,\n  "description" TEXT,\n  "price" INTEGER NOT NULL,\n  "isActive" BOOLEAN NOT NULL DEFAULT true,\n  "categoryId" INTEGER NOT NULL\n);\nINSERT INTO "new_Product" ("id","title","price","categoryId")\n  SELECT "id","title","price","categoryId" FROM "Product";\nDROP TABLE "Product";\nALTER TABLE "new_Product" RENAME TO "Product";';
  const SEED = '// src/seed.ts: его запускают reset и npm run seed\nfor (const c of categories) {\n  await prisma.category.upsert({\n    where: { slug: c.slug },   // есть такой slug?\n    update: { name: c.name },  // да: обновить\n    create: c,                 // нет: создать\n  });\n}\n// товары так же, по id\n\n// package.json\n"prisma": { "seed": "node dist/seed.js" }';
  const CMD = '# у себя, когда меняете схему\nnpm run db:migrate -- --name product_details\n#  = prisma migrate dev: новая миграция + выполнить\n\n# товарищ сделал git pull\nnpm start\n#  = prisma migrate deploy: выполнить новые миграции\n\n# начать с чистой базы (только у себя!)\nnpm run db:reset\n#  = prisma migrate reset: удалить всё, все миграции, сид\n\n# сервер в интернете\nprisma migrate deploy      # ✓\nprisma migrate reset       # ✗ сотрёт данные клиентов';
  const C1 = ['id', 'title', 'price', 'categoryId'], C2 = ['id', 'title', 'description', 'price', 'isActive', 'categoryId'];
  // mig: миграции [имя, состояние] (ok: выполнена, new: только что, wait: ждёт), cols: колонки Product, fresh: новые колонки
  const M = [
    { code: SQL1, line: [2, 7, 14], mig: [['init', 'new']], cols: C1, rows: '0 категорий, 0 товаров', cmd: 'npm run db:migrate -- --name init', say: 'migrate dev сравнил схему с базой и записал разницу в SQL-файл. Файл лежит в папке prisma/migrations, его коммитят в git.', term: 'migration' },
    { code: SEED, line: [3, 4, 5, 6], mig: [['init', 'ok']], cols: C1, rows: '3 категории, 6 товаров', cmd: 'npm run seed', say: 'Сид заполнил пустую базу данными для разработки. Каждый в команде получит одинаковые данные.', term: 'seed' },
    { code: SEED, line: [4, 5, 6], mig: [['init', 'ok']], cols: C1, rows: '3 категории, 6 товаров, дублей нет', cmd: 'npm run seed  (ещё раз)', say: 'upsert: есть запись, обновить; нет, создать. Сид можно запускать сколько угодно раз.', term: 'upsert · idempotent' },
    { code: SQL2, line: [4, 7, 9, 12, 13], mig: [['init', 'ok'], ['product_details', 'new']], cols: C2, fresh: ['description', 'isActive'], rows: '6 товаров на месте, description = null', cmd: 'npm run db:migrate -- --name product_details', say: 'Добавили два поля в схему, это вторая миграция. Старые строки сохранились: description пустое, isActive = true.', term: 'schema change' },
    { code: CMD, line: [5, 6, 7], mig: [['init', 'ok'], ['product_details', 'new']], cols: C2, rows: 'у товарища: те же таблицы', cmd: 'git pull → npm start (migrate deploy)', say: 'Товарищ получил новую миграцию через git. migrate deploy выполнил только её: init у него уже была.', term: 'migrate deploy' },
    { code: CMD, line: [9, 10, 11], mig: [['init', 'ok'], ['product_details', 'ok']], cols: C2, rows: 'база с нуля: 3 категории, 6 товаров', cmd: 'npm run db:reset', say: 'reset удаляет базу, выполняет все миграции по порядку и запускает сид. Так у себя чинят испорченные данные.', term: 'migrate reset' },
    { code: CMD, line: [13, 14, 15], mig: [['init', 'ok'], ['product_details', 'ok']], cols: C2, rows: 'заказы клиентов: их не вернуть', err: true, cmd: 'сервер в интернете', say: 'На сервере только migrate deploy. reset и db push там стирают или ломают данные.', term: 'production' },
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

«Кинотека» растёт: фильмам нужны описания, списку сортировка, а удалённый по ошибке фильм должен возвращаться из корзины. Вы запишете изменения базы миграциями, заполните её сидом и напишете для фильмов создание, изменение и корзину.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Первая миграция: npm run db:migrate -- --name init (это шаг 1).
4. Проверка: npm run check:api (каждый раз пересоздаёт базу). Сравните строки с «Проверка:» в src/TASK.ts.
5. Проверка типов: npm run check, должно быть 0 ошибок.

Что нужно сделать (7 шагов):
• первая миграция init;
• сид: фильмы и отзывы без дублей;
• вторая миграция: описание, дата добавления, дата удаления;
• список: страницы, жанр, сортировка, число отзывов;
• создание и изменение фильма с проверкой полей;
• корзина: убрать, посмотреть, вернуть;
• очистить корзину и ещё раз запустить сид.

В шагах написано, какой нужен результат, а код вы пишете сами.

В конце TASK.ts письменно ответьте на 3 вопроса.
Если что-то забыли: презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение: главное по теме одной строкой, его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Записать изменение схемы миграцией', 'migrations', 'Миграция: SQL-файл в `prisma/migrations`, его коммитят в git'],
        ['Выбрать команду миграций', 'commands', '`dev` у себя, `deploy` на сервере и у товарищей, `reset` только у себя'],
        ['Заполнить базу сидом', 'seed', '`upsert` обновит запись или создаст: сид можно запускать много раз'],
        ['Написать CRUD через DTO и Prisma', 'crud', '`data: dto` после whitelist, `select` отдаёт только нужные поля'],
        ['Удалять мягко через deletedAt', 'soft', '`deletedAt` вместо delete, при чтении `where: { deletedAt: null }`'],
      ],
    },
    end: {
      next: 'NestJS #10: рефакторинг API на базу данных.',
    },

    // «Без кода» (шаблон движка scene) продолжает «без кода» урока 8: там база это журнал заказов, а графы журнала это схема.
    // Графу дорисовали в одном журнале, остальные о ней не знают; изменение пишут на листок с номером; каждый выполняет
    // только новые листки и отмечает их; в Prisma листок это миграция (папка с SQL-файлом), отметки это _prisma_migrations
    scene: { main: { steps: [
      { art: 'ledger', label: 'Новая графа', twin: ['Айпери', 'Бекзат'], head: ['Название', 'Цена', 'Описание'], lack: 3, edit: 3, say: 'Айпери дорисовала в своём журнале заказов графу «Описание». В журналах остальных её нет, и никто не знает об изменении.' },
      { art: 'form', label: 'Листок изменения', title: 'ИЗМЕНЕНИЯ', rows: [['№ 1', 'Первые графы'], ['№ 2', '+ Описание']], edit: 2, say: 'Поэтому изменение пишут на листок с номером: «№ 2: добавить графу Описание». Листки лежат по порядку, копию получает каждый.' },
      { art: 'form', label: 'Только новые', title: 'ВЫПОЛНЕНО', rows: [['№ 1', '✓ раньше'], ['№ 2', '✓ сегодня']], edit: 2, say: 'Бекзат отмечает выполненные листки. № 1 у него уже был, он выполняет только № 2, и журналы снова одинаковые.' },
      { art: 'editor', label: 'В Prisma', ok: true, lines: ['prisma/migrations/', '  20261029_init/', '  20261030_add_description/'], bad: [3, 2, 26], tip: 'новая миграция', say: 'В Prisma листок это миграция: папка с SQL-файлом. Её коммитят в git, а база помнит, какие миграции уже выполнила.' },
    ], sum: 'Миграция это записанное изменение базы: каждый выполняет новые по порядку.', term: 'migration — миграция' } },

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
      { self: 'Тема урока: как меняют базу данных, когда над проектом работает команда. Миграции и команды для них, сид с одинаковыми данными у всех, CRUD через DTO и Prisma, мягкое удаление.\n\nНа обложке пять умений: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1,
        notes: 'Прочитайте вслух пять пунктов. На уроке 8 схему меняли командой npm run db (db push): для черновика годится. Сегодня как меняют базу, когда в проекте команда и сервер с данными клиентов.' },
      { self: 'Разминка по уроку NestJS #8: npm run db (prisma db push) сразу подгоняет таблицы вашей базы под schema.prisma. Файла с изменением при этом не остаётся.\n\nСегодня изменения базы записываем в файлы-миграции: их видно в git, и их получает вся команда.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Что делает <em>db push</em>?', lead: 'Урок NestJS #8: команда npm run db.', minutes: 2, file: 'schema.prisma · терминал',
        code: '// prisma/schema.prisma: в модель Product добавили\n//   description String?\n\n# терминал\nnpm run db      # = prisma db push',
        question: 'Что изменится после npm run db?', choices: ['В таблице Product появится колонка description', 'Появится SQL-файл с этим изменением', 'База сотрётся и создастся заново', 'Ничего, пока не перезапустить сервер'], correct: 0,
        explain: 'db push подгоняет базу под схему сразу. SQL-файла не остаётся: товарищи и сервер не узнают, что именно поменяли. Сегодня такие файлы будет писать migrate dev.',
        notes: 'Голосование. Второй вариант и есть тема урока: файл с изменением появится у миграций. Спросите: «а как узнает о колонке сервер с данными клиентов?»' },
      { self: 'Разминка по уроку NestJS #8: если записи с таким id нет, update и delete бросают ошибку P2025. Сервис переводит её в ответ 404.\n\nСегодня увидим updateMany и deleteMany: они ошибку не бросают, а возвращают count.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>P2025</em>', lead: 'Урок NestJS #8: коды ошибок Prisma.', minutes: 2, file: 'products.service.ts',
        code: 'await this.prisma.product.update({\n  where: { id: 999 },     // такого нет\n  data: { stock: 0 },\n});', question: 'Что будет?',
        choices: ['Ошибка P2025, отвечаем 404', 'Вернёт null', 'Создаст запись 999', 'Ответ 200 с пустым телом'], correct: 0,
        explain: 'Записи с id 999 нет: update и delete в таком случае бросают P2025. Сервис ловит её и отвечает 404.', notes: 'Голосование.' },
      { self: 'На уроке 8 база данных была журналом заказов, а графы журнала схемой. Сегодня графы меняются.\n\nЕсли дорисовать графу только в своём журнале, у остальных её не будет. Поэтому каждое изменение пишут на листок с номером, и каждый выполняет новые листки по порядку.\n\nВ Prisma такой листок это миграция. Листайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Миграция: <em>записанное изменение базы</em>',
        lead: 'Графу добавили в одном журнале. Как она появится во всех?', minutes: 2,
        notes: 'Без кода. Напомните журнал урока 8: графы это схема. После шага 1 спросите: «Бекзату прислали новый пустой журнал без листков. Как он узнает, что сделать со своим, где уже сто заказов?» Никак: нужен листок с изменением. Шаг 3: отметки «выполнено» в Prisma хранит таблица _prisma_migrations.' },

      { self: 'Проверьте себя до объяснения: изменения схемы лежат в папке prisma/migrations. Что с ней делать?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Миграции', title: 'Папка <em>migrations</em>', lead: 'Это листки изменений базы. Что с ними делать?', minutes: 2, file: 'папка проекта',
        code: 'prisma/migrations/\n  20261029_init/migration.sql\n  20261030_add_description/migration.sql\n  migration_lock.toml',
        question: 'Что делать с папкой migrations?',
        choices: ['Коммитить вместе с кодом', 'Добавить в .gitignore', 'Удалять после выполнения', 'Хранить только на сервере'], correct: 0,
        explain: 'Миграции это история базы. Через git её получают товарищи и сервер и выполняют по порядку.', notes: 'Голосование до объяснения. Подсказка: листки из «без кода» получает каждый.' },
      { self: 'Раньше схему меняли командой npm run db (db push): она подгоняет вашу базу под схему и не оставляет записи.\n\nТеперь после правки schema.prisma запускают migrate dev с коротким именем изменения. Prisma сравнивает схему с базой, пишет разницу в файл migration.sql и сразу выполняет его. Это обычный SQL: ALTER TABLE ADD COLUMN добавляет колонку.\n\nДва дефиса перед --name нужны npm: всё после них уходит в prisma. Папку prisma/migrations коммитят вместе со схемой.',
        id: 'migrations', focus: [[2, 6], [8, 9], [11, 12]], type: 'theory', tag: 'тема 1 из 5', section: 'Миграции', title: 'Миграция: <em>изменение в SQL-файле</em>',
        lead: 'Раньше db push, теперь migrate dev.', minutes: 3, file: 'schema.prisma · терминал · migration.sql',
        code: '// prisma/schema.prisma: добавили поле\nmodel Product {\n  id          Int     @id @default(autoincrement())\n  title       String\n  description String?           // новое\n}\n\n# терминал: записать изменение миграцией\nnpm run db:migrate -- --name add_description\n\n-- migrations/20261030_add_description/migration.sql\nALTER TABLE "Product" ADD COLUMN "description" TEXT;',
        items: [['Поле в схеме', 'Сначала меняют schema.prisma.', 'schema — схема'], ['migrate dev', 'Пишет разницу схемы и базы в SQL-файл.', 'migration — миграция'], ['ALTER TABLE', 'SQL: добавить колонку. Папку коммитят.', 'commit — коммит']],
        notes: 'Шаг 1: поле с ? может быть пустым, поэтому старым товарам есть что записать (null). Шаг 3: откройте migration.sql вместе, это обычный SQL, его можно читать. Этот SQL настоящий: так его пишет Prisma 5 для SQLite.' },
      { self: 'Попробуйте сами: в модель добавили поле isActive. Создайте для него миграцию с понятным именем.', type: 'try', tag: 'пропуски', section: 'Миграции',
        title: 'Создайте <em>миграцию</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// в модель Product добавили\n//   isActive Boolean @default(true)\n// нужна миграция\n// с понятным именем']], file: 'терминал',
        task: 'Что вписать вместо каждого ___?', how: 'npm run db:___ -- --___ ___', answer: 'npm run db:migrate -- --name add_is_active',
        lines: [['db:migrate', 'наш скрипт: prisma migrate dev.'], ['--name', 'после него имя миграции.'], ['add_is_active', 'короткое имя: что изменили.']],
        notes: 'Имя пишут латиницей через _, оно станет частью имени папки: 20261030_add_is_active. Доп. вопрос: «а если поле без вопросительного знака и без @default?» У старых строк для него нет значения: migrate dev откажется и скажет об этом.' },

      { self: 'Проверьте себя до объяснения: что сделает migrate reset у вас на ноутбуке?\n\nСид это файл с начальными данными для пустой базы, подробно в следующей теме.', type: 'quiz', vote: true, tag: 'как думаете', section: 'Команды',
        title: 'Что делает <em>reset</em>?', lead: 'Reset значит «сброс». У себя на ноутбуке.', minutes: 2, file: 'терминал',
        code: '# у себя на ноутбуке\nnpm run db:reset\n#  = prisma migrate reset --force', question: 'Что станет с базой?',
        choices: ['Сотрёт и соберёт заново с сидом', 'Откатит последнюю миграцию', 'Ничего не изменит', 'Удалит папку migrations'], correct: 0,
        explain: 'reset удаляет базу, выполняет все миграции по порядку и запускает сид. Папка migrations остаётся. У себя так чинят испорченные данные, на сервере никогда.',
        notes: 'Голосование до объяснения. Слово «сид» прозвучит здесь впервые: это файл с начальными данными, подробно в следующей теме.' },
      { self: 'Три команды, у каждой своё место.\n\nmigrate dev пишет новую миграцию и выполняет её: только у того, кто менял схему. migrate deploy ничего не пишет, только выполняет миграции, которых ещё нет в базе: у товарищей после git pull и на сервере. Какие уже выполнены, база помнит в служебной таблице _prisma_migrations. В нашем проекте deploy запускает npm start.\n\nmigrate reset стирает базу, выполняет все миграции с первой и запускает сид. Только у себя: на сервере он сотрёт данные клиентов.',
        id: 'commands', focus: [[1, 3], [5, 8], [10, 12]], type: 'theory', tag: 'тема 2 из 5', section: 'Команды', title: 'Команды: <em>dev, deploy, reset</em>',
        lead: 'Какую команду где запускать.', minutes: 3, file: 'терминал',
        code: '# 1. Вы изменили схему (у себя)\nnpm run db:migrate -- --name add_description\n#    migrate dev: новая миграция и выполнить её\n\n# 2. Товарищ сделал git pull. Сервер после выкладки\nnpm start\n#    в package.json: "prisma migrate deploy && …"\n#    migrate deploy: выполнить только новые миграции\n\n# 3. Данные испорчены (только у себя!)\nnpm run db:reset\n#    migrate reset: стереть базу, все миграции, сид',
        items: [['dev', 'Пишет новую миграцию. Только у разработчика.', 'development — разработка'], ['deploy', 'Выполняет только новые. Товарищи и сервер.', 'deploy — выкладка'], ['reset', 'Стирает все данные. Никогда на сервере.', 'reset — сброс']],
        notes: 'Пройдите три ситуации по шагам. Спросите: «Бекзат сделал git pull, что он запустит?» npm start. Хостинги (урок 16) тоже запускают migrate deploy перед стартом. Посмотреть, что выполнено: npx prisma migrate status.' },
      { self: 'Проверьте себя: выкладываем новую версию на сервер, в базе заказы клиентов. Какую команду запустить?', type: 'quiz', vote: true, tag: 'проверка',
        section: 'Команды', title: 'Где <em>запускать</em>?', lead: 'Сервер в интернете, в базе заказы клиентов.', minutes: 1, file: 'выкладка',
        code: '// добавили миграцию add_delivery\n// выкладываем новую версию на сервер', question: 'Какую команду запустить на сервере?',
        choices: ['prisma migrate deploy', 'prisma migrate reset', 'prisma db push --force-reset', 'prisma migrate dev'], correct: 0,
        explain: 'deploy только выполняет новые миграции. reset и force-reset сотрут данные, dev пишет миграции и нужен разработчику.', notes: 'Голосование.' },

      { self: 'Новое слово: сид (seed, «посев»). Это файл, который заполняет пустую базу начальными данными.\n\nПроверьте себя до объяснения: сид создаёт категорию через create, а slug уникальный. Что будет при втором запуске?', type: 'quiz',
        vote: true, tag: 'как думаете', section: 'Сид', title: 'Сид <em>дважды</em>', lead: 'Сид (seed) заполняет пустую базу начальными данными.', minutes: 2, file: 'src/seed.ts',
        code: 'await prisma.category.create({\n  data: { name: "Напитки", slug: "drinks" },\n});\n// npm run seed\n// npm run seed   (ещё раз)',
        question: 'Что будет во второй раз?', choices: ['Ошибка P2002: slug уже есть', 'Две одинаковые категории', 'Ничего', 'Заменит первую'], correct: 0,
        explain: 'slug уникальный (@unique), и второй create упадёт с P2002. Без @unique были бы дубли. Поэтому сид пишут на upsert.', notes: 'Голосование до объяснения. P2002 знаком с урока 8: повтор уникального поля.' },
      { self: 'Сид заполняет пустую базу одинаковыми данными для всей команды: категории и товары, чтобы было что показывать.\n\nПишут его на upsert (update «обновить» + insert «вставить»): Prisma ищет запись по where. Нашла, выполняет update; не нашла, create. Поэтому сид можно запускать сколько угодно раз: ни дублей, ни ошибки P2002. Такое свойство называют повторяемостью (idempotent).\n\nwhere в upsert принимает только @id или @unique поле. Запуск: npm run seed, а migrate reset запускает сид сам.',
        id: 'seed', focus: [[1, 4], [8, 12], [9, 9]], type: 'theory', tag: 'тема 3 из 5', section: 'Сид', title: 'Сид <em>на upsert</em>',
        lead: 'Одинаковые данные у всей команды.', minutes: 3, file: 'src/seed.ts',
        code: 'const categories = [\n  { name: "Напитки", slug: "drinks" },\n  { name: "Снеки", slug: "snacks" },\n];\n\nexport async function seed(prisma: PrismaClient) {\n  for (const c of categories) {\n    await prisma.category.upsert({\n      where: { slug: c.slug },   // ищем по уникальному полю\n      update: { name: c.name },  // нашли: обновить\n      create: c,                 // не нашли: создать\n    });\n  }\n}',
        items: [['Данные', 'Что положить в пустую базу.', 'seed — начальные данные'], ['upsert', 'Есть запись, обновить; нет, создать.', 'upsert — update + insert'], ['where', 'Только @id или @unique поле.', 'unique — уникальное']],
        notes: 'Шаг 1: данные лежат массивом, как товары в сервисе до урока 8. Шаг 2: повторяемость (idempotent) значит, что запуск дважды даёт тот же результат. Шаг 3: where только по уникальному полю, иначе Prisma не знает, какую запись обновить. Функцию seed вызывает заготовка внизу seed.ts: её писать не нужно.' },
      { self: 'Попробуйте сами: сид для категории «Снеки» без дублей.', type: 'try', tag: 'пропуски', section: 'Сид', title: 'Сид <em>без дублей</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// категория «Снеки», slug "snacks"\n// сид запускают много раз\n// дублей быть не должно']], file: 'src/seed.ts',
        task: 'Что вписать вместо каждого ___?',
        how: 'await prisma.category.___({\n  where: { slug: "snacks" },\n  ___: { name: "Снеки" },\n  create: { name: "Снеки", slug: "snacks" },\n});',
        answer: 'await prisma.category.upsert({\n  where: { slug: "snacks" },\n  update: { name: "Снеки" },\n  create: { name: "Снеки", slug: "snacks" },\n});',
        lines: [['upsert', 'создать или обновить.'], ['update', 'что поменять, если запись уже есть.']],
        notes: 'Доп. вопрос: «а where: { name: "Снеки" }?» Не сработает: name не уникальное, Prisma не даст так написать.' },
      { optional: true, self: 'Вся история базы по шагам: первая миграция, сид, сид ещё раз без дублей, вторая миграция с новыми полями, товарищ после git pull, reset у себя и что нельзя делать на сервере.\n\nДо нажатия «Следующий шаг» скажите: что станет с таблицами и данными?', type: 'migr', tag: 'история', section: 'Сид', title: 'История <em>базы</em>', lead: 'Миграции, сид и команды вместе. Что станет с базой на следующем шаге?', minutes: 2, steps: M.length, notes: 'Если есть время. Главное: dev у себя, deploy у товарищей и на сервере, reset только у себя. Шаг 4: откройте SQL второй миграции, Prisma для SQLite пересобирает таблицу и переносит старые строки.' },

      { self: 'Проверьте себя до объяснения: DTO отдали Prisma целиком, а клиент прислал лишнее поле id. Попадёт ли оно в базу?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'CRUD', title: 'Лишнее <em>поле</em>', lead: 'data: dto и whitelist из урока 4.', minutes: 1, file: 'products.service.ts',
        code: 'create(dto: CreateProductDto) {\n  return this.prisma.product.create({ data: dto });\n}\n// ValidationPipe({ whitelist: true })\n// POST { "title": "Чай", "price": 60, "id": 999 }',
        question: 'Попадёт ли id 999 в базу?', choices: ['Нет: whitelist убрал id', 'Да, id станет 999', 'Ошибка P2002', 'Ошибка 500'], correct: 0,
        explain: 'whitelist оставляет только поля DTO, а id в CreateProductDto нет. Поэтому DTO можно отдать Prisma целиком: data: dto.',
        notes: 'Голосование до объяснения. Связь с уроком 4: ValidationPipe и whitelist.' },
      { self: 'CRUD это четыре действия с записями: создать, прочитать, изменить, удалить (Create, Read, Update, Delete).\n\nDTO проверяет форму данных, сервис работает с базой. data: dto отдают целиком: ValidationPipe с whitelist уже убрал поля, которых нет в DTO.\n\ncontains ищет по части строки. select оставляет в ответе только перечисленные поля. update без такой записи бросает P2025: переводим её в 404, как на уроке 8.',
        id: 'crud', focus: [[1, 3], [5, 7], [9, 14]], type: 'theory', tag: 'тема 4 из 5', section: 'CRUD', title: 'CRUD: <em>DTO и Prisma</em>',
        lead: 'Создать, прочитать, изменить, удалить.', minutes: 3, file: 'products.service.ts',
        code: 'create(dto: CreateProductDto) {\n  return this.prisma.product.create({ data: dto });\n}\n\nupdate(id: number, dto: UpdateProductDto) {\n  return this.prisma.product.update({ where: { id }, data: dto });\n}                                  // нет такого id: P2025 → 404\n\nlist(search?: string) {\n  return this.prisma.product.findMany({\n    where: { title: { contains: search } },\n    select: { id: true, title: true, price: true },\n  });\n}',
        items: [['data: dto', 'whitelist уже убрал лишнее.', 'DTO — форма данных'], ['P2025', 'Нет такого id: отвечаем 404.', 'not found — не найдено'], ['contains, select', 'Поиск по части строки, нужные поля.', 'select — выбор полей']],
        notes: 'Шаг 2: UpdateProductDto это PartialType(CreateProductDto) из урока 4, все поля необязательные. Шаг 3: search не пришёл (undefined), и Prisma фильтр не применяет: вернутся все товары. В SQLite contains различает регистр русских букв: «ко» не найдёт «Кофе». В PostgreSQL есть mode: "insensitive".' },
      { self: 'Раньше, чтобы добавить три задачи, create вызывали три раза. createMany, updateMany и deleteMany делают это одним запросом.\n\nОни возвращают не записи, а { count }: сколько строк затронуто. Ничего не нашли: count: 0, ошибки P2025 нет.\n\ndeleteMany без where удалит всю таблицу.',
        id: 'batch', focus: [[1, 3], [5, 8], [10, 11]], type: 'theory', tag: 'много сразу', section: 'CRUD', title: 'Много <em>сразу</em>',
        lead: 'Один запрос вместо цикла. В ответе число строк.', minutes: 2, file: 'tasks.service.ts',
        code: '// три задачи одним запросом\nawait prisma.task.createMany({ data: [t1, t2, t3] });\n// → { count: 3 }\n\nawait prisma.task.updateMany({\n  where: { done: false },\n  data: { done: true },\n});                         // → { count: 2 }\n\nawait prisma.task.deleteMany({ where: { done: true } });\n// → { count: 5 } или { count: 0 }: ошибки нет',
        items: [['createMany', 'Ответ { count }, а не записи.', 'count — сколько строк'], ['updateMany', 'Меняет все подходящие строки.', 'batch — пакетом'], ['deleteMany', 'Не нашли: count: 0. Без where: всё.', 'where — условие']],
        notes: 'Массив DTO в теле запроса проверяет ParseArrayPipe({ items: CreateTaskDto }): так в практике шаг 7. Нужен 404, если ничего не нашли: проверьте count сами.' },
      { self: 'Проверьте себя: deleteMany ничего не нашёл. Что он вернёт?', type: 'quiz', vote: true, tag: 'проверка', section: 'CRUD',
        title: 'Ничего <em>не нашли</em>', lead: 'deleteMany без подходящих записей.', minutes: 2, file: 'tasks.service.ts',
        code: 'await prisma.task.deleteMany({\n  where: { done: true },     // таких нет\n});', question: 'Что вернёт deleteMany?',
        choices: ['{ count: 0 }', 'Ошибку P2025', 'null', 'Пустой массив'], correct: 0,
        explain: '…Many не бросают P2025: ничего не нашли, и count: 0. Если нужен 404, проверьте count сами.', notes: 'Голосование. Сравните с разминкой: delete без записи бросает P2025, deleteMany нет.' },

      { self: 'Проверьте себя до объяснения: на фильм ссылаются отзывы. Что будет при delete?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'Мягкое удаление', title: 'Удалить <em>фильм</em>', lead: 'На него ссылаются отзывы.', minutes: 1, file: 'movies.service.ts',
        code: '// у фильма 7 есть отзывы\nawait prisma.movie.delete({ where: { id: 7 } });', question: 'Что будет?',
        choices: ['Ошибка P2003: на него ссылаются', 'Удалится вместе с отзывами', 'Отзывы останутся без фильма', 'Ничего'], correct: 0,
        explain: 'База не даст удалить запись, на которую ссылаются: P2003. Поэтому запись часто не удаляют, а помечают удалённой.', notes: 'Голосование до объяснения. P2003 знаком с урока 8: ссылка на запись.' },
      { self: 'Мягкое удаление: запись остаётся в базе, её не показывают. Поле deletedAt хранит, когда запись удалили; null значит, что запись живая.\n\nУдалить: update с deletedAt: new Date(). Читать: везде where: { deletedAt: null }. Забыли фильтр хоть в одном запросе, и удалённое вернулось.\n\nОдну запись ищут через findFirst с тем же условием. Корзина: deletedAt не null. Вернуть из корзины: update с deletedAt: null.',
        id: 'soft', focus: [[1, 4], [6, 8], [10, 14]], type: 'theory', tag: 'тема 5 из 5', section: 'Мягкое удаление', title: 'Мягкое <em>удаление</em>',
        lead: 'Запись остаётся в базе, её не показывают.', minutes: 3, file: 'movies.service.ts',
        code: '// схема: deletedAt DateTime?   (null: живой)\n// удалить\nprisma.movie.update({ where: { id },\n  data: { deletedAt: new Date() } });\n\n// везде, где читаем\nprisma.movie.findMany({ where: { deletedAt: null } });\nprisma.movie.findFirst({ where: { id, deletedAt: null } });\n\n// корзина и вернуть из неё\nprisma.movie.findMany({\n  where: { deletedAt: { not: null } } });\nprisma.movie.update({ where: { id },\n  data: { deletedAt: null } });',
        items: [['deletedAt', 'Когда удалили. null: запись живая.', 'soft delete — мягкое удаление'], ['Фильтр везде', 'Забыли where, удалённое вернулось.', 'filter — фильтр'], ['Корзина', 'Удалённое видно и можно вернуть.', 'restore — вернуть']],
        notes: 'Связи целы: отзывы и другие ссылки на запись не ломаются. В практике то же через isActive: false, в домашнем задании через deletedAt.' },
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
      { type: 'type', project: 'Парк динозавров', tag: 'проект урока', section: 'Практика', title: 'Проект <em>«Парк динозавров»</em>', lead: 'Печатаете миграцию, сид и мягкое удаление: Рекс сбегает и возвращается.', minutes: 13, self: 'Нажмите «Собрать проект»: код печатают поверх бледного образца, а ответы сервера видны рядом после каждого шага. Ответы записаны с настоящего запуска. В конце проект можно скачать, открыть пульт парка на http://localhost:3000 и добавить своего динозавра.', notes: 'Каждый печатает в своём темпе. На слайде видно, сколько собрал каждый. Ждать всех не нужно: не успели, продолжат дома с того же места. До первого шага откройте «Карту парка»: ответ 500, а в терминале внизу написано, что колонки food в базе нет. Схему поменяли, миграции нет. Скажите, что такой файл обычно пишет migrate dev, сегодня его печатают, чтобы увидеть, что внутри. После третьего шага спросите: «Рекс сбежал, почему он ещё на карте?» Строка на месте, а фильтра при чтении пока нет.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm start: он сам применит миграции. Во втором терминале npm run check:api.\n\nВ классе успевают шаги 1–5. Шаги 6 и 7 доделайте дома.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>каталог, миграции и сид</em>',
        lead: 'В классе шаги 1–5: миграции, сид, DTO, мягкое удаление. Шаги 6 и 7 доделайте дома.', minutes: 22, notes: 'Каждый делает сам по шагам ТЗ, в классе шаги 1–5, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nДальше самостоятельная работа. Домашнее задание ждёт в кабинете.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: задачи. Свои миграции, сид, приоритет, DTO, updateMany и deleteMany.\n\nПосле каждого шага проверяйте запросом. В конце npm run check:api.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>задачи</em>',
        lead: 'Свои миграции, сид, приоритет, DTO, updateMany и deleteMany.', minutes: 10, notes: 'Для тех, кто сделал практику урока раньше. Подглядывать в каталог можно. Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'Сид падает на втором запуске', file: 'src/seed.ts', problem: 'Запустили сид второй раз, и он упал с ошибкой P2002.', ask: 'Как сделать сид повторяемым?', bad: 'await prisma.category.create({\n  data: { name: "Напитки", slug: "drinks" },\n});\n// второй запуск: P2002', good: 'await prisma.category.upsert({\n  where: { slug: "drinks" },\n  update: {},\n  create: { name: "Напитки", slug: "drinks" },\n});', why: 'Сид запускают много раз. upsert находит запись по slug и не создаёт вторую.' },
      { title: 'Обязательное поле в старых данных', file: 'prisma/schema.prisma', problem: 'Добавили обязательное поле description, а migrate dev отказывается: в таблице уже есть товары.', ask: 'Что будет у старых строк в новой колонке?', bad: 'description String   // без ?\n// migrate dev: Added the required column\n// without a default value', good: 'description String?\n// или String @default("")\n\n// дата: текущее время ставит база\ncreatedAt DateTime @default(now())', why: 'У старых строк значения нет. Поле должно быть необязательным или со значением по умолчанию. now() это текущее время.' },
      { title: 'Забыли закоммитить миграцию', lang: 'sh', file: 'терминал', problem: 'У вас всё работает, а у товарища в базе нет новой колонки.', ask: 'Что забыли закоммитить?', bad: 'git add src/ prisma/schema.prisma\n# у товарища: колонки нет', good: 'git add src/ prisma/\n# схема + папка migrations', why: 'Миграции это часть кода. Без них migrate deploy у товарища нечего выполнять.' },
      { title: '«Удалённое» вернулось', file: 'tasks.service.ts', problem: 'Мягко удалили задачу, а она снова в списке.', ask: 'Чего не хватает в запросах чтения?', bad: 'findMany({ orderBy: { id: "asc" } })\n// после мягкого удаления', good: 'findMany({ where: { deletedAt: null },\n  orderBy: { id: "asc" } })', why: 'Запись осталась в таблице. Фильтр deletedAt: null нужен во всех запросах чтения.' },
      { title: 'Удалили всё', file: 'tasks.service.ts', problem: 'Хотели удалить только готовые задачи, а удалились все.', ask: 'Чего не хватает deleteMany?', bad: 'await prisma.task.deleteMany();\n// хотели только готовые', good: 'await prisma.task.deleteMany({\n  where: { done: true },\n});', why: '…Many без where действуют на всю таблицу.' },
      { title: 'Правили старую миграцию', file: 'migration.sql', problem: 'Поправили старую миграцию, и migrate dev пишет «was modified after it was applied».', ask: 'Как правильно менять схему?', bad: '// поменяли migration.sql в …_init\n// migrate dev: The migration was modified\n// after it was applied', good: '// старые миграции не трогаем:\n// новое изменение = новая миграция', why: 'Выполненная миграция уже есть у всех. Меняем схему: пишем следующую.' },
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
      ['Миграции', 'migrate', ['`npm run db:migrate -- --name x`: новая.', 'Папку `prisma/migrations` коммитят.', 'Старые миграции не правим.']],
      ['Команды', 'commands', ['`migrate dev`: у себя, пишет миграцию.', '`migrate deploy`: товарищи и сервер.', '`migrate reset`: только у себя.']],
      ['Сид', 'seed', ['`src/seed.ts`, `prisma.seed` в package.json.', '`upsert`: без дублей и P2002.', 'reset запускает сид сам.']],
      ['CRUD', 'crud', ['DTO → `data: dto`.', '`select`: только нужные поля.', '`contains`: поиск, P2025 → 404.']],
      ['Много сразу', 'batch', ['`createMany`, `updateMany`, `deleteMany`.', 'Ответ: `{ count }`, без P2025.', 'Без where: вся таблица!']],
      ['Мягкое удаление', 'soft delete', ['`deletedAt DateTime?` или `isActive`.', 'Фильтр во всех чтениях.', 'Корзина и восстановление.']],
    ],
    exceptions: [
      'db push не оставляет SQL-файла: команда и сервер не узнают об изменении.',
      'Новое обязательное поле без @default ломает миграцию со старыми строками.',
      'Выполненные миграции не правим, пишем новую.',
      'migrate reset и db push --force-reset стирают данные: не на сервере.',
      'Сид через create падает на втором запуске: нужен upsert.',
      'upsert ищет только по @id или @unique.',
      '…Many-запросы не бросают P2025 и возвращают { count }.',
      'deleteMany и updateMany без where действуют на всю таблицу.',
      'Мягко удалённое вернётся, если забыть фильтр в чтении.',
      'В SQLite contains различает регистр русских букв.',
    ],
  };
})();
