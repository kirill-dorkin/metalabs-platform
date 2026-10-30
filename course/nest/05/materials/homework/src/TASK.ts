// ═══════════════════════════════════════════════════════════════
//  NestJS #5 · Домашнее задание · ТЗ: фильтры и интерсепторы
//
//  Запуск: «npm install» один раз, потом «npm start».
//  Проверка: «npm run check:api». Проверка типов: «npm run check».
//
//  Готово: маршруты /health, /rates, /boom, /errors, /orders, /orders/:id и ErrorsService.
//  Пишем: файлы в src/common/ и подключение в app.module.ts.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · КЛЮЧ — ВЕЗДЕ ───────────────────────────────────────
// Что: common/api-key.guard.ts — нет x-api-key → 401 «Нужен ключ API», не "secret" → 403 «Неверный ключ API».
//      Подключите для ВСЕГО приложения: providers: [{ provide: APP_GUARD, useClass: ApiKeyGuard }].
//      common/all-exceptions.filter.ts — @Catch() (без аргумента — ловит всё).
//        HttpException → его код и текст; любая другая ошибка → 500 «Ошибка сервера».
//        Ответ: { error: { status, message, path } }. Подключите через APP_FILTER.
// Проверка: GET /orders → 401 · {"error":{"status":401,"message":"Нужен ключ API","path":"/orders"}}



// ── ШАГ 2 · ОБЁРТКА ОТВЕТОВ ────────────────────────────────────
// Что: common/wrap.interceptor.ts — next.handle().pipe(map((data) => ({ data }))). APP_INTERCEPTOR.
// Проверка: GET /orders → 200 · data: 2 шт.
// Подсказка: ошибки interceptor не оборачивает — их отвечает фильтр. Фронтенд различает по полю data / error.



// ── ШАГ 3 · @Public() ──────────────────────────────────────────
// Что: common/public.decorator.ts —
//        export const IS_PUBLIC = "isPublic";
//        export const Public = () => SetMetadata(IS_PUBLIC, true);
//      Guard — constructor(private readonly reflector: Reflector) {} и в начале canActivate:
//        reflector.getAllAndOverride<boolean>(IS_PUBLIC, [context.getHandler(), context.getClass()]) → true — пускаем.
//      @Public() — над /health, /rates, /boom, /errors.
// Проверка: GET /health → 200 · data: "ok"



// ── ШАГ 4 · КЭШ ────────────────────────────────────────────────
// Что: common/cache.interceptor.ts — Map: адрес → { value, until }.
//        Есть свежая запись → return of(value) (обработчик НЕ вызывается).
//        Нет → next.handle().pipe(tap((value) => сохранить на 60 секунд)).
//      Над /rates — @UseInterceptors(CacheInterceptor).
// Проверка: GET /rates → 200 · data: USD 87.5 · расчётов: 1
//           GET /rates → 200 · data: USD 87.5 · расчётов: 1
// Подсказка: of — из "rxjs". Второй ответ пришёл из кэша — счётчик расчётов не вырос.



// ── ШАГ 5 · НЕОЖИДАННЫЕ ОШИБКИ ─────────────────────────────────
// Что: фильтр — для не-HttpException ещё и errors.add(req.method + " " + req.url + " — " + текст ошибки).
//      Фильтру нужен ErrorsService: добавьте @Injectable() и constructor — APP_FILTER с useClass внедрит его.
// Проверка: GET /boom → 500 · {"error":{"status":500,"message":"Ошибка сервера","path":"/boom"}}
//           GET /orders/x → 400 · {"error":{"status":400,"message":"Validation failed (numeric string is expected)","path":"/orders/x"}}
//           GET /errors → 200 · data: GET /boom — Сломалось внутри
// Подсказка: клиенту — «Ошибка сервера», подробности — только в журнал. Как в Node #5.



// ── ВОПРОСЫ (ответьте письменно здесь же) ─────────────────────
// 1. В каком порядке Nest вызывает middleware, guard, interceptor, pipe, обработчик и фильтр?
// 2. Почему кэш — это interceptor, а не guard или pipe?
// 3. Зачем @Catch() без аргументов и чем он опаснее @Catch(HttpException)?
//
// Ответы:
