# TypeScript #6. TypeScript в браузере: DOM и fetch — шпаргалка

## Элементы (DOM)
- `querySelector<HTMLInputElement>("#q")`.
- По тегу тип выводится сам.
- Результат — `T | null`.

## Проверка null (nullable)
- `if (!el) throw new Error(…)`.
- Дальше тип без null.
- `!` — только если уверены на 100%.

## События (events)
- `(e: SubmitEvent) => e.preventDefault()`.
- click — MouseEvent, тип выводится.
- `e.target` — уточнять через `as`.

## fetch (Promise<T>)
- `async function load(): Promise<Product[]>`.
- `res.ok` → иначе throw.
- `res.json()` — any: указываем тип.

## Type guard (value is T)
- `function isProduct(v: unknown): v is Product`.
- `raw.filter(isProduct)` — только целые.
- Данные с сервера — проверяем.

## Проект (Vite)
- `npm run dev` — разработка.
- `npm run check` — типы.
- types.ts · api.ts · render.ts · main.ts.

## Исключения и ловушки
1. querySelector всегда может вернуть null.
2. По `#id` тип — общий Element: нужен дженерик.
3. `input.value` — строка, даже у type="number".
4. `e.target` — EventTarget, не конкретный элемент.
5. `as` и `!` выключают проверку — используйте редко.
6. `res.json()` возвращает any — тип «верит на слово».
7. Тип не проверяет данные во время работы — нужен type guard.
8. Vite не показывает ошибки типов — запускайте `npm run check`.
9. Файлы из `public/` доступны по `/имя.json`.
10. Скрипт в index.html — `type="module" src="/src/main.ts"`.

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
| Утверждение типа | type assertion · as | «ас», «каст» | `e.target as HTMLInputElement` |
| Не null | non-null assertion | «восклицательный знак» | `el!` |
| Предикат типа | type predicate | «тайп гард» | `value is Product` |
| Обещание | Promise<T> | «промис» | `Promise<Product[]>` |
| Импорт типа | import type | «импорт тайп» | `import type { Product }` |
| Сервер разработки | dev server · Vite | «вит» | `npm run dev` |
| Проверка данных | runtime validation | «валидация» | `raw.filter(isProduct)` |
