// ═══════════════════════════════════════════════════════════════
//  NestJS #8 · Самостоятельно · ТЗ: библиотека в базе
//
//  Начало: один раз «npm install», потом шаг 1. Пока в схеме нет моделей, «npm run db», «npm start» и проверки
//  остановятся с ошибкой «You don't have any models defined».
//  Запуск после шага 1: «npm start». Таблицы: «npm run studio».
//  Проверка: «npm run check:api» — ОЧИЩАЕТ базу. Проверка типов: «npm run check».
//
//  Готово: PrismaService и PrismaModule (как на складе), LibraryController (пути), заготовка LibraryService.
//  Пишем: модели в prisma/schema.prisma и запросы в сервисе.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · СХЕМА ──────────────────────────────────────────────
// Что: model Author { id, name String, books Book[] }
//      model Book { id, title String, year Int, available Boolean @default(true),
//                   authorId Int, author Author @relation(fields: [authorId], references: [id])
//                   @@unique([title, authorId]) }
//      npm run db.
// Подсказка: @@unique([title, authorId]) — у одного автора нет двух книг с одним названием,
//            а у разных авторов — пожалуйста.



// ── ШАГ 2 · АВТОРЫ ─────────────────────────────────────────────
// Что: LibraryService — constructor(private readonly prisma: PrismaService).
//      createAuthor — author.create. author(id) — findUnique + include: { books: { orderBy: { year: "asc" } } },
//      нет → 404 «Нет автора 99» (номер из адреса).
// Проверка: POST /authors → 201 · #1 Айтматов
//           POST /authors → 201 · #2 Булгаков
//           GET /authors/99 → 404 · Нет автора 99
// Подсказка: автора вместе с книгами (include и orderBy) проверите в шаге 3, строкой GET /authors/1: книг пока нет.



// ── ШАГ 3 · КНИГИ И КОДЫ ОШИБОК PRISMA ─────────────────────────
// Что: createBook — book.create в try/catch:
//        "P2002" (нарушен @@unique) → 409 «Эта книга у автора уже есть»;
//        "P2003" (нет связанной записи) → 404 «Нет автора 7».
// Проверка: POST /books → 201 · #1 Джамиля · 1958 · есть
//           POST /books → 409 · Эта книга у автора уже есть
//           POST /books → 404 · Нет автора 7
//           POST /books → 201 · #2 Белый пароход · 1970 · есть
//           POST /books → 201 · #3 Мастер и Маргарита · 1967 · есть
//           GET /authors/1 → 200 · Айтматов · книг: 2 · Джамиля, Белый пароход
// Подсказка: здесь мы не ищем автора заранее — пусть база сама скажет, что связи нет.



// ── ШАГ 4 · ИЗМЕНИТЬ И ФИЛЬТР ──────────────────────────────────
// Что: updateBook — book.update({ where: { id }, data }); "P2025" (записи нет) → 404 «Нет книги 99».
//      books(available) — findMany({ where: available === undefined ? {} : { available } }).
// Проверка: PATCH /books/2 → 200 · #2 Белый пароход · 1970 · выдана
//           PATCH /books/99 → 404 · Нет книги 99
//           GET /books?available=true → 200 · 2 шт.



// ── ШАГ 5 · НЕЛЬЗЯ УДАЛИТЬ АВТОРА С КНИГАМИ ────────────────────
// Что: removeAuthor — author.delete; "P2003" → 409 «У автора есть книги — сначала удалите их».
// Проверка: DELETE /authors/2 → 409 · У автора есть книги — сначала удалите их
//           — сервер перезапущен —
//           GET /books → 200 · 3 шт.
// Подсказка: база сама защищает связи — книга не может остаться без автора.
