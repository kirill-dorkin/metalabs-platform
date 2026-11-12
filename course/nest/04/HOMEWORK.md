# NestJS #4. DTO, валидация и Swagger

## Название урока
```
NestJS #4. DTO, валидация и Swagger
```

## Домашнее задание — описание
```
«DTO заказа»

Проверка заказа через DTO: покупатель, телефон в формате +996, способ доставки, адрес только для курьера (ValidateIf), список позиций с проверкой каждой (ValidateNested + Type), запрет лишних полей, DTO статуса и фильтра, документация Swagger. Логика заказов уже готова — пишем только DTO и подключение проверки.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm start — http://localhost:3000, документация — http://localhost:3000/docs
4. Проверка: npm run check:api — сравните строки с «Проверка:» в src/TASK.ts.
5. Проверка типов: npm run check — 0 ошибок.

Что нужно сделать (6 шагов):
• CreateOrderDto и ValidationPipe через APP_PIPE;
• address через ValidateIf;
• OrderItemDto: ValidateNested + Type;
• UpdateStatusDto и OrdersQueryDto;
• Swagger: заголовок, @ApiTags, @ApiProperty.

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
| Презентация к уроку | https://metalabs-platform.vercel.app/nest/04/ |
| ТЗ домашки онлайн | https://metalabs-platform.vercel.app/view/?l=nest/04&p=homework |
| Шпаргалка | https://metalabs-platform.vercel.app/nest/04/materials/SUMMARY.md |
