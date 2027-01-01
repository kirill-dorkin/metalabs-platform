// ═══════════════════════════════════════════════════════════════
//  NestJS #12 · Практика · ТЗ: токен вместо пароля
//
//  Команды: db:migrate -- --name init (первым делом!), db:reset, studio, start, check:api.
//  Готово: регистрация и вход с урока 11, заметки, схема User + Note, файл .env с JWT_SECRET.
//  Сейчас заметки берут владельца из заголовка x-user-id — подделать может кто угодно. Чиним токеном.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · ВХОД ВЫДАЁТ ТОКЕН ──────────────────────────────────
// Что: npm run db:migrate -- --name init.
//      AuthModule — imports: [JwtModule.register({ global: true,
//        secret: process.env.JWT_SECRET ?? "dev-secret-change-me", signOptions: { expiresIn: "15m" } })].
//      AuthService — constructor(…, private readonly jwt: JwtService);
//      login → return { accessToken: await this.jwt.signAsync({ sub: user.id, email: user.email }) }.
// Проверка: GET /health → 200 · {"status":"ok"}
//           POST /auth/register → 201 · Айпери
//           POST /auth/register → 201 · Бекзат
//           POST /auth/login → 200 · токен: 3 части через точку
//           внутри: {"sub":1,"email":"aiperi@mail.kg"} · живёт 15 мин · пароля нет ✓
// Подсказка: вставьте токен на jwt.io — данные видны всем! Токен не шифрует, а ПОДПИСЫВАЕТ. Секретов внутрь не кладём.



// ── ШАГ 2 · ОХРАНА ДЛЯ ВСЕХ И @Public ──────────────────────────
// Что: auth/public.decorator.ts (как в уроке 5, имя метки в константе):
//        export const IS_PUBLIC = "isPublic";
//        export const Public = () => SetMetadata(IS_PUBLIC, true);
//      auth/jwt.guard.ts — JwtGuard:
//        constructor(private readonly jwt: JwtService, private readonly reflector: Reflector);
//        @Public() (урок 5) — пускаем; иначе заголовок Authorization: "Bearer <токен>",
//        нет → 401 «Нужен токен»; jwt.verifyAsync(token) → req.user = данные;
//        ошибка: TokenExpiredError (из @nestjs/jwt) → 401 «Токен истёк», другая → 401 «Токен недействителен».
//      AuthModule — providers: […, { provide: APP_GUARD, useClass: JwtGuard }].
//      @Public() — над /health, /auth/register, /auth/login (иначе в них не войти без токена!).
//      auth/current-user.decorator.ts — @CurrentUser() → req.user ({ sub, email }); там же тип:
//        export type TokenUser = { sub: number; email: string };
//      @Get("auth/me") me(@CurrentUser() user: TokenUser) → профиль из базы по user.sub.
// Проверка: GET /auth/me → 401 · Нужен токен
//           GET /auth/me → 200 · это Айпери · aiperi@mail.kg
//           GET /auth/me → 401 · Токен недействителен
//           GET /auth/me → 401 · Токен истёк
// Подсказка: третий запрос — подделка: в токене поменяли sub на 2. Без секрета подпись не подобрать — сервер это видит.



// ── ШАГ 3 · ЗАМЕТКИ ВЛАДЕЛЬЦА ──────────────────────────────────
// Что: NotesController — вместо @Headers("x-user-id") → @CurrentUser() user, userId = user.sub.
//      remove — заметка не ваша → ForbiddenException("Чужая заметка").
// Проверка: POST /notes → 201 · заметка #1: Купить хлеб
//           POST /notes → 201 · заметка #2: Сделать ДЗ
//           POST /auth/login → 200 · токен: 3 части через точку
//           GET /notes → 200 · 0 шт.
//           DELETE /notes/1 → 403 · Чужая заметка
//           DELETE /notes/1 → 204
//           GET /notes → 200 · 1 шт. · Сделать ДЗ
// Подсказка: владельца берём ТОЛЬКО из проверенного токена — не из тела, не из адреса, не из заголовков.
