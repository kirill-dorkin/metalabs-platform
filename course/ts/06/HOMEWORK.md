# TypeScript #6. TypeScript в браузере: DOM и fetch

## Название урока
```
TypeScript #6. TypeScript в браузере: DOM и fetch
```

## Домашнее задание — описание
```
«Каталог на TypeScript»

Переносим мини-проект «каталог и корзина» из курса JavaScript на TypeScript: типы в types.ts, загрузка с проверкой данных в api.ts, отрисовка в render.ts. Битые товары с сервера отбрасываем type guard-ом, форма добавления товара проверяет поля.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm run dev — откройте адрес из терминала (обычно http://localhost:5173), консоль F12 → Console.
4. Проверка типов: npm run check — 0 ошибок.
5. В .ts-файлах только задание в комментариях. Код пишите под каждым шагом.

Что нужно сделать (10 шагов):
• type guard isProduct и загрузка Promise<Product[]> с отбором битых данных;
• querySelector с типами и проверкой на null;
• renderCatalog с колбэком onAdd, корзина с количеством;
• типизированные события: click, change, submit;
• форма добавления товара через Omit<Product, "id"> с проверкой.

В конце main.ts письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.
```

## Материалы — загрузить ZIP
- `materials/joint.zip` — практика вместе
- `materials/solo.zip` — самостоятельная
- `materials/homework.zip` — домашнее задание

## Доп. ссылки
| Название | URL |
|---|---|
| Презентация к уроку | https://metalabs-platform.vercel.app/ts/06/ |
| ТЗ домашки онлайн | https://metalabs-platform.vercel.app/view/?l=ts/06&p=homework |
| Шпаргалка | https://metalabs-platform.vercel.app/ts/06/materials/SUMMARY.md |
