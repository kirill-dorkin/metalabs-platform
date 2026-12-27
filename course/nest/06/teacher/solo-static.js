// Nest #6, самостоятельно: проверка по коду (engine/code-check.js), код не выполняется
const own = c.own('POST', '/docs'), up = c.route('POST', '/docs'), get = c.route('GET', '/docs/:id/download'), del = c.route('DELETE', '/docs/:id');
step(1);
need('подключение: app.use(helmet())', () => c.mw((a) => a.calls('helmet').ok));
need('маршрут POST /docs: FileInterceptor("file")', () => own.calls('FileInterceptor', (x) => x.deep().says(/^file$/)));
need('только PDF: application/pdf', () => up.says('application/pdf') || up.says(/pdf/));
need('размер до 2 МБ, «Файл больше 2 МБ»', () => up.says('Файл больше 2 МБ'));
need('файл на диске под случайным именем: randomUUID()', () => up.calls(/^(randomUUID|uuid|v4|nanoid|randomBytes)$/).ok && up.calls(/^(writeFile|createWriteStream|diskStorage)/).ok);
step(2);
need('маршрут GET /docs/:id/download', () => get);
need('файл отдаётся потоком: StreamableFile и createReadStream', () => get.news('StreamableFile').ok && get.calls('createReadStream').ok);
need('disposition: attachment и имя файла', () => get.says(/attachment/));
step(3);
need('маршрут DELETE /docs/:id с @HttpCode(204)', () => c.own('DELETE', '/docs/:id').decorated('HttpCode', (d) => d.code(204)));
need('файл удаляется с диска: unlink', () => del.calls(/^(unlink|rm)(Sync)?$/));
step(4);
need('ThrottlerModule.forRoot(…) и APP_GUARD с ThrottlerGuard', () => c.moduleHas('imports', 'ThrottlerModule') && c.provides('APP_GUARD', 'useClass', 'ThrottlerGuard'));
need('над загрузкой: @Throttle, limit: 4', () => own.decorated('Throttle', (d) => d.deep().prop('limit').num(4)));
