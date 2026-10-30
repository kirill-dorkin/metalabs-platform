# React #14 · Сценарий совместной практики «Кофейня: хуки, модалка, ошибки» (35 мин)

**До старта:** `npm install` → `npm run dev`. Решение — `teacher/joint-solution/` (hooks/, Modal.tsx, ErrorBoundary.tsx, App.tsx).

| Шаг | Что | Новое | Мин |
|---|---|---|---|
| 1 | useToggle | первый свой хук, as const | 4 |
| 2 | useLocalStorage | generic-хук | 5 |
| 3 | useFetch | загрузка в хуке | 6 |
| 4 | Два вызова | своё состояние у каждого | 2 |
| 5 | Модалка | createPortal | 6 |
| 6 | Escape | keydown + useCallback | 4 |
| 7 | Ловушка | class ErrorBoundary | 5 |
| 8 | Сломать | throw в рендере | 3 |

## Подсказки
- **1.** Уберите `as const` и наведите на `showInfo` — тип стал `boolean | (() => void)`. Верните.
- **4.** Спросите: «если в Menu нажать обновить — обновится ли Promo?» Нет: состояния разные.
- **5.** Откройте Elements: модалка в конце `<body>`. А в React DevTools — внутри App.
- **8.** В консоли появится красная ошибка React и наша строка «Поймали: …». Меню при этом работает — это и есть цель.

## Частые ошибки
| Ошибка | Что увидят |
|---|---|
| хук без `use` в имени | ESLint: React Hook "useState" is called in function… |
| нет `as const` | TS-ошибки при вызове toggle() |
| нет stopPropagation | окно закрывается от клика внутри |
| throw в onClick | ловушка не срабатывает, ошибка в консоли |
