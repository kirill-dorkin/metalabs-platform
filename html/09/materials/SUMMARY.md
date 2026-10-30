# HTML/CSS #9. Flexbox — шпаргалка

## Контейнер (flex container)
- `display: flex` — у родителя.
- Работает только на прямых детей.
- В F12 — значок flex.

## Две оси (axes)
- row: главная →, поперечная ↓.
- column: главная ↓, поперечная →.
- justify — вдоль главной, align — поперёк.

## justify-content (вдоль)
- flex-start, center, flex-end.
- space-between — по краям.
- space-around — поровну вокруг.

## align-items (поперёк)
- stretch — по умолчанию.
- center — по центру.
- Вместе с justify center — идеальный центр.

## Перенос и gap (wrap · gap)
- `flex-wrap: wrap` — на новую строку.
- `gap: 20px` — между элементами.
- gap лучше margin у пунктов.

## Элементы (flex items)
- `flex: 1` — делят поровну.
- `flex: 1 1 200px` — растут от 200px.
- `margin-left: auto` — прижать вправо.

## Исключения и ловушки
1. Без `display: flex` justify-content и align-items не работают.
2. flex действует только на прямых детей, не на внуков.
3. В column оси меняются: по горизонтали теперь align-items.
4. justify-content не двигает элементы, если свободного места нет.
5. По умолчанию flex не переносит, а сжимает — нужен wrap.
6. align-items: stretch растягивает элементы по высоте — отсюда «одинаковые» карточки.
7. gap задают контейнеру, а не элементам.
8. `margin-left: auto` прижимает вправо только внутри flex.
9. Кнопка внизу карточки: карточка — flex-column, кнопке margin-top: auto.
10. `text-align: center` центрирует текст, а не flex-элементы.

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Гибкий контейнер | flex container | «флекс-контейнер» | `display: flex` |
| Гибкий элемент | flex item | «флекс-айтем» | `ребёнок` |
| Главная ось | main axis | «мейн аксис» | `→ в row` |
| Поперечная ось | cross axis | «кросс аксис» | `↓ в row` |
| Выравнивание вдоль | justify-content | «джастифай» | `space-between` |
| Выравнивание поперёк | align-items | «элайн айтемс» | `center` |
| Направление | flex-direction | «дирекшн» | `column` |
| Перенос | flex-wrap | «рап» | `wrap` |
| Промежуток | gap | «гэп» | `gap: 20px` |
| Рост | flex-grow | «гроу» | `1` |
| Сжатие | flex-shrink | «шринк» | `0` |
| Основа | flex-basis | «бэйсис» | `200px` |
| Автоотступ | margin: auto | «марджин авто» | `margin-left: auto` |
| Растянуть | stretch | «стретч» | `по умолчанию` |
