# Tailwind #1. Классы вместо файла стилей — шпаргалка

## Идея (utility classes)
- Один класс, одно свойство CSS.
- Классы пишут в `className` через пробел.
- Правила создаёт Tailwind, только для найденных классов.

## Подключение (setup)
- `npm install tailwindcss @tailwindcss/vite`.
- `plugins: [react(), tailwindcss()]` в vite.config.js.
- `@import "tailwindcss"` в index.css.

## Отступы и размеры (spacing)
- Число × 4px: `p-4` это 16px.
- p внутри, m снаружи; t, b, l, r, x, y это стороны.
- `w-full`, `max-w-md` 448px, `max-w-3xl` 768px.

## Цвет и текст (color, text)
- `bg-rose-700` фон, `text-rose-700` буквы.
- `text-xl` 20px, `text-3xl` 30px, `text-5xl` 48px.
- `font-bold`, `text-center`, `rounded-xl`, `border`, `shadow-md`.

## Ряд и сетка (flex, grid)
- `flex items-center justify-between`.
- `grid grid-cols-2 gap-4`.
- Классы стоят на родителе.

## Состояния (variants)
- `hover:bg-sky-800` под мышкой.
- `focus-visible:outline-2` после клавиши Tab.
- Список повторяется: выносим компонент.

## Исключения и ловушки
1. Число в классе это шаги по 4px, а не пиксели: p-4 это 16px.
2. После подключения заголовки мелкие, у списков нет точек: Tailwind убрал стили браузера.
3. Класс, склеенный из частей (bg-${color}-500), Tailwind не найдёт. Пишите имя целиком.
4. Порядок классов в className не важен. Два класса на одно свойство не ставьте.
5. grid-cols-2 без grid и justify-between без flex ничего не меняют.
6. Между hover: и классом нет пробела.
7. На телефоне hover: не работает: важное не прячьте за наведением.
8. tailwind.config.js и @tailwind base это версия 3. В версии 4 их не нужно.
9. В React пишут className, в обычном HTML class.

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Tailwind | Tailwind CSS | «тейлвинд» | `tailwindcss` |
| Класс с одной задачей | utility class | «ютилити класс» | `mt-6` |
| Плагин | plugin | «плагин» | `tailwindcss()` |
| Шаг отступов | spacing | «спейсинг» | `--spacing: 0.25rem` |
| Оттенок | shade | «шейд» | `rose-50 … rose-950` |
| Приставка | variant | «вариант» | `hover:` |
| Точное значение | arbitrary value | «арбитрари вэлью» | `p-[18px]` |
| Контур | outline | «аутлайн» | `focus-visible:outline-2` |
