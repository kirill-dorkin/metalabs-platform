// ═══════════════════════════════════════════════════════════════
//  NestJS #13 · Самостоятельно · ТЗ: блог с модерацией
//
//  Команды: db:migrate -- --name init (после ШАГА 1!), db:reset, studio, start, check:api.
//  Готово: вход с токеном (роль внутри), JwtGuard, RolesGuard, @Roles, @CurrentUser.
//  Сид создаёт admin@blog.kg / admin12345 и moder@blog.kg / moder12345. Три роли: user, moderator, admin.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · ПОСТЫ ──────────────────────────────────────────────
// Что: schema — model Post { id, title, text, hidden Boolean @default(false), authorId → User (Cascade), createdAt };
//        у User — posts Post[]. npm run db:migrate -- --name init.
//      src/posts/posts.module.ts — PostDto: title 3–80 символов (сообщение "$property: от 3 до 80 символов"), text 1–2000.
//      GET /posts — только hidden: false. POST /posts — authorId = user.sub. Добавьте PostsModule в app.module.ts.
// Проверка: POST /auth/register → 201 · это Айпери · user
//           POST /auth/login → 200 · в токене роль: user
//           POST /posts → 401 · Нужен токен
//           POST /posts → 201 · пост #1: Мой первый пост
//           POST /posts → 400 · title: от 3 до 80 символов
//           GET /posts → 200 · 1 шт.



// ── ШАГ 2 · ПРАВИТ ТОЛЬКО АВТОР ────────────────────────────────
// Что: PATCH /posts/:id (UpdatePostDto = PartialType(PostDto)). Нет поста → 404 «Нет поста <id>».
//      post.authorId !== user.sub → ForbiddenException("Только автор").
// Проверка: POST /auth/register → 201 · это Бекзат · user
//           POST /auth/login → 200 · в токене роль: user
//           PATCH /posts/1 → 403 · Только автор
//           PATCH /posts/1 → 200 · пост #1: Мой первый пост!
// Подсказка: это проверка ВЛАДЕЛЬЦА — её делает сервис, а не @Roles: роль у Айпери и Бекзата одна.



// ── ШАГ 3 · МОДЕРАЦИЯ ──────────────────────────────────────────
// Что: POST /posts/:id/hide — @Roles("moderator", "admin"), @HttpCode(200) → hidden: true.
//      DELETE /posts/:id — @Roles("admin"), 204.
// Проверка: POST /auth/login → 200 · в токене роль: moderator
//           POST /auth/login → 200 · в токене роль: admin
//           POST /posts/1/hide → 403 · Нужна роль: moderator или admin
//           POST /posts/1/hide → 200 · пост #1: Мой первый пост! · скрыт
//           GET /posts → 200 · 0 шт.
//           DELETE /posts/1 → 403 · Нужна роль: admin
//           DELETE /posts/1 → 204
//           DELETE /posts/1 → 404 · Нет поста 1
// Подсказка: модератор скрывает (можно вернуть), админ удаляет навсегда — права по силе действия.
