# TypeScript #1. Зачем TypeScript и первая настройка — шпаргалка

## Зачем TS (TypeScript)
- JS и типы. Ошибки видны до запуска.
- Опечатки, не тот тип, возможный undefined.
- В браузер уходит обычный JS.

## Тип переменной (annotation)
- `let price: number = 250`.
- `string`, `number`, `boolean`: с маленькой буквы.
- Массивы: `string[]`, `number[]`.

## Вывод типов (inference)
- `let a = 5`: TS сам понял `number`.
- Наведите мышь: увидите тип.
- Пишем тип там, где TS не догадается.

## Функции (functions)
- `(a: number, b: number): number`.
- `badge?: string`: можно не передавать.
- `city = "Бишкек"`: по умолчанию.

## any и unknown (safety)
- `any`: проверка выключена. Избегаем.
- `unknown`: сначала проверь `typeof`.
- `strict: true`: всегда.

## Команды (npm)
- `npm install`: один раз.
- `npm start`: запустить.
- `npm run check`: 0 ошибок типов.

## Исключения и ловушки
1. Типы с маленькой буквы: `string`, не `String`.
2. В строгом режиме параметр без типа это ошибка TS7006.
3. `const city = "Ош"`: тип не string, а ровно `"Ош"`.
4. `let x;` без значения и `JSON.parse(…)` дают `any`.
5. Значение `input.value` всегда `string`.
6. `find` может вернуть `undefined`: нужна проверка.
7. TS проверяет до запуска, но не меняет поведение JS.
8. Ошибка типов не мешает `npm start` запустить код: проверяйте `npm run check`.
9. Типы в `.js`-файле дают синтаксическую ошибку.
10. Читайте ошибку: «Type A is not assignable to type B» значит «положили A туда, где ждут B».

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| TypeScript | TypeScript · TS | «тайпскрипт», «тээс» | `main.ts` |
| Тип | type | «тип» | `number` |
| Аннотация типа | type annotation | «аннотация» | `let a: number` |
| Вывод типов | type inference | «инференс» | `let a = 5` |
| Компилятор | compiler · tsc | «ти-эс-си» | `npm run check` |
| Строгий режим | strict mode | «стрикт» | `"strict": true` |
| Ошибка типов | type error | «тайп эррор» | `TS2322` |
| Любой тип | any | «эни» | `let a: any` |
| Неизвестный тип | unknown | «анноун» | `let u: unknown` |
| Тип массива | array type | «массив чисел» | `number[]` |
| Необязательный параметр | optional parameter | «опциональный» | `badge?: string` |
| Тип результата | return type | «ретёрн тайп» | `(): string` |
| Стирание типов | type erasure | «типы стираются» | `.ts → .js` |
| Конфиг | tsconfig.json | «тээс конфиг» | `compilerOptions` |
