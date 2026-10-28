# JavaScript #21 · Сценарий совместной практики «Кофейня по файлам» (30 мин)

**До старта:** у всех установлен Live Server, папка открыта в VS Code, index.html запущен через *Open with Live Server*.
После каждого шага: **Ctrl+S → страница обновится сама → сверить с «Проверкой»**. Решение — `teacher/joint-solution/`.

| Шаг | Что | Повторяем / новое | Мин |
|---|---|---|---|
| 1 | Меню | НОВОЕ: export / import | 5 |
| 2 | Цена | НОВОЕ: export function | 3 |
| 3 | Сумма | урок 12: reduce | 3 |
| 4 | Строки меню | map + join | 3 |
| 5 | Приветствие | НОВОЕ: export default | 4 |
| 6 | Переименовать | НОВОЕ: as | 3 |
| 7 | Весь модуль | НОВОЕ: * as | 3 |
| 8 | Валюта | export const | 2 |

## Подсказки
- **0.** **Покажите ошибку специально:** откройте index.html двойным кликом — CORS в консоли. Потом Live Server.
- **1.** Сначала забудьте `export` в data.js — ошибка «does not provide an export named menu». Добавьте — работает.
- **1.** Путь без `./` — ещё одна ошибка «Failed to resolve». Пусть увидят все три ошибки в первые 5 минут — потом не испугаются.
- **5.** Попросите импортировать greet в фигурных скобках — ошибка. Почему?
- **7.** Ключи namespace-объекта идут по алфавиту — поэтому formatPrice раньше total.

## Частые ошибки
| Ошибка | Что увидят |
|---|---|
| нет `type="module"` | Cannot use import statement outside a module |
| двойной клик по файлу | CORS policy |
| `"data.js"` без `./` | Failed to resolve module specifier |
| нет `export` | does not provide an export named … |
| default в `{ }` | does not provide an export named 'greet' |
| import не в начале файла | SyntaxError |
