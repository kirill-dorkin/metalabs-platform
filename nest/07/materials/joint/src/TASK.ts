// ═══════════════════════════════════════════════════════════════
//  NestJS #7 · Хакатон · Старт вместе: каркас «Кинотеки API»
//
//  Запуск: один раз «npm install», потом «npm start» — http://localhost:3000, документация — /docs
//  Проверка: «npm run check:api». Проверка типов: «npm run check».
//
//  Это КАРКАС КОМАНДЫ: его делает капитан (сегодня — все вместе), потом каждый
//  добавляет свой модуль в своей ветке. Новой теории нет — собираем уроки 1–6.
//  Готово: movies/seed.ts (данные и enum Genre), main.ts, check.ts.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · НАСТРОЙКИ И «ЖИВ ЛИ СЕРВЕР» ────────────────────────
// Что: setup.ts — helmet(), enableCors({ origin: ["http://localhost:5173"] }) и Swagger:
//        new DocumentBuilder().setTitle("Кинотека API").setVersion("1.0")
//          .addApiKey({ type: "apiKey", name: "x-api-key", in: "header" }, "key").build()
//        SwaggerModule.setup("docs", app, SwaggerModule.createDocument(app, config)).
//      AppModule — AppController: @Get("health") → { status: "ok", name: "Кинотека API" }.
// Проверка: GET /health → 200 · {"status":"ok","name":"Кинотека API"}
// Подсказка: /health — первое, что проверяет команда и хостинг: сервер жив.



// ── ШАГ 2 · ОБЩИЙ МОДУЛЬ И СПИСОК ФИЛЬМОВ ──────────────────────
// Что: common/common.module.ts — providers: APP_PIPE с ValidationPipe({ whitelist, forbidNonWhitelisted, transform }).
//      movies/dto/movies-query.dto.ts — page (1), limit (3), genre? (@IsEnum(Genre)), q? (часть названия).
//      movies/movies.service.ts — копия MOVIES, findAll: фильтр по genre и q → страница { items, total, page, pages }.
//      movies/movies.module.ts — контроллер @ApiTags("movies") @Controller("movies"), @Get() findAll(@Query() q).
//      AppModule — imports: [CommonModule, MoviesModule].
// Проверка: GET /movies → 200 · стр. 1/2 · Белый пароход, Мульти-пульти, Звёздный путь (из 5)
//           GET /movies?genre=drama → 200 · стр. 1/1 · Белый пароход, Джамиля (из 2)
//           GET /movies?q=пароход → 200 · стр. 1/1 · Белый пароход (из 1)
//           GET /movies?genre=horror → 400 · genre: drama, comedy, cartoon или scifi



// ── ШАГ 3 · ОДИН ФИЛЬМ И ФОРМАТ ОШИБОК ─────────────────────────
// Что: GET /movies/:id (ParseIntPipe) — нет → NotFoundException("Нет фильма 42").
//      common/http-error.filter.ts — @Catch(): { error: { status, message, path } }, иначе 500 «Ошибка сервера».
//      CommonModule — { provide: APP_FILTER, useClass: HttpErrorFilter }.
// Проверка: GET /movies/5 → 200 · #5 Джамиля · 1969 · drama
//           GET /movies/42 → 404 · {"error":{"status":404,"message":"Нет фильма 42","path":"/movies/42"}}
// Подсказка: формат ошибок команда договаривается один раз — фронтенду проще.



// ── ШАГ 4 · СОЗДАТЬ — ТОЛЬКО С КЛЮЧОМ ──────────────────────────
// Что: dto/create-movie.dto.ts — title (1–80), year (целое, 1900–2030), genre (@IsEnum).
//      @ApiSecurity("key") @Post() create(@Body() dto). id — счётчик nextId = 6.
//      common/api-key.guard.ts — GET пускаем; нет x-api-key → 401 «Нужен ключ API»;
//        не "team-secret" → 403. CommonModule — APP_GUARD.
// Проверка: POST /movies → 401 · Нужен ключ API
//           POST /movies → 201 · #6 Курманжан датка · 2014 · drama
//           POST /movies → 400 · title: от 1 до 80 символов; year: от 1900



// ── ШАГ 5 · КОНТРАКТ ДЛЯ ФРОНТЕНДА ─────────────────────────────
// Что: ничего не пишем. Откройте /docs — это договор с фронтендом: пути, поля, примеры.
//      Кнопка Authorize — ключ team-secret, Try it out — отправить запрос.
// Проверка: GET /docs-json → 200 · OpenAPI: Кинотека API · /health, /movies, /movies/{id}
// Подсказка: закоммитьте каркас в main — теперь каждый делает свой модуль в своей ветке.
