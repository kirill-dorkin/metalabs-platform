/* NestJS #14. Связка React и NestJS
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0: цели и главное для итога, две разминки
   голосованием, «без кода» шаблоном движка (зал и кухня ресторана), у каждой темы вопрос до объяснения и действие после.
   Свой вид «путь запроса» в теме CORS. Задания прежние. */
(() => {
  const CODE = 'const API = import.meta.env.VITE_API_URL;\n\nasync function request(method, path, body) {\n  const res = await fetch(API + path, {\n    method,\n    headers: body ? { "Content-Type":\n      "application/json" } : {},\n    body: body ? JSON.stringify(body) : undefined,\n  });\n  if (res.status === 204) return;    // тела нет\n  const data = await res.json();\n  if (!res.ok)                       // 4xx, 5xx\n    throw new Error([data.message].flat().join("; "));\n  return data;\n}';
  // nodes: [страница, API, база] — 'ok' | 'bad' | 'work' | ''; net — строки вкладки Network: [метод, адрес, статус, класс]
  const P = [
    { line: [4], nodes: ['bad', 'ok', 'ok'], arrow: 'ответ есть, но браузер его прячет', net: [['GET', '/api/tasks', 'CORS error', 'bad']], res: 'blocked by CORS policy', err: true, say: 'Страница с :5173 спросила API на :3000 — это другой origin. Сервер ответил, но без разрешения браузер не отдаёт ответ нашему коду.', term: 'CORS' },
    { line: [4, 11, 14], nodes: ['ok', 'ok', 'ok'], arrow: 'Access-Control-Allow-Origin: http://localhost:5173', net: [['GET', '/api/tasks', '200', 'ok']], res: '2 задачи на странице', say: 'В Nest — app.enableCors({ origin: ["http://localhost:5173"] }). Теперь в ответе есть разрешение, и браузер отдаёт JSON.', term: 'enableCors' },
    { line: [5, 6, 7, 8], nodes: ['ok', 'ok', 'ok'], arrow: 'сначала OPTIONS: «можно POST с JSON?» → да', net: [['OPTIONS', '/api/tasks', '204', 'work'], ['POST', '/api/tasks', '201', 'ok']], res: 'задача создана', say: 'JSON в теле делает запрос «непростым». Браузер сам отправляет предварительный OPTIONS — и только после «да» настоящий POST.', term: 'preflight' },
    { line: [11, 12, 13], nodes: ['ok', 'bad', ''], arrow: '{ statusCode: 400, message: ["title: от 3 до 80 символов"] }', net: [['POST', '/api/tasks', '400', 'bad']], res: 'на странице: title: от 3 до 80 символов', err: true, say: 'fetch НЕ бросает ошибку на 400 и 500 — проверяем res.ok сами. Текст берём из ответа Nest: message — строка или массив.', term: 'res.ok' },
    { line: [14], nodes: ['ok', 'ok', 'ok'], arrow: 'invalidateQueries(["tasks"]) → список заново', net: [['PATCH', '/api/tasks/1', '200', 'ok'], ['GET', '/api/tasks', '200', 'ok']], res: 'Готово: 1 из 2', say: 'Изменили на сервере — просим React Query перезапросить список. Сервер — источник правды, кэш — его копия.', term: 'invalidate' },
    { line: [4], nodes: ['bad', 'bad', ''], arrow: 'до сервера не дошли', net: [['GET', '/api/tasks', 'failed', 'bad']], res: 'Сервер недоступен: Failed to fetch', err: true, say: 'API выключен — fetch падает сам (TypeError). useQuery даст isError — показываем понятное сообщение, а не белый экран.', term: 'network error' },
    { line: [1], nodes: ['ok', 'ok', 'ok'], arrow: 'тот же код, другой адрес', net: [['GET', 'https://api.myshop.kg/api/tasks', '200', 'ok']], res: 'VITE_API_URL из .env', say: 'Адрес API не пишем в коде: на компьютере — localhost:3000, на сервере — настоящий домен. Меняется только web/.env.', term: 'env' },
  ];
  const NODES = [['Страница', 'React · :5173'], ['API', 'NestJS · :3000'], ['База', 'Prisma · SQLite']];

  window.LESSON = {
    track: 'nest', n: 14, title: 'Связка React и NestJS', standard: 2,
    methods: ['enableCors', 'setGlobalPrefix', 'fetch', 'res.ok', 'import.meta.env', 'useQuery', 'useMutation', 'invalidateQueries', 'keepPreviousData', 'URLSearchParams'],
    materials: {
      joint: { title: 'Практика: задачи команды', files: ['TASK.ts', 'api/src/setup.ts', 'web/src/api.ts', 'web/src/App.tsx', 'web/.env', 'api/package.json', 'web/package.json'] },
      solo: { title: 'Дополнительно: книжная полка', files: ['TASK.ts', 'web/src/api.ts', 'web/src/App.tsx', 'web/src/types.ts', 'api/src/books/books.module.ts'] },
      homework: { title: 'Домашнее задание: фронтенд на своём API', files: ['TASK.ts', 'web/src/api.ts', 'web/src/App.tsx', 'web/src/types.ts', 'api/src/products/products.module.ts'] },
    },
    platform: {
      homework: `«Фронтенд на своём API»

React-страница каталога для готового NestJS API: клиент с классом ApiError (статус и список сообщений), список по страницам (по 5, «Назад»/«Вперёд», без мигания — keepPreviousData), поиск с возвратом на первую страницу, форма добавления с ошибками сервера по полям и удаление с переходом на предыдущую страницу, если текущая опустела.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code. В ней две папки: api и web.
2. Терминал 1: cd api → npm install → npm run db:reset → npm start (API на http://localhost:3000/api).
3. Терминал 2: cd web → npm install → npm run dev → откройте http://localhost:5173.
4. Сравнивайте строки в консоли браузера (F12) с «Проверка:» в TASK.ts.
5. Проверка типов: в web — npm run check, 0 ошибок.

Что нужно сделать (5 шагов):
• клиент API с ApiError и первая страница;
• кнопки страниц;
• поиск с первой страницы;
• ошибки по полям;
• удаление последнего на странице.

В конце TASK.ts письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Разделить проект на страницу и API', 'arch', 'Две программы: React на :5173, NestJS на :3000, между ними HTTP и JSON'],
        ['Открыть API для своей страницы', 'cors', '`enableCors({ origin })`: origin это протокол, домен и порт'],
        ['Собрать запросы в один клиент API', 'client', '`request<T>()` и `api.tasks()`: адрес из `VITE_API_URL`, типы ответа'],
        ['Показать ошибку сервера на странице', 'errors', 'fetch не бросает на 400: проверяем `res.ok`, текст берём из ответа'],
        ['Обновить список после изменения', 'cache', '`queryKey` с параметрами, после мутации `invalidateQueries`'],
      ],
    },
    end: {
      next: 'NestJS #15: сессия на клиенте.',
    },

    // «Без кода» (шаблон движка scene): официант принимает заказ, кухня готовит и проверяет, на кухне табличка «только свои»; это React, NestJS и CORS
    scene: { main: { steps: [{ art: 'form', label: 'Зал', title: 'ЗАКАЗ', rows: [['Стол', '4'], ['Блюдо', 'лагман'], ['Порций', '2']], edit: 2, say: 'Официант в зале принимает заказ на бланке. Сам он не готовит: только записывает и приносит.' }, { art: 'machine', label: 'Кухня', name: 'КУХНЯ', input: 'бланк', output: 'лагман', say: 'Бланк уходит на кухню. Кухня готовит и сама проверяет, хватает ли продуктов.' }, { art: 'sign', label: 'Только свои', closed: true, text: 'ТОЛЬКО СВОИ', say: 'На двери кухни табличка: заказы принимают только от официантов этого ресторана. Чужим не отдадут.' }, { art: 'editor', label: 'React и NestJS', ok: true, lines: ['fetch(API + "/tasks")', 'enableCors({ origin })'], bad: [2, 0, 22], tip: 'кому можно', say: 'В вебе зал это React, кухня это NestJS, бланк это JSON. Табличку на двери ставит enableCors.' }], sum: 'Страница просит, API готовит и решает, от кого принимать.', term: 'frontend и backend — фронтенд и бэкенд' } },

    views: {
      // Путь запроса: страница → API → база + вкладка Network
      fullstack(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, P.length - 1)), t = P[i];
        const nodes = NODES.map(([a, b], k) => '<div class="fs-node ' + (t.nodes[k] || 'idle') + '"><b>' + a + '</b><span>' + b + '</span></div>').join('<i class="rl-arrow">⇄</i>');
        const net = t.net.map(([m, u, c, cls]) => '<tr class="' + cls + '"><td>' + m + '</td><td>' + h.esc(u) + '</td><td>' + h.esc(c) + '</td></tr>').join('');
        return '<div class="pair ns-pair"><div class="pane left"><div class="pane-heading"><span>web/src/api.ts</span><span>ШАГ ' + (i + 1) + ' / ' + P.length + '</span></div>' + h.codeWindow(CODE, { active: t.line, caption: 'api.ts' }) + h.stepButtons(i, P.length) + '</div>'
          + '<div class="pane right"><div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>'
          + '<div class="rl-gates fs-nodes">' + nodes + '</div>'
          + '<div class="jt-req"><span class="caps">по сети</span><b>' + h.esc(t.arrow) + '</b></div>'
          + '<div class="db-table fs-net"><span class="caps">F12 → Network</span><table><thead><tr><th>метод</th><th>адрес</th><th>статус</th></tr></thead><tbody>' + net + '</tbody></table></div>'
          + '<div class="ns-res' + (t.err ? ' err' : '') + '"><span class="caps">итог</span><b>' + h.esc(t.res) + '</b></div></div></div>';
      },
    },

    slides: [
      { self: 'Тема урока: склеиваем React и NestJS. Две программы, разрешение CORS, один клиент API, ошибки сервера на странице и обновление списка после изменений.\n\nНа обложке пять умений: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1, notes: 'Прочитайте вслух пять пунктов. Главная мысль: две программы общаются JSON по HTTP.' },
      { self: 'Разминка по уроку React #15: в queryKey пишут всё, от чего зависит запрос. Сменился параметр: новый запрос и свой кэш.\n\nСегодня так же подключим свой API.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>queryKey</em>', lead: 'Урок React #15: TanStack Query.', minutes: 2,
        code: 'useQuery({\n  queryKey: ["products", page],\n  queryFn: () => loadProducts(page),\n});\n// page: 1 → 2',
        question: 'Что будет, когда page станет 2?', choices: ['Новый запрос и свой кэш', 'Ничего: кэш тот же', 'Ошибка', 'Перезагрузка страницы'], correct: 0,
        explain: 'Ключ изменился: для страницы 2 свой запрос и свой кэш. Страница 1 осталась в кэше.', notes: 'Голосование.' },
      { self: 'Разминка по уроку NestJS #4: ValidationPipe отвечает 400, а тексты ошибок DTO лежат в message.\n\nСегодня покажем их пользователю на странице.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>ответ 400</em>', lead: 'Урок NestJS #4: ValidationPipe.',
        minutes: 2, code: '{ "statusCode": 400,\n  "message": ["title: от 3 до 80 символов"],\n  "error": "Bad Request" }',
        question: 'Где текст для пользователя?', choices: ['В message', 'В statusCode', 'В error', 'Нигде'], correct: 0,
        explain: 'Сообщения DTO уже по-русски и лежат в message. Иногда это строка, иногда список.', notes: 'Голосование.' },
      { self: 'Фронтенд и бэкенд похожи на зал и кухню ресторана. Официант принимает заказ на бланке, кухня готовит и проверяет. А на двери кухни табличка: заказы только от своих официантов.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Фронтенд и бэкенд: <em>зал и кухня</em>',
        lead: 'Зал просит, кухня готовит и решает.', minutes: 2, notes: 'Без кода. Спросите: «кто решает, хватит ли продуктов: официант или кухня?»' },
      { self: 'Проверьте себя до объяснения: где проверять, что название задачи не короче 3 букв?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'Архитектура', title: 'Кто <em>решает</em>?', lead: 'Форма и API.', minutes: 2,
        code: '// страница: форма «Новая задача»\n// API: POST /api/tasks\n// название короче 3 букв: нельзя', question: 'Где проверять?',
        choices: ['На сервере обязательно', 'Только на странице', 'Только в базе', 'Нигде'], correct: 0,
        explain: 'Страницу можно обойти: запрос пошлют curl-ом. Решает всегда сервер, а проверка на странице только для удобства.',
        notes: 'Голосование до объяснения.' },
      { self: 'Проект это две программы. Страница (React) рисует и отправляет запросы, API (NestJS) хранит и проверяет. Между ними только HTTP и JSON.\n\nЗапускают в двух терминалах: сначала API, потом страницу. Префикс /api отделяет запросы к API от страниц сайта.',
        id: 'arch', focus: [[2, 3], [4, 6], [8, 8]], type: 'theory', tag: 'тема 1 из 5', section: 'Архитектура', title: 'Две <em>программы</em>',
        lead: 'Страница рисует, API хранит и проверяет.', minutes: 2, file: 'project/',
        code: 'project/\n├─ api/   NestJS + Prisma   → npm start    (:3000)\n│   └─ src/setup.ts         префикс /api, CORS\n└─ web/   React + Vite      → npm run dev  (:5173)\n    ├─ .env                  VITE_API_URL\n    └─ src/api.ts            все запросы\n\n// между ними только HTTP и JSON',
        items: [['Два терминала', 'Сначала API, потом страница.', 'frontend + backend — две программы'], ['/api', 'API не путается со страницами.', 'setGlobalPrefix — префикс'], ['Контракт', 'Типы на клиенте = ответы сервера.', 'API contract — контракт']],
        notes: 'Покажите оба терминала рядом. В настоящих командах это две разные команды людей.' },
      { self: 'Проверьте себя: на сервере включён префикс api. Какой адрес у списка задач?', type: 'quiz', vote: true, tag: 'проверка', section: 'Архитектура',
        title: 'Какой <em>адрес</em>?', lead: 'setGlobalPrefix("api").', minutes: 2,
        code: '@Controller("tasks")\nexport class TasksController {\n  @Get() list() {}\n}\n// main.ts: app.setGlobalPrefix("api")',
        question: 'Какой адрес у списка задач?', choices: ['/api/tasks', '/tasks', '/api', '/tasks/api'], correct: 0,
        explain: 'Префикс добавляется ко всем маршрутам: /api/tasks. Так API не путается со страницами сайта.', notes: 'Голосование.' },
      { self: 'Проверьте себя до объяснения: страница на порту 5173, API на порту 3000, оба на localhost. Для браузера это один источник (origin)?',
        type: 'quiz', vote: true, tag: 'как думаете', section: 'CORS', title: 'Один <em>адрес</em>?', lead: 'Страница и API на одном компьютере.', minutes: 2,
        code: '// страница\nhttp://localhost:5173\n\n// API\nhttp://localhost:3000/api/tasks', question: 'Для браузера это один origin?',
        choices: ['Нет: порты разные', 'Да: оба localhost', 'Да: оба http', 'Origin это только домен'], correct: 0,
        explain: 'Origin это протокол, домен и порт вместе. Порт разный, значит origin разный, и браузер включает защиту CORS.',
        notes: 'Голосование до объяснения. Спросите, работает ли Postman без CORS (да: это не браузер).' },
      { self: 'Браузер не отдаёт странице ответ с чужого origin, пока сервер не разрешит. Разрешение ставит enableCors({ origin }) со списком своих страниц.\n\nПеред POST с JSON браузер сначала спрашивает OPTIONS: «можно?». Это preflight.\n\nCORS это защита браузера: curl и Postman его не проверяют.',
        id: 'cors', focus: [[3, 5], [8, 8], [10, 10]], type: 'theory', tag: 'тема 2 из 5', section: 'CORS', title: '<em>CORS</em>: разрешение для браузера',
        lead: 'Защита браузера, а не сервера.', minutes: 2, file: 'api/src/setup.ts',
        code: '// api/src/setup.ts\napp.setGlobalPrefix("api");\napp.enableCors({\n  origin: ["http://localhost:5173"],   // кому можно\n});\n\n// ответ сервера\nAccess-Control-Allow-Origin: http://localhost:5173\n\n// ✗ origin: "*" вместе с токенами: так не делают',
        items: [['Origin', 'Протокол, домен и порт.', 'same-origin policy — один источник'], ['Preflight', 'OPTIONS перед POST с JSON.', 'preflight — предварительный'], ['Только браузер', 'curl и Postman CORS не проверяют.', 'browser security — защита браузера']],
        notes: 'Сначала покажите ошибку в консоли без enableCors, потом исправьте: это самая частая ошибка новичков.' },
      { self: 'Пройдите по шагам путь запроса от страницы к API и базе: ошибка CORS, разрешённый origin, предварительный запрос OPTIONS, ошибка 400 с текстом сервера, обновление списка, сервер недоступен, другой адрес из .env.', type: 'fullstack', tag: 'путь запроса', section: 'CORS', title: 'Путь <em>запроса</em>', lead: 'Нажимайте «Следующий шаг» и сравнивайте с вкладкой Network.', minutes: 2, steps: P.length, notes: 'Откройте F12 → Network на живой практике — те же строки.' },
      { self: 'Проверьте себя: Postman получает задачи, а страница пишет «blocked by CORS policy». Где чинить?', type: 'quiz', vote: true, tag: 'проверка',
        section: 'CORS', title: 'Где <em>чинить</em>?', lead: 'Postman работает, страница нет.', minutes: 2,
        code: '// Postman: GET /api/tasks → 200\n// страница: Access to fetch at ":3000/api/tasks"\n//   from origin ":5173" has been blocked by CORS policy',
        question: 'Где чинить?', choices: ['В API: enableCors({ origin })', 'На странице: другой fetch', 'В Postman', 'В базе'], correct: 0,
        explain: 'Разрешение даёт только сервер: заголовок Access-Control-Allow-Origin. Страница сама его не включит.', notes: 'Голосование.' },
      { self: 'Проверьте себя до объяснения: fetch написан прямо в 12 компонентах, а адрес API поменялся. Сколько мест править?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Клиент', title: 'Адрес <em>поменялся</em>', lead: 'fetch в каждом компоненте.', minutes: 2,
        code: '// TaskList.tsx\nfetch("http://localhost:3000/api/tasks")\n// AddTask.tsx\nfetch("http://localhost:3000/api/tasks", { … })\n// … ещё 10 файлов',
        question: 'Сколько мест править?', choices: ['12: адрес в каждом файле', '1', '0', '2'], correct: 0,
        explain: 'Поэтому запросы собирают в один клиент API: адрес, заголовки и ошибки в одном месте.', notes: 'Голосование до объяснения.' },
      { self: 'Все запросы идут через одну функцию request: адрес из .env, заголовки, проверка ошибок один раз. Рядом объект api с методами: api.tasks(), api.addTask(title).\n\nrequest<Task[]> даёт подсказки типов в компонентах. Переменная окружения начинается с VITE_, иначе Vite не отдаст её в браузер.',
        id: 'client', focus: [[1, 2], [5, 5], [4, 10]], type: 'theory', tag: 'тема 3 из 5', section: 'Клиент', title: 'Один <em>клиент</em> API',
        lead: 'fetch в одном месте, а не в каждом компоненте.', minutes: 2, file: 'web/src/api.ts',
        code: 'async function request<T>(method: string, path: string,\n  body?: unknown): Promise<T> { … }\n\nexport const api = {\n  tasks: () => request<Task[]>("GET", "/tasks"),\n  addTask: (title: string) =>\n    request<Task>("POST", "/tasks", { title }),\n  removeTask: (id: number) =>\n    request<void>("DELETE", "/tasks/" + id),\n};',
        items: [['Одно место', 'Адрес, заголовки, ошибки: один раз.', 'API client — клиент API'], ['Типы', 'request<Task[]> даёт подсказки.', 'generics — дженерики'], ['.env', 'Приставка VITE_, иначе не дойдёт.', 'import.meta.env — окружение']],
        notes: 'В уроке 15 сюда же добавится токен.' },
      { self: 'Попробуйте сами: адрес API из .env и метод списка задач.', type: 'try', tag: 'пропуски', section: 'Клиент', title: 'Клиент <em>API</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// web/.env:\n//   VITE_API_URL=http://localhost:3000/api\n// api.tasks() отдаёт список задач']], file: 'web/src/api.ts',
        task: 'Что вписать вместо каждого ___?',
        how: 'const API = import.meta.env.___;\n\nexport const api = {\n  tasks: () => request<___>("GET", "/tasks"),\n};',
        answer: 'const API = import.meta.env.VITE_API_URL;\n\nexport const api = {\n  tasks: () => request<Task[]>("GET", "/tasks"),\n};',
        lines: [['VITE_API_URL', 'адрес из .env, приставка VITE_.'], ['Task[]', 'ответ: список задач.']],
        notes: 'Доп. вопрос: «а на сервере в интернете?» Тот же код, другой VITE_API_URL.' },
      { self: 'Проверьте себя до объяснения: сервер ответил 400. Что увидит пользователь?', type: 'quiz', vote: true, tag: 'как думаете', section: 'res.ok',
        title: 'Что <em>увидит</em>?', lead: 'Добавление задачи, ответ 400.', minutes: 2,
        code: 'try {\n  await fetch(API + "/tasks", { method: "POST",\n    headers: { "Content-Type": "application/json" },\n    body: JSON.stringify({ title: "ab" }) });\n  alert("Сохранено!");\n} catch {\n  alert("Ошибка");\n}',
        question: 'Сервер ответил 400. Что увидит пользователь?',
        choices: ['«Сохранено!»: fetch не бросает на 400', '«Ошибка»', 'Ничего', 'Текст ошибки сервера'], correct: 0,
        explain: 'fetch падает только при сетевой ошибке. Статус проверяем сами: if (!res.ok) throw …', notes: 'Голосование до объяснения.' },
      { self: 'fetch не считает 400 ошибкой: res.ok true только для кодов 200–299. Поэтому request проверяет res.ok сам, достаёт message из ответа и бросает ошибку с текстом сервера.\n\nmessage бывает строкой или списком: [data.message].flat() делает список всегда.\n\nСеть упала (Failed to fetch): тут fetch бросит сам.',
        id: 'errors', focus: [[1, 1], [2, 5], [7, 7]], type: 'theory', tag: 'тема 4 из 5', section: 'res.ok', title: 'Ошибки <em>с сервера</em>',
        lead: 'fetch не считает 400 ошибкой.', minutes: 2, file: 'web/src/api.ts',
        code: 'if (!res.ok) {\n  const data = await res.json();\n  // Nest: { statusCode, message, error }\n  // message: "Нет задачи 9" или ["title: …"]\n  throw new ApiError(res.status, [data.message].flat());\n}\n\n// сеть упала: fetch бросит сам, TypeError\n// в компоненте:\n{add.isError && <p>{add.error.message}</p>}',
        items: [['res.ok', 'true только для 200–299.', 'status — код ответа'], ['Текст сервера', 'Сообщения DTO уже по-русски.', 'validation — проверка'], ['Сеть', 'Failed to fetch: сервер не ответил.', 'network error — сеть']],
        notes: 'Проверка на клиенте для удобства. Решает всегда сервер: клиент можно обойти.' },
      { self: 'Попробуйте сами: проверьте ответ и достаньте текст ошибки.', type: 'try', tag: 'пропуски', section: 'res.ok', title: 'Проверьте <em>ответ</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// код 400 или 404:\n//   бросить ошибку\n//   с текстом сервера']], file: 'web/src/api.ts', task: 'Что вписать вместо каждого ___?',
        how: 'const res = await fetch(API + path, init);\nif (!res.___) {\n  const data = await res.json();\n  throw new ApiError(res.status, [data.___].flat());\n}',
        answer: 'const res = await fetch(API + path, init);\nif (!res.ok) {\n  const data = await res.json();\n  throw new ApiError(res.status, [data.message].flat());\n}',
        lines: [['res.ok', 'false для 400 и 404.'], ['data.message', 'текст ошибки из ответа Nest.']],
        notes: 'Доп. вопрос: «а ответ 204 без тела?» res.json() упадёт: для 204 тело не читаем.' },
      { self: 'Проверьте себя до объяснения: задачу добавили через useMutation, ответ 201, а список на странице старый. Почему?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Кэш', title: 'Список <em>старый</em>', lead: 'Добавили, а не видно.', minutes: 2,
        code: 'useMutation({ mutationFn: api.addTask });\n// POST /api/tasks → 201\n// а список на странице прежний', question: 'Почему список старый?',
        choices: ['Кэш useQuery не сброшен', 'Сервер не сохранил', 'Нужна перезагрузка страницы', 'useMutation не работает'], correct: 0,
        explain: 'React Query показывает список из кэша. После изменения кэш сбрасывают через invalidateQueries, и список запросится заново.',
        notes: 'Голосование до объяснения.' },
      { self: 'В queryKey пишут всё, от чего зависит запрос: страницу, поиск. У каждой страницы свой кэш.\n\nПосле изменения invalidateQueries с префиксом ["products"] сбрасывает все страницы, и они запросятся заново.\n\nkeepPreviousData держит старую страницу на экране, пока грузится новая: без мигания.',
        id: 'cache', focus: [[2, 3], [8, 9], [4, 4]], type: 'theory', tag: 'тема 5 из 5', section: 'Кэш', title: 'React Query и <em>свой API</em>',
        lead: 'Параметры в ключе, изменения через invalidate.', minutes: 2, file: 'web/src/Products.tsx',
        code: 'useQuery({\n  queryKey: ["products", page, q],   // кэш на страницу\n  queryFn: () => api.products(page, q),\n  placeholderData: keepPreviousData,   // без мигания\n});\n\nuseMutation({\n  mutationFn: api.addProduct,\n  onSuccess: () => queryClient\n    .invalidateQueries({ queryKey: ["products"] }),\n});',
        items: [['Ключ', 'Всё, от чего зависит запрос.', 'queryKey — ключ'], ['Префикс', '["products"] сбросит все страницы.', 'invalidate — сбросить'], ['Без мигания', 'Старая страница видна, пока грузится.', 'keepPreviousData — прежние данные']],
        notes: 'Повтор React #15 и #16, только сервер теперь настоящий.' },
      { self: 'Проверьте себя: в кэше три страницы товаров. Какой ключ сбросит их все?', type: 'quiz', vote: true, tag: 'проверка', section: 'Кэш',
        title: 'Сбросить <em>все</em>', lead: 'Три страницы в кэше.', minutes: 2,
        code: '// в кэше:\n//   ["products", 1, ""]\n//   ["products", 2, ""]\n//   ["products", 1, "чай"]\nqueryClient.invalidateQueries({ queryKey: ??? });',
        question: 'Какой ключ сбросит все три?', choices: ['["products"]', '["products", 1]', '["products", 2, ""]', 'Ни один'], correct: 0,
        explain: 'invalidateQueries сравнивает по началу ключа: ["products"] подходит ко всем трём. ["products", 1] сбросит только две.', notes: 'Голосование.' },
      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Ошибки связки фронтенда и бэкенда.', minutes: 3,
        notes: 'Каждую стоит показать вживую в консоли и во вкладке Network.' },
      { type: 'type', tag: 'на время', section: 'Практика', title: 'Печатаем <em>код</em>', lead: 'Код из тем урока: наберите его сами и сравните с прошлым разом.', minutes: 5, self: "Наберите код в поле под ним, пока идёт время. Ещё не набранное — бледное, верно набранное — ярким цветом, ошибка — красным. Отступы в начале строк можно не ставить. Результат — знаков в минуту: в следующий раз сравните с собой.", notes: 'Выберите время на код (− и +) и нажмите «Старт» — у всех пойдёт время; самим печатать не нужно. Под кодом видно, кто сколько набрал. «Закончить» — остановить раньше, «Следующий код» — дальше. Цель — привычка печатать код быстро, а не соревнование: результат каждый видит только свой.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP и распакуйте. Два терминала: в папке api npm install и npm start, в папке web npm install и npm run dev. Откройте страницу и вкладку Network (F12).',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>задачи команды</em>',
        lead: 'CORS и /api на сервере, клиент api.ts, список, добавление с ошибкой сервера, отметить и удалить.', minutes: 30,
        notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока. Дальше самостоятельная работа и домашнее задание.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное. Потом тест урока.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: книжная полка. API готов, пишем страницу: список, добавление, поиск ?q= и удаление.\n\nПосле каждого шага смотрите вкладку Network.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>книжная полка</em>',
        lead: 'API готов, пишем страницу: список, добавление, поиск ?q=, удаление.', minutes: 10,
        notes: 'Для тех, кто сделал практику урока раньше. Подглядывать в практику урока можно. Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'Нет CORS', problem: 'Фронтенд не получает данные: «blocked by CORS policy».', ask: 'Чего не хватает в main.ts?', bad: '// main.ts\nawait app.listen(3000);\n// консоль: blocked by CORS policy', good: 'app.enableCors({\n  origin: ["http://localhost:5173"] });', why: 'Без разрешения браузер прячет ответ от страницы с другого origin.' },
      { title: '400 как успех', problem: 'Сервер ответил 400, а фронтенд показал ошибку как обычные данные.', ask: 'Бросает ли fetch ошибку на 4xx?', bad: 'const res = await fetch(url, init);\nreturn res.json(); // { statusCode: 400 } — как данные', good: 'if (!res.ok) throw new Error(\n  [data.message].flat().join("; "));', why: 'fetch не бросает на 4xx/5xx. Проверяем res.ok сами.' },
      { title: 'Забыли заголовок', problem: 'Отправили задачу POST-запросом, а сервер отвечает 400: тело пустое.', ask: 'Чего не хватает в запросе?', bad: 'fetch(url, { method: "POST",\n  body: JSON.stringify(dto) });', good: 'fetch(url, { method: "POST",\n  headers: { "Content-Type": "application/json" },\n  body: JSON.stringify(dto) });', why: 'Без Content-Type Nest не разберёт тело — придёт пустой объект и 400.' },
      { title: 'json() у 204', problem: 'Удалили задачу, а код падает: «Unexpected end of JSON».', ask: 'Есть ли тело у ответа 204?', bad: 'await fetch(url, { method: "DELETE" });\nawait res.json(); // Unexpected end of JSON', good: 'if (res.status === 204) return;', why: '204 — ответ без тела. Читать нечего.' },
      { title: 'Адрес в коде', problem: 'Адрес API прописан в 12 файлах — и на сервере он другой.', ask: 'Где должен жить адрес?', bad: 'fetch("http://localhost:3000/api/tasks")\n// в 12 файлах', good: 'const API = import.meta.env.VITE_API_URL;\n// web/.env: VITE_API_URL=…', why: 'На сервере адрес другой. Меняем одну строку в .env.' },
      { title: 'Список не обновился', problem: 'Добавили задачу — она есть в базе, но не на странице.', ask: 'Что нужно сказать кэшу?', bad: 'useMutation({ mutationFn: api.addTask });\n// задача есть в базе, но не на странице', good: 'onSuccess: () => queryClient\n  .invalidateQueries({ queryKey: ["tasks"] })', why: 'Кэш не знает об изменениях. Просим перезапросить.' },
    ],

    practice: {
      joint: {
        title: 'Задачи команды', files: 'TASK.ts',
        tasks: [
          ['Два терминала', 'api + web', ':3000 и :5173'],
          ['Префикс', 'setGlobalPrefix', '/api'],
          ['CORS', 'enableCors', 'НОВОЕ'],
          ['Клиент', 'request<T>', 'res.ok'],
          ['Список', 'useQuery', '200'],
          ['Добавить', 'useMutation', '400 с сервера'],
          ['Изменить', 'PATCH, DELETE', 'invalidate'],
          ['Итог', 'консоль', '12 строк'],
        ],
      },
      solo: {
        title: 'Книжная полка', files: 'TASK.ts',
        tasks: [
          ['Клиент', 'api.ts', 'decodeURIComponent'],
          ['Список', 'useQuery', '["books", q]'],
          ['Добавить', 'select → Number', '400 / 201'],
          ['Поиск', '?q=', 'encodeURIComponent'],
          ['Убрать', 'DELETE', '204'],
          ['Итог', 'консоль', '7 строк'],
        ],
      },
    },

    glossary: [
      ['Фронтенд', 'frontend', '«фронтенд»', 'React · :5173'],
      ['Бэкенд', 'backend', '«бэкенд»', 'NestJS · :3000'],
      ['Источник', 'origin', '«ориджин»', 'протокол + домен + порт'],
      ['Политика одного источника', 'same-origin policy', '«сейм ориджин»', 'защита браузера'],
      ['Межсайтовые запросы', 'CORS', '«корс»', 'enableCors'],
      ['Предварительный запрос', 'preflight', '«префлайт»', 'OPTIONS перед POST'],
      ['Клиент API', 'API client', '«эй-пи-ай клиент»', 'web/src/api.ts'],
      ['Переменные окружения', 'environment variables', '«энв»', 'VITE_API_URL'],
      ['Код ответа', 'status code', '«статус код»', 'res.status, res.ok'],
      ['Сетевая ошибка', 'network error', '«нетворк эррор»', 'Failed to fetch'],
      ['Кэш запросов', 'query cache', '«квери кэш»', 'React Query'],
      ['Сброс кэша', 'invalidation', '«инвалидейшн»', 'invalidateQueries'],
      ['Постраничный вывод', 'pagination', '«пагинейшн»', '?page=2'],
      ['Контракт API', 'API contract', '«контракт»', 'типы = ответы сервера'],
    ],

    summary: [
      ['Две программы', 'fullstack', ['api/ — NestJS, :3000, префикс /api.', 'web/ — React + Vite, :5173.', 'Между ними — HTTP и JSON.']],
      ['CORS', 'CORS', ['Origin = протокол + домен + порт.', '`app.enableCors({ origin: [...] })`.', 'POST с JSON → сначала OPTIONS.']],
      ['Клиент', 'api.ts', ['Один `request<T>(method, path, body)`.', 'Адрес — `import.meta.env.VITE_API_URL`.', '`Content-Type: application/json`.']],
      ['Ошибки', 'errors', ['fetch не бросает на 400 — `res.ok`.', 'message Nest — строка или массив.', 'Failed to fetch — сервер не ответил.']],
      ['Кэш', 'React Query', ['Параметры — в `queryKey`.', 'После изменений — `invalidateQueries`.', '`keepPreviousData` — без мигания.']],
      ['Адреса', 'URL', ['`encodeURIComponent` или `URLSearchParams`.', '204 — без тела, json() не вызываем.', 'Поиск — с первой страницы.']],
    ],
    exceptions: [
      'Разные порты — разный origin: без enableCors браузер прячет ответ.',
      'CORS — защита браузера; Postman и curl её не проверяют.',
      'fetch не бросает ошибку на 400 и 500 — проверяем res.ok.',
      'У ответа 204 нет тела — res.json() упадёт.',
      'Без Content-Type: application/json Nest не разберёт тело.',
      'В .env для Vite — только с префиксом VITE_, иначе undefined.',
      'Значение select и input — строка: Number(...) перед отправкой.',
      'Кириллицу и пробелы в адресе — через encodeURIComponent.',
      'После изменения данных — invalidateQueries, иначе старый список.',
      'Проверка формы на клиенте — для удобства, решает сервер.',
    ],
  };
})();
