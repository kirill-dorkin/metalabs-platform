// ═══════════════════════════════════════════════════════════════
//  NestJS #11 · Практика · ТЗ: читательский билет
//
//  Библиотека записывает читателей. Человек входит по номеру билета
//  и PIN (короткий пароль из шести цифр).
//
//  Команды: db:migrate -- --name …, db:reset, studio, start, check:api (пересоздаёт базу).
//  Один раз: npm install. Потом сразу шаг 1: до первой миграции start и check:api не работают.
//  Готово: AuthController (пути), DTO, PrismaService, заготовка ReadersService.
//  Правило урока: PIN это пароль. Его не хранят и не возвращают: в базе только хэш, в ответах нет и хэша.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · МОДЕЛЬ ────────────────────────────────────────────
// Что: model Reader { id, card String @unique, name String, pinHash String, createdAt DateTime @default(now()) }
//      npm run db:migrate -- --name init.
// Подсказка: поле называется pinHash, а не pin: так никто не перепутает, что в нём лежит.



// ── ШАГ 2 · ЗАПИСЬ В БИБЛИОТЕКУ ───────────────────────────────
// Что: import * as bcrypt from "bcryptjs".
//      create: const pinHash = await bcrypt.hash(pin, 10);
//      reader.create({ data: { card, name, pinHash }, select: PUBLIC }), где
//        export const PUBLIC = { id: true, card: true, name: true, createdAt: true };
//      "P2002" → ConflictException("Билет уже записан").
// Проверка: POST /auth/register → 201 · #1 Айпери · KG-1042 · без PIN ✓
//           POST /auth/register → 409 · Билет уже записан
//           POST /auth/register → 400 · card: номер вида KG-1042; name: от 2 до 40 символов; pin: 6 цифр
//           в базе: $2a$10$… (60 символов), PIN нет ✓
// Подсказка: 10 это «стоимость» хэша. Хэш нельзя превратить обратно в PIN, только сравнить.



// ── ШАГ 3 · ОДИН БИЛЕТ, ОДИН ВИД ──────────────────────────────
// Что: читатель набирает номер как придётся: « kg-2077 ». Приведём его к виду «KG-2077».
//      В dto.ts (Transform из "class-transformer"): const normalize = () => Transform(({ value }) => typeof value === "string" ? value.trim().toUpperCase() : value);
//      @normalize() перед @Matches у card в RegisterDto и LoginDto.
// Проверка: POST /auth/register → 201 · #2 Бекзат · KG-2077 · без PIN ✓
//           POST /auth/register → 409 · Билет уже записан
//           одинаковые PIN → хэши разные ✓
// Подсказка: у Айпери и Бекзата один и тот же PIN. Хэши разные из-за соли.



// ── ШАГ 4 · ВХОД ──────────────────────────────────────────────
// Что: verify(card, pin): reader.findUnique({ where: { card } });
//        ok = reader ? await bcrypt.compare(pin, reader.pinHash) : false;
//        !reader || !ok → UnauthorizedException("Неверный билет или PIN"), ОДИН текст на оба случая.
//      Вернуть findOne(reader.id), это профиль без хэша. findOne: select: PUBLIC, нет → 404.
// Проверка: POST /auth/login → 200 · вход: Айпери
//           POST /auth/login → 401 · Неверный билет или PIN
//           POST /auth/login → 401 · Неверный билет или PIN
//           GET /readers/1 → 200 · #1 Айпери · KG-1042 · без PIN ✓
// Подсказка: разные тексты («нет такого билета» / «неверный PIN») подскажут чужому, какие билеты у вас есть.



// ── ШАГ 5 · СМЕНА PIN ─────────────────────────────────────────
// Что: changePin(id, oldPin, newPin): compare старого (неверный → 401 «Старый PIN неверный»),
//      reader.update({ where: { id }, data: { pinHash: await bcrypt.hash(newPin, 10) } }).
// Проверка: PATCH /readers/1/pin → 401 · Старый PIN неверный
//           PATCH /readers/1/pin → 204
//           POST /auth/login → 401 · Неверный билет или PIN
//           POST /auth/login → 200 · вход: Айпери
