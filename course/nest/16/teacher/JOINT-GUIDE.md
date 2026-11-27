# NestJS #16 · Финальный хакатон · Сценарий «Безопасный каркас» (35 мин)

**Как идёт практика (с 27.11):** каждый делает её сам по шагам ТЗ и проверяет кнопкой «Проверить работу»; вы ходите по классу и помогаете. Таблица шагов — ориентир по времени, «Живые демонстрации» показывайте на экране, когда многие застряли на одном шаге. Кто закончил раньше, берёт дополнительное задание (solo).

**До урока:** распакуйте joint.zip и сделайте `npm install` в api/ и web/. Разбейте группу на команды по 3–4 человека, выберите капитанов.
Терминал 1: `cd api` → `npm run db:reset` → `npm start`. Терминал 2: `cd web` → `npm run dev`.
Сид: admin@kino.kg / admin12345, aiperi@mail.kg / secret123. ТЗ — `TASK.ts`, решение — `teacher/joint-solution/{api,web}`.

| Шаг | Что | Из урока | Мин |
|---|---|---|---|
| 1 | helmet + ValidationPipe в setup.ts | 4, 6 | 5 |
| 2 | @Public на чтение, @Roles("admin") на запись | 12, 13 | 8 |
| 3 | Публичный каталог, шапка, вход с профилем | 14, 15 | 14 |
| 4 | Форма только для admin | 13, 15 | 8 |

## Живые демонстрации
- **1.** До helmet: Network → Response Headers у /api/health — нет `X-Content-Type-Options`. После — есть.
- **1.** Без `forbidNonWhitelisted` пришлите `{ ..., "role": "admin" }` при регистрации — поле молча отброшено; с ним — 400. «Сервер говорит, что не так».
- **2.** До @Public: каталог без входа — 401. «Закрыто всё, открываем явно».
- **3.** Network после входа: нет GET /auth/me (профиль пришёл со входом) и нет второго GET /movies (staleTime).
- **4.** Войдите Айпери и выполните в консоли браузера:
  `fetch("http://localhost:3000/api/movies", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + localStorage.token }, body: JSON.stringify({ title: "Взлом", year: 2020, genre: "drama" }) }).then(r => r.status)` → **403**. Это и есть «защита на сервере».

## Дальше (30 мин): фича «Отзывы» в командах
Бэкенд — `api/src/reviews`, фронтенд — `web/src/pages/MoviePage.tsx`, ветки `feature/reviews-api` и `feature/reviews-page`. Капитан ревьюит и сливает.
Показ (10 мин): каждая команда — путь пользователя + одна «атака», которая не прошла.

## Частые ошибки
| Ошибка | Что увидят |
|---|---|
| нет @Public на GET /movies | каталог без входа — 401, на странице «Сервер недоступен: Нужен токен» |
| `import * as helmet` вместо `import helmet` | helmet is not a function |
| форма видна всем | роль не проверили: `me.data?.role === "admin"` |
| login(data.accessToken) вместо login(data) | шапка без имени, лишний GET /auth/me |
| logout с `queryClient.clear()` | каталог пропадает и грузится заново |
