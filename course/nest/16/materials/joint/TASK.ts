// ═══════════════════════════════════════════════════════════════
//  NestJS #16 · Финальный хакатон · Практика урока: безопасный каркас «Кинотеки»
//
//  Каркас сегодня пишет каждый сам, по шагам. В настоящей команде
//  его первым делает капитан, а потом каждый берёт свою фичу в ветке
//  (NestJS #7). Новой теории нет: собираем уроки NestJS #4–15.
//  Готово: база, вход с ролями, фильмы, клиент api.ts и auth.tsx (#15).
//
//  Терминал 1: cd api, npm install, npm run db:reset, npm start.
//  Терминал 2: cd web, npm install, npm run dev.
//  Страница: http://localhost:5173. Сервер: http://localhost:3000/api.
//  Админ: admin@kino.kg, admin12345. Айпери: aiperi@mail.kg, secret123.
//  В базе 5 фильмов.
//
//  Проверка шагов 1–2: остановите сервер (Ctrl+C), потом в api
//  npm run check:api. Она меняет базу. Перед шагом 3 верните пять
//  фильмов: npm run db:reset, npm start. Без перезапуска работает
//  старый код, и каталог отвечает 401. Потом в консоли браузера (F12)
//  localStorage.clear(), F5.
//  Проверка шагов 3–4: строки «API: …» в консоли браузера.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · БЕЗОПАСНЫЕ НАСТРОЙКИ (api/src/setup.ts) ────────────
// Что: app.use(helmet()) добавляет защитные заголовки.
//      Проверка тела запроса:
//      app.useGlobalPipes(new ValidationPipe({ whitelist: true,
//        forbidNonWhitelisted: true, transform: true })).
//      CORS и префикс /api уже есть.
// Проверка: GET /api/health → 200 · ok · защитные заголовки: есть ✓



// ── ШАГ 2 · КОМУ ЧТО МОЖНО (api/src/movies/movies.module.ts) ───
// Что: GET /movies и GET /movies/:id открыты меткой @Public():
//      каталог видят все, даже без входа.
//      POST /movies только для админа: @Roles("admin").
// Проверка: GET /api/movies → 200 · 5 шт.
//           POST /api/movies → 401 · Нужен токен
//           POST /api/movies → 403 · Нужна роль: admin
//           POST /api/movies → 400 · property isAdmin should not exist
//           POST /api/movies → 400 · year: от 1900 до 2030
//           POST /api/movies → 201 · #6 Курманжан датка · 2014
// Подсказка: сначала права на сервере, потом кнопки на странице.
//      Дальше нужны чистая база и новый запуск сервера:
//      npm run db:reset, npm start.



// ── ШАГ 3 · ПУБЛИЧНЫЙ КАТАЛОГ И ШАПКА (web) ────────────────────
// Что: pages/CatalogPage.tsx: фильмы берёт
//      useQuery({ queryKey: ["movies"], queryFn: api.movies, staleTime: 30_000 }).
//      Список <ul className="movies">, в строке название и год.
//      App.tsx: внутри <main> сначала <Header />, потом <Routes>.
//      Адрес "/" ведёт на CatalogPage без RequireAuth, "/login" на LoginPage.
//      Header: тег <header>, в нём <Link to="/">Кинотека</Link>. Нет токена:
//      <Link to="/login">Войти</Link>. Есть токен:
//      <span className="user">{имя}</span> и кнопка «Выйти».
//      auth.tsx: api.login теперь отдаёт { accessToken, user }.
//      login(data) вызывает setToken(data.accessToken) и
//      queryClient.setQueryData(["me"], data.user).
//      LoginPage.tsx: вместо login(data.accessToken) пишем login(data).
//      logout убирает из кэша только личное, каталог остаётся:
//      queryClient.removeQueries({ queryKey: ["me"] }).
// Действие: откройте страницу без входа. «Войти», потом
//      aiperi@mail.kg и secret123. «Выйти».
// Проверка: API: GET /movies → 200
//           API: POST /auth/login → 200
// Страница: 5 фильмов без входа; после входа видно «Айпери», формы
//      добавления нет; после выхода каталог на месте
// Подсказка: после входа нет GET /auth/me и нет второго GET /movies.
//      Профиль пришёл вместе со входом, а каталог ещё свежий (staleTime).



// ── ШАГ 4 · ФОРМА ТОЛЬКО ДЛЯ АДМИНА ────────────────────────────
// Что: в CatalogPage форму видит только админ:
//      useMe().data?.role === "admin".
//      <form className="add">: input name="title", input name="year",
//      select name="genre" (drama, comedy, cartoon, scifi) и кнопка
//      «Добавить». Она вызывает
//      api.addMovie({ title, year: Number(year), genre }).
//      onSuccess: queryClient.invalidateQueries({ queryKey: ["movies"] }).
//      Ошибка сервера: <p className="error">.
// Действие: войдите как admin@kino.kg, admin12345. Название
//      «Курманжан датка», год 1800, «Добавить». Потом год 2014, «Добавить».
// Проверка: API: POST /auth/login → 200
//           API: POST /movies → 400
//           API: POST /movies → 201
//           API: GET /movies → 200
// Страница: year: от 1900 до 2030, потом 6 фильмов
// Подсказка: скрытая форма это удобство, а не защита. Если Айпери
//      пошлёт POST из консоли, сервер ответит 403 (шаг 2).
