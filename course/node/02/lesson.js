/* Node.js #2. HTTP и сервер на чистом Node.js */
(() => {
  // req — текст запроса, srv — что делает сервер, res — текст ответа
  const H = [
    { req: 'GET / HTTP/1.1\nHost: localhost:3000\nAccept: */*', srv: ['req.method → "GET"', 'req.url → "/"', 'res.writeHead(200, {…text/plain…})', 'res.end("Привет из Node!")'], res: 'HTTP/1.1 200 OK\nContent-Type: text/plain; charset=utf-8\n\nПривет из Node!', code: 200,
      say: 'Браузер или fetch отправляет ТЕКСТ: метод, путь, заголовки. Сервер отвечает тоже текстом: статус, заголовки, пустая строка, тело.', term: 'request / response' },
    { req: 'GET /menu HTTP/1.1\nHost: localhost:3000', srv: ['path === "/menu"', 'sendJson(res, 200, menu)', 'JSON.stringify(menu)'], res: 'HTTP/1.1 200 OK\nContent-Type: application/json; charset=utf-8\n\n[{"id":1,"title":"Латте",…},…]', code: 200,
      say: 'Данные отдаём JSON-строкой и честно пишем Content-Type: application/json — тогда клиент знает, что делать r.json().', term: 'Content-Type' },
    { req: 'GET /nope HTTP/1.1\nHost: localhost:3000', srv: ['ни один маршрут не подошёл', 'sendJson(res, 404, { error })'], res: 'HTTP/1.1 404 Not Found\nContent-Type: application/json\n\n{"error":"Не найдено"}', code: 404,
      say: 'Ничего не подошло — 404. Сервер ВСЕГДА должен ответить: иначе клиент будет ждать, пока не сработает таймаут.', term: 'status code — код ответа' },
    { req: 'GET /menu?max=250 HTTP/1.1\nHost: localhost:3000', srv: ['new URL(req.url, "http://localhost")', 'pathname → "/menu"', 'searchParams.get("max") → "250"', 'filter(price <= 250)'], res: 'HTTP/1.1 200 OK\nContent-Type: application/json\n\n[{"id":1,…},{"id":3,…}]', code: 200,
      say: 'req.url — это путь вместе с ?строкой. Разбираем через URL: pathname отдельно, параметры отдельно (как useSearchParams в React #7).', term: 'query string' },
    { req: 'POST /orders HTTP/1.1\nContent-Type: application/json\n\n{"drinkId":1,"qty":2}', srv: ['for await (chunk of req) → Buffer', 'JSON.parse(тело)', 'проверка drinkId и qty', 'res.writeHead(201)'], res: 'HTTP/1.1 201 Created\nContent-Type: application/json\n\n{"id":1,"drink":"Латте","qty":2}', code: 201,
      say: 'У POST есть тело. Оно приходит кусками (chunks) — собираем, склеиваем и разбираем JSON. Создали — отвечаем 201 Created.', term: 'request body' },
    { req: 'POST /orders HTTP/1.1\nContent-Type: application/json\n\n{oops', srv: ['JSON.parse → SyntaxError', 'catch → sendJson(res, 400, …)'], res: 'HTTP/1.1 400 Bad Request\nContent-Type: application/json\n\n{"error":"Неверный JSON"}', code: 400,
      say: 'Плохие данные от клиента — 400. Сервер не должен падать от кривого запроса: try/catch и понятный ответ.', term: 'Bad Request' },
    { req: 'OPTIONS /echo HTTP/1.1\nOrigin: http://localhost:5173\nAccess-Control-Request-Method: POST', srv: ['браузер спрашивает разрешение', 'res.writeHead(204, CORS-заголовки)'], res: 'HTTP/1.1 204 No Content\nAccess-Control-Allow-Origin: *\nAccess-Control-Allow-Methods: GET, POST, OPTIONS', code: 204,
      say: 'React на порту 5173, сервер на 3000 — разные «источники». Браузер сначала спрашивает OPTIONS, можно ли. CORS-заголовки отвечают «можно».', term: 'CORS' },
  ];

  window.LESSON = {
    track: 'node', n: 2, title: 'HTTP и сервер на чистом Node.js',
    methods: ['createServer', 'writeHead', 'end', 'listen', 'match', 'parse', 'stringify', 'searchParams', 'concat'],
    materials: {
      joint: { title: 'Вместе: сервер кофейни', files: ['src/server.ts', 'src/check.ts', 'src/main.ts', 'requests.http'] },
      solo: { title: 'Самостоятельно: сервер заметок', files: ['src/server.ts', 'src/check.ts', 'src/main.ts', 'package.json'] },
      homework: { title: 'Домашнее задание: эхо-сервер', files: ['src/server.ts', 'src/check.ts', 'src/main.ts', 'package.json'] },
    },
    platform: {
      homework: `«Эхо-сервер»

HTTP-сервер на чистом Node.js без библиотек: эхо текста и JSON, преобразования строк, проверка параметров с кодом 400, лог каждого запроса, CORS-заголовки и ответ на OPTIONS, счётчик запросов и 404.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск сервера: npm run dev — http://localhost:3000
4. Проверка: во втором терминале npm run check:api — сравните строки с «Проверка:».
5. Код — в src/server.ts. Проверка типов: npm run check — 0 ошибок.

Что нужно сделать (10 шагов):
• помощники sendText / sendJson с логом «[сервер] …»;
• GET /echo, /upper, /reverse, /repeat с проверкой параметров;
• POST /echo: чтение тела и 400 на неверный JSON;
• CORS-заголовки и OPTIONS → 204;
• GET /stats и 404.

В конце server.ts письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Свой<br><span>сервер</span>',
      sub: 'Учебный server.ts из React — больше не нужен. Пишем настоящий HTTP-сервер: маршруты, JSON, тело запроса, коды ответа и CORS.',
      pills: ['node:http', 'req · res', 'JSON', 'статусы', 'тело запроса', 'CORS'],
      console: [['req.method', '"POST"', 'string'], ['req.url', '"/menu?max=250"', 'string'], ['res.statusCode', '201', 'number'], ['CORS', '*', 'string']],
      input: 'http.createServer((req, res) => …)',
      caption: 'http',
    },
    end: {
      h1: 'Запрос — текст,<br><em>ответ — тоже текст.</em>',
      p: 'HTTP-сервер получает метод, путь, заголовки и тело, а отвечает статусом, заголовками и телом. Маршруты — сравнение пути и метода, данные — JSON, ошибки — понятные коды. CORS разрешает обращаться из React.',
      tags: ['http.createServer(handler)', 'new URL(req.url, base)', 'res.writeHead(status, headers)', 'for await (chunk of req)', '200 · 201 · 204 · 400 · 404'],
      next: 'Express — то же самое короче: маршруты и REST API.',
    },

    views: {
      // Запрос → сервер → ответ
      http(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, H.length - 1)), t = H[i];
        const kind = t.code < 300 ? 'ok' : t.code < 400 ? 'redir' : 'err';
        return '<div class="hp-wrap"><div class="hp-cols"><div class="hp-card req"><span class="caps">запрос · клиент</span><pre>' + h.esc(t.req) + '</pre></div>'
          + '<div class="hp-srv"><span class="caps">сервер · обработчик</span>' + t.srv.map((x, k) => '<div class="hp-step" style="animation-delay:' + k * 0.12 + 's"><i>' + (k + 1) + '</i><code>' + h.esc(x) + '</code></div>').join('') + '</div>'
          + '<div class="hp-card res ' + kind + '"><span class="caps">ответ · ' + t.code + '</span><pre>' + h.esc(t.res) + '</pre></div></div>'
          + '<div class="hp-bottom"><div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>' + h.stepButtons(i, H.length) + '</div></div>';
      },
    },

    guess: {
      main: {
        prompt: 'какой статус?', cols: 4,
        items: [['нашли и отдали', '200 OK', 'number'], ['создали новую запись', '201 Created', 'number'], ['удалили, тела нет', '204 No Content', 'number'], ['кривой JSON от клиента', '400 Bad Request', 'error'],
          ['нет такого пути', '404 Not Found', 'error'], ['DELETE на /menu', '405 Method Not Allowed', 'error'], ['сервер упал с ошибкой', '500 Internal Server Error', 'error'], ['забыли res.end()', 'клиент ждёт вечно', 'error']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 1, notes: 'Node.js #2. Весь React мы ходили в учебный server.ts. Сегодня пишем настоящий сервер — без библиотек, чтобы понять, что делает Express и Nest. План: 5 — разминка, 30 — HTTP и схема, 35 — вместе, 15 — сами, 5 — итог.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>fetch</em>', lead: 'JS #23, React #5.', minutes: 2,
        code: 'const r = await fetch("/menu.json");\nconsole.log(r.ok, r.status);\n// файла нет', question: 'Что выведется?', choices: ['true 200', 'false 404', 'ошибка в консоли', 'undefined'], correct: 1,
        explain: 'Сервер ответил кодом 404 — fetch не бросает ошибку, а отдаёт ответ со статусом. Сегодня мы сами будем решать, какой статус вернуть.', notes: 'Сегодня мы по другую сторону: мы — сервер.' },
      { type: 'theory', tag: 'HTTP', section: 'HTTP', title: 'HTTP — это <em>текст</em>', lead: 'Запрос и ответ — строки по строгим правилам.', minutes: 4,
        code: '// запрос (клиент → сервер)\nPOST /orders HTTP/1.1          ← метод, путь, версия\nHost: localhost:3000            ← заголовки\nContent-Type: application/json\n                                ← пустая строка\n{"drinkId":1,"qty":2}           ← тело\n\n// ответ (сервер → клиент)\nHTTP/1.1 201 Created            ← статус\nContent-Type: application/json\n\n{"id":1,"drink":"Латте","qty":2}',
        items: [['Метод', 'GET читать, POST создать, PATCH изменить, DELETE удалить.', 'HTTP method'], ['Заголовки', 'Метаданные: тип тела, длина, разрешения.', 'headers'], ['Статус', '2xx — успех, 4xx — ошибка клиента, 5xx — сервера.', 'status code']],
        notes: 'Откройте DevTools → Network в любом сайте и покажите Headers и Response.' },
      { type: 'http', tag: 'запрос → ответ', section: 'HTTP', title: 'Запрос <em>→ сервер →</em> ответ', lead: 'Нажимайте «Следующий шаг»: что пришло, что сделал сервер, что ушло.', minutes: 6, steps: H.length, notes: 'Свяжите с React #16: учебный server.ts делал то же самое, только без сети.' },
      { type: 'theory', tag: 'сервер', section: 'Сервер', title: 'http.<em>createServer</em>', lead: 'Одна функция на все запросы. Маршруты — обычные if.', minutes: 5,
        code: 'import http from "node:http";\n\nexport function createAppServer() {\n  return http.createServer(async (req, res) => {\n    const url = new URL(req.url ?? "/", "http://localhost");\n\n    if (req.method === "GET" && url.pathname === "/menu") {\n      return sendJson(res, 200, menu);\n    }\n    const m = url.pathname.match(/^\\/menu\\/(\\d+)$/);\n    if (m && req.method === "GET") { … }\n\n    sendJson(res, 404, { error: "Не найдено" });\n  });\n}\ncreateAppServer().listen(3000);',
        items: [['req', 'Что пришло: method, url, headers, тело (поток).', 'IncomingMessage'], ['res', 'Что ответить: writeHead, end.', 'ServerResponse'], ['listen', 'Порт, на котором сервер ждёт запросы.', 'port']],
        notes: 'Каждый if — маршрут. Express сделает это красивее, но внутри — то же самое.' },
      { type: 'theory', tag: 'тело', section: 'Сервер', title: 'Тело запроса и <em>JSON</em>', lead: 'Тело приходит потоком — его надо собрать.', minutes: 4,
        code: 'async function readBody(req: http.IncomingMessage) {\n  const chunks: Buffer[] = [];\n  for await (const chunk of req) chunks.push(chunk);\n  return Buffer.concat(chunks).toString("utf8");\n}\n\nconst JSON_TYPE = "application/json; charset=utf-8";\nfunction sendJson(res: http.ServerResponse, status: number, data: unknown) {\n  res.writeHead(status, { "Content-Type": JSON_TYPE });\n  res.end(JSON.stringify(data));\n}\ntry {\n  const body = JSON.parse(await readBody(req));\n} catch {\n  return sendJson(res, 400, { error: "Неверный JSON" });\n}',
        items: [['Поток', 'Большое тело приходит частями — chunks.', 'stream'], ['charset=utf-8', 'Без него кириллица превратится в кракозябры.', 'encoding'], ['400', 'Ошибка клиента — понятный ответ, а не падение.', 'validation']],
        notes: 'Это первая из многих «ручных» вещей, которые Express сделает одной строкой: express.json().' },
      { type: 'theory', tag: 'проверка', section: 'Проверка', title: 'Как <em>проверять</em> сервер', lead: 'Браузер, файл запросов и автоматическая проверка.', minutes: 3,
        code: '# 1. браузер — только GET\nhttp://localhost:3000/menu\n\n# 2. requests.http (расширение REST Client в VS Code)\nPOST http://localhost:3000/orders\nContent-Type: application/json\n\n{ "drinkId": 1, "qty": 2 }\n\n# 3. автоматическая проверка — второй терминал\nnpm run check:api\nGET /menu → 200 · application/json · 3 шт.',
        items: [['Браузер', 'Быстро, но только GET.', 'browser'], ['REST Client', 'Любые методы и тела прямо из VS Code.', '.http files'], ['check:api', 'Все шаги ТЗ разом — сравните с «Проверка:».', 'API test']],
        notes: 'Поставьте расширение REST Client (Huachao Mao). Postman или Insomnia — тоже можно.' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Какой <em>статус</em>?', lead: 'Ученик отвечает — кликните по карточке.', minutes: 4, notes: 'Главные: 201 vs 200, 204 без тела, 400 vs 404.' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Ошибки HTTP-сервера.', minutes: 4, notes: 'Смотрите на код ответа и Content-Type — половина ошибок видна сразу.' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>сервер кофейни</em>', lead: 'Текст, JSON, 404, параметр, ?max, тело, POST, 400 и 405.', minutes: 35, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>сервер заметок</em>', lead: 'CRUD: GET, POST, PATCH, DELETE, заголовок X-Total-Count.', minutes: 15, notes: 'Спрашивайте: «какой статус здесь правильный?»' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: эхо-сервер.' },
    ],

    bugs: [
      { title: 'Клиент ждёт вечно', problem: 'По пути /menu всё работает, а по другим путям браузер крутится и ждёт вечно.', ask: 'Что сервер забыл сделать?', bad: 'if (path === "/menu") {\n  sendJson(res, 200, menu);\n}\n// для остальных путей — ничего', good: '// в конце обработчика — всегда ответ\nsendJson(res, 404, { error: "Не найдено" });', why: 'Без res.end() запрос висит до таймаута.' },
      { title: 'Кракозябры', problem: 'Хотели ответ «Привет», а в браузере «ÐŸÑ€Ð¸Ð²ÐµÑ‚».', ask: 'Чего не хватает в заголовке?', bad: 'res.writeHead(200, { "Content-Type": "text/plain" });\nres.end("Привет");   // ÐŸÑ€Ð¸Ð²ÐµÑ‚', good: '{ "Content-Type": "text/plain; charset=utf-8" }', why: 'Без charset браузер может прочитать байты в другой кодировке.' },
      { title: 'Сервер упал от запроса', problem: 'Клиент прислал кривой JSON — и сервер упал целиком.', ask: 'Как пережить плохие данные?', bad: 'const body = JSON.parse(await readBody(req));\n// {oops → SyntaxError → процесс упал', good: 'try { body = JSON.parse(raw); }\ncatch { return sendJson(res, 400, { error: "Неверный JSON" }); }', why: 'Данные клиента нельзя считать правильными. Сервер должен выжить.' },
      { title: 'Ответ дважды', problem: 'Хотели ответить 404, если напитка нет, а сервер пишет ERR_HTTP_HEADERS_SENT.', ask: 'Почему ответ ушёл дважды?', bad: 'if (!drink) sendJson(res, 404, …);\nsendJson(res, 200, drink);\n// ERR_HTTP_HEADERS_SENT', good: 'if (!drink) return sendJson(res, 404, …);\nreturn sendJson(res, 200, drink);', why: 'После ответа — return. Второй writeHead — ошибка.' },
      { title: 'Параметры в пути', problem: 'Путь /menu работает, а /menu?max=250 — нет.', ask: 'Что ещё лежит в req.url?', bad: 'if (req.url === "/menu") …\n// /menu?max=250 — не совпадает', good: 'const url = new URL(req.url ?? "/", "http://localhost");\nif (url.pathname === "/menu") …', why: 'req.url включает ?строку. Сравнивайте pathname.' },
      { title: 'React не достучался', problem: 'Сайт на React (порт 5173) не может получить данные: «blocked by CORS policy».', ask: 'Кто должен разрешить запрос?', bad: '// из http://localhost:5173:\n// blocked by CORS policy', good: 'res.writeHead(200, {\n  "Access-Control-Allow-Origin": "*", …\n});', why: 'Разные порты — разные источники. Сервер должен разрешить.' },
    ],

    practice: {
      joint: {
        title: 'Сервер кофейни', files: 'src/server.ts',
        tasks: [
          ['Сервер', 'createServer', 'НОВОЕ'],
          ['JSON', 'sendJson', 'Content-Type'],
          ['404', 'по умолчанию', 'статус'],
          ['Параметр', '/menu/:id', 'RegExp'],
          ['Строка запроса', 'URL', 'searchParams'],
          ['Тело', 'readBody', 'НОВОЕ'],
          ['POST', '201 Created', 'создать'],
          ['Ошибки', '400 · 405', 'статусы'],
        ],
      },
      solo: {
        title: 'Сервер заметок', files: 'src/server.ts',
        tasks: [
          ['Список', 'GET + заголовок', 'X-Total-Count'],
          ['Создать', 'POST', '201'],
          ['Проверка', '400', 'text'],
          ['Одна', 'GET /:id', '404'],
          ['Изменить', 'PATCH', 'spread'],
          ['Удалить', 'DELETE', '204'],
          ['Нет её', 'GET', '404'],
          ['Итог', 'GET', 'проверка'],
        ],
      },
    },

    glossary: [
      ['Протокол передачи', 'HTTP', '«эйч-ти-ти-пи»', 'запрос · ответ'],
      ['Метод', 'HTTP method', '«метод»', 'GET · POST · PATCH · DELETE'],
      ['Заголовки', 'headers', '«хедеры»', 'Content-Type'],
      ['Тело', 'body', '«боди»', 'JSON в POST'],
      ['Код ответа', 'status code', '«статус код»', '200 · 404'],
      ['Маршрут', 'route', '«роут»', 'GET /menu/:id'],
      ['Порт', 'port', '«порт»', ':3000'],
      ['Строка запроса', 'query string', '«квери»', '?max=250'],
      ['Тип содержимого', 'Content-Type', '«контент тайп»', 'application/json'],
      ['Поток', 'stream', '«стрим»', 'chunks'],
      ['Кросс-доменные запросы', 'CORS', '«корс»', 'Allow-Origin'],
      ['Предварительный запрос', 'preflight', '«префлайт»', 'OPTIONS → 204'],
      ['Конечная точка', 'endpoint', '«эндпоинт»', 'POST /orders'],
      ['Клиент', 'client', '«клиент»', 'браузер · fetch'],
    ],

    summary: [
      ['HTTP', 'protocol', ['Запрос: метод, путь, заголовки, тело.', 'Ответ: статус, заголовки, тело.', 'Всё — текст.']],
      ['Сервер', 'server', ['`http.createServer((req, res) => …)`.', '`.listen(3000)`.', 'Один обработчик — все маршруты.']],
      ['Маршруты', 'routing', ['`new URL(req.url, base)`.', 'pathname + method.', 'Параметры — RegExp, ?строка — searchParams.']],
      ['Ответ', 'response', ['`res.writeHead(status, headers)`.', '`res.end(тело)` — ровно один раз.', 'JSON + charset=utf-8.']],
      ['Тело', 'body', ['`for await (chunk of req)`.', 'Buffer.concat → строка → JSON.parse.', 'try/catch → 400.']],
      ['Статусы', 'codes', ['200 · 201 · 204 — успех.', '400 · 404 · 405 — ошибка клиента.', '500 — ошибка сервера.']],
    ],
    exceptions: [
      'Без res.end() клиент ждёт до таймаута.',
      'Второй ответ на один запрос — ERR_HTTP_HEADERS_SENT.',
      'После ответа — return.',
      'req.url содержит ?строку — сравнивайте pathname.',
      'Тело приходит потоком — его нужно собрать.',
      'Кривой JSON не должен ронять сервер — 400.',
      'Без charset=utf-8 кириллица ломается.',
      '204 — без тела.',
      'Другой порт = другой источник: нужен CORS.',
      'npm run dev перезапускает сервер при сохранении — данные в памяти обнуляются.',
    ],
  };
})();
