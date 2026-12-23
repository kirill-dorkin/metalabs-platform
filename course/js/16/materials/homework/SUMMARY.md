# JavaScript #16. События: клики и реакции — шпаргалка

## Слушатель (addEventListener)
- `el.addEventListener("click", fn)`.
- Функция выполняется при каждом событии.
- Имя события без «on».

## Функция (callback)
- Передаём без скобок: `fn`, не `fn()`.
- Или стрелочную прямо на месте.
- Код после слушателя выполнится раньше клика.

## Объект события (event)
- `function buy(event)`: первый параметр.
- `event.target`: элемент, по которому кликнули.
- `event.type`: тип, `event.key`: клавиша.

## Много кнопок (forEach)
- `list.forEach((b) => b.addEventListener(…))`.
- У списка нет `addEventListener`.
- Какую нажали, видно в `event.target`.

## Счётчик (state)
- Переменная снаружи обработчика помнит число.
- Внутри она создаётся заново на каждый клик.
- Поменяли число, обновили `textContent`.

## Ввод и мышь (input · keydown · mouseenter)
- `"input"` на каждую букву, `value` это строка.
- `event.key === "Enter"`: нажали Enter.
- `"mouseenter"` и `"mouseleave"`: мышь зашла и ушла.

## Исключения и ловушки
1. `addEventListener("click", fn())`: функция выполнится сразу, а не по клику.
2. `"onclick"` неверное имя, правильно `"click"`. Ошибки не будет, просто тишина.
3. У списка из `querySelectorAll` нет `addEventListener`, только через `forEach`.
4. `let count = 0` внутри обработчика сбрасывается при каждом клике.
5. `input.value` это строка: `"5" + 10` даёт `"510"`.
6. `"change"` срабатывает, когда ушли из поля, `"input"` на каждую букву.
7. Без `defer` кнопка ещё не найдена: `Cannot read properties of null (reading 'addEventListener')`.
8. Код после `addEventListener` выполняется сразу, обработчик потом.
9. Повесили слушателя дважды: функция сработает два раза на один клик.

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Событие | event | «ивент» | `"click"` |
| Слушатель события | event listener | «листенер» | `addEventListener` |
| Обработчик | event handler | «хендлер» | `() => { … }` |
| Функция обратного вызова | callback | «колбэк» | `("click", fn)` |
| Объект события | event object | «ивент», «е» | `(event) => …` |
| Цель события | target | «таргет» | `event.target` |
| Список элементов | NodeList | «нод-лист» | `querySelectorAll(".buy")` |
| Тип события | event type | «тип» | `event.type` |
| Клавиша | key | «кей» | `event.key === "Enter"` |
| Значение поля | value | «вэлью» | `input.value` |
| Ввод | input event | «инпут» | `"input"` |
| Нажатие клавиши | keydown | «кейдаун» | `"keydown"` |
| Наведение | mouseenter · hover | «ховер» | `"mouseenter"` |
| Состояние | state | «стейт» | `let count = 0` |
