// ═══════════════════════════════════════════════════════════════
//  NestJS #7 · Хакатон · Фича: отзывы
//
//  Запуск: «npm install» один раз, потом «npm start». Документация: http://localhost:3000/docs
//  Проверка: «npm run check:api». Проверка типов: «npm run check».
//
//  Готово: каркас «Кинотеки», такой же, как в практике. Вы участник команды:
//  делаете СВОЙ модуль и не трогаете чужие файлы. В app.module.ts одна строка.
//  В git: ветка feature/reviews.
//  Нет import? Поставьте курсор на красное имя и нажмите Ctrl и точку.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · МОДУЛЬ ОТЗЫВОВ ─────────────────────────────────────
// Что: reviews/reviews.module.ts: ReviewsService, ReviewsController, ReviewsModule.
//      ReviewsModule: imports: [MoviesModule] (MoviesService уже в exports).
//      @ApiTags("reviews") @Controller(), пути пишем целиком.
//      GET movies/:id/reviews: отзывы фильма; нет фильма → 404 (через moviesService.findOne).
//      AppModule: imports: […, ReviewsModule].
// Проверка: GET /movies/1/reviews → 200 · 0 шт.
//           GET /movies/42/reviews → 404 · Нет фильма 42



// ── ШАГ 2 · НАПИСАТЬ ОТЗЫВ ─────────────────────────────────────
// Что: reviews/dto/create-review.dto.ts: author (2–40), rating (целое 1–5, «$property: от 1 до 5»),
//      text (3–300 символов). @ApiSecurity("key") @Post("movies/:id/reviews"), id отзыва счётчиком.
// Проверка: POST /movies/1/reviews → 201 · #1 Айпери ★5 · Классика!
//           POST /movies/1/reviews → 400 · rating: от 1 до 5; text: от 3 до 300 символов
//           POST /movies/1/reviews → 201 · #2 Бекзат ★4 · Грустно, но красиво
// Подсказка: проверку и ключ даёт каркас, CommonModule уже работает для всех модулей.



// ── ШАГ 3 · РЕЙТИНГ ────────────────────────────────────────────
// Что: GET movies/:id/rating → { movieId, count, avg }. avg с одним знаком после запятой, без отзывов null.
// Проверка: GET /movies/1/rating → 200 · {"movieId":1,"count":2,"avg":4.5}



// ── ШАГ 4 · УДАЛИТЬ ОТЗЫВ ──────────────────────────────────────
// Что: @ApiSecurity("key") @Delete("reviews/:id") @HttpCode(204); нет → 404 «Нет отзыва 1».
// Проверка: DELETE /reviews/1 → 204
//           DELETE /reviews/1 → 404 · Нет отзыва 1
//           GET /movies/1/rating → 200 · {"movieId":1,"count":1,"avg":4}



// ── ШАГ 5 · ФИЧА В КОНТРАКТЕ ───────────────────────────────────
// Что: ничего не пишем, новые пути сами появились в /docs.
// Проверка: GET /docs-json → 200 · OpenAPI: Кинотека API · /health, /movies, /movies/{id}, /movies/{id}/reviews, /movies/{id}/rating, /reviews/{id}
// Подсказка: перед Pull Request запустите npm run check и npm run check:api. Ревьюер смотрит /docs.
