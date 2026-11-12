# TypeScript #2. Объекты: type и interface

## Название урока
```
TypeScript #2. Объекты: type и interface
```

## Домашнее задание — описание
```
«Типы интернет-магазина»

Описываем типами весь магазин: категории, товары, пользователей, корзину и заказ. Считаем итог заказа, списываем остатки со склада без мутаций и расширяем пользователя до администратора.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Типы — в src/types.ts, код — в src/main.ts. В файлах только задание в комментариях.
4. Запуск: npm start. Проверка типов: npm run check — 0 ошибок.

Что нужно сделать (10 шагов):
• interface для Category, Product, User, CartItem, Order;
• необязательные (?) и readonly-поля, вложенные типы;
• массивы объектов Product[] и методы map, filter, reduce;
• словарь остатков Record<ProductId, number> и списание без мутаций;
• extends — администратор на основе пользователя.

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
| Презентация к уроку | https://metalabs-platform.vercel.app/ts/02/ |
| ТЗ домашки онлайн | https://metalabs-platform.vercel.app/view/?l=ts/02&p=homework |
| Шпаргалка | https://metalabs-platform.vercel.app/ts/02/materials/SUMMARY.md |
