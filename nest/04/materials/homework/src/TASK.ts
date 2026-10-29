// ═══════════════════════════════════════════════════════════════
//  NestJS #4 · Домашнее задание · ТЗ: DTO заказа
//
//  Запуск: «npm install» один раз, потом «npm start». Документация — /docs.
//  Проверка: «npm run check:api». Проверка типов: «npm run check».
//
//  Готово: логика заказов (сумма, статус, фильтр). Проверок НЕТ — везде any.
//  Пишем: orders/dto/*.ts, APP_PIPE в app.module.ts, типы в контроллере, swagger.ts.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · ЗАКАЗ И ВКЛЮЧИТЬ ПРОВЕРКУ ──────────────────────────
// Что: orders/dto/create-order.dto.ts —
//        enum Delivery { Pickup = "pickup", Courier = "courier" }
//        CreateOrderDto: customer — строка 2–40; phone — @Matches(/^\+996\d{9}$/) «формат +996XXXXXXXXX»;
//        delivery — @IsEnum(Delivery) «pickup или courier»;
//        items — @IsArray, @ArrayMinSize(1, …«хотя бы один товар»);
//        comment? — @IsOptional @MaxLength(100).
//      AppModule — APP_PIPE: ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }).
//      Контроллер — @Body() dto: CreateOrderDto, сервис — create(dto: CreateOrderDto).
// Проверка: POST /orders → 201 · Заказ #1 · Айпери · 2 поз. · 300 сом · courier · new
//           POST /orders → 400 · phone: формат +996XXXXXXXXX; delivery: pickup или courier; items: хотя бы один товар



// ── ШАГ 2 · АДРЕС — ТОЛЬКО ДЛЯ КУРЬЕРА ─────────────────────────
// Что: address?: @ValidateIf((o) => o.delivery === Delivery.Courier)
//      @Length(5, 200, { message: "$property: нужен для курьера (от 5 символов)" }).
// Проверка: POST /orders → 400 · address: нужен для курьера (от 5 символов)
//           POST /orders → 201 · Заказ #2 · Бекзат · 1 поз. · 300 сом · pickup · new
// Подсказка: ValidateIf включает проверки поля только при условии. Самовывоз — адрес не нужен.



// ── ШАГ 3 · КАЖДАЯ ПОЗИЦИЯ ─────────────────────────────────────
// Что: class OrderItemDto { productId: @IsInt @Min(1); qty: @IsInt @Min(1) @Max(10) «от 1 до 10» }
//      В CreateOrderDto над items: @ValidateNested({ each: true }) и @Type(() => OrderItemDto).
// Проверка: POST /orders → 400 · items.0.qty: от 1 до 10; items.1.productId: больше 0; items.1.productId: целое число
//           POST /orders → 404 · Нет товара 99
//           POST /orders → 400 · items.0.property price should not exist
// Подсказка: без @Type ValidationPipe не знает, что внутри массива — объекты OrderItemDto, и не проверит их.



// ── ШАГ 4 · СТАТУС ─────────────────────────────────────────────
// Что: dto/update-status.dto.ts — enum Status { New = "new", Paid = "paid", Shipped = "shipped", Cancelled = "cancelled" },
//      UpdateStatusDto { status: @IsEnum(Status) «new, paid, shipped или cancelled» }.
// Проверка: PATCH /orders/1/status → 200 · Заказ #1 · Айпери · 2 поз. · 300 сом · courier · paid
//           PATCH /orders/1/status → 400 · status: new, paid, shipped или cancelled



// ── ШАГ 5 · ФИЛЬТР ─────────────────────────────────────────────
// Что: dto/orders-query.dto.ts — status? (@IsOptional @IsEnum), minTotal? (@IsOptional @Type(() => Number) @IsInt @Min(0)).
//      @Get() findAll(@Query() q: OrdersQueryDto).
// Проверка: GET /orders?status=paid → 200 · 1 шт.
//           GET /orders?minTotal=-5 → 400 · minTotal: не меньше 0



// ── ШАГ 6 · ДОКУМЕНТАЦИЯ ───────────────────────────────────────
// Что: swagger.ts, заголовок "Заказы API". @ApiTags("orders"), @ApiProperty в DTO.
//      Для массива: @ApiProperty({ type: [OrderItemDto] }), для enum: @ApiProperty({ enum: Delivery }).
// Проверка: GET /docs-json → 200 · OpenAPI: Заказы API · /orders, /orders/{id}/status



// ── ВОПРОСЫ (ответьте письменно здесь же) ─────────────────────
// 1. Почему «нет товара 99» проверяет сервис, а не DTO?
// 2. Что делают whitelist и forbidNonWhitelisted? Почему без них опасно?
// 3. Зачем @Type(() => OrderItemDto) рядом с @ValidateNested?
//
// Ответы:
