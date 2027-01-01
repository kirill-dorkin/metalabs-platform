# NestJS #14. Связка React и NestJS — шпаргалка

## Две программы (fullstack)
- api/: NestJS на :3000, префикс /api.
- web/: React и Vite на :5173.
- Между ними только HTTP и JSON.

## CORS (CORS)
- Origin: протокол, домен и порт.
- `app.enableCors({ origin: [...] })`.
- POST с JSON: сначала OPTIONS.

## Клиент (api.ts)
- Один `request<T>(method, path, body)`.
- Адрес: `import.meta.env.VITE_API_URL`.
- Есть тело: `Content-Type: application/json`.

## Ошибки (errors)
- fetch не бросает на 400: проверяем `res.ok`.
- `ApiError`: статус и `[data.message].flat()`.
- 204 без тела. Failed to fetch: сервер не ответил.

## Кэш (React Query)
- Параметры в `queryKey`.
- После изменения `invalidateQueries`.
- `keepPreviousData`: без мигания.

## Адреса (URL)
- `const params = new URLSearchParams({ page: String(page) })`.
- `if (q) params.set("q", q)`, адрес: `"/products?" + params`.
- Поиск сменился: снова страница 1.

## Исключения и ловушки
1. Разные порты дают разный origin: без enableCors браузер прячет ответ.
2. CORS проверяет браузер. Postman и curl его не проверяют.
3. fetch не бросает ошибку на 400 и 500: проверяем res.ok.
4. У ответа 204 нет тела, res.json() упадёт.
5. Без Content-Type: application/json Nest не разберёт тело.
6. Переменная из .env попадает в Vite только с приставкой VITE_, иначе undefined.
7. Значение select и input это строка: Number(...) перед отправкой.
8. Кириллицу и пробелы в адресе передают через encodeURIComponent.
9. После изменения данных нужен invalidateQueries, иначе список старый.
10. Проверка формы на странице только подсказывает, решает сервер.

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
