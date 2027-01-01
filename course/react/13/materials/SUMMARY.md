# React #13. Асинхронность в Redux: createAsyncThunk — шпаргалка

## Thunk (async)
- `createAsyncThunk("menu/fetch", async (file) => …)`.
- return → fulfilled, данные в payload.
- throw → rejected, текст в error.message.

## Срез (extraReducers)
- `builder.addCase(fetchMenu.pending, …)`.
- pending: "loading"; fulfilled: items и "ok".
- rejected: "error" и текст ошибки.

## Экран (status)
- `dispatch(fetchMenu(…))` в useEffect с [dispatch].
- "idle" и "loading": «Загрузка…».
- "error": текст, "ok": список.

## Аргумент (arg)
- `fetchUser(7)`: id первым параметром, в редьюсере `action.meta.arg`.
- `rejectWithValue("текст")` → action.payload.
- Типы: `createAsyncThunk<Данные, Аргумент,` `{ rejectValue: string }>`.

## Компонент (unwrap)
- `await dispatch(x()).unwrap()` внутри try.
- rejected → catch.
- Кнопка disabled, пока "loading".

## Кэш (condition)
- `condition` проверяет стор до запуска, тип `RootState` из store.ts.
- false: ни pending, ни запроса.
- «Повторить»: снова dispatch.

## Исключения и ловушки
1. Редьюсер не может ждать (await): запросы только в thunk.
2. fetch не бросает ошибку на 404: проверяйте res.ok.
3. Действия thunk ловят в extraReducers, не в reducers.
4. rejectWithValue кладёт текст в payload, а не в error.
5. condition вернул false: ни pending, ни запроса.
6. unwrap у запроса, пропущенного condition, попадёт в catch.
7. dispatch(thunk) без unwrap не бросает ошибку: catch молчит.
8. useEffect без массива: бесконечные запросы.
9. "idle" и «загружено, но пусто» разные состояния: нужен свой статус.
10. Поиск по загруженному списку: useState, а не новый thunk.

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Санк | thunk | «санк» | `функция в dispatch` |
| Асинхронный санк | createAsyncThunk | «криэйт асинк санк» | `запрос + 3 действия` |
| Ожидание | pending | «пендинг» | `x/fetch/pending` |
| Выполнено | fulfilled | «фулфилд» | `данные в payload` |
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
