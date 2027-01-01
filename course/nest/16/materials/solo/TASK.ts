// ═══════════════════════════════════════════════════════════════
//  NestJS #16 · Финальный хакатон · Фича команды: отзывы
//
//  Каркас готов (практика урока): безопасные настройки, роли,
//  публичный каталог, вход. Фича сквозная: и API, и страница.
//  Сервер (шаг 1) пишем в ветке feature/reviews-api, страницу
//  (шаги 2 и 3) в ветке feature/reviews-page. Потом два Pull Request,
//  капитан сливает их в main (NestJS #7).
//  Делаете один: хватит одной ветки.
//
//  Терминал 1: cd api, npm install, npm run db:reset, npm start.
//  Терминал 2: cd web, npm install, npm run dev.
//  Страница: http://localhost:5173.
//
//  Проверка шага 1: остановите сервер (Ctrl+C), потом в api
//  npm run check:api. Она оставляет в базе отзыв, поэтому перед
//  шагом 2: npm run db:reset, npm start. В консоли браузера (F12)
//  localStorage.clear(), F5.
//  Проверка шагов 2–3: строки «API: …» в консоли браузера.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · API: МОДУЛЬ ОТЗЫВОВ (api/src/reviews/reviews.module.ts) ──
// Что: ReviewDto: text от 2 до 500 символов, rating целое от 1 до 5,
//      сообщение "$property: от 1 до 5".
//      ReviewsModule: imports: [MoviesModule]. Фильм берём через
//      MoviesService.one: он уже отвечает 404 «Нет фильма 42».
//      GET movies/:id/reviews с @Public() отдаёт { movie, avg, items }.
//      avg округлите до 0.1, отзывов нет: null. У каждого отзыва
//      в items есть user: { name }.
//      POST movies/:id/reviews: userId берём из токена (user.sub).
//      Второй отзыв на тот же фильм база не даст (@@unique, код P2002):
//      ответ 409 «Вы уже написали отзыв».
//      DELETE reviews/:id отвечает 204. Отзыва нет: 404 «Нет отзыва 7»,
//      номер из запроса. Не автор и не админ: 403 «Чужой отзыв».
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
// Подсказка: страница фильма это один запрос: фильм, отзывы и средняя
//      вместе. Два запроса дали бы две загрузки и лишнюю работу.
//      Дальше нужны чистая база и новый запуск сервера:
//      npm run db:reset, npm start.



// ── ШАГ 2 · СТРАНИЦА ФИЛЬМА (web) ──────────────────────────────
// Что: types.ts: Review и MoviePage уже описаны.
//      api.ts: добавьте moviePage(id), addReview(movieId, text, rating),
//      removeReview(id).
//      CatalogPage: название фильма это <Link to={"/movies/" + m.id}>.
//      App: <Route path="/movies/:id" element={<MoviePage />} />.
//      pages/MoviePage.tsx: id = Number(useParams().id), данные берёт
//      useQuery({ queryKey: ["reviews", id], queryFn: () => api.moviePage(id) }).
//      Всё внутри <div className="movie">:
//      <h1>название <small>год</small></h1>;
//      <p className="rating">: «Отзывов пока нет» или
//      «★ 4.5 · 2 отз.» (avg.toFixed(1));
//      <ul className="reviews">, в строке <span>★★★★★ текст — имя</span>.
//      Гость видит вместо формы <p className="hint">
//      <Link to="/login">Войдите</Link>, чтобы написать отзыв</p>.
// Действие: без входа откройте «Белый пароход». «Войти», потом
//      aiperi@mail.kg и secret123. Снова «Белый пароход».
// Проверка: API: GET /movies → 200
//           API: GET /movies/1/reviews → 200
//           API: POST /auth/login → 200
//           API: GET /movies/1/reviews → 200
// Страница: Отзывов пока нет · Войдите, чтобы написать отзыв



// ── ШАГ 3 · НАПИСАТЬ И УДАЛИТЬ ─────────────────────────────────
// Что: кто вошёл, видит <form>: input type="text", select от 5 до 1
//      и «Отправить». Кнопка вызывает addReview, потом
//      queryClient.invalidateQueries({ queryKey: ["reviews", id] }).
//      Ошибка сервера: <p className="error">.
//      Кнопку «Удалить» у отзыва видит только автор
//      (r.userId === me.data?.id) или админ.
// Действие: «Шедевр Айтматова», 5, «Отправить». «Ещё раз», «Отправить».
//      Потом «Удалить».
// Проверка: API: POST /movies/1/reviews → 201
//           API: GET /movies/1/reviews → 200
//           API: POST /movies/1/reviews → 409
//           API: DELETE /reviews/1 → 204
//           API: GET /movies/1/reviews → 200
// Страница: ★ 5.0 · 1 отз. · ★★★★★ Шедевр Айтматова — Айпери → Вы уже написали отзыв → Отзывов пока нет
