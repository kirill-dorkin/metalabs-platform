// ═══════════════════════════════════════════════════════════════
//  NestJS #16 · Финальный хакатон · Фича команды: отзывы
//
//  Каркас готов (совместная практика): безопасные настройки, роли, публичный каталог, вход.
//  Фича — сквозная: API + страница. В команде делят так: один — api/src/reviews, другой — web/src/pages/MoviePage.tsx.
//  Работаем в ветке feature/reviews → Pull Request → капитан сливает в main (урок 7).
//  api/: npm run db:reset → npm start · проверка: npm run check:api. web/: npm run dev.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · API: МОДУЛЬ ОТЗЫВОВ (api/src/reviews/reviews.module.ts) ──
// Что: ReviewDto — text 2–500 символов, rating целое 1–5 (сообщение "$property: от 1 до 5").
//      imports: [MoviesModule] — фильм берём через MoviesService.one (он уже кидает 404 «Нет фильма N»).
//      @Public() GET movies/:id/reviews → { movie, avg, items } — avg округлить до 0.1 или null; items с user: { name }.
//      POST movies/:id/reviews — userId = user.sub; P2002 (@@unique movieId+userId) → 409 «Вы уже написали отзыв».
//      DELETE reviews/:id — 204; нет → 404 «Нет отзыва N»; не автор и не admin → 403 «Чужой отзыв».
//      Добавьте ReviewsModule в app.module.ts.
// Проверка: GET /api/movies/1/reviews → 200 · Белый пароход · 0 шт. · средняя —
//           POST /api/movies/1/reviews → 401 · Нужен токен
//           POST /api/movies/1/reviews → 400 · rating: от 1 до 5
//           POST /api/movies/42/reviews → 404 · Нет фильма 42
//           POST /api/movies/1/reviews → 201 · ★5 Шедевр Айтматова
//           POST /api/movies/1/reviews → 409 · Вы уже написали отзыв
//           POST /api/movies/1/reviews → 201 · ★4 Грустно, но сильно
//           GET /api/movies/1/reviews → 200 · Белый пароход · 2 шт. · средняя 4.5
//           DELETE /api/reviews/1 → 403 · Чужой отзыв
//           DELETE /api/reviews/2 → 204
//           GET /api/movies/1/reviews → 200 · Белый пароход · 1 шт. · средняя 5
// Подсказка: страница фильма — ОДИН запрос (фильм + отзывы + средняя). Два параллельных запроса — две загрузки и лишняя работа.



// ── ШАГ 2 · СТРАНИЦА ФИЛЬМА (web) ──────────────────────────────
// Что: types.ts — Review, MoviePage уже описаны. api.ts — moviePage(id), addReview(movieId, text, rating), removeReview(id).
//      CatalogPage — название фильма → <Link to={"/movies/" + m.id}>. App — <Route path="/movies/:id" element={<MoviePage />} />.
//      pages/MoviePage.tsx — id = Number(useParams().id); useQuery(["reviews", id]); <div className="movie">:
//        <h1>название <small>год</small></h1>; <p className="rating">: нет отзывов → «Отзывов пока нет», иначе «★ 4.5 · 2 отз.» (avg.toFixed(1));
//        <ul className="reviews">: <span>★★★★★ текст — имя</span>.
//      Не вошли → <p className="hint"><Link to="/login">Войдите</Link>, чтобы написать отзыв</p>.
// Действие: без входа откройте «Белый пароход». «Войти» → aiperi@mail.kg / secret123 → снова «Белый пароход».
// Проверка: API: GET /movies → 200
//           API: GET /movies/1/reviews → 200
//           API: POST /auth/login → 200
//           API: GET /movies/1/reviews → 200
// Страница: Отзывов пока нет · Войдите, чтобы написать отзыв



// ── ШАГ 3 · НАПИСАТЬ И УДАЛИТЬ ─────────────────────────────────
// Что: вошли → <form>: input type="text", select 5…1, «Отправить» → addReview → invalidateQueries(["reviews", id]).
//      Ошибка → <p className="error">. Кнопка «Удалить» у отзыва — только автору (r.userId === me.id) или admin.
// Действие: «Шедевр Айтматова», 5 → «Отправить». Ещё раз → «Отправить». Потом «Удалить».
// Проверка: API: POST /movies/1/reviews → 201
//           API: GET /movies/1/reviews → 200
//           API: POST /movies/1/reviews → 409
//           API: DELETE /reviews/1 → 204
//           API: GET /movies/1/reviews → 200
// Страница: ★ 5.0 · 1 отз. · ★★★★★ Шедевр Айтматова — Айпери → Вы уже написали отзыв → Отзывов пока нет
