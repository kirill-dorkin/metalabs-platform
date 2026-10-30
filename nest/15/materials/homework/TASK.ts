// ═══════════════════════════════════════════════════════════════
//  NestJS #15 · Домашнее задание · ТЗ: защищённые страницы
//
//  api/ — ГОТОВ: вход с ДВУМЯ токенами (урок 12), роли (урок 13), заметки.
//         cd api → npm install → npm run db:reset → npm start. admin@metalabs.kg / admin12345, aiperi@mail.kg / secret123.
//  web/ — cd web → npm install → npm run dev → http://localhost:5173.
//  Готово: вход с одним токеном (как на совместной), Layout с меню, страницы заметок и админки.
//  Адреса API: POST /auth/login → { accessToken, refreshToken }, POST /auth/refresh, POST /auth/logout, GET /me, GET /admin/users.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · ВЕРНУТЬ ТУДА, ОТКУДА ПРИШЛИ ────────────────────────
// Что: RequireAuth — <Navigate to="/login" replace state={{ from: location.pathname }} /> (useLocation()).
//      LoginPage — from = (useLocation().state as { from?: string } | null)?.from ?? "/"; после входа navigate(from).



// ── ШАГ 2 · СТРАНИЦА ДЛЯ РОЛИ ──────────────────────────────────
// Что: auth.tsx — RequireRole({ role, children }): useMe().data?.role !== role → <p className="forbidden">Нет доступа</p>.
//      App — "admin" → <RequireRole role="admin"><AdminPage /></RequireRole>. В шапке — «имя · роль».
// Действие: откройте http://localhost:5173/admin → вход Айпери → «Нет доступа». Потом «Заметки» в меню.
// Проверка: API: POST /auth/login → 200
//           API: GET /me → 200
//           API: GET /notes → 200
// Страница: после входа — снова /admin · Нет доступа · Айпери · user
// Подсказка: это удобство, а не защита: сервер сам ответит 403 на /admin/users (урок 13).



// ── ШАГ 3 · ДВА ТОКЕНА И ТИХОЕ ОБНОВЛЕНИЕ ──────────────────────
// Что: api.ts — setSession(pair | null): localStorage "access" и "refresh"; login(pair) хранит оба.
//      refreshOnce(): POST /auth/refresh { refreshToken } (свой fetch + тот же лог) → ок → setSession(новая пара) → true.
//        ОДИН общий Promise на все запросы: let refreshing; refreshing ??= (async () => …)().finally(() => refreshing = null).
//      request(…, retry = true): 401 и access был → retry && await refreshOnce() → повторить запрос с retry = false.
// Действие: в консоли localStorage.setItem("access", "broken.access.token"), F5.
// Проверка: API: GET /me → 401
//           API: POST /auth/refresh → 200
//           API: GET /me → 200
//           API: GET /notes → 200
// Страница: всё ещё Айпери и 2 заметки — пользователь ничего не заметил
// Подсказка: без общего Promise два одновременных 401 сделают два refresh — второй получит 401 (ротация!).



// ── ШАГ 4 · ВЫХОД НА СЕРВЕРЕ И КОНЕЦ СЕССИИ ────────────────────
// Что: api.logout() — POST /auth/logout { refreshToken }; useAuth().logout — сначала api.logout(), потом очистка.
//      refresh не удался → setSession(null) + "auth:expired" → «Сессия истекла — войдите снова».
// Действие: «Выйти». Войдите админом, «Админка». Потом в консоли испортите оба токена и F5.
// Проверка: API: POST /auth/logout → 204
//           API: POST /auth/login → 200
//           API: GET /me → 200
//           API: GET /notes → 200
//           API: GET /admin/users → 200
//           API: GET /me → 401
//           API: POST /auth/refresh → 401
// Страница: Заметок нет · 2 пользователя · потом Вход · Сессия истекла — войдите снова



// ── ВОПРОСЫ (ответьте письменно здесь же) ─────────────────────
// 1. Почему RequireRole на клиенте — не защита? Что защищает данные на самом деле?
// 2. Зачем refresh-запрос делать ОДИН на все одновременные 401?
// 3. Почему при «Выйти» мы сначала зовём POST /auth/logout, а не просто чистим localStorage?
//
// Ответы:
