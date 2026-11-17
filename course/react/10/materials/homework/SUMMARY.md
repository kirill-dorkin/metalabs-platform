# React #10. Оптимизация и useRef — шпаргалка

## useRef (ref)
- `useRef<HTMLInputElement>(null)` + `ref={…}`.
- `.current` — элемент после показа.
- Значение без рендера: id, счётчик.

## Перерисовка (render)
- Родитель → все дети.
- Обычно быстро — это нормально.
- Тормозит — Profiler.

## useMemo (value)
- `useMemo(() => calc, [deps])`.
- Тяжёлые вычисления.
- Тот же результат → тот же объект.

## memo (component)
- `memo(function X(props) {…})`.
- Props равны (===) → пропуск.
- Объекты и функции — новые каждый рендер.

## useCallback (function)
- `useCallback(fn, [deps])`.
- Для props memo-компонентов.
- Функция-обновлятель → deps [].

## debounce (delay)
- Два состояния: ввод и поиск.
- `setTimeout` в эффекте.
- `return () => clearTimeout(id)`.

## Исключения и ловушки
1. ref.current = … не перерисовывает экран.
2. До показа ref.current === null — используйте ?. и эффект.
3. memo бесполезен, если в props новая стрелка или объект.
4. Забыли зависимость в useMemo — значение устарело.
5. useCallback без memo-ребёнка почти ничего не даёт.
6. Не оптимизируйте всё подряд — сначала Profiler.
7. Второй setInterval без проверки — два таймера.
8. Таймер в компоненте — очистка в useEffect return.
9. debounce без clearTimeout — срабатывает каждая буква.
10. Слушатель на window — removeEventListener в очистке.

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
