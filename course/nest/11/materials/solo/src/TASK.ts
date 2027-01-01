// ═══════════════════════════════════════════════════════════════
//  NestJS #11 · Самостоятельно · ТЗ: клуб по приглашениям
//
//  Команды: db:migrate -- --name …, db:reset, studio, start, check:api.
//  Один раз: npm install. Потом сразу шаг 1: до первой миграции start и check:api не работают.
//  Готово: DTO (email уже нормализуется), ClubController (пути), PrismaService, заготовка сервиса.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · МОДЕЛЬ ─────────────────────────────────────────────
// Что: model Member { id, email String @unique, name String, role String @default("member"),
//                     passwordHash String, createdAt DateTime @default(now()) }
//      npm run db:migrate -- --name init.



// ── ШАГ 2 · ВСТУПИТЬ ПО ПРИГЛАШЕНИЮ ────────────────────────────
// Что: const INVITE = "METALABS-2026"; не тот код → ForbiddenException("Неверный код приглашения").
//      Первый участник (member.count() === 0) — role "admin", остальные — "member".
//      Пароль — bcrypt.hash(…, 10). Ответ — select: PUBLIC = { id, email, name, role }.
//      "P2002" → 409 «Email уже занят».
// Проверка: POST /auth/register → 403 · Неверный код приглашения
//           POST /auth/register → 201 · #1 Айпери · admin
//           POST /auth/register → 201 · #2 Бекзат · member
//           POST /auth/register → 409 · Email уже занят



// ── ШАГ 3 · СПИСОК БЕЗ ХЭШЕЙ ───────────────────────────────────
// Что: list() — findMany({ select: PUBLIC }).
// Проверка: GET /members → 200 · 2 шт. · без хэшей ✓
// Подсказка: даже хэш наружу не отдаём — по нему можно подбирать пароль у себя на компьютере.



// ── ШАГ 4 · ВХОД ───────────────────────────────────────────────
// Что: private check(dto) — findUnique по email + bcrypt.compare; нет или не совпал → 401 «Неверный email или пароль».
//      login — check, потом профиль через select: PUBLIC.
// Проверка: POST /auth/login → 200 · вход: Бекзат (member)
//           POST /auth/login → 401 · Неверный email или пароль



// ── ШАГ 5 · УДАЛИТЬ АККАУНТ — С ПАРОЛЕМ ────────────────────────
// Что: leave(dto) — тот же check, потом member.delete.
// Проверка: POST /auth/delete-account → 401 · Неверный email или пароль
//           POST /auth/delete-account → 204
//           POST /auth/login → 401 · Неверный email или пароль
//           GET /members → 200 · 1 шт. · без хэшей ✓
// Подсказка: опасные действия (удаление, смена email) — только после повторного ввода пароля.
