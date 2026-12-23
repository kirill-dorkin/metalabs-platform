# TypeScript #2. Объекты: type и interface — шпаргалка

## interface (форма)
- `interface Product { id: number; title: string }`.
- Объект `: Product` проверяется поле за полем.
- В JS исчезает: это только описание.

## Поля (? · readonly)
- `phone?: string` может не быть.
- `readonly id` нельзя менять.
- Необязательное проверяем: `??`, `?.`.

## Вложенные и массивы (nested)
- `category: Category`: тип внутри типа.
- `tags: string[]`, `catalog: Product[]`.
- В `filter` и `map` тип `p` известен сам.

## type (alias)
- `type ProductId = number`.
- `type Category = { … }`: для объектов тоже.
- В практике оба: `type Category`, `interface Product`.

## extends (расширение)
- `interface Admin extends User { role: string }`.
- Admin: все поля User и свои.
- Поменяли User: поменялся и Admin.

## Record (словарь)
- `Record<string, number>`: любые ключи.
- Остатки, оценки, счётчики.
- Изменяем копией: `{ ...stock, uno: 11 }`.

## Исключения и ловушки
1. Все поля без `?` обязательные.
2. Поле с `?` имеет тип `T | undefined`.
3. Лишнее поле в объекте с типом: ошибка TS2353.
4. `readonly` защищает только в TS: в JS поле можно поменять.
5. Массив товаров `Product[]`, не `Product`.
6. В описании типа `:`, не `=`.
7. Интерфейс нельзя вывести в консоль: его нет в JS.
8. Имена типов с большой буквы: `Product`, `User`.
9. `Record<string, number>`: для `r["x"]` TS обещает число, но если ключа нет, придёт undefined.
10. Типы в `types.ts`: `export interface …`, в main.ts `import type { … }`, как import в JS #21.

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Интерфейс | interface | «интерфейс» | `interface Product {}` |
| Псевдоним типа | type alias | «тайп» | `type Id = number` |
| Форма объекта | object shape | «шейп» | `{ id: number }` |
| Свойство | property | «проперти», «поле» | `title: string` |
| Необязательное поле | optional property | «опциональное» | `phone?: string` |
| Только для чтения | readonly | «ридонли» | `readonly id` |
| Вложенный тип | nested type | «вложенный» | `category: Category` |
| Массив объектов | array type | «массив товаров» | `Product[]` |
| Словарь | Record | «рекорд» | `Record<string, number>` |
| Индексная сигнатура | index signature | «индекс» | `{ [k: string]: number }` |
| Расширение | extends | «экстендс» | `Admin extends User` |
| Автодополнение | autocomplete | «подсказки» | `p. → title` |
| Лишнее поле | excess property | «лишнее свойство» | `TS2353` |
| Экспорт типа | export type | «экспорт тайп» | `export interface …` |
