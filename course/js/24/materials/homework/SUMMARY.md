# JavaScript #24. Итог: состояние, интерфейс и localStorage — шпаргалка

## Архитектура (app)
- Состояние → render → событие → изменить → save → render.
- Страница — только отражение состояния.
- Так же устроен React.

## localStorage (storage)
- `setItem(key, string)` — сохранить.
- `getItem(key)` — строка или `null`.
- `removeItem`, `clear` — удалить.

## JSON (массивы и объекты)
- Запись: `JSON.stringify(tasks)`.
- Чтение: `JSON.parse(text) || []`.
- Числа: `Number(getItem(…)) || 0`.

## load / save (helpers)
- `load()` — один раз при старте.
- `save()` — после каждого изменения.
- Один ключ на одну сущность.

## Операции (immutable)
- Добавить: `[...tasks, t]`.
- Изменить: `map` + `{ ...t }`.
- Удалить: `filter`.

## Отладка (DevTools)
- F12 → Application → Local Storage.
- Можно смотреть, править и удалять ключи.
- `localStorage.clear()` в консоли.

## Исключения и ловушки
1. localStorage хранит только строки.
2. Объект без JSON → "[object Object]".
3. getItem несуществующего ключа → `null`.
4. `JSON.parse(null)` → `null`, поэтому `|| []`.
5. Число из хранилища — строка: нужен `Number()`.
6. Изменили состояние — не забудьте и `save()`, и `render()`.
7. Не читайте данные со страницы — только из состояния.
8. F5 стирает переменные, но не localStorage.
9. Хранилище у каждого сайта своё, около 5 МБ.
10. Пароли и токены в localStorage не храним — его видит любой скрипт страницы.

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
| Сериализация | serialization | «сериализовать» | `JSON.stringify` |
| Запасное значение | fallback | «фолбэк» | `|| []` |
| Перезагрузка | reload | «релоуд», «F5» | `location.reload()` |
| Идентификатор | id | «айди» | `{ id: 3 }` |
| Без мутаций | immutable update | «иммутабельно» | `[...tasks, t]` |
| Интерфейс | UI · user interface | «юай» | `страница` |
