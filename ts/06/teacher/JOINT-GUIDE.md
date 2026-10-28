# TypeScript #6 · Сценарий совместной практики «Каталог на TypeScript» (35 мин)

**До старта:** `npm install` (Vite + TypeScript, ~1 мин), потом `npm run dev` и открыть адрес из терминала. Консоль браузера справа.
После каждого шага: **Ctrl+S → страница обновится сама → сверить**; в конце `npm run check`. Решение — `teacher/joint-solution/`.

| Шаг | Что | Повторяем / новое | Мин |
|---|---|---|---|
| 1 | Элементы | НОВОЕ: querySelector<T>, null, helper `$` | 5 |
| 2 | Загрузка | НОВОЕ: Promise<Product[]> | 5 |
| 3 | Карточки | JS #18: createElement | 5 |
| 4 | Ошибка загрузки | дженерик loadJSON<T> | 3 |
| 5 | В корзину | НОВОЕ: MouseEvent | 5 |
| 6 | Убрать | filter по id | 3 |
| 7 | Поиск | НОВОЕ: SubmitEvent | 5 |
| 8 | Очистить | итог | 2 |

## Подсказки
- **1.** Сначала обычный `querySelector("#catalog")` — наведите мышь: `Element | null`. Потом `<HTMLDivElement>` — и наконец helper `$`, где null уже отсечён.
- **2.** Всё асинхронное — внутри `init()`. Если вызвать render до загрузки — пустой каталог.
- **5.** Покажите: внутри обработчика наберите `e.` — подсказки MouseEvent.
- **7.** Без `preventDefault` страница перезагрузится — это из JS #17.
- В конце: `npm run check`. Если Vite «всё показывает», а check красный — ошибки всё равно надо исправить.

## Частые ошибки
| Ошибка | Что увидят |
|---|---|
| открыли index.html двойным кликом | ничего не работает — нужен `npm run dev` |
| `fetch("products.json")` без `/` на вложенной странице | 404 |
| `catalog.innerHTML` без проверки null | TS18047 possibly null |
| `query.value` у Element | Property 'value' does not exist |
| забыли `await` у loadProducts | Promise вместо массива |
