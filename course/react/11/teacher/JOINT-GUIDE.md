# React #11 · Сценарий совместной практики «Стор кофейни» (35 мин)

**Как идёт практика (с 27.11):** каждый делает её сам по шагам ТЗ и проверяет кнопкой «Проверить работу»; вы ходите по классу и помогаете. Таблица шагов — ориентир по времени, «Живые демонстрации» показывайте на экране, когда многие застряли на одном шаге. Кто закончил раньше, берёт дополнительное задание (solo).

**До старта:** `npm install` → `npm start` (вывод в терминале). Решение — `teacher/joint-solution/` (cartSlice.ts, store.ts, main.ts).
Сегодня без браузера: стор — обычный TypeScript.

| Шаг | Что | Новое | Мин |
|---|---|---|---|
| 1 | Состояние | типы CartState | 3 |
| 2 | Срез | createSlice, PayloadAction | 7 |
| 3 | Стор | configureStore, RootState | 5 |
| 4 | Действие | объект { type, payload } | 3 |
| 5 | Подписка | subscribe | 3 |
| 6 | dispatch | три действия | 4 |
| 7 | Ещё редьюсеры | remove, applyPromo | 5 |
| 8 | Селекторы | selectCount, selectTotal | 5 |

## Подсказки
- **2.** Запишите на доске: `(state, action) => newState`. Immer — «черновик», с которым можно всё.
- **3.** Наведите мышь на `RootState` — TypeScript сам вывел тип всего стора.
- **4.** Многие думают, что `add(latte)` что-то меняет. Выведите getState до и после — не меняет.
- **6.** Попробуйте `store.getState().cart.items.push(latte)` — ошибка: объект заморожен.
- **8.** Селектор — обычная функция. Спросите: «почему не хранить total в состоянии?» (React #4).

## Частые ошибки
| Ошибка | Что увидят |
|---|---|
| `add(x)` без dispatch | состояние не меняется |
| push в getState() | Cannot add property, object is not extensible |
| `import { RootState }` без type | циклический импорт / undefined |
| и мутировать, и return | Error: An immer producer returned a new value *and* modified its draft |
