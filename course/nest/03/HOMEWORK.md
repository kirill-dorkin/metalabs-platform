# NestJS #3. Внедрение зависимостей и модули

## Название урока
```
NestJS #3. Внедрение зависимостей и модули
```

## Домашнее задание — описание
```
«Модуль статистики»

Модуль статистики, который берёт данные у двух других модулей. Починить запуск (exports), собрать StatsModule с imports, посчитать сводку и самый популярный товар, вынести настройки в глобальный модуль (useValue), собрать форматтер денег фабрикой (useFactory) и убедиться, что все модули видят одни и те же данные.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm start — http://localhost:3000 (сначала прочитайте ошибку — это шаг 1).
4. Проверка: npm run check:api — сравните строки с «Проверка:» в src/TASK.ts.
5. Проверка типов: npm run check — 0 ошибок.

Что нужно сделать (6 шагов):
• exports в ProductsModule и OrdersModule;
• StatsModule: GET /stats и /stats/top;
• @Global CommonModule с CONFIG (useValue), /stats/low-stock;
• MONEY через useFactory, /stats/revenue;
• проверить, что статистика видит новый заказ.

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
| Презентация к уроку | https://metalabs-platform.vercel.app/nest/03/ |
| ТЗ домашки онлайн | https://metalabs-platform.vercel.app/view/?l=nest/03&p=homework |
| Шпаргалка | https://metalabs-platform.vercel.app/nest/03/materials/SUMMARY.md |
