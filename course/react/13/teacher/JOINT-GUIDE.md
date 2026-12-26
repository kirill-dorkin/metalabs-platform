# React #13 · Сценарий совместной практики «Меню с сервера на Redux» (35 мин)

**Как идёт практика (с 27.11):** каждый делает её сам по шагам ТЗ и проверяет кнопкой «Проверить работу»; вы ходите по классу и помогаете. Таблица шагов — ориентир по времени, «Живые демонстрации» показывайте на экране, когда многие застряли на одном шаге. Кто закончил раньше, берёт дополнительное задание (solo).

**До старта:** `npm install` → `npm run dev`, Console и Redux DevTools открыты. Решение — `teacher/joint-solution/`.
Готово: store.ts с логгером, hooks.ts, main.tsx, заготовка menuSlice.ts.

| Шаг | Что | Новое | Мин |
|---|---|---|---|
| 1 | Thunk | createAsyncThunk | 6 |
| 2 | Состояния | extraReducers | 6 |
| 3 | Загрузка | useEffect + dispatch | 4 |
| 4 | Показ | по status | 4 |
| 5 | Ошибка | rejected | 4 |
| 6 | Повторить | retry | 3 |
| 7 | unwrap | результат в компоненте | 5 |
| 8 | disabled | защита от двойного клика | 3 |

## Подсказки
- **1.** Сначала попробуйте `async` в обычном редьюсере — TypeScript и Immer будут против. Отсюда thunk.
- **3.** Смотрите логгер: pending и fulfilled — их отправил не наш код, а Toolkit.
- **5.** В DevTools Network выберите «Slow 3G» — «Загрузка…» будет видна дольше.
- **7.** Откройте DevTools Redux: у fulfilled видно payload, у rejected — error.

## Частые ошибки
| Ошибка | Что увидят |
|---|---|
| нет проверки r.ok | Unexpected end of JSON input |
| addCase в reducers | TS-ошибка / действие не ловится |
| useEffect без [dispatch] | бесконечные запросы в Network |
| `action.error.message` для rejectWithValue | «Rejected» вместо своего текста |
