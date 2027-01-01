// ═══════════════════════════════════════════════════════════════
//  NestJS #14 · Практика урока · ТЗ: фронтенд на своём API
//
//  В классе шаги 1 и 2. Успели раньше: берите шаг 3. Остальное доделайте дома.
//
//  Две папки, два приложения, два терминала:
//    api/ NestJS и Prisma (готов почти весь): cd api → npm install → npm run db:reset (база + 2 задачи) → npm start
//    web/ React и Vite (пишете вы):           cd web → npm install → npm run dev → http://localhost:5173
//  Проверка API: в папке api команда npm run check:api. Проверка страницы: консоль браузера (F12 → Console) и вкладка Network.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · API ПУСКАЕТ БРАУЗЕР (api/src/setup.ts) ─────────────
// Что: app.setGlobalPrefix("api"): все адреса с /api.
//      app.enableCors({ origin: ["http://localhost:5173"] }): страницам с этого адреса можно.
//      Сохранили setup.ts: остановите сервер (Ctrl+C) и снова запустите npm start, иначе работает старый код.
// Проверка: OPTIONS /api/tasks с http://localhost:5173 → 204 · разрешено: http://localhost:5173
//           OPTIONS /api/tasks с http://evil.example → 204 · разрешено: нет
//           GET /api/tasks → 200 · 2 шт.
//           GET /tasks → 404 · Cannot GET /tasks
// Подсказка: без enableCors запрос из React дойдёт до сервера, но браузер СПРЯЧЕТ ответ: в консоли «blocked by CORS policy».
//            Пишет blocked by CORS policy, а enableCors уже есть? Сервер не перезапущен.



// ── ШАГ 2 · КЛИЕНТ API И СПИСОК (web/src/api.ts, App.tsx) ──────
// Что: api.ts: const API = import.meta.env.VITE_API_URL ?? "http://localhost:3000/api" (адрес лежит в web/.env).
//      async function request<T>(method, path, body?): fetch(API + path, { method, headers, body: JSON.stringify(body) });
//        console.log("API: " + method + " " + path + " → " + res.status);
//        204 → undefined; !res.ok → throw new Error(message) (у Nest message это строка или массив: join("; "));
//      export const api = { tasks, addTask, updateTask, removeTask }.
//      App: useQuery({ queryKey: ["tasks"], queryFn: api.tasks }); <ul className="tasks">: <li> с <span>{title}</span>;
//        isPending → <p className="loading">Загрузка…</p>; внизу <p className="count">Готово: X из Y</p>.
// Проверка: API: GET /tasks → 200
// Страница: Сверстать главную, Подключить API · Готово: 0 из 2



// ── ШАГ 3 · ДОБАВИТЬ И ПОКАЗАТЬ ОШИБКУ С СЕРВЕРА ───────────────
// Что: <form>: input type="text" + кнопка «Добавить» (disabled, пока add.isPending).
//      add = useMutation({ mutationFn: api.addTask, onSuccess: очистить поле + invalidateQueries({ queryKey: ["tasks"] }) }).
//      add.isError → <p className="error">{add.error.message}</p>: текст ошибки ПРИШЁЛ С СЕРВЕРА (DTO урока 4).
// Действие: «Купить домен» → «Добавить». Потом «ab» → «Добавить».
// Проверка: API: POST /tasks → 201
//           API: GET /tasks → 200
//           API: POST /tasks → 400
// Страница: title: от 3 до 80 символов
// Подсказка: проверку длины можно продублировать на клиенте для удобства, но решает всегда сервер.



// ── ШАГ 4 · ОТМЕТИТЬ И УДАЛИТЬ ─────────────────────────────────
// Что: <input type="checkbox"> → toggle: api.updateTask(id, { done: !done }); выполненная: <li className="done">.
//      Кнопка «✕» → remove: api.removeTask(id). После обоих invalidateQueries({ queryKey: ["tasks"] }).
// Действие: отметьте «Сверстать главную», удалите «Подключить API».
// Проверка: API: PATCH /tasks/1 → 200
//           API: GET /tasks → 200
//           API: DELETE /tasks/2 → 204
//           API: GET /tasks → 200
// Страница: Готово: 1 из 2



// ── ШАГ 5 · СЕРВЕР УПАЛ ────────────────────────────────────────
// Что: tasks.isError → <p className="error">Сервер недоступен: {tasks.error.message}</p>.
// Действие: остановите api (Ctrl+C) и обновите страницу. Запустите снова: список вернулся.
// Подсказка: в Network видно: запрос даже не дошёл, «Failed to fetch».
