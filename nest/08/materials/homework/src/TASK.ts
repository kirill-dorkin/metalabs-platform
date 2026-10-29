// ═══════════════════════════════════════════════════════════════
//  NestJS #8 · Домашнее задание · ТЗ: схема базы проекта («Кинотека»)
//
//  Запуск: «npm install» один раз, потом «npm start». Таблицы: «npm run studio».
//  Проверка: «npm run check:api» — ОЧИЩАЕТ базу. Проверка типов: «npm run check».
//
//  Готово: PrismaService, KinoController (пути), заготовка KinoService.
//  Своя тема хакатона? Сначала сделайте «Кинотеку», потом так же — схему своей темы.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · СХЕМА ──────────────────────────────────────────────
// Что: prisma/schema.prisma —
//        Movie    { id, title String, year Int, genre String, reviews Review[], favorites Favorite[] }
//        Review   { id, author String, rating Int, text String, movieId Int,
//                   movie Movie @relation(fields: [movieId], references: [id], onDelete: Cascade) }
//        Favorite { id, user String, movieId Int, movie Movie @relation(…, onDelete: Cascade)
//                   @@unique([user, movieId]) }
//      npm run db.
// Подсказка: onDelete: Cascade — удалили фильм, его отзывы и избранное удалятся сами.



// ── ШАГ 2 · ФИЛЬМЫ СТРАНИЦАМИ ──────────────────────────────────
// Что: createMovie — movie.create. movies(page, limit, genre) — два запроса одним обращением:
//        const [items, total] = await this.prisma.$transaction([
//          movie.findMany({ where, orderBy: { id: "asc" }, skip: (page - 1) * limit, take: limit }),
//          movie.count({ where }),
//        ]);  → { items, total, page, pages }.
// Проверка: POST /movies → 201 · #1 Белый пароход
//           POST /movies → 201 · #2 Мульти-пульти
//           POST /movies → 201 · #3 Джамиля
//           GET /movies → 200 · стр. 1/2 · Белый пароход, Мульти-пульти (из 3)
//           GET /movies?genre=drama&page=2&limit=1 → 200 · стр. 2/2 · Джамиля (из 2)
// Подсказка: skip и take — страница прямо в базе: не тащим все фильмы в память.



// ── ШАГ 3 · ОТЗЫВЫ И РЕЙТИНГ ───────────────────────────────────
// Что: addReview — review.create({ data: { ...data, movieId } }); "P2003" → 404 «Нет фильма 9».
//      rating — review.aggregate({ where: { movieId }, _avg: { rating: true }, _count: true })
//        → { movieId, count, avg }.
// Проверка: POST /movies/1/reviews → 201 · отзыв #1
//           POST /movies/1/reviews → 201 · отзыв #2
//           POST /movies/9/reviews → 404 · Нет фильма 9
//           GET /movies/1/rating → 200 · {"movieId":1,"count":2,"avg":4.5}
// Подсказка: среднее считает база — не нужно загружать все отзывы.



// ── ШАГ 4 · ИЗБРАННОЕ ──────────────────────────────────────────
// Что: addFavorite — favorite.create; "P2002" → 409 «Уже в избранном»; ответ { user, count } (count — favorite.count).
//      favorites — findMany({ where: { user }, include: { movie: true } }).
// Проверка: POST /favorites/1 → 201 · aiperi: 1 в избранном
//           POST /favorites/1 → 409 · Уже в избранном
//           POST /favorites/2 → 201 · aiperi: 2 в избранном
//           GET /favorites → 200 · Белый пароход, Мульти-пульти



// ── ШАГ 5 · КАРТОЧКА ФИЛЬМА ────────────────────────────────────
// Что: movie(id) — findUnique + include: { reviews: { orderBy: { id: "asc" } }, _count: { select: { favorites: true } } }.
// Проверка: GET /movies/1 → 200 · Белый пароход · отзывов: 2 · в избранном: 1



// ── ШАГ 6 · УДАЛЕНИЕ И СВОДКА ──────────────────────────────────
// Что: removeMovie — movie.delete; "P2025" → 404. stats — три count через $transaction.
// Проверка: DELETE /movies/1 → 204
//           GET /stats → 200 · {"movies":2,"reviews":0,"favorites":1}
//           — сервер перезапущен —
//           GET /stats → 200 · {"movies":2,"reviews":0,"favorites":1}
// Подсказка: отзывы фильма 1 и его избранное исчезли сами — это Cascade.



// ── ВОПРОСЫ (ответьте письменно здесь же) ─────────────────────
// 1. Чем база данных лучше массива в сервисе? Что было бы с данными после перезапуска раньше?
// 2. Что значат коды P2002, P2003 и P2025? Какой HTTP-код вы для каждого выбрали и почему?
// 3. Зачем @@unique([user, movieId]), если можно проверить «уже в избранном» в сервисе?
//
// Ответы:
