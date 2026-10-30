// ═══════════════════════════════════════════════════════════════
//  NestJS #9 · Домашнее задание · ТЗ: каталог в базе («Кинотека»)
//
//  Команды: db:migrate -- --name …, db:reset, seed, studio, start, check:api (пересоздаёт базу).
//  Готово: схема с урока 8 (Movie, Review, Favorite), PrismaService, ValidationPipe, заготовка модуля фильмов.
//  ВНИМАНИЕ: без первой миграции ничего не запустится — это шаг 1.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · МИГРАЦИЯ И СИД ─────────────────────────────────────
// Что: npm run db:migrate -- --name init.
//      src/seed.ts — upsert по id: 5 фильмов (Белый пароход 1976 drama, Мульти-пульти 2015 cartoon,
//      Звёздный путь 2009 scifi, Бишкек, я люблю тебя 2016 comedy, Джамиля 1969 drama)
//      и 3 отзыва (два у фильма 1, один у фильма 2). npm run db:reset.



// ── ШАГ 2 · ВТОРАЯ МИГРАЦИЯ ────────────────────────────────────
// Что: в Movie — description String?, createdAt DateTime @default(now()), deletedAt DateTime?.
//      npm run db:migrate -- --name movie_details. В сид — описания: 1 «Мальчик и белый пароход», 4 «Четыре истории».
//      В update сида — deletedAt: null (повторный сид «воскрешает» удалённые).



// ── ШАГ 3 · СПИСОК ─────────────────────────────────────────────
// Что: MoviesQueryDto — page (1), limit (3, до 50), genre? (@IsIn), sort? ("year" | "-year").
//      where: { deletedAt: null, genre }, orderBy по year, findMany + count в $transaction,
//      select: { id, title, year, _count: { select: { reviews: true } } }.
// Проверка: GET /movies → 200 · стр. 1/2 · Белый пароход (2 отз.), Мульти-пульти (1 отз.), Звёздный путь (0 отз.) (из 5)
//           GET /movies?genre=drama&sort=-year → 200 · стр. 1/1 · Белый пароход (2 отз.), Джамиля (0 отз.) (из 2)
//           GET /movies/1 → 200 · #1 Белый пароход · 1976 · Мальчик и белый пароход



// ── ШАГ 4 · DTO: СОЗДАТЬ И ИЗМЕНИТЬ ────────────────────────────
// Что: CreateMovieDto — title 1–80, year 1900–2030, genre @IsIn([...]) «drama, comedy, cartoon или scifi», description?.
//      UpdateMovieDto = PartialType(…). one(id) — findFirst({ where: { id, deletedAt: null } }).
// Проверка: POST /movies → 201 · #6 Курманжан датка · 2014
//           POST /movies → 400 · title: от 1 до 80 символов; year: от 1900; genre: drama, comedy, cartoon или scifi
//           PATCH /movies/6 → 200 · #6 Курманжан датка · 2014 · Алайская царица
//           PATCH /movies/99 → 404 · Нет фильма 99



// ── ШАГ 5 · КОРЗИНА ────────────────────────────────────────────
// Что: DELETE /movies/:id + 204 — deletedAt = new Date().
//      GET /movies/trash — фильмы с deletedAt: { not: null } (выше :id!).
//      POST /movies/:id/restore — вернуть (deletedAt = null); не в корзине → 404 «В корзине нет фильма 2».
// Проверка: DELETE /movies/2 → 204
//           GET /movies/2 → 404 · Нет фильма 2
//           GET /movies/trash → 200 · Мульти-пульти
//           POST /movies/2/restore → 201 · #2 Мульти-пульти · 2015
//           POST /movies/2/restore → 404 · В корзине нет фильма 2
// Подсказка: deletedAt вместо isActive — видно, КОГДА удалили. Отзывы фильма при этом целы.



// ── ШАГ 6 · СИД ЕЩЁ РАЗ ────────────────────────────────────────
// Что: ничего не пишем — проверка запускает сид повторно. Дублей быть не должно, новый фильм #6 остался.
// Проверка: — сид запущен повторно —
//           GET /movies?limit=10 → 200 · стр. 1/1 · Белый пароход (2 отз.), Мульти-пульти (1 отз.), Звёздный путь (0 отз.), Бишкек, я люблю тебя (0 отз.), Джамиля (0 отз.), Курманжан датка (0 отз.) (из 6)



// ── ВОПРОСЫ (ответьте письменно здесь же) ─────────────────────
// 1. Чем prisma migrate dev отличается от prisma db push? Почему папку migrations коммитят в git?
// 2. Почему в сиде upsert, а не create?
// 3. Чем «мягкое» удаление (deletedAt) лучше настоящего delete для магазина или кинотеки?
//
// Ответы:
