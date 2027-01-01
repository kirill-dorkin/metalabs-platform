// ═══════════════════════════════════════════════════════════════
//  NestJS #3 · Практика · ТЗ: магазин из модулей
//
//  Запуск: один раз «npm install», потом «npm start» — http://localhost:3000
//  (изменили код — Ctrl+C и снова npm start).
//  Проверка: «npm run check:api». Проверка типов: «npm run check».
//  Видите «can't resolve dependencies»? Сервер не запустился:
//  прочитайте в этой строке, какой сервис не найден.
//
//  Готово: модуль склада (products), модуль заказов (orders) без логики,
//  config.ts (настройки), orders/pricing.ts (два способа считать сумму),
//  common/logger.service.ts (журнал). Этот файл — только ТЗ.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · ЗАКАЗ БЕРЁТ ТОВАР У СКЛАДА ─────────────────────────
// Что: ProductsService — метод take(id, qty): findOne, stock -= qty, вернуть товар.
//      ProductsModule — exports: [ProductsService]  (отдать сервис наружу).
//      OrdersModule — imports: [ProductsModule]     (взять).
//      OrdersService — constructor(private readonly products: ProductsService) {}
//        create: товар = this.products.take(…), заказ { id, title, qty, total: price * qty }.
// Проверка: POST /orders → 201 · Заказ #1: Чай × 2 = 120 сом
// Подсказка: уберите exports — при запуске Nest напишет, какую зависимость не нашёл. Прочитайте.



// ── ШАГ 2 · ОДИН СКЛАД НА ВСЕХ ─────────────────────────────────
// Что: ничего не пишем. Заказ уменьшил остаток — и склад это видит,
//      потому что ProductsService один на всё приложение.
// Проверка: GET /products/1 → 200 · Чай · 60 сом · 38 шт.



// ── ШАГ 3 · ПРАВИЛО СКЛАДА ─────────────────────────────────────
// Что: в take — не хватает → ConflictException("Мало на складе: Кофе, есть 0").
//      Нет товара — 404 уже бросает findOne.
// Проверка: POST /orders → 409 · Мало на складе: Кофе, есть 0
//           POST /orders → 404 · Нет товара 99
// Подсказка: правило — в сервисе склада, а не в заказах. Склад лучше знает свои остатки.



// ── ШАГ 4 · НАСТРОЙКИ ПО ТОКЕНУ ────────────────────────────────
// Что: common/common.module.ts —
//        @Global()
//        @Module({ providers: [{ provide: APP_CONFIG, useValue: config }], exports: [APP_CONFIG] })
//        export class CommonModule {}
//      AppModule — imports: [CommonModule, …].
//      AppController — constructor(@Inject(APP_CONFIG) private readonly cfg: AppConfig) {}
//        info() → "Магазин «Утро» · валюта сом".
//      OrdersService — тоже @Inject(APP_CONFIG): qty < 1 или больше cfg.maxQty →
//        BadRequestException("Не больше 5 шт. в заказе").
// Проверка: GET / → 200 · Магазин «Утро» · валюта сом
//           POST /orders → 400 · Не больше 5 шт. в заказе
// Подсказка: AppConfig это тип, после сборки его нет.
//      Поэтому говорим Nest имя: @Inject(APP_CONFIG).



// ── ШАГ 5 · ОБЩИЙ ЖУРНАЛ ───────────────────────────────────────
// Что: CommonModule: LoggerService добавьте в providers и exports.
//      Там же, в common.module.ts, создайте LogsController: @Get("logs")
//      возвращает logger.all(). Добавьте его в controllers модуля.
//      ProductsService.take пишет "склад: Чай −2", OrdersService.create — "заказ #1".
// Проверка: GET /logs → 200 · склад: Чай −2; заказ #1
// Подсказка: CommonModule глобальный — импортировать его в products и orders не нужно.



// ── ШАГ 6 · ПОДМЕНИТЬ ОДНОЙ СТРОКОЙ ────────────────────────────
// Что: OrdersService — @Inject(PRICING) private readonly pricing: Pricing,
//      total = this.pricing.total(price, qty).
//      OrdersModule — providers: [OrdersService, { provide: PRICING, useClass: SalePricing }].
//      От 3 штук — скидка 10%.
// Проверка: POST /orders → 201 · Заказ #2: Сок × 3 = 243 сом
// Подсказка: поменяйте на useClass: RegularPricing — будет 270. Код сервиса не меняли!



// ── ШАГ 7 · ИТОГ ───────────────────────────────────────────────
// Что: ничего не пишем.
// Проверка: GET /orders → 200 · 2 шт.
