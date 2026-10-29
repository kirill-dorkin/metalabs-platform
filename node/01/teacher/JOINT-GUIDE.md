# Node.js #1 · Сценарий совместной практики «Список дел в файле» (35 мин)

**До старта:** `npm install` → `npm start` (вывод в терминале). Решение — `teacher/joint-solution/`.
Покажите todos.json рядом с package.json — это наша «база данных».

| Шаг | Что | Новое | Мин |
|---|---|---|---|
| 1 | Где мы | window vs process | 2 |
| 2 | path | node:path | 3 |
| 3 | Прочитать | readFile + JSON.parse | 6 |
| 4 | Нет файла | ENOENT | 5 |
| 5 | Записать | writeFile | 4 |
| 6 | Команды | switch по первому слову | 7 |
| 7 | Аргументы | process.argv | 4 |
| 8 | Сценарий | run([...]) | 4 |

## Подсказки
- **1.** Попробуйте `document.title` — ReferenceError. В Node нет страницы.
- **3.** Сначала без await — в консоли «Promise». Потом без "utf8" — Buffer. Потом правильно.
- **5.** После запуска откройте todos.json — задача правда записалась. Запустите ещё раз — их станет больше: файл помнит.
- **7.** В терминале: `npm start -- add Купить молоко`, потом `npm start -- list`. Без `--` аргументы не дойдут.
- Чтобы начать заново — верните todos.json из архива.

## Частые ошибки
| Ошибка | Что увидят |
|---|---|
| readFile без await | SyntaxError в JSON.parse |
| без "utf8" | `<Buffer 5b 7b …>` |
| не тот путь | ENOENT: no such file or directory |
| `npm start add …` | команда не выполняется — нет `--` |
