# NestJS #8 · Сценарий совместной практики «Склад в базе» (35 мин)

**До старта:** `npm install` (скачает Prisma и движок SQLite — нужен интернет). Запуск: `npm start` (сначала `prisma db push`).
Таблицы — `npm run studio`. Проверка: `npm run check:api` (очищает базу!). ТЗ — `src/TASK.ts`, решение — `teacher/joint-solution`.
Держите Prisma Studio открытой на втором экране — после каждого шага обновляйте таблицы.

| Шаг | Что | Новое | Мин |
|---|---|---|---|
| 1 | Схема | model, типы, @id, @unique, @relation; npm run db | 8 |
| 2 | Подключение | PrismaService, OnModuleInit, @Global | 5 |
| 3 | Создать | create, async/await, P2002 → 409, findUnique → 404 | 9 |
| 4 | Читать | findMany where/orderBy, include, _count | 9 |
| 5 | Перезапуск | данные на диске | 4 |

## Живые ошибки
- **1.** Добавьте поле в схему без `npm run db` — TypeScript не знает поля. Запустите — знает.
- **3.** Уберите `await` в `return await …create` — повтор slug даёт 500 вместо 409.
- **4.** Уберите `include` — `category` = undefined.
- **5.** Покажите файл `prisma/dev.db` в проводнике. Остановите сервер, запустите — данные на месте. Спросите, что было бы с массивом.

## Частые ошибки
| Ошибка | Что увидят |
|---|---|
| нет интернета при npm install | Prisma не скачала движок |
| забыли npm run db | Property 'category' does not exist / таблицы нет |
| `file:dev.db` без `./` | база в неожиданной папке |
| findUnique по name | TS-ошибка: поле не уникальное |
