# JavaScript #14. DOM: поиск элементов — шпаргалка

## DOM (Document Object Model)
- Браузер строит из HTML дерево объектов.
- Каждый тег стал элементом со свойствами.
- `document`: вход в дерево.

## Найти один (querySelector)
- `document.querySelector("селектор")`.
- Отдаёт первый подходящий элемент.
- `el.textContent`: текст внутри.

## Не нашлось (null)
- Нет элемента: `querySelector` вернул `null`.
- Ошибка на строке, где читают свойство у `null`.
- Сначала `if (el === null)`, потом читаем.

## Найти все (querySelectorAll)
- Отдаёт `NodeList`, список элементов.
- Есть `length`, `[0]`, `forEach`.
- Нет `map` и `filter`: `[...list]`.

## Числа со страницы (Number)
- Текст со страницы строка: `Number(el.textContent)`.
- Среднее: `Math.round(sum / list.length)`.
- Минимум: `Math.min(...numbers)`.

## Подключение (defer)
- `<script src="script.js" defer>`: ждать HTML.
- Без defer в head поиск даёт `null`.
- Или скрипт в конце body.

## Исключения и ловушки
1. `querySelector("card")` ищет тег `<card>`. Класс пишут с точкой: `".card"`.
2. Решётка `#` для id, точка для класса. Перепутали: `null`.
3. `null` сам не ошибка. Ошибка, когда у `null` читают свойство.
4. Текст ошибки «Cannot read properties of null»: проверьте селектор и `defer`.
5. `querySelector` возвращает только первый элемент, даже если подходят десять.
6. `querySelectorAll` без совпадений даёт пустой список (`length` 0), а не `null`.
7. У NodeList нет `textContent`: читаем у каждого элемента через `forEach`.
8. У NodeList нет `map` и `filter`: `[...list].map(...)`.
9. `textContent` всегда строка: `"180" + "250"` даёт `"180250"`.
10. `Number("180 сом")` даёт `NaN`: в тексте цены должны быть только цифры.

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Объектная модель документа | DOM | «дом» | `document` |
| Элемент | element | «элемент», «нода» | `<h1>` |
| Узел | node | «нода» | `document.body` |
| Селектор | selector | «селектор» | `".card .price"` |
| Найти один | querySelector | «квери селектор» | `document.querySelector("h1")` |
| Найти все | querySelectorAll | «квери селектор олл» | `document.querySelectorAll(".card")` |
| Список узлов | NodeList | «нод лист» | `cards.length` |
| Похож на массив | array-like | «псевдомассив» | `[...cards]` |
| Текстовое содержимое | textContent | «текст контент» | `el.textContent` |
| Родитель · ребёнок | parent · child | «родитель», «дочерний» | `main → .card` |
| Ничего не найдено | null | «нал» | `document.querySelector(".nope")` |
| Ошибка типа | TypeError | «тайп эррор» | `null.textContent` |
| Среднее | average | «эверидж» | `Math.round(sum / prices.length)` |
| Отложенный скрипт | defer | «дефер» | `<script defer>` |
| Дерево документа | DOM tree | «дерево» | `html → body → h1` |
