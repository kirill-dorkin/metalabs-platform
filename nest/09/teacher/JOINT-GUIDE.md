# NestJS #9 · Сценарий совместной практики «Каталог: миграции и сид» (35 мин)

**До старта:** `npm install`. Без первой миграции сервер не стартует — это шаг 1.
Команды: `npm run db:migrate -- --name …`, `npm run db:reset`, `npm run seed`, `npm run studio`.
Проверка: `npm run check:api` (пересоздаёт базу: миграции + сид). ТЗ — `src/TASK.ts`, решение — `teacher/joint-solution`.

| Шаг | Что | Новое | Мин |
|---|---|---|---|
| 1 | Миграция init | migrate dev, папка migrations, SQL | 5 |
| 2 | Сид | upsert, prisma.seed, db:reset | 6 |
| 3 | Миграция 2 | String?, @default, пересборка таблицы в SQLite | 5 |
| 4 | DTO CRUD | PartialType, P2003, P2025 | 7 |
| 5 | Мягкое удаление | isActive, findFirst | 4 |
| 6 | Список | select, contains, $transaction | 5 |
| 7 | Много сразу | createMany, ParseArrayPipe, фильтр в _count | 3 |

## Живые ошибки
- **2.** Сделайте сид через `create` и запустите дважды — P2002. Перепишите на upsert.
- **3.** Добавьте `description String` (без `?`) — migrate dev ругается на старые строки. Добавьте `?`.
- **3.** Откройте второй migration.sql: SQLite пересобирает таблицу и переносит данные — покажите INSERT … SELECT.
- **5.** Забудьте фильтр isActive в списке — «удалённые» вафли вернулись.

## Частые ошибки
| Ошибка | Что увидят |
|---|---|
| не сделали первую миграцию | table … does not exist |
| сид не скомпилирован | Cannot find module dist/seed.js (используйте npm-скрипты — они делают tsc) |
| изменили старую migration.sql | The migration was modified after it was applied |
| поиск «ко» не находит «Кофе» | регистр в SQLite — ищите «Ко» |
