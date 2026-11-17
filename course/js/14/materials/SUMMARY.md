# JavaScript #14. DOM: поиск элементов — шпаргалка

## DOM (Document Object Model)
- Браузер строит из HTML дерево объектов.
- Каждый тег — элемент-объект со свойствами.
- `document` — вход в дерево.

## Найти один (querySelector)
- `document.querySelector("селектор")`.
- Возвращает ПЕРВЫЙ подходящий элемент.
- Не нашёл — `null`.

## Найти все (querySelectorAll)
- Возвращает `NodeList` — список.
- Есть `length`, `[0]`, `forEach`.
- Нет `map` / `filter` → `[...list]`.

## Селекторы (CSS selectors)
- `"h1"` — тег, `".card"` — класс, `"#count"` — id.
- `".card .price"` — внутри (пробел).
- `".card.sale"` — два класса у одного элемента.

## Читаем (properties)
- `el.textContent` — текст внутри.
- `el.className`, `el.id`, `el.tagName`.
- Текст со страницы — строка → `Number()`.

## Подключение (defer)
- `<script src="script.js" defer>` — ждать HTML.
- Без defer в head — `null`.
- Или скрипт в конце body.

## Исключения и ловушки
1. `querySelector("card")` — ищет тег `<card>`. Класс — с точкой: `".card"`.
2. `#` — для id, `.` — для класса. Перепутали — `null`.
3. `null` — не ошибка. Ошибка — когда читаем свойство у `null`.
4. Текст ошибки «Cannot read properties of null» → проверьте селектор и `defer`.
5. `querySelector` возвращает только первый элемент, даже если подходят десять.
6. `querySelectorAll` без совпадений → пустой список (`length` 0), а не `null`.
7. У NodeList нет `textContent` — читаем у каждого элемента через `forEach`.
8. У NodeList нет `map` и `filter`: `[...list].map(...)`.
9. `textContent` всегда строка: `"180" + "250"` → `"180250"`.
10. `tagName` пишется заглавными: `"ARTICLE"`, а не `"article"`.

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Объектная модель документа | DOM | «дом» | `document` |
| Элемент | element | «элемент», «нода» | `<h1>` |
| Узел | node | «нода» | `document.body` |
| Селектор | selector | «селектор» | `".card .price"` |
| Найти один | querySelector | «квери селектор» | `qs("h1")` |
| Найти все | querySelectorAll | «квери селектор олл» | `qsa(".card")` |
| Список узлов | NodeList | «нод лист» | `cards.length` |
| Похож на массив | array-like | «псевдомассив» | `[...cards]` |
| Текстовое содержимое | textContent | «текст контент» | `el.textContent` |
| Родитель · ребёнок | parent · child | «родитель», «дочерний» | `el.children` |
| Ничего не найдено | null | «нал» | `qs(".nope")` |
| Ошибка типа | TypeError | «тайп эррор» | `null.textContent` |
| Отложенный скрипт | defer | «дефер» | `<script defer>` |
| Дерево документа | DOM tree | «дерево» | `html → body → h1` |
