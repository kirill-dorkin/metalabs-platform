# NestJS #6. Безопасность и загрузка файлов — шпаргалка

## Защита (security)
- `app.use(helmet())`.
- `app.enableCors({ origin: [...] })`.
- Настройки в setupApp, вызвать в main.ts.

## Лимит (throttler)
- `ThrottlerModule.forRoot([{ ttl, limit }])`.
- `APP_GUARD` + `ThrottlerGuard`.
- `@Throttle` строже, `@SkipThrottle` без лимита.

## Принять (upload)
- `@UseInterceptors(FileInterceptor("file"))`.
- `@UploadedFile() file: Express.Multer.File`.
- Несколько: `FilesInterceptor("files", 3)`.

## Проверить (validate)
- `ParseFilePipe` или `ParseFilePipeBuilder`.
- MaxFileSize + FileType.
- Подпись файла проверяет сервис.

## Хранить (storage)
- Имя `randomUUID() + ext`.
- Заменили: старый файл удалить.
- Расширение по подписи.

## Отдать (serve)
- `express.static`: открытые файлы.
- `StreamableFile`: через свой маршрут.
- `attachment`: скачать файлом.

## Исключения и ловушки
1. cors() и enableCors() без origin разрешают всем сайтам.
2. ThrottlerModule без APP_GUARD ничего не ограничивает.
3. Лимит считает и неудачные запросы.
4. originalname и mimetype присылает клиент: им нельзя верить.
5. FileTypeValidator в NestJS 10.4.5 смотрит только mimetype, с версии 10.4.16 ещё и первые байты. Расширение берите из подписи.
6. MaxFileSizeValidator проверяет уже принятый файл. Предел в памяти: FileInterceptor("file", { limits: { fileSize } }), ответ 413.
7. Имя на диске только своё: randomUUID() + ext.
8. Папки для файлов сначала нет: mkdir(UPLOADS, { recursive: true }) перед writeFile, иначе ответ 500.
9. Заменили картинку: удалите старый файл.
10. Для Express.Multer.File нужен @types/multer в tsconfig types.
11. helmet по умолчанию не даёт показывать картинки на другом origin: настройка crossOriginResourcePolicy.

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Защитные заголовки | security headers | «хедерс» | `helmet()` |
| Совместное использование ресурсов | CORS | «корс» | `enableCors` |
| Ограничение частоты | rate limiting | «рейт лимит» | `ThrottlerGuard` |
| Слишком много запросов | Too Many Requests | «ту мэни реквестс» | `429` |
| Форма с файлами | multipart/form-data | «мультипарт» | `FormData` |
| Загрузка файла | file upload | «аплоуд» | `FileInterceptor` |
| Тип содержимого | MIME type | «майм тайп» | `image/png` |
| Подпись формата | magic bytes | «мэджик байтс» | `89 50 4E 47` |
| Шестнадцатеричная запись | hex | «хекс» | `0x89` |
| Выход из папки | path traversal | «пас траверсал» | `../../` |
| Уникальный идентификатор | UUID | «ю-ю-ай-ди» | `randomUUID()` |
| Раздача файлов | static files | «статик» | `express.static` |
| Поток файла | stream | «стрим» | `StreamableFile` |
| Скачать как файл | attachment | «аттачмент» | `Content-Disposition` |
| Облачное хранилище | object storage | «эс-три» | `S3` |
