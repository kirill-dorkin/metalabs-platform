/* NestJS #6. Безопасность и загрузка файлов
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0: цели и главное для итога, две разминки
   голосованием, «без кода» шаблоном движка (посылка на почте), у каждой темы вопрос до объяснения и действие после.
   Сначала файл (принять, проверить, подпись, своё имя), потом защита всего API. Свой вид «путь файла» оставлен в теме подписи. Задания прежние. */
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
    track: 'nest', n: 6, title: 'Безопасность и загрузка файлов', standard: 2,
    methods: ['helmet', 'enableCors', 'ThrottlerModule', 'ThrottlerGuard', 'Throttle', 'FileInterceptor', 'FilesInterceptor', 'UploadedFile', 'UploadedFiles', 'ParseFilePipe', 'ParseFilePipeBuilder', 'MaxFileSizeValidator', 'FileTypeValidator', 'StreamableFile', 'randomUUID'],
    materials: {
      joint: { title: 'Практика: аватар и защита', files: ['src/TASK.ts', 'src/setup.ts', 'src/app.module.ts', 'src/avatar/avatar.module.ts', 'src/check.ts', 'package.json'] },
      solo: { title: 'Дополнительно: документы', files: ['src/TASK.ts', 'src/setup.ts', 'src/docs/docs.module.ts', 'src/check.ts', 'package.json'] },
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

    // «Без кода» (шаблон движка scene): посылка на почте, наклейке не верят, проверяют и кладут в свою ячейку; файл в Nest так же
    scene: { main: { steps: [{ art: 'box', label: 'Наклейка', sealed: true, alone: true, tag: 'КНИГА', say: 'На посылке наклейка «КНИГА». Её написал отправитель, и это только его слова.' }, { art: 'board', label: 'Проверка', screen: true, title: 'ПРОВЕРКА', rows: [['Вес', '1 кг ✓'], ['Внутри', 'кирпич ✗']], bad: 2, say: 'Посылку взвешивают и просвечивают. Внутри кирпич, а на наклейке «книга»: такую не примут.' }, { art: 'cells', label: 'Своя ячейка', title: 'ЯЧЕЙКИ ПОЧТЫ', items: ['А-17', 'Б-03', 'В-42'], mark: 1, nums: false, say: 'Принятую посылку кладут в ячейку под номером почты, а не туда, куда просил отправитель.' }, { art: 'editor', label: 'NestJS', ok: true, lines: ['ParseFilePipe(…)', 'name = randomUUID() + ext;'], bad: [2, 7, 25], tip: 'своё имя файла', say: 'В Nest так же: размер и тип проверяет ParseFilePipe, формат видно по первым байтам, а имя файлу даём своё.' }], sum: 'Файлу от клиента не верят: проверяют размер, формат и дают своё имя.', term: 'file upload — загрузка файла' } },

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
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Загрузка файла: <em>посылка на почте</em>',
        lead: 'Наклейке не верят, проверяют сами.', minutes: 2,
        notes: 'Без кода. Спросите: «на посылке написано "книга", почта поверит?» Нет: взвесит и просветит.' },
      { self: 'Проверьте себя до объяснения: клиент прислал файл «me.png» с типом image/png. Можно ли верить имени и типу?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Файлы', title: 'Верить <em>клиенту</em>?', lead: 'Имя и тип файла.', minutes: 2,
        code: '// пришло в запросе:\nfile.originalname   // "me.png"\nfile.mimetype       // "image/png"\nfile.size           // 1024',
        question: 'Можно ли верить имени и типу файла?', choices: ['Нет: их пишет клиент', 'Да: их проверил браузер', 'Только типу', 'Только имени'], correct: 0,
        explain: 'Имя и тип приходят от клиента вместе с файлом. Их можно подделать, поэтому файл проверяем сами.', notes: 'Голосование до объяснения.' },
      { self: 'Файл приходит формой multipart/form-data. FileInterceptor("file") принимает его из поля file, а @UploadedFile() даёт объект файла.\n\nВ нём имя, тип, размер и сами байты. Имя и тип пишет клиент: им не верим.\n\nНесколько файлов принимает FilesInterceptor.',
        id: 'upload', focus: [[2, 2], [7, 7], [4, 5]], type: 'theory', tag: 'тема 1 из 5', section: 'Файлы', title: 'Принять <em>файл</em>',
        lead: 'Файлы приходят формой multipart/form-data.', minutes: 2, file: 'avatar.controller.ts',
        code: '@Post("avatar")\n@UseInterceptors(FileInterceptor("file"))  // поле формы\nupload(@UploadedFile() file: Express.Multer.File) {\n  file.originalname;  // "me.png": от клиента!\n  file.mimetype;      // "image/png": от клиента!\n  file.size;          // 1024\n  file.buffer;        // сами байты в памяти\n}\n// несколько: FilesInterceptor("files", 3)\n//            и @UploadedFiles()\n// фронтенд: form.append("file", input.files[0])',
        items: [['FileInterceptor', 'Принимает файл из поля формы.', 'multer — приём файлов'], ['buffer', 'Файл в памяти: сохраняем сами.', 'memory storage — в памяти'], ['От клиента', 'Имя и тип подделает кто угодно.', 'untrusted — не доверять']],
        notes: 'Внутри FileInterceptor библиотека multer. Для типа Express.Multer.File нужен пакет @types/multer.' },
      { self: 'Попробуйте сами: примите файл из поля avatar.', type: 'try', tag: 'пропуски', section: 'Файлы', title: 'Примите <em>файл</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// форма отправляет файл\n// в поле "avatar"\n// обработчику нужен\n// объект файла']], file: 'avatar.controller.ts',
        task: 'Что вписать вместо каждого ___?',
        how: '@Post("avatar")\n@UseInterceptors(___("avatar"))\nupload(@___() file: Express.Multer.File) {\n  return { size: file.size };\n}',
        answer: '@Post("avatar")\n@UseInterceptors(FileInterceptor("avatar"))\nupload(@UploadedFile() file: Express.Multer.File) {\n  return { size: file.size };\n}',
        lines: [['FileInterceptor("avatar")', 'принять файл из поля avatar.'], ['@UploadedFile()', 'достать объект файла.']],
        notes: 'Доп. вопрос: «а форма прислала файл в поле file?» Ответ 400 Unexpected field: имя поля должно совпасть.' },
      { self: 'Проверьте себя до объяснения: лимит 100 КБ, а пришёл файл на 300 КБ. Вызовется ли обработчик?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'Размер, тип, подпись', title: 'Файл <em>больше</em> лимита', lead: '300 КБ при лимите 100.', minutes: 2,
        code: '@Post("avatar")\n@UseInterceptors(FileInterceptor("file"))\nupload(@UploadedFile(проверка: до 100 КБ) file) {\n  return this.avatars.save(file);\n}\n// пришёл файл 300 КБ',
        question: 'Вызовется ли обработчик?', choices: ['Нет: ответ 400 раньше', 'Да, с файлом', 'Да, без файла', 'Ответ 500'], correct: 0,
        explain: 'Проверка файла это pipe: она работает до обработчика. Не прошёл, и клиент получает 400.', notes: 'Голосование до объяснения.' },
      { self: 'ParseFilePipe это pipe для файлов: проверяет файл до обработчика. Без файла ответ 400 File is required.\n\nMaxFileSizeValidator ограничивает размер, FileTypeValidator проверяет тип. Тип пишет клиент: настоящий формат проверим следующей темой.\n\nТо же можно собрать строителем ParseFilePipeBuilder.',
        id: 'validate', focus: [[1, 1], [3, 4], [5, 5]], type: 'theory', tag: 'тема 2 из 5', section: 'Размер, тип, подпись', title: 'Проверить <em>файл</em>',
        lead: 'ParseFilePipe: pipe для файлов.', minutes: 2, file: 'avatar.controller.ts',
        code: '@UploadedFile(new ParseFilePipe({\n  validators: [\n    new MaxFileSizeValidator({ maxSize: 100 * 1024,\n      message: "Файл больше 100 КБ" }),\n    new FileTypeValidator({ fileType: /png|jpeg/ }),\n  ],\n})) file: Express.Multer.File\n\n// то же строителем\nnew ParseFilePipeBuilder()\n  .addFileTypeValidator({ fileType: "application/pdf" })\n  .addMaxSizeValidator({ maxSize: 2 * 1024 * 1024 })\n  .build()',
        items: [['Обязателен', 'Без файла: 400 File is required.', 'fileIsRequired — обязателен'], ['Размер', 'MaxFileSizeValidator со своим текстом.', 'max size — предел'], ['Тип', 'FileTypeValidator смотрит тип от клиента.', 'MIME type — тип']],
        notes: 'В NestJS 10, на котором задания, FileTypeValidator проверяет mimetype от клиента. Поэтому дальше подпись файла.' },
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
        explain: 'Тип пишет клиент, и он написал image/png. Чтобы узнать настоящий формат, смотрят первые байты файла.', notes: 'Голосование до объяснения.' },
      { self: 'У каждого формата есть подпись: первые байты файла. PNG всегда начинается с 89 50 4E 47, JPEG с FF D8 FF.\n\nПроверяем подпись сами и берём расширение из неё, а не из имени. Не похоже на картинку: 400.\n\nВ больших проектах добавляют антивирус и пересборку картинки.',
        id: 'magic', focus: [[1, 2], [3, 7], [9, 11]], type: 'theory', tag: 'тема 3 из 5', section: 'Размер, тип, подпись', title: 'Подпись <em>файла</em>',
        lead: 'Первые байты выдают настоящий формат.', minutes: 3, file: 'image-ext.ts',
        code: '// PNG всегда начинается с 89 50 4E 47\n// JPEG с FF D8 FF\nexport function imageExt(b: Buffer) {\n  if (b[0] === 0x89 && b[1] === 0x50) return ".png";\n  if (b[0] === 0xff && b[1] === 0xd8) return ".jpg";\n  return null;\n}\n\nconst ext = imageExt(file.buffer);\nif (!ext)\n  throw new BadRequestException("Не картинка");',
        items: [['Подпись', 'Первые байты формата.', 'magic bytes — подпись'], ['Расширение наше', 'Из подписи, а не из имени.', 'derived ext — своё'], ['Не похоже', 'Ответ 400 до сохранения.', 'BadRequestException — 400']],
        notes: 'Покажите в терминале: xxd me.png | head -1. Любая PNG начинается одинаково.' },
      { self: 'Пройдите по шагам путь файла: лимит запросов, приём файла, размер, тип, подпись и имя на диске. На каждом шаге видно, какая проверка остановила файл и что получил клиент.', type: 'upload', tag: 'путь файла', section: 'Размер, тип, подпись', title: 'Путь <em>файла</em>', lead: 'Нажимайте «Следующий шаг»: какие проверки прошёл файл.', minutes: 2, steps: U.length, notes: 'Главное: размер, тип, подпись и своё имя. Клиенту не верим ни в чём.' },
      { self: 'Проверьте себя: что вернёт imageExt, если файл начинается с байтов 25 50 44 46?', type: 'quiz', vote: true, tag: 'проверка',
        section: 'Размер, тип, подпись', title: 'Чья <em>подпись</em>?', lead: '25 50 44 46 это «%PDF».', minutes: 2,
        code: '// первые байты файла «photo.png»:\n// 25 50 44 46  (это «%PDF»)\n\nconst ext = imageExt(file.buffer);', question: 'Что вернёт imageExt?',
        choices: ['null, и ответ 400', '".png"', '".jpg"', '".pdf"'], correct: 0,
        explain: 'Это не PNG и не JPEG: подпись PDF. imageExt вернёт null, и сервис ответит 400.', notes: 'Голосование.' },
      { self: 'Проверьте себя до объяснения: клиент прислал файл с именем «../../.env.png». Под каким именем сохранить?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Хранение', title: 'Какое <em>имя</em>?', lead: 'Клиент прислал «../../.env.png».', minutes: 2,
        code: 'await writeFile(join(UPLOADS, ???), file.buffer);', question: 'Что подставить вместо ???',
        choices: ['file.originalname', 'randomUUID() + ext', '"avatar.png"', 'Date.now() + file.originalname'], correct: 1,
        explain: 'Своё случайное имя и расширение по подписи. Имя клиента может выйти из папки, а «avatar.png» перезапишет чужой файл.',
        notes: 'Голосование до объяснения.' },
      { self: 'Имя файлу даём своё: randomUUID() и расширение по подписи. Так «../../» не выйдет из папки, а файлы не перезапишут друг друга.\n\nКартинки отдают всем через express.static. Документы отдают своим маршрутом с проверками через StreamableFile.\n\nЗаменили или удалили запись: удалите и старый файл.',
        id: 'store', focus: [[1, 2], [4, 9], [11, 11]], type: 'theory', tag: 'тема 4 из 5', section: 'Хранение', title: 'Сохранить и <em>отдать</em>',
        lead: 'Своё имя, своя папка, старое удалить.', minutes: 2, file: 'avatars.service.ts',
        code: 'const name = randomUUID() + ext;     // не originalname!\nawait writeFile(join(UPLOADS, name), file.buffer);\n\napp.use("/uploads", express.static(UPLOADS)); // всем\n\nreturn new StreamableFile(createReadStream(path), {\n  type: "application/pdf",                     // по правам\n  disposition: \'attachment; filename="report.pdf"\',\n});\n\nawait rm(join(UPLOADS, basename(oldUrl)), { force: true });',
        items: [['Случайное имя', '«../../» не выйдет из папки.', 'path traversal — выход из папки'], ['Отдать', 'static всем, StreamableFile по правам.', 'StreamableFile — поток'], ['Удалить старое', 'Заменили запись: удалите файл.', 'cleanup — уборка']],
        notes: 'На диске сервера это учебный вариант. В настоящих проектах облачное хранилище (S3), идея та же.' },
      { self: 'Проверьте себя: товару заменили картинку. Что сделать со старым файлом?', type: 'quiz', vote: true, tag: 'проверка', section: 'Хранение',
        title: 'Старая <em>картинка</em>', lead: 'Замена картинки товара.', minutes: 2,
        code: 'const old = product.image;   // "/uploads/3f9c…a1.png"\nproduct.image = await this.store(file);\n// а старый файл?',
        question: 'Что сделать со старым файлом?', choices: ['Удалить с диска', 'Оставить на всякий случай', 'Переименовать', 'Ничего, удалится сам'],
        correct: 0, explain: 'Сам файл не удалится: на диске копится мусор. После замены удаляют старый файл через rm.', notes: 'Голосование.' },
      { self: 'Проверьте себя до объяснения: пароль подбирают перебором, 1000 попыток в минуту. Что поможет?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'Защита', title: 'Перебор <em>паролей</em>', lead: '1000 попыток входа в минуту.', minutes: 2,
        code: 'POST /auth/login  { "password": "000001" }  401\nPOST /auth/login  { "password": "000002" }  401\nPOST /auth/login  { "password": "000003" }  401\n…  1000 раз в минуту',
        question: 'Что поможет против перебора?', choices: ['Лимит запросов: 429', 'helmet()', 'CORS', 'ParseFilePipe'], correct: 0,
        explain: 'Лимит считает запросы с одного адреса. Шестая попытка за минуту получит 429, и перебор растянется на годы.',
        notes: 'Голосование до объяснения.' },
      { self: 'Три настройки закрывают весь API. helmet() ставит защитные заголовки. enableCors({ origin }) разрешает читать ответы только своему фронтенду.\n\nThrottlerGuard для всех считает запросы с одного адреса: лишний получит 429. @Throttle делает лимит строже, @SkipThrottle убирает.\n\nCORS это защита браузера: curl и Postman его не проверяют.',
        id: 'protect', focus: [[2, 3], [5, 6], [8, 11]], type: 'theory', tag: 'тема 5 из 5', section: 'Защита', title: 'Защита <em>всего API</em>',
        lead: 'Заголовки, CORS и лимит запросов.', minutes: 3, file: 'main.ts · app.module.ts',
        code: '// main.ts\napp.use(helmet());                // защитные заголовки\napp.enableCors({ origin: ["http://localhost:5173"] });\n// app.module.ts: лимит для всех\nThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }])\n{ provide: APP_GUARD, useClass: ThrottlerGuard }\n\n@Throttle({ default: { limit: 5, ttl: 60_000 } })\n@Post("login")                    // вход строже\n@SkipThrottle()\n@Get("health")                    // без лимита',
        items: [['helmet', 'Защитные заголовки одной строкой.', 'security headers — заголовки'], ['CORS', 'Ответы читает только свой фронтенд.', 'CORS — чужие сайты'], ['Лимит', 'Лишний запрос получит 429.', 'rate limiting — лимит']],
        notes: 'ThrottlerGuard это guard из урока 5: без APP_GUARD модуль подключён, но не считает.' },
      { self: 'Закрепим весь урок: что ответит API на каждый запрос? Подумайте и только потом откройте карточку.', type: 'guess', demo: 'main', tag: 'игра',
        section: 'Защита', title: 'Что <em>ответит</em> API?', lead: 'Файлы и лимит вместе.', minutes: 2, notes: 'Главные: подделанный тип и 429.' },
      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Дыры в загрузке файлов.', minutes: 3,
        notes: 'Каждая ошибка это настоящая уязвимость. Спрашивайте: «что сможет сделать злоумышленник?»' },
      { type: 'type', tag: 'на время', section: 'Практика', title: 'Печатаем <em>код</em>', lead: 'Код из тем урока: наберите его сами и сравните с прошлым разом.', minutes: 5, self: "Нажмите на код и печатайте прямо по нему, пока идёт время. Ещё не набранное — бледное, набранное верно — ярким цветом, ошибка — красным. Раскладка — английская. Отступы в начале строк можно не ставить. Результат — знаков в минуту: в следующий раз сравните с собой.", notes: 'Выберите время на код (− и +) и нажмите «Старт» — у всех пойдёт время; самим печатать не нужно. Под кодом видно, кто сколько набрал. «Закончить» — остановить раньше, «Следующий код» — дальше. Цель — привычка печатать код быстро, а не соревнование: результат каждый видит только свой.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm start. Во втором терминале npm run check:api.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>аватар и защита</em>',
        lead: 'helmet, CORS, лимит, загрузка с проверкой, своё имя и раздача.', minutes: 30, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока. Дальше самостоятельная работа и домашнее задание.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное. Потом тест урока.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: документы. PDF до 2 МБ, скачивание потоком, удаление с диска и лимит загрузок.\n\nПосле каждого шага проверяйте запросом. В конце npm run check:api.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>документы</em>',
        lead: 'PDF до 2 МБ, скачивание потоком, удаление с диска, лимит загрузок.', minutes: 10,
        notes: 'Для тех, кто сделал практику урока раньше. Подглядывать в аватар можно. Не успели: по желанию дома.' },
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
