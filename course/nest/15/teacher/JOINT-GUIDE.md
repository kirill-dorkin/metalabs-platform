# NestJS #15 · Сценарий совместной практики «Вход на странице» (35 мин)

**Как идёт практика (с 27.11):** каждый делает её сам по шагам ТЗ и проверяет кнопкой «Проверить работу»; вы ходите по классу и помогаете. Таблица шагов — ориентир по времени, «Живые демонстрации» показывайте на экране, когда многие застряли на одном шаге. Кто закончил раньше, берёт дополнительное задание (solo).

**До урока:** распакуйте joint.zip и сделайте `npm install` в api/ и web/.
Терминал 1: `cd api` → `npm run db:reset` → `npm start`. Терминал 2: `cd web` → `npm run dev`.
Пользователи из сида: aiperi@mail.kg / secret123, bek@mail.kg / qwerty789.
ТЗ — `TASK.ts`, решение — `teacher/joint-solution/web/src` (api.ts, auth.tsx, pages/LoginPage.tsx, App.tsx).

| Шаг | Что | Новое | Мин |
|---|---|---|---|
| 0 | Без токена | страница заметок → 401 «Нужен токен» в Network | 2 |
| 1 | Токен в запросах | getToken/setToken, Bearer, ApiError | 7 |
| 2 | Сессия и вход | AuthProvider, LoginPage, RequireAuth, useMe | 14 |
| 3 | Шапка и F5 | logout, removeQueries, useState(getToken) | 7 |
| 4 | Плохой токен | 401 с токеном → auth:expired → notice | 5 |

## Живые демонстрации
- **0.** Откройте страницу до правок: Network → GET /notes → 401. «Сервер нас не знает».
- **1.** DevTools → Application → Local Storage: после входа появился `token`. Скопируйте его в jwt.io (урок 12).
- **2.** Временно уберите `staleTime: Infinity` из useMe — в Network два запроса /auth/me. Верните.
- **3.** Сначала сделайте `useState<string | null>(null)` — F5 выкидывает. Потом `useState(getToken)`.
- **3.** Войдите Айпери → выйдите без `removeQueries` → войдите Бекзатом: на миг видны заметки Айпери. Верните.
- **4.** В консоли браузера `localStorage.setItem("token", "broken.token.here")` и F5 — «Сессия истекла».

## Частые ошибки
| Ошибка | Что увидят |
|---|---|
| `Authorization: token` без "Bearer " | 401 «Нужен токен» после входа |
| AuthProvider снаружи BrowserRouter/QueryClientProvider | ошибка useNavigate / No QueryClient set |
| `useAuth` вне провайдера | «useAuth — только внутри <AuthProvider>» |
| 401 → logout без проверки токена | неверный пароль показывает «Сессия истекла» |
| Navigate без replace | «Назад» прыгает на закрытую страницу и обратно |
