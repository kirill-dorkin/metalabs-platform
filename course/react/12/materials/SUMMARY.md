# React #12. Redux в компонентах — шпаргалка

## Подключить (setup)
- `<Provider store={store}>` в main.tsx.
- hooks.ts: `useSelector.withTypes<RootState>()`.
- `useDispatch.withTypes<AppDispatch>()`.

## Читать (select)
- `const x = useAppSelector(selectX)`.
- Подписка на свой кусок.
- Перерисовка, только если x изменился.

## Менять (dispatch)
- `const dispatch = useAppDispatch()`.
- `dispatch(add(item))` в обработчике.
- Не в рендере!

## createSelector (memo)
- Для map, filter, объектов.
- `createSelector([inputs], fn)`.
- Вход тот же → результат тот же.

## Где хранить (state)
- Общее — в стор.
- Поля формы — useState.
- Вычисления — в селекторах.

## F5 (persist)
- `preloadedState` из localStorage.
- `store.subscribe` — сохранять.
- Тип для JSON.parse — явно.

## Исключения и ловушки
1. Без Provider — ошибка «could not find react-redux context».
2. Селектор с map/filter без createSelector — лишние перерисовки и warning.
3. useSelector((s) => s) — подписка на всё.
4. dispatch в теле компонента — бесконечный цикл.
5. Immer: не менять черновик и не возвращать новое одновременно.
6. Компонент только с dispatch не перерисовывается от стора.
7. Поля формы — в useState, не в стор.
8. JSON.parse возвращает any — дайте preloadedState явный тип.
9. Хуки — из hooks.ts, а не голые useSelector/useDispatch.
10. Логгер-middleware печатает все действия — удобно для отладки.

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Поставщик стора | Provider | «провайдер» | `<Provider store>` |
| Хук-селектор | useSelector | «юз селектор» | `useAppSelector(fn)` |
| Хук отправки | useDispatch | «юз диспатч» | `useAppDispatch()` |
| Типизированные хуки | typed hooks | «типизированные» | `.withTypes<T>()` |
| Мемоизированный селектор | memoized selector | «мемо-селектор» | `createSelector` |
| Входные селекторы | input selectors | «инпут селекторы» | `[selectA, selectB]` |
| Начальное состояние | preloaded state | «прелоадед» | `preloadedState` |
| Локальное состояние | local state | «локальный» | `useState` |
| Глобальное состояние | global state | «глобальный» | `Redux store` |
| Подписка | subscription | «подписка» | `useSelector` |
| Ссылочное равенство | reference equality | «===» | `prev === next` |
| Инструменты Redux | Redux DevTools | «девтулз» | `расширение` |
| Путешествие во времени | time travel | «тайм тревел» | `ползунок DevTools` |
| Тонкие обновления | fine-grained updates | «точечно» | `только свои данные` |
