# NestJS #2. Контроллеры и маршруты: полный CRUD

## Название урока
```
NestJS #2. Контроллеры и маршруты: полный CRUD
```

## Домашнее задание — описание
```
«CRUD категорий»

Полный CRUD каталога: категории и товары в них. Список с сортировкой, получение по id, создание с уникальным slug (409), PUT и PATCH, статистика выше :id, вложенный маршрут /categories/:id/products со страницами, добавление товара в категорию, запрет удалить категорию с товарами (409) и удаление товара с кодом 204. Два контроллера — один сервис.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm start — http://localhost:3000 (после изменений — Ctrl+C и снова npm start).
4. Проверка: npm run check:api — сравните строки с «Проверка:» в src/TASK.ts.
5. Проверка типов: npm run check — 0 ошибок.

Что нужно сделать (10 шагов):
• список, ?sort через ParseEnumPipe, одна категория и 404;
• POST с проверкой и 409 на занятый slug;
• PUT (всё целиком) и PATCH (часть);
• GET /categories/stats выше :id;
• GET и POST /categories/:id/products со страницами;
• DELETE категории (409, если есть товары) и DELETE /products/:id — 204.

В конце TASK.ts письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.
```

## Материалы — загрузить ZIP
- `materials/joint.zip` — практика вместе
- `materials/solo.zip` — самостоятельная
- `materials/homework.zip` — домашнее задание

## Доп. ссылки
| Название | URL |
|---|---|
| Презентация к уроку | https://metalabs-platform.vercel.app/nest/02/ |
| ТЗ домашки онлайн | https://metalabs-platform.vercel.app/view/?l=nest/02&p=homework |
| Шпаргалка | https://metalabs-platform.vercel.app/nest/02/materials/SUMMARY.md |
