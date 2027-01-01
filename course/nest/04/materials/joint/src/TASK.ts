// ═══════════════════════════════════════════════════════════════
//  NestJS #4 · Практика · ТЗ: склад с DTO
//
//  Запуск: один раз «npm install», потом «npm start» — http://localhost:3000
//  Документация (после шага 6): http://localhost:3000/docs
//  Проверка: «npm run check:api». Проверка типов: «npm run check».
//
//  Готово: модуль склада. Сейчас POST сохраняет ЧТО УГОДНО — даже { "price": "дорого" }.
//  Пишем: src/products/dto/*.ts, правки модулей, src/swagger.ts.
//  Нет import? Поставьте курсор на красное имя и нажмите Ctrl и точку.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · DTO СОЗДАНИЯ И ВКЛЮЧИТЬ ПРОВЕРКУ ───────────────────
// Что: products/dto/create-product.dto.ts —
//        export enum Category { Drinks = "drinks", Snacks = "snacks", Desserts = "desserts" }
//        export class CreateProductDto {
//          @IsString({ message: "$property: строка" })
//          @Length(2, 40, { message: "$property: от 2 до 40 символов" }) title: string;
//          @IsInt({ message: "$property: целое число" })
//          @Min(1, { message: "$property: больше 0" }) price: number;
//          @IsEnum(Category, { message: "$property: drinks, snacks или desserts" }) category: Category;
//          @IsOptional() @IsInt(…) @Min(0, { message: "$property: не меньше 0" }) stock?: number;
//        }
//      Контроллер: @Body() dto: CreateProductDto. Сервис: create(dto: CreateProductDto).
//      AppModule — providers: [{ provide: APP_PIPE, useValue: new ValidationPipe() }].
// Проверка: POST /products → 201 · Вафли · 95 сом · snacks
//           POST /products → 400 · title: от 2 до 40 символов; price: больше 0; category: drinks, snacks или desserts
// Подсказка: $property в тексте заменится на имя поля. Свои токены были в NestJS #3,
//      а APP_PIPE готовый, его даёт Nest: import { APP_PIPE } from "@nestjs/core".



// ── ШАГ 2 · СТРОКА ВМЕСТО ЧИСЛА ────────────────────────────────
// Что: ничего не пишем — "90" в кавычках не пройдёт @IsInt.
// Проверка: POST /products → 400 · price: больше 0; price: целое число



// ── ШАГ 3 · ЛИШНИЕ ПОЛЯ ────────────────────────────────────────
// Что: new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }).
//      whitelist — отрезать поля без декораторов, forbidNonWhitelisted — вместо этого ответить 400.
// Проверка: POST /products → 400 · property admin should not exist
// Подсказка: без этого клиент мог бы прислать { "admin": true } — и оно сохранилось бы в объект.



// ── ШАГ 4 · DTO ИЗМЕНЕНИЯ ──────────────────────────────────────
// Что: dto/update-product.dto.ts —
//        export class UpdateProductDto extends PartialType(CreateProductDto) {}
//      (PartialType — из "@nestjs/swagger"). Все поля стали необязательными, но правила те же.
//      @Patch: @Body() dto: UpdateProductDto.
// Проверка: PATCH /products/1 → 200 · Чай · 70 сом · drinks
//           PATCH /products/1 → 400 · price: больше 0



// ── ШАГ 5 · DTO СТРОКИ ЗАПРОСА ─────────────────────────────────
// Что: dto/list-query.dto.ts — ListQueryDto:
//        page: @IsOptional() @Type(() => Number) @IsInt @Min(1) — по умолчанию = 1
//        limit: так же, @Min(1) @Max(20) — «$property: от 1 до 20», по умолчанию = 3
//        category?: @IsOptional() @IsEnum(Category)
//      Контроллер: @Get() findAll(@Query() query: ListQueryDto).
// Проверка: GET /products?page=2&limit=2 → 200 · стр. 2/3 · Чипсы, Торт (из 5)
//           GET /products?category=drinks → 200 · стр. 1/1 · Чай, Кофе (из 2)
//           GET /products?page=0&limit=50 → 400 · page: от 1; limit: от 1 до 20
// Подсказка: из адреса всё приходит строкой. @Type(() => Number) + transform: true превращают в число.



// ── ШАГ 6 · ДОКУМЕНТАЦИЯ ───────────────────────────────────────
// Что: swagger.ts —
//        const config = new DocumentBuilder().setTitle("Склад API").setVersion("1.0").build();
//        const document = SwaggerModule.createDocument(app, config);
//        SwaggerModule.setup("docs", app, document);
//      Контроллер — @ApiTags("products"). В DTO над полями — @ApiProperty({ example: … }),
//      над необязательными — @ApiPropertyOptional().
// Проверка: GET /docs-json → 200 · OpenAPI: Склад API · /products, /products/{id}
// Подсказка: откройте http://localhost:3000/docs — там можно отправить запрос кнопкой «Try it out».
