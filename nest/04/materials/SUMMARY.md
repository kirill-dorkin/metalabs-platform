# NestJS #4. DTO, валидация и Swagger — шпаргалка

## DTO (dto)
- Класс с декораторами class-validator.
- `@Body() dto: CreateProductDto`.
- `$property` — имя поля в сообщении.

## ValidationPipe (pipe)
- `APP_PIPE` — для всего приложения.
- `whitelist` + `forbidNonWhitelisted`.
- `transform` — объект класса и числа.

## Правила (validators)
- `@IsString` `@IsInt` `@IsEnum` `@IsEmail`.
- `@Length` `@Min` `@Max` `@Matches`.
- `@IsOptional` — можно не присылать.

## Из готовых (mapped types)
- `PartialType(Create)` — для PATCH.
- `OmitType(…, ["password"])`.
- `PickType(…, ["email"])`.

## Сложные формы (nested)
- `@ValidateNested({ each: true })` + `@Type`.
- `@ValidateIf((o) => …)`.
- Query DTO: `@Type(() => Number)`.

## Swagger (docs)
- `DocumentBuilder` → `SwaggerModule.setup("docs")`.
- `@ApiTags`, `@ApiProperty({ example })`.
- `/docs` — формы, `/docs-json` — схема.

## Исключения и ловушки
1. Без ValidationPipe декораторы ничего не проверяют.
2. DTO — только class: type и interface исчезают при сборке.
3. "90" в кавычках не проходит @IsInt — это строка.
4. Из адреса всё строки: @Type(() => Number) + transform: true.
5. Массив объектов проверяется только с @ValidateNested И @Type.
6. whitelist молча отрезает лишнее, forbidNonWhitelisted — отвечает 400.
7. PartialType берите из @nestjs/swagger — иначе документация не увидит поля.
8. Правила, которым нужны данные (email занят, товара нет), — в сервисе.
9. DTO проверяет вход. Пароль из ответа убирает сервис.
10. Сообщения одного поля идут снизу вверх по декораторам.

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Объект передачи данных | DTO | «ди-ти-о» | `CreateProductDto` |
| Валидация | validation | «валидация» | `class-validator` |
| Канал проверки | ValidationPipe | «валидейшн пайп» | `APP_PIPE` |
| Белый список | whitelist | «вайтлист» | `лишнее ✂` |
| Превращение | transform | «трансформ» | `"2" → 2` |
| Ограничение | constraint | «констрейнт» | `@Min(1)` |
| Необязательное поле | optional | «опшнл» | `@IsOptional()` |
| Вложенная проверка | nested validation | «нестед» | `@ValidateNested` |
| Условная проверка | conditional validation | «валидейт иф» | `@ValidateIf` |
| Регулярное выражение | regular expression | «регэксп» | `@Matches(/…/)` |
| Тип-наследник | mapped type | «маппед тайп» | `PartialType` |
| Документация API | Swagger / OpenAPI | «сваггер» | `/docs` |
| Схема | schema | «схема» | `/docs-json` |
| Пример значения | example | «экзампл» | `@ApiProperty({ example })` |
