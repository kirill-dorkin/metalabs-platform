// ═══════════════════════════════════════════════════════════════
//  NestJS #6 · Самостоятельно · ТЗ: документы
//
//  Запуск: «npm install» один раз, потом «npm start».
//  Проверка: «npm run check:api». Проверка типов: «npm run check».
//
//  Готово: список документов в памяти, setup.ts (вызывается в main.ts).
//  Файлы храним в папке storage/. Она НЕ раздаётся наружу: скачивание идёт через свой маршрут.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · ЗАГРУЗИТЬ PDF ──────────────────────────────────────
// Что: в setup.ts app.use(helmet()).
//      POST /docs: FileInterceptor("file") и проверка через строитель:
//        new ParseFilePipeBuilder()
//          .addFileTypeValidator({ fileType: "application/pdf" })
//          .addMaxSizeValidator({ maxSize: 2 * 1024 * 1024, message: "Файл больше 2 МБ" })
//          .build()
//      Сервис: папки сначала нет, создайте её: await mkdir(STORAGE, { recursive: true })
//      из "node:fs/promises". Файл randomUUID() + ".pdf" в STORAGE, в списке { id: nextId++, title: originalname, file, size }.
//      Ответ: { id, title, size } (имя файла на диске наружу не отдаём).
// Проверка: POST /docs (report.pdf, 3000 байт) → 201 · #1 report.pdf · 3000 байт
//           POST /docs (photo.png, 500 байт) → 400 · Validation failed (expected type is application/pdf)
//           POST /docs (big.pdf, 3145728 байт) → 400 · Файл больше 2 МБ
//           GET /docs → 200 · 1 шт.
// Подсказка: русские буквы в originalname приходят испорченными. Если проверяете
//            на своём файле, возьмите файл с латинским именем.



// ── ШАГ 2 · СКАЧАТЬ ────────────────────────────────────────────
// Что: @Get(":id/download"): return new StreamableFile(createReadStream(путь), {
//        type: "application/pdf", disposition: 'attachment; filename="' + doc.title + '"' }).
// Проверка: GET /docs/1/download → 200 · application/pdf · attachment; filename="report.pdf" · 3000 байт
// Подсказка: attachment значит, что браузер скачает файл, а не откроет. Файл отдаём потоком, не читая целиком в память.



// ── ШАГ 3 · УДАЛИТЬ ────────────────────────────────────────────
// Что: @Delete(":id") @HttpCode(204): unlink(путь) (из "node:fs/promises") и убрать из списка.
// Проверка: DELETE /docs/1 → 204
//           GET /docs/1/download → 404 · Нет документа 1
// Подсказка: если убрать только запись, файл останется на диске навсегда.



// ── ШАГ 4 · ЛИМИТ ЗАГРУЗОК ─────────────────────────────────────
// Что: ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }]) + APP_GUARD ThrottlerGuard.
//      Над загрузкой: @Throttle({ default: { limit: 4, ttl: 60_000 } }).
// Проверка: POST /docs (a.pdf, 100 байт) → 201 · #2 a.pdf · 100 байт
//           POST /docs (b.pdf, 100 байт) → 429 · ThrottlerException: Too Many Requests
// Подсказка: лимит считает ВСЕ запросы к маршруту, и неудачные тоже. Эта загрузка пятая.
