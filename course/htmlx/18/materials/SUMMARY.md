# HTML&CSS #18. Шапка сайта на flex — шпаргалка

## Шапка (flex)
- `display: flex` контейнеру: дети в ряд.
- `justify-content: space-between`: место между.
- `align-items: center`: одна линия.

## Один иначе (align-self)
- `align-items` контейнеру: всем.
- `align-self` элементу: одному.
- `flex-end` к низу, `flex-start` к верху.

## Порядок (order)
- У всех `order: 0`.
- Меньше встаёт раньше: `-1` первым.
- HTML не меняется, только экран.

## Логотип (flex-shrink)
- `flex-basis: 240px`: стартовая ширина.
- `flex-shrink: 0`: не сжиматься.
- `width` в ряду flex сжимает.

## Телефон (flex-basis: 100%)
- `flex-wrap: wrap` у шапки: перенос.
- `flex-basis: 100%` у меню: своя строка.
- `order: 1`: меню под кнопкой.

## Исключения и ловушки
1. `display: flex` пишут контейнеру, а не детям.
2. Без `display: flex` не работают `justify-content` и `align-items`.
3. `align-items` выравнивает всех, `align-self` одного.
4. `order` двигает элемент только среди детей своего контейнера.
5. У всех элементов `order: 0`: меньше встаёт раньше.
6. `width` в ряду не спасает от сжатия: нужен `flex-shrink: 0`.
7. `flex-basis: 100%` без `flex-wrap: wrap` на новую строку не переносит.

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Шапка сайта | header | «хэдер» | `логотип, меню, кнопка` |
| Flex-контейнер | flex container | «флекс контейнер» | `display: flex` |
| Место между | space-between | «спейс битвин» | `justify-content` |
| Выравнивание одного | align-self | «элайн селф» | `align-self: flex-end` |
| Порядок | order | «ордер» | `order: 1` |
| Стартовая ширина | flex-basis | «флекс бейсис» | `flex-basis: 200px` |
| Сжатие | flex-shrink | «флекс шринк» | `flex-shrink: 0` |
| Перенос строк | flex-wrap | «флекс рэп» | `flex-wrap: wrap` |
