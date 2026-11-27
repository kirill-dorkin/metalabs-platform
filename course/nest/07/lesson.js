/* NestJS #7. Хакатон: Backend MVP */
(() => {
  const ALL = ['каркас: helmet, CORS, проверка, ошибки', 'главный ресурс: CRUD', 'контракт /docs отдан фронтенду', 'второй модуль (отзывы)', 'пользователь: избранное', 'сводка /stats', 'README и демо-данные'];
  // h — время, who — кто что делает, done — сколько пунктов чек-листа готово, paths — пути в /docs
  const P = [
    { h: '0:00', who: [['Капитан', 'каркас: setup.ts, CommonModule, /health'], ['Все', 'выбор темы, MVP.md']], done: 1, paths: ['/health'], say: 'Первым — каркас. Пока его нет, остальные не начинают: иначе каждый настроит проверку и ошибки по-своему.' },
    { h: '0:30', who: [['Капитан', 'MoviesModule: список, один, создать'], ['Остальные', 'читают каркас, пишут DTO своих модулей']], done: 2, paths: ['/health', '/movies', '/movies/{id}'], say: 'Главный ресурс — первым, на нём держится всё остальное.' },
    { h: '1:00', who: [['Капитан', 'merge в main, ссылка /docs фронтенду'], ['Фронтенд', 'начинает по /docs, не ждёт']], done: 3, paths: ['/health', '/movies', '/movies/{id}'], say: 'Контракт отдан: фронтенд работает по /docs, даже если не всё готово.' },
    { h: '1:30', who: [['Участник 1', 'ветка feature/reviews'], ['Участник 2', 'ветка feature/favorites'], ['Капитан', 'ревью, PATCH и DELETE фильмов']], done: 3, paths: ['/health', '/movies', '/movies/{id}', '/movies/{id}/reviews', '/favorites'], say: 'Модули — параллельно, каждый в своей ветке и своей папке. Конфликт возможен только в app.module.ts.' },
    { h: '2:00', who: [['Капитан', 'merge двух PR'], ['Участник 1', 'GET /stats']], done: 5, paths: ['/health', '/movies', '/movies/{id}', '/movies/{id}/reviews', '/favorites', '/stats'], say: 'Фичи слиты — сводка /stats собирает данные из трёх модулей.' },
    { h: '2:30', who: [['Все', 'стоп новых фич: только исправления'], ['Участник 2', 'README, seed с понятными данными']], done: 7, paths: ['/health', '/movies', '/movies/{id}', '/movies/{id}/reviews', '/favorites', '/stats'], say: 'За 30 минут до демо новое не начинаем. Проверяем, чистим данные, пишем README.' },
    { h: '3:00', who: [['Команда', 'демо через /docs: путь пользователя']], done: 7, paths: ['/health', '/movies', '/movies/{id}', '/movies/{id}/reviews', '/favorites', '/stats'], say: 'Демо бэкенда — это /docs: найти фильм → отзыв → в избранное → сводка. Код — только если спросят.' },
  ];

  window.LESSON = {
    track: 'nest', n: 7, title: 'Хакатон: Backend MVP',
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
      h1: 'Backend<br><span>MVP</span>',
      sub: 'Хакатон: команда за три часа собирает API — каркас, модули в своих ветках, контракт в /docs и демо. Новой теории нет: уроки 1–6 в одном проекте.',
      pills: ['каркас', 'модуль на человека', 'ветки и PR', '/docs — контракт', 'MVP.md', 'демо'],
      console: [['0:00', 'каркас', 'element'], ['1:00', '/docs фронтенду', 'string'], ['1:30', 'ветки', 'element'], ['3:00', 'демо', 'boolean']],
      input: 'git checkout -b feature/x',
      caption: 'nestjs',
    },
    end: {
      h1: 'Сначала каркас,<br><em>потом модули.</em>',
      p: 'Капитан делает общий каркас и главный ресурс, отдаёт /docs фронтенду. Остальные делают свои модули в своих ветках. За полчаса до демо — только исправления.',
      tags: ['setupApp + CommonModule', 'модуль — человек — ветка', '/docs — контракт', 'MVP.md', 'стоп-фичи'],
      next: 'Prisma: настоящая база данных.',
    },

    views: {
      // Хакатон по часам: кто что делает, чек-лист и пути в /docs
      plan(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, P.length - 1)), t = P[i];
        const times = P.map((x, k) => '<div class="hk-time' + (k === i ? ' now' : k < i ? ' past' : '') + '">' + x.h + '</div>').join('');
        const who = t.who.map(([w, task]) => '<div class="hk-who"><b>' + h.esc(w) + '</b><span>' + h.esc(task) + '</span></div>').join('');
        const list = ALL.map((x, k) => '<div class="hk-check' + (k < t.done ? ' done' : '') + '">' + (k < t.done ? '✓ ' : '○ ') + h.esc(x) + '</div>').join('');
        const paths = t.paths.map((p) => '<span>' + h.esc(p) + '</span>').join('');
        return '<div class="pair hk-pair"><div class="pane left"><div class="pane-heading"><span>день хакатона</span><span>ШАГ ' + (i + 1) + ' / ' + P.length + '</span></div><div class="hk-times">' + times + '</div><div class="hk-team">' + who + '</div>' + h.stepButtons(i, P.length) + '</div>'
          + '<div class="pane right"><div class="mem-step">' + h.rich(t.say) + '</div>'
          + '<div class="hk-list"><span class="caps">чек-лист MVP · ' + t.done + ' / ' + ALL.length + '</span>' + list + '</div>'
          + '<div class="hk-paths"><span class="caps">в /docs</span><div>' + paths + '</div></div></div></div>';
      },
    },

    guess: {
      main: {
        prompt: 'что делать, если…', cols: 4,
        items: [['каркаса ещё нет', 'ждать / помогать капитану', 'element'], ['конфликт в app.module.ts', 'оставить обе строки imports', 'element'], ['фронтенд ждёт API', 'дать ссылку /docs', 'string'], ['20 минут до демо, идея фичи', 'не начинать', 'error'],
          ['модуль не видит MoviesService', 'exports + imports', 'element'], ['CORS-ошибка у фронтенда', 'origin в enableCors', 'string'], ['спор о формате > 2 минут', 'решает капитан', 'boolean'], ['данные «test123» в демо', 'почистить seed', 'element']],
      },
    },

    slides: [
      { type: 'cover', section: 'Старт', minutes: 2, notes: 'NestJS #7 — хакатон. Новой теории нет: собираем уроки 1–6 в один командный проект. План: 15 — правила и план, 35 — каркас вместе, 30 — фичи в командах, 10 — показ.' },
      { type: 'cards', tag: 'MVP', section: 'Старт', title: 'Минимум <em>бэкенда</em>', lead: 'Обязательно на любую тему — чек-лист MVP.md.', minutes: 4,
        cards: [
          ['Каркас', 'урок 4–6', 'setupApp + CommonModule', 'helmet, CORS, проверка DTO, формат ошибок, ключ.', 'common/', '#e0234e'],
          ['Ресурс', 'урок 2', 'CRUD + страницы', 'Список с фильтром, один, создать, изменить, удалить.', 'movies/', '#61dafb'],
          ['Связь', 'урок 3', 'exports · imports', 'Второй модуль берёт данные у первого.', 'reviews/', '#7956f7'],
          ['Пользователь', 'урок 5', '@User() · @Public()', 'Свои данные у каждого: избранное, записи.', 'favorites/', '#f5a524'],
          ['Контракт', 'урок 4', 'Swagger /docs', 'Договор с фронтендом: пути, поля, примеры.', '/docs', '#5fa04e'],
        ],
        notes: 'Пусть команды сразу откроют MVP.md из архива домашки.' },
      { type: 'cards', tag: 'темы', section: 'Старт', title: 'Темы <em>на выбор</em>', lead: 'Одна тема на команду. Минимум — одинаковый.', minutes: 2,
        cards: [
          ['Кинотека', 'пример', 'фильмы · отзывы · избранное', 'Делаем на уроке — можно продолжить.', '/movies', '#e0234e'],
          ['Книжный клуб', 'книги', 'обсуждения · «читаю»', 'Список книг, обсуждения, своя полка.', '/books', '#61dafb'],
          ['Спортзал', 'тренировки', 'записи · мои записи', 'Расписание, запись, лимит мест — 409.', '/workouts', '#7956f7'],
          ['Доставка', 'блюда', 'заказы · корзина', 'Меню, корзина, оформление заказа.', '/dishes', '#5fa04e'],
        ],
        notes: 'Если команда сделала фронтенд на React #8 — берите ту же тему: потом соединим (урок 14).' },
      { type: 'plan', tag: 'план', section: 'Как работаем', title: 'Как растёт <em>MVP</em>', lead: 'Нажимайте «Следующий шаг»: что готово к каждому часу.', minutes: 5, steps: P.length, notes: 'Главное: каркас первым, контракт рано, стоп-фичи за 30 минут.' },
      { type: 'theory', tag: 'контракт', section: 'Как работаем', title: 'Контракт <em>с фронтендом</em>', lead: 'Договоритесь один раз — и работайте параллельно.', minutes: 4,
        code: '// одинаково во всех модулях команды:\n// список  → { items, total, page, pages }\n// ошибка  → { error: { status, message, path } }\n// изменить → ключ x-api-key, действия пользователя → x-user\n\nnew DocumentBuilder()\n  .setTitle("Кинотека API")\n  .addApiKey({ type: "apiKey", name: "x-api-key", in: "header" }, "key")\n  .build();\n\n@ApiSecurity("key") @Post() create(…) {}\n// фронтенд открывает /docs → Authorize → Try it out',
        items: [['Одинаковые ответы', 'Список и ошибки — один формат на все модули.', 'API contract'], ['/docs', 'Фронтенд начинает по документации, не ждёт.', 'Swagger'], ['Ключ в /docs', 'addApiKey + @ApiSecurity — кнопка Authorize.', 'security scheme']],
        notes: 'Формат решает капитан в первые 10 минут. Спор дольше 2 минут — решает капитан.' },
      { type: 'theory', tag: 'структура', section: 'Как работаем', title: 'Модуль — <em>человек — ветка</em>', lead: 'Так меньше конфликтов.', minutes: 4,
        code: 'src/\n  setup.ts            капитан\n  common/             капитан: pipe, filter, guard, @User\n  movies/             капитан\n  reviews/            участник 1  — feature/reviews\n  favorites/          участник 2  — feature/favorites\n  stats/              кто освободился\n  app.module.ts       ← единственный общий файл\n\n// конфликт в app.module.ts:\nimports: [CommonModule, MoviesModule, ReviewsModule, FavoritesModule]\n//                                     оставить обе строки ↑       ↑',
        items: [['Своя папка', 'Чужие файлы не трогаем.', 'ownership'], ['Своя ветка', 'feature/имя, маленькие коммиты.', 'branch'], ['Общий файл', 'app.module.ts — конфликт решаем вместе.', 'merge conflict']],
        notes: 'Перед PR: git pull origin main, npm run check, npm run check:api.' },
      { type: 'theory', tag: 'git', section: 'Как работаем', title: 'Ветка → PR → <em>main</em>', lead: 'В main — только то, что работает.', minutes: 3,
        code: 'git checkout main && git pull\ngit checkout -b feature/reviews\n# …работа…\nnpm run check && npm run check:api\ngit add . && git commit -m "Отзывы: GET и POST /movies/:id/reviews"\ngit push -u origin feature/reviews\n# GitHub → Pull Request → ревьюер открывает /docs и проверяет\n# после merge: все делают git pull',
        items: [['check перед PR', 'Типы и API — ноль ошибок.', 'CI locally'], ['Ревью', 'Второй человек смотрит /docs и код.', 'code review'], ['pull после merge', 'Иначе работаете на старом main.', 'sync']],
        notes: 'Как в React #17 — тот же процесс, только проверка — check:api.' },
      { type: 'cards', tag: 'роли', section: 'Как работаем', title: 'Роли в <em>команде</em>', lead: '3–4 человека. Каждый отвечает за своё — и помогает другим.', minutes: 2,
        cards: [
          ['Капитан', 'каркас', 'common · movies', 'Каркас, главный ресурс, merge, решает споры.', 'main', '#e0234e'],
          ['Модуль 1', 'фича', 'reviews', 'Второй модуль: связь с главным.', 'feature/reviews', '#61dafb'],
          ['Модуль 2', 'фича', 'favorites', 'Действия пользователя.', 'feature/favorites', '#7956f7'],
          ['Качество', 'контракт', '/docs · README', 'Примеры в Swagger, seed, README, демо-сценарий.', 'docs', '#5fa04e'],
        ],
        notes: 'В команде из трёх — «качество» делит капитан и тот, кто освободился первым.' },
      { type: 'guess', tag: 'ситуации', section: 'Закрепление', title: 'Что <em>делать</em>, если…', lead: 'Ученик отвечает — кликните по карточке.', minutes: 3, notes: 'Это реальные ситуации хакатона.' },
      { type: 'bugs', tag: 'отладка', section: 'Закрепление', title: 'Ошибки <em>сборки</em>', lead: 'Что ломается, когда модули сливаются.', minutes: 4, notes: 'Сообщения Nest при запуске — первое, что читаем.' },
      { type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Хакатон', title: 'Старт проекта: <em>каркас «Кинотеки»</em>', lead: 'setup, CommonModule, фильмы со страницами, формат ошибок, ключ, /docs.', minutes: 35, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий — teacher/JOINT-GUIDE.md.' },
      { type: 'practice', practice: 'solo', tag: 'команды', section: 'Хакатон', title: 'Фича: <em>отзывы</em>', lead: 'Свой модуль на готовом каркасе: отзывы, рейтинг, удаление.', minutes: 30, notes: 'Для тех, кто сделал практику урока раньше. Каждый — в своей ветке. Капитан принимает PR.' },
      { type: 'summary', part: 'concepts', tag: 'чек-лист', section: 'Итог', title: 'Чек-лист <em>MVP</em>', lead: 'Это и есть оценка хакатона.', minutes: 3, notes: 'Сравните с MVP.md.' },
      { type: 'summary', part: 'exceptions', tag: 'ловушки', section: 'Итог', title: 'Ловушки <em>хакатона</em>', lead: 'Из-за них команды не успевают.', minutes: 2, notes: 'Спросите 2–3 пункта.' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>команды</em>', lead: 'Так говорят в командах на работе.', minutes: 2, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: довести MVP по чек-листу.' },
    ],

    bugs: [
      { title: 'Модуль не видит сервис', problem: 'ReviewsModule не получает сервис фильмов: «can\'t resolve dependencies».', ask: 'Отдал ли MoviesModule сервис?', bad: '// reviews.module.ts\nimports: [MoviesModule]\n// Nest can\'t resolve dependencies\n// of the ReviewsService (?)', good: '// movies.module.ts\nexports: [MoviesService]', why: 'Капитан забыл отдать сервис — участник видит ошибку у себя.' },
      { title: 'Пути 404 после merge', problem: 'После слияния веток все пути отзывов отвечают 404.', ask: 'Куда пропал ReviewsModule?', bad: '// app.module.ts после конфликта\nimports: [CommonModule, MoviesModule]\n// ReviewsModule потерялся', good: 'imports: [CommonModule, MoviesModule,\n  ReviewsModule, FavoritesModule]', why: 'При конфликте оставили одну строку. Сохраняйте обе.' },
      { title: 'Каждый со своей проверкой', problem: 'Фронтенд не понимает ответы: у каждой фичи свой формат ошибок.', ask: 'Что команде нужно было сделать первым?', bad: '// reviews: свой ValidationPipe\n// favorites: свои ошибки { msg }\n// фронтенд не понимает ответы', good: '// CommonModule: APP_PIPE, APP_FILTER\n// — один раз для всех модулей', why: 'Каркас первым — иначе у команды пять форматов.' },
      { title: 'Фронтенд: CORS', problem: 'Фронтенд на порту 5174 получает «blocked by CORS policy».', ask: 'Какой origin разрешён на сервере?', bad: '// фронтенд на :5174\nenableCors({ origin: ["http://localhost:5173"] })', good: 'enableCors({ origin: [\n  "http://localhost:5173",\n  "http://localhost:5174",\n] })', why: 'Порт фронтенда другой — добавьте его в список.' },
      { title: 'Ключ в /docs не работает', problem: 'В /docs заполнили Authorize, а запрос всё равно 401.', ask: 'Для каких маршрутов Swagger отправляет ключ?', bad: '@Post() create(…)\n// Authorize заполнен — всё равно 401', good: '@ApiSecurity("key") @Post() create(…)\n// + addApiKey(…, "key") в DocumentBuilder', why: 'Swagger отправляет ключ только для помеченных маршрутов.' },
      { title: 'Новая фича за 15 минут', problem: 'За 15 минут до демо добавили новую фичу — и демо упало с 500.', ask: 'Что важнее перед показом?', bad: '// 2:45 — «давайте ещё поиск по актёрам»\n// 3:00 — demo: 500', good: '// 2:30 — стоп фичам\n// исправления, seed, README', why: 'Сломанное демо хуже, чем на одну фичу меньше.' },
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
      ['Проверка жизни', 'health check', '«хелсчек»', 'GET /health'],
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
      ['Ресурс', 'CRUD', ['Список страницами + фильтры.', 'Один · создать · PATCH · DELETE 204.', 'DTO на вход, сервис — правила.']],
      ['Связи', 'modules', ['Второй модуль: exports → imports.', 'Действия пользователя: `@User()`, `@Public()`.', 'Сводка `/stats` из нескольких модулей.']],
      ['Контракт', 'docs', ['Один формат списков и ошибок.', '`/docs` — фронтенду в первый час.', '`@ApiSecurity` + `addApiKey`.']],
      ['Команда', 'team', ['Модуль — человек — ветка.', 'check + check:api перед PR.', 'После merge — git pull.']],
      ['Демо', 'demo', ['Путь пользователя через /docs.', 'Понятные данные в seed.', 'README: запуск, ключ, /docs.']],
    ],
    exceptions: [
      'Без каркаса каждый сделает свою проверку и свои ошибки.',
      'Забытый exports у капитана — ошибка у всех участников.',
      'Конфликт в app.module.ts — оставляйте обе строки imports.',
      'После merge модули без imports в AppModule отвечают 404.',
      'Другой порт фронтенда — добавьте его в CORS.',
      'Ключ в /docs работает только для маршрутов с @ApiSecurity.',
      'Данные в памяти пропадают при перезапуске — на демо не перезапускайте.',
      'За 30 минут до демо — только исправления.',
      'Спор дольше двух минут — решает капитан.',
      'Демо — путь пользователя, а не история создания.',
    ],
  };
})();
