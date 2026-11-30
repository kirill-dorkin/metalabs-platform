/* Node.js #2. HTTP и сервер на чистом Node.js
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0: цели и главное для итога, две разминки
   голосованием, «без кода» шаблоном движка (записка-запрос и ответ), у каждой темы вопрос до объяснения и действие после.
   Свой вид «запрос, сервер, ответ» оставлен в первой теме. Задания практики и домашнее задание прежние. */
(() => {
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
    track: 'node', n: 2, title: 'HTTP и сервер на чистом Node.js', standard: 2,
    methods: ['createServer', 'writeHead', 'end', 'listen', 'match', 'parse', 'stringify', 'searchParams', 'concat'],
    materials: {
      joint: { title: 'Практика: сервер кофейни', files: ['src/server.ts', 'src/check.ts', 'src/main.ts', 'requests.http'] },
      solo: { title: 'Дополнительно: сервер заметок', files: ['src/server.ts', 'src/check.ts', 'src/main.ts', 'package.json'] },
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
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Прочитать HTTP-запрос и ответ', 'http', 'Метод, путь, заголовки и тело; статус 2xx, 4xx или 5xx'],
        ['Написать сервер на чистом Node.js', 'server', '`createServer((req, res) => …)`: маршрут по методу и пути'],
        ['Принять тело запроса в JSON', 'body', 'Тело приходит частями, а на неверный JSON ответ 400'],
        ['Проверить сервер без браузера', 'test', 'Файл requests.http в VS Code и `npm run check:api`'],
      ],
    },
    end: {
      next: 'Node.js #3: Express, то же самое короче: маршруты и REST API.',
    },

    // «Без кода» (шаблон движка scene): записка-запрос и ответ со статусом; HTTP так же
    scene: { main: { steps: [{ art: 'form', label: 'Записка-запрос', title: 'ЗАПРОС', rows: [['Метод', 'POST'], ['Путь', '/orders'], ['Тело', 'латте × 2']], say: 'Клиент пишет записку: что сделать, куда и с какими данными. Это запрос.' }, { art: 'board', label: 'Ответ со статусом', screen: true, title: 'ОТВЕТ', rows: [['Статус', '201'], ['Заказ', '№ 1']], say: 'Кухня отвечает с номером: 201 значит «заказ принят», 404 значит «такого нет». Это ответ.' }, { art: 'editor', label: 'HTTP', ok: true, lines: ['POST /orders', 'HTTP/1.1 201 Created'], bad: [2, 9, 20], tip: 'статус', say: 'HTTP это такие записки текстом между браузером и сервером. Сегодня пишем сервер, который их читает.' }], sum: 'HTTP это запрос и ответ текстом: сервер читает и отвечает.', term: 'HTTP — протокол запросов' } },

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
      { self: 'Тема урока: свой сервер. Как устроены запрос и ответ, как написать сервер на node:http, принять тело в JSON и проверить сервер без браузера.\n\nНа обложке четыре умения: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1,
        notes: 'Прочитайте вслух четыре пункта. В JS #23 мы были клиентом и делали fetch. Сегодня становимся сервером.' },
      { self: 'Разминка по уроку JS #23: если файла нет, fetch не бросает ошибку. Он получает ответ со статусом 404, и r.ok равен false.\n\nСегодня такие статусы будет отправлять наш сервер.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>fetch</em>', lead: 'Урок JS #23: статус ответа.', minutes: 2,
        code: 'const r = await fetch("/menu.json");\nconsole.log(r.ok, r.status);\n// файла нет', question: 'Что выведется?',
        choices: ['true 200', 'false 404', 'Ошибка в консоли', 'undefined'], correct: 1,
        explain: 'Сервер ответил 404: это ответ, а не ошибка сети. ok равен false, status 404.', notes: 'Голосование.' },
      { self: 'Разминка по уроку Node #1: без кодировки readFile даёт байты, Buffer. Строку получают с "utf8".\n\nСегодня тело запроса тоже придёт байтами.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>Buffer</em>', lead: 'Урок Node #1: байты и текст.', minutes: 2,
        code: 'const data = await readFile("menu.json");', question: 'Что лежит в data?', choices: ['Buffer: байты', 'Строка', 'Массив', 'Объект'], correct: 0,
        explain: 'Без кодировки приходят байты. toString("utf8") или второй аргумент "utf8" превращают их в текст.', notes: 'Голосование.' },
      { self: 'HTTP похож на записки между гостем и кухней: в записке что сделать, куда и с какими данными, в ответе номер-статус.\n\nБраузер и сервер обмениваются такими записками текстом. Сегодня пишем сервер, который их читает и отвечает.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'HTTP: <em>записка и ответ</em>', lead: 'Запрос и ответ текстом.',
        minutes: 2, notes: 'Без кода. Спросите: «как кухня понимает, что принести и на какой стол?» Из записки.' },
      { self: 'HTTP это текст. В запросе метод (GET читать, POST создать, PATCH изменить, DELETE удалить), путь, заголовки, пустая строка и тело.\n\nВ ответе статус: 2xx успех, 4xx ошибка клиента, 5xx ошибка сервера. Потом заголовки и тело.',
        id: 'http', focus: [[2, 2], [3, 4], [8, 9]], type: 'theory', tag: 'тема 1 из 4', section: 'HTTP', title: 'HTTP это <em>текст</em>',
        lead: 'Запрос и ответ по строкам.', minutes: 3, lang: 'sh',
        code: '# запрос (клиент → сервер)\nPOST /orders HTTP/1.1          ← метод, путь, версия\nHost: localhost:3000            ← заголовки\nContent-Type: application/json\n                                ← пустая строка\n{"drinkId":1,"qty":2}           ← тело\n\n# ответ (сервер → клиент)\nHTTP/1.1 201 Created            ← статус\nContent-Type: application/json\n\n{"id":1,"drink":"Латте","qty":2}',
        items: [['Метод', 'GET читать, POST создать, PATCH изменить, DELETE удалить.', 'HTTP method — метод'], ['Заголовки', 'Тип тела, длина, разрешения.', 'headers — заголовки'], ['Статус', '2xx успех, 4xx ошибка клиента, 5xx сервера.', 'status code — код ответа']],
        notes: 'Покажите вкладку Network в браузере: тот же запрос и ответ.' },
      { self: 'Проверьте себя: каким методом создают новый заказ?', type: 'quiz', vote: true, tag: 'проверка', section: 'HTTP', title: 'Какой <em>метод</em>?',
        lead: 'Создать новый заказ.', minutes: 2, question: 'Каким методом создают заказ?', choices: ['POST', 'GET', 'DELETE', 'PATCH'], correct: 0,
        explain: 'POST создаёт, GET читает, PATCH меняет часть, DELETE удаляет. Ответ на создание обычно 201.', notes: 'Голосование.' },
      { self: 'Пройдите по шагам путь одного запроса: браузер отправил запрос, сервер прочитал метод и путь, выбрал ответ и отправил его со статусом.', type: 'http', tag: 'запрос → ответ', section: 'HTTP', title: 'Запрос <em>→ сервер →</em> ответ', lead: 'Нажимайте «Следующий шаг»: что пришло, что сделал сервер, что ушло.', minutes: 3, steps: H.length, notes: 'Свяжите с React #16: учебный server.ts делал то же самое, только без сети.' },
      { self: 'Проверьте себя до объяснения: обработчик сервера нашёл меню, но не вызвал res.end(). Что увидит клиент?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Сервер', title: 'Забыли <em>res.end()</em>', lead: 'Ответ не закончен.', minutes: 2, question: 'Что увидит клиент?',
        choices: ['Запрос будет висеть без ответа', 'Пустую страницу сразу', 'Ошибку 500', 'Ответ 200 с меню'], correct: 0,
        explain: 'Пока сервер не вызвал end, ответ не закончен: браузер ждёт, крутится загрузка.', notes: 'Голосование до объяснения.' },
      { self: 'http.createServer получает функцию, которую Node вызывает на каждый запрос. В req то, что пришло: метод, адрес, заголовки. В res то, чем отвечаем: writeHead и end.\n\nМаршрут выбирают по методу и пути. Ничего не подошло: 404.\n\nlisten(3000) запускает сервер на порту 3000.',
        id: 'server', focus: [[3, 4], [6, 11], [13, 13]], type: 'theory', tag: 'тема 2 из 4', section: 'Сервер', title: 'http.<em>createServer</em>',
        lead: 'Функция на каждый запрос.', minutes: 3, file: 'server.ts',
        code: 'import http from "node:http";\nexport function createAppServer() {\n  return http.createServer(async (req, res) => {\n    const url = new URL(req.url ?? "/", "http://localhost");\n\n    if (req.method === "GET" && url.pathname === "/menu") {\n      return sendJson(res, 200, menu);\n    }\n    const m = url.pathname.match(/^\\/menu\\/(\\d+)$/);\n    if (m && req.method === "GET") { … }\n    sendJson(res, 404, { error: "Не найдено" });\n  });\n}\ncreateAppServer().listen(3000);',
        items: [['req', 'Что пришло: метод, адрес, заголовки, тело.', 'IncomingMessage — входящий запрос'], ['Маршрут', 'По методу и пути, иначе 404.', 'routing — маршрутизация'], ['listen', 'Порт, на котором сервер ждёт запросы.', 'port — порт']],
        notes: 'Сервер на чистом Node длинный. В Node #3 то же самое короче на Express.' },
      { self: 'Попробуйте сами: сервер отвечает «Привет» на любой запрос и слушает порт 3000.', type: 'try', tag: 'пропуски', section: 'Сервер',
        title: 'Запустите <em>сервер</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// сервер:\n//   на любой запрос ответ «Привет»\n//   статус 200\n//   порт 3000']], file: 'server.ts',
        task: 'Что вписать вместо каждого ___?',
        how: 'const server = http.___((req, res) => {\n  res.writeHead(200);\n  res.___("Привет");\n});\nserver.___(3000);',
        answer: 'const server = http.createServer((req, res) => {\n  res.writeHead(200);\n  res.end("Привет");\n});\nserver.listen(3000);',
        lines: [['createServer', 'функция на каждый запрос.'], ['res.end', 'закончить ответ, иначе клиент ждёт.'], ['listen(3000)', 'ждать запросы на порту 3000.']],
        notes: 'Доп. вопрос: «как открыть?» http://localhost:3000 в браузере.' },
      { self: 'Проверьте себя до объяснения: клиент прислал тело {drinkId:1}, это неверный JSON. Что должен сделать сервер?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Тело', title: 'Неверный <em>JSON</em>', lead: 'Тело без кавычек.', minutes: 2,
        question: 'Что сделать серверу с неверным JSON?', choices: ['Ответить 400 с понятной ошибкой', 'Упасть', 'Ответить 200', 'Ничего не отвечать'],
        correct: 0, explain: '400 значит «ошибка клиента»: клиент прислал не то. Сервер не падает и объясняет, что не так.', notes: 'Голосование до объяснения.' },
      { self: 'Тело запроса приходит потоком, частями (chunks). Их собирают через for await и склеивают в строку.\n\nЧтобы кириллица в ответе не сломалась, в Content-Type пишут charset=utf-8.\n\nJSON.parse может упасть на неверном теле: ловим и отвечаем 400.',
        id: 'body', focus: [[1, 5], [7, 8], [10, 14]], type: 'theory', tag: 'тема 3 из 4', section: 'Тело', title: 'Тело запроса <em>и JSON</em>',
        lead: 'Собрать, разобрать, ответить 400.', minutes: 3, file: 'server.ts',
        code: 'async function readBody(req: IncomingMessage) {\n  const chunks: Buffer[] = [];\n  for await (const chunk of req) chunks.push(chunk);\n  return Buffer.concat(chunks).toString("utf8");\n}\n\n// charset=utf-8: кириллица не сломается\nres.writeHead(200, { "Content-Type": JSON_TYPE });\n\ntry {\n  const body = JSON.parse(await readBody(req));\n} catch {\n  return sendJson(res, 400, { error: "Неверный JSON" });\n}',
        items: [['Поток', 'Большое тело приходит частями.', 'stream — поток'], ['charset=utf-8', 'Кодировка ответа для кириллицы.', 'encoding — кодировка'], ['400', 'Ошибка клиента: понятный ответ, а не падение.', 'validation — проверка']],
        notes: 'JSON_TYPE = "application/json; charset=utf-8", объявлен один раз.' },
      { self: 'Проверьте себя: почему тело запроса читают через for await, а не одной строкой?', type: 'quiz', vote: true, tag: 'проверка', section: 'Тело',
        title: 'Почему <em>for await</em>?', lead: 'Чтение тела.', minutes: 2, question: 'Почему тело читают через for await?',
        choices: ['Тело приходит частями, потоком', 'Так быстрее', 'Так требует TypeScript', 'Иначе ответ 404'], correct: 0,
        explain: 'Большое тело идёт по сети кусками. for await собирает их по мере прихода, потом их склеивают.', notes: 'Голосование.' },
      { self: 'Проверьте себя до объяснения: в адресной строке браузер делает только GET. Как проверить POST /orders?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Тест сервера', title: 'Как проверить <em>POST</em>?', lead: 'Браузер умеет только GET.', minutes: 2,
        question: 'Как проверить POST /orders?', choices: ['Файлом requests.http в VS Code', 'Никак', 'Нажать F5', 'Через console.log'], correct: 0,
        explain: 'Расширение REST Client отправляет любые запросы прямо из файла .http: метод, заголовки и тело.', notes: 'Голосование до объяснения.' },
      { self: 'Браузер проверяет быстро, но только GET.\n\nФайл requests.http с расширением REST Client отправляет любой метод с заголовками и телом прямо из VS Code.\n\nnpm run check:api во втором терминале проверяет все шаги задания разом.',
        id: 'test', focus: [[1, 2], [4, 8], [10, 12]], type: 'theory', tag: 'тема 4 из 4', section: 'Тест сервера', title: 'Как <em>проверять</em> сервер',
        lead: 'Браузер, REST Client, автопроверка.', minutes: 2, lang: 'sh',
        code: '# 1. браузер: только GET\nhttp://localhost:3000/menu\n\n# 2. requests.http (расширение REST Client)\nPOST http://localhost:3000/orders\nContent-Type: application/json\n\n{ "drinkId": 1, "qty": 2 }\n\n# 3. автоматическая проверка: второй терминал\nnpm run check:api\nGET /menu → 200 · application/json · 3 шт.',
        items: [['Браузер', 'Быстро, но только GET.', 'browser — браузер'], ['REST Client', 'Любые методы и тела из VS Code.', '.http files — файлы запросов'], ['check:api', 'Все шаги задания разом.', 'API test — проверка API']],
        notes: 'Над запросом в .http появляется ссылка Send Request.' },
      { self: 'Попробуйте сами: запрос в requests.http, который создаёт заказ.', type: 'try', tag: 'пропуски', section: 'Тест сервера',
        title: 'Напишите <em>запрос</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2, lang: 'sh',
        code: [['задача', '# создать заказ:\n#   метод создания\n#   путь /orders\n#   тело в JSON']], file: 'requests.http',
        task: 'Что вписать вместо каждого ___?', how: '___ http://localhost:3000/orders\nContent-Type: application/___\n\n{ "drinkId": 1, "qty": 2 }',
        answer: 'POST http://localhost:3000/orders\nContent-Type: application/json\n\n{ "drinkId": 1, "qty": 2 }',
        lines: [['POST', 'метод создания.'], ['application/json', 'тело в формате JSON.']], notes: 'Доп. вопрос: «какой статус ждём?» 201.' },
      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала смотрим статус и терминал сервера.', minutes: 3,
        notes: 'Каждый раз спрашивайте: «какой статус пришёл? что в терминале сервера?»' },
      { type: 'type', tag: 'на время', section: 'Практика', title: 'Печатаем <em>код</em>', lead: 'Код из тем урока: наберите его сами и сравните с прошлым разом.', minutes: 5, self: "Нажмите на код и печатайте прямо по нему, пока идёт время. Ещё не набранное — бледное, набранное верно — ярким цветом, ошибка — красным. Раскладка — английская. Отступы в начале строк можно не ставить. Результат — знаков в минуту: в следующий раз сравните с собой.", notes: 'Выберите время на код (− и +) и нажмите «Старт» — у всех пойдёт время; самим печатать не нужно. Под кодом видно, кто сколько набрал. «Закончить» — остановить раньше, «Следующий код» — дальше. Цель — привычка печатать код быстро, а не соревнование: результат каждый видит только свой.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm run dev. Во втором терминале npm run check:api.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>сервер кофейни</em>',
        lead: 'Текст, JSON, 404, параметр, ?max, тело, POST, 400 и 405.', minutes: 35, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока. Дальше самостоятельная работа и домашнее задание.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное. Потом тест урока.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: сервер заметок. GET, POST, PATCH и DELETE и заголовок X-Total-Count.\n\nПосле каждого шага проверяйте запросом из requests.http. В конце npm run check:api.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>сервер заметок</em>',
        lead: 'GET, POST, PATCH, DELETE, заголовок X-Total-Count.', minutes: 15, notes: 'Для тех, кто сделал практику урока раньше. Не успели: по желанию дома.' },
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
