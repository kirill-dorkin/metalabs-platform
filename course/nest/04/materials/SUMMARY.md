# NestJS #4. DTO, валидация и Swagger — шпаргалка

## DTO (dto)
- Класс с декораторами class-validator.
- `@Body() dto: CreateProductDto`.
- `$property` в тексте ошибки станет именем поля.

## Правила (validators)
- `@IsString` `@IsInt` `@IsEnum` `@IsEmail`.
- `@Length` `@Min` `@Max` `@Matches`.
- `@IsOptional`: поле можно не присылать.

## ValidationPipe (pipe)
- `APP_PIPE` или `app.useGlobalPipes`: для всех запросов.
- `whitelist` выбросит лишнее, `forbidNonWhitelisted` ответит 400.
- `transform`: объект класса и числа из адреса.

## Строка запроса (query)
- `@Query() query: ListQueryDto`.
- `@Type(() => Number)` перед `@IsInt()`.
- `page: number = 1`: значение по умолчанию.

## DTO из DTO (mapped · nested)
- `PartialType(Create)` для PATCH, `OmitType` убирает поля.
- `PartialType(PickType(Create, ["title"]))`: только эти поля.
- `@ValidateNested({ each: true })` + `@Type`.
- `@ValidateIf((o) => …)`: проверка при условии.

## Swagger (docs)
- `DocumentBuilder` → `SwaggerModule.setup("docs")`.
- `@ApiTags`, `@ApiProperty({ example })`, `@ApiPropertyOptional()`.
- `/docs` с формами, `/docs-json` описание OpenAPI.

## Исключения и ловушки
1. Без ValidationPipe декораторы ничего не проверяют.
2. DTO только класс: type и interface исчезают при сборке.
3. "90" в кавычках не проходит @IsInt: это строка.
4. Из адреса всё строки: @Type(() => Number) и transform: true.
5. Список объектов проверяется только с @ValidateNested и @Type вместе.
6. whitelist молча выбрасывает лишнее, forbidNonWhitelisted отвечает 400.
7. PartialType берите из @nestjs/swagger, иначе документация не увидит поля.
8. Правила, которым нужны данные (email занят, товара нет), пишут в сервисе.
9. DTO проверяет то, что пришло. Пароль из ответа убирает сервис.
10. @IsOptional пропускает только null и undefined, пустую строку "" проверит.

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Объект передачи данных | DTO | «ди-ти-о» | `CreateProductDto` |
| Валидация | validation | «валидация» | `class-validator` |
| Проверка запроса | ValidationPipe | «валидейшн пайп» | `APP_PIPE` |
| Белый список | whitelist | «вайтлист» | `лишнее ✂` |
| Превращение | transform | «трансформ» | `"2" → 2` |
| Ограничение | constraint | «констрейнт» | `@Min(1)` |
| Необязательное поле | optional | «опшнл» | `@IsOptional()` |
| Строка запроса | query string | «квери стринг» | `?page=2&limit=10` |
| Вложенная проверка | nested validation | «нестед» | `@ValidateNested` |
| Условная проверка | conditional validation | «валидейт иф» | `@ValidateIf` |
| Регулярное выражение | regular expression | «регэксп» | `@Matches(/…/)` |
| Производный DTO | mapped type | «маппед тайп» | `PartialType` |
| Документация API | Swagger / OpenAPI | «сваггер» | `/docs` |
| Схема | schema | «схема» | `/docs-json` |
| Пример значения | example | «экзампл» | `@ApiProperty({ example })` |
