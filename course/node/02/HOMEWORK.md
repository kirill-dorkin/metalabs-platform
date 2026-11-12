# Node.js #2. HTTP и сервер на чистом Node.js

## Название урока
```
Node.js #2. HTTP и сервер на чистом Node.js
```

## Домашнее задание — описание
```
«Эхо-сервер»

HTTP-сервер на чистом Node.js без библиотек: эхо текста и JSON, преобразования строк, проверка параметров с кодом 400, лог каждого запроса, CORS-заголовки и ответ на OPTIONS, счётчик запросов и 404.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск сервера: npm run dev — http://localhost:3000
4. Проверка: во втором терминале npm run check:api — сравните строки с «Проверка:».
5. Код — в src/server.ts. Проверка типов: npm run check — 0 ошибок.

Что нужно сделать (10 шагов):
• помощники sendText / sendJson с логом «[сервер] …»;
• GET /echo, /upper, /reverse, /repeat с проверкой параметров;
• POST /echo: чтение тела и 400 на неверный JSON;
• CORS-заголовки и OPTIONS → 204;
• GET /stats и 404.

В конце server.ts письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.
```

## Материалы — загрузить ZIP
- `materials/joint.zip` — практика вместе
- `materials/solo.zip` — самостоятельная
- `materials/homework.zip` — домашнее задание

## Доп. ссылки
| Название | URL |
|---|---|
| Презентация к уроку | https://metalabs-platform.vercel.app/node/02/ |
| ТЗ домашки онлайн | https://metalabs-platform.vercel.app/view/?l=node/02&p=homework |
| Шпаргалка | https://metalabs-platform.vercel.app/node/02/materials/SUMMARY.md |
