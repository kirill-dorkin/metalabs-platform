/* NestJS #6. Безопасность и загрузка файлов */
(() => {
  const CODE = '@Post()\n@Throttle({ default: { limit: 3, ttl: 60_000 } })\n@UseInterceptors(FileInterceptor("file"))\nupload(@UploadedFile(new ParseFilePipe({\n  validators: [\n    new MaxFileSizeValidator({ maxSize: 100_000 }),\n    new FileTypeValidator({ fileType: /png|jpeg/ }),\n  ],\n})) file: Express.Multer.File) {\n  return this.avatars.save(file);\n}\n// save: imageExt(file.buffer) — null → 400\n//       name = randomUUID() + ext';
  const STAGES = [['лимит запросов', [2]], ['multer: принять файл', [3]], ['размер', [6]], ['тип (mimetype)', [7]], ['подпись файла', [12]], ['имя на диске', [13]]];
  // st: o — прошёл, x — остановил, - — не дошли
  const U = [
    { file: 'me.png · image/png · 1 КБ', st: 'oooooo', at: 5, res: '201 · /uploads/3f9c…a1.png', say: 'Хороший файл проходит все проверки и сохраняется под случайным именем.', term: 'file upload' },
    { file: 'без файла', st: 'oox---', at: 2, err: true, res: '400 · File is required', say: 'ParseFilePipe: файл обязателен. Обработчик не вызывался.', term: 'ParseFilePipe' },
    { file: 'notes.txt · text/plain · 20 Б', st: 'ooox--', at: 3, err: true, res: '400 · Validation failed (expected type is /png|jpeg/)', say: 'Тип не картинка — FileTypeValidator не пропустил.', term: 'FileTypeValidator' },
    { file: 'big.png · image/png · 200 КБ', st: 'oox---', at: 2, err: true, res: '400 · Файл больше 100 КБ', say: 'Размер больше лимита — MaxFileSizeValidator остановил.', term: 'MaxFileSizeValidator' },
    { file: 'fake.png · image/png · внутри текст', st: 'oooox-', at: 4, err: true, res: '400 · Файл не похож на картинку', say: 'Клиент назвал текст картинкой — mimetype прошёл. Но первые байты не те: сервис проверил подпись и отказал.', term: 'magic bytes' },
    { file: '../../server.png · image/png · 512 Б', st: 'oooooo', at: 5, res: '201 · /uploads/7b21…0e.png', say: 'Имя от клиента пытается выйти из папки. Мы его не используем — на диске случайное имя.', term: 'path traversal' },
    { file: '4-й запрос за минуту', st: 'x-----', at: 0, err: true, res: '429 · Too Many Requests', say: 'ThrottlerGuard: лимит исчерпан — до файла дело не дошло.', term: '429 Too Many Requests' },
  ];

  window.LESSON = {
    track: 'nest', n: 6, title: 'Безопасность и загрузка файлов',
    methods: ['helmet', 'enableCors', 'ThrottlerModule', 'ThrottlerGuard', 'Throttle', 'FileInterceptor', 'FilesInterceptor', 'UploadedFile', 'UploadedFiles', 'ParseFilePipe', 'ParseFilePipeBuilder', 'MaxFileSizeValidator', 'FileTypeValidator', 'StreamableFile', 'randomUUID'],
    materials: {
      joint: { title: 'Вместе: аватар и защита', files: ['src/TASK.ts', 'src/setup.ts', 'src/app.module.ts', 'src/avatar/avatar.module.ts', 'src/check.ts', 'package.json'] },
      solo: { title: 'Самостоятельно: документы', files: ['src/TASK.ts', 'src/setup.ts', 'src/docs/docs.module.ts', 'src/check.ts', 'package.json'] },
      homework: { title: 'Домашнее задание: картинки товаров', files: ['src/TASK.ts', 'src/setup.ts', 'src/products/products.module.ts', 'src/products/images.ts', 'src/check.ts', 'package.json'] },
    },
    platform: {
      homework: `«Картинки товаров»

Картинки для товаров: защитные заголовки, CORS, лимит запросов, загрузка картинки до 300 КБ с проверкой типа и настоящей подписи файла, сохранение под случайным именем и раздача из /images, удаление старой картинки при замене, галерея до 3 файлов, удаление картинки.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm start — http://localhost:3000 (после изменений — Ctrl+C и снова npm start).
4. Проверка: npm run check:api — сравните строки с «Проверка:» в src/TASK.ts.
5. Проверка типов: npm run check — 0 ошибок.

Что нужно сделать (5 шагов):
• helmet, CORS, раздача /images, ThrottlerGuard;
• POST /products/:id/image: размер, тип, подпись файла;
• замена — старый файл удалить;
• галерея: FilesInterceptor до 3 файлов;
• DELETE /products/:id/image — 204.

В конце TASK.ts письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Файлы<br><span>без дыр</span>',
      sub: 'Защитные заголовки, CORS и лимит запросов — для всего API. Загрузка файлов: проверить размер, тип и настоящее содержимое, сохранить под своим именем.',
      pills: ['helmet', 'CORS', 'throttler · 429', 'FileInterceptor', 'ParseFilePipe', 'randomUUID'],
      console: [['helmet()', 'заголовки', 'element'], ['@Throttle', '429', 'error'], ['fake.png', 'подпись ✗', 'error'], ['../../x.png', 'имя ✂', 'string']],
      input: 'FileInterceptor("file")',
      caption: 'nestjs',
    },
    end: {
      h1: 'Не верим клиенту —<br><em>проверяем.</em>',
      p: 'helmet, CORS и лимиты закрывают типовые атаки. Файл проверяем по размеру, типу и первым байтам, храним под своим именем и не забываем удалять старое.',
      tags: ['app.use(helmet())', 'enableCors({ origin })', '@Throttle', 'ParseFilePipe', 'randomUUID()'],
      next: 'хакатон: Backend MVP.',
    },

    views: {
      // Путь файла: где остановился
      upload(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, U.length - 1)), t = U[i];
        const rows = STAGES.map(([name], k) => {
          const v = t.st[k] || '-';
          return '<div class="lc-stage ' + ({ o: 'ok', x: 'bad', '-': 'off' }[v]) + (k === t.at ? ' now' : '') + '"><b>' + ({ o: '✓', x: '✗', '-': '—' }[v]) + '</b><span>' + h.esc(name) + '</span></div>';
        }).join('');
        return '<div class="pair ns-pair"><div class="pane left"><div class="pane-heading"><span>avatar.controller.ts</span><span>ШАГ ' + (i + 1) + ' / ' + U.length + '</span></div>' + h.codeWindow(CODE, { active: STAGES[t.at][1], caption: 'avatar.controller.ts' }) + h.stepButtons(i, U.length) + '</div>'
          + '<div class="pane right"><div class="cr-req"><span class="caps">файл</span><b>' + h.esc(t.file) + '</b></div>'
          + '<div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>'
          + '<div class="lc-line">' + rows + '</div>'
          + '<div class="ns-res' + (t.err ? ' err' : '') + '"><span class="caps">ответ</span><b>' + h.esc(t.res) + '</b></div></div></div>';
      },
    },

    guess: {
      main: {
        prompt: 'что ответит API?', cols: 4,
        items: [['без файла', '400 File is required', 'error'], ['300 КБ при лимите 100', '400', 'error'], ['текст под именем .png', 'подпись ✗ → 400', 'error'], ['4-й запрос при limit 3', '429', 'error'],
          ['../../x.png', 'сохраним как <uuid>.png', 'string'], ['4 файла при FilesInterceptor(…, 3)', '400', 'error'], ['чужой Origin', 'без CORS-заголовка', 'string'], ['helmet()', 'нет X-Powered-By', 'boolean']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 1, notes: 'NestJS #6. Защита для всего API и загрузка файлов — главный источник дыр в учебных проектах. План: 5 — разминка, 30 — теория и схема, 35 — вместе, 15 — сами, 5 — итог.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>Node #5</em>', lead: 'Express-проект.', minutes: 2,
        code: 'app.use(helmet());\napp.use(cors());\napp.use(express.json());\n\n// фронтенд: http://localhost:5173', question: 'Что не так с cors()?', choices: ['Ничего', 'Разрешает запросы с любого сайта', 'Запрещает все запросы', 'Ломает JSON'], correct: 1,
        explain: 'cors() без origin — всем. В Nest то же: app.enableCors({ origin: [ваш фронтенд] }).', notes: 'Сегодня то же самое — средствами Nest.' },
      { type: 'theory', tag: 'защита', section: 'Защита', title: 'Три строки <em>защиты</em>', lead: 'Настройки HTTP для всего приложения.', minutes: 4,
        code: '// setup.ts — вызываем в main.ts\nexport function setupApp(app: INestApplication) {\n  app.use(helmet());          // защитные заголовки\n  app.enableCors({            // кто может ходить из браузера\n    origin: ["http://localhost:5173"],\n  });\n}\n\n// AppModule — лимит запросов\nimports: [ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }])],\nproviders: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],',
        items: [['helmet', 'Десяток заголовков, убирает X-Powered-By.', 'security headers'], ['CORS', 'Ответ получит JS только с разрешённого сайта.', 'CORS'], ['Throttler', 'Лимит запросов с одного адреса → 429.', 'rate limiting']],
        notes: 'CORS — защита браузера. curl и Postman CORS не проверяют, поэтому лимиты и проверки всё равно нужны.' },
      { type: 'theory', tag: 'лимит', section: 'Защита', title: 'Лимит <em>запросов</em>', lead: 'Защита от перебора паролей и спама.', minutes: 3,
        code: '// общий лимит — 100 в минуту (forRoot)\n\n@Throttle({ default: { limit: 5, ttl: 60_000 } })\n@Post("login")                 // вход — строже\nlogin() {}\n\n@SkipThrottle()\n@Get("health")                 // проверка сервиса — без лимита\nhealth() {}\n\n// 6-й вход за минуту →\n// 429 · ThrottlerException: Too Many Requests',
        items: [['ThrottlerGuard', 'Guard из урока 5 — считает запросы.', 'guard'], ['@Throttle', 'Свой лимит для маршрута.', 'override'], ['429', 'Слишком много запросов — подождите.', 'Too Many Requests']],
        notes: 'Лимит считает и неудачные запросы — это и защищает от перебора.' },
      { type: 'upload', tag: 'путь файла', section: 'Файлы', title: 'Путь <em>файла</em>', lead: 'Нажимайте «Следующий шаг»: какие проверки прошёл файл.', minutes: 7, steps: U.length, notes: 'Главное: размер, тип, подпись и своё имя. Клиенту не верим ни в чём.' },
      { type: 'theory', tag: 'загрузка', section: 'Файлы', title: 'Принять <em>файл</em>', lead: 'Файлы приходят формой multipart/form-data.', minutes: 4,
        code: '@Post("avatar")\n@UseInterceptors(FileInterceptor("file"))   // имя поля формы\nupload(@UploadedFile() file: Express.Multer.File) {\n  file.originalname;   // "me.png" — от клиента!\n  file.mimetype;       // "image/png" — от клиента!\n  file.size;           // 1024\n  file.buffer;         // сами байты (хранение в памяти)\n}\n\n// несколько: FilesInterceptor("files", 3) + @UploadedFiles()\n// фронтенд: form.append("file", input.files[0])',
        items: [['FileInterceptor', 'Multer внутри Nest: принимает файл.', 'multer'], ['buffer', 'Файл в памяти — сохраняем сами.', 'memory storage'], ['От клиента', 'originalname и mimetype может подделать кто угодно.', 'untrusted']],
        notes: 'Для типов Express.Multer.File нужен @types/multer (в tsconfig types).' },
      { type: 'theory', tag: 'проверка', section: 'Файлы', title: 'Проверить <em>файл</em>', lead: 'ParseFilePipe — pipe для файлов.', minutes: 4,
        code: '@UploadedFile(new ParseFilePipe({\n  validators: [\n    new MaxFileSizeValidator({ maxSize: 100 * 1024,\n                               message: "Файл больше 100 КБ" }),\n    new FileTypeValidator({ fileType: /^image\\/(png|jpeg)$/ }),\n  ],\n}))\n\n// то же строителем\nnew ParseFilePipeBuilder()\n  .addFileTypeValidator({ fileType: "application/pdf" })\n  .addMaxSizeValidator({ maxSize: 2 * 1024 * 1024 })\n  .build()',
        items: [['Обязателен', 'Без файла — 400 File is required.', 'fileIsRequired'], ['Размер', 'MaxFileSizeValidator — свой текст ошибки.', 'max size'], ['Тип', 'FileTypeValidator смотрит mimetype от клиента.', 'mimetype']],
        notes: 'FileTypeValidator — наивная проверка, это пишет сама документация Nest. Поэтому дальше — подпись файла.' },
      { type: 'theory', tag: 'подпись', section: 'Хранение', title: 'Подпись <em>файла</em>', lead: 'Первые байты выдают настоящий формат.', minutes: 3,
        code: '// PNG всегда начинается с 89 50 4E 47\n// JPEG — с FF D8 FF\nexport function imageExt(b: Buffer) {\n  if (b[0] === 0x89 && b[1] === 0x50) return ".png";\n  if (b[0] === 0xff && b[1] === 0xd8) return ".jpg";\n  return null;\n}\n\nconst ext = imageExt(file.buffer);\nif (!ext) throw new BadRequestException("Файл не похож на картинку");',
        items: [['Magic bytes', 'Подпись формата в начале файла.', 'magic numbers'], ['Расширение — наше', 'Берём из подписи, а не из имени.', 'derived ext'], ['Не всё', 'Для серьёзных проектов — антивирус и обработка картинок.', 'defense in depth']],
        notes: 'Покажите hex-редактор или xxd: любая PNG начинается одинаково.' },
      { type: 'theory', tag: 'хранение', section: 'Хранение', title: 'Сохранить и <em>отдать</em>', lead: 'Своё имя, своя папка, порядок с удалением.', minutes: 4,
        code: 'const name = randomUUID() + ext;      // не originalname!\nawait writeFile(join(UPLOADS, name), file.buffer);\n\n// открыто всем — картинки\napp.use("/uploads", express.static(UPLOADS));\n\n// по правам — документы\nreturn new StreamableFile(createReadStream(path), {\n  type: "application/pdf",\n  disposition: \'attachment; filename="report.pdf"\',\n});\n\nawait rm(join(UPLOADS, basename(oldUrl)), { force: true });',
        items: [['Случайное имя', '«../../server.png» не выйдет из папки.', 'path traversal'], ['Отдать', 'static — всем; StreamableFile — через свой маршрут с проверками.', 'StreamableFile'], ['Удалять', 'Заменили или удалили запись — удалите и файл.', 'cleanup']],
        notes: 'Хранить файлы на диске сервера — учебный вариант. В проде — облачное хранилище (S3), идея та же.' },
      { type: 'quiz', tag: 'проверка', section: 'Хранение', title: 'Какое <em>имя</em>?', lead: 'Клиент прислал файл с именем «../../.env.png».', minutes: 2,
        code: 'await writeFile(join(UPLOADS, ???), file.buffer);', question: 'Что подставить вместо ???', choices: ['file.originalname', 'randomUUID() + ext', '"avatar.png"', 'Date.now() + file.originalname'], correct: 1,
        explain: 'Своё случайное имя + расширение по подписи. Имя клиента может выйти из папки, «avatar.png» перезапишет чужой файл.', notes: '' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Что <em>ответит</em> API?', lead: 'Ученик отвечает — кликните по карточке.', minutes: 4, notes: 'Главные: подделанный тип, ../ в имени, 429.' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Дыры в загрузке файлов.', minutes: 4, notes: 'Каждый баг — реальная уязвимость.' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>аватар и защита</em>', lead: 'helmet, CORS, лимит, загрузка с проверкой, своё имя и раздача.', minutes: 35, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>документы</em>', lead: 'PDF до 2 МБ, скачивание потоком, удаление с диска, лимит загрузок.', minutes: 15, notes: 'Подглядывать в аватар можно.' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: картинки товаров.' },
    ],

    bugs: [
      { title: 'Имя от клиента', problem: 'Клиент загрузил файл с именем «../../.env» — и сервер записал его мимо папки.', ask: 'Можно ли доверять имени файла?', bad: 'await writeFile(\n  join(UPLOADS, file.originalname),\n  file.buffer);\n// "../../.env" → запись мимо папки', good: 'const name = randomUUID() + ext;\nawait writeFile(join(UPLOADS, name),\n  file.buffer);', why: 'Имя файла — данные от клиента. В нём могут быть «../» и чужие имена.' },
      { title: 'Поверили типу', problem: 'Программу text.exe переименовали в .png — и она прошла проверку.', ask: 'Кто присылает mimetype?', bad: 'new FileTypeValidator({ fileType: /png/ })\n// text.exe → переименовали в .png → прошёл', good: 'const ext = imageExt(file.buffer);\nif (!ext) throw new BadRequestException(…);', why: 'mimetype присылает клиент. Подпись файла подделать сложнее.' },
      { title: 'Нет лимита размера', problem: 'Кто-то загрузил видео на 2 ГБ — сервер чуть не упал по памяти.', ask: 'Чего не хватает загрузке?', bad: '@UploadedFile() file\n// 2 ГБ видео — в память сервера', good: '@UploadedFile(new ParseFilePipe({\n  validators: [new MaxFileSizeValidator(…)],\n}))', why: 'Без лимита один запрос может съесть всю память.' },
      { title: 'Старые файлы копятся', problem: 'Заменили картинку товара, а старые файлы копятся на диске.', ask: 'Что делать со старым файлом?', bad: 'p.image = await this.store(file);\n// прошлая картинка осталась на диске', good: 'const url = await this.store(file);\nawait this.drop(p.image);\np.image = url;', why: 'Запись заменили — файл стал мусором. Диск не резиновый.' },
      { title: 'CORS для всех', problem: 'Ответы API может читать JavaScript любого сайта.', ask: 'Кому нужно разрешать CORS?', bad: 'app.enableCors();\n// любой сайт читает ответы API', good: 'app.enableCors({\n  origin: ["http://localhost:5173"],\n});', why: 'Без origin браузер разрешит JavaScript любого сайта.' },
      { title: 'Лимит не работает', problem: 'Подключили ThrottlerModule, а 1000 запросов подряд — все 200.', ask: 'Кто на самом деле считает запросы?', bad: 'imports: [ThrottlerModule.forRoot([…])]\n// 1000 запросов — все 200', good: 'providers: [\n  { provide: APP_GUARD, useClass: ThrottlerGuard },\n]', why: 'Модуль только хранит настройки. Считает guard — его надо подключить.' },
    ],

    practice: {
      joint: {
        title: 'Аватар и защита', files: 'src/TASK.ts',
        tasks: [
          ['Заголовки', 'helmet', 'НОВОЕ'],
          ['CORS', 'origin', 'свой фронтенд'],
          ['Лимит', 'Throttler', '429'],
          ['Принять', 'FileInterceptor', 'НОВОЕ'],
          ['Проверить', 'ParseFilePipe', 'размер · тип'],
          ['Сохранить', 'randomUUID', 'uploads/'],
          ['Отдать', 'express.static', 'GET'],
          ['Атака', '../../', 'не прошла'],
        ],
      },
      solo: {
        title: 'Документы', files: 'src/TASK.ts',
        tasks: [
          ['PDF', 'ParseFilePipeBuilder', '2 МБ'],
          ['Сохранить', 'randomUUID', 'storage/'],
          ['Список', 'без file', 'GET'],
          ['Скачать', 'StreamableFile', 'attachment'],
          ['Удалить', 'unlink', '204'],
          ['404', 'после удаления', 'проверка'],
          ['Лимит', '@Throttle', '429'],
          ['Итог', 'check:api', '9 строк'],
        ],
      },
    },

    glossary: [
      ['Защитные заголовки', 'security headers', '«хедерс»', 'helmet()'],
      ['Совместное использование ресурсов', 'CORS', '«корс»', 'enableCors'],
      ['Ограничение частоты', 'rate limiting', '«рейт лимит»', 'ThrottlerGuard'],
      ['Слишком много запросов', 'Too Many Requests', '«ту мэни реквестс»', '429'],
      ['Форма с файлами', 'multipart/form-data', '«мультипарт»', 'FormData'],
      ['Загрузка файла', 'file upload', '«аплоуд»', 'FileInterceptor'],
      ['Тип содержимого', 'MIME type', '«майм тайп»', 'image/png'],
      ['Подпись формата', 'magic bytes', '«мэджик байтс»', '89 50 4E 47'],
      ['Выход из папки', 'path traversal', '«пас траверсал»', '../../'],
      ['Уникальный идентификатор', 'UUID', '«ю-ю-ай-ди»', 'randomUUID()'],
      ['Раздача файлов', 'static files', '«статик»', 'express.static'],
      ['Поток файла', 'stream', '«стрим»', 'StreamableFile'],
      ['Скачать как файл', 'attachment', '«аттачмент»', 'Content-Disposition'],
      ['Облачное хранилище', 'object storage', '«эс-три»', 'S3'],
    ],

    summary: [
      ['Защита', 'security', ['`app.use(helmet())`.', '`app.enableCors({ origin: [...] })`.', 'Настройки — в setupApp, вызвать в main.ts.']],
      ['Лимит', 'throttler', ['`ThrottlerModule.forRoot([{ ttl, limit }])`.', '`APP_GUARD` + `ThrottlerGuard`.', '`@Throttle` — строже, `@SkipThrottle` — без.']],
      ['Принять', 'upload', ['`@UseInterceptors(FileInterceptor("file"))`.', '`@UploadedFile() file: Express.Multer.File`.', 'Несколько — `FilesInterceptor("files", 3)`.']],
      ['Проверить', 'validate', ['`ParseFilePipe` или `ParseFilePipeBuilder`.', 'MaxFileSize + FileType.', 'Подпись файла — в сервисе.']],
      ['Хранить', 'storage', ['Имя `randomUUID() + ext`.', 'Заменили — старый файл удалить.', 'Расширение — по подписи.']],
      ['Отдать', 'serve', ['`express.static` — открытые файлы.', '`StreamableFile` — через свой маршрут.', '`attachment` — скачать.']],
    ],
    exceptions: [
      'cors() / enableCors() без origin — разрешено всем сайтам.',
      'ThrottlerModule без APP_GUARD ничего не ограничивает.',
      'Лимит считает и неудачные запросы.',
      'originalname и mimetype присылает клиент — им нельзя верить.',
      'FileTypeValidator смотрит только mimetype — нужна подпись файла.',
      'Без MaxFileSizeValidator большой файл займёт всю память.',
      'Имя на диске — только своё: randomUUID() + ext.',
      'Заменили картинку — удалите старый файл.',
      'Для Express.Multer.File нужен @types/multer в tsconfig types.',
      'helmet по умолчанию запрещает картинки с другого origin — crossOriginResourcePolicy.',
    ],
  };
})();
