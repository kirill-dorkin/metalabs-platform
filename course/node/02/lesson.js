/* Node.js #2. HTTP и сервер на чистом Node.js
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0.
   23.12 (Кирилл: «чтобы темы понятно разбирались даже для новичка», минимум пять тем с кодом): пять тем вместо четырёх.
   Старая тема «Сервер» прыгала от «Привет» сразу к URL, sendJson (его нигде не показывали) и RegExp: теперь это две темы,
   «Сервер на node:http» (запуск, req, res, listen) и «Маршруты и ответ JSON» (sendJson, pathname, return, 404).
   Код тем тот же, что ученик пишет в практике (src/server.ts). «Без кода»: записка на кухню и табло ответа, два статуса.
   Показ «Весь путь запроса» перенесён в конец урока необязательным повтором: в начале он показывал ещё не объяснённое. */
(() => {
  const H = [
    { req: 'GET / HTTP/1.1\nHost: localhost:3000\nAccept: */*', srv: ['req.method → "GET"', 'req.url → "/"', 'res.writeHead(200, {…text/plain…})', 'res.end("Привет из Node!")'], res: 'HTTP/1.1 200 OK\nContent-Type: text/plain; charset=utf-8\n\nПривет из Node!', code: 200,
      say: 'Браузер отправляет текст: метод, путь, заголовки. Сервер отвечает тоже текстом: статус, заголовки, пустая строка, тело.', term: 'request / response' },
    { req: 'GET /menu HTTP/1.1\nHost: localhost:3000', srv: ['url.pathname === "/menu"', 'sendJson(res, 200, menu)', 'JSON.stringify(menu)'], res: 'HTTP/1.1 200 OK\nContent-Type: application/json; charset=utf-8\n\n[{"id":1,"title":"Латте",…},…]', code: 200,
      say: 'Данные отдаём строкой JSON и пишем Content-Type: application/json. По нему клиент понимает, что вызывать r.json().', term: 'Content-Type' },
    { req: 'GET /nope HTTP/1.1\nHost: localhost:3000', srv: ['ни один маршрут не подошёл', 'sendJson(res, 404, { error })'], res: 'HTTP/1.1 404 Not Found\nContent-Type: application/json\n\n{"error":"Не найдено"}', code: 404,
      say: 'Ни один маршрут не подошёл: 404. Сервер отвечает на каждый запрос, иначе клиент ждёт до таймаута.', term: 'status code — код ответа' },
    { req: 'GET /menu?max=250 HTTP/1.1\nHost: localhost:3000', srv: ['new URL(req.url, "http://localhost")', 'pathname → "/menu"', 'searchParams.get("max") → "250"', 'filter(price <= 250)'], res: 'HTTP/1.1 200 OK\nContent-Type: application/json\n\n[{"id":1,…},{"id":3,…}]', code: 200,
      say: 'req.url это путь вместе с ?строкой. new URL делит его на части: pathname отдельно, параметры отдельно.', term: 'query string' },
    { req: 'POST /orders HTTP/1.1\nContent-Type: application/json\n\n{"drinkId":1,"qty":2}', srv: ['for await (chunk of req) → Buffer', 'JSON.parse(тело)', 'проверка drinkId и qty', 'res.writeHead(201)'], res: 'HTTP/1.1 201 Created\nContent-Type: application/json\n\n{"id":1,"drinkId":1,"qty":2}', code: 201,
      say: 'У POST есть тело. Оно приходит частями (chunks): собираем, склеиваем, разбираем JSON. Заказ создан: 201 Created.', term: 'request body' },
    { req: 'POST /orders HTTP/1.1\nContent-Type: application/json\n\n{oops', srv: ['JSON.parse → SyntaxError', 'catch → sendJson(res, 400, …)'], res: 'HTTP/1.1 400 Bad Request\nContent-Type: application/json\n\n{"error":"Неверный JSON"}', code: 400,
      say: 'Неверные данные от клиента: 400. Сервер ловит ошибку JSON.parse в try/catch и работает дальше.', term: 'Bad Request' },
    { req: 'OPTIONS /echo HTTP/1.1\nOrigin: http://localhost:5173\nAccess-Control-Request-Method: POST', srv: ['браузер спрашивает разрешение', 'res.writeHead(204, CORS-заголовки)'], res: 'HTTP/1.1 204 No Content\nAccess-Control-Allow-Origin: *\nAccess-Control-Allow-Methods: GET, POST, OPTIONS', code: 204,
      say: 'React на порту 5173, сервер на 3000: для браузера это разные источники. Сначала он спрашивает OPTIONS, можно ли. CORS-заголовки отвечают «можно».', term: 'CORS' },
  ];

  window.LESSON = {
    track: 'node', n: 2, title: 'HTTP и сервер на чистом Node.js', standard: 2,
    methods: ['createServer', 'writeHead', 'end', 'listen', 'parse', 'stringify', 'searchParams', 'concat'],
    materials: {
      joint: { title: 'Практика: сервер кофейни', files: ['src/server.ts', 'src/check.ts', 'src/main.ts', 'requests.http'] },
      solo: { title: 'Дополнительно: сервер заметок', files: ['src/server.ts', 'src/check.ts', 'src/main.ts', 'requests.http'] },
      homework: { title: 'Домашнее задание: эхо-сервер', files: ['src/server.ts', 'src/check.ts', 'src/main.ts', 'package.json'] },
    },
    platform: {
      homework: `«Эхо-сервер»

Сервер на чистом Node.js, который повторяет всё, что ему прислали: текст из адреса, текст задом наперёд, текст несколько раз, JSON из тела запроса. Плохие запросы он встречает понятной ошибкой, а в конце считает, сколько раз к нему пришли.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Задание и ваш код в одном файле: src/server.ts. Сначала сделайте шаг 1: до него сервер не запустится, функции createAppServer ещё нет.
4. Запуск: npm run dev, адрес http://localhost:3000
5. Проверка: во втором терминале npm run check:api. Сравните строки с «Проверка».
6. Проверка типов: npm run check, должно быть 0 ошибок.

Что нужно сделать (10 шагов). В шагах 1, 2 и 6 есть заготовка с пропусками, остальное пишете сами:
• шаги 1 и 2: сервер отвечает 404 на всё, потом эхо GET /echo;
• шаг 3: нет текста, ответ 400;
• шаги 4 и 5: текст задом наперёд и повтор от 1 до 10 раз;
• шаги 6 и 7: POST /echo с JSON в теле и 400 на неверный JSON;
• шаг 8: заголовок X-Server в каждом ответе;
• шаг 9: 405 на чужой метод;
• шаг 10: статистика GET /stats.
Бонус по желанию: счёт букв в тексте.

В конце server.ts письменно ответьте на 3 вопроса.
Если что-то забыли, откройте презентацию урока или шпаргалку SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Прочитать HTTP-запрос и ответ', 'http', 'В запросе метод, путь, заголовки и тело, в ответе статус и тело'],
        ['Запустить свой сервер на Node.js', 'server', 'Функцию из `createServer` Node вызывает на каждый запрос'],
        ['Ответить JSON по методу и пути запроса', 'routes', 'Маршрут: метод и `pathname`; не подошёл ни один, ответ 404'],
        ['Принять тело запроса в JSON', 'body', 'Тело приходит частями, а на неверный JSON ответ 400'],
        ['Проверить сервер без браузера', 'test', 'Файл requests.http в VS Code и `npm run check:api`'],
      ],
    },
    end: {
      next: 'Node.js #3: Express, то же самое короче: маршруты и REST API.',
    },

    // «Без кода» (шаблон движка scene): кофейня из Node #1. Гость пишет записку на кухню, кухня отвечает на табло номером-статусом:
    // 201 «создан» и 404 «нет такого». Последний шаг: те же записки текстом, это HTTP
    scene: { main: { steps: [
      { art: 'hatch', label: 'Запрос', note: ['POST', '/orders', 'латте × 2'], say: 'Гость пишет записку на кухню: что сделать (POST, создать), куда (/orders, в заказы) и с какими данными. Так браузер шлёт запрос серверу.' },
      { art: 'hatch', label: 'Ответ 201', note: ['POST', '/orders', 'латте × 2'], status: '201', say: 'Кухня отвечает на табло: статус 201 значит «заказ создан», рядом номер заказа. Это ответ сервера.' },
      { art: 'hatch', label: 'Ответ 404', note: ['GET', '/menu/какао'], status: '404', bad: true, say: 'Попросили какао, а его нет в меню: статус 404, «не найдено». Кухня отвечает на каждую записку, иначе гость ждёт без конца.' },
      { art: 'editor', label: 'HTTP', ok: true, lines: ['POST /orders', 'HTTP/1.1 201 Created'], bad: [2, 9, 20], tip: 'ответ сервера', say: 'HTTP это такие же записки, только текстом между браузером и сервером. Сегодня пишем сервер, который их читает и отвечает.' },
    ], sum: 'Клиент присылает запрос, сервер на каждый запрос присылает ответ со статусом.', term: 'HTTP — правила записи запроса и ответа' } },

    guess: {
      // «Как думаете» перед темой «Маршруты»: что лежит в адресе запроса и как его разобрать. Код не длиннее четырёх строк
      routes: {
        prompt: 'что получится?', cols: 2, file: 'server.ts',
        items: [
          ['// пришёл запрос GET /menu?max=250\nreq.url', '"/menu?max=250"', 'string', 'Что лежит в `req.url`?', 'В `req.url` путь вместе с параметрами после `?`. Поэтому `req.url === "/menu"` здесь даст false.'],
          ['const url = new URL("/menu?max=250", "http://localhost");\nurl.pathname', '"/menu"', 'string', 'Чему равно `url.pathname`?', '`new URL` разбирает адрес на части. `pathname` это путь без `?` и параметров. Второй аргумент даёт начало адреса: без него `new URL("/menu")` бросает ошибку.'],
          ['const url = new URL("/menu?max=250", "http://localhost");\nurl.searchParams.get("max")', '"250"', 'string', 'Что вернёт?', 'Параметр после `?` приходит строкой. Число из него делают через `Number`.'],
          ['// пришёл запрос POST /menu\nreq.method === "GET" && url.pathname === "/menu"', 'false', 'boolean', 'Что получится?', 'Путь совпал, метод нет. Маршрут это метод и путь вместе, поэтому этот ответ не сработает.'],
        ],
      },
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

    slides: [
      { self: 'Тема урока: свой сервер на Node.js. Как устроены запрос и ответ, как запустить сервер, ответить JSON по маршруту, принять тело запроса и проверить сервер без браузера.\n\nНа обложке пять умений: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1,
        notes: 'Прочитайте вслух пять пунктов. В JavaScript #23 мы были клиентом и делали fetch. Сегодня пишем ту сторону, которая отвечает.' },
      { self: 'Разминка по уроку JavaScript #23: если файла нет, fetch не бросает ошибку. Он получает ответ со статусом 404, и r.ok равен false.\n\nСегодня такие статусы будет отправлять наш сервер.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>fetch</em>', lead: 'Урок JavaScript #23: статус ответа.', minutes: 2,
        code: 'const r = await fetch("/menu.json");\nconsole.log(r.ok, r.status);\n// файла нет', question: 'Что выведется?',
        choices: ['true 200', 'false 404', 'Ошибка в консоли', 'undefined'], correct: 1,
        explain: 'Сервер ответил 404: это ответ, а не ошибка сети. ok равен false, status 404.', notes: 'Голосование. Мостик: сегодня 404 будет отправлять наш сервер.' },
      { self: 'Разминка по уроку Node.js #1: без кодировки readFile даёт байты, Buffer. Строку получают с "utf8".\n\nСегодня тело запроса тоже придёт байтами.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>Buffer</em>', lead: 'Урок Node.js #1: байты и текст.', minutes: 2,
        code: 'const data = await readFile("menu.json");', question: 'Что лежит в data?', choices: ['Buffer: байты', 'Строка', 'Массив', 'Объект'], correct: 0,
        explain: 'Без кодировки приходят байты. toString("utf8") или второй аргумент "utf8" превращают их в текст.', notes: 'Голосование. Мостик: тело запроса сегодня тоже придёт байтами.' },
      { self: 'Кофейня из Node.js #1: браузер это зал, сервер это кухня. Гость пишет записку на кухню: что сделать, куда и с какими данными. Кухня отвечает на табло номером-статусом: 201 «создан», 404 «такого нет».\n\nБраузер и сервер обмениваются такими же записками, только текстом. Это HTTP.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'HTTP: <em>запрос и ответ</em>', lead: 'Как браузер и сервер договариваются.',
        minutes: 2, notes: 'Без кода. Спросите: «как кухня понимает, что приготовить и сколько?» Из записки. «А если какао нет?» Кухня всё равно отвечает.' },

      // ── Тема 1. HTTP это текст
      { self: 'HTTP это текст по правилам. Запрос: первая строка (метод, путь, версия), заголовки, пустая строка и тело.\n\nОтвет устроен так же: первая строка со статусом, заголовки, пустая строка, тело.\n\nСтатус это трёхзначное число. 2xx (от 200 до 299) значит «получилось», 4xx ошибка в запросе клиента, 5xx ошибка на сервере.',
        id: 'http', focus: [[2, 2], [3, 4], [9, 9]], type: 'theory', tag: 'тема 1 из 5', section: 'HTTP', title: 'HTTP это <em>текст</em>',
        lead: 'Запрос и ответ по строкам.', minutes: 3, lang: 'sh', file: 'HTTP',
        code: '# запрос: клиент → сервер\nPOST /orders HTTP/1.1   ← метод, путь, версия\nHost: localhost:3000   ← заголовки\nContent-Type: application/json\n← пустая строка\n{"drinkId":1,"qty":2}   ← тело\n\n# ответ: сервер → клиент\nHTTP/1.1 201 Created   ← статус\nContent-Type: application/json\n\n{"id":1,"drinkId":1,"qty":2}',
        items: [['Метод и путь', 'POST /orders: создать заказ. GET читает, DELETE удаляет.', 'HTTP method — метод'], ['Заголовки', 'Строки «имя: значение», например Content-Type.', 'headers — заголовки'], ['Статус', '2xx получилось, 4xx ошибка клиента, 5xx сервера.', 'status code — код ответа']],
        notes: 'Откройте любой сайт, F12 → Network, нажмите на запрос: те же метод, статус и заголовки. Спросите: «где здесь тело ответа?» Вкладка Response.' },
      { self: 'Проверьте себя: прочитайте запрос и ответ сервера кофейни и скажите, что произошло.', type: 'quiz', vote: true, tag: 'проверка', section: 'HTTP', title: 'Прочитайте <em>ответ</em>',
        lead: 'Сервер кофейни, запрос GET /menu/9.', minutes: 2, lang: 'sh', file: 'HTTP',
        code: '# запрос\nGET /menu/9 HTTP/1.1\nHost: localhost:3000\n\n# ответ\nHTTP/1.1 404 Not Found\nContent-Type: application/json\n\n{"error":"Нет напитка 9"}',
        question: 'Что произошло?', choices: ['Клиент попросил напиток 9, а его нет', 'Сервер сломался', 'Клиент создал напиток 9', 'Запрос не дошёл до сервера'], correct: 0,
        explain: 'GET читает, 404 из группы 4xx: такого напитка нет. Сервер работает, раз прочитал запрос и ответил. Сломанный сервер отвечает 5xx.', notes: 'Голосование. Спросите тех, кто выбрал «сломался»: «а кто тогда написал ответ?»' },

      // ── Тема 2. Сервер на node:http
      { self: 'Проверьте себя до объяснения: в Node.js #1 программа доходила до последней строки и завершалась. Что будет с этой?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Сервер', title: 'Когда сервер <em>завершится</em>?', lead: 'Скрипты из Node.js #1 доходили до конца и останавливались.', minutes: 2, file: 'server.ts',
        code: 'import http from "node:http";\n\nhttp.createServer((req, res) => {\n  res.end("Привет");\n}).listen(3000);\n\nconsole.log("Готово");',
        question: 'Что будет после «Готово»?', choices: ['Ждёт запросы и не завершается', 'Завершится, как скрипт в Node.js #1', 'Ошибка: нет браузера', 'Откроется браузер с «Привет»'], correct: 0,
        explain: 'listen оставляет программу работать: она ждёт запросы на порту 3000. Остановить её можно клавишами Ctrl+C в терминале.', notes: 'Голосование до объяснения.' },
      { self: 'В Node.js #1 программа делала дело и завершалась. Сервер работает иначе: http.createServer получает функцию, и Node вызывает её на каждый пришедший запрос.\n\nВ req то, что пришло: метод (req.method) и адрес (req.url). Через res отвечаем: writeHead ставит статус и заголовки, end отправляет тело и закрывает ответ. charset=utf-8 в Content-Type нужен, чтобы кириллица дошла без «кракозябр».\n\nlisten(3000) запускает сервер на порту 3000. Порт это номер, по которому запрос находит нужную программу на компьютере. Откройте http://localhost:3000.',
        id: 'server', focus: [[3, 7], [5, 6], [9, 11]], type: 'theory', tag: 'тема 2 из 5', section: 'Сервер', title: 'Сервер на <em>node:http</em>',
        lead: 'Одна функция отвечает на каждый запрос.', minutes: 3, file: 'server.ts',
        code: 'import http from "node:http";\n\nconst server = http.createServer((req, res) => {\n  console.log(req.method, req.url); // GET / и GET /favicon.ico\n  res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });\n  res.end("Привет из Node!");\n});\n\nserver.listen(3000, () => {\n  console.log("Сервер: http://localhost:3000");\n});',
        items: [['Обработчик', 'На каждый запрос: в req запрос, в res ответ.', 'request handler — обработчик запроса'], ['writeHead и end', 'Статус, потом тело. Без end клиент ждёт.', 'response — ответ'], ['listen', 'Ждёт запросы на порту 3000.', 'port — порт']],
        notes: 'Запустите код, откройте localhost:3000 и покажите строку в терминале на каждый запрос. Спросите: «почему запросов два?» Браузер сам просит ещё /favicon.ico, значок вкладки.' },
      { self: 'Попробуйте сами: сервер отвечает «Привет» на любой запрос и слушает порт 3000.', type: 'try', tag: 'пропуски', section: 'Сервер',
        title: 'Запустите <em>сервер</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// сервер:\n//   на любой запрос ответ «Привет»\n//   статус 200\n//   порт 3000']], file: 'server.ts',
        task: 'Что вписать вместо каждого ___?',
        how: 'const server = http.___((req, res) => {\n  res.writeHead(200, {\n    "Content-Type": "text/plain; charset=utf-8",\n  });\n  res.___("Привет");\n});\nserver.___(3000);',
        answer: 'const server = http.createServer((req, res) => {\n  res.writeHead(200, {\n    "Content-Type": "text/plain; charset=utf-8",\n  });\n  res.end("Привет");\n});\nserver.listen(3000);',
        lines: [['createServer', 'функция на каждый запрос.'], ['res.end', 'закончить ответ, иначе клиент ждёт.'], ['listen(3000)', 'ждать запросы на порту 3000.']],
        notes: 'Доп. вопрос: «как открыть?» http://localhost:3000 в браузере. «Что будет без res.end?» Вкладка крутится и ждёт.' },

      // ── Тема 3. Маршруты и ответ JSON
      { self: 'Новое: new URL разбирает адрес запроса на части. Подумайте, что получится в каждой карточке, и только потом откройте её.', type: 'guess', demo: 'routes',
        tag: 'как думаете', section: 'Маршруты', title: 'Что лежит <em>в адресе</em>?', lead: 'Пришёл запрос GET /menu?max=250. Как сервер узнает путь и параметр?', minutes: 2,
        notes: 'Пусть 2–3 человека скажут версии до открытия. Главное: в req.url путь вместе с ?строкой, а маршрут это метод и путь.' },
      { self: 'Маршрут это метод и путь вместе: GET /menu отдаёт меню, POST /orders создаёт заказ.\n\nreq.url хранит путь вместе с ?строкой. new URL разбирает адрес на части: url.pathname это путь без параметров. Второй аргумент "http://localhost" нужен, потому что в req.url нет начала адреса, а без него new URL бросает ошибку Invalid URL. В TypeScript req.url может быть undefined: ?? "/" подставит "/".\n\nsendJson это свой помощник на все ответы: статус, Content-Type: application/json и тело через JSON.stringify. После ответа return: второй ответ на тот же запрос даёт ошибку ERR_HTTP_HEADERS_SENT. Не подошёл ни один маршрут: 404.',
        id: 'routes', focus: [[2, 6], [9, 10], [11, 13]], type: 'theory', tag: 'тема 3 из 5', section: 'Маршруты', title: 'Маршруты и <em>ответ JSON</em>',
        lead: 'Метод и путь решают, что отдать клиенту.', minutes: 3, file: 'server.ts',
        code: 'const menu = [{ id: 1, title: "Латте", price: 250 }];\nconst JSON_TYPE = "application/json; charset=utf-8";\nfunction sendJson(res: http.ServerResponse, status: number, data: unknown) {\n  res.writeHead(status, { "Content-Type": JSON_TYPE });\n  res.end(JSON.stringify(data));\n}\n\nhttp.createServer((req, res) => {\n  const url = new URL(req.url ?? "/", "http://localhost");\n  if (req.method === "GET" && url.pathname === "/menu") {\n    return sendJson(res, 200, menu);\n  }\n  sendJson(res, 404, { error: "Не найдено" });\n});',
        items: [['sendJson', 'Статус, тип JSON и тело одним вызовом.', 'Content-Type — тип содержимого'], ['Маршрут', 'Метод и pathname: путь без ?строки.', 'route — маршрут'], ['return и 404', 'После ответа return. Ничего не подошло: 404.', 'status code — код ответа']],
        notes: 'Спросите: «зачем return на строке 11?» Без него код дойдёт до строки 13 и ответит второй раз: ERR_HTTP_HEADERS_SENT.' },
      { self: 'Попробуйте сами: GET /menu?max=250 отдаёт только напитки не дороже 250. Это шаг 5 практики.', type: 'try', tag: 'пропуски', section: 'Маршруты',
        title: 'Меню <em>до цены</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// GET /menu?max=250\n//   только напитки не дороже 250\n//   ответ JSON, статус 200']], file: 'server.ts',
        task: 'Что вписать вместо каждого ___?',
        how: 'const url = new URL(req.url ?? "/", "http://localhost");\nif (req.method === "___" && url.___ === "/menu") {\n  const max = Number(url.searchParams.get("max") ?? 1000);\n  return ___(res, 200, menu.filter((d) => d.price <= max));\n}',
        answer: 'const url = new URL(req.url ?? "/", "http://localhost");\nif (req.method === "GET" && url.pathname === "/menu") {\n  const max = Number(url.searchParams.get("max") ?? 1000);\n  return sendJson(res, 200, menu.filter((d) => d.price <= max));\n}',
        lines: [['"GET"', 'меню читают, значит метод GET.'], ['pathname', 'путь без ?max=250.'], ['sendJson', 'статус, тип JSON и тело одним вызовом.']],
        notes: 'Доп. вопрос: «что придёт по /menu без ?max?» get вернёт null, ?? подставит 1000, придут все напитки.' },

      // ── Тема 4. Тело запроса и JSON
      { self: 'Проверьте себя до объяснения: клиент прислал тело с ключом без кавычек, и JSON.parse упал. Что должен сделать сервер?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Тело', title: 'Пришёл <em>неверный JSON</em>', lead: 'Клиент забыл кавычки у ключа.', minutes: 2,
        code: 'const body = "{drinkId:1}";   // ключ без кавычек\nJSON.parse(body);              // SyntaxError',
        question: 'Что сделать серверу?', choices: ['Ответить 400 с понятной ошибкой', 'Остановиться с ошибкой в терминале', 'Ответить 200 и пустое тело', 'Ничего не отвечать'],
        correct: 0, explain: '400 значит «ошибка в запросе клиента». Сервер ловит SyntaxError в try/catch, отвечает 400 и работает дальше для остальных клиентов.', notes: 'Голосование до объяснения.' },
      { self: 'У POST есть тело. Оно приходит по сети частями (chunks), и сервер собирает их сам.\n\nfor await…of похож на for…of по массиву, только ждёт каждую часть, пока она едет по сети. Buffer.concat склеивает байты, toString("utf8") делает из них строку, как readFile в Node.js #1. Из-за await обработчик стал async.\n\nJSON.parse бросает ошибку на неверном теле. Ловим её в catch и отвечаем 400. Иначе даём заказу номер id (длина списка плюс один), сохраняем и отвечаем 201 Created.',
        id: 'body', focus: [[2, 3], [4, 4], [8, 13]], type: 'theory', tag: 'тема 4 из 5', section: 'Тело', title: 'Тело запроса <em>и JSON</em>',
        lead: 'Собрать части, разобрать, ответить 201 или 400.', minutes: 3, file: 'server.ts',
        code: 'async function readBody(req: http.IncomingMessage) {\n  const chunks: Buffer[] = [];\n  for await (const chunk of req) chunks.push(chunk);\n  return Buffer.concat(chunks).toString("utf8");\n}\n// внутри http.createServer(async (req, res) => { … })\nif (req.method === "POST" && url.pathname === "/orders") {\n  let body;\n  try { body = JSON.parse(await readBody(req)); }\n  catch { return sendJson(res, 400, { error: "Неверный JSON" }); }\n  const order = { id: orders.length + 1, ...body };\n  orders.push(order);\n  return sendJson(res, 201, order);\n}',
        items: [['for await', 'Ждёт каждую часть тела, пока она едет по сети.', 'stream — поток'], ['Buffer.concat', 'Склеивает части, toString("utf8") делает строку.', 'Buffer — байты'], ['400 и 201', 'Неверный JSON: 400. Заказ создан: 201.', 'Bad Request — ошибка в запросе']],
        notes: 'Спросите: «зачем await перед readBody?» Части ещё едут по сети. «Что будет без try/catch?» Ошибка остановит весь сервер.' },
      { self: 'Проверьте себя: почему тело запроса читают через for await, а не одной строкой?', type: 'quiz', vote: true, tag: 'проверка', section: 'Тело',
        title: 'Почему <em>for await</em>?', lead: 'Чтение тела.', minutes: 2, question: 'Почему тело читают через for await?',
        choices: ['Тело приходит частями, их ждут по одной', 'for await работает быстрее for', 'Так требует TypeScript', 'Иначе сервер ответит 404'], correct: 0,
        explain: 'Большое тело идёт по сети кусками. for await берёт их по мере прихода, потом Buffer.concat склеивает.', notes: 'Голосование.' },

      // ── Тема 5. Как проверять сервер
      { self: 'Проверьте себя до объяснения: из адресной строки браузер отправляет только GET. Как проверить POST /orders?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Тест сервера', title: 'Как проверить <em>POST</em>?', lead: 'Адресная строка браузера отправляет только GET.', minutes: 2,
        question: 'Как проверить POST /orders?', choices: ['Файлом requests.http в VS Code', 'Открыть адрес и нажать F5', 'Дописать ?method=POST к адресу', 'Через console.log в браузере'], correct: 0,
        explain: 'Расширение REST Client отправляет любой запрос прямо из файла .http: метод, заголовки и тело. ?method=POST останется частью адреса GET-запроса.', notes: 'Голосование до объяснения.' },
      { self: 'Браузер проверяет быстро, но только GET.\n\nФайл requests.http с расширением REST Client отправляет любой метод с заголовками и телом прямо из VS Code: над запросом ссылка Send Request, ответ открывается справа.\n\nnpm run check:api во втором терминале отправляет запросы по всем шагам задания и печатает ответы: сравните их со строками «Проверка:» в задании.',
        id: 'test', focus: [[1, 2], [4, 8], [10, 12]], type: 'theory', tag: 'тема 5 из 5', section: 'Тест сервера', title: 'Как <em>проверять</em> сервер',
        lead: 'Браузер, REST Client, автопроверка.', minutes: 3, lang: 'sh',
        code: '# 1. браузер: только GET\nhttp://localhost:3000/menu\n\n# 2. requests.http (расширение REST Client)\nPOST http://localhost:3000/orders\nContent-Type: application/json\n\n{ "drinkId": 1, "qty": 2 }\n\n# 3. автоматическая проверка: второй терминал\nnpm run check:api\nGET /menu → 200 · application/json · 3 шт.',
        items: [['Браузер', 'Быстро, но только GET.', 'browser — браузер'], ['REST Client', 'Любой метод с телом из VS Code.', '.http files — файлы запросов'], ['check:api', 'Все шаги задания разом.', 'API test — проверка API']],
        notes: 'Покажите на экране: над запросом в .http появляется ссылка Send Request, ответ открывается справа со статусом и заголовками.' },
      { self: 'Попробуйте сами: запрос в requests.http, который создаёт заказ.', type: 'try', tag: 'пропуски', section: 'Тест сервера',
        title: 'Напишите <em>запрос</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2, lang: 'sh',
        code: [['задача', '# создать заказ:\n#   метод создания\n#   путь /orders\n#   тело в JSON']], file: 'requests.http',
        task: 'Что вписать вместо каждого ___?', how: '___ http://localhost:3000/orders\nContent-Type: application/___\n\n{ "drinkId": 1, "qty": 2 }',
        answer: 'POST http://localhost:3000/orders\nContent-Type: application/json\n\n{ "drinkId": 1, "qty": 2 }',
        lines: [['POST', 'метод создания.'], ['application/json', 'тело в формате JSON.']], notes: 'Доп. вопрос: «какой статус ждём?» 201.' },

      // ── Повтор и ошибки: необязательные, движок покажет, если останется время
      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала смотрим статус и терминал сервера.', minutes: 3,
        notes: 'Каждый раз спрашивайте: «какой статус пришёл? что в терминале сервера?»' },
      { optional: true, self: 'Повторите урок по шагам: семь запросов к серверу кофейни. Для каждого видно, что пришло, что сделал сервер и что ушло обратно.\n\nПоследний шаг, CORS, пригодится, когда React будет обращаться к своему серверу.', type: 'http', tag: 'повтор', section: 'Закрепление', title: 'Весь путь <em>запроса</em>', lead: 'Нажимайте «Следующий шаг»: что пришло, что сделал сервер, что ушло.', minutes: 3, steps: H.length, notes: 'Если осталось время. Последний шаг про CORS: React на 5173 стучится к серверу на 3000. В домашнем задании CORS нет.' },
      { type: 'type', project: 'Сервер предсказаний', tag: 'проект урока', section: 'Практика', title: 'Сервер <em>предсказаний</em>', lead: 'Печатаете маршрут, и магический шар начинает отвечать.', minutes: 16, self: 'Нажмите «Собрать проект»: код печатают поверх бледного образца. После каждого шага отправьте запросы в окне «Мой проект» и посмотрите, что ответил сервер. Ответы записаны с настоящего сервера. В конце проект можно скачать и запустить у себя: на http://localhost:3000 откроется живой шар, и друзья смогут спросить его о будущем.', notes: 'Каждый печатает в своём темпе. На слайде видно, сколько собрал каждый. Ждать всех не нужно: не успели, продолжат дома с того же места. После второго шага спросите: «почему у Айбека и Тимура одно предсказание?» В обоих именах по пять букв, сервер смотрит только на длину. После последнего: «путь /book один, как сервер понял, что делать?» По методу: GET читает, POST добавляет.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm run dev. Во втором терминале npm run check:api.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>сервер кофейни</em>',
        lead: 'Текст, JSON, 404, параметр, ?max, тело, POST, 400 и 405.', minutes: 24, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nДальше самостоятельная работа. Домашнее задание ждёт в кабинете.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: сервер заметок. GET, POST, PATCH и DELETE и заголовок X-Total-Count.\n\nПосле каждого шага проверяйте запросом из requests.http. В конце npm run check:api.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>сервер заметок</em>',
        lead: 'GET, POST, PATCH, DELETE, заголовок X-Total-Count.', minutes: 15, notes: 'Для тех, кто сделал практику урока раньше. Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'Клиент ждёт вечно', problem: 'По пути /menu всё работает, а по другим путям браузер крутится и ждёт вечно.', ask: 'Что сервер забыл сделать?', bad: 'if (url.pathname === "/menu") {\n  return sendJson(res, 200, menu);\n}\n// для остальных путей ничего', good: '// в конце обработчика ответ на всё остальное\nsendJson(res, 404, { error: "Не найдено" });', why: 'Без res.end() ответ не закончен, и запрос висит до таймаута.' },
      { title: 'Кракозябры', problem: 'Хотели ответ «Привет», а в браузере «ÐŸÑ€Ð¸Ð²ÐµÑ‚».', ask: 'Чего не хватает в заголовке?', bad: 'res.writeHead(200, { "Content-Type": "text/plain" });\nres.end("Привет");   // ÐŸÑ€Ð¸Ð²ÐµÑ‚', good: '{ "Content-Type": "text/plain; charset=utf-8" }', why: 'Без charset браузер может прочитать байты в другой кодировке.' },
      { title: 'Сервер упал от запроса', problem: 'Клиент прислал неверный JSON, и сервер остановился целиком.', ask: 'Как пережить плохие данные?', bad: 'const body = JSON.parse(await readBody(req));\n// {oops → SyntaxError → процесс остановился', good: 'try { body = JSON.parse(await readBody(req)); }\ncatch { return sendJson(res, 400, { error: "Неверный JSON" }); }', why: 'Данные от клиента бывают неверными. Сервер ловит ошибку и отвечает 400.' },
      { title: 'Ответ дважды', problem: 'Хотели ответить 404, если напитка нет, а сервер пишет ERR_HTTP_HEADERS_SENT.', ask: 'Почему ответ ушёл дважды?', bad: 'if (!drink) sendJson(res, 404, …);\nsendJson(res, 200, drink);\n// ERR_HTTP_HEADERS_SENT', good: 'if (!drink) return sendJson(res, 404, …);\nreturn sendJson(res, 200, drink);', why: 'После ответа нужен return. Второй writeHead на тот же запрос даёт ошибку.' },
      { title: 'Параметры в пути', problem: 'Путь /menu работает, а /menu?max=250 нет.', ask: 'Что ещё лежит в req.url?', bad: 'if (req.url === "/menu") …\n// "/menu?max=250" не совпадает', good: 'const url = new URL(req.url ?? "/", "http://localhost");\nif (url.pathname === "/menu") …', why: 'req.url включает ?строку. Сравнивают url.pathname.' },
      { title: 'React не достучался', problem: 'Сайт на React (порт 5173) не может получить данные: «blocked by CORS policy».', ask: 'Кто должен разрешить запрос?', bad: '// из http://localhost:5173:\n// blocked by CORS policy', good: 'res.writeHead(200, {\n  "Access-Control-Allow-Origin": "*", …\n});', why: 'Другой порт для браузера другой источник. Разрешает сервер своими заголовками.' },
    ],

    practice: {
      joint: {
        title: 'Сервер кофейни', files: 'src/server.ts',
        tasks: [
          ['Сервер', 'createServer', 'НОВОЕ'],
          ['JSON', 'sendJson', 'Content-Type'],
          ['404', 'по умолчанию', 'статус'],
          ['Параметр', '/menu/:id', 'split'],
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
          ['Проверка', '400', 'от 3 знаков'],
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
      ['Обработчик запроса', 'request handler', '«реквест хэндлер»', '(req, res) => …'],
      ['Маршрут', 'route', '«роут»', 'GET /menu'],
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
      ['HTTP', 'protocol', ['Запрос: метод, путь, заголовки, тело.', 'Ответ: статус, заголовки, тело.', 'Всё это текст.']],
      ['Сервер', 'server', ['`http.createServer((req, res) => …)`.', '`.listen(3000)`: ждёт запросы на порту.', 'Один обработчик на все маршруты.']],
      ['Маршруты', 'routing', ['`new URL(req.url ?? "/", "http://localhost")`.', 'Метод и `url.pathname` вместе.', 'Параметр после ?: `url.searchParams.get("max")`.']],
      ['Ответ', 'response', ['`res.writeHead(status, headers)`.', '`res.end(тело)` ровно один раз, после него return.', 'JSON: `application/json; charset=utf-8`.']],
      ['Тело', 'body', ['`for await (const chunk of req)`.', '`Buffer.concat` → строка → `JSON.parse`.', 'try/catch → 400, создано → 201.']],
      ['Статусы', 'codes', ['200 · 201 · 204: получилось.', '400 · 404 · 405: ошибка в запросе.', '500: ошибка на сервере.']],
    ],
    exceptions: [
      'Без res.end() клиент ждёт до таймаута.',
      'Второй ответ на один запрос даёт ERR_HTTP_HEADERS_SENT.',
      'После ответа return.',
      'req.url содержит ?строку: сравнивайте url.pathname.',
      'Тело приходит потоком, его собирают через for await.',
      'Неверный JSON не должен останавливать сервер: ответ 400.',
      'Без charset=utf-8 кириллица ломается.',
      'Ответ 204 идёт без тела.',
      'Другой порт для браузера другой источник: нужен CORS.',
      'npm run dev перезапускает сервер при сохранении, и данные в памяти обнуляются.',
    ],
  };
})();
