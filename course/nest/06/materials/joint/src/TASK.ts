// ═══════════════════════════════════════════════════════════════
//  NestJS #6 · Практика · ТЗ: аватар и защита
//
//  Запуск: один раз «npm install», потом «npm start», адрес http://localhost:3000
//  Проверка: «npm run check:api». Проверка типов: «npm run check».
//  Строки шагов, которые вы ещё не сделали, пока будут другими: это нормально.
//
//  Готово: GET / и GET /ping, заготовка модуля avatar, setup.ts (вызывается в main.ts).
//  Вы пишете: setup.ts, app.module.ts, avatar/avatar.module.ts.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · ЗАЩИТНЫЕ ЗАГОЛОВКИ ─────────────────────────────────
// Что: в setup.ts допишите import helmet from "helmet", в setupApp app.use(helmet()).
// Проверка: GET / → 200 · Аватары API · nosniff ✓ · X-Powered-By нет
// Подсказка: helmet добавляет десяток заголовков и убирает X-Powered-By: Express,
//            чтобы не подсказывать атакующему, на чём сервер.



// ── ШАГ 2 · CORS ТОЛЬКО ДЛЯ НАШЕГО ФРОНТЕНДА ──────────────────
// Что: app.enableCors({ origin: ["http://localhost:5173"] }).
// Проверка: GET / → 200 · Аватары API · CORS: http://localhost:5173
//           GET / → 200 · Аватары API · CORS: нет
// Подсказка: сервер ответил чужому сайту, но без заголовка CORS браузер не отдаст ответ его JavaScript.



// ── ШАГ 3 · ЛИМИТ ЗАПРОСОВ ─────────────────────────────────────
// Что: в AppModule imports: [ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }]), …],
//      providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }].
//      Над /ping строже: @Throttle({ default: { limit: 3, ttl: 60_000 } }).
// Проверка: GET /ping → 200 · pong
//           GET /ping → 200 · pong
//           GET /ping → 200 · pong
//           GET /ping → 429 · ThrottlerException: Too Many Requests
// Подсказка: ThrottlerGuard это guard, как в уроке NestJS #5. 429 значит «слишком много запросов».



// ── ШАГ 4 · ПРИНЯТЬ ФАЙЛ И ПРОВЕРИТЬ ───────────────────────────
// Что: @Post() @UseInterceptors(FileInterceptor("file"))
//      upload(@UploadedFile(new ParseFilePipe({ validators: [
//        new MaxFileSizeValidator({ maxSize: 100 * 1024, message: "Файл больше 100 КБ" }),
//        new FileTypeValidator({ fileType: /^image\/(png|jpeg)$/ }),
//      ] })) file: Express.Multer.File) { return this.avatars.save(file); }
// Проверка: POST /avatar (без файла) → 400 · File is required
//           POST /avatar (notes.txt, 20 байт) → 400 · Validation failed (expected type is /^image\/(png|jpeg)$/)
//           POST /avatar (big.png, 204800 байт) → 400 · Файл больше 100 КБ
// Подсказка: FileInterceptor берут из "@nestjs/platform-express". "file" это имя поля формы.



// ── ШАГ 5 · СОХРАНИТЬ И ОТДАТЬ ─────────────────────────────────
// Что: в avatar.module.ts напишите функцию imageExt(buffer) со слайда «Подпись файла»:
//      по первым байтам она возвращает ".png", ".jpg" или null.
//      AvatarService.save: const ext = imageExt(file.buffer);
//      вернулся null: BadRequestException("Файл не похож на картинку"), иначе имя randomUUID() + ext,
//      mkdir(UPLOADS, { recursive: true }), writeFile(join(UPLOADS, name), file.buffer),
//      вернуть { url: "/uploads/" + name, size, type: file.mimetype }.
//      В setup.ts: app.use("/uploads", express.static(UPLOADS))  (import express from "express").
// Проверка: POST /avatar (me.png, 1024 байт) → 201 · /uploads/<id>.png · 1024 байт · image/png
//           GET /uploads/<id>.png → 200 · image/png · 1024 байт
//           POST /avatar (fake.png, 43 байт) → 400 · Файл не похож на картинку
//           POST /avatar (../../server.png, 512 байт) → 201 · /uploads/<id>.png · 512 байт · image/png
// Подсказка: имя и тип пишет клиент, поэтому им не верим. В fake.png лежит текст,
//            а имя «../../server.png» могло бы записать файл мимо папки uploads.
