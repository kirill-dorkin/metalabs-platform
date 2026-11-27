/* NestJS #16. Финальный хакатон: безопасный FullStack */
(() => {
  const ALL = ['безопасный каркас: helmet, CORS, проверка DTO', 'вход с ролями: @Public и @Roles', 'публичный каталог и шапка', 'отзывы: API + страница фильма', 'избранное под RequireAuth', 'админ: добавить, удалить, сводка', 'понятные ошибки: 404, валидация, сеть', 'README, сид, демо-сценарий'];
  // h — время, who — кто что делает, done — сколько пунктов чек-листа готово, paths — адреса API и страниц
  const P = [
    { h: '0:00', who: [['Капитан', 'api: setup.ts — helmet, CORS, ValidationPipe; вход с ролями'], ['Все', 'тема, MVP.md, контракт: types.ts']], done: 1, paths: ['GET /api/health'], say: 'Первым — безопасный каркас. Защиту не «добавляют потом»: каждый новый маршрут сразу закрыт JwtGuard, лишние поля — 400.' },
    { h: '0:30', who: [['Капитан', 'фильмы: @Public на чтение, @Roles("admin") на запись'], ['Фронтенд', 'каталог, шапка, вход — по types.ts']], done: 3, paths: ['GET /api/health', 'GET /api/movies', 'POST /api/auth/login', '/  ·  /login'], say: 'Пока капитан пишет API, фронтенд уже верстает по контракту: типы в types.ts — это договор о форме ответов.' },
    { h: '1:00', who: [['Капитан', 'merge каркаса в main'], ['Бэкенд', 'feature/reviews: модуль отзывов'], ['Фронтенд', 'feature/movie-page: страница фильма']], done: 3, paths: ['GET /api/health', 'GET /api/movies', 'POST /api/auth/login', 'GET /api/movies/:id/reviews', '/  ·  /login  ·  /movies/:id'], say: 'Одна фича — две ветки: API и страница. Договорились об ответе { movie, avg, items } — и работаете параллельно.' },
    { h: '1:30', who: [['Капитан', 'ревью двух PR, merge'], ['Бэкенд', 'избранное: 409, 404, свой user.sub'], ['Фронтенд', 'отзывы на настоящем API']], done: 4, paths: ['GET /api/movies', 'GET /api/movies/:id/reviews', 'POST /api/movies/:id/reviews', 'POST /api/favorites/:id', '/movies/:id'], say: 'Отзывы слиты и работают вместе. Ревьюер запускает оба приложения и проходит путь пользователя.' },
    { h: '2:00', who: [['Бэкенд', '/stats, удаление фильма'], ['Фронтенд', '/favorites, /stats, «Фильм не найден»']], done: 7, paths: ['GET /api/favorites', 'GET /api/stats', 'DELETE /api/movies/:id', '/favorites  ·  /stats'], say: 'Личные страницы — под RequireAuth с возвратом. Админские кнопки скрыты, но защиту даёт @Roles на сервере.' },
    { h: '2:30', who: [['Все', 'стоп новых фич: только исправления'], ['Качество', 'db:reset, README, чек-лист безопасности']], done: 8, paths: ['GET /api/favorites', 'GET /api/stats', 'DELETE /api/movies/:id', '/favorites  ·  /stats'], say: 'За 30 минут до демо — заморозка. Проверяем чек-лист безопасности по пунктам: каждый пункт — на сервере.' },
    { h: '3:00', who: [['Команда', 'демо: путь пользователя и атака, которая не прошла']], done: 8, paths: ['/  →  /movies/5  →  /login  →  отзыв  →  избранное  →  /stats'], say: 'Демо: каталог без входа → вход → отзыв → избранное → админ. И покажите защиту: POST /api/movies обычным пользователем — 403.' },
  ];

  window.LESSON = {
    track: 'nest', n: 16, title: 'Финальный хакатон: безопасный FullStack',
    methods: ['helmet', 'enableCors', 'ValidationPipe', 'APP_GUARD', 'Public', 'Roles', 'CurrentUser', 'useQuery', 'useMutation', 'setQueryData', 'RequireAuth', 'Navigate'],
    materials: {
      joint: { title: 'Старт проекта: безопасный каркас «Кинотеки»', files: ['TASK.ts', 'api/src/setup.ts', 'api/src/movies/movies.module.ts', 'web/src/App.tsx', 'web/src/auth.tsx', 'api/src/check.ts'] },
      solo: { title: 'Фича команды: отзывы', files: ['TASK.ts', 'api/src/app.module.ts', 'api/src/movies/movies.module.ts', 'web/src/types.ts', 'web/src/App.tsx', 'api/src/check.ts'] },
      homework: { title: 'Домашнее задание: FullStack-проект', files: ['TASK.ts', 'MVP.md', 'api/src/app.module.ts', 'web/src/App.tsx', 'web/src/pages/MoviePage.tsx', 'api/src/check.ts'] },
    },
    platform: {
      homework: `«FullStack-проект»

Доводим «Кинотеку» (или свою тему) до MVP по чек-листу MVP.md: избранное (API + страница под входом с возвратом), сводка для администратора (/stats с лучшим фильмом), удаление фильма администратором и понятная страница «Фильм не найден». Команда делит работу: бэкенд — шаги 1–3, фронтенд — шаги 4–6, каждый в своей ветке, потом Pull Request.

Как делать:
1. Скачайте homework.zip и распакуйте. В нём api, web, TASK.ts и MVP.md.
2. Терминал 1: cd api → npm install → npm run db:reset → npm start. Проверка: npm run check:api.
3. Терминал 2: cd web → npm install → npm run dev → http://localhost:5173.
4. Сравнивайте строки с «Проверка:» в TASK.ts (API — в терминале, страница — в консоли браузера F12).
5. Отметьте пункты MVP.md, проверка типов в api и web — npm run check.

Что нужно сделать (6 шагов):
• API: избранное;
• API: сводка для админа;
• API: удаление фильма;
• страница «Избранное»;
• страница «Сводка»;
• удаление фильма и «Фильм не найден».

В конце TASK.ts письменно ответьте на 3 вопроса.
Если что-то забыли — презентации уроков 12–15 или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Продукт —<br><span>безопасно</span>',
      sub: 'Финал курса: команда собирает FullStack-приложение — NestJS + Prisma + React. Каркас безопасности первым, фичи в ветках, защита на сервере, удобство на клиенте.',
      pills: ['helmet + CORS', 'ValidationPipe', '@Public / @Roles', 'владелец из токена', 'RequireAuth', 'демо'],
      console: [['каталог без входа', '200', 'boolean'], ['user добавляет фильм', '403', 'error'], ['лишнее поле isAdmin', '400', 'error'], ['фильм удалён', 'не найден', 'string']],
      input: 'app.use(helmet())',
      caption: 'nestjs',
    },
    end: {
      h1: 'Вы сделали<br><em>FullStack.</em>',
      p: 'От переменных JavaScript до приложения с базой, ролями, токенами и React-страницами. Каркас безопасности первым, защита — на сервере, удобство — на клиенте, работа — в ветках и через ревью. Дальше — свой проект в портфолио.',
      tags: ['NestJS', 'Prisma', 'JWT', 'React Query', 'React Router', 'git + PR'],
      next: 'Защита проектов: демо командой — путь пользователя и атака, которая не прошла.',
    },

    views: {
      // Хакатон по часам: кто что делает, чек-лист MVP и адреса API и страниц
      plan(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, P.length - 1)), t = P[i];
        const times = P.map((x, k) => '<div class="hk-time' + (k === i ? ' now' : k < i ? ' past' : '') + '">' + x.h + '</div>').join('');
        const who = t.who.map(([w, task]) => '<div class="hk-who"><b>' + h.esc(w) + '</b><span>' + h.esc(task) + '</span></div>').join('');
        const list = ALL.map((x, k) => '<div class="hk-check' + (k < t.done ? ' done' : '') + '">' + (k < t.done ? '✓ ' : '○ ') + h.esc(x) + '</div>').join('');
        const paths = t.paths.map((p) => '<span>' + h.esc(p) + '</span>').join('');
        return '<div class="pair hk-pair"><div class="pane left"><div class="pane-heading"><span>день хакатона</span><span>ШАГ ' + (i + 1) + ' / ' + P.length + '</span></div><div class="hk-times">' + times + '</div><div class="hk-team">' + who + '</div>' + h.stepButtons(i, P.length) + '</div>'
          + '<div class="pane right"><div class="mem-step">' + h.rich(t.say) + '</div>'
          + '<div class="hk-list"><span class="caps">чек-лист MVP · ' + t.done + ' / ' + ALL.length + '</span>' + list + '</div>'
          + '<div class="hk-paths"><span class="caps">адреса: API и страницы</span><div>' + paths + '</div></div></div></div>';
      },
    },

    guess: {
      main: {
        prompt: 'что делать, если…', cols: 4,
        items: [['фронтенд ждёт API', 'писать по types.ts', 'string'], ['CORS-ошибка', 'origin в enableCors', 'string'], ['user видит кнопку «Удалить»', 'скрыть + @Roles', 'element'], ['конфликт в app.module.ts', 'оставить обе строки', 'element'],
          ['два запроса на странице', 'один ответ API', 'element'], ['секрет в коде', 'в .env + .gitignore', 'error'], ['20 минут до демо, идея', 'не начинать', 'error'], ['«test123» в демо', 'db:reset, чистый сид', 'element']],
      },
    },

    slides: [
      { type: 'cover', section: 'Старт', minutes: 2, notes: 'NestJS #16 — финальный хакатон курса. Новой теории нет: собираем уроки 4–15 в одно FullStack-приложение. План: 15 — правила и план, 35 — каркас вместе, 30 — фича в командах, 10 — показ.' },
      { type: 'cards', tag: 'безопасность', section: 'Старт', title: 'Безопасный <em>минимум</em>', lead: 'Обязательно на любую тему — раздел «Безопасность» в MVP.md.', minutes: 5,
        cards: [
          ['Каркас', 'урок 6, 14', 'helmet · CORS · /api', 'Защитные заголовки, только наша страница, общий префикс.', 'setup.ts', '#e0234e'],
          ['Данные', 'урок 4', 'whitelist · DTO', 'ValidationPipe с forbidNonWhitelisted: role и isAdmin не пролезут.', 'DTO', '#61dafb'],
          ['Пароли', 'урок 11', 'bcrypt · select', 'Только хэш, хэш наружу не уходит.', 'passwordHash', '#7956f7'],
          ['Токены', 'урок 12', 'JWT · .env', 'Короткий срок, секрет не в git, глобальный JwtGuard.', 'JWT_SECRET', '#f5a524'],
          ['Права', 'урок 13', '@Public · @Roles', 'Закрыто всё, открываем явно. Владелец — из токена.', 'user.sub', '#5fa04e'],
          ['Клиент', 'урок 15', 'RequireAuth', 'Удобство, не защита: прячем лишнее, 401 → вход.', 'auth.tsx', '#9aa0a6'],
        ],
        notes: 'Попросите команды вслух сказать, где каждая мера: на сервере или на клиенте.' },
      { type: 'cards', tag: 'темы', section: 'Старт', title: 'Темы <em>на выбор</em>', lead: 'Одна тема на команду. Минимум — одинаковый.', minutes: 2,
        cards: [
          ['Кинотека', 'пример', 'фильмы · отзывы · избранное', 'Делаем на уроке — можно продолжить.', '/movies', '#e0234e'],
          ['Книжный клуб', 'книги', 'обсуждения · «читаю»', 'Каталог, обсуждения, своя полка.', '/books', '#61dafb'],
          ['Спортзал', 'тренировки', 'записи · мои записи', 'Расписание, запись, лимит мест — 409.', '/workouts', '#7956f7'],
          ['Доставка', 'блюда', 'заказы · корзина', 'Меню, корзина, мои заказы, админ-меню.', '/dishes', '#5fa04e'],
        ],
        notes: 'Команды, делавшие тему на хакатоне урока 7, могут продолжить её — бэкенд уже есть.' },
      { type: 'plan', tag: 'план', section: 'Как работаем', title: 'Как растёт <em>продукт</em>', lead: 'Нажимайте «Следующий шаг»: что готово к каждому часу.', minutes: 5, steps: P.length, notes: 'Главное: безопасный каркас первым, контракт (types.ts) рано, стоп-фичи за 30 минут.' },
      { type: 'theory', tag: 'контракт', section: 'Как работаем', title: 'Контракт <em>FullStack</em>', lead: 'Договоритесь о форме ответов — и работайте параллельно.', minutes: 4,
        code: '// web/src/types.ts — договор с API\nexport type Login = { accessToken: string; user: User };\nexport type MoviePage = {\n  movie: Movie; avg: number | null; items: Review[] };\n\n// страница — ОДИН запрос\nGET /api/movies/5/reviews → { movie, avg, items }\n\n// ошибки Nest — { statusCode, message }\n// message: строка или массив → [message].flat()',
        items: [['types.ts', 'Фронтенд пишет страницу до готового API.', 'API contract'], ['Один ответ', 'Страница фильма — один запрос, а не три.', 'endpoint design'], ['Вход + профиль', 'Без лишнего GET /auth/me.', 'setQueryData']],
        notes: 'Спор о формате дольше 2 минут — решает капитан.' },
      { type: 'theory', tag: 'структура', section: 'Как работаем', title: 'Две папки — <em>много веток</em>', lead: 'Фича — сквозная, но ветки раздельные.', minutes: 4,
        code: 'kinoteka/\n  api/src/setup.ts         капитан\n  api/src/auth/            капитан (уроки 12–13)\n  api/src/reviews/         бэкенд  — feature/reviews-api\n  web/src/auth.tsx         капитан (урок 15)\n  web/src/pages/MoviePage  фронтенд — feature/reviews-page\n  TASK.ts, MVP.md, README.md\n\n# ревью: запустить ОБА приложения и пройти путь',
        items: [['Своя папка', 'api/ — бэкенду, web/ — фронтенду.', 'ownership'], ['Общие файлы', 'app.module.ts и App.tsx — конфликты вместе.', 'merge conflict'], ['Ревью', 'check:api + консоль браузера.', 'code review']],
        notes: 'Перед PR: git pull origin main, npm run check в обеих папках.' },
      { type: 'quiz', tag: 'проверка', section: 'Как работаем', title: 'Где <em>защита</em>?', lead: 'Обычный пользователь не должен удалять фильмы.', minutes: 2,
        code: '// web: кнопка только для admin\n{me.role === "admin" && <button>Удалить фильм</button>}\n\n// api\n@Delete(":id") remove(@Param("id") id: number) { … }', question: 'Хватит ли этого?', choices: ['Нет — нужен @Roles("admin") на DELETE: кнопку можно обойти запросом из консоли', 'Да — кнопки же не видно', 'Да, если есть helmet', 'Нет — нужно спрятать адрес API'], correct: 0,
        explain: 'Всё на клиенте можно обойти. Права проверяет сервер, клиент только прячет лишнее.', notes: 'Попросите кого-то выполнить fetch из консоли с токеном обычного пользователя.' },
      { type: 'cards', tag: 'роли', section: 'Как работаем', title: 'Роли в <em>команде</em>', lead: '3–4 человека. Каждый отвечает за своё — и помогает другим.', minutes: 2,
        cards: [
          ['Капитан', 'каркас', 'setup · auth · merge', 'Безопасный каркас, вход, ревью и merge, решает споры.', 'main', '#e0234e'],
          ['Бэкенд', 'API', 'модули + check.ts', 'Отзывы, избранное, сводка — с правами и 409/404.', 'feature/*-api', '#61dafb'],
          ['Фронтенд', 'страницы', 'pages + api.ts', 'Каталог, фильм, избранное, ошибки и загрузка.', 'feature/*-page', '#7956f7'],
          ['Качество', 'демо', 'MVP.md · README', 'Чек-лист безопасности, чистый сид, сценарий демо.', 'docs', '#5fa04e'],
        ],
        notes: 'В команде из трёх «качество» делят капитан и тот, кто освободился первым.' },
      { type: 'guess', tag: 'ситуации', section: 'Закрепление', title: 'Что <em>делать</em>, если…', lead: 'Ученик отвечает — кликните по карточке.', minutes: 3, notes: 'Это реальные ситуации хакатона.' },
      { type: 'bugs', tag: 'отладка', section: 'Закрепление', title: 'Ошибки <em>сборки</em>', lead: 'Что ломается, когда API и страница встречаются.', minutes: 4, notes: 'Network и консоль — первое, что открываем.' },
      { type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Хакатон', title: 'Старт проекта: <em>безопасный каркас</em>', lead: 'helmet и проверка DTO, @Public и @Roles, публичный каталог, шапка, форма только для admin.', minutes: 35, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий — teacher/JOINT-GUIDE.md.' },
      { type: 'practice', practice: 'solo', tag: 'команды', section: 'Хакатон', title: 'Фича команды: <em>отзывы</em>', lead: 'Сквозная фича: модуль API и страница фильма — в двух ветках.', minutes: 30, notes: 'Для тех, кто сделал практику урока раньше. Бэкенд и фронтенд — параллельно, по ответу { movie, avg, items }.' },
      { type: 'summary', part: 'concepts', tag: 'чек-лист', section: 'Итог', title: 'Чек-лист <em>FullStack</em>', lead: 'Это и есть оценка хакатона.', minutes: 3, notes: 'Сравните с MVP.md.' },
      { type: 'summary', part: 'exceptions', tag: 'ловушки', section: 'Итог', title: 'Ловушки <em>финала</em>', lead: 'Из-за них команды не успевают — или делают дыру.', minutes: 2, notes: 'Спросите 2–3 пункта.' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>команды</em>', lead: 'Так говорят в командах на работе.', minutes: 2, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: довести FullStack MVP по чек-листу. Поздравьте группу с окончанием курса!' },
    ],

    bugs: [
      { title: 'Кнопка вместо защиты', problem: 'Кнопки удаления нет у обычных пользователей, а удалить фильм можно запросом из консоли.', ask: 'Где нужна проверка прав?', bad: '{isAdmin && <button>Удалить</button>}\n@Delete(":id") remove() {}  // без @Roles', good: '@Roles("admin") @Delete(":id") remove() {}\n// + кнопка для удобства', why: 'fetch из консоли обходит любую кнопку. Права — на сервере.' },
      { title: 'Каталог требует вход', problem: 'Каталог фильмов требует входа — гость видит 401.', ask: 'Как открыть публичные маршруты?', bad: '@Get() list() {}\n// глобальный JwtGuard → 401 у гостя', good: '@Public() @Get() list() {}', why: 'Глобальный охранник закрывает всё — публичное открываем явно.' },
      { title: 'Два запроса — разный порядок', problem: 'Страница фильма грузится двумя запросами — мигает и долго.', ask: 'Как отдать страницу одним ответом?', bad: 'useQuery(["movie", id]);\nuseQuery(["reviews", id]);\n// мигание, две загрузки', good: '// API: GET /movies/:id/reviews\n// → { movie, avg, items }', why: 'Одна страница — один ответ. Проще и быстрее.' },
      { title: 'Выход стёр каталог', problem: 'Вышли из аккаунта — и каталог мигнул и загрузился заново.', ask: 'Что нужно чистить при выходе?', bad: 'logout() { queryClient.clear(); }\n// каталог мигает и грузится заново', good: 'queryClient.removeQueries({ queryKey: ["me"] });\nqueryClient.removeQueries({ queryKey: ["favorites"] });', why: 'Чистим только личное — публичное остаётся.' },
      { title: 'Порт фронтенда', problem: 'Vite занял порт 5174 — и фронтенд получает ошибку CORS.', ask: 'Какой origin разрешён на сервере?', bad: '// Vite занял :5174\nenableCors({ origin: ["http://localhost:5173"] })', good: 'enableCors({ origin: [\n  "http://localhost:5173", "http://localhost:5174"] })', why: 'Другой порт — другой origin. Добавьте его.' },
      { title: 'Новая фича за 15 минут', problem: 'За 15 минут до показа добавили комментарии — и демо показало белый экран.', ask: 'Что важнее перед показом?', bad: '// 2:45 — «давайте ещё комментарии»\n// 3:00 — demo: белый экран', good: '// 2:30 — стоп фичам\n// db:reset, README, чек-лист', why: 'Сломанное демо хуже, чем на одну фичу меньше.' },
    ],

    practice: {
      joint: {
        title: 'Безопасный каркас «Кинотеки»', files: 'TASK.ts',
        tasks: [
          ['Заголовки', 'helmet', 'nosniff'],
          ['Вход данных', 'ValidationPipe', '400'],
          ['Открыто', '@Public', 'каталог'],
          ['Админ', '@Roles', '403'],
          ['Каталог', 'без входа', 'staleTime'],
          ['Шапка', 'Войти / Выйти', 'setQueryData'],
          ['Форма', 'только admin', '201'],
          ['Итог', 'check:api + консоль', '13 строк'],
        ],
      },
      solo: {
        title: 'Фича: отзывы', files: 'TASK.ts',
        tasks: [
          ['Ветки', 'api + page', 'git'],
          ['Модуль', 'imports Movies', '404'],
          ['Один отзыв', '@@unique', '409'],
          ['Удалить', 'автор / admin', '403'],
          ['Страница', '/movies/:id', 'один запрос'],
          ['Форма', 'кто вошёл', 'invalidate'],
          ['Итог', 'check:api + консоль', '20 строк'],
          ['PR', 'ревью', 'merge'],
        ],
      },
    },

    glossary: [
      ['Минимальный продукт', 'MVP', '«эм-ви-пи»', 'MVP.md'],
      ['Полный стек', 'FullStack', '«фулстек»', 'api/ + web/'],
      ['Безопасный по умолчанию', 'secure by default', '«секьюр бай дефолт»', 'APP_GUARD + @Public'],
      ['Защита в глубину', 'defense in depth', '«дифенс ин депс»', 'helmet + pipe + guard'],
      ['Минимум прав', 'least privilege', '«лист привилидж»', 'role: user'],
      ['Договор с фронтендом', 'API contract', '«контракт»', 'types.ts'],
      ['Сквозная фича', 'vertical slice', '«вертикал слайс»', 'API + страница'],
      ['Ветка фичи', 'feature branch', '«фича-бранч»', 'feature/reviews-api'],
      ['Запрос на слияние', 'pull request', '«пул-реквест»', 'PR'],
      ['Проверка кода', 'code review', '«код-ревью»', 'второй человек'],
      ['Заморозка фич', 'feature freeze', '«фича фриз»', 'за 30 минут'],
      ['Демонстрация', 'demo', '«демо»', 'путь пользователя'],
    ],

    summary: [
      ['Каркас', 'secure setup', ['`helmet()`, CORS для страницы, `/api`.', '`ValidationPipe`: whitelist + forbid.', 'Секрет в `.env`, не в git.']],
      ['Права', 'access', ['Глобальный JwtGuard, `@Public()` — явно.', '`@Roles("admin")` на запись и удаление.', 'Владелец — только `user.sub`.']],
      ['Контракт', 'contract', ['`types.ts` = ответы API.', 'Страница — один запрос.', 'Вход отдаёт профиль: `setQueryData`.']],
      ['Клиент', 'client', ['Публичное — без входа, личное — `RequireAuth`.', 'Кнопки по роли — удобство.', 'Ошибки: 404, валидация, сеть.']],
      ['Команда', 'team', ['Капитан: каркас первым.', 'Фича: ветка API + ветка страницы.', 'Ревью — оба приложения запущены.']],
      ['Демо', 'demo', ['Путь пользователя: каталог → вход → отзыв.', 'Атака, которая не прошла: 403.', 'Чистый сид, README.']],
    ],
    exceptions: [
      'Защиту не «добавляют потом» — безопасный каркас делается первым.',
      'Скрытая кнопка — не защита: права проверяет только сервер.',
      'Глобальный JwtGuard закрывает и каталог — публичное помечаем @Public.',
      'Без forbidNonWhitelisted клиент пришлёт role или isAdmin.',
      'Владелец записи — из токена, не из тела запроса.',
      'Страница из двух параллельных запросов — мигает; лучше один ответ API.',
      'Выход чистит личный кэш, а не публичный каталог.',
      'Другой порт фронтенда — добавьте его в CORS.',
      'Секрет JWT и .env — не в git.',
      'За 30 минут до демо — только исправления.',
    ],
  };
})();
