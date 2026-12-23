# React #14. Свои хуки, Portals и Error Boundaries — шпаргалка

## Свой хук (custom)
- Функция `useX` с хуками внутри.
- Логика общая, состояние у вызова своё.
- `return [on, toggle] as const`: пара.

## useLocalStorage (storage)
- Читает `localStorage` один раз: `useState(() => …)`.
- Пишет в `useEffect` при каждом изменении.
- `JSON.stringify` и `JSON.parse`.

## useFetch (fetch)
- Загрузка из React #5 в функции.
- `useEffect(…, [url])`: новый адрес, новая загрузка.
- Возвращает `{ data, status }`.

## Портал (portal)
- `createPortal(jsx, document.body)`.
- В дереве React окно на своём месте.
- `stopPropagation` внутри окна.

## Ловушка (boundary)
- Класс: `getDerivedStateFromError`.
- `componentDidCatch`: запись ошибки.
- Вокруг виджетов и окон.

## Не ловит (limits)
- Обработчики событий.
- setTimeout, fetch, Promise.
- Там try/catch и status.

## Исключения и ловушки
1. Свой хук обязан начинаться с use.
2. Хуки без if и циклов, и внутри своих хуков тоже.
3. Два вызова хука: два разных состояния.
4. Без as const пара превращается в массив смешанного типа.
5. localStorage хранит строки: число и массив через JSON.
6. fetch на 404 не бросает ошибку: проверяйте res.ok.
7. Клик в портале всплывает по дереву React, а не DOM.
8. Без stopPropagation клик по окну закроет модалку.
9. Error Boundary пишут только классом.
10. Ошибки в onClick и async ловите try/catch.
11. onClose для эффекта модалки оборачивают в useCallback.
12. React печатает пойманную ошибку красным в консоли: так и должно быть.

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Свой хук | custom hook | «кастом хук» | `useFetch()` |
| Правила хуков | rules of hooks | «правила» | `верхний уровень, use…` |
| Кортеж | tuple | «тапл» | `as const` |
| Память браузера | localStorage | «локал сторадж» | `useLocalStorage` |
| Портал | portal | «портал» | `createPortal` |
| Модальное окно | modal | «модалка» | `.overlay › .modal` |
| Подложка | overlay | «оверлей» | `тёмный фон` |
| Всплытие | event bubbling | «баблинг» | `по дереву React` |
| Ловушка ошибок | Error Boundary | «эррор баундари» | `class Component` |
| Запасной экран | fallback | «фолбэк» | `Отзывы недоступны` |
| Поймать ошибку | componentDidCatch | «дид кэтч» | `запись в журнал` |
| Отложенное значение | debounce | «дебаунс» | `useDebounce` |
| Горячая клавиша | hotkey | «хоткей» | `useKey("/")` |
| Перезагрузить | refetch / reload | «рефетч» | `reload()` |
