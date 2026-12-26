# HTML&CSS #8. Display — шпаргалка

## block (блочный)
- С новой строки, во всю ширину.
- width, height, margin, padding работают.
- h1, h2, p, div, ul, li, section.

## inline (строчный)
- В строке, как слово, ширина по содержимому.
- width и height не работают (кроме img).
- a, span, strong, em, img.

## inline-block (кнопка и бейдж)
- В строке, как слово.
- width, padding и margin работают.
- Кнопка из ссылки, бейдж «−10%».

## Меню (из списка)
- ul: `list-style: none; padding-left: 0`.
- li: `display: inline-block`.
- a: `text-decoration: none`.

## Скрыть (none · hidden)
- `display: none`: нет ни элемента, ни места.
- `visibility: hidden`: место осталось.
- Скрытое видно в F12: не для секретов.

## flex (знакомство)
- `display: flex` пишут родителю.
- Его дети встают в ряд.
- Оси и выравнивание: урок 9.

## Исключения и ловушки
1. Тег выбираем по смыслу, поведение меняем через display.
2. У строчных a и span width и height не работают.
3. padding сверху и снизу у строчного налезает на соседние строки.
4. inline-block стоит в строке, а width и padding у него работают.
5. img строчный, поэтому под картинкой бывает щель. Лечится display: block.
6. display: none убирает и элемент, и место. visibility: hidden прячет элемент, а место оставляет.
7. Точки и отступ убирают у ul (list-style: none, padding-left: 0), а не у li.
8. Между пунктами inline-block остаётся зазор шириной в пробел.
9. flex пишут родителю, а не детям.
10. Скрытое через CSS видно в F12: секреты так не прячут.
11. Не берите div вместо span ради блока: поменяйте display.

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Способ отображения | display | «дисплей» | `display: block` |
| Блочный элемент | block | «блочный» | `<div>` |
| Строчный элемент | inline | «инлайн» | `<span>` |
| Строчно-блочный | inline-block | «инлайн-блок» | `.button` |
| Скрыть | display: none | «дисплей нон» | `.hidden` |
| Видимость | visibility | «визибилити» | `hidden` |
| Поток документа | normal flow | «поток» | `сверху вниз` |
| Строка | line box | «строка» | `inline в ряд` |
| Маркер списка | list-style | «лист-стайл» | `none` |
| Флекс-контейнер | flex container | «флекс» | `display: flex` |
| Флекс-элемент | flex item | «элемент флекса» | `ребёнок` |
| Бейдж | badge | «бейдж» | `.badge` |
| Таблетка | pill | «пилюля» | `radius 999px` |
| Значение по умолчанию | default value | «по умолчанию» | `a → inline` |
