// ═══════════════════════════════════════════════════════════════
//  NestJS #12 · Домашнее задание · ТЗ: вход и профиль
//
//  Команды: db:migrate -- --name init (после ШАГА 1!), db:reset, studio, start, check:api.
//  Готово: регистрация, вход с accessToken на 15 минут, JwtGuard, @Public, @CurrentUser.
//  Беда: через 15 минут пользователя выкидывает. Добавляем второй, долгий токен — refresh.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · ДВА ТОКЕНА И РОТАЦИЯ ───────────────────────────────
// Что: schema — model RefreshToken { id, tokenHash String @unique, userId → User (Cascade), expiresAt DateTime, createdAt };
//        у User — sessions RefreshToken[]. Затем npm run db:migrate -- --name init.
//      refreshToken = randomBytes(32).toString("base64url") (из node:crypto) — живёт 7 дней.
//      В базу — ТОЛЬКО хэш: createHash("sha256").update(token).digest("hex").
//      login → { accessToken, refreshToken }.
//      POST /auth/refresh { refreshToken } (@Public, 200): ищем по хэшу; нет → 401 «Сессия не найдена»;
//        строку УДАЛЯЕМ и выдаём новую пару. Старым refresh второй раз не войти.
// Проверка: POST /auth/register → 201 · Айпери
//           POST /auth/login → 200 · access 15 мин + refresh
//           в базе: сессий 1 · только хэши ✓
//           POST /auth/refresh → 200 · access 15 мин + refresh · refresh сменился ✓
//           POST /auth/refresh → 401 · Сессия не найдена
//           в базе: сессий 1 · только хэши ✓
// Подсказка: для пароля — bcrypt (медленный), для случайного токена — sha256 (быстрый): угадать 32 случайных байта нельзя.



// ── ШАГ 2 · ВЫХОД И СРОК ───────────────────────────────────────
// Что: POST /auth/logout { refreshToken } (@Public, 204) — deleteMany по хэшу.
//      В refresh: expiresAt уже прошёл → строку удаляем и 401 «Сессия истекла».
// Проверка: POST /auth/logout → 204
//           POST /auth/refresh → 401 · Сессия не найдена
//           POST /auth/refresh → 401 · Сессия истекла
//           в базе: сессий 0 · только хэши ✓
// Подсказка: accessToken после выхода ещё жив до 15 минут — поэтому он и короткий.



// ── ШАГ 3 · МОЙ ПРОФИЛЬ ────────────────────────────────────────
// Что: GET /me — профиль по user.sub (вместо /auth/me). PATCH /me { name } — ProfileDto: name 2–40 символов.
//      Отдаём только { id, email, name } — без passwordHash.
// Проверка: POST /auth/login → 200 · access 15 мин + refresh
//           GET /me → 401 · Нужен токен
//           GET /me → 200 · это Айпери · aiperi@mail.kg
//           PATCH /me → 400 · name: от 2 до 40 символов
//           PATCH /me → 200 · это Айпери К. · aiperi@mail.kg



// ── ШАГ 4 · СМЕНА ПАРОЛЯ ЗАКРЫВАЕТ ВСЕ ВХОДЫ ───────────────────
// Что: POST /me/password { oldPassword, newPassword } (204) — ChangePasswordDto уже в dto.ts.
//      Старый не подошёл → 401 «Неверный пароль».
//      В одной $transaction (урок 10): новый хэш пароля + deleteMany всех refresh этого пользователя.
// Проверка: POST /auth/login → 200 · access 15 мин + refresh
//           в базе: сессий 2 · только хэши ✓
//           POST /me/password → 401 · Неверный пароль
//           POST /me/password → 204
//           POST /auth/refresh → 401 · Сессия не найдена
//           в базе: сессий 0 · только хэши ✓
//           POST /auth/login → 401 · Неверный email или пароль
//           POST /auth/login → 200 · access 15 мин + refresh
// Подсказка: украли ноутбук? Меняем пароль с телефона — вор теряет сессию.



// ── ВОПРОСЫ (ответьте письменно здесь же) ─────────────────────
// 1. Почему accessToken живёт 15 минут, а не неделю? Что мешает просто «отозвать» JWT?
// 2. Зачем ротация: чем опасен refresh, которым можно пользоваться много раз?
// 3. Почему пароль хэшируем bcrypt, а refresh-токен — быстрым sha256?
//
// Ответы:
