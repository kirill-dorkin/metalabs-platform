// ═══════════════════════════════════════════════════════════════
//  NestJS #4 · Самостоятельно · ТЗ: регистрация
//
//  Запуск: «npm install» один раз, потом «npm start». Документация — /docs.
//  Проверка: «npm run check:api». Проверка типов: «npm run check».
//
//  Готово: модуль users без проверок — сохраняет что угодно и отдаёт пароль.
//  Пишем: users/dto/*.ts, правки users.module.ts, app.module.ts, swagger.ts.
//  Нет import? Поставьте курсор на красное имя и нажмите Ctrl и точку.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · DTO РЕГИСТРАЦИИ ────────────────────────────────────
// Что: users/dto/register.dto.ts — RegisterDto:
//        name — строка, от 2 до 30 символов;
//        email — @IsEmail({}, { message: "$property: неверный email" });
//        password — @MinLength(8, …"минимум 8 символов") и @Matches(/\d/, …"нужна хотя бы одна цифра");
//        age? — @IsOptional @IsInt @Min(14, …"с 14 лет").
//      AppModule — APP_PIPE с ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }).
//      Ответ — БЕЗ пароля: const { password, ...rest } = user; return rest.
// Проверка: POST /users → 201 · #1 Айпери · aiperi@mail.kg
//           POST /users → 400 · name: от 2 до 30 символов; email: неверный email; password: нужна хотя бы одна цифра; password: минимум 8 символов



// ── ШАГ 2 · EMAIL УНИКАЛЬНЫЙ ───────────────────────────────────
// Что: в сервисе — такой email уже есть → ConflictException("Email aiperi@mail.kg уже занят").
// Проверка: POST /users → 409 · Email aiperi@mail.kg уже занят
// Подсказка: форму данных проверяет DTO, а правила, которым нужны данные, — сервис.



// ── ШАГ 3 · ЛИШНЕЕ — НЕЛЬЗЯ ────────────────────────────────────
// Что: ничего не пишем — whitelist уже не пустит role.
// Проверка: POST /users → 400 · property role should not exist
//           POST /users → 201 · #2 Бекзат · bek@mail.kg · 15 лет



// ── ШАГ 4 · ПРОФИЛЬ ────────────────────────────────────────────
// Что: dto/update-profile.dto.ts —
//        export class UpdateProfileDto extends PartialType(OmitType(RegisterDto, ["email", "password"] as const)) {}
//      PATCH /users/:id — @Body() dto: UpdateProfileDto.
//      Метод update тоже возвращает пользователя без пароля, как register в шаге 1.
// Проверка: PATCH /users/1 → 200 · #1 Айпери И. · aiperi@mail.kg · 16 лет
//           PATCH /users/1 → 400 · property email should not exist



// ── ШАГ 5 · ФИЛЬТР ПО ВОЗРАСТУ ─────────────────────────────────
// Что: dto/users-query.dto.ts — minAge?: @IsOptional @Type(() => Number) @IsInt.
//      @Get() findAll(@Query() q: UsersQueryDto). Пароли и здесь не отдаём.
// Проверка: GET /users?minAge=16 → 200 · 1 шт.
//           GET /users?minAge=abc → 400 · minAge: целое число



// ── ШАГ 6 · ДОКУМЕНТАЦИЯ ───────────────────────────────────────
// Что: swagger.ts — как на складе, заголовок "Пользователи API". @ApiTags("users"), @ApiProperty в DTO.
// Проверка: GET /docs-json → 200 · OpenAPI: Пользователи API · /users, /users/{id}
