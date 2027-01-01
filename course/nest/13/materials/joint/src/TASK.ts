// ═══════════════════════════════════════════════════════════════
//  NestJS #13 · Практика · ТЗ: роли и админка
//
//  Команды: db:migrate -- --name init (после правки схемы!), db:reset, studio, start, check:api.
//  Готово: вход с токеном, JwtGuard для всех, @Public, @CurrentUser, заметки владельца (урок 12),
//  метка @Roles и RolesGuard (такой охранник вы печатали в проекте урока). RolesGuard ещё никто не включил.
//  Сейчас все пользователи равны. Нужен админ, который видит всех и может удалить любую заметку.
//  Шаги 1 и 2 делают все. Шаг 3: кто успел.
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
// Что: auth/roles.decorator.ts и auth/roles.guard.ts готовы: прочитайте, что делает охранник, когда метки нет.
//      AuthModule — второй APP_GUARD: RolesGuard ПОСЛЕ JwtGuard.
//      auth.module.ts: к PUBLIC допишите export: он нужен в админке.
//      admin/admin.module.ts (новый файл): @Roles("admin") на классе AdminController ("admin/users");
//        GET → все пользователи по порядку id (select: PUBLIC). Добавьте AdminModule в imports в app.module.ts.
// Проверка: GET /admin/users → 401 · Нужен токен
//           GET /admin/users → 403 · Нужна роль: admin
//           GET /admin/users → 200 · 3 шт. · admin, user, user
// Подсказка: 401 — «кто вы?» (нет токена), 403 — «вы известны, но нельзя».
//      Везде 404 «Cannot GET /admin/users»? AdminModule не подключён в app.module.ts.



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
