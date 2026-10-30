# Node.js #3. Express: маршруты и REST API — шпаргалка

## Приложение (app)
- `const app = express()`.
- `app.use(express.json())` — до маршрутов.
- `app.listen(3000)`.

## Маршруты (routes)
- `app.get/post/patch/put/delete(path, fn)`.
- Метод + путь = маршрут.
- Сверху вниз, 404 — последним.

## Данные (request)
- `req.params` — из пути (строки).
- `req.query` — из ?строки.
- `req.body` — из JSON-тела.

## Ответ (response)
- `res.json(x)` — 200 + JSON.
- `res.status(201).json(x)`.
- `res.status(204).end()`.

## REST (REST)
- Пути — ресурсы во множ. числе.
- Действия — методами.
- 201 создано, 204 удалено.

## Router (router)
- `express.Router()` в своём файле.
- `app.use("/api/notes", router)`.
- Пути внутри — относительные.

## Исключения и ловушки
1. Без express.json() req.body — undefined.
2. 404-обработчик — после всех маршрутов.
3. req.params и req.query — строки: Number().
4. После ответа — return, иначе «headers already sent».
5. res.status() не отправляет ответ — нужен json/send/end.
6. ?строка не влияет на выбор маршрута.
7. В Router путь "/" = путь монтирования.
8. Глаголы в путях — не REST: действие задаёт метод.
9. PUT без всех полей — 400.
10. Данные в памяти пропадут при перезапуске (npm run dev).

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Фреймворк | framework | «фреймворк» | `Express` |
| Приложение | app | «апп» | `express()` |
| Маршрут | route | «роут» | `app.get(path, fn)` |
| Обработчик | handler | «хендлер» | `(req, res) => …` |
| Параметры пути | route params | «парамс» | `req.params.id` |
| Параметры строки | query params | «квери» | `req.query.max` |
| Тело запроса | request body | «боди» | `req.body` |
| Промежуточный обработчик | middleware | «мидлвар» | `express.json()` |
| Роутер | router | «роутер» | `express.Router()` |
| Ресурс | resource | «ресурс» | `/notes` |
| REST API | REST | «рест» | `GET · POST · PATCH · DELETE` |
| Частичное изменение | PATCH | «патч» | `только поля` |
| Замена целиком | PUT | «пут» | `все поля` |
| Постраничный вывод | pagination | «пагинация» | `?page&limit` |
