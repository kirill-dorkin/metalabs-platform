# NestJS #14. Связка React и NestJS — шпаргалка

## Две программы (fullstack)
- api/ — NestJS, :3000, префикс /api.
- web/ — React + Vite, :5173.
- Между ними — HTTP и JSON.

## CORS (CORS)
- Origin = протокол + домен + порт.
- `app.enableCors({ origin: [...] })`.
- POST с JSON → сначала OPTIONS.

## Клиент (api.ts)
- Один `request<T>(method, path, body)`.
- Адрес — `import.meta.env.VITE_API_URL`.
- `Content-Type: application/json`.

## Ошибки (errors)
- fetch не бросает на 400 — `res.ok`.
- message Nest — строка или массив.
- Failed to fetch — сервер не ответил.

## Кэш (React Query)
- Параметры — в `queryKey`.
- После изменений — `invalidateQueries`.
- `keepPreviousData` — без мигания.

## Адреса (URL)
- `encodeURIComponent` или `URLSearchParams`.
- 204 — без тела, json() не вызываем.
- Поиск — с первой страницы.

## Исключения и ловушки
1. Разные порты — разный origin: без enableCors браузер прячет ответ.
2. CORS — защита браузера; Postman и curl её не проверяют.
3. fetch не бросает ошибку на 400 и 500 — проверяем res.ok.
4. У ответа 204 нет тела — res.json() упадёт.
5. Без Content-Type: application/json Nest не разберёт тело.
6. В .env для Vite — только с префиксом VITE_, иначе undefined.
7. Значение select и input — строка: Number(...) перед отправкой.
8. Кириллицу и пробелы в адресе — через encodeURIComponent.
9. После изменения данных — invalidateQueries, иначе старый список.
10. Проверка формы на клиенте — для удобства, решает сервер.

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Фронтенд | frontend | «фронтенд» | `React · :5173` |
| Бэкенд | backend | «бэкенд» | `NestJS · :3000` |
| Источник | origin | «ориджин» | `протокол + домен + порт` |
| Политика одного источника | same-origin policy | «сейм ориджин» | `защита браузера` |
| Межсайтовые запросы | CORS | «корс» | `enableCors` |
| Предварительный запрос | preflight | «префлайт» | `OPTIONS перед POST` |
| Клиент API | API client | «эй-пи-ай клиент» | `web/src/api.ts` |
| Переменные окружения | environment variables | «энв» | `VITE_API_URL` |
| Код ответа | status code | «статус код» | `res.status, res.ok` |
| Сетевая ошибка | network error | «нетворк эррор» | `Failed to fetch` |
| Кэш запросов | query cache | «квери кэш» | `React Query` |
| Сброс кэша | invalidation | «инвалидейшн» | `invalidateQueries` |
| Постраничный вывод | pagination | «пагинейшн» | `?page=2` |
| Контракт API | API contract | «контракт» | `типы = ответы сервера` |
