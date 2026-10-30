# Node.js #5 · Сценарий совместной практики «Надёжное меню» (35 мин)

**До старта:** `npm install`. Терминал 1: `npm run dev`. Терминал 2: `npm run check:api`.
Решение — `teacher/joint-solution/src` (errors.ts, schemas.ts, validate.ts, app.ts).

| Шаг | Что | Новое | Мин |
|---|---|---|---|
| 1 | Кривой JSON | err.type → 400 | 4 |
| 2 | Схема | zod, z.infer | 6 |
| 3 | Проверка тела | validateBody, fields | 6 |
| 4 | ?строка | z.coerce, res.locals | 4 |
| 5 | :id | validateParams | 3 |
| 6 | Размер | limit → 413 | 3 |
| 7 | helmet | заголовки | 3 |
| 8 | Лимит | rateLimit → 429 | 4 |

## Подсказки
- **1.** Сначала без обработки — check:api покажет HTML-ответ Express. Затем — JSON 400.
- **2.** Наведите мышь на DrinkInput — TypeScript вывел тип из схемы.
- **3.** Пришлите `{ "title": 42, "price": "100" }` — ручная проверка из Node #3 пропустила бы.
- **7.** DevTools → Network → Headers: до helmet есть `X-Powered-By: Express`, после — нет.
- **8.** Лимит считается в памяти: перезапуск сервера — счётчик с нуля.

## Частые ошибки
| Ошибка | Что увидят |
|---|---|
| z.number для ?max | всегда 400: из адреса приходит строка |
| req.query = result.data | TypeError: only a getter (Express 5) / путаница |
| лимит после validateBody | неудачные попытки не считаются |
| errorHandler без err.type | 500 на кривой JSON |
