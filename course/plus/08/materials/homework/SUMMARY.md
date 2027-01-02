# Tailwind #2. Адаптив, тёмная тема и свои цвета — шпаргалка

## Ширина экрана (breakpoints)
- Без приставки: телефон и всё остальное.
- `sm:` от 640px, `md:` от 768px, `lg:` от 1024px.
- `grid gap-4 md:grid-cols-2 lg:grid-cols-3`.

## Тёмная тема (dark mode)
- `bg-white dark:bg-slate-900 dark:text-white`.
- Без настройки слушает систему.
- Для своей кнопки: `@custom-variant dark (&:where(.dark, .dark *));`.

## Кнопка «День / ночь» (toggle)
- `document.documentElement.classList.toggle("dark")`.
- По состоянию: `classList.toggle("dark", night)` в useEffect.
- Выбор хранит localStorage.

## Свои цвета и шрифт (@theme)
- `--color-brand: #6b2d8f` даёт bg-brand, text-brand.
- `--font-display: Impact, sans-serif` даёт font-display.
- Имя без `--color-` класса не создаст.

## Карточка и кнопка (group, disabled)
- `group` на карточке, `group-hover:` внутри.
- `disabled:opacity-50` пока кнопка выключена.
- На телефоне group-hover не работает.

## Общая кнопка (variant)
- Общие классы в компоненте.
- Виды в объекте, имена классов целиком.
- `<Button variant="quiet">`.

## Исключения и ловушки
1. sm: это не «на телефоне», а от 640px и шире. Вид для телефона пишут без приставки.
2. Приставка относится к одному классу: sm:flex sm:gap-4, а не sm:flex gap-4.
3. dark: без @custom-variant слушает систему, класс dark от вашей кнопки не заметит.
4. Сменили ночью фон, смените и цвет текста.
5. Свой цвет начинается с --color-, шрифт с --font-.
6. group-hover: без group на родителе не работает.
7. group-hover: и hover: на телефоне не работают.
8. Не склеивайте имя класса: bg-${variant} Tailwind не найдёт.

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Граница ширины | breakpoint | «брейкпоинт» | `md: от 768px` |
| Сначала телефон | mobile first | «мобайл фёрст» | `grid md:grid-cols-2` |
| Тёмная тема | dark mode | «дарк мод» | `dark:bg-slate-900` |
| Своя приставка | custom variant | «кастом вариант» | `@custom-variant dark` |
| Тема | theme | «сим» | `@theme { … }` |
| Группа | group | «груп» | `group-hover:underline` |
| Выключена | disabled | «дизэйблд» | `disabled:opacity-50` |
| Вид | variant | «вариант» | `variant="quiet"` |
