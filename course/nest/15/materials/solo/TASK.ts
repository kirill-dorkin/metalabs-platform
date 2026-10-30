// ═══════════════════════════════════════════════════════════════
//  NestJS #15 · Самостоятельно · ТЗ: регистрация в дневнике
//
//  api/ — ГОТОВ (дневник из урока 12): cd api → npm install → npm run db:reset → npm start. Пользователей нет.
//  web/ — cd web → npm install → npm run dev → http://localhost:5173.
//  Готово: api.ts (токен, 401), auth.tsx (AuthProvider, useAuth, useMe, RequireAuth), LoginPage, DiaryPage (без шапки).
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · АДРЕСА ─────────────────────────────────────────────
// Что: App — <AuthProvider><Routes>: "/login" → LoginPage, "/register" → RegisterPage,
//        "/" → <RequireAuth><DiaryPage /></RequireAuth>, "*" → <Navigate to="/" replace />.
//      LoginPage — внизу <Link to="/register">Регистрация</Link>.
// Действие: откройте / — перекинет на «Вход». Нажмите «Регистрация».



// ── ШАГ 2 · РЕГИСТРАЦИЯ — И СРАЗУ ВХОД ─────────────────────────
// Что: pages/RegisterPage.tsx — <h1>Регистрация</h1>, form className="login": input name="name", name="email", name="password";
//        кнопка «Создать аккаунт»; внизу <Link to="/login">Войти</Link>.
//      useMutation: mutationFn — await api.register(name, email, password), потом return api.login(email, password);
//        onSuccess — login(accessToken), navigate("/", { replace: true }). Ошибка → <p className="error">.
//      Уже вошли (token есть) → <Navigate to="/" replace />.
// Действие: Айпери, aiperi@mail.kg, пароль «123» → «Создать аккаунт». Потом пароль secret123.
// Проверка: API: POST /auth/register → 400
//           API: POST /auth/register → 201
//           API: POST /auth/login → 200
//           API: GET /auth/me → 200
//           API: GET /entries → 200
// Страница: password: минимум 8 символов, потом «Мой дневник» · Записей пока нет



// ── ШАГ 3 · ШАПКА И ПОВТОРНЫЙ EMAIL ────────────────────────────
// Что: DiaryPage — <header>: <span className="user">{useMe().data?.name}</span> и «Выйти» → logout().
// Действие: «Выйти» → «Регистрация» → тот же email ещё раз.
// Проверка: API: POST /auth/register → 409
// Страница: Email уже занят
// Подсказка: текст ошибки придумал сервер (урок 11) — страница просто его показывает.
