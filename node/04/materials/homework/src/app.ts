// ═══════════════════════════════════════════════════════════════
//  Node.js #4 · Домашнее задание · ТЗ: API заказов по слоям
//
//  Запуск: «npm install», потом «npm run dev» — http://localhost:3000.
//  Проверка: второй терминал → «npm run check:api».
//  Проверка типов: «npm run check» — 0 ошибок. Шпаргалка — SUMMARY.md.
//
//  Готово: middleware/errors.ts, logger.ts, apiKey.ts (как на уроке) и
//  products/products.repository.ts — АСИНХРОННЫЙ (await, как база данных).
//  Пишете: asyncHandler, validate, товары (сервис, контроллер, маршруты),
//  заказы (репозиторий, сервис, контроллер, маршруты) и сборку здесь.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · ОБЁРТКА ДЛЯ async ──────────────────────────────────
// Что: src/middleware/asyncHandler.ts —
//        export const asyncHandler = (fn: (req: Request, res: Response) => Promise<unknown>) =>
//          (req: Request, res: Response, next: NextFunction) => { fn(req, res).catch(next); };
// Зачем: Express 4 не ловит ошибки из async-функций — без обёртки запрос повиснет.



// ── ШАГ 2 · ТОВАРЫ ─────────────────────────────────────────────
// Что: products.service.ts (list, get → 404 «Нет товара N»), контроллер на async,
//      маршруты: GET /products, GET /products/:id — через asyncHandler.
//      Сборка: logger, express.json(), роутеры, notFound, errorHandler.
// Проверка: [лог] GET /products
//           GET /products → 200 · 3 шт.



// ── ШАГ 3 · КЛЮЧ ДЛЯ ЗАКАЗОВ ───────────────────────────────────
// Что: POST и DELETE /orders — с requireKey.
// Проверка: [лог] POST /orders
//           POST /orders → 401 · Нужен ключ API



// ── ШАГ 4 · ПРОВЕРКА ТЕЛА (middleware-фабрика) ─────────────────
// Что: src/middleware/validate.ts —
//        export const validate = (check: (body: any) => string | null) =>
//          (req, res, next) => { const msg = check(req.body ?? {});
//            msg ? next(new HttpError(400, msg)) : next(); };
//      Для заказа: productId и qty — целые > 0, иначе «Нужны productId и qty».
// Проверка: [лог] POST /orders
//           POST /orders → 400 · Нужны productId и qty



// ── ШАГ 5 · СОЗДАТЬ ЗАКАЗ — ПРАВИЛА В СЕРВИСЕ ──────────────────
// Что: orders.repository.ts — массив заказов (id, productId, title, qty, total);
//      orders.service.ts — create({ productId, qty }):
//        товар через productsService.get (404 сам), qty > stock →
//        HttpError(409, "Не хватает на складе: " + title),
//        иначе changeStock(id, −qty) и заказ с total = price × qty.
// Проверка: [лог] POST /orders
//           POST /orders → 201 · заказ 1: Наушники × 2 = 5000
//           [лог] POST /orders
//           POST /orders → 409 · Не хватает на складе: Наушники
//           [лог] POST /orders
//           POST /orders → 404 · Нет товара 9



// ── ШАГ 6 · СПИСОК И ОДИН ЗАКАЗ ────────────────────────────────
// Проверка: [лог] GET /orders
//           GET /orders → 200 · 1 шт.
//           [лог] GET /orders/1
//           GET /orders/1 → 200 · заказ 1: Наушники × 2 = 5000



// ── ШАГ 7 · СКЛАД ПОСЛЕ ЗАКАЗА ─────────────────────────────────
// Проверка: [лог] GET /products/1
//           GET /products/1 → 200 · Наушники, на складе: 3



// ── ШАГ 8 · ОТМЕНА ЗАКАЗА ВОЗВРАЩАЕТ ТОВАР ─────────────────────
// Что: DELETE /orders/:id — сервис: changeStock(productId, +qty), удалить заказ, 204.
// Проверка: [лог] DELETE /orders/1
//           DELETE /orders/1 → 204
//           [лог] GET /products/1
//           GET /products/1 → 200 · Наушники, на складе: 5



// ── ШАГ 9 · ОШИБКА В async — НЕ ВИСИМ ──────────────────────────
// Что: app.get("/crash", asyncHandler(async () => { throw new Error("База недоступна"); })).
// Проверка: [лог] GET /crash
//           [ошибка] База недоступна
//           GET /crash → 500 · Ошибка сервера



// ── ШАГ 10 · 404 ───────────────────────────────────────────────
// Проверка: [лог] GET /nope
//           GET /nope → 404 · Не найдено



// ── ВОПРОСЫ (ответьте письменно здесь, в комментарии) ─────────
// 1) Что делает каждый слой: routes, controller, service, repository?
// 2) Что такое middleware и зачем next()? Чем отличается обработчик ошибок?
// 3) Почему без asyncHandler ошибка в async-маршруте «вешает» запрос?
//
// Ответы:
//
