// ═══════════════════════════════════════════════════════════════
//  NestJS #5 · Практика · ТЗ: магазин под охраной
//
//  Запуск: один раз «npm install», потом «npm start», адрес http://localhost:3000
//  Проверка: «npm run check:api». Проверка типов: «npm run check».
//
//  Готово: модуль товаров, TraceService (журнал одного запроса) и GET /trace.
//  Обработчики уже пишут в журнал «handler». Каждая новая часть тоже пишет:
//  так мы увидим, в каком порядке Nest их вызывает.
//  Пишем: файлы в src/common/, правки app.module.ts и products.module.ts.
//  Нет import? Поставьте курсор на красное имя и нажмите Ctrl и точку.
//
//  Главное: шаги с 1 по 5. Шаг 6 делайте, если успели.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · MIDDLEWARE: НОМЕР ЗАПРОСА ──────────────────────────
// Что: common/request-id.middleware.ts:
//        @Injectable() export class RequestIdMiddleware implements NestMiddleware {
//          constructor(private readonly trace: TraceService) {}
//          use(req: any, res: any, next: () => void) {
//            const id = this.trace.start(); this.trace.add("middleware");
//            res.setHeader("X-Request-Id", String(id)); next();
//          }
//        }
//      any, потому что типов Express в этом проекте нет, а без типа сборка остановится.
//      AppModule implements NestModule:
//        configure(consumer: MiddlewareConsumer) { consumer.apply(RequestIdMiddleware).forRoutes("products"); }
// Проверка: GET /products → 200 · 3 шт. · запрос #1
// Подсказка: забудете next(), и запрос повиснет, как в Express.



// ── ШАГ 2 · GUARD: КЛЮЧ ДЛЯ ИЗМЕНЕНИЙ ──────────────────────────
// Что: common/api-key.guard.ts, ApiKeyGuard implements CanActivate:
//        constructor с trace, как в шаге 1. Потом this.trace.add("guard");
//        const req = context.switchToHttp().getRequest();
//        GET пускаем (return true). Нет заголовка x-api-key → UnauthorizedException("Нужен ключ API").
//        Ключ не "secret" → ForbiddenException("Неверный ключ API").
//      @UseGuards(ApiKeyGuard) ставим над классом контроллера.
// Проверка: POST /products → 401 · Нужен ключ API
//           POST /products → 403 · Неверный ключ API
//           POST /products → 201 · Вафли
// Подсказка: 401 это «кто вы?», 403 это «вас знаю, но нельзя».



// ── ШАГ 3 · INTERCEPTOR: ВРЕМЯ ОТВЕТА ──────────────────────────
// Что: common/timing.interceptor.ts, TimingInterceptor implements NestInterceptor:
//        constructor(private readonly trace: TraceService) {}
//        intercept(context: ExecutionContext, next: CallHandler) {
//          this.trace.add("interceptor: до");
//          const res = context.switchToHttp().getResponse();
//          const started = Date.now();
//          return next.handle().pipe(tap(() => { this.trace.add("interceptor: после");
//            res.setHeader("X-Response-Time", Date.now() - started + "ms"); })); }
//      (tap из "rxjs"). Над контроллером: @UseInterceptors(TimingInterceptor).
// Проверка: GET /products/2 → 200 · Кофе · X-Response-Time ✓
// Подсказка: всё до next.handle() работает ДО обработчика, внутри tap ПОСЛЕ.



// ── ШАГ 4 · СВОЙ PIPE ──────────────────────────────────────────
// Что: common/parse-id.pipe.ts, ParseIdPipe implements PipeTransform<string, number>:
//        constructor с trace, как в шаге 1. Потом this.trace.add("pipe");
//        не целое или меньше 1 → BadRequestException("id: положительное число").
//      В контроллере: @Param("id", ParseIdPipe) вместо ParseIntPipe.
// Проверка: GET /products/0 → 400 · id: положительное число
//           GET /products/abc → 400 · id: положительное число



// ── ШАГ 5 · ПОРЯДОК ────────────────────────────────────────────
// Что: ничего не пишем, смотрим журнал. Pipe не пропустил «abc», обработчика нет.
//      Потом нормальный запрос: полный путь.
// Проверка: GET /trace → 200 · middleware → guard → interceptor: до → pipe
//           GET /products/2 → 200 · Кофе
//           GET /trace → 200 · middleware → guard → interceptor: до → pipe → handler → interceptor: после



// ── ШАГ 6 · EXCEPTION FILTER: ОДИН ФОРМАТ ОШИБОК ───────────────
// Что: common/http-error.filter.ts:
//        @Catch(HttpException) export class HttpErrorFilter implements ExceptionFilter {
//          catch(exception: HttpException, host: ArgumentsHost) { ответить { error: { status, message, path } } }
//        }
//      status: exception.getStatus(); message: exception.message;
//      path: адрес из host.switchToHttp().getRequest().url.
//      AppModule: providers: [{ provide: APP_FILTER, useClass: HttpErrorFilter }].
// Проверка: GET /products/99 → 404 · {"error":{"status":404,"message":"Нет товара 99","path":"/products/99"}}
// Подсказка: фильтр ловит ошибки отовсюду: из guard, pipe и сервиса. Посмотрите POST без ключа.
