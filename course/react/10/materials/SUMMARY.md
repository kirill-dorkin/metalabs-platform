# React #10. Оптимизация и useRef — шпаргалка

## useRef (ref)
- `useRef<HTMLInputElement>(null)` и `ref={…}` на теге.
- `.current`: элемент после показа.
- Значение без перерисовки: id таймера, счётчик.

## useMemo (value)
- `useMemo(() => расчёт, [зависимости])`.
- Считает заново, только когда изменились зависимости.
- Иначе отдаёт тот же массив.

## memo (component)
- `memo(function X(props) {…})`.
- Props те же (===): компонент пропущен.
- Стрелка и объект в JSX каждый раз новые.

## useCallback (function)
- `useCallback(fn, [зависимости])`.
- Та же функция между отрисовками.
- Нужен для props memo-компонента.

## debounce (delay)
- Два состояния: поле и поиск.
- `setTimeout` в эффекте.
- `return () => clearTimeout(id)`.

## Замер (measure)
- `console.time` и `console.timeEnd`.
- React DevTools: Profiler, вкладка Ranked.
- Тысячи строк: «Показать ещё».

## Исключения и ловушки
1. ref.current = … не перерисовывает экран.
2. До показа ref.current равен null: используйте ?. и эффект.
3. memo бесполезен, если в props новая стрелка или объект.
4. Забыли зависимость в useMemo: значение устарело.
5. useCallback без memo-ребёнка почти ничего не даёт.
6. Не оптимизируйте всё подряд: сначала замер.
7. Второй setInterval без проверки: два таймера.
8. Таймер в компоненте очищают в return эффекта.
9. debounce без clearTimeout: срабатывает каждая буква.
10. Слушатель на window снимают removeEventListener в очистке.

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Ссылка | ref | «реф» | `useRef(null)` |
| Текущее значение | current | «каррент» | `ref.current` |
| Перерисовка | re-render | «ререндер» | `вызов функции снова` |
| Запомненное значение | memoization | «мемоизация» | `useMemo` |
| Запомненный компонент | memo | «мемо» | `memo(Component)` |
| Запомненная функция | useCallback | «юз колбэк» | `useCallback(fn, [])` |
| Ссылочное равенство | referential equality | «===» | `{} !== {}` |
| Отложенный вызов | debounce | «дебаунс» | `setTimeout + clear` |
| Профилирование | profiling | «профайлер» | `React DevTools` |
| Преждевременная оптимизация | premature optimization | «преждевременная» | `memo везде ✗` |
| Фокус | focus | «фокус» | `input.focus()` |
| Горячая клавиша | hotkey | «хоткей» | `keydown "/"` |
| Постраничный вывод | pagination | «пагинация» | `Показать ещё` |
| Функция-обновлятель | updater function | «апдейтер» | `setX((x) => …)` |
