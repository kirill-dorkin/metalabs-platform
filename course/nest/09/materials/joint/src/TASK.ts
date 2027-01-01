// ═══════════════════════════════════════════════════════════════
//  NestJS #9 · Практика · ТЗ: каталог, миграции и сид
//
//  Команды (npm run …):
//    db:migrate -- --name имя  — новая миграция из изменений схемы (prisma migrate dev)
//    db:reset                 — пересоздать базу: все миграции + сид
//    seed                     — только сид
//    studio                   — таблицы в браузере
//    start                    — применить миграции и запустить сервер
//    check:api                — ПЕРЕСОЗДАЁТ базу и печатает ответы по шагам
//
//  Готово: схема и каталог с урока 8, PrismaService, данные для сида в src/seed.ts.
//  В классе делаем шаги 1–5. Шаги 6 и 7 доделайте дома или здесь, если осталось время.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · ПЕРВАЯ МИГРАЦИЯ ────────────────────────────────────
// Что: выполните в терминале команду (npm run db:migrate -- --name init).
//      Появится папка prisma/migrations/…_init/migration.sql — откройте: это SQL, который создал таблицы.
// Итог: миграции — история базы. Их коммитят в git: у всей команды одна и та же схема.
// Подсказка: db push (урок 8) — для черновиков. migrate — когда база уже настоящая.



// ── ШАГ 2 · СИД ────────────────────────────────────────────────
// Что: src/seed.ts: массивы categories и products готовы, допишите функцию seed(prisma):
//        категории: цикл и prisma.category.upsert({ where: { slug }, update: { name }, create: … });
//        потом товары: так же, upsert по id.
//      package.json уже знает команду сида — npm run db:reset сам его запустит.
// Проверка: GET /categories → 200 · Напитки (3), Снеки (2), Десерты (1)
// Подсказка: upsert — «есть — обновить, нет — создать». Поэтому сид можно запускать повторно:
//      запустите npm run seed два раза, ошибки не будет.



// ── ШАГ 3 · ВТОРАЯ МИГРАЦИЯ ────────────────────────────────────
// Что: в модель Product: description String?  и  isActive Boolean @default(true).
//      npm run db:migrate -- --name product_details — откройте новый migration.sql.
//      В сид — описания: Чай «Чёрный, 100 пакетиков», Кофе «Молотый, 250 г», Орехи «Миндаль», Торт «Медовик».
// Проверка: GET /products/1 → 200 · #1 Чай · 60 сом · Чёрный, 100 пакетиков
// Подсказка: String? — поле может быть пустым (null): старые товары без описания не сломаются.



// ── ШАГ 4 · СОЗДАТЬ И ИЗМЕНИТЬ С DTO ───────────────────────────
// Что: catalog/dto/product.dto.ts — CreateProductDto (title 2–40, description?, price ≥ 1, stock?, categoryId),
//      UpdateProductDto extends PartialType(CreateProductDto) (из "@nestjs/mapped-types").
//      AppModule — APP_PIPE с ValidationPipe({ whitelist, forbidNonWhitelisted, transform }).
//      create — P2003 → 404 «Нет категории 9». update — product.update({ where: { id, isActive: true } }), P2025 → 404.
// Проверка: POST /products → 201 · #7 Вафли · 95 сом
//           POST /products → 400 · title: от 2 до 40 символов; price: больше 0
//           POST /products → 404 · Нет категории 9
//           PATCH /products/7 → 200 · #7 Вафли · 99 сом
//           PATCH /products/99 → 404 · Нет товара 99



// ── ШАГ 5 · МЯГКОЕ УДАЛЕНИЕ ────────────────────────────────────
// Что: DELETE /products/:id + 204 — не удалять строку, а isActive = false.
//      product(id) — findFirst({ where: { id, isActive: true } }).
// Проверка: DELETE /products/7 → 204
//           GET /products/7 → 404 · Нет товара 7
// Подсказка: так удаляют в магазинах — у старых заказов остаётся ссылка на товар.



// ── ШАГ 6 · СПИСОК: СТРАНИЦЫ, ПОИСК, SELECT ────────────────────
// Что: ListQueryDto — page (1), limit (3, до 20), q?.
//      where = { isActive: true, title: { contains: q } }; findMany + count в $transaction;
//      select: { id: true, title: true, price: true } — в списке без описаний.
// Проверка: GET /products?page=2&limit=2 → 200 · стр. 2/3 · Какао, Чипсы (из 6) · без описаний
//           GET /products?q=Ко → 200 · стр. 1/1 · Кофе (из 1) · без описаний
// Подсказка: в SQLite поиск по русским буквам различает регистр: «Ко» найдёт «Кофе», а «ко» — нет.



// ── ШАГ 7 · МНОГО СРАЗУ И ПОВТОРНЫЙ СИД ────────────────────────
// Что: POST /products/bulk — @Body(new ParseArrayPipe({ items: CreateProductDto })) list → product.createMany({ data: list }).
//      categories — считать только активные: _count: { select: { products: { where: { isActive: true } } } }.
// Проверка: POST /products/bulk → 201 · {"count":2}
//           GET /categories → 200 · Напитки (3), Снеки (2), Десерты (3)
//           — сид запущен повторно —
//           GET /categories → 200 · Напитки (3), Снеки (2), Десерты (3)
