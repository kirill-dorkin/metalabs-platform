// ═══════════════════════════════════════════════════════════════
//  NestJS #2 · Практика урока · ТЗ: склад магазина
//
//  Запуск: один раз «npm install», потом «npm start» — http://localhost:3000
//  (изменили код — Ctrl+C и снова npm start).
//  Проверка: «npm run check:api» — напечатает ответы по шагам.
//  Проверка типов: «npm run check» — 0 ошибок.
//
//  Готово: модуль products с уроком 1 — список, один товар, создание.
//  Дорабатываем: src/products/products.controller.ts и products.service.ts.
//  Этот файл — только ТЗ.
//
//  Главное: шаги с 1 по 7. Шаги 8 и 9 делайте, если успели.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · СТРАНИЦЫ ───────────────────────────────────────────
// Что: контроллер — @Query("page", new DefaultValuePipe(1), ParseIntPipe) page: number.
//      сервис — findAll(page, limit) возвращает объект:
//        { items: товары этой страницы, total: всего, page, pages: сколько страниц }
//      limit пока 3. Страница — slice((page - 1) * limit, page * limit).
// Проверка: GET /products → 200 · стр. 1/2 · Чай, Кофе, Сок (из 6)
//           GET /products?page=2 → 200 · стр. 2/2 · Чипсы, Орехи, Торт (из 6)
//           GET /products?page=abc → 400 · Validation failed (numeric string is expected)
// Подсказка: pipes работают по очереди слева направо: сначала значение по умолчанию, потом число.



// ── ШАГ 2 · СКОЛЬКО НА СТРАНИЦЕ ────────────────────────────────
// Что: такой же параметр limit, по умолчанию 3.
//      pages = Math.ceil(total / limit), но не меньше 1.
// Проверка: GET /products?page=2&limit=4 → 200 · стр. 2/2 · Орехи, Торт (из 6)



// ── ШАГ 3 · СОРТИРОВКА: ТОЛЬКО ИЗ СПИСКА ───────────────────────
// Что: в сервисе — export enum Sort { Id = "id", Price = "price", PriceDesc = "-price" }.
//      контроллер — @Query("sort", new DefaultValuePipe(Sort.Id), new ParseEnumPipe(Sort)) sort: Sort.
//      сервис сортирует КОПИЮ: [...list].sort(…). "-price" — от дорогих к дешёвым.
// Проверка: GET /products?sort=price&limit=2 → 200 · стр. 1/3 · Чай, Чипсы (из 6)
//           GET /products?sort=-price&limit=2 → 200 · стр. 1/3 · Торт, Орехи (из 6)
//           GET /products?sort=color → 400 · Validation failed (enum string is expected)



// ── ШАГ 4 · ОДИН ТОВАР И НОВЫЙ ТОВАР — УЖЕ ЕСТЬ ────────────────
// Что: ничего не пишем — проверяем, что после правок всё работает.
//      Вафли получат номер 7: с ними работают шаги 5, 6 и 7.
// Проверка: GET /products/4 → 200 · Чипсы · 80 сом · 25 шт.
//           GET /products/99 → 404 · Нет товара 99
//           POST /products → 201 · Вафли · 95 сом · 20 шт.



// ── ШАГ 5 · PUT — ЗАМЕНИТЬ ЦЕЛИКОМ ─────────────────────────────
// Что: @Put(":id") replace(id, body). Нужны ВСЕ поля: title, category, price, stock.
//      Нет хоть одного → BadRequestException("PUT заменяет целиком: нужны title, category, price, stock").
//      Нет товара → 404 (используйте findOne).
// Проверка: PUT /products/7 → 200 · Вафли шоколадные · 110 сом · 15 шт.
//           PUT /products/7 → 400 · PUT заменяет целиком: нужны title, category, price, stock
// Подсказка: stock бывает 0 — проверяйте stock === undefined, а не !stock.



// ── ШАГ 6 · PATCH — ИЗМЕНИТЬ ЧАСТЬ ─────────────────────────────
// Что: @Patch(":id") update(id, body) — меняет только присланные поля.
//      id менять нельзя: const { id: _ignored, ...changes } = body.
// Проверка: PATCH /products/7 → 200 · Вафли шоколадные · 110 сом · 0 шт.



// ── ШАГ 7 · УДАЛИТЬ ────────────────────────────────────────────
// Что: @Delete(":id") @HttpCode(204) remove(id) — сначала findOne (404), потом filter.
//      Метод ничего не возвращает — у 204 нет тела.
// Проверка: DELETE /products/7 → 204
//           GET /products/7 → 404 · Нет товара 7



// ── ШАГ 8 · ФИЛЬТРЫ (ЕСЛИ УСПЕЛИ) ──────────────────────────────
// Что: @Query("category") category?: string — только эта категория.
//      @Query("inStock", new ParseBoolPipe({ optional: true })) inStock?: boolean
//      — true: stock > 0, false: stock === 0, нет параметра — все.
//      Сначала фильтр, потом сортировка, потом страница.
// Проверка: GET /products?category=snacks → 200 · стр. 1/1 · Чипсы, Орехи (из 2)
//           GET /products?inStock=true → 200 · стр. 1/2 · Чай, Сок, Чипсы (из 4)
//           GET /products?inStock=да → 400 · Validation failed (boolean string is expected)
// Подсказка: много параметров — соберите их в один объект: findAll({ page, limit, sort, … }).



// ── ШАГ 9 · СОЗДАТЬ — СТРОЖЕ (ЕСЛИ УСПЕЛИ) ─────────────────────
// Что: create — без title, category или price → BadRequestException("Нужны title, category, price").
//      stock по умолчанию 0. Ответ 201 Nest даст сам.
// Проверка: POST /products → 400 · Нужны title, category, price
