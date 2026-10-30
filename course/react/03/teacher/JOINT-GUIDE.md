# React #3 · Сценарий совместной практики «Счётчик и корзина» (30 мин)

**До старта:** `npm install` → `npm run dev`. Решение — `teacher/joint-solution/`.

| Шаг | Что | Новое | Мин |
|---|---|---|---|
| 1 | Чашки | useState, onClick | 5 |
| 2 | Не ниже нуля | Math.max | 2 |
| 3 | Меню | boolean + && | 3 |
| 4 | Размер | литеральный тип, active | 4 |
| 5 | Корзина | массив без мутаций | 5 |
| 6 | Убрать | slice | 3 |
| 7 | +3 | prev => | 4 |
| 8 | VIP | объект + spread | 4 |

## Подсказки
- **1.** **Покажите ошибку специально:** сначала `let count = 0; count++` — страница не меняется. Потом useState.
- **1.** `onClick={setCount(count + 1)}` — «Too many re-renders». Почему?
- **5.** `cart.push(...)` + `setCart(cart)` — ничего не происходит. Вспомните JS #13: та же ссылка.
- **5.** Лог в обработчике: выводим `next`, а не `cart` — cart ещё старый (снимок).
- **7.** Сначала три `setCount(count + 1)` — +1. Потом с prev — +3. Вернитесь к слайду «Что делает React после клика».

## Частые ошибки
| Ошибка | Что увидят |
|---|---|
| useState не импортирован | useState is not defined |
| `onClick={fn()}` | Too many re-renders |
| мутация массива | страница не обновилась |
| `useState([])` без типа | never[] — ошибка при добавлении |
| хук внутри if | Rendered more hooks than during the previous render |
