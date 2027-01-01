# TypeScript #4. Функции, колбэки и дженерики — шпаргалка

## Тип функции (function type)
- `(price: number) => string`.
- `void`: ничего не возвращает.
- Тип параметра колбэка выводится сам.

## Колбэки (callbacks)
- `test: (p: Product) => boolean`.
- Функция сама вызывает `test(p)`.
- Не тот результат: ошибка.

## Дженерики (<T>)
- `function first<T>(items: T[]): T | undefined`.
- T подставляется при вызове.
- any теряет тип, T сохраняет.

## Ограничения (extends · keyof)
- `T extends { id: number }`: у T есть id.
- `key: keyof T`: только имена полей.
- Массив сложного типа со скобками: `(string | number)[]`.

## Служебные типы (utility types)
- `Partial<T>`: все поля с ?.
- `Pick<T, "a">`: только a.
- `Omit<T, "id">`: без id.

## Готовые дженерики (built-in)
- `Array<T>` то же, что `T[]`.
- `Promise<T>` у async-функций.
- `Record<K, V>`: словарь.

## Исключения и ловушки
1. `<T>` объявляют до круглых скобок: `first<T>(…)`.
2. Без `extends` у T нельзя брать поля.
3. any теряет тип, дженерик сохраняет.
4. Колбэк в filter должен вернуть boolean.
5. `keyof T` пропускает только имена полей: опечатку в имени видно сразу.
6. Omit не проверяет имя ключа: `Omit<Product, "ID">` оставит id.
7. `Partial<T>` делает необязательными ВСЕ поля.
8. Тип функции пишут через `=>`, а не `:` перед результатом.
9. async-функция всегда возвращает `Promise<…>`.
10. Дженерик выводится сам: `first<number>([1])` писать не нужно.

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Тип функции | function type | «тип функции» | `(p: number) => string` |
| Без результата | void | «войд» | `(): void` |
| Колбэк | callback | «колбэк» | `test: (p) => boolean` |
| Дженерик | generic | «дженерик» | `first<T>` |
| Параметр-тип | type parameter | «тип-параметр», «T» | `<T>` |
| Ограничение | constraint | «констрейнт» | `T extends { id: number }` |
| Ключи типа | keyof | «кейоф» | `keyof Product` |
| Частичный | Partial | «паршл» | `Partial<Product>` |
| Выбрать поля | Pick | «пик» | `Pick<Product, "title">` |
| Без полей | Omit | «омит» | `Omit<Product, "id">` |
| Обязательные | Required | «риквайред» | `Required<User>` |
| Обещание | Promise<T> | «промис оф ти» | `Promise<Product[]>` |
| Служебные типы | utility types | «ютилити тайпс» | `Partial · Pick · Omit` |
| Вывод аргумента типа | type inference | «выводится» | `first([1]) → number` |
