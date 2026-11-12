# TypeScript #4. Функции, колбэки и дженерики

## Название урока
```
TypeScript #4. Функции, колбэки и дженерики
```

## Домашнее задание — описание
```
«Утилиты каталога»

Пишем свои универсальные функции для каталога: аналоги map и filter с типизированными колбэками, поиск по id для любых объектов, обновление без мутаций через Partial и типы форм через Omit и Pick.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. В src/main.ts только задание в комментариях. Код пишите под каждым шагом.
4. Запуск: npm start. Проверка типов: npm run check — 0 ошибок.

Что нужно сделать (10 шагов):
• тип функции-колбэка и свой filter;
• дженерики <T> и <T, R> — свой map;
• ограничение T extends { id: number } — findById;
• updateItem с Partial<T> без мутаций;
• Omit и Pick — типы формы и превью.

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
| Презентация к уроку | https://metalabs-platform.vercel.app/ts/04/ |
| ТЗ домашки онлайн | https://metalabs-platform.vercel.app/view/?l=ts/04&p=homework |
| Шпаргалка | https://metalabs-platform.vercel.app/ts/04/materials/SUMMARY.md |
