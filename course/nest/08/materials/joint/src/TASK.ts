// ═══════════════════════════════════════════════════════════════
//  NestJS #8 · Практика · ТЗ: склад в базе
//
//  Начало: один раз «npm install», потом шаг 1. Пока в схеме нет моделей, «npm run db», «npm start» и проверки
//  остановятся с ошибкой «You don't have any models defined».
//  Запуск после шага 1: «npm start», он создаст базу prisma/dev.db и запустит сервер.
//  Посмотреть таблицы: «npm run studio» — откроется Prisma Studio в браузере.
//  Проверка: «npm run check:api» — ОЧИЩАЕТ базу и печатает ответы по шагам.
//  Проверка типов: «npm run check».
//
//  База — SQLite: один файл prisma/dev.db, сервер базы ставить не нужно. Адрес — в файле .env.
//  Готово: CatalogController (пути), заготовка CatalogService. Пишем: схему, PrismaService, запросы.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · СХЕМА ──────────────────────────────────────────────
// Что: prisma/schema.prisma —
//        model Category { id Int @id @default(autoincrement())  name String  slug String @unique  products Product[] }
//        model Product  { id Int @id @default(autoincrement())  title String  price Int
//                         categoryId Int  category Category @relation(fields: [categoryId], references: [id]) }
//      В терминале: npm run db — создаст таблицы и TypeScript-клиент.
// Итог: npm run studio — две пустые таблицы.
// Подсказка: каждое поле — с новой строки. @unique — в таблице не будет двух одинаковых slug.



// ── ШАГ 2 · ПОДКЛЮЧЕНИЕ ────────────────────────────────────────
// Что: src/prisma/prisma.service.ts —
//        @Injectable() export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
//          async onModuleInit() { await this.$connect(); }   async onModuleDestroy() { await this.$disconnect(); }
//        }
//        @Global() @Module({ providers: [PrismaService], exports: [PrismaService] }) export class PrismaModule {}
//      AppModule — imports: [PrismaModule, CatalogModule]. CatalogService — constructor(private readonly prisma: PrismaService).
// Подсказка: PrismaClient — из "@prisma/client". Он знает ваши модели: this.prisma.category, this.prisma.product.
//            onModuleDestroy Nest вызывает, когда сервер закрывают: отключаемся от базы ($disconnect).



// ── ШАГ 3 · СОЗДАТЬ ────────────────────────────────────────────
// Что: createCategory — this.prisma.category.create({ data }).
//        Повтор slug — Prisma бросает ошибку с кодом "P2002":
//        e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002" → ConflictException("Slug drinks уже занят").
//      createProduct — сначала category.findUnique({ where: { id } }) — нет → NotFoundException("Нет категории 9"),
//        потом product.create({ data }).
// Проверка: POST /categories → 201 · #1 Напитки /drinks
//           POST /categories → 409 · Slug drinks уже занят
//           POST /categories → 201 · #2 Снеки /snacks
//           POST /products → 201 · #1 Чай · 60 сом · кат. 1
//           POST /products → 404 · Нет категории 9
//           POST /products → 201 · #2 Кофе · 120 сом · кат. 1
//           POST /products → 201 · #3 Чипсы · 80 сом · кат. 2
// Подсказка: запросы к базе асинхронные — async и await. Без await ошибку P2002 не поймать.



// ── ШАГ 4 · ЧИТАТЬ ─────────────────────────────────────────────
// Что: products — findMany({ where: categoryId ? { categoryId } : {}, orderBy: { id: "asc" } }).
//      product — findUnique({ where: { id }, include: { category: true } }) — нет → 404 «Нет товара 99» (номер из адреса).
//      categories — findMany({ include: { _count: { select: { products: true } } } }).
// Проверка: GET /products?categoryId=1 → 200 · 2 шт.
//           GET /products/1 → 200 · #1 Чай · 60 сом · Напитки
//           GET /products/99 → 404 · Нет товара 99
//           GET /categories → 200 · Напитки (2), Снеки (1)
// Подсказка: include — «приложи связанную запись», _count — «посчитай связанные».



// ── ШАГ 5 · ДАННЫЕ ПЕРЕЖИВАЮТ ПЕРЕЗАПУСК ───────────────────────
// Что: ничего не пишем. Проверка останавливает сервер и запускает заново.
// Проверка: — сервер перезапущен —
//           GET /products → 200 · 3 шт.
// Подсказка: раньше (данные в массиве) здесь было бы 0. Теперь они в файле prisma/dev.db.
