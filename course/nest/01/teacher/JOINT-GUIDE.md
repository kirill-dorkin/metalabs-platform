# NestJS #1 · Сценарий совместной практики «Меню на NestJS» (26 мин)

**Как идёт практика (с 27.11):** каждый делает её сам по шагам ТЗ и проверяет кнопкой «Проверить работу»; вы ходите по классу и помогаете. Таблица шагов — ориентир по времени, «Живые демонстрации» показывайте на экране, когда многие застряли на одном шаге. Кто закончил раньше, берёт дополнительное задание (solo).

**До старта:** `npm install`. Запуск: `npm start` (tsc + node). После изменений — Ctrl+C и снова `npm start`.
Проверка: `npm run check:api`. ТЗ — `src/TASK.ts`, решение — `teacher/joint-solution/src`.
Почему tsc, а не tsx: декораторам Nest нужны метаданные типов (emitDecoratorMetadata), их даёт только tsc.

| Шаг | Что | Новое | Мин |
|---|---|---|---|
| 1 | Корень | @Module, @Controller, @Get | 4 |
| 2 | Сервис | @Injectable | 3 |
| 3 | Внедрение | constructor, providers, imports | 5 |
| 4 | Один + 404 | @Param, NotFoundException | 4 |
| 5 | Pipe | ParseIntPipe | 1 |
| 6 | Фильтр | @Query | 3 |
| 7 | Создать | @Post, @Body, BadRequestException | 5 |
| 8 | 404 | встроено | 1 |

## Подсказки
- **3.** Уберите MenuService из providers — Nest при запуске напишет, какую зависимость не нашёл. Прочитайте вместе.
- **3.** Уберите MenuModule из imports — /menu станет 404.
- **4.** Без ParseIntPipe id приходит строкой — «Нет напитка 2».
- Сравните с Node #4: те же слои, но связывает их Nest.

## Частые ошибки
| Ошибка | Что увидят |
|---|---|
| нет строки import | Cannot find name 'Controller': курсор на имя, Ctrl и точка |
| у Module выбрали import из "node:module" | Value of type 'typeof Module' is not callable: в строке import поставить "@nestjs/common" |
| не проверили, что price прислали | 'body.price' is possibly 'undefined': добавить `!body.price` |
| нет в providers | Nest can't resolve dependencies of MenuController |
| нет в imports | Cannot GET /menu |
| забыли `npm start` после правки | старое поведение |
| @Param без pipe | 404 на существующий id |
