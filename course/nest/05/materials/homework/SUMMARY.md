# NestJS #5. Жизненный цикл запроса — шпаргалка

## Порядок (lifecycle)
- middleware → guard → interceptor → pipe.
- обработчик → interceptor (после).
- Любая ошибка → filter.

## Middleware (middleware)
- `use(req, res, next)`: не забыть `next()`.
- `consumer.apply(M).forRoutes("x")`.
- Не знает, какой метод вызовется.

## Guard (guard)
- `canActivate` → true или исключение.
- 401: нет ключа, 403: нельзя.
- `@UseGuards` или `APP_GUARD`.

## Interceptor (interceptor)
- До `next.handle()`: до, в `tap`: после.
- `map`: заменить ответ.
- `of(value)`: ответить без обработчика.

## Pipe и filter (pipe · filter)
- `PipeTransform.transform(value)`.
- `@Catch()` + `host.switchToHttp()`.
- `APP_FILTER`: для всех.

## Декораторы (decorators)
- `createParamDecorator` → `@User()`.
- `SetMetadata` → `@Public()`.
- Reflector читает метку в guard.

## Исключения и ловушки
1. Middleware без next(): запрос висит.
2. Guard с return false даёт общий 403. Бросайте исключение с текстом.
3. Interceptor обязан вернуть next.handle() (с pipe), иначе 500 и обработчик не вызывается.
4. Ошибки interceptor не оборачивает: их ловит фильтр.
5. Middleware работает и для запросов, которые guard потом не пустит.
6. Pipe бросил ошибку: обработчик не вызывается.
7. @Catch(HttpException) не ловит обычный Error.
8. Клиенту «Ошибка сервера», подробности только в журнал.
9. @Public без Reflector в guard остаётся меткой и ничего не делает.
10. Решения по данным (чья заметка) принимает сервис, не guard.

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Жизненный цикл запроса | request lifecycle | «лайфсайкл» | `путь запроса` |
| Промежуточный обработчик | middleware | «мидлвэр» | `NestMiddleware` |
| Охранник | guard | «гард» | `CanActivate` |
| Перехватчик | interceptor | «интерсептор» | `NestInterceptor` |
| Канал преобразования | pipe | «пайп» | `PipeTransform` |
| Фильтр исключений | exception filter | «эксепшн фильтр» | `@Catch()` |
| Контекст выполнения | ExecutionContext | «экзекьюшн контекст» | `switchToHttp()` |
| Не авторизован | Unauthorized | «анаторайзд» | `401` |
| Запрещено | Forbidden | «форбидден» | `403` |
| Метаданные | metadata | «метадата» | `SetMetadata` |
| Отражатель | Reflector | «рефлектор» | `getAllAndOverride` |
| Декоратор параметра | param decorator | «парам декоратор» | `createParamDecorator` |
| Кэш | cache | «кэш» | `of(cached)` |
| Поток | Observable | «обзёрвабл» | `next.handle()` |
