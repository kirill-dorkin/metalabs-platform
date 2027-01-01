# NestJS #8. Prisma в NestJS — шпаргалка

## Схема (schema)
- `model` → таблица, поле → колонка.
- `@id @default(autoincrement())`, `@unique`.
- Связь: `categoryId` + `@relation`.

## База (database)
- SQLite: `.env` → `file:./dev.db`.
- `npm run db` создаёт таблицы и клиент.
- `npm run studio` показывает таблицы.

## Nest (service)
- `PrismaService extends PrismaClient`.
- `@Global` PrismaModule.
- В сервисе: `this.prisma.product…`.

## Запросы (queries)
- `findMany({ where, orderBy, skip, take })`.
- `orderBy`: `"asc"` по возрастанию, `"desc"` по убыванию.
- `findUnique` → null, `create`, `update`, `delete`.
- `count`, `aggregate`, `$transaction([…])`.

## Связи (relations)
- `include: { category: true }`.
- `_count: { select: { products: true } }`.
- `onDelete: Cascade` удаляет вместе.

## Ошибки (errors)
- P2002: повтор `@unique` → 409.
- P2003: нет связанной записи → 404/409.
- P2025: нет записи → 404.

## Исключения и ловушки
1. Все запросы Prisma асинхронные: без await получите Promise.
2. Внутри try пишите return await, иначе catch не поймает ошибку.
3. Изменили схему: npm run db, иначе клиент старый.
4. findUnique ищет только по @id или @unique, иначе findFirst.
5. findUnique не нашёл: null, а update и delete бросают P2025.
6. Связи без include не загружаются.
7. Путь SQLite считается от папки prisma/: file:./dev.db.
8. npm run check:api очищает базу: все записи из неё пропадут.
9. Удалить родителя с детьми нельзя (P2003), если нет onDelete: Cascade.
10. Данные в базе переживают перезапуск, массив в сервисе нет.

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| База данных | database | «дата бейс» | `SQLite · PostgreSQL` |
| Таблица | table | «тейбл» | `model Product` |
| Запись · строка | row · record | «роу» | `{ id: 1, … }` |
| Объектно-реляционное отображение | ORM | «о-эр-эм» | `Prisma` |
| Схема | schema | «схема» | `schema.prisma` |
| Первичный ключ | primary key | «праймари ки» | `@id` |
| Уникальное поле | unique | «юник» | `@unique` |
| Внешний ключ | foreign key | «форин ки» | `categoryId` |
| Связь | relation | «релейшн» | `@relation` |
| Каскадное удаление | cascade | «каскад» | `onDelete: Cascade` |
| Агрегация | aggregate | «агрегейт» | `_avg · _count` |
| Транзакция | transaction | «транзакция» | `$transaction` |
| Переменная окружения | environment variable | «енв» | `DATABASE_URL` |
| Язык запросов | SQL | «эс-кью-эл» | `SELECT … WHERE` |
