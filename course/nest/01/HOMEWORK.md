# NestJS #1. Зачем NestJS: модули, контроллеры, сервисы

## Название урока
```
NestJS #1. Зачем NestJS: модули, контроллеры, сервисы
```

## Домашнее задание — описание
```
«Модуль категорий»

Первый модуль на NestJS: категории магазина. Корневой контроллер с информацией об API, модуль с контроллером и сервисом, поиск, получение по id с ParseIntPipe, создание с проверкой и уникальным slug (409), изменение, статистика и удаление с кодом 204.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm start — http://localhost:3000 (после изменений — Ctrl+C и снова npm start).
4. Проверка: npm run check:api — сравните строки с «Проверка:» в src/TASK.ts.
5. Проверка типов: npm run check — 0 ошибок.

Что нужно сделать (10 шагов):
• AppController и модуль categories (module, controller, service);
• поиск ?q, GET по id, ParseIntPipe;
• создание: BadRequestException и ConflictException;
• PATCH, статистика выше :id;
• DELETE с @HttpCode(204).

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
| Презентация к уроку | https://metalabs-platform.vercel.app/nest/01/ |
| ТЗ домашки онлайн | https://metalabs-platform.vercel.app/view/?l=nest/01&p=homework |
| Шпаргалка | https://metalabs-platform.vercel.app/nest/01/materials/SUMMARY.md |
