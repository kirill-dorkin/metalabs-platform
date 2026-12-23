# JavaScript #24. Итог: состояние, интерфейс и localStorage — шпаргалка

## localStorage (storage)
- `setItem(key, value)` записывает строку под ключом.
- `getItem(key)` даёт строку или `null`.
- `removeItem(key)` удаляет ключ.

## Числа (number)
- Из хранилища приходит строка.
- Число: `Number(getItem(…)) || 0`.
- Тема: `getItem("theme") || "light"`.

## JSON (массивы)
- Запись: `JSON.stringify(tasks)`.
- Чтение: `JSON.parse(text) || []`.
- Без JSON будет "[object Object]".

## load и save (helpers)
- `load()` один раз при запуске.
- `save()` после каждого изменения.
- Ключ "tasks" только в этих двух функциях.

## Приложение (app)
- Событие: изменить `tasks`, `save()`, `render()`.
- Добавить `[...tasks, t]`, отметить `map`, удалить `filter`.
- Страница только показывает `tasks`.

## Отладка (DevTools)
- F12 → Application → Local Storage.
- Там видно, можно править и удалять ключи.
- `localStorage.clear()` в консоли стирает всё.

## Исключения и ловушки
1. localStorage хранит только строки.
2. Объект без JSON превращается в "[object Object]".
3. getItem несуществующего ключа даёт `null`.
4. `JSON.parse(null)` даёт `null`, поэтому `|| []`.
5. Число из хранилища приходит строкой: нужен `Number()`.
6. Изменили состояние: вызовите и `save()`, и `render()`.
7. Не читайте данные со страницы, только из состояния.
8. F5 стирает переменные, но не localStorage.
9. Хранилище у каждого сайта своё, около 5 МБ.
10. Пароли и токены в localStorage не храним: его читает любой скрипт страницы.

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Состояние | state | «стейт» | `let tasks = []` |
| Единый источник правды | single source of truth | «сорс оф трус» | `tasks → страница` |
| Отрисовка | render | «рендер» | `render()` |
| Локальное хранилище | localStorage | «локал сторадж» | `localStorage` |
| Сохранить | setItem | «сет айтем» | `setItem("k", "v")` |
| Прочитать | getItem | «гет айтем» | `getItem("k")` |
| Удалить | removeItem | «ремув айтем» | `removeItem("k")` |
| Сохранность | persistence | «персистентность» | `переживает F5` |
| Ключ | key | «ки» | `getItem("tasks")` |
| Сериализация | serialization | «сериализовать» | `JSON.stringify` |
| Запасное значение | fallback | «фолбэк» | `|| []` |
| Перезагрузка | reload | «релоуд», «F5» | `location.reload()` |
| Идентификатор | id | «айди» | `{ id: 3 }` |
| Без мутаций | immutable update | «иммутабельно» | `[...tasks, t]` |
| Интерфейс | UI · user interface | «юай» | `страница` |
