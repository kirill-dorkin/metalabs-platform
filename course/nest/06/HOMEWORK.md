# NestJS #6. Безопасность и загрузка файлов

## Название урока
```
NestJS #6. Безопасность и загрузка файлов
```

## Домашнее задание — описание
```
«Картинки товаров»

Картинки для товаров: защитные заголовки, CORS, лимит запросов, загрузка картинки до 300 КБ с проверкой типа и настоящей подписи файла, сохранение под случайным именем и раздача из /images, удаление старой картинки при замене, галерея до 3 файлов, удаление картинки.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm start — http://localhost:3000 (после изменений — Ctrl+C и снова npm start).
4. Проверка: npm run check:api — сравните строки с «Проверка:» в src/TASK.ts.
5. Проверка типов: npm run check — 0 ошибок.

Что нужно сделать (5 шагов):
• helmet, CORS, раздача /images, ThrottlerGuard;
• POST /products/:id/image: размер, тип, подпись файла;
• замена — старый файл удалить;
• галерея: FilesInterceptor до 3 файлов;
• DELETE /products/:id/image — 204.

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
| Презентация к уроку | https://metalabs-platform.vercel.app/nest/06/ |
| ТЗ домашки онлайн | https://metalabs-platform.vercel.app/view/?l=nest/06&p=homework |
| Шпаргалка | https://metalabs-platform.vercel.app/nest/06/materials/SUMMARY.md |
