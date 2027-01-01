# NestJS #4 · Сценарий совместной практики «Склад с DTO» (27 мин)

**Как идёт практика (с 27.11):** каждый делает её сам по шагам ТЗ и проверяет кнопкой «Проверить работу»; вы ходите по классу и помогаете. Таблица шагов — ориентир по времени, «Живые демонстрации» показывайте на экране, когда многие застряли на одном шаге. Кто закончил раньше, берёт дополнительное задание (solo).

**До старта:** `npm install` (добавились class-validator, class-transformer, @nestjs/swagger).
Запуск: `npm start`, документация — http://localhost:3000/docs. Проверка: `npm run check:api`.
ТЗ — `src/TASK.ts`, решение — `teacher/joint-solution/src`.

**Начните с проблемы:** до шага 1 отправьте `POST /products { "price": "дорого", "admin": true }` — сохранится. Это и чиним.

| Шаг | Что | Новое | Мин |
|---|---|---|---|
| 1 | DTO + pipe | class-validator, APP_PIPE, $property | 7 |
| 2 | Строка вместо числа | @IsInt проверяет тип | 1 |
| 3 | Лишние поля | whitelist, forbidNonWhitelisted, transform | 3 |
| 4 | PATCH | PartialType | 3 |
| 5 | Строка запроса | Query DTO, @Type(() => Number), значения по умолчанию | 6 |
| 6 | Swagger | DocumentBuilder, @ApiTags, @ApiProperty | 7 |

## Живые ошибки
- **1.** Напишите DTO, но не подключайте APP_PIPE — «дорого» по-прежнему сохраняется. Декораторы без pipe молчат.
- **1.** Сделайте `type CreateProductDto = {…}` — тоже молчит. Только class.
- **3.** Уберите `forbidNonWhitelisted` — admin не сохранится, но и ошибки нет. Обсудите, что лучше для фронтенда.
- **5.** Уберите `@Type(() => Number)` — `?page=2` даст 400 «целое число»: из адреса пришла строка.
- **6.** Откройте /docs, нажмите Try it out и отправьте неверный товар — 400 прямо в браузере.

## Частые ошибки
| Ошибка | Что увидят |
|---|---|
| нет APP_PIPE | любые данные проходят |
| APP_PIPE импортируют из @nestjs/common | красное имя: его даёт @nestjs/core |
| PartialType из @nestjs/mapped-types | в /docs у PATCH пустое тело |
| забыли transform | ?page=2 → 400 |
| забыли npm install после распаковки | Cannot find module 'class-validator' |
