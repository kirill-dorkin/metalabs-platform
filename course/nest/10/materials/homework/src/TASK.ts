// ═══════════════════════════════════════════════════════════════
//  NestJS #10 · Домашнее задание · ТЗ: заказы в транзакции
//
//  Команды: db:migrate -- --name …, db:reset, seed, studio, start, check:api.
//  Готово: PrismaService, DTO и ShopController (пути; x-user — покупатель), заготовка ShopService.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · СХЕМА И СИД ────────────────────────────────────────
// Что: Product { id, title, price Int, stock Int }
//      CartItem { id, user String, productId → Product, qty Int, @@unique([user, productId]) }
//      Promo { id, code String @unique, percent Int, usesLeft Int }
//      Order { id, user String, total Int, discount Int @default(0), status String @default("new"), createdAt, items }
//      OrderItem { id, orderId → Order (Cascade), productId → Product, qty Int, price Int }
//      npm run db:migrate -- --name init. Сид: Чай 60 (40), Кофе 120 (5), Сок 90 (12) и промокод SALE10: 10%, usesLeft 1.



// ── ШАГ 2 · КОРЗИНА ────────────────────────────────────────────
// Что: addToCart — нет товара → 404; cartItem.upsert({ where: { user_productId: { user, productId } },
//        update: { qty: { increment: qty } }, create: { … } }) — повторное добавление увеличивает количество.
//      cart(user) → { items: сколько позиций, total: сумма price × qty } (findMany + include product).
// Проверка: POST /cart → 201 · корзина: 1 поз. · 120 сом
//           POST /cart → 201 · корзина: 1 поз. · 180 сом
//           POST /cart → 201 · корзина: 2 поз. · 300 сом
// Подсказка: user_productId — имя, которое Prisma дала составному @@unique([user, productId]).



// ── ШАГ 3 · ОФОРМЛЕНИЕ — ОДНА ТРАНЗАКЦИЯ ───────────────────────
// Что: checkout(user, dto) → $transaction(async (tx) => {
//        корзина пуста → 400 «Корзина пуста»;
//        каждая позиция — updateMany с условием stock >= qty, count 0 → 409 «Мало на складе: Кофе, есть 4»;
//        промокод (если прислали): findUnique по code + updateMany с usesLeft >= 1 и decrement,
//          нет или не списался → 400 «Промокод не действует»; discount = round(total × percent / 100);
//        order.create с items: { create: [...] }, total = сумма − discount; cartItem.deleteMany — очистить корзину.
//      })
// Проверка: POST /checkout → 400 · Корзина пуста
//           POST /checkout → 400 · Промокод не действует
//           GET /products → 200 · Чай (40), Кофе (5), Сок (12)
//           GET /cart → 200 · корзина: 2 поз. · 300 сом
//           POST /checkout → 201 · Заказ #1 · 300 − 30 = 270 сом · new
//           GET /cart → 200 · корзина: 0 поз. · 0 сом
//           GET /products → 200 · Чай (37), Кофе (4), Сок (12)
// Подсказка: с неверным промокодом склад уже списался — но транзакция всё откатила: товары и корзина на месте.



// ── ШАГ 4 · НЕ ХВАТАЕТ ТОВАРА ──────────────────────────────────
// Что: ничего нового — проверка складом в той же транзакции.
// Проверка: POST /cart → 201 · корзина: 1 поз. · 600 сом
//           POST /checkout → 409 · Мало на складе: Кофе, есть 4



// ── ШАГ 5 · СТАТУСЫ И ИСТОРИЯ ──────────────────────────────────
// Что: разрешённые переходы: new → paid или cancelled, paid → shipped. Иначе 409 «Нельзя: paid → new».
//      setStatus — $transaction; cancelled — вернуть товары на склад (increment). orders(user) — заказы покупателя.
// Проверка: PATCH /orders/1/status → 200 · Заказ #1 · 300 − 30 = 270 сом · paid
//           PATCH /orders/1/status → 409 · Нельзя: paid → new
//           POST /cart → 201 · корзина: 1 поз. · 90 сом
//           POST /checkout → 400 · Промокод не действует
//           GET /orders → 200 · 1 шт.
// Подсказка: промокод на одно использование — второй покупатель с SALE10 получает 400.



// ── ВОПРОСЫ (ответьте письменно здесь же) ─────────────────────
// 1. Что случилось бы без транзакции, если промокод неверный, а склад уже списан?
// 2. Почему списываем через updateMany с условием stock >= qty, а не «прочитать и проверить в JS»?
// 3. Зачем хранить price в OrderItem, если цена есть в Product?
//
// Ответы:
