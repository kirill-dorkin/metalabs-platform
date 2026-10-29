# Node.js #2 · Сценарий совместной практики «Сервер кофейни» (35 мин)

**До старта:** `npm install`. Терминал 1: `npm run dev` (сервер, перезапуск сам). Терминал 2: `npm run check:api` после каждого шага.
Решение — `teacher/joint-solution/src/server.ts`. Расширение VS Code **REST Client** — для requests.http.

| Шаг | Что | Новое | Мин |
|---|---|---|---|
| 1 | Первый сервер | createServer, writeHead, end | 5 |
| 2 | JSON | sendJson, Content-Type | 4 |
| 3 | 404 | ответ по умолчанию | 2 |
| 4 | Параметр | RegExp /menu/:id | 5 |
| 5 | ?max | new URL, searchParams | 4 |
| 6 | Тело | readBody, for await | 5 |
| 7 | POST | 201, проверка полей | 6 |
| 8 | Ошибки | 400, 405 | 4 |

## Подсказки
- **1.** Откройте http://localhost:3000 и DevTools → Network: видно статус и заголовки ответа.
- **1.** Уберите `charset=utf-8` — посмотрите на кракозябры. Верните.
- **3.** Временно уберите ответ по умолчанию и откройте /nope — браузер «крутится». Почему?
- **7.** POST из браузера не отправить — используйте requests.http или check:api.
- **8.** Отправьте `{oops` без try/catch — сервер упадёт целиком. Вот зачем 400.

## Частые ошибки
| Ошибка | Что увидят |
|---|---|
| нет ответа по умолчанию | запрос висит |
| два ответа | ERR_HTTP_HEADERS_SENT |
| сравнение req.url вместо pathname | ?max не работает |
| нет await у readBody | JSON.parse("[object Promise]") |
