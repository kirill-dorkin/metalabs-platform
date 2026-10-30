# React #11. Redux Toolkit: архитектура — шпаргалка

## Идея (flow)
- Один стор на приложение.
- Изменения — только `dispatch(action)`.
- Редьюсер: (state, action) → new.

## Срез (slice)
- `createSlice({ name, initialState, reducers })`.
- `slice.actions` → создатели действий.
- `slice.reducer` → в стор.

## Immer (update)
- Внутри редьюсера можно push и =.
- Или вернуть новое значение.
- Не оба сразу.

## Стор (store)
- `configureStore({ reducer: { … } })`.
- `RootState`, `AppDispatch`.
- `getState()`, `subscribe(fn)`.

## Чтение (selectors)
- `selectX = (s: RootState) => …`.
- Вычисления — в селекторах.
- Храните id, а не копии.

## Связи (architecture)
- `extraReducers` — ответ на чужое действие.
- middleware — между dispatch и редьюсером.
- Папки по фичам.

## Исключения и ловушки
1. add(x) без dispatch ничего не меняет.
2. Менять getState() напрямую нельзя — объект заморожен.
3. В редьюсере: либо мутировать черновик, либо return — не оба.
4. state = … в редьюсере не работает — используйте return.
5. Редьюсер без fetch, Math.random и Date.now.
6. Неизвестный type — состояние возвращается тем же.
7. Два среза с одинаковым name — конфликт type.
8. Не копируйте данные между срезами — храните id.
9. import type { RootState } — чтобы не было циклического импорта.
10. Подписчик вызывается после каждого dispatch.

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Хранилище | store | «стор» | `configureStore` |
| Действие | action | «экшен» | `{ type, payload }` |
| Полезные данные | payload | «пейлоад» | `action.payload` |
| Редьюсер | reducer | «редьюсер» | `(state, action) => new` |
| Отправить | dispatch | «диспатч» | `store.dispatch(a)` |
| Срез | slice | «слайс» | `createSlice` |
| Селектор | selector | «селектор» | `(s) => s.cart` |
| Подписка | subscribe | «сабскрайб» | `store.subscribe(fn)` |
| Создатель действия | action creator | «экшен криэйтор» | `add(latte)` |
| Чистая функция | pure function | «чистая» | `без побочных эффектов` |
| Неизменяемость | immutability | «иммутабельность» | `Immer` |
| Промежуточный слой | middleware | «мидлвар» | `логгер` |
| Чужие действия | extraReducers | «экстра редьюсеры» | `addCase(loggedOut)` |
| Нормализация | normalization | «нормализация» | `хранить id` |
