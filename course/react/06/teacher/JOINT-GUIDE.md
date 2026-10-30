# React #6 · Сценарий совместной практики «Заказ кофе» (35 мин)

**До старта:** `npm install` → `npm run dev`. Решение — `teacher/joint-solution/`.

| Шаг | Что | Новое | Мин |
|---|---|---|---|
| 1 | Имя | value + onChange | 6 |
| 2 | Напиток | select | 3 |
| 3 | Количество | Number(e.target.value) | 4 |
| 4 | Сахар | checked | 3 |
| 5 | Комментарий | textarea + счётчик | 3 |
| 6 | Проверка | error, disabled | 5 |
| 7 | Отправка | onSubmit + preventDefault | 6 |
| 8 | Сброс | reset, type="button" | 5 |

## Подсказки
- **1.** **Покажите ошибку специально:** сначала только `value={name}` без onChange — поле не печатается, в консоли warning. Потом добавьте onChange.
- **3.** Сделайте `setQuantity(e.target.value)` — TypeScript подчеркнёт: string не number. Хороший момент вспомнить TS #1.
- **4.** Спросите: «что в e.target.value у чекбокса?» Проверьте console.log — "on".
- **7.** Уберите `e.preventDefault()` — страница мигнула, список заказов пропал.
- **8.** Сначала «Очистить» без `type="button"` — кнопка отправит форму. Почему?

## Частые ошибки
| Ошибка | Что увидят |
|---|---|
| value без onChange | поле не печатается |
| нет Number() | "1" + 1 = "11" |
| value у checkbox | всегда "on" |
| нет preventDefault | страница перезагрузилась |
| кнопка без type | «Очистить» отправляет форму |
