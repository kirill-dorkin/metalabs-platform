// ═══════════════════════════════════════════════════════════════
//  NestJS #15 · Самостоятельно · ТЗ: регистрация в дневнике
//
//  api/ готов (дневник из урока 12): cd api → npm install → npm run db:reset → npm start. Пользователей нет.
//  web/ пишете вы: cd web → npm install → npm run dev → http://localhost:5173.
//  Готово: api.ts (токен, 401, ApiError), auth.tsx (AuthProvider, useAuth, useMe, RequireAuth), LoginPage,
//       DiaryPage (с шапкой и кнопкой «Выйти»).
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · АДРЕСА ─────────────────────────────────────────────
// Что: App: <AuthProvider><Routes>: "/login" → LoginPage, "/register" → RegisterPage,
//        "/" → <RequireAuth><DiaryPage /></RequireAuth>, "*" → <Navigate to="/" replace />.
//      LoginPage: внизу <Link to="/register">Регистрация</Link>.
// Действие: откройте /, вас перекинет на «Вход». Нажмите «Регистрация».



// ── ШАГ 2 · РЕГИСТРАЦИЯ И СРАЗУ ВХОД ───────────────────────────
// Что: pages/RegisterPage.tsx: <h1>Регистрация</h1>, form className="login": input name="name", name="email", name="password";
//        кнопка «Создать аккаунт»; внизу <Link to="/login">Войти</Link>.
//      useMutation: в mutationFn await api.register(name, email, password), потом return api.login(email, password);
//        onSuccess: login(accessToken), navigate("/", { replace: true }). Ошибка → <p className="error">.
//      Уже вошли (token есть) → <Navigate to="/" replace />.
// Действие: Айпери, aiperi@mail.kg, пароль «123» → «Создать аккаунт». Потом пароль secret123.
// Проверка: API: POST /auth/register → 400
//           API: POST /auth/register → 201
//           API: POST /auth/login → 200
//           API: GET /auth/me → 200
//           API: GET /entries → 200
// Страница: password: минимум 8 символов, потом «Мой дневник» · Записей пока нет



// ── ШАГ 3 · ЭТОТ EMAIL УЖЕ ЗАНЯТ ───────────────────────────────
// Что: RegisterPage: сервер ответил 409 (ошибка это ApiError, её status 409) → под текстом ошибки ссылка
//        «Войти с этим email»: <Link to="/login" state={{ email }}>. При ответе 400 ссылки нет.
//      LoginPage: email приходит в useLocation().state, как from на уроке. Поле email им уже заполнено.
//        Пришли без state: поле пустое.
// Действие: «Выйти» → «Регистрация» → тот же email ещё раз. Потом «Войти с этим email».
// Проверка: API: POST /auth/register → 409
// Страница: Email уже занят, потом «Вход», в поле email уже aiperi@mail.kg
// Подсказка: текст ошибки придумал сервер (урок 11), страница его показывает.
