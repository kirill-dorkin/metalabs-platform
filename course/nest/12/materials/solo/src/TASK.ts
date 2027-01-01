// ═══════════════════════════════════════════════════════════════
//  NestJS #12 · Самостоятельно · ТЗ: личный дневник
//
//  Команды: db:migrate -- --name init (после ШАГА 1!), db:reset, studio, start, check:api.
//  Готово: регистрация, вход с токеном, JwtGuard для всех, @Public, @CurrentUser — как в практике урока.
//  Каждый пишет записи о дне и ставит настроение 1–5. Чужие записи — не видно вообще.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · ЗАПИСИ С ВЛАДЕЛЬЦЕМ ────────────────────────────────
// Что: prisma/schema.prisma — model Entry { id, text, mood Int, userId → User (onDelete: Cascade), createdAt };
//        у User — entries Entry[]. Затем npm run db:migrate -- --name init.
//      src/diary/diary.module.ts — EntryDto: text 1–500 символов, mood целое,
//        @Min(1) и @Max(5) с сообщением "$property: от 1 до 5"; DiaryService, DiaryController ("entries"), DiaryModule.
//      POST /entries — create({ data: { ...dto, userId: user.sub } }). Добавьте DiaryModule в app.module.ts.
// Проверка: POST /auth/register → 201 · Айпери
//           POST /auth/register → 201 · Бекзат
//           POST /auth/login → 200 · токен: 3 части через точку
//           POST /entries → 401 · Нужен токен
//           POST /entries → 201 · запись #1 · настроение 5
//           POST /entries → 400 · mood: от 1 до 5
// Подсказка: охранник уже глобальный — /entries закрыт сам, ничего добавлять не нужно.



// ── ШАГ 2 · ТОЛЬКО СВОИ ────────────────────────────────────────
// Что: GET /entries — только записи user.sub. GET /entries/:id и PATCH /entries/:id (UpdateEntryDto = PartialType(EntryDto)).
//      Ищем сразу по двум полям: findFirst({ where: { id, userId: user.sub } }).
//      Не нашли → NotFoundException("Нет записи " + id) — чужая запись «не существует».
// Проверка: POST /auth/login → 200 · токен: 3 части через точку
//           GET /entries/1 → 404 · Нет записи 1
//           PATCH /entries/1 → 404 · Нет записи 1
//           PATCH /entries/1 → 200 · запись #1 · настроение 4
//           POST /entries → 201 · запись #2 · настроение 3
//           GET /entries → 200 · 2 шт.
//           GET /entries/1 → 200 · запись #1 · настроение 4
//           GET /entries → 200 · 0 шт.
// Подсказка: список просят оба: у Айпери 2 записи, у Бекзата ни одной.
//            404 вместо 403 — не выдаём даже то, что запись с таким номером есть.



// ── ШАГ 3 · ПРОФИЛЬ СО СЧЁТЧИКОМ ───────────────────────────────
// Что: AuthService.me — в select добавьте _count: { select: { entries: true } }.
// Проверка: GET /auth/me → 200 · это Айпери · записей: 2
// Подсказка: _count считает связанные строки в самой базе — записи целиком не загружаются.
