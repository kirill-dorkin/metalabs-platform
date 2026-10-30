# HTML/CSS #13. Формы и финал HTML/CSS — шпаргалка

## Форма (form)
- `` — всё внутри отправится.
- Кнопка — `button type="submit"`.
- Ссылка форму не отправляет.

## Поле (input · name)
- `name` — ключ для сервера.
- Без name значение не уходит.
- `id` — для label.

## Подпись (label)
- `` — связь с полем.
- Клик по подписи — курсор в поле.
- placeholder подпись не заменяет.

## Типы (type)
- email, tel, password, number, date.
- Своя клавиатура и проверка.
- `required`, `minlength` — правила.

## Выбор (select · radio · checkbox)
- select уходит value варианта.
- radio — один name на группу.
- checkbox отмечен — `on`.

## Стили формы (states)
- Поля `width: 100%`, `font: inherit`.
- `:focus` — своя рамка вместо outline.
- `:invalid`, `:hover` — состояния.

## Исключения и ловушки
1. Поле без name не отправляется.
2. label for работает только с id поля, не с name.
3. У radio одной группы — один name и разные value.
4. Из select уходит value, а не текст варианта.
5. Отмеченный checkbox без value отправляет «on».
6. placeholder — пример, а не подпись: он исчезает.
7. Ссылка не отправляет форму — нужна button type="submit".
8. Проверку браузера можно обойти — сервер проверяет сам.
9. outline: none без своей рамки фокуса — плохо для клавиатуры.
10. Поля не наследуют шрифт страницы — `font: inherit`.

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Форма | form | «форма» | `<form>` |
| Поле ввода | input | «инпут» | `<input>` |
| Подпись | label | «лейбл» | `<label for>` |
| Имя поля | name | «нейм» | `name="phone"` |
| Тип поля | type | «тайп» | `type="email"` |
| Подсказка в поле | placeholder | «плейсхолдер» | `Айгуль` |
| Обязательное | required | «реквайред» | `required` |
| Выпадающий список | select | «селект» | `<select>` |
| Вариант | option | «опшн» | `value="laptop"` |
| Многострочное поле | textarea | «текстэриа» | `rows="3"` |
| Переключатель | radio button | «радио» | `name="pay"` |
| Флажок | checkbox | «чекбокс» | `agree=on` |
| Проверка | validation | «валидация» | `email без @` |
| В фокусе | :focus | «фокус» | `input:focus` |
