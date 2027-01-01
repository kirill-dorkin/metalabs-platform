// ═══════════════════════════════════════════════════════════════
//  NestJS #7 · Хакатон · Практика: каркас «Кинотеки API»
//
//  Запуск: один раз «npm install», потом «npm start», адрес http://localhost:3000,
//  документация: http://localhost:3000/docs
//  Проверка: «npm run check:api». Проверка типов: «npm run check».
//
//  Это каркас команды. На хакатоне его делает капитан, сегодня каждый пишет свой,
//  чтобы уметь. Новой теории нет: собираем уроки NestJS #1–6.
//  Готово: в src/movies данные (seed.ts), оба DTO (папка dto) и список фильмов
//  со страницами (movies.service.ts). Ещё готовы main.ts и check.ts.
//  Нет import? Поставьте курсор на красное имя и нажмите Ctrl и точку.
//
//  Главное: шаги 2, 3 и 4. Это общий модуль: проверка, ошибки и ключ для всех.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · НАСТРОЙКИ И «ЖИВ ЛИ СЕРВЕР» ────────────────────────
// Что: setup.ts: helmet(), enableCors({ origin: ["http://localhost:5173"] }) и Swagger:
//        new DocumentBuilder().setTitle("Кинотека API").setVersion("1.0")
//          .addApiKey({ type: "apiKey", name: "x-api-key", in: "header" }, "key").build()
//        SwaggerModule.setup("docs", app, SwaggerModule.createDocument(app, config)).
//      app.module.ts: AppController, в нём @Get("health") → { status: "ok", name: "Кинотека API" }.
// Проверка: GET /health → 200 · {"status":"ok","name":"Кинотека API"}
// Подсказка: /health первым проверяют команда и хостинг: сервер жив.



// ── ШАГ 2 · ОБЩИЙ МОДУЛЬ И СПИСОК ФИЛЬМОВ ──────────────────────
// Что: common/common.module.ts: providers, в них APP_PIPE с ValidationPipe({ whitelist, forbidNonWhitelisted, transform }).
//      movies/movies.module.ts: контроллер @ApiTags("movies") @Controller("movies"),
//        @Get() findAll(@Query() q: MoviesQueryDto) вызывает готовый findAll из MoviesService.
//      Там же MoviesModule: controllers, providers и exports: [MoviesService], он понадобится модулю отзывов.
//      AppModule: imports: [CommonModule, MoviesModule].
// Проверка: GET /movies → 200 · стр. 1/2 · Белый пароход, Мульти-пульти, Звёздный путь (из 5)
//           GET /movies?genre=drama → 200 · стр. 1/1 · Белый пароход, Джамиля (из 2)
//           GET /movies?q=пароход → 200 · стр. 1/1 · Белый пароход (из 1)
//           GET /movies?genre=horror → 400 · genre: drama, comedy, cartoon или scifi



// ── ШАГ 3 · ОДИН ФИЛЬМ И ФОРМАТ ОШИБОК ─────────────────────────
// Что: GET /movies/:id (ParseIntPipe). В сервисе findOne: нет фильма → NotFoundException("Нет фильма 42").
//      common/http-error.filter.ts: @Catch(), catch(exception: unknown, host: ArgumentsHost).
//        Ответ { error: { status, message, path } }. Сначала status 500 и message «Ошибка сервера», потом:
//        if (exception instanceof HttpException) {
//          status = exception.getStatus();
//          const body: any = exception.getResponse();
//          message = Array.isArray(body.message) ? body.message.join("; ") : exception.message;
//        }
//      CommonModule: { provide: APP_FILTER, useClass: HttpErrorFilter }.
// Проверка: GET /movies/5 → 200 · #5 Джамиля · 1969 · drama
//           GET /movies/42 → 404 · {"error":{"status":404,"message":"Нет фильма 42","path":"/movies/42"}}
// Подсказка: ValidationPipe кладёт тексты ошибок списком в getResponse().message.
//      Возьмёте только exception.message, и вместо них будет «Bad Request Exception».
//      Проверьте, что строка genre=horror из шага 2 не изменилась.



// ── ШАГ 4 · СОЗДАТЬ ФИЛЬМ ТОЛЬКО С КЛЮЧОМ ──────────────────────
// Что: @ApiSecurity("key") @Post() create(@Body() dto: CreateMovieDto), класс CreateMovieDto готов.
//      В сервисе create: id даёт счётчик nextId, начинается с 6.
//      common/api-key.guard.ts: GET пускаем; нет x-api-key → 401 «Нужен ключ API»;
//        не "team-secret" → 403 «Неверный ключ API». CommonModule: APP_GUARD.
// Проверка: POST /movies → 401 · Нужен ключ API
//           POST /movies → 201 · #6 Курманжан датка · 2014 · drama
//           POST /movies → 400 · title: от 1 до 80 символов; year: от 1900



// ── ШАГ 5 · КОНТРАКТ ДЛЯ ФРОНТЕНДА ─────────────────────────────
// Что: ничего не пишем. Откройте /docs, это договор с фронтендом: пути, поля, примеры.
//      Кнопка Authorize: ключ team-secret. Try it out: отправить запрос.
// Проверка: GET /docs-json → 200 · OpenAPI: Кинотека API · /health, /movies, /movies/{id}
// Подсказка: в команде каркас теперь коммитят в main, и каждый делает свой модуль в своей ветке.
