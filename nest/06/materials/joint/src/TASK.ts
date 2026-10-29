// ═══════════════════════════════════════════════════════════════
//  NestJS #6 · Практика вместе · ТЗ: аватар и защита
//
//  Запуск: один раз «npm install», потом «npm start» — http://localhost:3000
//  Проверка: «npm run check:api». Проверка типов: «npm run check».
//
//  Готово: GET / и GET /ping, заготовка модуля avatar, setup.ts (вызывается в main.ts).
//  Пишем: setup.ts, app.module.ts, avatar/avatar.module.ts.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · ЗАЩИТНЫЕ ЗАГОЛОВКИ ─────────────────────────────────
// Что: setup.ts — import helmet from "helmet"; в setupApp: app.use(helmet()).
// Проверка: GET / → 200 · Аватары API · nosniff ✓ · X-Powered-By нет
// Подсказка: helmet добавляет десяток заголовков и убирает X-Powered-By: Express —
//            не подсказываем атакующему, на чём сервер.



// ── ШАГ 2 · CORS — ТОЛЬКО НАШ ФРОНТЕНД ─────────────────────────
// Что: app.enableCors({ origin: ["http://localhost:5173"] }).
// Проверка: GET / → 200 · Аватары API · CORS: http://localhost:5173
//           GET / → 200 · Аватары API · CORS: нет
// Подсказка: сервер ответил чужому сайту, но без заголовка CORS браузер не отдаст ответ его JavaScript.



// ── ШАГ 3 · ЛИМИТ ЗАПРОСОВ ─────────────────────────────────────
// Что: AppModule — imports: [ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }]), …],
//      providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }].
//      Над /ping строже: @Throttle({ default: { limit: 3, ttl: 60_000 } }).
// Проверка: GET /ping → 200 · pong
//           GET /ping → 200 · pong
//           GET /ping → 200 · pong
//           GET /ping → 429 · ThrottlerException: Too Many Requests
// Подсказка: ThrottlerGuard — это guard из урока 5. 429 — «слишком много запросов».



// ── ШАГ 4 · ПРИНЯТЬ ФАЙЛ И ПРОВЕРИТЬ ───────────────────────────
// Что: @Post() @UseInterceptors(FileInterceptor("file"))
//      upload(@UploadedFile(new ParseFilePipe({ validators: [
//        new MaxFileSizeValidator({ maxSize: 100 * 1024, message: "Файл больше 100 КБ" }),
//        new FileTypeValidator({ fileType: /^image\/(png|jpeg)$/ }),
//      ] })) file: Express.Multer.File) { return this.avatars.save(file); }
// Проверка: POST /avatar (без файла) → 400 · File is required
//           POST /avatar (notes.txt, 20 байт) → 400 · Validation failed (expected type is /^image\/(png|jpeg)$/)
//           POST /avatar (big.png, 204800 байт) → 400 · Файл больше 100 КБ
// Подсказка: FileInterceptor — из "@nestjs/platform-express". "file" — имя поля формы.



// ── ШАГ 5 · СОХРАНИТЬ И ОТДАТЬ ─────────────────────────────────
// Что: AvatarService.save — имя randomUUID() + ".png" или ".jpg" (по mimetype),
//      mkdir(UPLOADS, { recursive: true }), writeFile(join(UPLOADS, name), file.buffer),
//      вернуть { url: "/uploads/" + name, size, type }.
//      setup.ts — app.use("/uploads", express.static(UPLOADS))  (import express from "express").
// Проверка: POST /avatar (me.png, 1024 байт) → 201 · /uploads/<id>.png · 1024 байт · image/png
//           GET /uploads/<id>.png → 200 · image/png · 1024 байт
//           POST /avatar (../../server.png, 512 байт) → 201 · /uploads/<id>.png · 512 байт · image/png
// Подсказка: имя от клиента НЕ используем — «../../server.png» записал бы файл мимо папки uploads.
