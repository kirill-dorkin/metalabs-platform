// ═══════════════════════════════════════════════════════════════
//  NestJS #16 · Домашнее задание · ТЗ: FullStack-проект «Кинотека»
//
//  Готово (как после урока): безопасный каркас, роли, каталог, вход, отзывы.
//  Доводим до MVP по чек-листу MVP.md. Команда делит: бэкенд (шаги 1–3) и фронтенд (шаги 4–6) — параллельно,
//  договорившись о контракте (адреса и ответы ниже). Каждый — в своей ветке, потом Pull Request.
//  api/: npm run db:reset → npm start · проверка: npm run check:api. web/: npm run dev · консоль F12.
//  Своя тема? Те же шаги на ней — список тем в MVP.md.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · API: ИЗБРАННОЕ (api/src/favorites) ─────────────────
// Что: FavoritesModule (imports: [MoviesModule]). Пользователь — только user.sub.
//      POST /favorites/:movieId → 201 { count }; нет фильма → 404; уже есть (P2002, @@id в схеме) → 409 «Уже в избранном».
//      GET /favorites → фильмы пользователя. DELETE /favorites/:movieId → 204.
// Проверка: POST /api/favorites/1 → 401 · Нужен токен
//           POST /api/favorites/1 → 201 · в избранном: 1
//           POST /api/favorites/1 → 409 · Уже в избранном
//           POST /api/favorites/42 → 404 · Нет фильма 42
//           POST /api/favorites/3 → 201 · в избранном: 2
//           GET /api/favorites → 200 · Белый пароход, Звёздный путь
//           DELETE /api/favorites/3 → 204



// ── ШАГ 2 · API: СВОДКА ДЛЯ АДМИНА (api/src/stats) ─────────────
// Что: @Roles("admin") GET /stats → { movies, reviews, users, top } — три count в $transaction;
//      top — review.groupBy({ by: ["movieId"], _avg: { rating: true }, orderBy: { _avg: { rating: "desc" } }, take: 1 })
//        → { title, avg } или null.
// Проверка: GET /api/stats → 403 · Нужна роль: admin
//           GET /api/stats → 200 · фильмов 5 · отзывов 1 · пользователей 2 · лучший: Джамиля (5)



// ── ШАГ 3 · API: УДАЛИТЬ ФИЛЬМ ─────────────────────────────────
// Что: @Roles("admin") @Delete(":id") @HttpCode(204) в MoviesController; отзывы и избранное — каскадом (схема).
// Проверка: DELETE /api/movies/5 → 403 · Нужна роль: admin
//           DELETE /api/movies/5 → 204
//           GET /api/movies/5 → 404 · Нет фильма 5
//           GET /api/stats → 200 · фильмов 4 · отзывов 0 · пользователей 2 · лучший: —



// ── ШАГ 4 · СТРАНИЦА «ИЗБРАННОЕ» ───────────────────────────────
// Что: api.ts — favorites(), addFavorite(id), removeFavorite(id), stats(), removeMovie(id).
//      auth.tsx — RequireAuth с state.from (урок 15); LoginPage — navigate(from). logout чистит ["me"] и ["favorites"].
//      pages/FavoritesPage.tsx — <h1>Избранное</h1>, пусто → <p className="count">Пока пусто</p>, <ul className="favorites"> со ссылками.
//      App — <Route path="/favorites" element={<RequireAuth><FavoritesPage /></RequireAuth>} />; в шапке (вошли) — <Link to="/favorites">Избранное</Link>.
//      MoviePage — вошли → кнопка «В избранное» (onSuccess: invalidateQueries(["favorites"])), ошибка → <p className="error">.
// Действие: без входа откройте /favorites → вход aiperi → «Кинотека» → «Джамиля» → «В избранное» дважды → «Избранное».
// Проверка: API: GET /movies → 200
//           API: POST /auth/login → 200
//           API: GET /favorites → 200
//           API: GET /movies/5/reviews → 200
//           API: POST /favorites/5 → 201
//           API: POST /favorites/5 → 409
//           API: GET /favorites → 200
// Страница: Пока пусто → Уже в избранном → 1 фильм в избранном



// ── ШАГ 5 · СТРАНИЦА «СВОДКА» ──────────────────────────────────
// Что: pages/StatsPage.tsx — не admin → <p className="forbidden">Нет доступа</p>; admin → useQuery(["stats"], enabled: admin)
//        и <p className="stats">Фильмов: 5 · Отзывов: 0 · Пользователей: 2 · Лучший: —</p>.
//      В шапке — <Link to="/stats">Сводка</Link> только для admin. Маршрут — тоже под RequireAuth.
// Действие: «Выйти» (вас вернёт на вход — вы были на /favorites), войдите admin@kino.kg → «Сводка».
// Проверка: API: POST /auth/login → 200
//           API: GET /favorites → 200
//           API: GET /stats → 200
// Подсказка: после входа вы снова на /favorites — это state.from из шага 4.



// ── ШАГ 6 · УДАЛИТЬ ФИЛЬМ И «НЕ НАЙДЕН» ────────────────────────
// Что: MoviePage — admin → «Удалить фильм»: onSuccess — invalidateQueries(["movies"]), navigate("/").
//      Ошибка 404 (error instanceof ApiError && status === 404) → <h1>Фильм не найден</h1> и <Link to="/">В каталог</Link>.
// Действие: «Кинотека» → «Джамиля» → «Удалить фильм». Потом откройте /movies/5.
// Проверка: API: GET /movies/5/reviews → 200
//           API: DELETE /movies/5 → 204
//           API: GET /movies → 200
//           API: GET /movies/5/reviews → 404
// Страница: 4 фильма в каталоге · Фильм не найден
// Подсказка: старая страница фильма ещё в кэше — но новый запрос вернул 404, и isError покажет «не найден».



// ── ВОПРОСЫ (ответьте письменно здесь же) ─────────────────────
// 1. Перечислите 5 мер безопасности вашего проекта: где каждая — на сервере или на клиенте?
// 2. Почему кнопка «Удалить фильм» скрыта для обычных пользователей, но это НЕ защита?
// 3. Что в проекте вы сделали бы следующим, если бы было ещё 2 недели?
//
// Ответы:
