// ═══════════════════════════════════════════════════════════════
//  NestJS #11 · Практика вместе · ТЗ: регистрация и вход
//
//  Команды: db:migrate -- --name …, db:reset, studio, start, check:api (пересоздаёт базу).
//  Готово: AuthController (пути), DTO, PrismaService, заготовка UsersService.
//  Правило урока: пароль НИКОГДА не хранится и не возвращается — только хэш, и только в базе.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · МОДЕЛЬ ─────────────────────────────────────────────
// Что: model User { id, email String @unique, name String, passwordHash String, createdAt DateTime @default(now()) }
//      npm run db:migrate -- --name init.
// Подсказка: поле называется passwordHash, а не password — чтобы никто не перепутал.



// ── ШАГ 2 · РЕГИСТРАЦИЯ С ХЭШЕМ ────────────────────────────────
// Что: import * as bcrypt from "bcryptjs".
//      create — const passwordHash = await bcrypt.hash(password, 10);
//      user.create({ data: { email, name, passwordHash }, select: PUBLIC }), где
//        export const PUBLIC = { id: true, email: true, name: true, createdAt: true };
//      "P2002" → ConflictException("Email уже занят").
// Проверка: POST /auth/register → 201 · #1 Айпери · aiperi@mail.kg · без пароля ✓
//           POST /auth/register → 409 · Email уже занят
//           POST /auth/register → 400 · email: неверный email; name: от 2 до 40 символов; password: минимум 8 символов
//           в базе: $2a$10$… (60 символов), пароля нет ✓
// Подсказка: 10 — «стоимость» хэша. Хэш нельзя превратить обратно в пароль — только сравнить.



// ── ШАГ 3 · ОДИН EMAIL — ОДИН ВИД ──────────────────────────────
// Что: в dto.ts — const normalize = () => Transform(({ value }) => typeof value === "string" ? value.trim().toLowerCase() : value);
//      @normalize() над email в RegisterDto и LoginDto.
// Итог: « Aiperi@Mail.kg » и «aiperi@mail.kg» — один и тот же человек (первая проверка шага 2 это уже показывает).



// ── ШАГ 4 · ВХОД ───────────────────────────────────────────────
// Что: verify(email, password) — user.findUnique({ where: { email } });
//        ok = user ? await bcrypt.compare(password, user.passwordHash) : false;
//        !user || !ok → UnauthorizedException("Неверный email или пароль") — ОДИН текст на оба случая.
//      Вернуть findOne(user.id) — профиль без хэша. findOne: select: PUBLIC, нет → 404.
// Проверка: POST /auth/register → 201 · #2 Бекзат · bek@mail.kg · без пароля ✓
//           одинаковые пароли → хэши разные ✓
//           POST /auth/login → 200 · вход: Айпери
//           POST /auth/login → 401 · Неверный email или пароль
//           POST /auth/login → 401 · Неверный email или пароль
//           GET /users/1 → 200 · #1 Айпери · aiperi@mail.kg · без пароля ✓
// Подсказка: разные тексты («нет такого email» / «неверный пароль») подскажут чужому, какие email у вас есть.



// ── ШАГ 5 · СМЕНА ПАРОЛЯ ───────────────────────────────────────
// Что: changePassword(id, old, new) — compare старого (неверный → 401 «Старый пароль неверный»),
//      user.update({ data: { passwordHash: await bcrypt.hash(newPassword, 10) } }).
// Проверка: PATCH /users/1/password → 401 · Старый пароль неверный
//           PATCH /users/1/password → 204
//           POST /auth/login → 401 · Неверный email или пароль
//           POST /auth/login → 200 · вход: Айпери
