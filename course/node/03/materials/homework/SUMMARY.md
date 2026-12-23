# Node.js #3. Express: маршруты и REST API — шпаргалка

## Приложение (app)
- `const app = express()`.
- `app.use(express.json())` до маршрутов.
- `app.listen(3000)`.

## Маршруты (routes)
- `app.get(путь, (req, res) => …)`.
- Маршрут: метод и путь вместе.
- Сверху вниз, 404 последним.

## Данные (request)
- `req.params.id`: из пути, строка.
- `req.query.max`: после ?, строка.
- `req.body`: тело JSON.

## Ответ (status)
- `res.json(x)`: 200 и JSON.
- `res.status(201).json(x)`, на ошибку 400 и `return`.
- `res.status(204).end()`.

## REST (REST)
- Путь: ресурс во множественном числе.
- Действие задаёт метод.
- PATCH меняет поля, PUT заменяет всё.

## Router (router)
- `express.Router()` в своём файле.
- `app.use("/api/notes", router)`.
- Пути внутри короче: "/" и "/:id".

## Исключения и ловушки
1. Без express.json() req.body равен undefined.
2. Ответ 404 «всё остальное» ставят после всех маршрутов.
3. req.params и req.query всегда строки: Number().
4. После ответа return, иначе «Cannot set headers after they are sent».
5. res.status() не отправляет ответ: нужен json, send или end.
6. Строка после ? не влияет на выбор маршрута.
7. В Router путь "/" это путь подключения.
8. Глаголы в путях не по REST: действие задаёт метод.
9. PUT без всех полей: ответ 400.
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
