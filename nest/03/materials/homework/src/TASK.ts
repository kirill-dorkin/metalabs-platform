// ═══════════════════════════════════════════════════════════════
//  NestJS #3 · Домашнее задание · ТЗ: модуль статистики
//
//  Запуск: «npm install» один раз, потом «npm start».
//  Проверка: «npm run check:api». Проверка типов: «npm run check».
//
//  Готово: модули products и orders с данными, config.ts.
//  Пишем: common/common.module.ts, stats/stats.module.ts и правки модулей.
//  ВНИМАНИЕ: сейчас приложение НЕ запускается — это шаг 1.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · ПОЧИНИТЬ ЗАПУСК ────────────────────────────────────
// Что: запустите npm start и прочитайте ошибку: Nest can't resolve dependencies of the OrdersService.
//      Исправьте: ProductsModule — exports: [ProductsService].
//      Заодно OrdersModule — exports: [OrdersService] (понадобится статистике).
// Итог: сервер запускается, http://localhost:3000/orders в браузере — 4 заказа.



// ── ШАГ 2 · МОДУЛЬ СТАТИСТИКИ ──────────────────────────────────
// Что: stats/stats.module.ts — StatsService, StatsController (@Controller("stats")), StatsModule.
//      StatsModule — imports: [ProductsModule, OrdersModule]. AppModule — imports: […, StatsModule].
//      GET /stats → { products: сколько товаров, orders: сколько заказов, items: сумма qty }.
// Проверка: GET /stats → 200 · {"products":5,"orders":4,"items":11}



// ── ШАГ 3 · САМЫЙ ПОПУЛЯРНЫЙ ───────────────────────────────────
// Что: GET /stats/top — товар с наибольшим количеством в заказах: "Чай · 6 шт.".
// Проверка: GET /stats/top → 200 · Чай · 6 шт.
// Подсказка: Map productId → сумма qty, потом сортировка по убыванию.



// ── ШАГ 4 · НАСТРОЙКИ ДЛЯ ВСЕХ ─────────────────────────────────
// Что: common/common.module.ts — @Global(), { provide: CONFIG, useValue: config }, exports.
//      AppModule — imports: [CommonModule, …].
//      AppController — @Inject(CONFIG): "Отчёт магазина «Утро» · валюта сом".
//      StatsService — @Inject(CONFIG); GET /stats/low-stock — названия товаров со stock < lowStock.
// Проверка: GET / → 200 · Отчёт магазина «Утро» · валюта сом
//           GET /stats/low-stock → 200 · Кофе, Чипсы, Орехи



// ── ШАГ 5 · ФАБРИКА ────────────────────────────────────────────
// Что: в CommonModule второй провайдер — функция-форматтер денег:
//        { provide: MONEY, useFactory: (cfg: Config) => (n: number) => n + " " + cfg.currency, inject: [CONFIG] }
//      и в exports. StatsService — @Inject(MONEY) money; GET /stats/revenue → money(сумма price × qty).
// Проверка: GET /stats/revenue → 200 · 780 сом
// Подсказка: useFactory — когда провайдер надо СОБРАТЬ из других. inject — что передать в фабрику.



// ── ШАГ 6 · ВСЕ ВИДЯТ ОДНИ ДАННЫЕ ──────────────────────────────
// Что: ничего не пишем. Новый заказ через /orders — и статистика сразу его видит:
//      OrdersService один на всё приложение.
// Проверка: POST /orders → 201 · заказ #5
//           GET /stats → 200 · {"products":5,"orders":5,"items":13}
//           GET /stats/revenue → 200 · 1020 сом



// ── ВОПРОСЫ (ответьте письменно здесь же) ─────────────────────
// 1. Почему без exports в ProductsModule приложение не запускалось?
// 2. Чем useValue отличается от useFactory? Когда нужен каждый?
// 3. Что изменится, если сделать CommonModule НЕ глобальным?
//
// Ответы:
