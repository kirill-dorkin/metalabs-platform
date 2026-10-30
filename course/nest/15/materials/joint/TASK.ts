// ═══════════════════════════════════════════════════════════════
//  NestJS #15 · Практика вместе · ТЗ: вход на странице
//
//  api/ — ГОТОВ (вход с токеном и заметки из урока 12, префикс /api, CORS):
//         cd api → npm install → npm run db:reset → npm start. Пользователь: aiperi@mail.kg / secret123.
//  web/ — пишем мы: cd web → npm install → npm run dev → http://localhost:5173. Консоль — F12.
//  Готово: main.tsx (React Query + BrowserRouter), types.ts, страница заметок pages/NotesPage.tsx (без шапки).
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · ТОКЕН В КАЖДОМ ЗАПРОСЕ (web/src/api.ts) ───────────
// Что: getToken() / setToken(token | null) — localStorage, ключ "token".
//      request: токен есть → headers.Authorization = "Bearer " + token.
//      class ApiError extends Error { status } — throw new ApiError(res.status, сообщение).
//      api.login(email, password) → POST /auth/login → { accessToken }; api.me() → GET /auth/me.
// Подсказка: проверьте в Network → Headers: у запросов после входа есть Authorization.



// ── ШАГ 2 · СЕССИЯ И СТРАНИЦА ВХОДА (auth.tsx, pages/LoginPage.tsx) ──
// Что: AuthProvider — useState(getToken) (после F5 — из localStorage!), login(token), logout(); useAuth().
//      LoginPage: <h1>Вход</h1>, form className="login": input name="email", input name="password" (type="password"), «Войти».
//        useMutation(api.login) → onSuccess: login(accessToken), navigate("/", { replace: true }).
//      useMe() — useQuery({ queryKey: ["me"], queryFn: api.me, enabled: !!token, staleTime: Infinity }).
//      RequireAuth — нет токена → <Navigate to="/login" replace />; есть → useMe():
//        пока грузится — «Проверяем вход…», потом children.
//      App: <Route path="/login">, <Route path="/" element={<RequireAuth><NotesPage /></RequireAuth>} />.
// Действие: откройте / — перекинет на /login. Неверный пароль → «Войти». Потом secret123 → «Войти».
// Проверка: API: POST /auth/login → 401
//           API: POST /auth/login → 200
//           API: GET /auth/me → 200
//           API: GET /notes → 200
// Страница: Неверный email или пароль, потом «Мои заметки» — Купить хлеб, Сделать ДЗ



// ── ШАГ 3 · ШАПКА, ДОБАВЛЕНИЕ И F5 ─────────────────────────────
// Что: NotesPage — <header>: <span className="user">{useMe().data?.name}</span> и «Выйти» → logout().
//      logout: setToken(null), состояние null, queryClient.removeQueries() — данные прошлого пользователя прочь.
// Действие: добавьте «Позвонить маме». Нажмите F5. Потом «Выйти».
// Проверка: API: POST /notes → 201
//           API: GET /notes → 200
//           API: GET /auth/me → 200
//           API: GET /notes → 200
// Страница: после F5 — всё ещё Айпери и 3 заметки; после «Выйти» — страница «Вход»
// Подсказка: F5 стирает состояние React, но не localStorage — поэтому useState(getToken).
//            Без staleTime: Infinity шапка запросила бы /auth/me второй раз — проверьте в Network.



// ── ШАГ 4 · ПЛОХОЙ ТОКЕН → СНОВА ВХОД ──────────────────────────
// Что: api.ts — ответ 401, а токен БЫЛ → setToken(null) и window.dispatchEvent(new Event("auth:expired")).
//      AuthProvider — useEffect: слушаем "auth:expired" → logout("Сессия истекла — войдите снова").
//      LoginPage — notice → <p className="notice">.
// Действие: в консоли браузера localStorage.setItem("token", "broken.token.here"), F5.
// Проверка: API: GET /auth/me → 401
// Страница: Вход · Сессия истекла — войдите снова
// Подсказка: 401 при ВХОДЕ (неверный пароль) — не «сессия истекла»: тогда токена ещё не было.
