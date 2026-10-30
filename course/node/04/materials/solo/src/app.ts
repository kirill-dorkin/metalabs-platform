// ═══════════════════════════════════════════════════════════════
//  Node.js #4 · Самостоятельно · ТЗ: задачи по слоям
//
//  Запуск: «npm install», потом «npm run dev» — http://localhost:3000.
//  Проверка: второй терминал → «npm run check:api».
//  Проверка типов: «npm run check» — 0 ошибок.
//
//  Готово: src/middleware/errors.ts (HttpError, notFound, errorHandler),
//  src/todos/todos.repository.ts (данные). Пишете: middleware, сервис,
//  контроллер, маршруты и сборку в этом файле.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · НОМЕР ЗАПРОСА (middleware) ─────────────────────────
// Что: src/middleware/requestId.ts — счётчик let counter = 0; на каждый запрос
//      res.set("X-Request-Id", String(++counter)); next(). Подключите первым.
// Проверка: GET /todos → 200 · 2 шт. · X-Request-Id: 1



// ── ШАГ 2 · СЕРВИС ─────────────────────────────────────────────
// Что: src/todos/todos.service.ts — list(done?: boolean), get(id) (404 «Нет задачи N»),
//      create(text) (пусто → 400 «Нужен text»), complete(id), remove(id), stats().



// ── ШАГ 3 · КОНТРОЛЛЕР И МАРШРУТЫ ──────────────────────────────
// Что: todos.controller.ts + todos.routes.ts; app.use("/todos", todosRouter);
//      в конце notFound и errorHandler.
// Проверка: GET /todos/5 → 404 · Нет задачи 5 · X-Request-Id: 2



// ── ШАГ 4 · СОЗДАТЬ ────────────────────────────────────────────
// Проверка: POST /todos → 400 · Нужен text
//           POST /todos → 201 · Позвонить маме



// ── ШАГ 5 · ДЕЙСТВИЕ «ВЫПОЛНЕНО» ───────────────────────────────
// Что: PATCH /todos/:id/done — сервис complete(id) ставит done: true.
// Проверка: PATCH /todos/3/done → 200 · Позвонить маме ✓



// ── ШАГ 6 · УДАЛИТЬ ────────────────────────────────────────────
// Проверка: DELETE /todos/1 → 204



// ── ШАГ 7 · ФИЛЬТР ─────────────────────────────────────────────
// Что: ?done=true / false — контроллер превращает строку в boolean, сервис фильтрует.
// Проверка: GET /todos?done=true → 200 · 2 шт.



// ── ШАГ 8 · СТАТИСТИКА И ПОРЯДОК МАРШРУТОВ ─────────────────────
// Что: GET /todos/stats → { total, done }.
// Подсказка: маршрут "/stats" должен стоять ДО "/:id" — иначе "stats" примут за id.
// Проверка: GET /todos/stats → 200 · {"total":2,"done":2}
