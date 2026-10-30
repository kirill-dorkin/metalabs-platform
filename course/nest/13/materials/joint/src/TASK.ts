// ═══════════════════════════════════════════════════════════════
//  NestJS #13 · Практика вместе · ТЗ: роли и админка
//
//  Команды: db:migrate -- --name init (после правки схемы!), db:reset, studio, start, check:api.
//  Готово: вход с токеном, JwtGuard для всех, @Public, @CurrentUser, заметки владельца (урок 12).
//  Сейчас все пользователи равны. Нужен админ, который видит всех и может удалить любую заметку.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · РОЛЬ В БАЗЕ И В ТОКЕНЕ ─────────────────────────────
// Что: schema — у User поле role String @default("user"). npm run db:migrate -- --name init.
//      seed.ts — upsert первого админа: admin@metalabs.kg, «Админ», bcrypt.hash("admin12345", 10), role: "admin".
//      PUBLIC — добавить role: true. login — в токен { sub, email, role }.
//      current-user.decorator.ts — type Role = "user" | "admin"; TokenUser = { sub, email, role: Role }.
// Проверка: POST /auth/register → 201 · Айпери · user
//           POST /auth/register → 201 · Бекзат · user
//           POST /auth/login → 200 · в токене роль: admin
//           POST /auth/login → 200 · в токене роль: user
//           GET /auth/me → 200 · это Админ · admin
//           GET /auth/me → 200 · это Айпери · user
// Подсказка: админа нельзя получить регистрацией — role не в RegisterDto. Только сид или другой админ.



// ── ШАГ 2 · @Roles И ВТОРОЙ ОХРАННИК ───────────────────────────
// Что: auth/roles.decorator.ts — export const Roles = (...roles: string[]) => SetMetadata(ROLES, roles).
//      auth/roles.guard.ts — RolesGuard: читаем метку через Reflector; метки нет → пускаем;
//        роли пользователя (req.user.role) нет в списке → ForbiddenException("Нужна роль: " + need.join(" или ")).
//      AuthModule — второй APP_GUARD: RolesGuard ПОСЛЕ JwtGuard.
//      admin/admin.module.ts — @Roles("admin") на классе AdminController ("admin/users"); GET → все пользователи (select: PUBLIC).
// Проверка: GET /admin/users → 401 · Нужен токен
//           GET /admin/users → 403 · Нужна роль: admin
//           GET /admin/users → 200 · 3 шт. · admin, user, user
// Подсказка: 401 — «кто вы?» (нет токена), 403 — «вы известны, но нельзя».



// ── ШАГ 3 · ПОЛИТИКА И СМЕНА РОЛИ ──────────────────────────────
// Что: NotesService.remove(user, id) — удалить может владелец ИЛИ админ, иначе 403 «Чужая заметка».
//      PATCH /admin/users/:id/role { role } — RoleDto: @IsIn(["user", "admin"], { message: "$property: user или admin" });
//        нет пользователя → 404 «Нет пользователя <id>».
// Проверка: POST /notes → 201 · заметка #1: Купить хлеб
//           POST /auth/login → 200 · в токене роль: user
//           DELETE /notes/1 → 403 · Чужая заметка
//           DELETE /notes/1 → 204
//           PATCH /admin/users/3/role → 400 · role: user или admin
//           PATCH /admin/users/3/role → 200 · Бекзат · admin
//           GET /admin/users → 403 · Нужна роль: admin
//           POST /auth/login → 200 · в токене роль: admin
//           GET /admin/users → 200 · 3 шт. · admin, user, admin
// Подсказка: Бекзата повысили, а старый токен ещё говорит «user» — роль обновится после нового входа. Как это исправить — в ДЗ.
