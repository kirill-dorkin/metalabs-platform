# TypeScript #2 · Сценарий совместной практики «Типы интернет-магазина» (30 мин)

**До старта:** `npm install`. Два файла рядом: types.ts слева, main.ts справа.
После каждого шага: **Ctrl+S → `npm start` → сверить**; в конце `npm run check` — 0 ошибок. Решение — `teacher/joint-solution/`.

| Шаг | Что | Повторяем / новое | Мин |
|---|---|---|---|
| 1 | Категория | НОВОЕ: type + export/import type | 4 |
| 2 | Товар | НОВОЕ: interface | 4 |
| 3 | Необязательное | НОВОЕ: ? + ?? | 3 |
| 4 | Только чтение | НОВОЕ: readonly | 3 |
| 5 | Каталог | Product[] + filter | 4 |
| 6 | Подсказки | autocomplete в map | 3 |
| 7 | Корзина | CartItem + reduce | 5 |
| 8 | Остатки | НОВОЕ: Record | 3 |

## Подсказки
- **1.** `import type` — импорт только типа, в JS он исчезнет. Покажите: без `export` в types.ts — ошибка импорта.
- **2.** **Покажите ошибку специально:** уберите price у uno — TS2741; добавьте `colour: "red"` — TS2353.
- **5.** Спросите: «почему у uno inStock === true даёт false?» — поля нет → undefined.
- **6.** Самое приятное в TS: наберите `p.` и пусть все увидят список полей.
- **7.** `item.product.price` — вложенный тип, подсказки работают на всю глубину.

## Частые ошибки
| Ошибка | Что увидят |
|---|---|
| забыли `export` в types.ts | Module has no exported member |
| `=` вместо `:` в interface | SyntaxError |
| `const catalog: Product = [...]` | TS2740 |
| `uno.inStock.toString()` | possibly undefined |
