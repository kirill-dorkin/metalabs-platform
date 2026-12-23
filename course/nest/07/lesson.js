/* NestJS #7. Хакатон: Backend MVP
   Переделан 28.11 по эталону TypeScript #1 (Кирилл: «Все презентации до уровня ts 1 урока надо довести. Каждую»): цели на обложке,
   разминки голосованием, «без кода», каждая тема это этап проекта (вопрос классу до, слайд этапа с кодом по строкам, действие после),
   практика это работа над проектом. Темы по навыкам урока: каркас, контракт, ветки, слияние, данные для показа.
   23.12 (Кирилл: «Что бы к каждому уроку было минимум 5 нужных кусков кода»): «данные для показа» стали пятой темой
   с вопросом до (seed.ts, копия в сервисе, nextId), «без кода» сказан прямо, пункты тем короче. */
(() => {
  window.LESSON = {
    track: 'nest', n: 7, title: 'Хакатон: Backend MVP', standard: 2,
    methods: ['Module', 'Controller', 'Injectable', 'ValidationPipe', 'APP_PIPE', 'APP_FILTER', 'APP_GUARD', 'SetMetadata', 'Reflector', 'createParamDecorator', 'PartialType', 'ApiTags', 'ApiSecurity', 'DocumentBuilder'],
    materials: {
      joint: { title: 'Старт проекта: каркас «Кинотеки API»', files: ['src/TASK.ts', 'src/movies/seed.ts', 'src/setup.ts', 'src/check.ts', 'package.json'] },
      solo: { title: 'Фича: отзывы', files: ['src/TASK.ts', 'src/app.module.ts', 'src/movies/movies.module.ts', 'src/common/common.module.ts', 'src/check.ts'] },
      homework: { title: 'Домашнее задание: MVP команды', files: ['src/TASK.ts', 'MVP.md', 'src/app.module.ts', 'src/common/api-key.guard.ts', 'src/check.ts'] },
    },
    platform: {
      homework: `«MVP команды»

Доводим «Кинотеку API» (или свою тему) до MVP по чек-листу MVP.md: изменение и удаление фильмов, пользователь по заголовку x-user с @User() и @Public(), избранное у каждого своё (409 на повтор), сводка /stats из трёх модулей, README. Команда делит шаги по веткам и сливает через Pull Request.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm start — http://localhost:3000, документация — http://localhost:3000/docs
4. Проверка: npm run check:api — сравните строки с «Проверка:» в src/TASK.ts.
5. Проверка типов: npm run check — 0 ошибок.

Что нужно сделать (5 шагов):
• PATCH и DELETE фильмов;
• @Public() и UserGuard + @User();
• модуль избранного;
• GET /stats;
• чек-лист MVP.md и README.

Если что-то забыли — презентации уроков 1–6 или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Собрать общий каркас API до модулей команды', 'scaffold', 'Каркас первым: проверка, ошибки и ключ один раз для всех'],
        ['Отдать фронтенду контракт API в первый час', 'contract', 'Ссылка на /docs нужна фронтенду в первый час, до логики'],
        ['Вести свой модуль в своей ветке', 'branch', 'Своя папка и ветка, в main только PR после двух проверок'],
        ['Разрешить конфликт слияния в общем модуле', 'merge', 'При конфликте в imports оставляют оба модуля'],
        ['Подготовить понятные данные для показа', 'seed', 'В seed.ts понятные примеры: с них начинается каждый запуск'],
      ],
    },
    end: {
      next: 'Prisma: настоящая база данных вместо данных в памяти.',
    },

    // «Без кода» (шаблон движка scene): общий чертёж → дома по нему → общий модуль каркаса
    scene: {
      main: {
        steps: [
          { art: 'plan', label: 'Один чертёж', tag: 'общий план', say: 'Перед стройкой архитектор чертит один план: размер дверей, окон, где вход. Копию получает каждая бригада.' },
          { art: 'houses', label: 'Три дома', names: ['отзывы', 'избранное', 'сводка'], say: 'Три бригады строят свои дома одновременно. Внутри у каждого своё, а двери и окна по общему плану.' },
          { art: 'editor', label: 'Каркас API', lines: ['@Module({ providers: [', '  APP_PIPE, APP_FILTER,', '  APP_GUARD ] })', 'class CommonModule {}'], bad: [2, 2, 22], ok: true, tip: 'для всех модулей',
            say: 'В API так же: капитан один раз пишет общий модуль с проверкой, ошибками и ключом. Модули команды получают их сами.' },
        ],
        sum: 'Сначала общий каркас для всех, потом каждый пишет свой модуль.',
        term: 'scaffold — каркас проекта',
      },
    },

    guess: {
      // думаем ДО объяснения: у каждой карточки вопрос и пояснение «почему»
      contract: {
        prompt: 'что будет?', cols: 2, lang: 'sh', file: '/docs',
        items: [
          ['GET /movies готов\nGET /movies/{id}/reviews ещё пишут', 'начинает сразу', 'boolean', 'Может ли фронтенд начать?', 'В /docs видны пути и поля ответа. Фронтенд верстает по ним, пока бэкенд дописывает логику.'],
          ['movies  → { items, total, page, pages }\nreviews → [ … ]', 'два разбора', 'error', 'Что не так?', 'У списков разный формат, а фронтенду нужен один. Формат решают в первые 10 минут.'],
          ['POST /movies\nAuthorize не заполнен', '401', 'error', 'Что ответит сервер?', 'Ключ `x-api-key` Swagger отправит только после кнопки Authorize.'],
          ['404 movies  → { error: { … } }\n404 reviews → { error: { … } }', 'один разбор', 'boolean', 'Сколько разборов ошибок у фронтенда?', 'Фильтр ошибок из каркаса один на все модули: фронтенд пишет один разбор.'],
        ],
      },
      branch: {
        prompt: 'кто пишет?', cols: 2, lang: 'sh', file: 'kinoteka-api',
        items: [
          ['src/common/common.module.ts', 'капитан', 'element', 'Кто пишет этот файл?', 'Общий каркас делает капитан в первые полчаса: остальные строят на нём.'],
          ['src/reviews/reviews.service.ts', 'участник 1', 'string', 'Кто пишет этот файл?', 'Свой модуль в своей папке и своей ветке feature/reviews.'],
          ['src/app.module.ts', 'все', 'error', 'Кто пишет этот файл?', 'Сюда каждый добавляет свой модуль в imports: здесь бывает конфликт.'],
          ['git push origin main', 'нельзя', 'error', 'Так можно?', 'В main попадает только Pull Request после ревью и двух проверок.'],
        ],
      },
      merge: {
        prompt: 'что будет?', cols: 2, file: 'app.module.ts',
        items: [
          ['imports: [CommonModule, MoviesModule]\n// ReviewsModule потерялся', '404', 'error', 'Что ответит GET /movies/1/reviews?', 'Модуль не подключён: Nest не знает его маршрутов.'],
          ['imports: [CommonModule, MoviesModule,\n  ReviewsModule, FavoritesModule]', '200', 'boolean', 'Что ответит GET /movies/1/reviews?', 'Оба модуля подключены: маршруты обоих работают.'],
          ['<<<<<<< HEAD\n  ReviewsModule,\n=======\n  FavoritesModule,', 'не соберётся', 'error', 'Что скажет npm start?', 'Пометки конфликта остались в коде: TypeScript не соберёт файл.'],
          ['// после merge в main\n// никто не сделал git pull', 'на старом main', 'string', 'На каком коде работает команда?', 'После merge каждый делает `git pull`, иначе пишет код на старом main.'],
        ],
      },
      seed: {
        prompt: 'что будет?', cols: 2, file: 'Кинотека API',
        items: [
          ['// npm start, первый запрос\nGET /movies', 'total: 5', 'boolean', 'Сколько фильмов всего?', 'Сервис начинает с фильмов из `seed.ts`, их там пять.'],
          ['// в seed.ts 5 фильмов\nPOST /movies  Курманжан датка', '#6', 'string', 'Какой id у нового фильма?', 'Номера 1–5 заняты фильмами из seed. Счётчик `nextId` начинается с 6.'],
          ['POST /movies  Курманжан датка → 201\n// сервер перезапустили\nGET /movies/6', '404', 'error', 'Что ответит сервер?', 'Данные живут в памяти. После перезапуска снова только пять фильмов из `seed.ts`.'],
          ['{ id: 1, title: "test123" },\n{ id: 2, title: "asdf" },', 'ничего', 'error', 'Что поймёт зритель на демо?', 'На показе смотрят на данные. «Белый пароход» понятен всем, «test123» нет.'],
        ],
      },
    },

    slides: [
      { self: 'Хакатон: команда за один день собирает API «Кинотеки». MVP (минимальный рабочий продукт) это самая маленькая версия, которую уже можно показать: фильмы, отзывы, документация. Новой теории нет: всё из уроков NestJS #1–6 в одном проекте.\n\nНа обложке этапы проекта, которые вы научитесь вести. В конце урока вернётесь к этому списку и проверите себя.\n\nДля практики нужен Node.js 18 или новее: проверьте в терминале node -v.', type: 'cover', section: 'Начало', minutes: 1,
        notes: 'Прочитайте вслух 5 пунктов: это этапы дня хакатона. Скажите сразу: каркас сегодня делаем все вместе в практике урока, дальше каждый пишет свой модуль. Команды по 3–4 человека соберите до урока.' },
      { self: 'Разминка по уроку NestJS #4: ValidationPipe с whitelist и forbidNonWhitelisted не пускает поле, которого нет в DTO. Сервер отвечает 400.\n\nНа хакатоне эту проверку ставят один раз в общем каркасе, и она работает во всех модулях команды.', type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>проверку DTO</em>', lead: 'Урок NestJS #4: ValidationPipe.', minutes: 2,
        code: '// ValidationPipe({ whitelist: true, forbidNonWhitelisted: true })\n// POST /movies\n{ "title": "Джамиля", "year": 1969, "genre": "drama", "isAdmin": true }', question: 'Что ответит сервер?', choices: ['201: фильм создан', '400: поле isAdmin лишнее', '201, isAdmin сохранится', '500: ошибка сервера'], correct: 1,
        explain: 'Поля isAdmin нет в DTO, и forbidNonWhitelisted отвечает 400. Сегодня такую проверку ставим один раз в общем каркасе: она работает во всех модулях команды.', notes: 'Голосование с устройств. Спросите: «где в проекте должна стоять эта проверка, если модулей пять?»' },
      { self: 'Разминка по уроку NestJS #3: модуль отзывов просит MoviesService, а MoviesModule его не отдал (нет exports). Nest при запуске пишет «can\'t resolve dependencies».\n\nНа хакатоне модули пишут разные люди: забыл капитан, а ошибку видит участник.', type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>модули</em>', lead: 'Урок NestJS #3: exports и imports.', minutes: 2,
        code: '// movies.module.ts\n@Module({ providers: [MoviesService] })\nexport class MoviesModule {}\n\n// reviews.module.ts: ReviewsService просит MoviesService\n@Module({ imports: [MoviesModule], providers: [ReviewsService] })\nexport class ReviewsModule {}', question: 'Что скажет Nest при запуске?', choices: ['Всё запустится', 'Nest can\'t resolve dependencies', 'GET /reviews ответит 404', 'TypeScript не соберёт проект'], correct: 1,
        explain: 'MoviesModule не отдал сервис: нужен exports: [MoviesService]. В команде такую ошибку видит участник, хотя забыл капитан. Сегодня разберём, как работать вместе и не мешать друг другу.', notes: 'Если ошиблись: «imports берёт только то, что модуль отдал в exports». Обе разминки про одно: в команде общее делают один раз и для всех.' },

      // ── без кода
      { self: 'Backend MVP начинают с общего каркаса: один модуль задаёт проверку, ошибки и ключ для всех. Потом каждый пишет свой модуль, и модули стыкуются: у всех одна проверка и один формат ошибок.\n\nТак строят дома по одному чертежу.\n\nЛистайте шаги кнопкой «Следующий шаг».', type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Backend MVP: <em>сначала общий каркас</em>', lead: 'Каркас пишут один раз, модули команды встают на него.', minutes: 2,
        notes: 'Без кода. Спросите: «что будет, если каждая бригада нарисует свой чертёж?» Дома не сойдутся. Так и в API: пять модулей с разными проверками и ошибками.' },

      { self: 'В уроках 4 и 5 APP_PIPE, APP_FILTER и APP_GUARD стояли в AppModule. В команде их выносят в отдельный общий модуль CommonModule: это каркас (основа, на которой стоят все модули).\n\nAPP_PIPE: ValidationPipe проверяет тело каждого запроса во всех модулях. APP_FILTER: все ошибки приходят в одном виде `{ error }`. APP_GUARD: читать можно всем, менять только с ключом x-api-key.\n\nAppModule подключает CommonModule один раз. Модуль отзывов или избранного ничего из этого не настраивает: правила уже работают. Пока каркаса нет, модули не начинают: иначе у каждого будет своя проверка и свои ошибки.', id: 'scaffold', focus: [[2, 6], [7, 8], [12, 14]], type: 'theory', tag: 'тема 1 из 5', section: 'Каркас', title: 'Каркас <em>первым</em>', lead: 'Общее пишут до модулей команды.', minutes: 3,
        file: 'common.module.ts', code: '// common/common.module.ts: общее для всех модулей\nconst validation = new ValidationPipe({\n  whitelist: true, forbidNonWhitelisted: true });\n@Module({\n  providers: [\n    { provide: APP_PIPE, useValue: validation },\n    { provide: APP_FILTER, useClass: HttpErrorFilter },\n    { provide: APP_GUARD, useClass: ApiKeyGuard },\n  ],\n})\nexport class CommonModule {}\n// app.module.ts: каркас подключают один раз\n@Module({ imports: [CommonModule, MoviesModule] })\nexport class AppModule {}',
        items: [['Проверка', '`APP_PIPE` проверяет тело в каждом модуле.', 'global pipe — общая проверка'], ['Ошибки и ключ', '`APP_FILTER` и `APP_GUARD` на всё приложение.', 'guard — охранник'], ['Один раз', '`CommonModule` подключают в AppModule.', 'scaffold — каркас']],
        notes: 'Мостик: «в уроке 4 APP_PIPE стоял прямо в AppModule. Сейчас то же самое, только в отдельном модуле, который пишет один человек». Спросите: «что будет, если каждый сам поставит ValidationPipe в своём контроллере?» Пять настроек и пять форматов ошибок. Каркас делает капитан, сегодня все вместе в практике урока (шаги 1–4 TASK.ts).' },
      { self: 'Проверьте себя: каркас с APP_PIPE уже в main, участник пишет модуль отзывов. Нужен ли ему свой ValidationPipe в контроллере?', type: 'quiz', vote: true, tag: 'проверка', section: 'Каркас', title: 'Нужен ли <em>свой pipe</em>?', lead: 'Каркас уже в main. Участник пишет модуль отзывов.', minutes: 2,
        code: '// reviews/reviews.controller.ts\n@Post(":id/reviews")\ncreate(@Param("id", ParseIntPipe) id: number,\n       @Body() dto: CreateReviewDto) {\n  return this.reviews.create(id, dto);\n}', question: 'Нужно ли ставить ValidationPipe в этом контроллере?', choices: ['Нет: APP_PIPE уже проверяет DTO', 'Да, в каждом контроллере', 'Да, ещё раз в main.ts', 'Нет: DTO не проверяют'], correct: 0,
        explain: 'APP_PIPE из CommonModule работает для всех маршрутов приложения. Участник пишет только DTO с декораторами, проверка уже есть.', notes: 'Голосование. Если выбрали «Да»: вернитесь на прошлый слайд и покажите строку с APP_PIPE.' },

      { self: 'Это новый для вас взгляд: что фронтенд видит в /docs, пока бэкенд ещё пишет код. Подумайте над каждой карточкой и только потом откройте её.', type: 'guess', demo: 'contract', tag: 'как думаете', section: 'Контракт', title: 'Сможет ли <em>фронтенд</em>?', lead: 'Бэкенд ещё пишет модули. Скажите свой вариант, потом откроем.', minutes: 2,
        notes: 'Не открывайте сразу: пусть 2–3 человека скажут версии. Главная карточка первая: фронтенд не ждёт, он работает по /docs.' },
      { self: 'Контракт это договор с фронтендом: какие пути есть, какие поля в ответах, как выглядит ошибка. Его записывают в Swagger, страница /docs.\n\nСписки и ошибки во всех модулях команды одного формата: фронтенд пишет один разбор.\n\naddApiKey добавляет в /docs кнопку Authorize, а @ApiSecurity помечает маршрут: для него Swagger отправит ключ. Так фронтенд пробует запросы с ключом прямо в браузере. Ссылку на /docs отдают в первый час, даже если логика не дописана.', id: 'contract', focus: [[1, 3], [5, 10], [12, 13]], type: 'theory', tag: 'тема 2 из 5', section: 'Контракт', title: 'Контракт <em>в /docs</em>', lead: 'Договор о путях и полях.', minutes: 3,
        file: 'setup.ts', code: '// одинаково во всех модулях команды\n// список → { items, total, page, pages }\n// ошибка → { error: { status, message, path } }\n\nconst config = new DocumentBuilder()\n  .setTitle("Кинотека API")\n  .addApiKey({ type: "apiKey", name: "x-api-key",\n    in: "header" }, "key")\n  .build();\n// SwaggerModule.setup("docs", …): страница /docs\n\n@ApiSecurity("key") @Post()\ncreate(@Body() dto: CreateMovieDto) {}',
        items: [['Один формат', 'Списки и ошибки одинаковые везде.', 'API contract — договор'], ['/docs', 'Ссылку отдают в первый час.', 'Swagger — документация API'], ['Ключ', '`addApiKey`: кнопка, `@ApiSecurity`: маршрут.', 'security scheme — схема ключа']],
        notes: 'Формат решает капитан в первые 10 минут. Спор дольше 2 минут: решает капитан. Если в группе есть команда с фронтендом из React #8, пусть возьмут ту же тему: потом соединим.' },
      { self: 'Попробуйте сами: в /docs нужна кнопка Authorize, а POST /movies должен отправлять ключ. Что вписать вместо пропусков?\n\nПотом откройте решение и сравните.', type: 'try', tag: 'пропуски', section: 'Контракт', title: 'Кнопка <em>Authorize</em>', lead: 'Скажите, что вписать вместо каждого ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// в /docs нужна кнопка Authorize:\n// ключ x-api-key в заголовке.\n// POST /movies отправляет ключ.']], file: 'setup.ts и movies.module.ts', task: 'Что вписать, чтобы Swagger отправлял ключ для POST /movies?',
        how: 'const config = new DocumentBuilder()\n  .setTitle("Кинотека API")\n  .___({ type: "apiKey", name: "x-api-key",\n    in: "header" }, "key")\n  .build();\n\n@___("key") @Post()\ncreate(@Body() dto: CreateMovieDto) {}',
        answer: 'const config = new DocumentBuilder()\n  .setTitle("Кинотека API")\n  .addApiKey({ type: "apiKey", name: "x-api-key",\n    in: "header" }, "key")\n  .build();\n\n@ApiSecurity("key") @Post()\ncreate(@Body() dto: CreateMovieDto) {}',
        lines: [['.addApiKey(…, "key")', 'описывает ключ: заголовок x-api-key и название схемы key.'], ['@ApiSecurity("key")', 'помечает маршрут: Swagger отправит для него ключ из Authorize.']],
        notes: 'Доп. вопрос: «что будет, если забыть @ApiSecurity?» Authorize заполнен, а POST всё равно 401: этот вопрос будет в тесте урока.' },

      { self: 'Новый вопрос: кто в команде пишет каждый файл. Подумайте над каждой карточкой и только потом откройте её.', type: 'guess', demo: 'branch', tag: 'как думаете', section: 'Ветки', title: 'Чей это <em>файл</em>?', lead: 'Команда из трёх человек. Скажите свой вариант, потом откроем.', minutes: 2,
        notes: 'Пусть команды ответят хором. Главная карточка третья: app.module.ts общий, в нём будет конфликт (тема 4).' },
      { self: 'У каждого в команде своя папка и своя ветка: модуль, человек, ветка. Чужие файлы не трогаем, общий файл один: app.module.ts.\n\nПеред Pull Request две проверки: npm run check (типы) и npm run check:api (ответы API). Второй человек смотрит код и пробует запросы в /docs, потом merge в main.\n\nЗа 30 минут до демо новые фичи не начинают: только исправления, данные и README.', id: 'branch', focus: [[1, 4], [5, 8], [10, 11]], type: 'theory', tag: 'тема 3 из 5', section: 'Ветки', title: 'Модуль, <em>человек, ветка</em>', lead: 'В main только проверенное.', minutes: 3, lang: 'sh', codeTitle: 'Проект и ветки',
        code: [['Папка проекта', 'src/common/      капитан, 0:00\nsrc/movies/      капитан, 0:30\nsrc/reviews/     участник 1 · feature/reviews\nsrc/favorites/   участник 2 · feature/favorites'], ['Терминал участника 1', '$ git checkout -b feature/reviews\n$ npm run check && npm run check:api\n$ git push -u origin feature/reviews\n# GitHub: Pull Request → ревью → merge в main\n\n# 2:30 стоп новым фичам: только исправления\n# 3:00 демо через /docs']],
        items: [['Свой модуль', 'Своя папка и своя ветка.', 'feature branch — ветка фичи'], ['Pull Request', 'Две проверки, потом ревью.', 'code review — проверка кода'], ['Стоп фичам', 'За 30 минут до демо.', 'feature freeze — заморозка']],
        notes: 'Тот же процесс, что в React #8 и Git #3, только проверка check:api. Перед PR: git pull origin main. Сломанное демо хуже, чем на одну фичу меньше.' },
      { self: 'Попробуйте сами: модуль отзывов готов, его нужно довести до main. Что вписать вместо пропусков?\n\nПотом откройте решение и сравните.', type: 'try', tag: 'пропуски', section: 'Ветки', title: 'Путь <em>до main</em>', lead: 'Скажите, что вписать вместо каждого ___. Потом откроем решение.', minutes: 2, lang: 'sh',
        code: [['задача', '# модуль отзывов пишут в своей ветке,\n# потом проверки и запрос на слияние']], file: 'Терминал', task: 'Участник пишет модуль отзывов. Что вписать вместо пропусков?',
        how: 'git checkout ___ feature/reviews\n# …пишем модуль…\nnpm run check && npm run ___\ngit push -u origin ___\n# GitHub: ___ → ревью → merge',
        answer: 'git checkout -b feature/reviews\n# …пишем модуль…\nnpm run check && npm run check:api\ngit push -u origin feature/reviews\n# GitHub: Pull Request → ревью → merge',
        lines: [['checkout -b', 'создаёт свою ветку и переходит в неё.'], ['check:api', 'сверяет ответы API со строками «Проверка:».'], ['push … feature/reviews', 'отправляет ветку на GitHub, main не трогаем.'], ['Pull Request', 'запрос на слияние: второй человек смотрит и сливает.']],
        notes: 'Спросите: «почему не git push origin main?» В main только то, что посмотрел второй человек.' },

      { self: 'Две ветки слили в main. Что ответит сервер? Подумайте над каждой карточкой и только потом откройте её.', type: 'guess', demo: 'merge', tag: 'как думаете', section: 'Слияние', title: 'Что будет <em>после merge</em>?', lead: 'Две ветки слили в main. Скажите свой вариант, потом откроем.', minutes: 2,
        notes: 'Пусть сначала скажут, чем отличаются первые две карточки: одной строкой в imports.' },
      { self: 'Обе ветки дописали свой модуль в imports файла app.module.ts. Git не знает, какую строку оставить, и показывает обе между пометками <<<<<<< и >>>>>>>.\n\nНужны оба модуля: оставляем оба подключения, пометки git удаляем. Потеряете один, и его маршруты ответят 404.\n\nЕсли второй модуль берёт сервис первого, первый отдаёт его: exports: [MoviesService].', id: 'merge', focus: [[1, 6], [8, 10], [12, 14]], type: 'theory', tag: 'тема 4 из 5', section: 'Слияние', title: 'Конфликт <em>в app.module.ts</em>', lead: 'Обе ветки дописали imports.', minutes: 3,
        file: 'app.module.ts', code: '// app.module.ts: обе ветки дописали свой модуль\n<<<<<<< HEAD\n  imports: [CommonModule, MoviesModule, ReviewsModule],\n=======\n  imports: [CommonModule, MoviesModule, FavoritesModule],\n>>>>>>> feature/favorites\n\n// решение: оба подключения, пометки git удалены\n  imports: [CommonModule, MoviesModule,\n    ReviewsModule, FavoritesModule],\n\n// movies.module.ts: сервис отдан другим модулям\n@Module({ providers: [MoviesService],\n  exports: [MoviesService] })',
        items: [['Конфликт', 'Git показывает обе версии.', 'merge conflict — конфликт'], ['Обе строки', 'Оба модуля в imports, пометки удаляем.', 'resolve — разрешить конфликт'], ['exports', 'MoviesModule отдаёт сервис модулю отзывов.', 'exports — что модуль отдаёт']],
        notes: 'Конфликт решают вдвоём, вслух. После merge все делают git pull. Покажите в VS Code кнопки «Accept Both Changes» над конфликтом.' },
      { self: 'Проверьте себя: в ветке отзывы работали, а после merge в main GET /movies/1/reviews отвечает 404. Почему?', type: 'quiz', vote: true, tag: 'проверка', section: 'Слияние', title: 'Почему <em>404</em>?', lead: 'В ветке отзывы работали. После merge в main нет.', minutes: 2,
        code: '// app.module.ts в main после merge\n@Module({\n  imports: [CommonModule, MoviesModule, FavoritesModule],\n})\nexport class AppModule {}\n// GET /movies/1/reviews → 404', question: 'Почему отзывы отвечают 404?', choices: ['При конфликте потеряли ReviewsModule', 'Нужно перезапустить git', 'Swagger не обновился', 'Сломался ValidationPipe'], correct: 0,
        explain: 'При конфликте оставили одну строку, и ReviewsModule пропал из imports. Nest не знает его маршрутов, поэтому 404. Вернуть модуль в imports.', notes: 'Голосование. Если разброс: минута с соседом и переголосовать.' },

      { self: 'Последний вопрос перед практикой: откуда у API данные сразу после запуска и куда они деваются после перезапуска. Подумайте над каждой карточкой и только потом откройте её.', type: 'guess', demo: 'seed', tag: 'как думаете', section: 'Данные', title: 'Сколько <em>фильмов</em>?', lead: 'Базы данных пока нет: фильмы живут в памяти сервера.', minutes: 2,
        notes: 'Главная карточка третья: многие думают, что добавленный фильм сохранится. Спросите: «где лежал фильм 6, пока сервер работал?» В памяти процесса. Базу подключим на следующем уроке (Prisma).' },
      { self: 'Начальные данные (seed) это файл с примерами, с которых API стартует. В «Кинотеке» это src/movies/seed.ts: массив MOVIES из пяти фильмов. Названия настоящие, «Белый пароход» и «Джамиля»: на демо зритель сразу понимает, что видит. Записи «test123» и «asdf» он не поймёт.\n\nСервис берёт копию: `MOVIES.map((m) => ({ ...m }))`. POST и PATCH меняют только копию, а MOVIES остаётся образцом. В файл seed.ts сервер ничего не записывает. Копия живёт в памяти, поэтому после перезапуска снова ровно пять фильмов, и прогон демо всегда одинаковый. Нужное для показа кладут в seed.ts, а не добавляют руками перед демо.\n\nСчётчик nextId начинается с 6: номера 1–5 заняты фильмами из seed.', id: 'seed', focus: [[1, 6], [8, 11], [12, 12]], type: 'theory', tag: 'тема 5 из 5', section: 'Данные', title: 'Данные <em>для показа</em>', lead: 'Каждый запуск начинается с seed.', minutes: 3,
        file: 'seed.ts и movies.service.ts', code: '// movies/seed.ts: понятные данные для показа\nexport const MOVIES = [\n  { id: 1, title: "Белый пароход", year: 1976, genre: Genre.Drama },\n  { id: 2, title: "Мульти-пульти", year: 2015, genre: Genre.Cartoon },\n  // … ещё 3 фильма, всего 5\n];\n\n// movies/movies.service.ts\nexport class MoviesService {\n  // копия: MOVIES остаётся образцом\n  private movies: Movie[] = MOVIES.map((m) => ({ ...m }));\n  private nextId = 6; // 1–5 заняты фильмами из seed\n}',
        items: [['Понятные данные', 'Настоящие названия, а не «test123».', 'seed — начальные данные'], ['Копия', 'Перезапуск снова берёт 5 из seed.', 'in-memory — в памяти'], ['Новый id', 'Счётчик идёт после seed.', 'id — номер записи']],
        notes: 'Мостик к следующему уроку: «данные в памяти пропадают при перезапуске, поэтому на демо сервер не перезапускают посреди показа. В уроке 8 подключим Prisma и настоящую базу». Перед практикой попросите всех набрать node -v (нужен 18 или новее). Команды запуска стоят на слайде практики: npm install один раз, npm start, npm run check:api.' },

      { self: 'Шесть типичных ошибок командного API. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.\n\nИменно они случаются, когда модули разных людей сливаются в один проект.', type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не работает</em>?', lead: 'Сначала читаем ответ или сообщение Nest, потом исправляем.', minutes: 3,
        notes: 'Сообщение Nest при запуске читаем первым: в нём имя модуля и сервиса.' },
      { type: 'type', tag: 'на время', section: 'Практика', title: 'Печатаем <em>код</em>', lead: 'Код из тем урока: наберите его сами и сравните с прошлым разом.', minutes: 5, self: "Наберите код в поле под ним, пока идёт время. Ещё не набранное — бледное, верно набранное — ярким цветом, ошибка — красным. Отступы в начале строк можно не ставить. Результат — знаков в минуту: в следующий раз сравните с собой.", notes: 'Выберите время на код (− и +) и нажмите «Старт» — у всех пойдёт время; самим печатать не нужно. Под кодом видно, кто сколько набрал. «Закончить» — остановить раньше, «Следующий код» — дальше. Цель — привычка печатать код быстро, а не соревнование: результат каждый видит только свой.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm start.\n\nПосле каждого шага: Ctrl+S → npm start → npm run check:api и сверьте строки с «Проверка:» в TASK.ts. В конце откройте /docs.', type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Каркас <em>«Кинотеки API»</em>', lead: 'Настройки, общий модуль, фильмы страницами, ошибки, ключ и /docs.', minutes: 30,
        notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md. После шага 5 скажите: это и есть каркас капитана, дальше каждый пишет свой модуль в своей ветке.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока. Дальше дополнительное задание и домашнее: MVP команды.', type: 'end', section: 'Итог', minutes: 3,
        notes: 'Пусть каждый про себя ответит на 5 пунктов. Потом тест урока. Домашка: довести MVP по чек-листу MVP.md, работа по веткам.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).', type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>', lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1,
        notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md). Это и чек-лист хакатона.' },
      { self: 'Дополнительное задание: свой модуль отзывов на готовом каркасе. Отзывы к фильму, рейтинг, удаление с ключом, новые пути в /docs.\n\nДелайте в своей ветке feature/reviews. После каждого шага npm run check:api.', type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>модуль отзывов</em>', lead: 'Свой модуль на готовом каркасе: отзывы, рейтинг, удаление.', minutes: 15,
        notes: 'Для тех, кто сделал практику урока раньше. Каждый в своей ветке, капитан принимает PR. Не успели: дома по желанию.' },
    ],

    bugs: [
      { title: 'Модуль не видит сервис', file: 'модули фильмов и отзывов', problem: 'ReviewsModule не получает сервис фильмов: «can\'t resolve dependencies».', ask: 'Отдал ли MoviesModule сервис?', bad: '// reviews.module.ts\nimports: [MoviesModule]\n// Nest can\'t resolve dependencies\n// of the ReviewsService (?)', good: '// movies.module.ts\nexports: [MoviesService]', why: 'Капитан забыл отдать сервис, а ошибку видит участник.' },
      { title: 'Пути 404 после merge', problem: 'После слияния веток все пути отзывов отвечают 404.', ask: 'Куда пропал ReviewsModule?', bad: '// app.module.ts после конфликта\nimports: [CommonModule, MoviesModule]\n// ReviewsModule потерялся', good: 'imports: [CommonModule, MoviesModule,\n  ReviewsModule, FavoritesModule]', why: 'При конфликте оставили одну строку. Сохраняйте обе.' },
      { title: 'Каждый со своей проверкой', file: 'модули команды', problem: 'Фронтенд не понимает ответы: у каждой фичи свой формат ошибок.', ask: 'Что команде нужно было сделать первым?', bad: '// reviews: свой ValidationPipe\n// favorites: свои ошибки { msg }\n// фронтенд не понимает ответы', good: '// CommonModule: APP_PIPE, APP_FILTER\n// один раз для всех модулей', why: 'Каркас первым, иначе у команды пять форматов.' },
      { title: 'Фильм пропал перед демо', file: 'Кинотека API', problem: 'Утром добавили фильм через POST, к демо перезапустили сервер, и фильма нет.', ask: 'Где живут данные, пока нет базы?', bad: '// POST /movies → #6 Курманжан датка\n// сервер перезапустили\nGET /movies/6 // 404', good: '// movies/seed.ts\n{ id: 6, title: "Курманжан датка",\n  year: 2014, genre: Genre.Drama },\n// movies.service.ts: nextId = 7', why: 'Данные в памяти: запуск начинается с seed. Нужное для показа кладут в seed.ts и сдвигают nextId.' },
      { title: 'Ключ в /docs не работает', file: 'movies.module.ts', problem: 'В /docs заполнили Authorize, а запрос всё равно 401.', ask: 'Для каких маршрутов Swagger отправляет ключ?', bad: '@Post() create(…)\n// Authorize заполнен, всё равно 401', good: '@ApiSecurity("key") @Post() create(…)\n// + addApiKey(…, "key") в DocumentBuilder', why: 'Swagger отправляет ключ только для помеченных маршрутов.' },
      { title: 'Новая фича за 15 минут', file: 'план хакатона', problem: 'За 15 минут до демо добавили новую фичу, и демо упало с 500.', ask: 'Что важнее перед показом?', bad: '// 2:45 «давайте ещё поиск по актёрам»\n// 3:00 demo: 500', good: '// 2:30 стоп фичам\n// исправления, seed, README', why: 'Сломанное демо хуже, чем на одну фичу меньше.' },
    ],

    practice: {
      joint: {
        title: 'Каркас «Кинотеки API»', files: 'src/TASK.ts',
        tasks: [
          ['Настройки', 'setupApp', 'helmet · CORS · /docs'],
          ['Жив ли', '/health', 'проверка'],
          ['Общий модуль', 'APP_PIPE', 'ValidationPipe'],
          ['Фильмы', 'страницы', 'genre · q'],
          ['Ошибки', 'APP_FILTER', '{ error }'],
          ['Создать', 'APP_GUARD', 'ключ'],
          ['Контракт', '/docs', 'Authorize'],
          ['main', 'commit', 'каркас готов'],
        ],
      },
      solo: {
        title: 'Фича: отзывы', files: 'src/TASK.ts',
        tasks: [
          ['Ветка', 'feature/reviews', 'git'],
          ['Модуль', 'imports Movies', '404'],
          ['Написать', 'DTO', 'rating 1–5'],
          ['Рейтинг', 'avg', 'GET'],
          ['Удалить', '204', 'ключ'],
          ['Контракт', '/docs', 'новые пути'],
          ['Проверка', 'check:api', '10 строк'],
          ['PR', 'ревью', 'merge'],
        ],
      },
    },

    glossary: [
      ['Минимальный продукт', 'MVP', '«эм-ви-пи»', 'MVP.md'],
      ['Каркас проекта', 'scaffold', '«скаффолд»', 'setup + common'],
      ['Договор с фронтендом', 'API contract', '«контракт»', '/docs'],
      ['Проверка «жив ли сервер»', 'health check', '«хелсчек»', 'GET /health'],
      ['Ветка фичи', 'feature branch', '«фича-бранч»', 'feature/reviews'],
      ['Запрос на слияние', 'pull request', '«пул-реквест»', 'PR'],
      ['Проверка кода', 'code review', '«код-ревью»', 'второй человек'],
      ['Конфликт слияния', 'merge conflict', '«мёрдж конфликт»', 'app.module.ts'],
      ['Начальные данные', 'seed', '«сид»', 'seed.ts'],
      ['Схема безопасности', 'security scheme', '«секьюрити»', 'addApiKey'],
      ['Заморозка фич', 'feature freeze', '«фича фриз»', 'за 30 минут'],
      ['Демонстрация', 'demo', '«демо»', '/docs → Try it out'],
    ],

    summary: [
      ['Каркас', 'scaffold', ['`setupApp`: helmet, CORS, Swagger.', '`CommonModule`: APP_PIPE, APP_FILTER, APP_GUARD.', '`GET /health`.']],
      ['Ресурс', 'CRUD', ['Список страницами + фильтры.', 'Один · создать · PATCH · DELETE 204.', 'DTO на вход, правила в сервисе.']],
      ['Связи', 'modules', ['Второй модуль: exports → imports.', 'Действия пользователя: `@User()`, `@Public()`.', 'Сводка `/stats` из нескольких модулей.']],
      ['Контракт', 'docs', ['Один формат списков и ошибок.', '`/docs` фронтенду в первый час.', '`@ApiSecurity` + `addApiKey`.']],
      ['Команда', 'team', ['Один модуль, один человек, одна ветка.', 'check + check:api перед PR.', 'После merge сразу git pull.']],
      ['Демо', 'demo', ['Путь пользователя через /docs.', 'Понятные данные в seed.', 'README: запуск, ключ, /docs.']],
    ],
    exceptions: [
      'Без каркаса каждый сделает свою проверку и свои ошибки.',
      'Капитан забыл exports, и ошибку видят все участники.',
      'Конфликт в app.module.ts: оставляйте обе строки imports.',
      'После merge модули без imports в AppModule отвечают 404.',
      'Фронтенд на другом порту: добавьте его в CORS.',
      'Ключ в /docs работает только для маршрутов с @ApiSecurity.',
      'Данные в памяти пропадают при перезапуске: нужное для демо кладут в seed.ts.',
      'За 30 минут до демо только исправления.',
      'Спор дольше двух минут решает капитан.',
      'На демо показывают путь пользователя по /docs.',
    ],
  };
})();
