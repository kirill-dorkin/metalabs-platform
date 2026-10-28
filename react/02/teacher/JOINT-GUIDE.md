# React #2 · Сценарий совместной практики «Карточки меню» (30 мин)

**До старта:** `npm install` → `npm run dev`. Создаём папку `src/components/`. Решение — `teacher/joint-solution/`.

| Шаг | Что | Новое | Мин |
|---|---|---|---|
| 1 | Шапка | props + свой файл | 4 |
| 2 | Карточка | тип props, три вызова | 5 |
| 3 | Значок | children | 3 |
| 4 | Хит | необязательный prop | 3 |
| 5 | Стили | CSS Modules | 5 |
| 6 | Раздел | обёртка с children | 3 |
| 7 | Выбрать | функция в props | 5 |
| 8 | Подвал | значение по умолчанию | 2 |

## Подсказки
- **2.** **Покажите ошибку специально:** `price="250"` — TS подчеркнёт: string не подходит к number.
- **2.** Уберите `price` у одной карточки — TS: Property 'price' is missing.
- **5.** DevTools → Elements: класс `_card_xxxx`. Объясните, зачем уникальные имена.
- **7.** `onClick={onSelect(title)}` — в консоли сразу три «Выбран:» при загрузке. Почему?
- Нарисуйте на доске дерево: App → Header, Section → ProductCard ×3 → Badge. Стрелки props — вниз, колбэк — вверх.

## Частые ошибки
| Ошибка | Что увидят |
|---|---|
| нет `export default` в компоненте | does not provide an export named 'default' |
| импорт `./components/header` (регистр) | Failed to resolve import |
| `className="card"` при CSS Modules | стили не применились |
| `onClick={fn()}` | вызов при загрузке |
