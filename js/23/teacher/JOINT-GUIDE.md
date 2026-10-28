# JavaScript #23 · Сценарий совместной практики «Меню кафе с сервера» (30 мин)

**До старта:** папка открыта в VS Code, index.html запущен через *Open with Live Server*.
После каждого шага: **Ctrl+S → обновить → сверить с «Проверкой»**. Решение — `teacher/joint-solution.js`.

| Шаг | Что | Повторяем / новое | Мин |
|---|---|---|---|
| 1 | В текст | НОВОЕ: JSON.stringify | 2 |
| 2 | Из текста | НОВОЕ: JSON.parse | 2 |
| 3 | Запрос | НОВОЕ: await fetch | 5 |
| 4 | Кафе | НОВОЕ: await res.json() | 4 |
| 5 | Меню | fetch + json | 3 |
| 6 | Названия | урок 12: map + join | 3 |
| 7 | Напитки | filter + map | 4 |
| 8 | Нет файла | НОВОЕ: res.ok, throw, catch | 5 |

## Подсказки
- **1–2.** Откройте menu.json рядом: «это просто текст — как его превратить в массив?»
- **3.** Откройте DevTools → **Network**, обновите страницу: видно запрос cafe.json, статус 200, вкладка Response.
- **4.** **Покажите ошибку специально:** без второго await → `Promise {<pending>}` и undefined.
- **8.** Сначала без проверки `res.ok` и сразу `res.json()` — «Unexpected token '<'»: сервер прислал HTML-страницу 404.
- Все шаги 3–8 — внутри `main()`. Если кто-то вызовет main() в середине — порядок сломается.

## Частые ошибки
| Ошибка | Что увидят |
|---|---|
| открыли двойным кликом | Failed to fetch / CORS |
| нет второго await | Promise {<pending>}, undefined |
| fetch без await | res.json is not a function |
| нет проверки ok на 404 | Unexpected token '<' |
| поменяли JSON-файл с ошибкой | SyntaxError в res.json() |
