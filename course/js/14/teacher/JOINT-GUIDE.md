# JavaScript #14 · Сценарий совместной практики «Ревизия витрины» (25 мин)

Страница уже свёрстана (index.html + style.css) — ребята пишут только script.js.
VS Code слева, браузер с консолью (F12 → Console) справа. После каждого шага: **Ctrl+S → F5 → сверить с «Проверкой»**.
Решение — `teacher/joint-solution.js`.

| Шаг | Что | Повторяем / новое | Мин |
|---|---|---|---|
| 1 | Заголовок | НОВОЕ: querySelector, textContent | 3 |
| 2 | Счётчик корзины | урок 2: typeof — со страницы строки | 2 |
| 3 | Первая цена | НОВОЕ: селектор «внутри» | 2 |
| 4 | Сколько товаров | НОВОЕ: querySelectorAll, length | 3 |
| 5 | Названия | урок 11: forEach | 3 |
| 6 | Сумма цен | урок 3: let, += и Number | 4 |
| 7 | Со скидкой | НОВОЕ: два класса `.card.sale` | 3 |
| 8 | Чего нет | урок 4: if + null | 4 |
| + | Самый дорогой | урок 13: spread, Math.max | бонус |

## Перед стартом (1 мин)
Откройте index.html и покажите в F12 → Elements дерево страницы: «вот DOM, который мы рисовали на слайде».

## 1 · Заголовок
Пишем `document.querySelector("h1")`. Сначала выведите сам элемент: `console.log(title)` — Chrome покажет HTML. Потом `.textContent`.

## 2 · Счётчик
**Вопрос группе:** «0 — это число?» → `typeof` скажет string. Мостик к уроку 2: всё со страницы — строки.

## 4 · Сколько товаров
Сначала пусть попробуют `querySelector(".card")` и `.length` → undefined. «Почему?» → нашли один элемент, а не список.

## 6 · Сумма цен
**Покажите ошибку специально:** без `Number()` → `"0180250220120"`. Потом исправьте.

## 8 · Чего нет
Сначала напишите `document.querySelector(".discount").textContent` — получите TypeError. Прочитайте текст ошибки вслух. Затем проверка `if (discount === null)`.

## Бонус
`[...prices]` — тот самый spread из урока 13: превращаем NodeList в массив, чтобы был `map`.

---

## Частые ошибки

| Ошибка | Что увидят |
|---|---|
| `querySelector("card")` — без точки | null |
| `querySelector("#price")` — решётка вместо точки | null |
| `prices.textContent` — у списка | undefined |
| `prices.map(...)` | TypeError: prices.map is not a function |
| `sum += p.textContent` | склейка строк |
| удалили `defer` в index.html | null и TypeError на первом же шаге |
