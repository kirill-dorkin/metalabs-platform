# React #11. Redux Toolkit: архитектура — шпаргалка

## Редьюсер (reducer)
- `(state, action)` → новое состояние.
- Копия через `...`, старый state не трогаем.
- Незнакомый type: `return state`.

## Стор (store)
- `configureStore({ reducer })`.
- `dispatch(действие)` меняет, `getState()` читает.
- `subscribe(fn)`: после каждого dispatch.

## Срез (slice)
- `createSlice({ name, initialState, reducers })`.
- `slice.actions`: `add(x)` даёт `cart/add`.
- Внутри можно `push`: Immer сделает копию.

## Селекторы (selectors)
- `RootState = ReturnType<typeof store.getState>`.
- `selectX = (s: RootState) => …`.
- Сумму и число считает селектор, не хранят.

## Связь срезов (extraReducers)
- `extraReducers`: ответ на чужое действие.
- `addCase(loggedOut, () => initialState)`.
- middleware видит каждое действие: `next(action)`.

## Исключения и ловушки
1. add(x) без dispatch ничего не меняет.
2. Менять getState() напрямую нельзя: объект заморожен.
3. В редьюсере createSlice: либо менять state, либо return, не оба.
4. state = … в редьюсере не работает: нужен return.
5. Обычный редьюсер без createSlice: только копия, push нельзя.
6. Редьюсер без fetch, Math.random и Date.now.
7. Незнакомый type: состояние возвращается тем же.
8. Подписчик срабатывает после каждого dispatch, даже незнакомого.
9. Два среза с одинаковым name дают одинаковые type.
10. subscribe ставят до dispatch: иначе первые изменения никто не увидит.

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Хранилище | store | «стор» | `configureStore` |
| Действие | action | «экшен» | `{ type, payload }` |
| Полезные данные | payload | «пейлоад» | `action.payload` |
| Редьюсер | reducer | «редьюсер» | `(state, action) => новое` |
| Отправить | dispatch | «диспатч» | `store.dispatch(a)` |
| Подписка | subscribe | «сабскрайб» | `store.subscribe(fn)` |
| Срез | slice | «слайс» | `createSlice` |
| Генератор действия | action creator | «экшен криэйтор» | `add(latte)` |
| Селектор | selector | «селектор» | `(s: RootState) => …` |
| Тип результата | ReturnType | «ретёрн тайп» | `ReturnType<typeof f>` |
| Чистая функция | pure function | «чистая» | `без fetch и случайностей` |
| Неизменяемость | immutability | «иммутабельность» | `копия через ... или Immer` |
| Чужие действия | extraReducers | «экстра редьюсеры» | `addCase(loggedOut)` |
| Промежуточный слой | middleware | «мидлвар» | `логгер` |
| Нормализация | normalization | «нормализация» | `хранить id` |
