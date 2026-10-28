# JavaScript #23. fetch, API и JSON — шпаргалка

## Клиент и сервер (API)
- Клиент шлёт запрос, сервер отвечает.
- API — адреса, по которым сервер отдаёт данные.
- Данные ходят в формате JSON.

## JSON (формат)
- Ключи — в двойных кавычках.
- Нет функций, undefined, комментариев.
- Хвостовая запятая запрещена.

## stringify / parse (преобразование)
- `JSON.stringify(obj)` — объект → строка.
- `JSON.parse(text)` — строка → объект.
- Так же сохраняют в localStorage.

## fetch (запрос)
- `const res = await fetch(url)`.
- `res.status`, `res.ok`.
- `const data = await res.json()`.

## Ошибки (errors)
- 404/500 — fetch не падает, `res.ok` false.
- Проверяем и `throw new Error(…)`.
- Нет сети — fetch падает сам.

## getJSON (helper)
- fetch + проверка ok + json в одной функции.
- `Promise.all` — несколько запросов сразу.
- try / catch / finally вокруг.

## Исключения и ловушки
1. Два await: `await fetch(…)` и `await res.json()`.
2. fetch НЕ бросает ошибку на 404 и 500 — проверяйте `res.ok`.
3. Через file:// fetch не работает — нужен Live Server.
4. В JSON ключи — только в двойных кавычках.
5. Хвостовая запятая в JSON — SyntaxError.
6. `JSON.parse` невалидного текста — SyntaxError.
7. «Unexpected token <» — пришёл HTML вместо JSON (часто это 404).
8. Данные доступны только после await — не снаружи функции.
9. `JSON.stringify` теряет функции и undefined.
10. Promise.all падает, если упал хоть один запрос.

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Клиент | client | «клиент» | `браузер` |
| Сервер | server | «сервер» | `Live Server` |
| Программный интерфейс | API | «эй-пи-ай», «апи» | `/api/products` |
| Запрос | request | «реквест» | `fetch(url)` |
| Ответ | response | «респонс» | `Response` |
| Код ответа | status code | «статус» | `200 · 404` |
| Тело ответа | response body | «тело», «бади» | `await res.json()` |
| Формат данных | JSON | «джейсон» | `{"a":1}` |
| В строку | serialize · stringify | «стрингифай» | `JSON.stringify(obj)` |
| Разобрать | parse | «парсить» | `JSON.parse(text)` |
| Метод запроса | HTTP method | «гет», «пост» | `GET · POST` |
| Конечная точка | endpoint | «эндпоинт» | `/users` |
| Ошибка сети | network error | «фейлд ту фетч» | `Failed to fetch` |
| Политика доступа | CORS | «корс» | `file:// → нельзя` |
