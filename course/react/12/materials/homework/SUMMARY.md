# React #12. Redux в компонентах — шпаргалка

## Подключить (setup)
- `<Provider store={store}>` в main.tsx.
- hooks.ts: `useSelector.withTypes<RootState>()`.
- `useDispatch.withTypes<AppDispatch>()`.

## Читать (select)
- `const x = useAppSelector(selectX)`.
- Подписка на свою часть стора.
- Перерисовка, только если x изменился.

## Отправить (dispatch)
- `const dispatch = useAppDispatch()`.
- `dispatch(add(drink))` в обработчике.
- Не в теле компонента: цикл без конца.

## Где хранить (state)
- Нужно многим: в стор.
- Поля формы и окна: useState.
- Расчёты: в селекторах.

## createSelector (memo)
- Для map, filter, новых объектов.
- `createSelector([входы], расчёт)`.
- Входы те же: тот же результат.

## F5 (для ДЗ) (persist)
- `preloadedState` из localStorage.
- `store.subscribe` сохраняет корзину.
- Тип для JSON.parse пишут явно.

## Исключения и ловушки
1. Без Provider ошибка «could not find react-redux context value».
2. Селектор с map или filter без createSelector: лишние перерисовки и предупреждение в консоли.
3. useAppSelector((s) => s) подписывает на всё: перерисовка от любого изменения.
4. dispatch в теле компонента: отрисовка без конца, «Maximum update depth exceeded».
5. add(x) без dispatch стор не меняет: это только объект действия.
6. Immer: не менять черновик и не возвращать новое значение одновременно.
7. Компонент только с dispatch не перерисовывается от стора.
8. Поля формы в useState, в стор уходит итог.
9. JSON.parse возвращает any: дайте preloadedState явный тип.
10. Хуки берут из hooks.ts, а не голые useSelector и useDispatch.
11. Логгер в консоли печатает каждое действие: «→ cart/add».

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Поставщик стора | Provider | «провайдер» | `<Provider store>` |
| Хук-селектор | useSelector | «юз селектор» | `useAppSelector(fn)` |
| Хук отправки | useDispatch | «юз диспатч» | `useAppDispatch()` |
| Типизированные хуки | typed hooks | «типизированные» | `.withTypes<T>()` |
| Создатель действия | action creator | «экшн криэйтор» | `add(drink)` |
| Мемоизированный селектор | memoized selector | «мемо-селектор» | `createSelector` |
| Входные селекторы | input selectors | «инпут селекторы» | `[selectA, selectB]` |
| Начальное состояние | preloaded state | «прелоадед» | `preloadedState` |
| Локальное состояние | local state | «локальный» | `useState` |
| Глобальное состояние | global state | «глобальный» | `Redux store` |
| Подписка | subscription | «подписка» | `useSelector` |
| Ссылочное равенство | reference equality | «===» | `prev === next` |
| Инструменты Redux | Redux DevTools | «девтулз» | `расширение` |
| Путешествие во времени | time travel | «тайм тревел» | `ползунок DevTools` |
| Точечные обновления | fine-grained updates | «точечно» | `только свои данные` |
