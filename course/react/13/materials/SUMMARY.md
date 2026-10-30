# React #13. Асинхронность в Redux: createAsyncThunk — шпаргалка

## Thunk (async)
- `createAsyncThunk("x/fetch", async (arg) => …)`.
- return → fulfilled.payload.
- throw → rejected.error.message.

## Срез (extraReducers)
- `builder.addCase(x.pending, …)`.
- fulfilled — данные, rejected — ошибка.
- Status: idle · loading · ok · error.

## Компонент (UI)
- `useEffect(() => { dispatch(x()) }, [dispatch])`.
- Показ по status.
- Кнопки disabled при loading.

## Ошибки (errors)
- `if (!r.ok) throw …`.
- `rejectWithValue("текст")` → payload.
- «Повторить» — dispatch снова.

## Аргумент (arg)
- `fetchUser(id)`.
- `action.meta.arg` в редьюсере.
- Статус по каждому id.

## Продвинутое (more)
- `condition` — кэш, без дублей.
- `.unwrap()` — результат в компонент.
- Generic: .

## Исключения и ловушки
1. Редьюсер не может await — запросы только в thunk.
2. fetch не бросает ошибку на 404 — проверяйте r.ok.
3. Действия thunk-а — в extraReducers, не в reducers.
4. rejectWithValue кладёт текст в payload, а не в error.
5. condition: false — ни pending, ни запроса.
6. unwrap на отменённом condition попадёт в catch.
7. useEffect без массива — бесконечные запросы.
8. idle ≠ ok с пустым списком — нужен отдельный статус.
9. Поиск по загруженному — useState, не новый thunk.
10. Vite с appType "mpa" — честный 404 для отсутствующих файлов.

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Санк | thunk | «санк» | `функция в dispatch` |
| Асинхронный санк | createAsyncThunk | «криэйт асинк санк» | `запрос + 3 действия` |
| Ожидание | pending | «пендинг» | `x/fetch/pending` |
| Выполнено | fulfilled | «фулфилд» | `payload — данные` |
| Отклонено | rejected | «реджектед» | `error / payload` |
| Свой отказ | rejectWithValue | «реджект виз вэлью» | `понятный текст ошибки` |
| Достать результат | unwrap | «анврап» | `.unwrap().then()` |
| Условие запуска | condition | «кондишн» | `кэш, без дублей` |
| Мета-данные | meta | «мета» | `action.meta.arg` |
| Чужие действия | extraReducers | «экстра редьюсеры» | `builder.addCase` |
| Статус загрузки | loading status | «статус» | `idle · loading · ok · error` |
| Кэш | cache | «кэш» | `не грузить повторно` |
| Повтор | retry | «ретрай» | `кнопка «Повторить»` |
| Полезная нагрузка | payload | «пейлоад» | `return из thunk` |
