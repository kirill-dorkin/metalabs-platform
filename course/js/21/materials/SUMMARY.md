# JavaScript #21. Модули: import и export — шпаргалка

## Модуль (module)
- Отдельный файл со своим кодом.
- Наружу — только то, что с `export`.
- Один файл — одна задача.

## export (named)
- `export const x = 1`.
- `export function f() {}`.
- Сколько угодно в файле.

## export default (default)
- `export default function f() {}`.
- Один на файл.
- Главное значение модуля.

## import (import)
- `import { a, b } from "./x.js"` — именованные.
- `import f from "./y.js"` — default, любое имя.
- Всегда в начале файла.

## as и * as (alias)
- `{ total as sum }` — переименовать.
- `import * as m` — всё одним объектом.
- `m.total(…)`.

## Запуск (type="module")
- `<script type="module" src="main.js">`.
- Только через сервер — Live Server.
- Путь: `./` и `.js` обязательно.

## Исключения и ловушки
1. Без `type="module"` — SyntaxError на первом `import`.
2. Двойной клик по index.html → ошибка CORS. Нужен Live Server.
3. Путь без `./` — браузер ищет пакет и падает.
4. Default — без фигурных скобок, именованный — в скобках.
5. Имя именованного импорта — точно как в экспорте, с регистром.
6. `export default` — только один на файл.
7. Импорты — в начале файла, не внутри if и функций.
8. Переменные модуля не видны в консоли: каждый модуль — своя область.
9. `import * as m` — ключи объекта m отсортированы по алфавиту.
10. Модуль выполняется один раз, даже если его импортируют несколько файлов.

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Модуль | module | «модуль» | `utils.js` |
| Экспорт | export | «экспорт» | `export const x` |
| Импорт | import | «импорт» | `import { x } from "./a.js"` |
| Именованный экспорт | named export | «именованный» | `export function f` |
| Экспорт по умолчанию | default export | «дефолтный» | `export default f` |
| Псевдоним | alias | «алиас», «as» | `{ total as sum }` |
| Импорт всего модуля | namespace import | «неймспейс» | `import * as m` |
| Путь к модулю | module specifier | «путь» | `"./data.js"` |
| Скрипт-модуль | ES module | «ES-модуль», «ESM» | `type="module"` |
| Локальный сервер | local server | «локальный сервер» | `Live Server` |
| Политика CORS | CORS | «корс» | `file:// → ошибка` |
| Разделение ответственности | separation of concerns | «каждый файл — своё» | `data / utils / main` |
| Повторное использование | reuse | «переиспользовать» | `formatPrice везде` |
| Точка входа | entry point | «энтри поинт» | `main.js` |
