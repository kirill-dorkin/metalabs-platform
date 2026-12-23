# JavaScript #17. Формы и ввод пользователя — шпаргалка

## Отправка (submit)
- `form.addEventListener("submit", …)`.
- Срабатывает и от кнопки, и от Enter.
- Первая строка: `event.preventDefault()`.

## Текст и числа (value)
- `input.value` всегда строка.
- `.trim()` убирает пробелы по краям.
- Число: `Number(input.value)`.

## Галочки и списки (checked · select · radio)
- `checkbox.checked`: `true` или `false`.
- `select.value`: значение выбранного пункта.
- radio: `querySelector("[name=pay]:checked").value`.

## Проверка (validation)
- Проверки в начале обработчика.
- Ошибка: текст у поля, класс `error`, `return`.
- `startsWith`, `includes`, `length`.

## На лету (live)
- Событие `"input"` на каждую букву.
- Исправили: убрать `error` и текст ошибки.
- `button.disabled = true` выключает кнопку.

## После успеха (reset)
- Показать результат на странице.
- `form.reset()` возвращает поля из HTML.
- Сервер всё равно проверяет заново.

## Исключения и ловушки
1. Без `preventDefault()` страница перезагрузится, данные и лог пропадут.
2. `event.preventDefault` без скобок ничего не отменяет: метод нужно вызвать.
3. Кнопка внутри формы отправляет её, даже если слушать только клик.
4. `value` у `type="number"` строка: `"15" + 1` даёт `"151"`.
5. Пустое поле это `""`, а `Number("")` даёт 0.
6. `"   "` не пустая строка. Сначала `trim()`.
7. У checkbox `value` всегда `"on"`, отмечено ли, смотрим `checked`.
8. Ни один radio не отмечен: `querySelector("[name=pay]:checked")` вернёт `null`.
9. Нашли ошибку: `return`, иначе код пойдёт дальше.
10. `form.reset()` возвращает поля к значениям из HTML: был `value="15"`, в поле снова 15.
11. Проверка в браузере нужна человеку. Сервер обязан проверить ещё раз.

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Форма | form | «форма» | `<form>` |
| Поле ввода | input | «инпут» | `<input>` |
| Отправка формы | submit | «сабмит» | `"submit"` |
| Отменить действие | preventDefault | «превент дефолт» | `event.preventDefault()` |
| Значение поля | value | «вэлью» | `input.value` |
| Отмечено | checked | «чекед» | `box.checked` |
| Выпадающий список | select | «селект» | `<select>` |
| Переключатель | radio button | «радио» | `[name=pay]:checked` |
| Поиск по атрибуту | attribute selector | «селектор атрибута» | `[name=pay]` |
| Обрезать пробелы | trim | «трим» | `" a ".trim()` |
| Проверка ввода | validation | «валидация» | `if (!ok) return` |
| Сообщение об ошибке | error message | «ошибка у поля» | `nameError.textContent` |
| Проверка на лету | live validation | «лайв-валидация» | `"input"` |
| Выключено | disabled | «дизейблд» | `go.disabled = true` |
| Сброс формы | reset | «ресет» | `form.reset()` |
| Поведение по умолчанию | default behavior | «дефолтное поведение» | `перезагрузка` |
