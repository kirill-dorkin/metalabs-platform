# NestJS #14 · Сценарий совместной практики «Задачи команды» (35 мин)

**Как идёт практика (с 27.11):** каждый делает её сам по шагам ТЗ и проверяет кнопкой «Проверить работу»; вы ходите по классу и помогаете. Таблица шагов — ориентир по времени, «Живые демонстрации» показывайте на экране, когда многие застряли на одном шаге. Кто закончил раньше, берёт дополнительное задание (solo).

**До урока:** распакуйте joint.zip заранее и сделайте `npm install` в обеих папках — на уроке это 2–3 минуты на каждого.
**Два терминала** в VS Code (кнопка «+» в панели терминала):
- `cd api` → `npm run db:reset` → `npm start` (http://localhost:3000/api/tasks — откройте в браузере, видно JSON);
- `cd web` → `npm run dev` → http://localhost:5173.

ТЗ — `TASK.ts` в корне, решение — `teacher/joint-solution/{api,web}`. Проверка API — `npm run check:api` в api/.

| Шаг | Что | Новое | Мин |
|---|---|---|---|
| 1 | Префикс и CORS | setGlobalPrefix, enableCors, preflight | 7 |
| 2 | Клиент и список | api.ts, request<T>, VITE_API_URL, useQuery | 12 |
| 3 | Добавить | useMutation, ошибка 400 с сервера | 8 |
| 4 | Отметить и удалить | PATCH, DELETE 204, invalidate | 6 |
| 5 | Сервер упал | isError, Failed to fetch | 2 |

## Живые демонстрации
- **1.** Сначала напишите шаг 2 БЕЗ enableCors — в консоли «blocked by CORS policy», а во вкладке Network ответ 200! «Сервер ответил — браузер не отдал».
- **1.** Тот же адрес в Postman/curl — работает. CORS — правило браузера.
- **2.** Network → кликните запрос → Headers: `Access-Control-Allow-Origin`. → Response: JSON задач.
- **3.** POST в Network: видно два запроса — OPTIONS и POST (preflight). Если OPTIONS не виден, включите фильтр «All».
- **3.** Уберите `if (!res.ok)` — при «ab» ошибки на странице нет, «всё хорошо». Верните.
- **5.** Ctrl+C в терминале api, F5 на странице — «Сервер недоступен». Запустите — список вернулся.

## Частые ошибки
| Ошибка | Что увидят |
|---|---|
| нет enableCors / origin с опечаткой (`/` в конце, https) | blocked by CORS policy |
| в .env `API_URL` без `VITE_` | запросы на `undefined/tasks` |
| .env изменили, а `npm run dev` не перезапустили | старый адрес |
| нет `Content-Type` в POST | 400: title must be a string |
| `res.json()` на DELETE | Unexpected end of JSON input |
| забыли префикс в адресе (`:3000/tasks`) | 404 Cannot GET /tasks |
