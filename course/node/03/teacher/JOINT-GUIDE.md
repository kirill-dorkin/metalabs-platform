# Node.js #3 · Сценарий совместной практики «REST API меню» (35 мин)

**До старта:** `npm install`. Терминал 1: `npm run dev`. Терминал 2: `npm run check:api` после каждого шага.
Решение — `teacher/joint-solution/src/app.ts`.

| Шаг | Что | Новое | Мин |
|---|---|---|---|
| 1 | Приложение | express(), app.get, res.send | 4 |
| 2 | Список | res.json | 3 |
| 3 | Параметр | :id, req.params | 5 |
| 4 | Фильтр | req.query | 3 |
| 5 | Создать | express.json, POST, 201 | 7 |
| 6 | Изменить | PATCH | 5 |
| 7 | Удалить | DELETE, 204 | 4 |
| 8 | 404 | app.use в конце | 4 |

## Подсказки
- **1.** Откройте рядом server.ts из Node #2 — сравните объём кода.
- **5.** Сначала без `express.json()` — check покажет ошибку (req.body undefined). Добавьте — заработало.
- **8.** Поставьте 404-обработчик первым — все запросы станут 404. Вот почему порядок важен.

## Частые ошибки
| Ошибка | Что увидят |
|---|---|
| нет express.json() | TypeError: Cannot destructure property of undefined |
| 404 до маршрутов | всё 404 |
| сравнение с req.params.id без Number | «Нет напитка 2» |
| нет return перед 404 | Cannot set headers after they are sent |
