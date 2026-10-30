// ═══════════════════════════════════════════════════════════════
//  NestJS #7 · Домашнее задание · ТЗ: MVP команды «Кинотека API»
//
//  Запуск: «npm install» один раз, потом «npm start». Документация — /docs.
//  Проверка: «npm run check:api». Проверка типов: «npm run check».
//
//  Готово: каркас + отзывы (как после урока). Доводим до MVP по чек-листу MVP.md.
//  Команда делит шаги: каждый — в своей ветке, потом Pull Request.
//  Своя тема? Сделайте те же шаги на ней — список тем в MVP.md.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · ИЗМЕНИТЬ И УДАЛИТЬ ФИЛЬМ ───────────────────────────
// Что: dto/update-movie.dto.ts — PartialType(CreateMovieDto).
//      @Patch(":id") и @Delete(":id") @HttpCode(204) — с @ApiSecurity("key").
// Проверка: PATCH /movies/2 → 200 · #2 Мульти-пульти · 2016 · cartoon
//           PATCH /movies/2 → 400 · year: от 1900
//           DELETE /movies/4 → 204
//           GET /movies/4 → 404 · Нет фильма 4



// ── ШАГ 2 · ПОЛЬЗОВАТЕЛЬ И @Public() ───────────────────────────
// Что: common/public.decorator.ts — @Public() через SetMetadata (урок 5).
//      ApiKeyGuard — Reflector: @Public() → пускаем без ключа.
//      common/user.ts — UserGuard (нет x-user → 401 «Представьтесь: заголовок x-user») и @User().
// Проверка: POST /favorites/1 → 401 · Представьтесь: заголовок x-user
// Подсказка: ключ API — для команды и админки, x-user — для действий обычного пользователя.



// ── ШАГ 3 · ИЗБРАННОЕ ──────────────────────────────────────────
// Что: favorites/favorites.module.ts — @Public() @UseGuards(UserGuard) @Controller("favorites").
//      Map: пользователь → id фильмов. POST /favorites/:movieId — нет фильма → 404, уже есть → 409 «Уже в избранном»,
//      ответ { user, count }. GET /favorites — фильмы пользователя. DELETE /favorites/:movieId — 204.
// Проверка: POST /favorites/1 → 201 · aiperi: 1 в избранном
//           POST /favorites/1 → 409 · Уже в избранном
//           POST /favorites/3 → 201 · aiperi: 2 в избранном
//           GET /favorites → 200 · Белый пароход, Звёздный путь
//           DELETE /favorites/3 → 204
//           GET /favorites → 200 · пусто
// Подсказка: последний запрос — от другого пользователя (bek): у него своё избранное.



// ── ШАГ 4 · СВОДКА ДЛЯ ГЛАВНОЙ ─────────────────────────────────
// Что: stats/stats.module.ts — imports: [MoviesModule, ReviewsModule, FavoritesModule]
//      (у Reviews и Favorites добавьте exports). GET /stats →
//      { movies, reviews, favorites: всего записей, topRated: название с лучшей оценкой или null }.
// Проверка: POST /movies/1/reviews → 201 · отзыв #1
//           POST /movies/3/reviews → 201 · отзыв #2
//           GET /stats → 200 · {"movies":4,"reviews":2,"favorites":1,"topRated":"Белый пароход"}



// ── ШАГ 5 · ЧЕК-ЛИСТ ───────────────────────────────────────────
// Итог: пройдите MVP.md, отметьте пункты, напишите README (запуск, ключ, /docs).
//       На следующем уроке Prisma заменит данные в памяти настоящей базой.
