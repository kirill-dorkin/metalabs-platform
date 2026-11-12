/* Node.js #5. Валидация, ошибки и безопасность */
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
    track: 'node', n: 5, title: 'Валидация, ошибки и безопасность',
    methods: ['z', 'object', 'string', 'number', 'coerce', 'safeParse', 'infer', 'transform', 'regex', 'helmet', 'cors', 'rateLimit', 'json', 'use', 'status'],
    materials: {
      joint: { title: 'Вместе: надёжное меню', files: ['src/app.ts', 'src/check.ts', 'src/main.ts', 'package.json'] },
      solo: { title: 'Самостоятельно: надёжная обратная связь', files: ['src/app.ts', 'src/check.ts', 'src/main.ts', 'package.json'] },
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
      h1: 'Не доверяй<br><span>клиенту</span>',
      sub: 'Любой запрос может быть кривым, огромным, чужим или злым. Схемы zod, понятные ошибки, лимиты и защитные заголовки — сервер выдерживает всё.',
      pills: ['zod', 'safeParse', '400 · 413 · 429', 'helmet', 'cors', 'process.env'],
      console: [['safeParse(x).success', 'false', 'boolean'], ['fields.price', '"Цена больше 0"', 'string'], ['status', '429', 'number'], ['err.stack клиенту', 'никогда', 'error']],
      input: 'z.object({ title: z.string() })',
      caption: 'security',
    },
    end: {
      h1: 'Проверить всё,<br><em>выдать минимум.</em>',
      p: 'Схема zod проверяет форму данных и даёт тип. Обработчик ошибок отвечает понятными кодами и прячет подробности. helmet, CORS, лимиты размера и частоты защищают сервер и пользователей, а секреты живут в переменных окружения.',
      tags: ['z.object({ … }).safeParse(body)', 'z.infer<typeof Schema>', 'express.json({ limit })', 'rateLimit({ limit })', 'process.env.API_KEY'],
      next: 'NestJS — всё это, но с готовой архитектурой: модули, контроллеры, сервисы, DTO.',
    },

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

    guess: {
      main: {
        prompt: 'какой ответ?', cols: 4,
        items: [['{oops в теле', '400 Неверный JSON', 'error'], ['тело 5 МБ при limit 10kb', '413', 'error'], ['price: "сто"', '400 · price: Должно быть число', 'error'], ['нет ключа', '401', 'error'],
          ['11-й POST при limit 10', '429', 'error'], ['ошибка базы', '500 без подробностей', 'error'], ['safeParse — удачно', 'result.data — очищенные данные', 'element'], ['z.infer<typeof S>', 'тип TypeScript из схемы', 'element']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 1, notes: 'Node.js #5 — финал Node. API уже работает — теперь делаем так, чтобы его нельзя было сломать кривым запросом. План: 5 — разминка, 30 — теория и схема, 35 — вместе, 15 — сами, 5 — итог.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>проверку</em>', lead: 'Node #3 — ручная проверка.', minutes: 2,
        code: 'const { title, price } = req.body;\nif (!title || !(price > 0)) {\n  return res.status(400).json({ error: "Нужны title и price" });\n}\n// пришло: { "title": 42, "price": "100" }', question: 'Что произойдёт?', choices: ['400', '201 с title: 42', 'ошибка 500', '404'], correct: 1,
        explain: '42 — истина, "100" > 0 — тоже истина. Ручные проверки пропустили неправильные ТИПЫ. Схемы проверяют и наличие, и тип, и формат.', notes: 'Вот зачем сегодня zod.' },
      { type: 'theory', tag: 'zod', section: 'Валидация', title: 'Схема <em>zod</em>', lead: 'Описали форму данных один раз — получили и проверку, и тип.', minutes: 5,
        code: 'import { z } from "zod";\n\nconst DrinkSchema = z.object({\n  title: z.string({ required_error: "Нужно название" })\n    .trim().min(2, "Минимум 2 символа"),\n  price: z.number({ invalid_type_error: "Должно быть число" })\n    .int().positive("Цена больше 0"),\n});\ntype DrinkInput = z.infer<typeof DrinkSchema>;   // { title; price }\n\nconst result = DrinkSchema.safeParse(req.body);\nif (!result.success) {\n  result.error.issues;   // [{ path: ["price"], message: "…" }]\n}\nresult.data;             // проверенные и очищенные данные',
        items: [['Схема', 'Описание формы: типы, длины, форматы.', 'schema'], ['safeParse', 'Не бросает: success + data или error.', 'parse'], ['z.infer', 'Тип TypeScript из схемы — не пишем дважды.', 'type inference']],
        notes: 'В NestJS то же делают DTO и class-validator (Nest #4).' },
      { type: 'theory', tag: 'middleware', section: 'Валидация', title: 'Проверять <em>на входе</em>', lead: 'Одна middleware-фабрика — для тела, ?строки и :id.', minutes: 4,
        code: 'export const validateBody = (schema: z.ZodTypeAny) =>\n  (req: Request, res: Response, next: NextFunction) => {\n    const result = schema.safeParse(req.body);\n    if (!result.success) return res.status(400).json({\n      error: "Ошибка в данных",\n      fields: Object.fromEntries(\n        result.error.issues.map((i) => [i.path.join("."), i.message])),\n    });\n    req.body = result.data;\n    next();\n  };\n\n// ?max=250 и :id приходят строками → z.coerce.number()\nconst IdParams = z.object({ id: z.coerce.number().int().positive() });',
        items: [['fields', 'Ошибка по каждому полю — фронтенд подсветит.', 'field errors'], ['coerce', 'Строку из адреса → в число, с проверкой.', 'coercion'], ['result.data', 'Дальше в обработчик — уже чистые данные.', 'sanitized']],
        notes: 'Формат { error, fields } — договоритесь с фронтендом один раз.' },
      { type: 'guard', tag: 'ворота', section: 'Безопасность', title: 'Кто <em>остановит</em> запрос', lead: 'Нажимайте «Следующий шаг»: разные плохие запросы и ворота, которые их ловят.', minutes: 6, steps: G.length, notes: 'Главное: защита слоями. Каждое звено ловит своё.' },
      { type: 'theory', tag: 'защита', section: 'Безопасность', title: 'Четыре строки <em>защиты</em>', lead: 'Готовые пакеты, которые ставят в каждый Express-проект.', minutes: 4,
        code: 'import helmet from "helmet";\nimport cors from "cors";\nimport rateLimit from "express-rate-limit";\n\napp.use(helmet());\napp.use(cors({ origin: ["http://localhost:5173"] }));\napp.use(express.json({ limit: "10kb" }));\n\nconst writeLimit = rateLimit({\n  windowMs: 60_000, limit: 10,   // 10 в минуту\n  message: { error: "Слишком много запросов" },\n});\napp.post("/orders", writeLimit, …);',
        items: [['helmet', 'Заголовки против типовых атак, убирает X-Powered-By.', 'security headers'], ['cors', 'Какие сайты могут читать ответы в браузере.', 'CORS'], ['Лимиты', 'Размер тела и частота — против перегрузки и перебора.', 'limits']],
        notes: 'npm i helmet cors express-rate-limit — уже в package.json.' },
      { type: 'theory', tag: 'секреты', section: 'Безопасность', title: 'Секреты и <em>ошибки</em>', lead: 'Что никогда не должно попасть в код и в ответ.', minutes: 3,
        code: '// ✗ в коде — попадёт в git навсегда\nconst API_KEY = "sk_live_42…";\n\n// ✓ из окружения\nconst apiKey = process.env.API_KEY ?? "dev-secret";\n// .env (в .gitignore!):  API_KEY=…\n// запуск: node --env-file=.env …  или настройки хостинга\n\n// ✗ ответ клиенту\nres.status(500).json({ error: err.message, stack: err.stack });\n// ✓\nconsole.log("[ошибка] " + err.message);\nres.status(500).json({ error: "Ошибка сервера" });',
        items: [['process.env', 'Секреты задаются снаружи, у каждого сервера свои.', 'environment variables'], ['.gitignore', '.env — никогда в репозиторий.', 'secrets'], ['500', 'Подробности — в лог, клиенту — общий текст.', 'safe errors']],
        notes: 'Расскажите про утечки ключей с GitHub — боты находят их за минуты.' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Какой <em>ответ</em>?', lead: 'Ученик отвечает — кликните по карточке.', minutes: 4, notes: 'Главные: 400 vs 413 vs 429, 500 без подробностей.' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Дыры, которые находят в первые же дни.', minutes: 4, notes: 'Каждую: «что сможет сделать злоумышленник?»' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>надёжное меню</em>', lead: 'Кривой JSON, zod для тела, ?строки и :id, 413, helmet, лимит.', minutes: 35, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>обратная связь</em>', lead: 'Понятные тексты ошибок, очистка HTML, ловушка для ботов, без лишних полей.', minutes: 15, notes: 'Спрашивайте: «что здесь может прислать злоумышленник?»' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: надёжный API. Node.js пройден — дальше NestJS.' },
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
