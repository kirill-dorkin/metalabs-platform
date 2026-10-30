// ═══════════════════════════════════════════════════════════════
//  NestJS #10 · Практика вместе · ТЗ: магазин — переезд на базу
//
//  Команды: db:migrate -- --name …, db:reset, seed, studio, start, check:api (пересоздаёт базу).
//
//  Готово: магазин В ПАМЯТИ (shop.service.ts) — API работает. Контроллер и DTO НЕ меняем:
//  фронтенд не должен заметить переезд. Меняем только сервис — это и есть рефакторинг.
//  Где память врёт — смотрите подсказки к шагам 3 и 5 (и комментарий ⚠ в shop.service.ts).
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · СХЕМА И МИГРАЦИЯ ───────────────────────────────────
// Что: prisma/schema.prisma —
//        Product   { id, title String, price Int, stock Int, items OrderItem[] }
//        Order     { id, customer String, total Int, status String @default("new"), createdAt DateTime @default(now()), items OrderItem[] }
//        OrderItem { id, orderId Int → Order (onDelete: Cascade), productId Int → Product, qty Int, price Int }
//      npm run db:migrate -- --name init.
// Подсказка: price в позиции — цена НА МОМЕНТ покупки. Подорожает товар — старый заказ не изменится.



// ── ШАГ 2 · СИД И ТОВАРЫ ИЗ БАЗЫ ───────────────────────────────
// Что: seed.ts — upsert по id: Чай 60 (40 шт.), Кофе 120 (5 шт.), Сок 90 (12 шт.).
//      ShopService — constructor(private readonly prisma: PrismaService); products() — findMany по id.
// Проверка: GET /products → 200 · Чай (40), Кофе (5), Сок (12)



// ── ШАГ 3 · ЗАКАЗ — ВСЁ ИЛИ НИЧЕГО ─────────────────────────────
// Что: createOrder → return this.prisma.$transaction(async (tx) => { … }) — внутри только tx, не this.prisma.
//      Для каждой позиции: tx.product.findUnique (нет → 404), потом списать С УСЛОВИЕМ:
//        const { count } = await tx.product.updateMany({ where: { id, stock: { gte: qty } }, data: { stock: { decrement: qty } } });
//        count === 0 → ConflictException("Мало на складе: Кофе, есть 5").
//      В конце: tx.order.create({ data: { customer, total, items: { create: items } } }).
// Проверка: POST /orders → 201 · Заказ #1 · Айпери · 2 поз. · 210 сом · new
//           GET /products → 200 · Чай (38), Кофе (5), Сок (11)
//           POST /orders → 409 · Мало на складе: Кофе, есть 5
//           GET /products → 200 · Чай (38), Кофе (5), Сок (11)
//           POST /orders → 404 · Нет товара 9
// Подсказка: второй заказ: чай (хватает) + 10 кофе (нет). В памяти чай уже списался бы — 37.
//            Транзакция откатила всё: чай остался 38.



// ── ШАГ 4 · ЗАКАЗ С ПОЗИЦИЯМИ ──────────────────────────────────
// Что: order(id) — findUnique({ where: { id }, include: { items: { include: { product: true } } } }), нет → 404.
// Проверка: GET /orders/1 → 200 · Заказ #1 · Айпери · Чай × 2, Сок × 1 · 210 сом · new



// ── ШАГ 5 · ДВА ПОКУПАТЕЛЯ ОДНОВРЕМЕННО ────────────────────────
// Что: ничего не пишем. Кофе 5 шт., два заказа по 3 приходят одновременно.
//      Условие stock >= qty внутри updateMany — база не даст уйти в минус.
// Проверка: 2 заказа одновременно → 201 и 409
//           GET /products → 200 · Чай (38), Кофе (2), Сок (11)
// Подсказка: «прочитать stock, проверить в JS, потом записать» — между чтением и записью успеет второй.



// ── ШАГ 6 · ОТМЕНА — ТОЖЕ ТРАНЗАКЦИЯ ───────────────────────────
// Что: cancel(id) — $transaction: найти заказ с items (нет → 404), статус не "new" → 409 «Заказ уже cancelled»,
//      вернуть каждую позицию: product.update({ data: { stock: { increment: qty } } }), статус "cancelled".
// Проверка: POST /orders/1/cancel → 201 · Заказ #1 · Айпери · 210 сом · cancelled
//           POST /orders/1/cancel → 409 · Заказ уже cancelled
//           GET /products → 200 · Чай (40), Кофе (2), Сок (12)



// ── ШАГ 7 · СПИСОК ─────────────────────────────────────────────
// Что: orders() — findMany по id.
// Проверка: GET /orders → 200 · 2 шт.
