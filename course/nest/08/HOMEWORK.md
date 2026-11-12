# NestJS #8. Prisma в NestJS

## Название урока
```
NestJS #8. Prisma в NestJS
```

## Домашнее задание — описание
```
«Схема базы проекта»

Переносим «Кинотеку» в базу данных: схема из трёх моделей со связями и onDelete: Cascade, фильмы страницами через $transaction, отзывы и средний рейтинг через aggregate, избранное с @@unique (409 на повтор), карточка фильма с include и _count, удаление фильма вместе с отзывами и сводка. Данные переживают перезапуск сервера.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm start — создаст базу prisma/dev.db. Таблицы: npm run studio.
4. Проверка: npm run check:api (очищает базу) — сравните строки с «Проверка:» в src/TASK.ts.
5. Проверка типов: npm run check — 0 ошибок.

Что нужно сделать (6 шагов):
• модели Movie, Review, Favorite;
• страницы: findMany + count в $transaction;
• отзывы и aggregate;
• избранное: P2002 → 409;
• include и _count;
• delete с Cascade и сводка.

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
| Презентация к уроку | https://metalabs-platform.vercel.app/nest/08/ |
| ТЗ домашки онлайн | https://metalabs-platform.vercel.app/view/?l=nest/08&p=homework |
| Шпаргалка | https://metalabs-platform.vercel.app/nest/08/materials/SUMMARY.md |
