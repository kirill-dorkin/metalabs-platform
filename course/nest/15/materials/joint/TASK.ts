// ═══════════════════════════════════════════════════════════════
//  NestJS #15 · Практика урока · ТЗ: вход на странице
//
//  api/ готов (вход с токеном и заметки из урока 12, префикс /api, CORS):
//       cd api → npm install → npm run db:reset → npm start. Пользователь: aiperi@mail.kg / secret123.
//  web/ пишете вы: cd web → npm install → npm run dev → http://localhost:5173. Консоль: F12.
//  Готово: main.tsx (React Query + BrowserRouter), types.ts, адреса в App.tsx, форма в pages/LoginPage.tsx,
//       страница заметок pages/NotesPage.tsx (без шапки), контекст и useAuth в auth.tsx, ApiError в api.ts.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · ТОКЕН В КАЖДОМ ЗАПРОСЕ (web/src/api.ts) ───────────
// Что: getToken() и setToken(token | null): localStorage, ключ "token". null значит «убрать запись».
//      request: токен есть → headers.Authorization = "Bearer " + token.
//      api.login(email, password) → POST /auth/login → { accessToken }; api.me() → GET /auth/me.
// Подсказка: после шага 2 проверьте в Network → Headers: у запросов после входа есть Authorization.



// ── ШАГ 2 · СЕССИЯ И СТРАНИЦА ВХОДА (auth.tsx, pages/LoginPage.tsx) ──
// Что: AuthProvider: useState(getToken) (после F5 токен из localStorage!), login(token), logout().
//        В value вместо null: { token, login, logout }.
//      LoginPage: useMutation вызывает api.login(email, password), submit её запускает.
//        onSuccess: login(accessToken), navigate("/", { replace: true }). Ошибка: <p className="error"> под формой.
//      На полпути: откройте /login, неверный пароль → «Войти». Первая строка «Проверки» уже сошлась.
//      useMe(): useQuery({ queryKey: ["me"], queryFn: api.me, enabled: !!token, staleTime: Infinity }).
//      RequireAuth: нет токена → <Navigate to="/login" replace />; есть → useMe():
//        пока грузится, «Проверяем вход…», потом children.
//      App: страница заметок внутри RequireAuth: element={<RequireAuth><NotesPage /></RequireAuth>}.
// Действие: очистите консоль, откройте http://localhost:5173/, вас перекинет на /login.
//      Неверный пароль → «Войти». Потом secret123 → «Войти».
// Проверка: API: POST /auth/login → 401
//           API: POST /auth/login → 200
//           API: GET /auth/me → 200
//           API: GET /notes → 200
// Страница: Неверный email или пароль, потом «Мои заметки»: Купить хлеб, Сделать ДЗ



// ── ШАГ 3 · ШАПКА, ДОБАВЛЕНИЕ И F5 ─────────────────────────────
// Что: NotesPage: <header>, внутри <span className="user">{useMe().data?.name}</span> и «Выйти» → logout().
//      logout: setToken(null), состояние null, queryClient.removeQueries(): данные прошлого пользователя прочь.
// Действие: добавьте «Позвонить маме». Нажмите F5. Потом «Выйти».
// Проверка: API: POST /notes → 201
//           API: GET /notes → 200
//           API: GET /auth/me → 200
//           API: GET /notes → 200
// Страница: после F5 всё ещё Айпери и 3 заметки; после «Выйти» страница «Вход»
// Подсказка: F5 стирает состояние React, но не localStorage, поэтому useState(getToken).
//            Без staleTime: Infinity шапка запросила бы /auth/me второй раз: проверьте в Network.



// ── ШАГ 4 · ПЛОХОЙ ТОКЕН → СНОВА ВХОД ──────────────────────────
// Что: api.ts: ответ 401, а токен БЫЛ → setToken(null) и window.dispatchEvent(new Event("auth:expired")).
//      AuthProvider: в контексте появляется notice, текст для страницы входа: const [notice, setNotice] = useState("").
//        Добавьте notice: string в тип Auth и в value. logout(текст) кладёт туда текст, login очищает.
//        В useEffect слушаем событие (React #14): window.addEventListener("auth:expired", …) → logout("Сессия истекла, войдите снова").
//        В очистке removeEventListener.
//      LoginPage: notice из useAuth() не пустой → <p className="notice">.
// Действие: в консоли браузера localStorage.setItem("token", "broken.token.here"), потом откройте http://localhost:5173/
// Проверка: API: GET /auth/me → 401
// Страница: Вход · Сессия истекла, войдите снова
// Подсказка: 401 при ВХОДЕ (неверный пароль) не значит «сессия истекла»: тогда токена ещё не было.
