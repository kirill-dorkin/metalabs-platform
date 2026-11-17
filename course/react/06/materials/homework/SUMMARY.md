# React #6. Управляемые формы — шпаргалка

## Поле (controlled)
- `value={x}` из состояния.
- `onChange={(e) => setX(e.target.value)}`.
- Очистить — `setX("")`.

## Типы полей (inputs)
- number → `Number(e.target.value)`.
- checkbox → `checked`, `e.target.checked`.
- select, textarea — как input.

## Отправка (submit)
- `<form onSubmit={handleSubmit}>`.
- `e.preventDefault()` первой строкой.
- Кнопка-не-отправка: `type="button"`.

## Объект формы (form state)
- `useState<FormState>(emptyForm)`.
- `setForm({ ...form, title })`.
- Сброс — `setForm(emptyForm)`.

## Ошибки (validation)
- Вычисление, не состояние.
- `disabled` пока есть ошибки.
- Или показ после попытки — `submitted`.

## На лету (live)
- Счётчик символов, предпросмотр.
- Всё из состояния формы.
- Каждая буква — рендер.

## Исключения и ловушки
1. value без onChange — поле не печатается (warning).
2. e.target.value — всегда строка, даже у number.
3. У чекбокса — checked, не value.
4. Без preventDefault страница перезагрузится — состояние пропадёт.
5. Кнопка в form без type — это submit.
6. setForm({ title }) стирает остальные поля — нужен spread.
7. onSubmit — на form, не onClick на кнопке (иначе Enter не работает).
8. select: value на select, не selected на option.
9. Ошибки не храните в useState — вычисляйте.
10. value={undefined} делает поле неуправляемым — начинайте с "".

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
| Сброс формы | reset | «ресет» | `setForm(emptyForm)` |
| Тип события | React.FormEvent | «форм ивент» | `handleSubmit(e)` |
| Неактивная кнопка | disabled | «дизейблд» | `disabled={!!error}` |
