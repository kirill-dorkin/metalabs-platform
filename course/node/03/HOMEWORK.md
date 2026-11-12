# Node.js #3. Express: маршруты и REST API

## Название урока
```
Node.js #3. Express: маршруты и REST API
```

## Домашнее задание — описание
```
«API заметок»

REST API заметок на Express: роутер /api/notes, фильтр по тегу, поиск, сортировка, постраничный вывод с заголовком X-Total-Count, создание с проверкой, изменение, удаление, список тегов и 404.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm run dev — http://localhost:3000
4. Проверка: во втором терминале npm run check:api — сравните строки с «Проверка:».
5. ТЗ — в src/app.ts, маршруты — в src/notes.ts. Проверка типов: npm run check.

Что нужно сделать (10 шагов):
• express.Router и app.use("/api/notes", …);
• ?tag, ?q, ?sort, ?page и ?limit + X-Total-Count;
• GET по id, POST с проверкой, PATCH, DELETE;
• /api/tags — уникальные теги;
• 404 для всего остального.

В конце app.ts письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.
```

## Материалы — загрузить ZIP
- `materials/joint.zip` — практика вместе
- `materials/solo.zip` — самостоятельная
- `materials/homework.zip` — домашнее задание

## Доп. ссылки
| Название | URL |
|---|---|
| Презентация к уроку | https://metalabs-platform.vercel.app/node/03/ |
| ТЗ домашки онлайн | https://metalabs-platform.vercel.app/view/?l=node/03&p=homework |
| Шпаргалка | https://metalabs-platform.vercel.app/node/03/materials/SUMMARY.md |
