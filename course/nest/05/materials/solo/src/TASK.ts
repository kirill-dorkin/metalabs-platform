// ═══════════════════════════════════════════════════════════════
//  NestJS #5 · Самостоятельно · ТЗ: заметки
//
//  Запуск: «npm install» один раз, потом «npm start».
//  Проверка: «npm run check:api». Проверка типов: «npm run check».
//
//  Готово: модуль заметок, LogService и GET /logs.
//  Сейчас: без заголовка x-user можно всё, а удалить можно чужую заметку.
//  Подглядывать в магазин можно.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · GUARD: ПРЕДСТАВЬТЕСЬ ───────────────────────────────
// Что: common/user.guard.ts: нет заголовка x-user → UnauthorizedException("Представьтесь: заголовок x-user").
//      @UseGuards(UserGuard) над NotesController.
// Проверка: GET /notes → 401 · Представьтесь: заголовок x-user
//           POST /notes → 201 · #1 aiperi: Купить хлеб
//           POST /notes → 201 · #2 bek: Сделать ДЗ



// ── ШАГ 2 · СВОЙ ДЕКОРАТОР @User() ─────────────────────────────
// Что: common/user.decorator.ts:
//        export const User = createParamDecorator((_data: unknown, context: ExecutionContext) =>
//          String(context.switchToHttp().getRequest().headers["x-user"]));
//      В контроллере @Headers("x-user") user → @User() user. Короче и в одном месте.
// Проверка: GET /notes → 200 · 1 шт.



// ── ШАГ 3 · ЧУЖОЕ: НЕЛЬЗЯ ─────────────────────────────────────
// Что: в сервисе remove: заметка не ваша → ForbiddenException("Чужая заметка").
// Проверка: DELETE /notes/1 → 403 · Чужая заметка
//           DELETE /notes/1 → 204
//           GET /notes → 200 · 0 шт.
// Подсказка: guard знает, КТО пришёл. Чья заметка, знает только сервис: ему нужны данные.



// ── ШАГ 4 · ФОРМАТ ОШИБОК ──────────────────────────────────────
// Что: common/http-error.filter.ts, как в магазине: { error: { status, message, path } }.
//      AppModule: { provide: APP_FILTER, useClass: HttpErrorFilter }.
// Проверка: DELETE /notes/abc → 400 · {"error":{"status":400,"message":"Validation failed (numeric string is expected)","path":"/notes/abc"}}



// ── ШАГ 5 · ЖУРНАЛ ЗАПРОСОВ ────────────────────────────────────
// Что: common/logger.middleware.ts: log.add(req.method + " " + req.originalUrl), next().
//      Типы как в магазине: use(req: any, res: any, next: () => void).
//      AppModule implements NestModule: consumer.apply(LoggerMiddleware).forRoutes("notes").
// Проверка: GET /logs → 200 · 8 запросов · последний: DELETE /notes/abc
// Подсказка: в журнале есть и первый запрос, который guard не пустил: middleware работает РАНЬШЕ guard.
