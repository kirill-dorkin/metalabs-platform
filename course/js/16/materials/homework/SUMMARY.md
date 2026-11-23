# JavaScript #16. События: клики и реакции — шпаргалка

## Слушатель (addEventListener)
- `el.addEventListener("click", fn)`.
- Функция выполняется при КАЖДОМ событии.
- Имя события без «on».

## Функция (callback)
- Передаём без скобок: `fn`, не `fn()`.
- Или стрелочную прямо на месте.
- Код после слушателя выполнится раньше клика.

## Объект события (event)
- `(event) => …` — первый параметр.
- `event.target` — на ком случилось.
- `event.type` — тип, `event.key` — клавиша.

## Много элементов (forEach)
- `list.forEach((b) => b.addEventListener(…))`.
- У списка нет `addEventListener`.
- В обработчике — `event.target`.

## Ввод и мышь (input · keydown · mouseenter)
- `"input"` — на каждую букву, `value` — строка.
- `event.key === "Enter"` — нажали Enter.
- `"mouseenter"` / `"mouseleave"` — мышь зашла / ушла.

## Состояние (state)
- Переменная СНАРУЖИ обработчика помнит значение.
- Внутри — создаётся заново каждый раз.
- Изменили состояние → обновили страницу.

## Исключения и ловушки
1. `addEventListener("click", fn())` — функция выполнится сразу, а не по клику.
2. `"onclick"` — неверное имя. Правильно `"click"`. Ошибки не будет — просто тишина.
3. У списка из `querySelectorAll` нет `addEventListener` — только через `forEach`.
4. `let count = 0` внутри обработчика — сбрасывается при каждом клике.
5. `input.value` — строка: `"5" + 10` → `"510"`.
6. `"change"` срабатывает, когда ушли из поля, `"input"` — на каждую букву.
7. Без `defer` кнопка ещё не найдена → `Cannot read properties of null (reading 'addEventListener')`.
8. Код после `addEventListener` выполняется сразу, обработчик — потом.
9. Повесили слушатель дважды — функция сработает два раза на один клик.

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Событие | event | «ивент» | `"click"` |
| Слушатель события | event listener | «листенер» | `addEventListener` |
| Обработчик | event handler | «хендлер» | `() => { … }` |
| Функция обратного вызова | callback | «колбэк» | `("click", fn)` |
| Объект события | event object | «ивент», «е» | `(event) => …` |
| Цель события | target | «таргет» | `event.target` |
| Тип события | event type | «тип» | `event.type` |
| Клавиша | key | «кей» | `event.key === "Enter"` |
| Значение поля | value | «вэлью» | `input.value` |
| Ввод | input event | «инпут» | `"input"` |
| Нажатие клавиши | keydown | «кейдаун» | `"keydown"` |
| Наведение | mouseenter · hover | «ховер» | `"mouseenter"` |
| Состояние | state | «стейт» | `let count = 0` |
