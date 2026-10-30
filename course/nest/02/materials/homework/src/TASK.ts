// ═══════════════════════════════════════════════════════════════
//  NestJS #2 · Домашнее задание · ТЗ: CRUD категорий
//
//  Запуск: «npm install» один раз, потом «npm start».
//  Проверка: «npm run check:api». Проверка типов: «npm run check».
//
//  Готово: модуль catalog — данные в сервисе и два пустых контроллера.
//  Один сервис CatalogService на оба контроллера.
//  Пишем: catalog.service.ts, categories.controller.ts, products.controller.ts.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · СПИСОК И СОРТИРОВКА ────────────────────────────────
// Что: GET /categories. ?sort — enum Sort { Id = "id", Name = "name" } + ParseEnumPipe,
//      по умолчанию id. Ответ — массив категорий.
// Проверка: GET /categories → 200 · Напитки, Снеки, Десерты
//           GET /categories?sort=name → 200 · Десерты, Напитки, Снеки



// ── ШАГ 2 · ОДНА КАТЕГОРИЯ ─────────────────────────────────────
// Что: GET /categories/:id с ParseIntPipe. Нет — NotFoundException("Нет категории " + id).
// Проверка: GET /categories/2 → 200 · Снеки /snacks
//           GET /categories/9 → 404 · Нет категории 9



// ── ШАГ 3 · СОЗДАТЬ ────────────────────────────────────────────
// Что: POST /categories. Нужны name и slug — иначе 400 «Нужны name и slug».
//      slug уже есть — ConflictException("Slug games уже занят") (подставьте свой slug).
// Проверка: POST /categories → 201 · Игры /games
//           POST /categories → 409 · Slug games уже занят
//           POST /categories → 400 · Нужны name и slug



// ── ШАГ 4 · PUT ────────────────────────────────────────────────
// Что: PUT /categories/:id — заменить name и slug. Нет хоть одного → 400
//      «PUT заменяет целиком: нужны name и slug».
// Проверка: PUT /categories/4 → 200 · Настольные игры /board-games
//           PUT /categories/4 → 400 · PUT заменяет целиком: нужны name и slug



// ── ШАГ 5 · PATCH ──────────────────────────────────────────────
// Что: PATCH /categories/:id — только присланное. Новый slug занят ДРУГОЙ категорией → 409.
// Проверка: PATCH /categories/4 → 409 · Slug drinks уже занят
//           PATCH /categories/4 → 200 · Настолки /board-games
// Подсказка: проверку slug из шагов 3–5 вынесите в один private-метод: slugFree(slug, exceptId?).



// ── ШАГ 6 · СТАТИСТИКА — ВЫШЕ :id ──────────────────────────────
// Что: GET /categories/stats → { categories, products, empty } — empty: категории без товаров.
// Проверка: GET /categories/stats → 200 · {"categories":4,"products":5,"empty":2}



// ── ШАГ 7 · ТОВАРЫ КАТЕГОРИИ ───────────────────────────────────
// Что: вложенный маршрут — в CategoriesController @Get(":id/products").
//      page (1) и limit (2) — как на уроке. Ответ: { items, total, page, pages }.
//      Нет категории → 404.
// Проверка: GET /categories/1/products → 200 · стр. 1/2 · Чай, Кофе (из 3)
//           GET /categories/1/products?page=2 → 200 · стр. 2/2 · Сок (из 3)
//           GET /categories/9/products → 404 · Нет категории 9



// ── ШАГ 8 · ДОБАВИТЬ ТОВАР В КАТЕГОРИЮ ─────────────────────────
// Что: @Post(":id/products") — categoryId берём из адреса, не из тела.
//      Нет title или price <= 0 → 400 «Нужны title и цена больше 0».
// Проверка: POST /categories/3/products → 201 · Торт · 300 сом · кат. 3
//           POST /categories/3/products → 400 · Нужны title и цена больше 0



// ── ШАГ 9 · УДАЛИТЬ КАТЕГОРИЮ ──────────────────────────────────
// Что: DELETE /categories/:id + @HttpCode(204).
//      В категории есть товары → ConflictException("В категории 3 товара — сначала удалите их").
// Проверка: DELETE /categories/1 → 409 · В категории 3 товара — сначала удалите их
//           DELETE /categories/4 → 204



// ── ШАГ 10 · УДАЛИТЬ ТОВАР ─────────────────────────────────────
// Что: ProductsController — DELETE /products/:id + 204. Нет товара → 404 «Нет товара 6».
// Проверка: DELETE /products/6 → 204
//           GET /categories/stats → 200 · {"categories":3,"products":5,"empty":1}



// ── ВОПРОСЫ (ответьте письменно здесь же) ─────────────────────
// 1. Чем PUT отличается от PATCH? Что будет, если в PUT прислать только name?
// 2. Почему @Get("stats") должен стоять выше @Get(":id")?
// 3. Почему товар удаляется по /products/:id, а создаётся по /categories/:id/products?
//
// Ответы:
