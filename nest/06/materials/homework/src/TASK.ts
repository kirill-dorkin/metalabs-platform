// ═══════════════════════════════════════════════════════════════
//  NestJS #6 · Домашнее задание · ТЗ: картинки товаров
//
//  Запуск: «npm install» один раз, потом «npm start».
//  Проверка: «npm run check:api». Проверка типов: «npm run check».
//
//  Готово: два товара, GET /products/:id, setup.ts, products/images.ts —
//  функция imageExt(buffer): узнаёт картинку по первым байтам (.png, .jpg, .webp или null).
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · ЗАЩИТА И РАЗДАЧА ───────────────────────────────────
// Что: setup.ts —
//        app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
//        app.enableCors({ origin: ["http://localhost:5173"] });
//        app.use("/images", express.static(IMAGES));
//      AppModule — ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }]) и APP_GUARD ThrottlerGuard.
// Проверка: GET / → 200 · Картинки товаров · nosniff ✓ · X-Powered-By нет
// Подсказка: без crossOriginResourcePolicy helmet запретит показывать картинки фронтенду на другом порту.



// ── ШАГ 2 · ЗАГРУЗИТЬ КАРТИНКУ ─────────────────────────────────
// Что: POST /products/:id/image — FileInterceptor("file") и ParseFilePipe:
//        MaxFileSizeValidator 300 КБ «Картинка больше 300 КБ», FileTypeValidator /^image\/(png|jpeg|webp)$/.
//      Сервис: ext = imageExt(file.buffer); null → BadRequestException("Файл не похож на картинку").
//        Имя randomUUID() + ext, записать в IMAGES, product.image = "/images/" + имя, вернуть товар.
// Проверка: POST /products/1/image (tea.png, 2048 байт) → 201 · Чай · /images/<id>.png
//           GET /images/<id>.png → 200 · image/png · 2048 байт
//           POST /products/1/image (fake.png, 43 байт) → 400 · Файл не похож на картинку
//           POST /products/1/image (big.jpg, 409600 байт) → 400 · Картинка больше 300 КБ
// Подсказка: тип файла присылает клиент — его легко подделать. Первые байты подделать сложнее.



// ── ШАГ 3 · ЗАМЕНА — СТАРУЮ УДАЛИТЬ ────────────────────────────
// Что: перед тем как запомнить новую — rm(join(IMAGES, basename(старый url)), { force: true }).
// Проверка: POST /products/1/image (tea2.jpg, 1000 байт) → 201 · Чай · /images/<id>.jpg
//           GET /images/<id>.png → 404
//           POST /products/9/image (x.png, 100 байт) → 404 · Нет товара 9
// Подсказка: basename оставляет от адреса только имя файла — никаких «../».



// ── ШАГ 4 · ГАЛЕРЕЯ ДО 3 ФАЙЛОВ ────────────────────────────────
// Что: POST /products/:id/gallery — @UseInterceptors(FilesInterceptor("files", 3)),
//      @UploadedFiles(тот же ParseFilePipe) files: Express.Multer.File[]. Каждый — через ту же проверку и сохранение.
// Проверка: POST /products/2/gallery (4 файла) → 400 · Unexpected field
//           POST /products/2/gallery (2 файла) → 201 · Кофе · без картинки · галерея: 2
// Подсказка: «Unexpected field» — так multer говорит «файлов больше, чем разрешено».



// ── ШАГ 5 · УДАЛИТЬ КАРТИНКУ ───────────────────────────────────
// Что: DELETE /products/:id/image + @HttpCode(204) — удалить файл и image = null.
// Проверка: DELETE /products/1/image → 204
//           GET /products/1 → 200 · Чай · без картинки



// ── ВОПРОСЫ (ответьте письменно здесь же) ─────────────────────
// 1. Почему нельзя сохранять файл под именем, которое прислал клиент?
// 2. Почему проверки mimetype мало и что даёт imageExt?
// 3. Что будет с диском, если при замене не удалять старую картинку?
//
// Ответы:
