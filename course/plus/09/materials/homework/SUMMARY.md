# Next.js #1. Страницы из папок — шпаргалка

## Сборка на сервере (SSR)
- Vite присылает пустую страницу и JavaScript.
- Next.js присылает HTML, где текст уже есть.
- Нужно сайтам, которые ищут и которыми делятся.

## Папки и адреса (routes)
- `app/rules/page.tsx` это адрес `/rules`.
- Файл страницы всегда `page.tsx`, с `export default`.
- Другие файлы в `app` адреса не получают.

## Рамка и ссылки (layout)
- `app/layout.tsx`: html, body, шапка и `{children}`.
- `<Link href="/rules">` из `next/link`.
- Рамка раздела: `app/memes/layout.tsx`.

## Параметр адреса (params)
- Папка `app/memes/[id]`.
- `type Props = { params: Promise<{ id: string }> }`.
- `const { id } = await params`, это строка.

## 404 и вкладка (metadata)
- `if (!meme) notFound()`: код 404.
- Текст страницы 404 в `app/not-found.tsx`.
- `export const metadata` или `generateMetadata`.

## Команды (npm)
- `npm run dev`: разработка, localhost:3000.
- `npm run build`: собрать и проверить типы.
- `npm start`: запустить собранный сайт.

## Исключения и ловушки
1. Страницей становится только `page.tsx`. Rules.tsx или index.tsx дадут 404.
2. Папка без `page.tsx` не страница: есть /winter/day, но /winter отвечает 404.
3. params это Promise. Без await id не достать, в старых примерах из интернета await нет.
4. Значение из адреса всегда строка: для числа нужен Number(id).
5. У Link адрес в `href`, а не в `to`.
6. `<html>` и `<body>` пишут один раз, в app/layout.tsx.
7. Без `{children}` в рамке страница не видна, и ошибки об этом нет.
8. Имена metadata и generateMetadata менять нельзя.
9. Папка pages это старый способ. Мы пишем в app.

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Фреймворк | framework | «фреймворк» | `Next.js` |
| Сборка на сервере | server-side rendering | «эс-эс-ар» | `HTML с текстом` |
| Страница | page | «пэйдж» | `page.tsx` |
| Рамка | layout | «лэйаут» | `layout.tsx` |
| Маршрут | route | «роут» | `app/rules` |
| Адрес с параметром | dynamic route | «динамический роут» | `app/memes/[id]` |
| Параметры адреса | params | «парамс» | `await params` |
| Сведения о странице | metadata | «метадата» | `title` |
| Не найдено | not found | «нот фаунд» | `notFound()` |
| Видимость в поиске | SEO | «сео» | `текст в HTML` |
