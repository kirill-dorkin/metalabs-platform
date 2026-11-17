# React #14. Свои хуки, Portals и Error Boundaries — шпаргалка

## Свой хук (custom)
- Функция `useX` с хуками внутри.
- Логика общая, состояние — у каждого своё.
- Файл в `src/hooks/`.

## Возврат (return)
- `[value, set] as const` — кортеж.
- Или объект `{ data, status, reload }`.
- Generic `<T>` — типы снаружи.

## Готовые (examples)
- useToggle, useCounter.
- useLocalStorage, useDebounce.
- useFetch, useKey.

## Портал (portal)
- `createPortal(jsx, document.body)`.
- События — по дереву React.
- stopPropagation внутри окна.

## Ловушка (boundary)
- Класс: `getDerivedStateFromError`.
- `componentDidCatch` — логи.
- Вокруг виджетов и модалок.

## Не ловит (limits)
- Обработчики событий.
- setTimeout, fetch, Promise.
- Там — try/catch и status.

## Исключения и ловушки
1. Свой хук обязан начинаться с use.
2. Хуки — без if и циклов, и внутри своих хуков тоже.
3. Два вызова хука — два разных состояния.
4. Без as const кортеж превращается в массив смешанного типа.
5. Клик в портале всплывает по дереву React, а не DOM.
6. Без stopPropagation клик по окну закроет модалку.
7. Error Boundary — только класс.
8. Ошибки в onClick и async ловите try/catch.
9. onClose для эффекта модалки — в useCallback.
10. React печатает пойманную ошибку красным в консоли — это нормально.

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Свой хук | custom hook | «кастом хук» | `useFetch()` |
| Правила хуков | rules of hooks | «правила» | `верхний уровень, use…` |
| Кортеж | tuple | «тапл» | `as const` |
| Портал | portal | «портал» | `createPortal` |
| Модальное окно | modal | «модалка» | `.overlay › .modal` |
| Подложка | overlay | «оверлей» | `тёмный фон` |
| Всплытие | event bubbling | «баблинг» | `по дереву React` |
| Ловушка ошибок | Error Boundary | «эррор баундари» | `class Component` |
| Запасной экран | fallback | «фолбэк» | `Отзывы недоступны` |
| Поймать ошибку | componentDidCatch | «дид кэтч» | `логирование` |
| Отложенное значение | debounce | «дебаунс» | `useDebounce` |
| Горячая клавиша | hotkey | «хоткей» | `useKey("/")` |
| Перезагрузить | refetch / reload | «рефетч» | `reload()` |
| Переиспользование | reusability | «реюз» | `одна логика — много мест` |
