# React #6. Управляемые формы — шпаргалка

## Поле (controlled)
- `value={x}` из состояния.
- `onChange={(e) => setX(e.target.value)}`.
- Очистить: `setX("")`.

## Типы полей (inputs)
- number: `Number(e.target.value)`.
- checkbox: `checked` и `e.target.checked`.
- select и textarea: `value` и `onChange`.

## Отправка (submit)
- `<form onSubmit={handleSubmit}>`.
- `e.preventDefault()` первой строкой.
- Кнопка, которая не отправляет: `type="button"`.

## Объект формы (form state)
- `useState<Form>(empty)`.
- `setForm({ ...form, title })`.
- Сброс: `setForm(empty)`.

## Ошибки (validation)
- `errors` считают из формы, без useState.
- `{errors.title && <p>…</p>}` под полем.
- `disabled={!ok}` или показ после попытки: `submitted`.

## На лету (live)
- Счётчик символов, предпросмотр.
- Всё считается из состояния формы.
- Каждая буква вызывает отрисовку.

## Исключения и ловушки
1. value без onChange: поле не печатается, в консоли предупреждение.
2. e.target.value всегда строка, даже у type="number".
3. У галочки checked, а не value.
4. Без preventDefault страница перезагрузится, состояние пропадёт.
5. Кнопка в form без type отправляет форму.
6. setForm({ title }) стирает остальные поля: нужен spread.
7. onSubmit пишут на form, а не onClick на кнопке: клик срабатывает раньше проверки полей.
8. У select value пишут на самом select, а не selected на option.
9. Ошибки не хранят в useState, а считают из формы.
10. value={undefined} делает поле неуправляемым: начинайте с "".

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Управляемое поле | controlled input | «контролируемый инпут» | `value + onChange` |
| Неуправляемое поле | uncontrolled input | «анконтролд» | `defaultValue` |
| Источник правды | single source of truth | «сорс оф трус» | `состояние` |
| Событие изменения | change event | «онЧейндж» | `onChange` |
| Цель события | event target | «таргет» | `e.target.value` |
| Отправка формы | form submit | «сабмит» | `onSubmit` |
| Действие по умолчанию | default action | «дефолт» | `e.preventDefault()` |
| Проверка полей | validation | «валидация» | `errors` |
| Отмечен | checked | «чекд» | `e.target.checked` |
| Выпадающий список | select | «селект» | `<select value>` |
| Многострочное поле | textarea | «текстэрия» | `<textarea value>` |
| Сброс формы | reset | «ресет» | `setForm(empty)` |
| Тип события | React.FormEvent | «форм ивент» | `handleSubmit(e)` |
| Неактивная кнопка | disabled | «дизейблд» | `disabled={!ok}` |
