// ═══════════════════════════════════════════════════════════════
//  NestJS #16 · Финальный хакатон · Старт вместе: безопасный каркас «Кинотеки»
//
//  api/ — cd api → npm install → npm run db:reset → npm start (http://localhost:3000/api)
//  web/ — cd web → npm install → npm run dev (http://localhost:5173)
//  Проверка API: в api/ — npm run check:api. Страница — консоль браузера (F12).
//  Сид: admin@kino.kg / admin12345 (admin), aiperi@mail.kg / secret123 (user), 5 фильмов.
//
//  Это КАРКАС КОМАНДЫ (урок 7, но теперь FullStack): капитан делает его первым, потом каждый — свою фичу в ветке.
//  Новой теории нет — собираем уроки 4–15. Готово: база, вход с ролями, фильмы, клиент api.ts и auth.tsx (урок 15).
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · БЕЗОПАСНЫЕ НАСТРОЙКИ (api/src/setup.ts) ────────────
// Что: app.use(helmet()) — защитные заголовки; CORS и префикс /api уже есть;
//      app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })).
// Проверка: GET /api/health → 200 · ok · защитные заголовки: есть ✓



// ── ШАГ 2 · КОМУ ЧТО МОЖНО (api/src/movies/movies.module.ts) ───
// Что: GET /movies и GET /movies/:id — @Public() (каталог видят все, даже без входа).
//      POST /movies — @Roles("admin").
// Проверка: GET /api/movies → 200 · 5 шт.
//           POST /api/movies → 401 · Нужен токен
//           POST /api/movies → 403 · Нужна роль: admin
//           POST /api/movies → 400 · property isAdmin should not exist
//           POST /api/movies → 400 · year: от 1900 до 2030
//           POST /api/movies → 201 · #6 Курманжан датка · 2014
// Подсказка: сначала права на СЕРВЕРЕ — потом кнопки на странице.



// ── ШАГ 3 · ПУБЛИЧНЫЙ КАТАЛОГ И ШАПКА (web) ────────────────────
// Что: pages/CatalogPage.tsx — useQuery(["movies"], api.movies, staleTime: 30_000); <ul className="movies">: название и год.
//      App — <main><Header /><Routes>: "/" → CatalogPage (БЕЗ RequireAuth), "/login" → LoginPage.
//      Header: <Link to="/">Кинотека</Link>; нет токена → <Link to="/login">Войти</Link>,
//        есть → <span className="user">{имя}</span> и «Выйти».
//      api.login теперь отдаёт { accessToken, user } → login(data): setToken + queryClient.setQueryData(["me"], data.user).
//      logout — queryClient.removeQueries({ queryKey: ["me"] }): личное прочь, каталог остаётся.
// Действие: откройте страницу без входа. «Войти» → aiperi@mail.kg / secret123. «Выйти».
// Проверка: API: GET /movies → 200
//           API: POST /auth/login → 200
// Страница: 5 фильмов без входа; после входа — «Айпери», формы добавления НЕТ; после выхода — каталог на месте
// Подсказка: после входа нет GET /auth/me и нет повторного GET /movies — профиль пришёл со входом, каталог свежий (staleTime).



// ── ШАГ 4 · ФОРМА ТОЛЬКО ДЛЯ АДМИНА ────────────────────────────
// Что: CatalogPage — useMe().data?.role === "admin" → <form className="add">: input name="title", input name="year",
//        select name="genre" (drama, comedy, cartoon, scifi), «Добавить» → api.addMovie({ title, year: Number(year), genre });
//        onSuccess — invalidateQueries(["movies"]); ошибка → <p className="error">.
// Действие: войдите admin@kino.kg / admin12345. «Курманжан датка», 1800 → «Добавить». Потом 2014.
// Проверка: API: POST /auth/login → 200
//           API: POST /movies → 400
//           API: POST /movies → 201
//           API: GET /movies → 200
// Страница: year: от 1900 до 2030, потом 6 фильмов
// Подсказка: скрытая форма — удобство. Если Айпери пошлёт POST из консоли — сервер ответит 403 (шаг 2).
