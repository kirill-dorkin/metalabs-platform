# NestJS #5 · Сценарий совместной практики «Магазин под охраной» (35 мин)

**До старта:** `npm install`. Запуск: `npm start`. Проверка: `npm run check:api`.
ТЗ — `src/TASK.ts`, решение — `teacher/joint-solution/src`.
Готовы: склад, TraceService и GET /trace — журнал последнего запроса к /products. Обработчики уже пишут «handler».

| Шаг | Что | Новое | Мин |
|---|---|---|---|
| 1 | Middleware | NestMiddleware, MiddlewareConsumer, forRoutes | 6 |
| 2 | Guard | CanActivate, ExecutionContext, 401 / 403 | 8 |
| 3 | Interceptor | next.handle(), tap | 6 |
| 4 | Свой pipe | PipeTransform | 4 |
| 5 | Порядок | смотрим /trace | 4 |
| 6 | Filter | @Catch, ArgumentsHost, APP_FILTER | 7 |

## Живые ошибки
- **1.** Уберите `next()` — GET /products висит. Сравните с Express.
- **2.** Верните `false` вместо исключения — 403 «Forbidden resource». Почему исключение лучше?
- **3.** Забудьте `return` перед `next.handle()` — ответа нет. Interceptor обязан вернуть поток.
- **5.** Откройте /trace после /products/abc — обработчика нет: pipe остановил запрос.
- **6.** После фильтра отправьте POST без ключа — ошибка guard тоже в новом формате: фильтр ловит отовсюду.

## Частые ошибки
| Ошибка | Что увидят |
|---|---|
| нет next() | запрос висит |
| return false в guard | 403 без понятного текста |
| нет return у interceptor | пустой ответ / ошибка |
| фильтр без APP_FILTER или @UseFilters | старый формат ошибок |
