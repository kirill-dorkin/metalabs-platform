// ═══════════════════════════════════════════════════════════════
//  NestJS #14 · Домашнее задание · ТЗ: фронтенд на своём API
//
//  api/ — ГОТОВ: каталог товаров. cd api → npm install → npm run db:reset (7 товаров) → npm start
//  web/ — пишем мы: cd web → npm install → npm run dev → http://localhost:5173. Консоль браузера — F12.
//  Адреса: GET /api/products?page=1&q=текст → { items, total, page, pages } (по 5 на страницу),
//          POST /api/products { name, price }, DELETE /api/products/:id.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · КЛИЕНТ С ApiError И ПЕРВАЯ СТРАНИЦА ────────────────
// Что: web/src/api.ts — class ApiError extends Error { status: number; messages: string[] } (super(messages.join("; "))).
//      request<T> — лог "API: METHOD " + decodeURIComponent(path) + " → " + status; !res.ok → throw new ApiError(...);
//        message у Nest — строка или массив: приводим к массиву.
//      api.products(page, q) — адрес через new URLSearchParams({ page: String(page) }), q — только если не пустой.
//      types.ts — Page<T> = { items: T[]; total; page; pages }.
//      App — useQuery({ queryKey: ["products", page, q], …, placeholderData: keepPreviousData });
//        <ul className="products">: «Название — 120 000 сом» и кнопка «Удалить».
// Проверка: API: GET /products?page=1 → 200
// Страница: 5 товаров · Стр. 1 из 2



// ── ШАГ 2 · СТРАНИЦЫ ───────────────────────────────────────────
// Что: <div className="pager">: «Назад» (disabled на первой), <span className="page">Стр. X из Y</span>, «Вперёд» (disabled на последней).
// Действие: «Вперёд».
// Проверка: API: GET /products?page=2 → 200
// Страница: Xiaomi 14, Acer Aspire · Стр. 2 из 2
// Подсказка: keepPreviousData — пока грузится страница 2, видна страница 1, а не «Загрузка…».



// ── ШАГ 3 · ПОИСК С ПЕРВОЙ СТРАНИЦЫ ────────────────────────────
// Что: форма: input className="search" + «Найти» → setQ(search.trim()) И setPage(1).
// Действие: «book» → «Найти» (вы были на странице 2!).
// Проверка: API: GET /products?page=1&q=book → 200
// Страница: MacBook Air, ASUS Zenbook · Стр. 1 из 1
// Подсказка: без setPage(1) запросится page=2&q=book — пустая страница.



// ── ШАГ 4 · ОШИБКИ ПО ПОЛЯМ ────────────────────────────────────
// Что: форма: input name="name", input name="price", «Добавить» → add.mutate({ name, price: Number(price) }).
//      Ошибка — add.error instanceof ApiError → <ul className="errors"> по одному <li> на сообщение.
//      onSuccess: очистить поля и invalidateQueries({ queryKey: ["products"] }).
// Действие: пустое название и цена -5 → «Добавить». Потом «Bookshelf», 5000 → «Добавить».
// Проверка: API: POST /products → 400
//           API: POST /products → 201
//           API: GET /products?page=1&q=book → 200
// Страница: name: от 2 до 60 символов · price: не меньше 1, потом 3 товара



// ── ШАГ 5 · УДАЛИТЬ ПОСЛЕДНИЙ НА СТРАНИЦЕ ──────────────────────
// Что: «Удалить» → api.removeProduct(id) → invalidateQueries.
//      Страница стала пустой и page > 1 → setPage(page - 1) (useEffect по data; пока isPlaceholderData — не трогаем).
// Действие: очистите поиск → «Найти», «Вперёд», удалите все три товара страницы 2.
// Проверка: API: GET /products?page=1 → 200
//           API: GET /products?page=2 → 200
//           API: DELETE /products/8 → 204
//           API: GET /products?page=2 → 200
//           API: DELETE /products/7 → 204
//           API: GET /products?page=2 → 200
//           API: DELETE /products/6 → 204
//           API: GET /products?page=2 → 200
//           API: GET /products?page=1 → 200
// Страница: Стр. 1 из 1 · 5 товаров



// ── ВОПРОСЫ (ответьте письменно здесь же) ─────────────────────
// 1. Что такое CORS и почему Postman работает с API без него, а браузер — нет?
// 2. Зачем адрес API вынесен в web/.env (VITE_API_URL)?
// 3. Почему проверку длины названия делает сервер, даже если форма тоже её проверяет?
//
// Ответы:
