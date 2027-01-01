/* NestJS #6. Безопасность и загрузка файлов
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0: цели и главное для итога, две разминки
   голосованием, «без кода» шаблоном движка (посылка на почте), у каждой темы вопрос до объяснения и действие после.
   Сначала файл (принять, проверить, подпись, своё имя), потом защита всего API. Задания прежние.
   23.12 продуман для новичка: каждая тема строится от знакомого (FormData из JS, свой pipe из NestJS #5, Buffer из Node #1,
   helmet/cors/rateLimit из Node #5); «без кода» показывает кирпич в посылке с наклейкой «КНИГА»; «путь файла» перенесён
   после защиты (в нём есть лимит запросов) и стал необязательным.
   01.01: вместо набора кода проект «Стена гифок» (project/), домашнее по программе docs/PRACTICE.md. */
(() => {
  const CODE = '@Post()\n@Throttle({ default: { limit: 3, ttl: 60_000 } })\n@UseInterceptors(FileInterceptor("file"))\nupload(@UploadedFile(new ParseFilePipe({\n  validators: [\n    new MaxFileSizeValidator({ maxSize: 100 * 1024 }),\n    new FileTypeValidator({ fileType: /png|jpeg/ }),\n  ],\n})) file: Express.Multer.File) {\n  return this.avatars.save(file);\n}\n// save: imageExt(file.buffer): null → 400\n//       name = randomUUID() + ext';
  const STAGES = [['лимит запросов', [2]], ['multer: принять файл', [3]], ['файл есть, размер', [4, 6]], ['тип (mimetype)', [7]], ['подпись файла', [12]], ['имя на диске', [13]]];
  // st: o прошёл, x остановил, - не дошли
  const U = [
    { file: 'me.png · image/png · 1 КБ', st: 'oooooo', at: 5, res: '201 · /uploads/3f9c…a1.png', say: 'Хороший файл проходит все проверки и сохраняется под случайным именем.', term: 'file upload' },
    { file: 'без файла', st: 'oox---', at: 2, err: true, res: '400 · File is required', say: 'ParseFilePipe: файл обязателен. Обработчик не вызывался.', term: 'ParseFilePipe' },
    { file: 'notes.txt · text/plain · 20 Б', st: 'ooox--', at: 3, err: true, res: '400 · Validation failed (expected type is /png|jpeg/)', say: 'Тип text/plain не подходит под /png|jpeg/: FileTypeValidator не пропустил.', term: 'FileTypeValidator' },
    { file: 'big.png · image/png · 200 КБ', st: 'oox---', at: 2, err: true, res: '400 · Validation failed (expected size is less than 102400)', say: '200 КБ больше лимита 100 КБ: MaxFileSizeValidator остановил. 102400 это 100 КБ в байтах.', term: 'MaxFileSizeValidator' },
    { file: 'fake.png · image/png · внутри текст', st: 'oooox-', at: 4, err: true, res: '400 · Файл не похож на картинку', say: 'Клиент назвал текст картинкой, и mimetype прошёл. Но первые байты не 89 50: сервис проверил подпись и отказал.', term: 'magic bytes' },
    { file: '../../server.png · image/png · 512 Б', st: 'oooooo', at: 5, res: '201 · /uploads/7b21…0e.png', say: 'Имя от клиента пытается выйти из папки. Мы его не используем: на диске случайное имя.', term: 'path traversal' },
    { file: '4-й запрос за минуту', st: 'x-----', at: 0, err: true, res: '429 · Too Many Requests', say: 'ThrottlerGuard: лимит 3 запроса в минуту исчерпан, до файла дело не дошло.', term: '429 Too Many Requests' },
  ];

  window.LESSON = {
    track: 'nest', n: 6, title: 'Безопасность и загрузка файлов', standard: 2,
    methods: ['helmet', 'enableCors', 'ThrottlerModule', 'ThrottlerGuard', 'Throttle', 'FileInterceptor', 'FilesInterceptor', 'UploadedFile', 'UploadedFiles', 'ParseFilePipe', 'ParseFilePipeBuilder', 'MaxFileSizeValidator', 'FileTypeValidator', 'StreamableFile', 'randomUUID'],
    materials: {
      joint: { title: 'Практика: аватар и защита', files: ['src/TASK.ts', 'src/setup.ts', 'src/app.module.ts', 'src/avatar/avatar.module.ts', 'src/check.ts', 'package.json'] },
      solo: { title: 'Дополнительно: документы', files: ['src/TASK.ts', 'src/setup.ts', 'src/docs/docs.module.ts', 'src/check.ts', 'package.json'] },
      homework: { title: 'Домашнее задание: картинки товаров', files: ['src/TASK.ts', 'src/setup.ts', 'src/app.module.ts', 'src/products/products.module.ts', 'src/products/images.ts', 'src/check.ts', 'package.json'] },
    },
    platform: {
      homework: `«Картинки товаров»

В магазине есть товары, но нет картинок. Вы научите сервер принимать картинку, проверять её размер, тип и первые байты, хранить под случайным именем и отдавать фронтенду. Потом добавите галерею и удаление по ключу.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm start, адрес http://localhost:3000 (после изменений Ctrl+C и снова npm start).
4. Проверка: npm run check:api. Сравните строки с «Проверка:» в src/TASK.ts.
5. Проверка типов: npm run check, должно быть 0 ошибок.

Что нужно сделать (6 шагов):
• защитные заголовки и CORS только для магазина и админки;
• общий лимит: 60 запросов в минуту, проверочный маршрут без лимита;
• картинка товара: размер, тип, первые байты, своё имя, раздача из /images;
• новая картинка вместо старой: прежний файл удалить;
• галерея: до трёх картинок сразу, всё или ничего;
• удаление картинки только с ключом: свой guard.

В шагах написано, какой нужен результат, а код вы пишете сами.

В конце TASK.ts письменно ответьте на 3 вопроса.
Если что-то забыли: презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Принять файл в Nest', 'upload', '`FileInterceptor("file")` и `@UploadedFile()`: имя и тип пишет клиент'],
        ['Проверить размер и тип файла', 'validate', '`ParseFilePipe` с проверками: не прошёл, и ответ 400 без обработчика'],
        ['Узнать формат по первым байтам', 'magic', 'PNG начинается с `89 50`, JPEG с `FF D8`: имя и тип можно подделать'],
        ['Сохранить файл под своим именем', 'store', '`randomUUID() + ext`: имя клиента не выйдет из папки'],
        ['Защитить весь API', 'protect', '`helmet()`, `enableCors({ origin })` и `ThrottlerGuard` с ответом 429'],
      ],
    },
    end: {
      next: 'NestJS #7: хакатон, Backend MVP.',
    },

    // «Без кода» (шаблон движка scene): посылка на почте. Наклейку пишет отправитель (имя и тип файла), почта смотрит, что внутри
    // (размер и первые байты), и кладёт посылку в свою ячейку (своё имя на диске). Рисунки: заклеенная и открытая коробка с одной
    // наклейкой «КНИГА» (внутри кирпич), ячейки почты, редактор с тремя строками, по одной на шаг
    scene: { main: {
      steps: [
        { art: 'box', label: 'Наклейка', sealed: true, alone: true, tag: 'КНИГА', say: 'На посылке наклейка «КНИГА». Её написал отправитель, и почта не знает, правда ли это.' },
        { art: 'xray', label: 'Что внутри', inside: 'brick', tag: 'КНИГА', weight: '3 кг', bad: true, say: 'Почта взвешивает и просвечивает посылку. Под наклейкой «книга» лежит кирпич: такую посылку не примут.' },
        { art: 'cells', label: 'Своя ячейка', title: 'ЯЧЕЙКИ ПОЧТЫ', items: ['А-17', 'Б-03', 'В-42'], mark: 1, nums: false, say: 'Принятую посылку кладут в ячейку, номер которой выбрала почта. Отправитель место не выбирает.' },
        { art: 'editor', label: 'В Nest', ok: true, lines: ['maxSize: 100 * 1024', 'imageExt(file.buffer)', 'randomUUID() + ext'], bad: [3, 0, 18], tip: 'своё имя файла', say: 'Сервер на Nest делает так же: проверяет размер, по первым байтам узнаёт формат и даёт файлу своё имя.' },
      ],
      sum: 'Имени и типу файла от клиента не верят: сервер проверяет файл и даёт своё имя.',
      term: 'file upload — загрузка файла',
    } },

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
      { self: 'Тема урока: загрузка файлов и защита API. Принять файл, проверить размер, тип и настоящий формат, сохранить под своим именем и закрыть весь API заголовками, CORS и лимитом запросов.\n\nНа обложке пять умений: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1, notes: 'Прочитайте вслух пять пунктов. Главная мысль урока: клиенту не верим, проверяем сами.' },
      { self: 'Разминка по уроку Node #5: cors() без настроек разрешает читать ответы API любому сайту.\n\nВ Nest то же самое делают своим методом: app.enableCors({ origin }).',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>CORS</em>', lead: 'Урок Node #5: Express-проект.', minutes: 2,
        code: 'app.use(helmet());\napp.use(cors());\napp.use(express.json());\n\n// фронтенд: http://localhost:5173', question: 'Что не так с cors()?',
        choices: ['Ничего', 'Разрешает запросы с любого сайта', 'Запрещает все запросы', 'Ломает JSON'], correct: 1,
        explain: 'cors() без origin разрешает всем. Разрешать нужно только своему фронтенду: origin со списком адресов.',
        notes: 'Голосование. Сегодня то же самое средствами Nest.' },
      { self: 'Разминка по уроку NestJS #5: pipe работает до обработчика. Бросил исключение, и обработчик не вызывается.\n\nСегодня так же работает ParseFilePipe: проверяет файл до обработчика.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>pipe</em>', lead: 'Урок NestJS #5: свой pipe.', minutes: 2,
        code: 'transform(value: string): number {\n  const id = Number(value);\n  if (id < 1) throw new BadRequestException();\n  return id;\n}\n// GET /notes/-5',
        question: 'Что получит клиент?', choices: ['400, обработчик не вызван', '200 и пустой ответ', '500', '404'], correct: 0,
        explain: 'Pipe остановил запрос до обработчика, и Nest ответил кодом исключения: 400.', notes: 'Голосование.' },
      { self: 'Загрузка файла похожа на посылку на почте. Наклейку пишет отправитель, поэтому почта сама взвешивает и просвечивает посылку и кладёт её в ячейку под своим номером.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Загрузка файла: <em>сервер проверяет сам</em>',
        lead: 'Наклейке на посылке не верят, смотрят внутрь.', minutes: 2,
        notes: 'Без кода. На первом шаге спросите: «на посылке написано "книга", почта поверит?» Пусть ответят, потом второй шаг. На последнем свяжите: наклейка это имя и тип файла, просветить значит посмотреть первые байты, ячейка это своё имя на диске.' },
      { self: 'Проверьте себя до объяснения: клиент прислал файл «me.png» с типом image/png. Можно ли верить имени и типу?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Файлы', title: 'Верить <em>клиенту</em>?', lead: 'Имя и тип файла.', minutes: 2,
        code: '// пришло в запросе:\nfile.originalname   // "me.png"\nfile.mimetype       // "image/png"\nfile.size           // 1024',
        question: 'Можно ли верить имени и типу файла?', choices: ['Нет: их пишет клиент', 'Да: их проверил браузер', 'Только типу', 'Только имени'], correct: 0,
        explain: 'Имя и тип приходят от клиента вместе с файлом. Их можно подделать, поэтому файл проверяем сами.', notes: 'Голосование до объяснения. Спросите тех, кто ответил «да»: кто мешает отправить запрос не из браузера, а из Postman с любым типом?' },
      { self: 'Раньше вы отправляли на сервер JSON. Файл в JSON не положить, поэтому браузер шлёт форму FormData: каждое поле едет в запросе отдельной частью. Такой формат называется multipart/form-data.\n\nНа сервере форму разбирает библиотека multer. В Nest её включает FileInterceptor("file"): он берёт файл из поля file. @UploadedFile() отдаёт объект файла в метод.\n\nВ объекте имя, тип, размер и сами байты (buffer). Имя и тип пишет клиент: им не верим. Несколько файлов принимают FilesInterceptor("files", 3) и @UploadedFiles().',
        id: 'upload', focus: [[3, 7], [11, 12], [9, 10]], type: 'theory', tag: 'тема 1 из 5', section: 'Файлы', title: 'Принять <em>файл</em>',
        lead: 'Файл приходит формой, а не в JSON.', minutes: 3, file: 'app.js · avatar.controller.ts',
        code: '// фронтенд: файл едет в FormData, а не в JSON\nconst form = new FormData();\nform.append("file", input.files[0]);\nfetch("/avatar", { method: "POST", body: form });\n\n@Post("avatar")\n@UseInterceptors(FileInterceptor("file"))  // то же имя поля\nupload(@UploadedFile() file: Express.Multer.File) {\n  file.originalname;  // "me.png": пишет клиент\n  file.mimetype;      // "image/png": пишет клиент\n  file.size;          // 1024 байта\n  file.buffer;        // сами байты файла\n}',
        items: [['FileInterceptor', 'Берёт файл из поля формы.', 'multer — приём файлов'], ['buffer', 'Байты файла в памяти.', 'Buffer — байты'], ['От клиента', 'Имя и тип пишет клиент.', 'untrusted — не доверять']],
        notes: 'Покажите пальцем: имя поля в form.append("file", …) и в FileInterceptor("file") одно. Не совпало: 400 Unexpected field. FileInterceptor импортируют из "@nestjs/platform-express", тип Express.Multer.File даёт пакет @types/multer.' },
      { self: 'Попробуйте сами: примите файл из поля avatar.', type: 'try', tag: 'пропуски', section: 'Файлы', title: 'Примите <em>файл</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// форма отправляет файл\n// в поле "avatar"\n// обработчику нужен\n// объект файла']], file: 'avatar.controller.ts',
        task: 'Что вписать вместо каждого ___?',
        how: '@Post("avatar")\n@UseInterceptors(___("avatar"))\nupload(@___() file: Express.Multer.File) {\n  return { size: file.size };\n}',
        answer: '@Post("avatar")\n@UseInterceptors(FileInterceptor("avatar"))\nupload(@UploadedFile() file: Express.Multer.File) {\n  return { size: file.size };\n}',
        lines: [['FileInterceptor("avatar")', 'принять файл из поля avatar.'], ['@UploadedFile()', 'достать объект файла.']],
        notes: 'Доп. вопрос: «а форма прислала файл в поле file?» Ответ 400 Unexpected field: имя поля должно совпасть.' },
      { self: 'Проверьте себя до объяснения: лимит 100 КБ, а пришёл файл на 300 КБ. Вызовется ли обработчик?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'Размер, тип, подпись', title: 'Файл <em>больше</em> лимита', lead: '300 КБ при лимите 100.', minutes: 1,
        code: '@Post("avatar")\n@UseInterceptors(FileInterceptor("file"))\nupload(@UploadedFile(/* pipe: не больше 100 КБ */) file) {\n  console.log("обработчик вызван");\n  return this.avatars.save(file);\n}\n// пришёл файл на 300 КБ',
        question: 'Напечатает ли сервер «обработчик вызван»?', choices: ['Нет: pipe ответит 400 раньше', 'Да, с файлом', 'Да, с файлом, обрезанным до 100 КБ', 'Нет: ответ 500'], correct: 0,
        explain: 'Проверка файла это pipe, как в уроке NestJS #5: она работает до обработчика. Не прошёл, и клиент получает 400, а console.log не выполняется.', notes: 'Голосование до объяснения. Подсказка тем, кто сомневается: вспомните свой pipe для id.' },
      { self: 'В уроке NestJS #5 вы писали свой pipe: он проверяет значение до обработчика и бросает 400. ParseFilePipe это готовый pipe для файла. В validators пишут список проверок, файл проходит их по порядку.\n\nMaxFileSizeValidator ограничивает размер в байтах: 100 * 1024 это 100 КБ. FileTypeValidator сверяет тип с выражением /png|jpeg/. Файла нет совсем: 400 File is required.\n\nТип пишет клиент, поэтому настоящий формат проверим следующей темой. Тот же pipe можно собрать строителем ParseFilePipeBuilder, он понадобится в дополнительном задании.',
        id: 'validate', focus: [[3, 4], [5, 6], [7, 7]], type: 'theory', tag: 'тема 2 из 5', section: 'Размер, тип, подпись', title: 'Проверить <em>файл</em>',
        lead: 'Готовый pipe для файла.', minutes: 3, file: 'avatar.controller.ts',
        code: '@Post("avatar")\n@UseInterceptors(FileInterceptor("file"))\nupload(@UploadedFile(new ParseFilePipe({\n  validators: [\n    new MaxFileSizeValidator({ maxSize: 100 * 1024,\n      message: "Файл больше 100 КБ" }),\n    new FileTypeValidator({ fileType: /png|jpeg/ }),\n  ],\n})) file: Express.Multer.File) {\n  return this.avatars.save(file);  // дойдёт только проверенный\n}',
        items: [['ParseFilePipe', 'Проверки до обработчика.', 'fileIsRequired — обязателен'], ['Размер', 'В байтах: 100 * 1024 это 100 КБ.', 'max size — предел'], ['Тип', '/png|jpeg/: png или jpeg.', 'MIME type — тип']],
        notes: 'Спросите: «в каком порядке идут проверки?» По списку validators. В NestJS 10.4.5, на котором задания, FileTypeValidator сверяет только mimetype от клиента, поэтому дальше подпись файла. С версии 10.4.16 он смотрит и первые байты, а текст ошибки другой. Спросят про память: файл к этому моменту уже принят целиком, жёсткий предел ставят в FileInterceptor("file", { limits: { fileSize } }), ответ 413 (слайд «Почему не так»).' },
      { self: 'Попробуйте сами: картинка до 100 КБ, только PNG или JPEG.', type: 'try', tag: 'пропуски', section: 'Размер, тип, подпись',
        title: 'Допишите <em>проверки</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// аватар:\n//   не больше 100 КБ\n//   только png или jpeg\n// иначе 400']], file: 'avatar.controller.ts',
        task: 'Что вписать вместо каждого ___?',
        how: '@UploadedFile(new ParseFilePipe({\n  validators: [\n    new ___({ maxSize: 100 * 1024 }),\n    new ___({ fileType: /png|jpeg/ }),\n  ],\n})) file: Express.Multer.File',
        answer: '@UploadedFile(new ParseFilePipe({\n  validators: [\n    new MaxFileSizeValidator({ maxSize: 100 * 1024 }),\n    new FileTypeValidator({ fileType: /png|jpeg/ }),\n  ],\n})) file: Express.Multer.File',
        lines: [['MaxFileSizeValidator', 'размер в байтах: 100 * 1024.'], ['FileTypeValidator', 'тип по выражению /png|jpeg/.']],
        notes: 'Доп. вопрос: «а файла нет совсем?» ParseFilePipe ответит 400 File is required.' },
      { self: 'Проверьте себя до объяснения: программу переименовали в photo.png, тип image/png. Пройдёт ли FileTypeValidator?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Размер, тип, подпись', title: 'Переименовали <em>файл</em>', lead: 'Не картинка под именем .png.', minutes: 2,
        code: 'new FileTypeValidator({ fileType: /png|jpeg/ })\n\n// пришло:\n// originalname: "photo.png"\n// mimetype:     "image/png"\n// внутри: программа, не картинка',
        question: 'Пройдёт ли проверку типа?', choices: ['Да: тип пишет клиент', 'Нет: Nest откроет файл', 'Нет: браузер не даст', 'Ответ 500'], correct: 0,
        explain: 'Тип пишет клиент: браузер берёт его из расширения .png. Чтобы узнать настоящий формат, смотрят первые байты файла.', notes: 'Голосование до объяснения. Речь о версии 10.4.5 из заданий. Спросят про новые: с 10.4.16 FileTypeValidator сам смотрит и байты, но расширение для имени всё равно берут из подписи.' },
      { self: 'Помните урок Node.js #1: readFile без "utf8" вернул Buffer, ряд байтов. Node показывает каждый байт двумя знаками от 00 до ff. В file.buffer лежит такой же Buffer.\n\nУ каждого формата свои первые байты, их называют подписью. PNG всегда начинается с 89 50 4E 47, JPEG с FF D8 FF. Текст, переименованный в fake.png, начинается с букв: 68 65 это «he».\n\nВ коде b[0] это первый байт. 0x89 это тот же байт 89 из вывода: приставка 0x значит, что число записано так же, как Node показывает байты (шестнадцатеричная запись, hex). Без 0x было бы обычное число восемьдесят девять. imageExt берёт расширение из подписи, а не из имени. Не картинка: 400 до сохранения.',
        id: 'magic', focus: [[1, 3], [5, 9], [11, 12]], type: 'theory', tag: 'тема 3 из 5', section: 'Размер, тип, подпись', title: 'Подпись <em>файла</em>',
        lead: 'Первые байты выдают настоящий формат.', minutes: 3, file: 'image-ext.ts',
        code: 'console.log(file.buffer);\n// me.png:    <Buffer 89 50 4e 47 0d 0a 1a 0a …>\n// fake.png:  <Buffer 68 65 6c 6c 6f …>  это «hello»\n\nexport function imageExt(b: Buffer) {\n  if (b[0] === 0x89 && b[1] === 0x50) return ".png";\n  if (b[0] === 0xff && b[1] === 0xd8) return ".jpg";\n  return null;                          // не картинка\n}\n\nconst ext = imageExt(file.buffer);\nif (!ext) throw new BadRequestException("Не картинка");',
        items: [['Подпись', 'Первые байты: у PNG 89 50.', 'magic bytes — подпись'], ['0x89', 'Байт 89 из вывода Buffer.', 'hex — запись байта'], ['Своё расширение', 'По подписи, а не по имени.', 'BadRequestException — 400']],
        notes: 'Покажите в терминале: xxd me.png | head -1 (в Windows: Format-Hex me.png | Select-Object -First 1). Любая PNG начинается одинаково. Спросят, зачем 0x: без него 89 это восемьдесят девять, а с ним байт из вывода (137). Переводить не нужно: байты сравнивают в той же записи, в какой их показал Buffer.' },
      { self: 'Проверьте себя: что вернёт imageExt, если файл начинается с байтов 25 50 44 46?', type: 'quiz', vote: true, tag: 'проверка',
        section: 'Размер, тип, подпись', title: 'Чья <em>подпись</em>?', lead: '25 50 44 46 это «%PDF».', minutes: 2,
        code: '// первые байты файла «photo.png»:\n// 25 50 44 46  (это «%PDF»)\n\nconst ext = imageExt(file.buffer);', question: 'Что вернёт imageExt?',
        choices: ['null, и ответ 400', '".png"', '".jpg"', '".pdf"'], correct: 0,
        explain: 'Первый байт 25, а не 89 и не ff: это не PNG и не JPEG, а PDF. imageExt вернёт null, и сервис ответит 400.', notes: 'Голосование. Те, кто выбрал «.png», смотрели на имя файла: спросите, что проверяет imageExt.' },
      { self: 'Проверьте себя до объяснения: клиент прислал файл с именем «../../.env.png». Под каким именем сохранить?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Хранение', title: 'Какое <em>имя</em>?', lead: 'Клиент прислал «../../.env.png».', minutes: 1,
        code: 'await writeFile(join(UPLOADS, ???), file.buffer);', question: 'Что подставить вместо ???',
        choices: ['file.originalname', 'randomUUID() + ext', '"avatar.png"', 'Date.now() + file.originalname'], correct: 1,
        explain: 'Своё случайное имя и расширение по подписи. «..» значит «папка выше»: имя клиента уведёт запись из uploads. «avatar.png» одно на всех, и новый файл затрёт чужой.',
        notes: 'Голосование до объяснения. Нарисуйте на доске папки: проект → uploads, и куда ведут два «..».' },
      { self: 'Имя файлу даёт сервер: randomUUID() из node:crypto возвращает случайную строку вида 3f9c2b1e-7d4a-…, совпадений не бывает. Расширение берём из подписи. Так «../../» из имени клиента не выйдет из папки, а файлы не затрут друг друга. Папки сначала нет: mkdir создаёт её, а с recursive: true не ругается, если папка уже есть. Без папки writeFile упадёт, и клиент получит 500.\n\nЗаменили картинку: старый файл удаляем. basename оставляет от адреса только имя файла, force: true не даёт ошибки, если файла уже нет.\n\nКартинки отдают всем через express.static. Документы отдают своим маршрутом через StreamableFile: файл идёт по частям, а attachment просит браузер скачать его.',
        id: 'store', focus: [[4, 6], [7, 8], [11, 14]], type: 'theory', tag: 'тема 4 из 5', section: 'Хранение', title: 'Сохранить и <em>отдать</em>',
        lead: 'Своё имя, удалить старое, отдать.', minutes: 3, file: 'avatars.service.ts · setup.ts',
        code: 'async save(file: Express.Multer.File, oldUrl?: string) {\n  const ext = imageExt(file.buffer);\n  if (!ext) throw new BadRequestException("Не картинка");\n  const name = randomUUID() + ext;     // "3f9c2b1e-….png"\n  await mkdir(UPLOADS, { recursive: true });  // папки ещё нет\n  await writeFile(join(UPLOADS, name), file.buffer);\n  if (oldUrl)                          // была старая картинка\n    await rm(join(UPLOADS, basename(oldUrl)), { force: true });\n  return "/uploads/" + name;\n}\n// setup.ts: папку видно всем по адресу /uploads/…\napp.use("/uploads", express.static(UPLOADS));\nreturn new StreamableFile(createReadStream(path), {  // документ\n  disposition: \'attachment; filename="report.pdf"\' });',
        items: [['randomUUID()', 'Случайное имя внутри своей папки.', 'path traversal — выход из папки'], ['rm старого', 'Замена: старый файл удалить.', 'cleanup — уборка'], ['Отдать', 'static всем, StreamableFile маршрутом.', 'StreamableFile — по частям']],
        notes: 'Спросите: «почему не Date.now() + originalname?» В имени клиента остаются «../». На диске сервера это учебный вариант, в настоящих проектах облачное хранилище (S3), идея та же.' },
      { self: 'Проверьте себя: товару заменили картинку. Что сделать со старым файлом?', type: 'quiz', vote: true, tag: 'проверка', section: 'Хранение',
        title: 'Старая <em>картинка</em>', lead: 'Замена картинки товара.', minutes: 2,
        code: 'const old = product.image;   // "/uploads/3f9c…a1.png"\nproduct.image = await this.avatars.save(file);\n// а старый файл?',
        question: 'Что сделать со старым файлом?', choices: ['Удалить с диска', 'Оставить на всякий случай', 'Переименовать', 'Ничего, удалится сам'],
        correct: 0, explain: 'Сам файл не удалится: на него больше никто не ссылается, и на диске копится мусор. Передайте старый адрес в save, он удалит файл через rm.', notes: 'Голосование.' },
      { self: 'Проверьте себя до объяснения: пароль подбирают перебором, 1000 попыток в минуту. Что поможет?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'Защита', title: 'Перебор <em>паролей</em>', lead: '1000 попыток входа в минуту.', minutes: 2,
        code: 'POST /auth/login  { "password": "000001" }  401\nPOST /auth/login  { "password": "000002" }  401\nPOST /auth/login  { "password": "000003" }  401\n…  1000 раз в минуту',
        question: 'Что поможет против перебора?', choices: ['Лимит запросов: 429', 'helmet()', 'CORS', 'ParseFilePipe'], correct: 0,
        explain: 'Лимит считает запросы с одного адреса. Шестизначных паролей миллион: при 1000 попыток в минуту их переберут за 17 часов, при лимите 5 в минуту за 139 дней.',
        notes: 'Голосование до объяснения. Посчитайте вместе: 1 000 000 / 1000 = 1000 минут, около 17 часов; 1 000 000 / 5 = 200 000 минут, около 139 дней.' },
      { self: 'В уроке Node.js #5 вы защищали Express тремя строками: helmet, cors и rateLimit. В Nest идея та же.\n\nhelmet() тот же: ставит защитные заголовки и убирает X-Powered-By. CORS включает app.enableCors({ origin }): ответы читает только JavaScript вашего фронтенда.\n\nЛимит делает ThrottlerModule: forRoot хранит настройки (ttl это окно в миллисекундах, 60_000 это минута; limit это сколько запросов). Считает запросы ThrottlerGuard, его подключают через APP_GUARD, как guard из урока NestJS #5. Лишний запрос получит 429. @Throttle делает лимит строже, @SkipThrottle убирает.\n\nCORS это защита браузера: curl и Postman его не проверяют.',
        id: 'protect', focus: [[1, 4], [6, 8], [9, 14]], type: 'theory', tag: 'тема 5 из 5', section: 'Защита', title: 'Защита <em>всего API</em>',
        lead: 'Как в Express, только средствами Nest.', minutes: 3, file: 'main.ts · app.module.ts',
        code: '// было в Express (урок Node.js #5)\napp.use(helmet());\napp.use(cors({ origin: ["http://localhost:5173"] }));\napp.use(rateLimit({ windowMs: 60_000, limit: 100 }));\n\n// стало в Nest. main.ts:\napp.use(helmet());                // защитные заголовки\napp.enableCors({ origin: ["http://localhost:5173"] });\n// app.module.ts: лимит для всех маршрутов\nThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }])\n{ provide: APP_GUARD, useClass: ThrottlerGuard }\n// над входом строже, над /health без лимита\n@Throttle({ default: { limit: 5, ttl: 60_000 } })\n@SkipThrottle()',
        items: [['Было', 'Три строки из Node.js #5.', 'security headers — заголовки'], ['Стало', 'helmet и enableCors в main.ts.', 'CORS — чужие сайты'], ['ThrottlerGuard', 'Лишний запрос получит 429.', 'rate limiting — лимит']],
        notes: 'Сравните две половины: что было в Express и что стало в Nest. Главная ловушка: ThrottlerModule без APP_GUARD подключён, но ничего не считает. Спросите: «почему /health без лимита?» Его опрашивает хостинг каждые несколько секунд.' },
      { self: 'Закрепим весь урок: что ответит API на каждый запрос? Подумайте и только потом откройте карточку.', type: 'guess', demo: 'main', tag: 'игра',
        section: 'Защита', title: 'Что <em>ответит</em> API?', lead: 'Файлы и лимит вместе.', minutes: 2, notes: 'Главные: подделанный тип и 429. На карточке helmet спросите, зачем прятать X-Powered-By: не подсказывать, на чём сервер.' },
      { optional: true, self: 'Пройдите по шагам весь путь файла: лимит запросов, приём файла, размер, тип, подпись и имя на диске. На каждом шаге видно, какая проверка остановила файл и что получил клиент.', type: 'upload', tag: 'путь файла', section: 'Защита', title: 'Путь <em>файла</em>', lead: 'Нажимайте «Следующий шаг»: какие проверки прошёл файл.', minutes: 2, steps: U.length, notes: 'Если осталось время. Перед каждым шагом спрашивайте: «где остановится этот файл?» Главное: размер, тип, подпись и своё имя. Клиенту не верим ни в чём.' },
      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Дыры в загрузке файлов.', minutes: 3,
        notes: 'Каждая ошибка это настоящая уязвимость. Спрашивайте: «что сможет сделать злоумышленник?»' },
      { type: 'type', project: 'Стена гифок', tag: 'проект урока', section: 'Практика', title: 'Проект <em>«Стена гифок»</em>', lead: 'Печатаете проверки, и на стене остаются только настоящие гифки.', minutes: 13, self: 'Нажмите «Собрать проект»: код печатают поверх бледного образца, а ответы сервера видны рядом после каждого шага. Ответы записаны с настоящего запуска. В конце проект можно скачать, открыть стену на http://localhost:3000 и повесить на неё свою гифку.', notes: 'Каждый печатает в своём темпе. На слайде видно, сколько собрал каждый. Ждать всех не нужно: не успели, продолжат дома с того же места. После второго шага спросите: «почему у двух котов один адрес?» Оба файла называются cat.gif, и второй затёр первый. После третьего: «почему текст Шутника прошёл проверку типа?» Тип написал сам клиент, поэтому дальше смотрим первые байты.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm start. Во втором терминале npm run check:api.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>аватар и защита</em>',
        lead: 'helmet, CORS, лимит, загрузка с проверкой, подпись, своё имя и раздача.', minutes: 22, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nДальше самостоятельная работа. Домашнее задание ждёт в кабинете.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: документы. PDF до 2 МБ, скачивание потоком, удаление с диска и лимит загрузок.\n\nПосле каждого шага проверяйте запросом. В конце npm run check:api.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>документы</em>',
        lead: 'PDF до 2 МБ, скачивание потоком, удаление с диска, лимит загрузок.', minutes: 10,
        notes: 'Для тех, кто сделал практику урока раньше. Подглядывать в аватар можно. Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'Имя от клиента', file: 'avatars.service.ts', problem: 'Клиент загрузил файл с именем «../../.env», и сервер записал его мимо папки.', ask: 'Можно ли доверять имени файла?', bad: 'await writeFile(\n  join(UPLOADS, file.originalname),\n  file.buffer);\n// "../../.env" → запись мимо папки', good: 'const name = randomUUID() + ext;\nawait writeFile(join(UPLOADS, name),\n  file.buffer);', why: 'Имя файла пишет клиент. В нём могут быть «../» и чужие имена.' },
      { title: 'Поверили типу', file: 'avatar.controller.ts', problem: 'Программу app.exe переименовали в photo.png, и она прошла проверку.', ask: 'Кто присылает mimetype?', bad: 'new FileTypeValidator({ fileType: /png/ })\n// app.exe → photo.png → прошёл', good: 'const ext = imageExt(file.buffer);\nif (!ext) throw new BadRequestException(…);', why: 'mimetype присылает клиент. Первые байты файла выдают настоящий формат.' },
      { title: 'Нет предела размера', file: 'avatar.controller.ts', problem: 'Кто-то загрузил видео на 2 ГБ, и у сервера кончилась память.', ask: 'Чего не хватает загрузке?', bad: '@UseInterceptors(FileInterceptor("file"))\nupload(@UploadedFile() file) {}\n// 2 ГБ видео целиком в память', good: '@UseInterceptors(FileInterceptor("file", {\n  limits: { fileSize: 1024 * 1024 },  // 413\n}))\nupload(@UploadedFile(new ParseFilePipe({\n  validators: [new MaxFileSizeValidator(…)],\n})) file) {}', why: 'Пока multer принимает файл, он копит его в памяти. limits обрывает приём на пределе (413), MaxFileSizeValidator проверяет уже принятый файл (400).' },
      { title: 'Старые файлы копятся', file: 'products.service.ts', problem: 'Заменили картинку товара, а старые файлы копятся на диске.', ask: 'Что делать со старым файлом?', bad: 'p.image = await this.avatars.save(file);\n// прошлая картинка осталась на диске', good: 'p.image = await this.avatars.save(file, p.image);\n// save удалит старый файл через rm', why: 'На старый файл больше никто не ссылается: это мусор на диске.' },
      { title: 'CORS для всех', file: 'main.ts', problem: 'Ответы API может читать JavaScript любого сайта.', ask: 'Кому нужно разрешать CORS?', bad: 'app.enableCors();\n// любой сайт читает ответы API', good: 'app.enableCors({\n  origin: ["http://localhost:5173"],\n});', why: 'Без origin браузер разрешит JavaScript любого сайта.' },
      { title: 'Лимит не работает', problem: 'Подключили ThrottlerModule, а 1000 запросов подряд получают 200.', ask: 'Кто на самом деле считает запросы?', bad: 'imports: [ThrottlerModule.forRoot([…])]\n// 1000 запросов, все 200', good: 'providers: [\n  { provide: APP_GUARD, useClass: ThrottlerGuard },\n]', why: 'Модуль только хранит настройки. Считает guard, его надо подключить.' },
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
          ['Сохранить', 'imageExt · randomUUID', 'uploads/'],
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
      ['Шестнадцатеричная запись', 'hex', '«хекс»', '0x89'],
      ['Выход из папки', 'path traversal', '«пас траверсал»', '../../'],
      ['Уникальный идентификатор', 'UUID', '«ю-ю-ай-ди»', 'randomUUID()'],
      ['Раздача файлов', 'static files', '«статик»', 'express.static'],
      ['Поток файла', 'stream', '«стрим»', 'StreamableFile'],
      ['Скачать как файл', 'attachment', '«аттачмент»', 'Content-Disposition'],
      ['Облачное хранилище', 'object storage', '«эс-три»', 'S3'],
    ],

    summary: [
      ['Защита', 'security', ['`app.use(helmet())`.', '`app.enableCors({ origin: [...] })`.', 'Настройки в setupApp, вызвать в main.ts.']],
      ['Лимит', 'throttler', ['`ThrottlerModule.forRoot([{ ttl, limit }])`.', '`APP_GUARD` + `ThrottlerGuard`.', '`@Throttle` строже, `@SkipThrottle` без лимита.']],
      ['Принять', 'upload', ['`@UseInterceptors(FileInterceptor("file"))`.', '`@UploadedFile() file: Express.Multer.File`.', 'Несколько: `FilesInterceptor("files", 3)`.']],
      ['Проверить', 'validate', ['`ParseFilePipe` или `ParseFilePipeBuilder`.', 'MaxFileSize + FileType.', 'Подпись файла проверяет сервис.']],
      ['Хранить', 'storage', ['Имя `randomUUID() + ext`.', 'Заменили: старый файл удалить.', 'Расширение по подписи.']],
      ['Отдать', 'serve', ['`express.static`: открытые файлы.', '`StreamableFile`: через свой маршрут.', '`attachment`: скачать файлом.']],
    ],
    exceptions: [
      'cors() и enableCors() без origin разрешают всем сайтам.',
      'ThrottlerModule без APP_GUARD ничего не ограничивает.',
      'Лимит считает и неудачные запросы.',
      'originalname и mimetype присылает клиент: им нельзя верить.',
      'FileTypeValidator в NestJS 10.4.5 смотрит только mimetype, с версии 10.4.16 ещё и первые байты. Расширение берите из подписи.',
      'MaxFileSizeValidator проверяет уже принятый файл. Предел в памяти: FileInterceptor("file", { limits: { fileSize } }), ответ 413.',
      'Имя на диске только своё: randomUUID() + ext.',
      'Папки для файлов сначала нет: mkdir(UPLOADS, { recursive: true }) перед writeFile, иначе ответ 500.',
      'Заменили картинку: удалите старый файл.',
      'Для Express.Multer.File нужен @types/multer в tsconfig types.',
      'helmet по умолчанию не даёт показывать картинки на другом origin: настройка crossOriginResourcePolicy.',
    ],
  };
})();
