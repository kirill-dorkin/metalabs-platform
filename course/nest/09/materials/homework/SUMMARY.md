# NestJS #9. Миграции, сиды и CRUD через Prisma — шпаргалка

## Миграции (migrate)
- `npm run db:migrate -- --name x`: новая.
- Папку `prisma/migrations` коммитят.
- Старые миграции не правим.

## Команды (commands)
- `migrate dev`: у себя, пишет миграцию.
- `migrate deploy`: товарищи и сервер.
- `migrate reset`: только у себя.

## Сид (seed)
- `src/seed.ts`, `prisma.seed` в package.json.
- `upsert`: без дублей и P2002.
- reset запускает сид сам.

## CRUD (crud)
- DTO → `data: dto`.
- `select`: только нужные поля.
- `contains`: поиск, P2025 → 404.

## Много сразу (batch)
- `createMany`, `updateMany`, `deleteMany`.
- Ответ: `{ count }`, без P2025.
- Без where: вся таблица!

## Мягкое удаление (soft delete)
- `deletedAt DateTime?` или `isActive`.
- Фильтр во всех чтениях.
- Корзина и восстановление.

## Исключения и ловушки
1. db push не оставляет SQL-файла: команда и сервер не узнают об изменении.
2. Новое обязательное поле без @default ломает миграцию со старыми строками.
3. Выполненные миграции не правим, пишем новую.
4. migrate reset и db push --force-reset стирают данные: не на сервере.
5. Сид через create падает на втором запуске: нужен upsert.
6. upsert ищет только по @id или @unique.
7. …Many-запросы не бросают P2025 и возвращают { count }.
8. deleteMany и updateMany без where действуют на всю таблицу.
9. Мягко удалённое вернётся, если забыть фильтр в чтении.
10. В SQLite contains различает регистр русских букв.

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Миграция | migration | «миграция» | `migration.sql` |
| Применить миграции | deploy | «деплой» | `migrate deploy` |
| Сбросить базу | reset | «ресет» | `migrate reset` |
| Начальные данные | seed | «сид» | `seed.ts` |
| Создать или обновить | upsert | «апсёрт» | `prisma.x.upsert` |
| Повторяемый | idempotent | «идемпотентный» | `сид дважды` |
| Пакетная операция | batch | «батч» | `createMany` |
| Выбор полей | select | «селект» | `select: { id: true }` |
| Мягкое удаление | soft delete | «софт делит» | `deletedAt` |
| История схемы | schema history | «хистори» | `_prisma_migrations` |
| Боевая среда | production | «прод» | `сервер в интернете` |
| Среда разработки | development | «дев» | `у себя` |
