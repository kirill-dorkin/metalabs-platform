# JavaScript #22. Асинхронность: setTimeout, Promise, async/await — шпаргалка

## setTimeout (позже)
- `setTimeout(() => …, 1000)` — через 1 с.
- Код ниже выполняется сразу.
- `clearTimeout(id)` — отменить.

## setInterval (повторять)
- `const id = setInterval(fn, 500)`.
- Каждые 500 мс, пока не остановим.
- `clearInterval(id)`.

## Цикл событий (event loop)
- JS выполняет весь обычный код.
- Готовые таймеры ждут в очереди.
- Стек пуст → берём из очереди.

## Promise (обещание)
- `new Promise((resolve, reject) => …)`.
- `.then(значение => …)`.
- `.catch(ошибка => …)`.

## async / await (ждать)
- `async function f()` — возвращает Promise.
- `await p` — результат Promise.
- await — только внутри async.

## Ошибки и все сразу (try · all)
- `try { await … } catch (e) { e.message }`.
- `finally` — в любом случае.
- `Promise.all([...])` — ждёт самого долгого.

## Исключения и ловушки
1. Асинхронный вывод всегда идёт ПОСЛЕ всего обычного кода.
2. `setTimeout(fn, 0)` — не «сразу», а «после текущего кода».
3. В setTimeout передаём функцию, а не результат вызова.
4. Без `clearInterval` интервал не остановится никогда.
5. `await` вне `async`-функции — SyntaxError.
6. Забыли `await` — в переменной Promise, а не данные.
7. async-функция всегда возвращает Promise, даже `return 5`.
8. Reject без `catch` — Uncaught (in promise).
9. `throw` внутри async = reject.
10. `Promise.all` падает, если упал хотя бы один.

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Асинхронный | asynchronous | «асинхронный», «асинк» | `setTimeout` |
| Задержка | delay | «задержка», «таймаут» | `setTimeout(fn, 1000)` |
| Интервал | interval | «интервал» | `setInterval(fn, 500)` |
| Цикл событий | event loop | «ивент луп» | `стек → очередь` |
| Стек вызовов | call stack | «колл стек» | `что выполняется` |
| Очередь задач | callback queue | «очередь» | `ждут стек` |
| Обещание | Promise | «промис» | `new Promise(…)` |
| Выполнить | resolve | «резолв» | `resolve("Латте")` |
| Отклонить | reject | «реджект» | `reject(new Error())` |
| В ожидании | pending | «пендинг» | `Promise {<pending>}` |
| Асинхронная функция | async function | «асинк функция» | `async function f()` |
| Дождаться | await | «эвейт» | `await wait(1000)` |
| Обработка ошибок | try / catch | «трай кэтч» | `catch (err)` |
| Все сразу | Promise.all | «промис ол» | `Promise.all([…])` |
