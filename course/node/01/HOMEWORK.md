# Node.js #1. Node.js и TypeScript на сервере

## Название урока
```
Node.js #1. Node.js и TypeScript на сервере
```

## Домашнее задание — описание
```
«Утилита для JSON-файлов»

Программа для терминала на Node.js и TypeScript, которая управляет товарами в products.json: справка, статистика, поиск, фильтр по цене, добавление, изменение цены, удаление, резервная копия и экспорт в CSV. Команды передаются аргументами: npm start -- stats.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm start — выполнится сценарий; с аргументами: npm start -- add Колонка 3200
4. Код пишите в src/main.ts под каждым шагом ТЗ.
5. Проверка типов: npm run check — 0 ошибок.

Что нужно сделать (10 шагов):
• readJson / writeJson с обработкой «файла нет»;
• команды help, stats, find, cheap;
• add, price, remove с проверкой ввода и process.exitCode;
• backup через copyFile и экспорт в CSV;
• разбор process.argv и итоговый list.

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
| Презентация к уроку | https://metalabs-platform.vercel.app/node/01/ |
| ТЗ домашки онлайн | https://metalabs-platform.vercel.app/view/?l=node/01&p=homework |
| Шпаргалка | https://metalabs-platform.vercel.app/node/01/materials/SUMMARY.md |
