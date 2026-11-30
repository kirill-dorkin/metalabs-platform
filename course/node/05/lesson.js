/* Node.js #5. Валидация, ошибки и безопасность
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0: цели и главное для итога, две разминки
   голосованием, «без кода» шаблоном движка (пропуск на входе), у каждой темы вопрос до объяснения и действие после.
   Свой вид «кто остановит запрос» оставлен в теме защиты. Задания практики и домашнее задание прежние. */
(() => {
  const CODE = 'app.use(helmet());\napp.use(cors({ origin: config.origins }));\napp.use(express.json({ limit: "10kb" }));\n\nconst DrinkSchema = z.object({\n  title: z.string().trim().min(2, "Минимум 2 символа"),\n  price: z.number().int().positive("Цена больше 0"),\n});\n\napp.post("/menu", limit, requireKey, validateBody(DrinkSchema), create);\n\nfunction errorHandler(err, req, res, next) {\n  if (err.type === "entity.parse.failed") return res.status(400)…;\n  if (err instanceof HttpError) return res.status(err.status)…;\n  res.status(500).json({ error: "Ошибка сервера" });\n}';
  const GATES = ['helmet', 'cors', 'json()', 'лимит', 'ключ', 'схема', 'маршрут'];
  // g: на каждых воротах — ok / stop / '' ; who: кто прислал
  const G = [
    { req: 'POST /menu · ключ ✓\n{"title":"Флэт уайт","price":260}', g: ['ok', 'ok', 'ok', 'ok', 'ok', 'ok', 'ok'], line: [1, 10], res: '201 · Флэт уайт', code: 201, extra: '+ защитные заголовки helmet',
      say: 'Хороший запрос проходит все ворота. Каждое звено проверяет своё и отдаёт дальше — как middleware в Node #4.', term: 'defense in depth' },
    { req: 'POST /menu\n{oops', g: ['ok', 'ok', 'stop', '', '', '', ''], line: [3, 13], res: '400 · Неверный JSON', code: 400, extra: 'сервер не упал',
      say: 'express.json() не смог разобрать тело и передал ошибку дальше. Обработчик узнал её по err.type и ответил 400 — а не 500.', term: 'malformed JSON' },
    { req: 'POST /menu\n{"title":"xxxxxxxx… 2 МБ"}', g: ['ok', 'ok', 'stop', '', '', '', ''], line: [3], res: '413 · Слишком большой запрос', code: 413, extra: 'память сервера цела',
      say: 'limit: "10kb" — огромное тело отсекается сразу. Иначе можно забить память сервера одним запросом.', term: 'payload limit' },
    { req: 'POST /menu · ключ ✓\n{"title":"Ф","price":-5}', g: ['ok', 'ok', 'ok', 'ok', 'ok', 'stop', ''], line: [5, 6, 7, 10], res: '400 · title: Минимум 2 символа; price: Цена больше 0', code: 400, extra: 'все ошибки сразу',
      say: 'Схема zod проверила форму данных и вернула ВСЕ ошибки по полям — форма на фронтенде подсветит каждое поле.', term: 'schema validation' },
    { req: 'POST /menu · без ключа', g: ['ok', 'ok', 'ok', 'ok', 'stop', '', ''], line: [10], res: '401 · Нужен ключ API', code: 401, extra: 'до данных не дошёл',
      say: 'Ключа нет — дальше не пускаем. Проверка формы даже не началась: чужие запросы не тратят силы сервера.', term: '401 Unauthorized' },
    { req: '4-й POST за минуту', g: ['ok', 'ok', 'ok', 'stop', '', '', ''], line: [10], res: '429 · Слишком много запросов', code: 429, extra: 'бот остановлен',
      say: 'rateLimit считает запросы с одного адреса. Перебор паролей и спам упираются в лимит.', term: 'rate limiting' },
    { req: 'GET /menu\nOrigin: https://evil.example', g: ['ok', 'stop', '', '', '', '', ''], line: [2], res: '200 · без Access-Control-Allow-Origin', code: 200, extra: 'браузер не отдаст ответ чужой странице',
      say: 'CORS: сервер отвечает, но не разрешает чужому сайту читать ответ. Браузер пользователя заблокирует — данные не утекут.', term: 'CORS' },
    { req: 'GET /boom', g: ['ok', 'ok', 'ok', '', '', '', 'stop'], line: [15], res: '500 · Ошибка сервера', code: 500, extra: 'в логе — подробности, клиенту — нет',
      say: 'Внутренняя ошибка: клиенту — общий текст. Пароль от базы или путь к файлу в ответе — подарок злоумышленнику.', term: 'information leakage' },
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
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Описать форму данных схемой zod', 'zod', '`z.object({…})`, `safeParse` не бросает, `z.infer` даёт тип'],
        ['Проверить тело запроса на входе', 'validate', '`validateBody(schema)` отвечает 400 с ошибкой по каждому полю'],
        ['Защитить сервер четырьмя строками', 'security', '`helmet`, `cors`, лимит тела и лимит частоты запросов'],
        ['Убрать секреты из кода', 'secrets', '`process.env.API_KEY`, `.env` в `.gitignore`, 500 без подробностей'],
      ],
    },
    end: {
      next: 'NestJS #1: всё это с готовой архитектурой: модули, контроллеры, сервисы и DTO.',
    },

    // «Без кода» (шаблон движка scene): охрана сверяет пропуск на входе и с ошибкой не пускает; проверка данных так же
    scene: { main: { steps: [{ art: 'form', label: 'Проверка на входе', title: 'ПРОПУСК', rows: [['Имя', 'Айдай'], ['Возраст', 'сорок'], ['Этаж', '5']], edit: 2, say: 'На входе охрана сверяет пропуск: все ли поля и нужного ли они вида. «Сорок» словами не пройдёт.' }, { art: 'lights', label: 'Не пустили', on: 'red', say: 'Не прошёл проверку: внутрь не пускают и говорят, что исправить. Дальше идут только проверенные.' }, { art: 'editor', label: 'Node.js', ok: true, lines: ['const r = Schema.safeParse(', '  req.body);'], bad: [2, 2, 10], tip: 'проверка на входе', say: 'Сервер так же: данные проверяют схемой на входе, а в обработчик попадают только чистые.' }], sum: 'Данные проверяют на входе: в обработчик идут только чистые.', term: 'validation — проверка данных' } },

    views: {
      // Ворота защиты: кто останавливает запрос
      guard(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, G.length - 1)), t = G[i];
        const gates = GATES.map((n, k) => '<div class="gd-gate ' + (t.g[k] || 'idle') + '"><b>' + n + '</b><span>' + (t.g[k] === 'ok' ? '✓' : t.g[k] === 'stop' ? '✋ стоп' : '') + '</span></div>' + (k < GATES.length - 1 ? '<i class="gd-arr">→</i>' : '')).join('');
        return '<div class="pair gd-pair"><div class="pane left"><div class="pane-heading"><span>app.ts</span><span>ШАГ ' + (i + 1) + ' / ' + G.length + '</span></div>' + h.codeWindow(CODE, { active: t.line }) + h.stepButtons(i, G.length) + '</div>'
          + '<div class="pane right"><div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>'
          + '<div class="gd-req"><span class="caps">запрос</span><pre>' + h.esc(t.req) + '</pre></div>'
          + '<div class="gd-gates">' + gates + '</div>'
          + '<div class="gd-res ' + (t.code < 300 ? 'ok' : 'err') + '"><span class="caps">ответ</span><b>' + h.esc(t.res) + '</b><em>' + h.esc(t.extra) + '</em></div></div></div>';
      },
    },

    slides: [
      { self: 'Тема урока: надёжный API. Схема данных в zod, проверка на входе, защита сервера и секреты вне кода.\n\nНа обложке четыре умения: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1, notes: 'Прочитайте вслух четыре пункта. Последний урок блока Node.js: дальше NestJS.' },
      { self: 'Разминка по урокам Node #3 и #4: ручная проверка тела пропустила title: 42 и цену строкой "100". Проверка была, но не та.\n\nСегодня проверяем форму данных целиком, схемой.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>проверку</em>', lead: 'Ручная проверка тела.', minutes: 2,
        code: 'const { title, price } = req.body;\nif (!title || !(price > 0)) {\n  return res.status(400).json({ error: "Нужны поля" });\n}\n// пришло: { "title": 42, "price": "100" }',
        question: 'Что произойдёт?', choices: ['400', '201 с title: 42', 'Ошибка 500', '404'], correct: 1,
        explain: '42 непустое, а "100" > 0 даёт true: проверка пройдена, и в базу уйдёт мусор. Нужна проверка типов, а не только наличия.',
        notes: 'Голосование.' },
      { self: 'Разминка по уроку Node #4: ошибку из middleware отдают дальше через next(err), и её ловит общий обработчик ошибок.\n\nСегодня так будет отвечать проверка данных.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>next(err)</em>', lead: 'Урок Node #4: ошибки в одном месте.',
        minutes: 2, question: 'Как из middleware отдать ошибку 400 в общий обработчик?',
        choices: ['next(new HttpError(400, msg))', 'throw 400', 'return 400', 'res.end(400)'], correct: 0,
        explain: 'next с ошибкой пропускает остальные middleware и вызывает обработчик с четырьмя аргументами.', notes: 'Голосование.' },
      { self: 'Проверка данных похожа на охрану на входе: сверяют пропуск, и с ошибкой внутрь не пускают.\n\nСервер так же проверяет данные схемой на входе, отвечает 400 с понятной ошибкой, а в обработчик пропускает только чистые данные.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Проверка данных: <em>пропуск на входе</em>',
        lead: 'Как охрана и пропуск.', minutes: 2, notes: 'Без кода. Спросите: «кто проверяет пропуск: охрана на входе или каждый кабинет?» На входе, один раз.' },
      { self: 'Схема zod описывает форму данных: какие поля, какого типа, какой длины. Тексты ошибок пишут прямо в схеме.\n\nsafeParse не бросает: возвращает success и данные или ошибку со списком полей.\n\nz.infer даёт тип TypeScript из схемы: описывать форму дважды не нужно.',
        id: 'zod', focus: [[2, 7], [10, 14], [8, 8]], type: 'theory', tag: 'тема 1 из 4', section: 'zod', title: 'Схема <em>zod</em>',
        lead: 'Форма данных одним описанием.', minutes: 3, file: 'schemas.ts',
        code: 'import { z } from "zod";\nconst DrinkSchema = z.object({\n  title: z.string({ required_error: "Нужно название" })\n    .trim().min(2, "Минимум 2 символа"),\n  price: z.number({ invalid_type_error: "Нужно число" })\n    .int().positive("Цена больше 0"),\n});\ntype DrinkInput = z.infer<typeof DrinkSchema>;\n\nconst result = DrinkSchema.safeParse(req.body);\nif (!result.success) {\n  result.error.issues;   // [{ path, message }]\n}\nresult.data;   // проверенные данные',
        items: [['Схема', 'Поля, типы, длины и тексты ошибок.', 'schema — схема'], ['safeParse', 'Не бросает: success и data или error.', 'parse — разбор'], ['z.infer', 'Тип TypeScript из схемы, без повтора.', 'type inference — вывод типа']],
        notes: 'zod ставят командой npm i zod, он уже в package.json практики.' },
      { self: 'Проверьте себя: данные не подходят под схему. Что вернёт safeParse?', type: 'quiz', vote: true, tag: 'проверка', section: 'zod',
        title: 'Что <em>вернёт</em>?', lead: 'safeParse на плохих данных.', minutes: 2, code: 'DrinkSchema.safeParse({ title: 42, price: "100" });',
        question: 'Что вернёт safeParse?', choices: ['{ success: false, error }', 'Бросит исключение', 'null', 'Исправленные данные'], correct: 0,
        explain: 'safeParse ничего не бросает: success равен false, а в error.issues список полей с текстами ошибок. parse без safe бросил бы.',
        notes: 'Голосование.' },
      { self: 'Проверьте себя до объяснения: ?max=250 пришёл в req.query. Пройдёт ли проверку z.number()?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'Валидация', title: 'Число <em>из адреса</em>', lead: '?max=250', minutes: 2,
        code: 'const Query = z.object({ max: z.number() });\nQuery.safeParse(req.query);   // ?max=250', question: 'Пройдёт ли проверку?',
        choices: ['Нет: из адреса приходит строка "250"', 'Да', 'Ошибка сервера', 'Станет 250 само'], correct: 0,
        explain: 'Из адреса всё приходит строкой. z.coerce.number() превращает строку в число и проверяет его.', notes: 'Голосование до объяснения.' },
      { self: 'validateBody это фабрика middleware из Node #4: получает схему и проверяет тело. Не прошло: 400 и ошибка по каждому полю, фронтенд подсветит нужное поле.\n\nПрошло: в req.body кладут очищенные данные, дальше работает обработчик.\n\nПараметры из адреса приходят строками: z.coerce.number() делает из них числа.',
        id: 'validate', focus: [[4, 7], [12, 14], [8, 8]], type: 'theory', tag: 'тема 2 из 4', section: 'Валидация', title: 'Проверять <em>на входе</em>',
        lead: 'Одна фабрика на все маршруты.', minutes: 3, file: 'validate.ts',
        code: 'export const validateBody = (schema: z.ZodTypeAny) =>\n  (req, res, next) => {\n    const result = schema.safeParse(req.body);\n    if (!result.success) return res.status(400).json({\n      error: "Ошибка в данных",\n      fields: fieldErrors(result.error),\n    });\n    req.body = result.data;   // дальше чистые данные\n    next();\n  };\n// ?max=250 и :id приходят строками\nconst Id = z.object({\n  id: z.coerce.number().int().positive(),\n});',
        items: [['fields', 'Ошибка по каждому полю: фронтенд подсветит.', 'field errors — ошибки полей'], ['coerce', 'Строку из адреса в число, с проверкой.', 'coercion — приведение'], ['result.data', 'В обработчик уже чистые данные.', 'sanitized — очищенные']],
        notes: 'Связь с Node #4: та же фабрика validate, только проверяет схема.' },
      { self: 'Попробуйте сами: проверьте id из адреса и ответьте на ошибку данных.', type: 'try', tag: 'пропуски', section: 'Валидация',
        title: 'Проверьте <em>id</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// /menu/:id:\n//   id приходит строкой\n//   нужно целое число больше 0\n// ошибка данных: статус клиента']], file: 'menu.ts',
        task: 'Что вписать вместо каждого ___?',
        how: 'const Id = z.object({\n  id: z.___.number().int().positive(),\n});\nconst r = Id.safeParse(req.params);\nif (!r.success)\n  return res.status(___).json({ error: "id" });',
        answer: 'const Id = z.object({\n  id: z.coerce.number().int().positive(),\n});\nconst r = Id.safeParse(req.params);\nif (!r.success)\n  return res.status(400).json({ error: "id" });',
        lines: [['z.coerce', 'строку из адреса в число.'], ['400', 'ошибка клиента: прислал не то.']],
        notes: 'Доп. вопрос: «а /menu/abc?» coerce даст NaN, и проверка не пройдёт.' },
      { self: 'Проверьте себя до объяснения: кто-то шлёт тысячу заказов в минуту. Что защитит сервер?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'Защита', title: 'Тысяча <em>в минуту</em>', lead: 'Поток заказов от одного.', minutes: 2, question: 'Что защитит от тысячи заказов в минуту?',
        choices: ['Лимит частоты запросов', 'helmet', 'cors', 'Ничего'], correct: 0,
        explain: 'rateLimit считает запросы с одного адреса и после лимита отвечает 429. helmet и cors защищают от другого.',
        notes: 'Голосование до объяснения.' },
      { self: 'Четыре строки защиты. helmet ставит заголовки против типовых атак и убирает подпись X-Powered-By.\n\ncors решает, какие сайты могут читать ответы в браузере.\n\nЛимиты: размер тела (express.json с limit) и частота запросов (rateLimit) против перегрузки и перебора.',
        id: 'security', focus: [[5, 5], [6, 6], [7, 12]], type: 'theory', tag: 'тема 3 из 4', section: 'Защита', title: 'Четыре строки <em>защиты</em>',
        lead: 'Заголовки, CORS и лимиты.', minutes: 3, file: 'app.ts',
        code: 'import helmet from "helmet";\nimport cors from "cors";\nimport rateLimit from "express-rate-limit";\n\napp.use(helmet());\napp.use(cors({ origin: ["http://localhost:5173"] }));\napp.use(express.json({ limit: "10kb" }));\n\nconst writeLimit = rateLimit({\n  windowMs: 60_000, limit: 10,   // 10 в минуту\n  message: { error: "Слишком много запросов" },\n});\napp.post("/orders", writeLimit, …);',
        items: [['helmet', 'Заголовки против типовых атак.', 'security headers — заголовки защиты'], ['cors', 'Какие сайты могут читать ответы в браузере.', 'CORS — доступ с других сайтов'], ['Лимиты', 'Размер тела и частота запросов.', 'limits — ограничения']],
        notes: 'Слишком большое тело: express.json ответит 413.' },
      { self: 'Пройдите по шагам ворота сервера: helmet, cors, лимит тела, лимит частоты, проверка схемой. Смотрите, на каком посту остановится каждый плохой запрос.', type: 'guard', tag: 'ворота', section: 'Защита', title: 'Кто <em>остановит</em> запрос', lead: 'Нажимайте «Следующий шаг»: разные плохие запросы и ворота, которые их ловят.', minutes: 3, steps: G.length, notes: 'Главное: защита слоями. Каждое звено ловит своё.' },
      { self: 'Проверьте себя: что делает cors({ origin: [...] })?', type: 'quiz', vote: true, tag: 'проверка', section: 'Защита',
        title: 'Что делает <em>cors</em>?', lead: 'cors с origin.', minutes: 2, question: 'Что делает cors({ origin: ["http://localhost:5173"] })?',
        choices: ['Разрешает читать ответы только этому сайту в браузере', 'Шифрует пароли', 'Ограничивает размер тела', 'Убирает X-Powered-By'], correct: 0,
        explain: 'Браузер не даст чужому сайту прочитать ответ, если сервер его не разрешил. Остальное делают helmet и лимиты.', notes: 'Голосование.' },
      { self: 'Проверьте себя до объяснения: ключ API записали прямо в коде и запушили на GitHub. Что теперь?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'Секреты', title: 'Ключ <em>на GitHub</em>', lead: 'Секрет попал в коммит.', minutes: 2,
        question: 'Что делать с ключом, который попал на GitHub?',
        choices: ['Заменить ключ: старый виден в истории навсегда', 'Удалить строку, и всё', 'Ничего страшного', 'Переименовать файл'], correct: 0,
        explain: 'Удалённая строка остаётся в истории git. Ключ считают раскрытым и выпускают новый.', notes: 'Голосование до объяснения.' },
      { self: 'Секреты не пишут в код: их задают снаружи, в переменных окружения. Код читает process.env.API_KEY.\n\nЛокально секреты лежат в файле .env, и он обязательно в .gitignore. На хостинге их задают в настройках.\n\nОшибки клиенту показывают общим текстом, подробности пишут в журнал сервера.',
        id: 'secrets', focus: [[4, 5], [6, 7], [9, 13]], type: 'theory', tag: 'тема 4 из 4', section: 'Секреты', title: 'Секреты <em>и ошибки</em>',
        lead: 'Снаружи кода и без подробностей.', minutes: 3, file: 'config.ts',
        code: '// ✗ в коде: попадёт в git навсегда\nconst API_KEY = "sk_live_42…";\n\n// ✓ из окружения\nconst apiKey = process.env.API_KEY ?? "dev-secret";\n// .env (в .gitignore!):  API_KEY=…\n// запуск: node --env-file=.env …\n\n// ✗ ответ клиенту\nres.status(500).json({ stack: err.stack });\n// ✓\nconsole.log("[ошибка] " + err.message);\nres.status(500).json({ error: "Ошибка сервера" });',
        items: [['process.env', 'Секреты снаружи, у каждого сервера свои.', 'environment variables — переменные окружения'], ['.gitignore', 'Файл .env никогда в репозиторий.', 'secrets — секреты'], ['500', 'Подробности в журнал, клиенту общий текст.', 'safe errors — безопасные ошибки']],
        notes: 'Покажите .gitignore практики: .env там уже есть.' },
      { self: 'Попробуйте сами: возьмите ключ из окружения и спрячьте .env от git.', type: 'try', tag: 'пропуски', section: 'Секреты',
        title: 'Спрячьте <em>ключ</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// ключ API:\n//   не в коде, а из окружения\n// файл с ключами:\n//   не попадает в репозиторий']], file: 'config.ts',
        task: 'Что вписать вместо каждого ___?', how: 'const apiKey = process.___.API_KEY;\n\n# .gitignore\nnode_modules\n___',
        answer: 'const apiKey = process.env.API_KEY;\n\n# .gitignore\nnode_modules\n.env',
        lines: [['process.env', 'переменные окружения.'], ['.env', 'файл с секретами не уходит в git.']],
        notes: 'Доп. вопрос: «как дать ключ напарнику?» Лично, не через репозиторий. В репозиторий кладут .env.example без значений.' },
      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала смотрим статус и ответ сервера.', minutes: 3,
        notes: 'Каждый раз спрашивайте: «на каком посту остановился запрос?»' },
      { type: 'type', tag: 'на время', section: 'Практика', title: 'Печатаем <em>код</em>', lead: 'Код из тем урока: наберите его сами и сравните с прошлым разом.', minutes: 5, self: "Нажмите на код и печатайте прямо по нему, пока идёт время. Ещё не набранное — бледное, набранное верно — ярким цветом, ошибка — красным. Раскладка — английская. Отступы в начале строк можно не ставить. Результат — знаков в минуту: в следующий раз сравните с собой.", notes: 'Выберите время на код (− и +) и нажмите «Старт» — у всех пойдёт время; самим печатать не нужно. Под кодом видно, кто сколько набрал. «Закончить» — остановить раньше, «Следующий код» — дальше. Цель — привычка печатать код быстро, а не соревнование: результат каждый видит только свой.' },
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
      { title: 'Тип не проверен', problem: 'Цена пришла строкой "100", а проверка пропустила.', ask: 'Что проверяет условие !body.price?', bad: 'if (!body.price) …\n// price: "100" — прошло строкой', good: 'price: z.number().positive()', why: 'Проверяйте тип, а не «истинность». Схема — проще всего.' },
      { title: 'Кривой JSON → 500', problem: 'Клиент прислал кривой JSON — в ответ HTML-страница ошибки 500.', ask: 'Какой ответ здесь правильный?', bad: 'app.use(express.json());\n// {oops → HTML-страница ошибки', good: 'if (err.type === "entity.parse.failed")\n  return res.status(400).json({ error: "Неверный JSON" });', why: 'Ошибка клиента — 400 с JSON, а не падение.' },
      { title: 'Стек наружу', problem: 'При ошибке клиент видит стек, пути и SQL.', ask: 'Что нельзя показывать наружу?', bad: 'res.status(500).json({ error: err.stack });', good: 'console.log("[ошибка] " + err.message);\nres.status(500).json({ error: "Ошибка сервера" });', why: 'Пути, версии, SQL — подсказка для атаки.' },
      { title: 'Ключ в коде', problem: 'Ключ API лежит прямо в коде — и уже в истории git.', ask: 'Где хранить секреты?', bad: 'const API_KEY = "super-secret-123";\ngit push   // ключ в истории навсегда', good: 'const apiKey = process.env.API_KEY;\n// .env — в .gitignore', why: 'Из истории git ключ не удалить — только менять.' },
      { title: 'Лишние поля в ответе', problem: 'Список пользователей отдаёт и passwordHash.', ask: 'Что должен получать экран?', bad: 'res.json(users);\n// [{ name, email, passwordHash }]', good: 'res.json(users.map(({ id, name }) => ({ id, name })));', why: 'Отдавайте только то, что нужно экрану.' },
      { title: 'cors() для всех', problem: 'Ответы API может читать любой сайт.', ask: 'Кому нужно разрешать CORS?', bad: 'app.use(cors());\n// любой сайт читает ответы', good: 'app.use(cors({ origin: config.origins }));', why: 'Разрешайте только свои фронтенды.' },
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
      ['Приведение типа', 'coercion', '«коэрсия»', 'z.coerce.number()'],
      ['Очистка ввода', 'sanitization', '«санитайз»', 'trim, без HTML'],
      ['Межсайтовый скрипт', 'XSS', '«икс-эс-эс»', '<script> в тексте'],
      ['Защитные заголовки', 'security headers', '«хедеры»', 'helmet'],
      ['Ограничение частоты', 'rate limiting', '«рейт лимит»', '429'],
      ['Ограничение размера', 'payload limit', '«лимит тела»', '413'],
      ['Переменные окружения', 'environment variables', '«энв»', 'process.env'],
      ['Утечка информации', 'information leakage', '«утечка»', 'стек в ответе'],
      ['Ловушка для ботов', 'honeypot', '«ханипот»', 'скрытое поле'],
      ['Защита слоями', 'defense in depth', '«эшелонированная»', 'helmet · cors · zod'],
    ],

    summary: [
      ['zod', 'schema', ['`z.object({ поле: z.string().min(2) })`.', '`safeParse` → success / data / error.', '`z.infer` — тип из схемы.']],
      ['Проверки', 'validate', ['Тело, ?строка, :id — каждое схемой.', 'Ответ 400 с `fields`.', '`z.coerce` для строк из адреса.']],
      ['Ошибки', 'errors', ['Кривой JSON → 400, большой → 413.', 'HttpError → его код.', 'Остальное → 500 без подробностей.']],
      ['Пакеты', 'security', ['`helmet()` — заголовки.', '`cors({ origin })` — свои сайты.', '`rateLimit` — частота.']],
      ['Секреты', 'env', ['`process.env.API_KEY`.', '`.env` — в .gitignore.', 'Ключи не в коде и не в логах.']],
      ['Ответы', 'output', ['Только нужные поля.', 'Без паролей, email, стека.', 'Понятные тексты на русском.']],
    ],
    exceptions: [
      'Проверка «если есть» не ловит неправильный тип.',
      'Всё из адреса — строки: z.coerce.',
      'req.query менять нельзя — проверенное кладите в res.locals.',
      'express.json без limit — можно завалить память.',
      'Ошибки express.json узнают по err.type.',
      'Стек и текст внутренних ошибок — только в лог.',
      'cors() без origin разрешает всем.',
      'Лимит запросов — до тяжёлой работы, первым в цепочке.',
      '.env в git — утечка навсегда.',
      'Фронтенд-проверка не защищает сервер: запрос можно отправить напрямую.',
    ],
  };
})();
