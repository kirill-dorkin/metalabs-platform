# React #2. Компоненты, props и CSS Modules — шпаргалка

## Props (параметры)
- `<Card title="Латте" price={250} />`.
- Принимаем: `({ title, price }: Props)`.
- Строки в кавычках, остальное в `{}`.

## Тип props (type Props)
- `type Props = { title: string; price: number }`.
- TS проверяет каждое использование.
- Забыли обязательный: ошибка TypeScript.

## По умолчанию (defaults)
- `isHit?: boolean` в типе.
- `isHit = false` в деструктуризации.
- `<Card isHit />` = `isHit={true}`.

## children (содержимое)
- `children: React.ReactNode`.
- Всё между тегами.
- Обёртки: секции, карточки, модалки.

## Колбэк (callback)
- `onAdd: (title: string) => void`.
- `onClick={() => onAdd(title)}`.
- Ребёнок сообщает родителю.

## CSS Modules (styles)
- `Card.module.css` рядом с компонентом.
- `import styles from "./Card.module.css"`.
- `className={styles.card}`.

## Исключения и ловушки
1. `price="250"` это строка. Число: `price={250}`.
2. Props нельзя менять внутри компонента.
3. `onClick={fn()}` вызовет функцию сразу, нужно `() => fn()`.
4. Данные идут только сверху вниз.
5. children нужно явно описать в типе props.
6. Из CSS-модуля классы берём как `styles.имя`.
7. Имя компонента и файла пишут с большой буквы.
8. Атрибут без значения означает `true`.
9. Компонент из файла экспортируют: `export default` или именованный export.
10. Необязательный prop без значения по умолчанию равен `undefined`.

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Свойства компонента | props | «пропсы» | `<Card title="…" />` |
| Родитель | parent component | «родитель» | `App` |
| Дочерний компонент | child component | «дочерний» | `ProductCard` |
| Содержимое | children | «чилдрен» | `<Badge>Хит</Badge>` |
| Тип для отрисовки | React.ReactNode | «реакт нод» | `children: React.ReactNode` |
| Значение по умолчанию | default prop | «дефолт» | `isHit = false` |
| Функция в props | callback prop | «колбэк» | `onAdd={handleAdd}` |
| Обработчик события | event handler | «хэндлер» | `onClick={…}` |
| CSS-модули | CSS Modules | «цэ-эс-эс модули» | `styles.card` |
| Композиция | composition | «композиция» | `<Section>…</Section>` |
| Односторонний поток | one-way data flow | «сверху вниз» | `parent → child` |
| Переиспользование | reusability | «переиспользовать» | `одна карточка на 100 товаров` |
| Дерево компонентов | component tree | «дерево» | `App → Card → Badge` |
| Изолированные стили | scoped styles | «скоуп» | `_card_8u8g7_1` |
