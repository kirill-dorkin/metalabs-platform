# NestJS #3 · Сценарий совместной практики «Магазин из модулей» (25 мин)

**Как идёт практика (с 27.11):** каждый делает её сам по шагам ТЗ и проверяет кнопкой «Проверить работу»; вы ходите по классу и помогаете. Таблица шагов — ориентир по времени, «Живые демонстрации» показывайте на экране, когда многие застряли на одном шаге. Кто закончил раньше, берёт дополнительное задание (solo).

**До старта:** `npm install`. Запуск: `npm start`. После изменений — Ctrl+C и снова `npm start`.
Проверка: `npm run check:api`. ТЗ — `src/TASK.ts`, решение — `teacher/joint-solution/src`.
Заготовка: склад, заказы без логики, config.ts, pricing.ts, logger.service.ts.

| Шаг | Что | Новое | Мин |
|---|---|---|---|
| 1 | Заказ берёт товар | exports, imports, внедрение между модулями | 6 |
| 2 | Один склад | singleton | 1 |
| 3 | Правило склада | 409 в сервисе склада | 3 |
| 4 | Настройки | @Global, useValue, @Inject(токен) | 5 |
| 5 | Журнал | общий LoggerService | 4 |
| 6 | Подмена | useClass, интерфейс | 5 |
| 7 | Итог | — | 1 |

## Живые ошибки (покажите и прочитайте вместе)
- **1.** Без `exports` — «Nest can't resolve dependencies of the OrdersService (?)». Знак вопроса — позиция аргумента.
- **1.** Без `imports: [ProductsModule]` — та же ошибка. Спросите, в чём разница.
- **2.** Напишите в OrdersService `private products = new ProductsService()` — заказ пройдёт, а /products покажет 40. Вот зачем DI.
- **4.** Уберите `@Inject(APP_CONFIG)` — снова can't resolve: AppConfig это тип, после сборки его нет, и Nest не знает, что искать.
- **6.** Поменяйте `SalePricing` на `RegularPricing` — 243 → 270, код сервиса не трогали.

## Частые ошибки
| Ошибка | Что увидят |
|---|---|
| нет exports / imports | can't resolve dependencies |
| CommonModule не в imports AppModule | can't resolve (даже с @Global) |
| забыли @Inject для токена | can't resolve (?) |
| забыли пересобрать | старое поведение |
