/* Node.js #5. Валидация, ошибки и безопасность
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0.
   23.12 продуман заново для новичков: пять тем (схема, проверка тела, числа из адреса, защита, секреты и ошибки), у каждой
   «Как думаете» карточками до объяснения и действие после; «без кода» про образец брони вместо охраны (охрана уже была
   в Node #4). Ворота «кто остановит запрос» и типичные ошибки необязательные: движок покажет их, если останется время.
   Задания практики и домашнее задание прежние. */
(() => {
  const CODE = 'app.use(helmet());\napp.use(cors({ origin: config.origins }));\napp.use(express.json({ limit: "10kb" }));\n\nconst DrinkSchema = z.object({\n  title: z.string().trim().min(2, "Минимум 2 символа"),\n  price: z.number().int().positive("Цена больше 0"),\n});\n\napp.post("/menu", writeLimit, requireKey, validateBody(DrinkSchema), create);\n\nfunction errorHandler(err, req, res, next) {\n  if (err.type === "entity.parse.failed") return res.status(400)…;\n  if (err.type === "entity.too.large") return res.status(413)…;\n  if (err instanceof HttpError) return res.status(err.status)…;\n  res.status(500).json({ error: "Ошибка сервера" });\n}';
  const GATES = ['helmet', 'cors', 'json()', 'частота', 'ключ', 'схема', 'маршрут'];
  // g: на каждых воротах ok / stop / '' ; who: кто прислал
  const G = [
    { req: 'POST /menu · ключ ✓\n{"title":"Флэт уайт","price":260}', g: ['ok', 'ok', 'ok', 'ok', 'ok', 'ok', 'ok'], line: [1, 10], res: '201 · Флэт уайт', code: 201, extra: '+ защитные заголовки helmet',
      say: 'Хороший запрос проходит все ворота. Каждое звено проверяет своё и отдаёт дальше, как middleware в Node #4.', term: 'defense in depth — защита слоями' },
    { req: 'POST /menu\n{oops', g: ['ok', 'ok', 'stop', '', '', '', ''], line: [3, 13], res: '400 · Неверный JSON', code: 400, extra: 'сервер не упал',
      say: '`express.json()` не смог разобрать тело и передал ошибку дальше. Обработчик узнал её по `err.type` и ответил 400, а не 500.', term: 'malformed JSON — испорченный JSON' },
    { req: 'POST /menu\n{"title":"xxxxxxxx… 2 МБ"}', g: ['ok', 'ok', 'stop', '', '', '', ''], line: [3, 14], res: '413 · Слишком большой запрос', code: 413, extra: 'память сервера цела',
      say: '`limit: "10kb"`: тело больше 10 КБ сервер не читает, а обработчик ошибок отвечает 413. Без лимита один запрос в 2 МБ занимает память сервера.', term: 'payload limit — лимит размера тела' },
    { req: '11-й POST за минуту', g: ['ok', 'ok', 'ok', 'stop', '', '', ''], line: [10], res: '429 · Слишком много запросов', code: 429, extra: 'бот остановлен',
      say: '`rateLimit` считает запросы с одного IP-адреса: 10 в минуту. 11-й получает 429, и перебор паролей или спам упираются в него.', term: 'rate limiting — лимит частоты' },
    { req: 'POST /menu · без ключа', g: ['ok', 'ok', 'ok', 'ok', 'stop', '', ''], line: [10], res: '401 · Нужен ключ API', code: 401, extra: 'до данных не дошёл',
      say: 'Ключа нет, и дальше запрос не идёт. Проверка схемы даже не началась: чужие запросы не тратят силы сервера.', term: '401 Unauthorized — нужен ключ' },
    { req: 'POST /menu · ключ ✓\n{"title":"Ф","price":-5}', g: ['ok', 'ok', 'ok', 'ok', 'ok', 'stop', ''], line: [5, 6, 7, 10], res: '400 · title: Минимум 2 символа; price: Цена больше 0', code: 400, extra: 'обе ошибки сразу',
      say: 'Схема zod нашла обе ошибки и назвала каждое поле. Форма на сайте подсветит оба поля сразу.', term: 'schema validation — проверка по схеме' },
    { req: 'GET /menu\nOrigin: https://evil.example', g: ['ok', 'ok', 'ok', '', '', '', 'ok'], line: [2], res: '200 · без Access-Control-Allow-Origin', code: 200, extra: 'браузер не отдаст ответ чужой странице',
      say: '`cors` запрос не останавливает: сервер отвечает, но не разрешает чужому сайту читать ответ. Ответ прячет браузер.', term: 'CORS — доступ с других сайтов' },
    { req: 'GET /boom', g: ['ok', 'ok', 'ok', '', '', '', 'stop'], line: [16], res: '500 · Ошибка сервера', code: 500, extra: 'подробности в журнале, клиенту общий текст',
      say: 'Внутренняя ошибка: клиент получает общий текст. Пароль от базы или путь к файлу в ответе подсказали бы, как атаковать.', term: 'information leakage — утечка сведений' },
  ];

  window.LESSON = {
    track: 'node', n: 5, title: 'Валидация, ошибки и безопасность', standard: 2,
    methods: ['z', 'object', 'string', 'number', 'coerce', 'safeParse', 'infer', 'transform', 'regex', 'helmet', 'cors', 'rateLimit', 'json', 'use', 'status'],
    materials: {
      joint: { title: 'Практика: надёжное меню', files: ['src/app.ts', 'src/check.ts', 'src/main.ts', 'package.json'] },
      solo: { title: 'Дополнительно: надёжная обратная связь', files: ['src/app.ts', 'src/check.ts', 'src/main.ts', 'package.json'] },
      homework: { title: 'Домашнее задание: надёжный API', files: ['src/app.ts', 'src/check.ts', 'src/main.ts', 'package.json'] },
    },
    platform: {
      homework: `«Надёжный API»

API бронирования столиков, которому не страшны кривые запросы: настройки и ключ из окружения, CORS только для своего фронтенда, ключ на изменения, схемы zod для тела, строки запроса и параметров, конфликт времени (409), 400 на кривой JSON, 500 без подробностей, helmet, лимит запросов и 404.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm run dev — http://localhost:3000
4. Проверка: во втором терминале npm run check:api — сравните строки с «Проверка:».
5. ТЗ — в src/app.ts. Проверка типов: npm run check.

Что нужно сделать (10 шагов):
• config.ts: ключ и разрешённые адреса из process.env;
• cors, requireKey, helmet, rateLimit;
• схемы zod: тело, ?строка, :id — с понятными текстами;
• 409 при занятом времени, 400 на кривой JSON;
• 500 без подробностей, 404.

В конце app.ts письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение: главное по теме одной строкой, его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Описать форму данных схемой zod', 'zod', 'Схема `z.object` задаёт поля, их типы и тексты ошибок'],
        ['Проверить тело запроса до обработчика', 'validate', 'Не прошло схему: ответ 400 и текст ошибки у каждого поля'],
        ['Проверить числа из адреса запроса', 'coerce', 'Из адреса всё приходит строкой, `z.coerce.number()` делает число'],
        ['Защитить сервер заголовками, CORS и лимитами', 'security', '`helmet`, `cors` для своих сайтов, лимит размера тела и частоты'],
        ['Убрать секреты из кода и ответов сервера', 'secrets', 'Ключ берут из `process.env`, клиенту при ошибке только общий текст'],
      ],
    },
    end: {
      next: 'NestJS #1: всё это с готовой архитектурой: модули, контроллеры, сервисы и DTO.',
    },

    // «Без кода» (шаблон движка scene): бланк брони сверяют с образцом, с ошибкой возвращают, принятый идёт дальше;
    // сервер так же сверяет запрос со схемой. Охрану на входе не берём: она была в «без кода» Node #4 (посты middleware)
    scene: { main: { steps: [
      { art: 'form', label: 'Образец брони', title: 'ОБРАЗЕЦ', rows: [['Имя', 'буквами'], ['Гостей', 'число 1–8'], ['Время', 'ЧЧ:ММ']], say: 'У администратора кафе есть образец брони: имя буквами, гостей числом от 1 до 8, время как 19:00.' },
      { art: 'form', label: 'Бланк с ошибкой', title: 'БРОНЬ', rows: [['Имя', 'Айдай'], ['Гостей', 'много'], ['Время', '']], bad: [2, 3], stamp: 'ВЕРНУТЬ', say: 'Бланк сверяют с образцом: «много» не число, время пустое. Бланк возвращают и называют обе строки.' },
      { art: 'form', label: 'Бронь принята', title: 'БРОНЬ', rows: [['Имя', 'Айдай'], ['Гостей', '4'], ['Время', '19:00']], stamp: 'ПРИНЯТО', say: 'Исправленный бланк приняли. Официант готовит столик на четверых и уже не перепроверяет бланк.' },
      { art: 'editor', label: 'Сервер', ok: true, lines: ['const Booking = z.object({', '  guests: z.number(),', '});'], bad: [2, 10, 20], tip: 'образец', say: 'На сервере образец это схема zod. Запрос сверяют с ней на входе, обработчик получает только проверенное.' },
    ], sum: 'Схема это образец данных: сервер сверяет с ней каждый запрос на входе.', term: 'validation — проверка данных по схеме' } },

    guess: {
      // угадываем ДО объяснения: у каждой карточки свой вопрос; код не длиннее 4 строк; ответы проверены на zod 3.23
      zod: {
        prompt: 'пройдёт проверку?', cols: 2, file: 'schemas.ts',
        items: [
          ['z.number().safeParse(250).success', 'true', 'boolean', 'Что вернёт?', '250 это число: проверка пройдена, `success` равен `true`.'],
          ['z.number().safeParse("250").success', 'false', 'boolean', 'Что вернёт?', '`"250"` в кавычках это строка. Ручная проверка `price > 0` её пропускала, схема нет.'],
          ['z.string().trim().min(2)\n  .safeParse("  Ф  ").success', 'false', 'boolean', 'Что вернёт?', '`trim()` обрезал пробелы по краям, осталась одна буква. А `min(2)` требует хотя бы две.'],
          ['z.object({ title: z.string() })\n  .safeParse({ title: "Чай", admin: true })\n  .data', '{ title: "Чай" }', 'object', 'Что в data?', 'Поля `admin` в схеме нет, и в `data` его не будет: лишнее zod выбрасывает.'],
        ],
      },
      validate: {
        prompt: 'что ответит сервер?', cols: 2, file: 'app.ts',
        items: [
          ['// POST /menu, тело:\n{ "title": "Раф", "price": 280 }', '201', 'number', 'Какой статус?', 'Тело совпало со схемой: `validateBody` пропустил запрос дальше, к `create`.'],
          ['// POST /menu, тело:\n{ "title": "Ф", "price": -5 }', '400', 'number', 'Какой статус?', 'Обе строки не по схеме. В ответе обе ошибки сразу: у `title` и у `price`.'],
          ['// POST /menu, тело:\n{ "title": "  Раф  ", "price": 280 }', '"Раф"', 'string', 'Какой title получит create?', '`trim()` в схеме обрезал пробелы, а `validateBody` положил проверенные данные в `req.body`.'],
          ['// POST /menu, тело:\n{ "price": 280 }', 'title: Required', 'string', 'Что будет в fields?', 'Поля нет, и zod пишет своё «Required». Свой текст задают в схеме: `z.string({ required_error: "Нужно название" })`.'],
        ],
      },
      coerce: {
        prompt: 'пройдёт проверку?', cols: 2, file: 'menu.routes.ts',
        items: [
          ['// GET /menu?max=250\nz.object({ max: z.number() })\n  .safeParse(req.query).success', 'false', 'boolean', 'Что вернёт?', 'Из адреса всё приходит строкой: в `req.query.max` лежит `"250"`, а не число.'],
          ['// GET /menu?max=250\nz.object({ max: z.coerce.number() })\n  .safeParse(req.query).data', '{ max: 250 }', 'object', 'Что в data?', '`coerce` сначала делает из строки число, потом проверяет его.'],
          ['// GET /menu/abc\nz.coerce.number()\n  .safeParse(req.params.id).success', 'false', 'boolean', 'Что вернёт?', '`Number("abc")` даёт `NaN`, это не число. Проверка не пройдена, клиент получит 400.'],
          ['// GET /menu/7.5\nz.coerce.number().int()\n  .safeParse(req.params.id).success', 'false', 'boolean', 'Что вернёт?', '7.5 число, но не целое: `int()` его не пропустит.'],
        ],
      },
      security: {
        prompt: 'кто остановит?', cols: 2, file: 'app.ts',
        items: [
          ['// бот шлёт POST /orders\n// 1000 раз за минуту', 'rateLimit, 429', 'string', 'Кто остановит?', '`rateLimit` считает запросы с одного IP-адреса. После лимита отвечает 429: слишком много запросов.'],
          ['// POST /orders\n// тело запроса 5 МБ', 'limit, 413', 'string', 'Кто остановит?', '`express.json({ limit })` не читает тело больше лимита, и сервер отвечает 413.'],
          ['// страница evil.example:\nfetch("http://localhost:3000/orders")', 'cors', 'string', 'Кто не отдаст ответ?', 'Сервер не разрешил этот сайт в `origin`, и браузер не отдаст его странице ответ.'],
          ['// в каждом ответе сервера:\n// X-Powered-By: Express', 'helmet', 'string', 'Кто уберёт?', '`helmet` убирает эту подпись и ставит заголовки защиты: подсказок для атаки меньше.'],
        ],
      },
    },

    views: {
      // Ворота защиты: кто останавливает запрос
      guard(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, G.length - 1)), t = G[i];
        const gates = GATES.map((n, k) => '<div class="gd-gate ' + (t.g[k] || 'idle') + '"><b>' + n + '</b><span>' + (t.g[k] === 'ok' ? '✓' : t.g[k] === 'stop' ? '✋ стоп' : '') + '</span></div>' + (k < GATES.length - 1 ? '<i class="gd-arr">→</i>' : '')).join('');
        return '<div class="pair gd-pair"><div class="pane left"><div class="pane-heading"><span>app.ts</span><span>ШАГ ' + (i + 1) + ' / ' + G.length + '</span></div>' + h.codeWindow(CODE, { caption: 'app.ts', active: t.line }) + h.stepButtons(i, G.length) + '</div>'
          + '<div class="pane right"><div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>'
          + '<div class="gd-req"><span class="caps">запрос</span><pre>' + h.esc(t.req) + '</pre></div>'
          + '<div class="gd-gates">' + gates + '</div>'
          + '<div class="gd-res ' + (t.code < 300 ? 'ok' : 'err') + '"><span class="caps">ответ</span><b>' + h.esc(t.res) + '</b><em>' + h.esc(t.extra) + '</em></div></div></div>';
      },
    },

    slides: [
      { self: 'Тема урока: API, который не ломают кривые запросы. Сервер сверяет данные со схемой, отвечает понятными ошибками, защищается от лишних запросов и не держит ключи в коде.\n\nНа обложке пять умений: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1, notes: 'Прочитайте вслух пять пунктов. Последний урок блока Node.js: дальше NestJS, и там всё это пригодится в готовом виде.' },
      { self: 'Разминка по урокам Node #3 и #4: ручная проверка тела пропустила title: 42 и цену строкой "100". Проверка была, но проверяла не то.\n\nСегодня проверяем форму данных целиком, схемой.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>проверку</em>', lead: 'Ручная проверка тела.', minutes: 2,
        code: 'const { title, price } = req.body;\nif (!title || !(price > 0)) {\n  return res.status(400).json({ error: "Нужны поля" });\n}\n// пришло: { "title": 42, "price": "100" }',
        question: 'Что произойдёт?', choices: ['400', '201 с title: 42', 'Ошибка 500', '404'], correct: 1,
        explain: '42 непустое, а "100" > 0 даёт true: проверка пройдена, и в базу уйдёт мусор. Проверять нужно и тип, а не только наличие.',
        notes: 'Голосование. Спросите тех, кто выбрал 400: какое из условий должно было сработать? Ни одно: JavaScript сравнил строку "100" с числом.' },
      { self: 'Разминка по уроку Node #4: ошибку из middleware отдают дальше через next(err), и её ловит общий обработчик ошибок.\n\nСегодня в этот обработчик придут ошибки express.json(), а проверка данных будет отвечать 400.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>next(err)</em>', lead: 'Урок Node #4: ошибки в одном месте.',
        minutes: 2, question: 'Как из middleware отдать ошибку 400 в общий обработчик?',
        choices: ['next(new HttpError(400, msg))', 'throw 400', 'return 400', 'res.end(400)'], correct: 0,
        explain: 'next с ошибкой пропускает остальные middleware и вызывает обработчик с четырьмя аргументами.', notes: 'Голосование. Напомните: обработчик ошибок стоит последним в app.ts.' },
      { self: 'Проверка данных похожа на бронь столика по бланку. У администратора есть образец: что и как писать в каждой строке.\n\nБланк с ошибкой возвращают и называют все неверные строки. Принятый бланк идёт в работу, и его больше не перепроверяют.\n\nСервер так же: схема zod это образец, запрос сверяют с ней на входе.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Проверка данных: <em>сверка с образцом</em>',
        lead: 'Как бронь столика в кафе.', minutes: 2, notes: 'Без кода. Спросите: «почему официант не пересчитывает гостей сам?» Бланк уже сверили на входе. Так и обработчик маршрута: ему приходят только проверенные данные.' },

      // ── Тема 1. Схема zod
      { self: 'Это новая запись, её ещё не объясняли. z.number() значит «число», z.string() значит «строка», safeParse сверяет значение с описанием.\n\nПодумайте, что получится, и только потом откройте карточку: под ответом будет объяснение.',
        type: 'guess', demo: 'zod', tag: 'как думаете', section: 'zod', title: 'Пройдёт <em>проверку</em>?',
        lead: 'z.number(): число, z.string(): строка, safeParse: сверить с описанием.', minutes: 2,
        notes: 'Пусть 2–3 человека скажут версии до открытия. На второй карточке вспомните разминку: ручная проверка "100" > 0 пропустила строку.' },
      { self: 'Раньше проверку писали руками: if на каждое поле, и легко забыть про тип. Теперь форму данных описывают один раз схемой zod: какие поля, какого типа, какой длины. Тексты ошибок пишут прямо в схеме, в скобках: min(2, "Минимум 2 символа"), positive("Цена больше 0"). А invalid_type_error это текст на случай, когда пришёл не тот тип.\n\nz.infer даёт тип TypeScript из той же схемы: описывать форму дважды не нужно.\n\nsafeParse сверяет данные со схемой и ничего не бросает: возвращает success и data или error со списком полей.',
        id: 'zod', focus: [[3, 7], [8, 8], [10, 13]], type: 'theory', tag: 'тема 1 из 5', section: 'zod', title: 'Схема <em>zod</em>',
        lead: 'Форма данных одним описанием.', minutes: 3, file: 'schemas.ts',
        code: 'import { z } from "zod";\n\nexport const DrinkSchema = z.object({\n  title: z.string().trim().min(2, "Минимум 2 символа"),\n  price: z.number({ invalid_type_error: "Нужно число" })\n    .int().positive("Цена больше 0"),\n});\nexport type DrinkInput = z.infer<typeof DrinkSchema>;\n\n// пришло: { "title": "Ф", "price": "250" }\nconst result = DrinkSchema.safeParse(req.body);\nresult.success;   // false\nresult.error;     // ошибки у title и price: «Минимум 2 символа», «Нужно число»',
        items: [['z.object', 'Поля: тип, длина, текст ошибки.', 'schema — схема'], ['z.infer', 'Тип TypeScript из той же схемы.', 'type inference — вывод типа'], ['safeParse', 'Не бросает: `success` и `data` или `error`.', 'parse — разбор']],
        notes: 'Читайте цепочку слева направо: строка, обрезать пробелы, минимум 2. int() значит целое, positive() значит больше 0. zod ставят командой npm i zod, в практике он уже в package.json. Спросите: «что даёт схема вместо if на каждое поле?» Тип не забыть, и все ошибки приходят сразу.' },
      { self: 'Попробуйте сами: опишите схему брони столика. Такая же схема будет в домашнем задании.', type: 'try', tag: 'пропуски', section: 'zod',
        title: 'Схема <em>брони</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// бронь столика:\n//   name: строка, минимум 2 буквы\n//   guests: целое число от 1 до 8\n// тип брони взять из схемы']], file: 'schemas.ts',
        task: 'Что вписать вместо каждого ___?',
        how: 'const BookingSchema = z.___({\n  name: z.___().trim().min(2, "Минимум 2 буквы"),\n  guests: z.___().int().min(1).max(8, "Не больше 8 гостей"),\n});\ntype Booking = z.___<typeof BookingSchema>;',
        answer: 'const BookingSchema = z.object({\n  name: z.string().trim().min(2, "Минимум 2 буквы"),\n  guests: z.number().int().min(1).max(8, "Не больше 8 гостей"),\n});\ntype Booking = z.infer<typeof BookingSchema>;',
        lines: [['z.object', 'объект и его поля.'], ['z.string(), z.number()', 'тип поля, дальше ограничения.'], ['z.infer', 'тип TypeScript из той же схемы.']],
        notes: 'Доп. вопрос: «гостей пришло строкой "4": пройдёт?» Нет: z.number() ждёт число. Это частая ошибка фронтенда, поле формы отдаёт строку.' },

      // ── Тема 2. Проверка тела запроса
      { self: 'Маршрут POST /menu проверяет тело схемой DrinkSchema из прошлой темы: title от 2 символов, price целое больше 0.\n\nПодумайте, что ответит сервер на каждое тело, и только потом откройте карточку.',
        type: 'guess', demo: 'validate', tag: 'как думаете', section: 'Тело запроса', title: 'Что <em>ответит</em> сервер?',
        lead: 'app.post("/menu", validateBody(DrinkSchema), create)', minutes: 2,
        notes: 'Последняя карточка подводит к текстам ошибок: «Required» по-английски клиенту не поможет, свой текст пишут в схеме.' },
      { self: 'В Node #4 фабрика validate проверяла тело вашей функцией. Теперь проверяет схема: validateBody получает любую схему zod (тип z.ZodTypeAny) и возвращает middleware.\n\nНе прошло: ответ 400 и поле fields. flatten().fieldErrors собирает ошибки по полям, у каждого поля свой текст. Форма на сайте подсветит нужные поля.\n\nПроверка в форме на сайте сервер не защищает: запрос можно отправить и без сайта, напрямую.\n\nПрошло: в req.body кладут проверенные данные (пробелы уже обрезаны) и вызывают next(). Обработчик маршрута получает только чистое.',
        id: 'validate', focus: [[3, 9], [10, 11], [14, 14]], type: 'theory', tag: 'тема 2 из 5', section: 'Тело запроса', title: 'Проверка <em>тела запроса</em>',
        lead: 'Одна фабрика на все маршруты.', minutes: 3, file: 'validate.ts',
        code: 'export const validateBody = (schema: z.ZodTypeAny): RequestHandler =>\n  (req, res, next) => {\n    const result = schema.safeParse(req.body);\n    if (!result.success) {\n      return res.status(400).json({\n        error: "Ошибка в данных",\n        fields: result.error.flatten().fieldErrors,\n      });\n    }\n    req.body = result.data;   // дальше только проверенное\n    next();\n  };\n\napp.post("/menu", validateBody(DrinkSchema), create);',
        items: [['400 и fields', 'У каждого поля свой текст ошибки.', 'field errors — ошибки полей'], ['result.data', 'Проверенное, пробелы обрезаны.', 'sanitized — очищенные'], ['validateBody', 'Одна на все маршруты: меняется схема.', 'middleware factory — фабрика']],
        notes: 'flatten().fieldErrors собирает ошибки по полям: { title: ["Минимум 2 символа"], price: ["Цена больше 0"] }. Спросите: «почему 400, а не 500?» Ошибся клиент, сервер в порядке.' },
      { self: 'Попробуйте сами: допишите проверку тела брони. Не прошло: 400, прошло: дальше чистые данные.', type: 'try', tag: 'пропуски', section: 'Тело запроса',
        title: 'Проверьте <em>бронь</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// POST /bookings:\n//   тело сверить со схемой\n//   не прошло: ошибка клиента, ошибки полей\n//   прошло: дальше чистые данные']], file: 'validate.ts',
        task: 'Что вписать вместо каждого ___?',
        how: 'const result = BookingSchema.___(req.body);\nif (!result.___) {\n  return res.status(___).json({\n    fields: result.error.flatten().fieldErrors,\n  });\n}\nreq.body = result.___;\nnext();',
        answer: 'const result = BookingSchema.safeParse(req.body);\nif (!result.success) {\n  return res.status(400).json({\n    fields: result.error.flatten().fieldErrors,\n  });\n}\nreq.body = result.data;\nnext();',
        lines: [['safeParse', 'сверяет и не бросает.'], ['success', 'false, если хоть одно поле не по схеме.'], ['400', 'ошибка клиента: прислал не то.'], ['result.data', 'проверенные данные дальше по цепочке.']],
        notes: 'Доп. вопрос: «а если забыть next()?» Запрос повиснет, как в Node #4.' },

      // ── Тема 3. Числа из адреса
      { self: 'Адрес запроса это текст. Подумайте, что придёт в req.query и req.params, пройдёт ли проверку число, и только потом откройте карточку.',
        type: 'guess', demo: 'coerce', tag: 'как думаете', section: 'Числа из адреса', title: 'Число <em>из адреса</em>?',
        lead: 'coerce: новое слово, его ещё не объясняли. Угадайте по карточкам.', minutes: 2,
        notes: 'Первая карточка: почти все скажут true. Покажите в браузере /menu?max=250 и console.log(req.query): там "250" в кавычках.' },
      { self: 'Всё, что пришло в адресе запроса, это строки: ?max=250 даёт "250", а /menu/7 даёт "7".\n\nz.coerce.number() сначала делает из строки число, потом проверяет его, как обычный z.number(). Из "abc" число не выйдет, и проверка не пройдёт.\n\n.optional() значит: параметр можно не писать.',
        id: 'coerce', focus: [[1, 2], [4, 8], [10, 13]], type: 'theory', tag: 'тема 3 из 5', section: 'Числа из адреса', title: 'Числа <em>из адреса</em>',
        lead: 'Строку из адреса делаем числом и проверяем.', minutes: 3, file: 'menu.routes.ts',
        code: '// GET /menu/7         req.params = { id: "7" }\n// GET /menu?max=250   req.query  = { max: "250" }\n\nexport const IdParams = z.object({\n  id: z.coerce.number().int().positive(),\n});\nIdParams.safeParse(req.params).data;   // { id: 7 }\n// /menu/abc: success false, ответ 400\n\nexport const MenuQuery = z.object({\n  max: z.coerce.number().positive().optional(),\n});\n// /menu без ?max тоже проходит: max нет',
        items: [['Строки', '`req.query` и `req.params`: `"7"`, а не `7`.', 'query string — строка запроса'], ['z.coerce', 'Строку в число, потом проверка.', 'coercion — приведение типа'], ['.optional()', '`?max` можно не писать.', 'optional — необязательное']],
        notes: 'В практике проверенный req.query кладут в res.locals.query: TypeScript не даст положить числа в req.query, там по типам только строки (а в Express 5 req.query только для чтения). Тело (req.body) приходит из JSON с настоящими числами, там coerce не нужен.' },
      { self: 'Попробуйте сами: проверьте id из адреса и ответьте на ошибку данных.', type: 'try', tag: 'пропуски', section: 'Числа из адреса',
        title: 'Проверьте <em>id</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// /menu/:id:\n//   id приходит строкой\n//   нужно целое число больше 0\n// ошибка данных: статус клиента']], file: 'menu.ts',
        task: 'Что вписать вместо каждого ___?',
        how: 'const Id = z.object({\n  id: z.___.number().int().positive(),\n});\nconst r = Id.safeParse(req.params);\nif (!r.success)\n  return res.status(___).json({ error: "id" });',
        answer: 'const Id = z.object({\n  id: z.coerce.number().int().positive(),\n});\nconst r = Id.safeParse(req.params);\nif (!r.success)\n  return res.status(400).json({ error: "id" });',
        lines: [['z.coerce', 'строку из адреса в число.'], ['400', 'ошибка клиента: прислал не то.']],
        notes: 'Доп. вопрос: «а /menu/abc?» coerce даст NaN, и проверка не пройдёт: 400.' },

      // ── Тема 4. Защита сервера
      { self: 'Четыре строки защиты: helmet(), cors({ origin }), express.json({ limit }) и rateLimit(…). Их ещё не объясняли: подумайте по названиям, какая строка остановит каждый плохой запрос, и только потом откройте карточку.',
        type: 'guess', demo: 'security', tag: 'как думаете', section: 'Защита', title: 'Кто <em>остановит</em>?',
        lead: 'helmet(), cors({ origin }), express.json({ limit }), rateLimit(…)', minutes: 2,
        notes: 'Подсказка по словам: rate это частота, limit это предел, origin это откуда пришёл запрос.' },
      { self: 'helmet ставит заголовки защиты и убирает подпись X-Powered-By: Express, по которой видно, на чём сервер.\n\ncors решает, страницам каких сайтов браузер отдаст ответ. Указывают только свои сайты.\n\nЛимиты: размер тела и частота запросов. Тело больше 10 КБ express.json не читает и передаёт ошибку entity.too.large, обработчик ошибок отвечает 413. rateLimit считает запросы с одного IP-адреса (это номер устройства в интернете) и после лимита отвечает 429. В маршруте его ставят первым, до ключа и схемы: бот не тратит силы сервера.',
        id: 'security', focus: [[5, 5], [6, 6], [7, 13]], type: 'theory', tag: 'тема 4 из 5', section: 'Защита', title: 'Защита <em>сервера</em>',
        lead: 'Заголовки, CORS и два лимита.', minutes: 3, file: 'app.ts',
        code: 'import helmet from "helmet";\nimport cors from "cors";\nimport rateLimit from "express-rate-limit";\n\napp.use(helmet());\napp.use(cors({ origin: ["http://localhost:5173"] }));\napp.use(express.json({ limit: "10kb" }));\n\nconst writeLimit = rateLimit({\n  windowMs: 60_000, limit: 10,   // 10 запросов в минуту\n  message: { error: "Слишком много запросов" },\n});\napp.post("/orders", writeLimit, createOrder);',
        items: [['helmet', 'Заголовки защиты, без подписи сервера.', 'security headers — заголовки защиты'], ['cors', 'Каким сайтам браузер отдаст ответ.', 'CORS — доступ с сайтов'], ['Лимиты', 'Тело больше 10 КБ: 413. Частые запросы: 429.', 'limits — ограничения']],
        notes: 'http://localhost:5173 это адрес фронтенда на Vite. Лимит частоты ставят на изменения (POST, DELETE) и на вход по паролю: там перебор опаснее всего.' },
      { self: 'Проверьте себя: что делает cors({ origin: [...] })?', type: 'quiz', vote: true, tag: 'проверка', section: 'Защита',
        title: 'Что делает <em>cors</em>?', lead: 'cors с origin.', minutes: 2, question: 'Что делает cors({ origin: ["http://localhost:5173"] })?',
        choices: ['Разрешает читать ответы только этому сайту в браузере', 'Шифрует пароли', 'Ограничивает размер тела', 'Убирает X-Powered-By'], correct: 0,
        explain: 'Браузер не даст чужому сайту прочитать ответ, если сервер его не разрешил. Остальное делают helmet и лимиты.', notes: 'Голосование. Скажите классу: cors защищает от чужих страниц в браузере. Программа без браузера (curl, бот) ответ получит, от неё защищают ключ и лимиты.' },
      { optional: true, self: 'Пройдите по шагам ворота сервера: helmet, cors, разбор тела, лимит частоты, ключ, схема. Смотрите, на каких воротах остановится каждый плохой запрос.', type: 'guard', tag: 'ворота', section: 'Защита', title: 'Кто <em>остановит</em> запрос', lead: 'Нажимайте «Следующий шаг»: разные плохие запросы и ворота, которые их ловят.', minutes: 3, steps: G.length, notes: 'Главное: защита слоями. Каждое звено ловит своё. На шаге с evil.example обратите внимание: cors запрос не останавливает, ответ прячет браузер.' },

      // ── Тема 5. Секреты и ошибки
      { self: 'Проверьте себя до объяснения: ключ API записали прямо в коде и запушили на GitHub. Что теперь?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'Секреты', title: 'Ключ <em>на GitHub</em>', lead: 'Секрет попал в коммит.', minutes: 2,
        question: 'Что делать с ключом, который попал на GitHub?',
        choices: ['Заменить ключ: старый виден в истории навсегда', 'Удалить строку, и всё', 'Ничего страшного', 'Переименовать файл'], correct: 0,
        explain: 'Удалённая строка остаётся в истории git. Ключ считают раскрытым и выпускают новый.', notes: 'Голосование до объяснения. Боты ищут ключи на GitHub в первые минуты после push.' },
      { self: 'Ключ, записанный в коде, уйдёт в git вместе с коммитом. Поэтому секреты в код не пишут: их задают снаружи, в переменных окружения. Код читает process.env.API_KEY. На своём компьютере ключ лежит в файле .env, и этот файл записан в .gitignore. На хостинге ключ вписывают в настройки.\n\nОбработчик ошибок из Node #4 стоит последним. Ошибки express.json() узнают по err.type. Кривой JSON это entity.parse.failed, ответ 400. Тело больше лимита это entity.too.large, ответ 413. Оба раза ошибся клиент.\n\nОстальные ошибки: подробности в журнал сервера, клиенту общий текст и 500.',
        id: 'secrets', focus: [[1, 2], [6, 9], [10, 11]], type: 'theory', tag: 'тема 5 из 5', section: 'Секреты', title: 'Секреты <em>и ошибки</em>',
        lead: 'Ключ вне кода, стек вне ответа.', minutes: 3, file: 'config.ts',
        code: '// ключ из окружения, а .env записан в .gitignore\nconst apiKey = process.env.API_KEY ?? "dev-secret";\n\n// errors.ts: обработчик ошибок из Node #4\nconst errorHandler: ErrorRequestHandler = (err, req, res, next) => {\n  if (err.type === "entity.parse.failed")   // кривой JSON\n    return res.status(400).json({ error: "Неверный JSON" });\n  if (err.type === "entity.too.large")      // тело больше limit\n    return res.status(413).json({ error: "Слишком большой запрос" });\n  console.error(err);   // подробности в журнал сервера\n  res.status(500).json({ error: "Ошибка сервера" });\n};\napp.use(errorHandler);   // последним, после маршрутов',
        items: [['process.env', 'Из .env или с хостинга.', 'environment variables — окружение'], ['err.type', 'Кривой JSON: 400, большое тело: 413.', 'malformed JSON — испорченный JSON'], ['500', 'Клиенту общий текст.', 'information leakage — утечка']],
        notes: 'Покажите .gitignore практики: .env там уже есть. "dev-secret" нужен, чтобы сервер запускался у ученика без .env; на хостинге настоящий ключ задают всегда. Напарнику ключ передают лично, в репозиторий кладут .env.example без значений.' },
      { self: 'Попробуйте сами: возьмите ключ из окружения и спрячьте .env от git.', type: 'try', tag: 'пропуски', section: 'Секреты',
        title: 'Спрячьте <em>ключ</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 1,
        code: [['задача', '// ключ API:\n//   не в коде, а из окружения\n// файл с ключами:\n//   не попадает в репозиторий']], file: 'config.ts',
        task: 'Что вписать вместо каждого ___?', how: 'const apiKey = process.___.API_KEY;\n\n# .gitignore\nnode_modules\n___',
        answer: 'const apiKey = process.env.API_KEY;\n\n# .gitignore\nnode_modules\n.env',
        lines: [['process.env', 'переменные окружения.'], ['.env', 'файл с секретами не уходит в git.']],
        notes: 'Доп. вопрос: «как дать ключ напарнику?» Лично, не через репозиторий. В репозиторий кладут .env.example без значений.' },
      { optional: true, self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала смотрим статус и ответ сервера.', minutes: 3,
        notes: 'Каждый раз спрашивайте: «на каких воротах должен был остановиться запрос?»' },
      { type: 'type', tag: 'на время', section: 'Практика', title: 'Печатаем <em>код</em>', lead: 'Код из тем урока: наберите его сами и сравните с прошлым разом.', minutes: 5, self: "Наберите код в поле под ним, пока идёт время. Ещё не набранное — бледное, верно набранное — ярким цветом, ошибка — красным. Отступы в начале строк можно не ставить. Результат — знаков в минуту: в следующий раз сравните с собой.", notes: 'Выберите время на код (− и +) и нажмите «Старт» — у всех пойдёт время; самим печатать не нужно. Под кодом видно, кто сколько набрал. «Закончить» — остановить раньше, «Следующий код» — дальше. Цель — привычка печатать код быстро, а не соревнование: результат каждый видит только свой.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm run dev. Во втором терминале npm run check:api.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>надёжное меню</em>',
        lead: 'Кривой JSON, zod для тела, ?строки и :id, 413, helmet, лимит.', minutes: 35, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока. Дальше самостоятельная работа и домашнее задание.',
        type: 'end', section: 'Итог', minutes: 3,
        notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное. Потом тест урока. Дальше NestJS.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: обратная связь. Понятные тексты ошибок, очистка HTML, ловушка для ботов и никаких лишних полей.\n\nПосле каждого шага проверяйте запросом. В конце npm run check:api.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>обратная связь</em>',
        lead: 'Понятные тексты ошибок, очистка HTML, ловушка для ботов, без лишних полей.', minutes: 15, notes: 'Для тех, кто сделал практику урока раньше. Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'Тип не проверен', problem: 'Цена пришла строкой "100", а проверка её пропустила.', ask: 'Что проверяет условие !body.price?', bad: 'if (!body.price) …\n// price: "100" прошло строкой', good: 'price: z.number().positive()', why: 'Условие проверяет только, что поле не пустое. Тип проверяет схема.' },
      { title: 'Кривой JSON: 500', problem: 'Клиент прислал кривой JSON, а в ответ HTML-страница ошибки 500.', ask: 'Какой ответ здесь правильный?', bad: 'app.use(express.json());\n// {oops → HTML-страница ошибки', good: 'if (err.type === "entity.parse.failed")\n  return res.status(400).json({ error: "Неверный JSON" });', why: 'Ошибся клиент: ответ 400 с JSON, сервер в порядке.' },
      { title: 'Стек наружу', problem: 'При ошибке клиент видит стек, пути и SQL.', ask: 'Что нельзя показывать наружу?', bad: 'res.status(500).json({ error: err.stack });', good: 'console.error(err);\nres.status(500).json({ error: "Ошибка сервера" });', why: 'Пути, версии и SQL подсказывают, как атаковать сервер.' },
      { title: 'Ключ в коде', problem: 'Ключ API лежит прямо в коде и уже попал в историю git.', ask: 'Где хранить секреты?', bad: 'const API_KEY = "super-secret-123";\ngit push   // ключ в истории навсегда', good: 'const apiKey = process.env.API_KEY;\n// .env записан в .gitignore', why: 'Из истории git ключ не удалить, его можно только заменить.' },
      { title: 'Лишние поля в ответе', problem: 'Список пользователей отдаёт и passwordHash.', ask: 'Что должен получать экран?', bad: 'res.json(users);\n// [{ name, email, passwordHash }]', good: 'res.json(users.map(({ id, name }) => ({ id, name })));', why: 'Отдавайте только поля, которые показывает экран.' },
      { title: 'cors() для всех', problem: 'Ответы API может читать страница любого сайта.', ask: 'Кому нужно разрешать CORS?', bad: 'app.use(cors());\n// любой сайт читает ответы', good: 'app.use(cors({ origin: config.origins }));', why: 'cors() без origin разрешает всем. Указывайте только свои фронтенды.' },
    ],

    practice: {
      joint: {
        title: 'Надёжное меню', files: 'src/app.ts',
        tasks: [
          ['Кривой JSON', 'entity.parse.failed', '400'],
          ['Схема', 'zod + z.infer', 'НОВОЕ'],
          ['Проверка тела', 'validateBody', 'fields'],
          ['?строка', 'coerce', 'query'],
          [':id', 'validateParams', 'params'],
          ['Размер', 'limit: "1kb"', '413'],
          ['helmet', 'заголовки', 'НОВОЕ'],
          ['Лимит', 'rateLimit', '429'],
        ],
      },
      solo: {
        title: 'Надёжная обратная связь', files: 'src/app.ts',
        tasks: [
          ['Схема', 'required_error', 'тексты'],
          ['Ошибки', 'все сразу', 'fields'],
          ['HTML', 'transform', 'XSS'],
          ['Бот', 'honeypot', 'max(0)'],
          ['Лишнее', 'без email', 'приватность'],
          ['Один', ':id', 'coerce'],
          ['Лимит', 'rateLimit', '429'],
          ['helmet', 'заголовки', 'проверка'],
        ],
      },
    },

    glossary: [
      ['Проверка данных', 'validation', '«валидация»', 'zod'],
      ['Схема', 'schema', '«схема»', 'z.object({ … })'],
      ['Безопасный разбор', 'safeParse', '«сейф парс»', 'success · error'],
      ['Тип из схемы', 'type inference', '«инфер»', 'z.infer<typeof S>'],
      ['Ошибки по полям', 'field errors', '«филд эррорс»', 'flatten().fieldErrors'],
      ['Приведение типа', 'coercion', '«коэрсия»', 'z.coerce.number()'],
      ['Очистка ввода', 'sanitization', '«санитайз»', 'trim, без HTML'],
      ['Межсайтовый скрипт', 'XSS', '«икс-эс-эс»', '<script> в тексте'],
      ['Защитные заголовки', 'security headers', '«хедеры»', 'helmet'],
      ['Доступ с других сайтов', 'CORS', '«корс»', 'cors({ origin })'],
      ['Ограничение частоты', 'rate limiting', '«рейт лимит»', '429'],
      ['Ограничение размера', 'payload limit', '«лимит тела»', '413'],
      ['Переменные окружения', 'environment variables', '«энв»', 'process.env'],
      ['Утечка информации', 'information leakage', '«утечка»', 'стек в ответе'],
      ['Ловушка для ботов', 'honeypot', '«ханипот»', 'скрытое поле'],
      ['Защита слоями', 'defense in depth', '«эшелонированная»', 'helmet · cors · zod'],
    ],

    summary: [
      ['Схема zod', 'schema', ['`z.object({ title: z.string().min(2) })`.', 'Тексты ошибок пишут в схеме.', '`z.infer<typeof S>`: тип из схемы.']],
      ['Проверка тела', 'validate', ['`safeParse`: `success`, `data` или `error`.', 'Не прошло: 400 и `fields`.', '`req.body = result.data`, потом `next()`.']],
      ['Числа из адреса', 'coerce', ['`req.query`, `req.params`: всегда строки.', '`z.coerce.number()`: строку в число.', '`.optional()`: можно не передавать.']],
      ['Защита', 'security', ['`helmet()`: заголовки защиты.', '`cors({ origin })`: только свои сайты.', '`json({ limit })`: 413, `rateLimit`: 429.']],
      ['Секреты', 'env', ['`process.env.API_KEY`.', '`.env` записан в .gitignore.', 'Ключи не пишут в код и в журнал сервера.']],
      ['Ошибки', 'errors', ['Кривой JSON: 400, тело больше лимита: 413.', '`HttpError` из Node #4: ответ с его статусом.', 'Остальное: 500 без подробностей.']],
    ],
    exceptions: [
      'Проверка «если есть» не ловит неправильный тип.',
      'Всё из адреса приходит строкой: `z.coerce`.',
      'В `req.query` по типам только строки: проверенное кладите в `res.locals`.',
      'Без своего текста zod пишет «Required» по-английски.',
      '`express.json` без `limit`: один запрос занимает память.',
      'Ошибки `express.json` узнают по `err.type`.',
      'Стек и текст внутренних ошибок только в журнал.',
      '`cors()` без `origin` разрешает всем.',
      'Лимит запросов ставят до проверки ключа и данных.',
      '`.env` в git: утечка навсегда.',
      'Проверка на фронтенде не защищает сервер: запрос можно отправить напрямую.',
    ],
  };
})();
