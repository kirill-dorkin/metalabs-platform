# TypeScript #6. TypeScript в браузере: DOM и fetch — шпаргалка

## Элементы (DOM)
- `querySelector<HTMLInputElement>("#q")`.
- По id без подсказки тип `Element`.
- Результат `T | null`: проверить.

## Проверка null (nullable)
- `if (!el) throw new Error(…)`.
- Дальше тип без null: помощник `$<T>`.
- `!` выключает проверку: ошибка уйдёт в браузер.

## События (events)
- `(e: SubmitEvent) => e.preventDefault()`.
- Клик `MouseEvent`, выбор в списке `Event`.
- Вместо `e.target` берём найденный элемент.

## fetch (Promise<T>)
- `async function loadProducts(): Promise<Product[]>`.
- `res.ok` ложь: `throw new Error`.
- `res.json()` это `any`: тип на слово.

## Type guard (value is T)
- `function isProduct(v: unknown): v is Product`.
- `raw.filter(isProduct)`: только целые.
- Данные с сервера проверяем.

## Проект (Vite)
- `npm run dev`: страница.
- `npm run check`: пустой вывод, ошибок нет.
- types.ts · api.ts · render.ts · main.ts.

## Исключения и ловушки
1. querySelector всегда может вернуть null.
2. По `#id` тип общий, Element: подсказываем в угловых скобках.
3. `input.value` это строка, даже у type="number".
4. `e.target` это EventTarget, а не конкретный элемент.
5. `as` и `!` выключают проверку: пишем их редко.
6. `res.json()` возвращает any: тип верит на слово.
7. Тип не проверяет данные во время работы: нужна функция-страж.
8. Vite не показывает ошибки типов: запускайте `npm run check`.
9. Файлы из `public/` доступны по `/имя.json`.
10. Скрипт в index.html: `type="module" src="/src/main.ts"`.

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Элемент | Element | «элемент» | `querySelector(…)` |
| HTML-элемент | HTMLElement | «эйч-ти-эм-эль элемент» | `div, p, section` |
| Поле ввода | HTMLInputElement | «инпут» | `<input>` |
| Форма | HTMLFormElement | «форм» | `<form>` |
| Событие мыши | MouseEvent | «маус ивент» | `"click"` |
| Событие отправки | SubmitEvent | «сабмит ивент» | `"submit"` |
| Может быть null | nullable | «наллабл» | `Element | null` |
| Утверждение типа | type assertion · as | «ас», «каст» | `value as Partial<Product>` |
| Не null | non-null assertion | «восклицательный знак» | `el!` |
| Предикат типа | type predicate | «тайп гард» | `value is Product` |
| Обещание | Promise<T> | «промис» | `Promise<Product[]>` |
| Импорт типа | import type | «импорт тайп» | `import type { Product }` |
| Сервер разработки | dev server · Vite | «вит» | `npm run dev` |
| Проверка данных | runtime validation | «валидация» | `raw.filter(isProduct)` |
