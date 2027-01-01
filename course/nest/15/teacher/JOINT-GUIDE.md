# NestJS #15 · Сценарий совместной практики «Вход на странице» (21 мин)

**Как идёт практика (с 27.11):** каждый делает её сам по шагам ТЗ и проверяет кнопкой «Проверить работу»; вы ходите по классу и помогаете. Таблица шагов это ориентир по времени, «Живые демонстрации» показывайте на экране, когда многие застряли на одном шаге. Кто закончил раньше, берёт дополнительное задание (solo).

**До урока:** распакуйте joint.zip и сделайте `npm install` в api/ и web/.
Терминал 1: `cd api` → `npm run db:reset` → `npm start`. Терминал 2: `cd web` → `npm run dev`.
Пользователи из сида: aiperi@mail.kg / secret123, bek@mail.kg / qwerty789.
ТЗ: `TASK.ts`, решение: `teacher/joint-solution/web/src` (api.ts, auth.tsx, pages/LoginPage.tsx, App.tsx).
В заготовке готовы форма входа, адреса в App.tsx, контекст с `useAuth` и `ApiError`: класс пишет только сессию.

| Шаг | Что | Новое | Мин |
|---|---|---|---|
| 0 | Без токена | страница заметок → 401 «Нужен токен» в Network | 1 |
| 1 | Токен в запросах | getToken/setToken, Bearer, api.login, api.me | 4 |
| 2 | Сессия и вход | AuthProvider, useMutation в LoginPage, RequireAuth, useMe. На полпути: неверный пароль → 401 | 9 |
| 3 | Шапка и F5 | logout, removeQueries, useState(getToken) | 4 |
| 4 | Плохой токен | 401 с токеном → auth:expired → notice в контексте | 3 |

## Живые демонстрации
- **0.** Откройте страницу до правок: Network → GET /notes → 401. «Сервер нас не знает».
- **1.** DevTools → Application → Local Storage: после входа появился `token`. Скопируйте его в jwt.io (урок 12).
- **2.** Временно уберите `staleTime: Infinity` из useMe: в Network два запроса /auth/me. Верните.
- **3.** Сначала сделайте `useState<string | null>(null)`: F5 выкидывает. Потом `useState(getToken)`.
- **3.** Войдите Айпери → выйдите без `removeQueries` → войдите Бекзатом: на миг видны заметки Айпери. Верните.
- **4.** В консоли браузера `localStorage.setItem("token", "broken.token.here")`, потом откройте http://localhost:5173/: «Сессия истекла». F5 на /login запроса не отправит.

## Частые ошибки
| Ошибка | Что увидят |
|---|---|
| `Authorization: token` без "Bearer " | 401 «Нужен токен» после входа |
| AuthProvider снаружи BrowserRouter/QueryClientProvider | ошибка useNavigate / No QueryClient set |
| `useAuth` вне провайдера | «useAuth: в контексте пусто, проверьте AuthProvider». То же самое, если в value остался null |
| 401 → logout без проверки токена | неверный пароль показывает «Сессия истекла» |
| Navigate без replace | «Назад» прыгает на закрытую страницу и обратно |
