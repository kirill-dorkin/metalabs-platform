# JavaScript #15. DOM: изменение страницы — шпаргалка

## Текст (textContent)
- `el.textContent = "…"` заменяет текст.
- Теги в строке показываются как текст.
- Подходит для любого ввода пользователя.

## HTML (innerHTML)
- `el.innerHTML = "<b>…</b>"` вставляет разметку.
- Строка разбирается как HTML.
- Только свой текст, иначе XSS.

## Классы (classList)
- `add` добавляет, `remove` убирает.
- `toggle` переключает, `contains` проверяет.
- `className =` заменяет ВСЕ классы.

## Стили (style)
- `el.style.color = "tomato"`.
- camelCase: `backgroundColor`, `fontSize`.
- Значение строкой с единицами: `"40px"`.

## Атрибуты (attributes)
- `img.src`, `img.alt`, `link.href`.
- `btn.disabled = true`, `box.hidden = true`.
- `getAttribute("href")` читает, как в HTML, `setAttribute(имя, значение)` записывает.

## Данные в HTML (dataset)
- `data-price="180"` → `card.dataset.price`.
- `data-old-price` → `dataset.oldPrice`.
- Приходит строка: нужен `Number()`.

## Исключения и ловушки
1. `style.fontSize = 40` не работает, нужно `"40px"`.
2. `style.background-color` даёт синтаксическую ошибку. Пишем `backgroundColor`.
3. `className = "hit"` стирает все остальные классы.
4. `classList.toggle` возвращает `true`, если класс ПОЯВИЛСЯ, и `false`, если исчез.
5. `style.color` читает только встроенный стиль, а не цвет из CSS-файла.
6. У NodeList нет `textContent` и `classList`: меняем каждый через `forEach`.
7. `dataset` всегда отдаёт строку: `"180" + 20` → `"18020"`.
8. `card.querySelector(".price")` ищет только внутри карточки.
9. Текст от пользователя выводят только через `textContent`, не `innerHTML`.
10. Изменения в DOM не сохраняются в файле: после F5 страница снова исходная.

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Изменение DOM | DOM manipulation | «манипуляция с домом» | `el.textContent = "…"` |
| Текст элемента | textContent | «текст контент» | `h1.textContent` |
| HTML внутри | innerHTML | «иннер эйчтиэмэль» | `box.innerHTML` |
| Список классов | classList | «класс лист» | `card.classList` |
| Добавить · убрать | add · remove | «эдд», «ремув» | `classList.add("hit")` |
| Переключить | toggle | «тогл» | `classList.toggle("sold")` |
| Встроенный стиль | inline style | «инлайн-стиль» | `el.style.color` |
| Верблюжий регистр | camelCase | «кэмел кейс» | `backgroundColor` |
| Атрибут | attribute | «атрибут» | `img.src` |
| Data-атрибуты | dataset | «датасет» | `card.dataset.price` |
| Выключенный | disabled | «дизейблд» | `btn.disabled = true` |
| Скрытый | hidden | «хидден» | `box.hidden = true` |
| Межсайтовый скриптинг | XSS | «икс-эс-эс» | `innerHTML = userText` |
| Разделение ответственности | separation of concerns | «каждому своё» | `CSS + classList` |
