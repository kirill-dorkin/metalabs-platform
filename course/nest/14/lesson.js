/* NestJS #14. Связка React и NestJS
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0: цели и главное для итога, две разминки
   голосованием, «без кода» шаблоном движка (зал и кухня ресторана), у каждой темы вопрос до объяснения и действие после.
   23.12 для новичков: у каждой темы настоящий код практики и домашнего задания, по 3 минуты на тему. Тема 1 это main.ts и первый
   fetch (а не дерево папок); тема 3 показывает request целиком (было `{ … }`); тема 4 объявляет ApiError (как HttpError из Node #4);
   «без кода» без кода: зал, кухня, табличка CORS и записка-отказ (ответ 400). «Путь запроса» стал повтором после темы 5 (в нём
   шаги всех тем), «Кто решает?» перешёл к ошибкам. Код слайдов проверен tsc (Nest 10, React Query 5, Vite), факты про fetch,
   flat и invalidateQueries выполнены в Node. Задания прежние.
   23.12 после проверки: в теме 1 fetch внутри функции loadTasks (а не await в App.tsx), пункты «главного» идут по частям кода;
   в «без кода» табличка про список, куда страницу вписывает enableCors; React #16 назван честно (учебный server.ts).
   01.01: вместо набора кода проект «Морской бой» (project/), домашнее по программе docs/PRACTICE.md, в классе шаги практики 1 и 2
   (новичку на три шага нужно около 35 минут), в теме 5 показан URLSearchParams: он нужен в домашнем. */
(() => {
  // тот же request, что в темах 3 и 4: из него «путь запроса» подсвечивает строки
  const CODE = 'const API = import.meta.env.VITE_API_URL;\n\nasync function request<T>(method: string,\n  path: string, body?: unknown): Promise<T> {\n  const init: RequestInit = { method };\n  if (body) {\n    init.headers = { "Content-Type": "application/json" };\n    init.body = JSON.stringify(body);\n  }\n  const res = await fetch(API + path, init);\n  if (res.status === 204) return undefined as T;\n  const data = await res.json();\n  if (!res.ok)                        // 400, 404, 500\n    throw new ApiError(res.status, [data.message].flat());\n  return data;\n}';
  // nodes: [страница, API, база] — 'ok' | 'bad' | 'work' | ''; net — строки вкладки Network: [метод, адрес, статус, класс]
  const P = [
    { line: [10], nodes: ['bad', 'ok', 'ok'], arrow: 'ответ есть, но браузер его прячет', net: [['GET', '/api/tasks', 'CORS error', 'bad']], res: 'blocked by CORS policy', err: true, say: 'Страница с :5173 спросила API на :3000: это другой origin. Сервер ответил, но без разрешения браузер не отдаёт ответ нашему коду.', term: 'CORS' },
    { line: [10, 15], nodes: ['ok', 'ok', 'ok'], arrow: 'Access-Control-Allow-Origin: http://localhost:5173', net: [['GET', '/api/tasks', '200', 'ok']], res: '2 задачи на странице', say: 'В main.ts стоит app.enableCors({ origin: ["http://localhost:5173"] }). В ответе появилось разрешение, и браузер отдал JSON странице.', term: 'enableCors' },
    { line: [6, 7, 8], nodes: ['ok', 'ok', 'ok'], arrow: 'сначала OPTIONS: «можно POST с JSON?» → да', net: [['OPTIONS', '/api/tasks', '204', 'work'], ['POST', '/api/tasks', '201', 'ok']], res: 'задача создана', say: 'Заголовок Content-Type: application/json делает запрос «непростым». Браузер сам отправляет OPTIONS и только после «да» настоящий POST.', term: 'preflight' },
    { line: [12, 13, 14], nodes: ['ok', 'bad', ''], arrow: '{ statusCode: 400, message: ["title: от 3 до 80 символов"] }', net: [['POST', '/api/tasks', '400', 'bad']], res: 'на странице: title: от 3 до 80 символов', err: true, say: 'fetch не бросает ошибку на 400 и 500, поэтому проверяем res.ok сами. Текст берём из message в ответе Nest.', term: 'res.ok' },
    { line: [15], nodes: ['ok', 'ok', 'ok'], arrow: 'invalidateQueries({ queryKey: ["tasks"] }) → список заново', net: [['PATCH', '/api/tasks/1', '200', 'ok'], ['GET', '/api/tasks', '200', 'ok']], res: 'Готово: 1 из 2', say: 'Изменили задачу на сервере и просим React Query запросить список заново. Данные живут на сервере, в кэше только их копия.', term: 'invalidate' },
    { line: [10], nodes: ['bad', 'bad', ''], arrow: 'до сервера не дошли', net: [['GET', '/api/tasks', 'failed', 'bad']], res: 'Сервер недоступен: Failed to fetch', err: true, say: 'API выключен, и fetch падает сам: TypeError. useQuery даёт isError, и мы показываем понятное сообщение вместо белого экрана.', term: 'network error' },
    { line: [1], nodes: ['ok', 'ok', 'ok'], arrow: 'тот же код, другой адрес', net: [['GET', 'https://api.myshop.kg/api/tasks', '200', 'ok']], res: 'VITE_API_URL из .env', say: 'Адрес API не пишем в коде: на своём компьютере это localhost:3000, на сервере настоящий домен. Меняется одна строка в web/.env.', term: 'env' },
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

Магазину техники сделали API на NestJS, а страницы к нему нет. Сделайте страницу каталога: список по 5 товаров, поиск, добавление с ошибками сервера и удаление.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code. В ней две папки: api и web.
2. Терминал 1: cd api, npm install, npm run db:reset, npm start. API работает на http://localhost:3000/api.
3. Терминал 2: cd web, npm install, npm run dev. Откройте http://localhost:5173.
4. Сравнивайте строки в консоли браузера (F12) с «Проверка:» в TASK.ts.
5. Проверка типов: в папке web npm run check, должно быть 0 ошибок.

Что нужно сделать (7 шагов):
• первый запрос: общая функция request и число товаров на странице;
• список с ценами, «Загрузка…» и «Сервер недоступен»;
• страницы: «Назад» и «Вперёд»;
• поиск, который начинается с первой страницы;
• форма: добавить товар;
• ошибки сервера отдельной строкой для каждого поля;
• удаление, в том числе последнего товара на странице.

В шагах написано, какой нужен результат, а код вы пишете сами.

В конце TASK.ts письменно ответьте на 3 вопроса.
Если что-то забыли: презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Запустить страницу и API двумя программами', 'arch', 'React на :5173 и NestJS на :3000: между ними только HTTP и JSON'],
        ['Открыть API для своей страницы', 'cors', '`enableCors({ origin })`: origin это протокол, домен и порт'],
        ['Собрать запросы в один клиент API', 'client', 'Один `request<T>()`: адрес из `VITE_API_URL`, заголовок и JSON'],
        ['Показать ошибку сервера на странице', 'errors', 'fetch не бросает на 400: проверяем `res.ok`, бросаем `ApiError`'],
        ['Обновить список после изменения', 'cache', '`queryKey` с параметрами, после мутации `invalidateQueries`'],
      ],
    },
    end: {
      next: 'NestJS #15: сессия на клиенте.',
    },

    // «Без кода» (шаблон движка scene): официант принимает заказ, кухня готовит, на двери кухни табличка «только свои»,
    // иногда кухня возвращает записку-отказ. Это React, NestJS, CORS и ответ 400 с текстом
    scene: { main: { steps: [
      { art: 'form', label: 'Зал', title: 'ЗАКАЗ', rows: [['Стол', '4'], ['Блюдо', 'лагман'], ['Порций', '2']], edit: 2, say: 'Официант в зале записывает заказ на бланк. Сам он не готовит: относит бланк на кухню и приносит, что дадут.' },
      { art: 'hatch', label: 'Кухня', note: ['бланк'], back: 'лагман', say: 'Кухня читает бланк, готовит и отдаёт блюдо в окошко. Продукты и плиту видит только кухня, официант туда не ходит.' },
      { art: 'sign', label: 'Только свои', closed: true, text: 'ТОЛЬКО СВОИ', say: 'На двери кухни табличка: бланки берут только у тех, кто в списке. Новый официант тоже ждёт, пока его впишут.' },
      { art: 'form', label: 'Отказ кухни', title: 'ОТВЕТ КУХНИ', rows: [['Блюдо', 'лагман'], ['Ответ', 'нет мяса']], edit: 2, say: 'Иногда кухня возвращает не блюдо, а записку «нет мяса». Официант читает её и говорит гостю, а не несёт пустую тарелку.' },
    ], sum: 'Зал это React, кухня это NestJS, табличка это CORS, записка это ответ 400.', term: 'frontend и backend — фронтенд и бэкенд' } },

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
      { self: 'Тема урока: соединяем свою страницу на React со своим API на NestJS. Две программы, разрешение CORS, один клиент API, ошибки сервера на странице и обновление списка после изменений.\n\nНа обложке пять умений: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1, notes: 'Прочитайте вслух пять пунктов. Главная мысль урока: две программы общаются только запросами, JSON по HTTP.' },
      { self: 'Разминка по уроку React #15: в queryKey пишут всё, от чего зависит запрос. Сменился параметр: новый запрос и своя запись в кэше.\n\nСегодня так же подключим свой API.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>queryKey</em>', lead: 'Урок React #15: TanStack Query.', minutes: 1.5,
        code: 'useQuery({\n  queryKey: ["products", page],\n  queryFn: () => loadProducts(page),\n});\n// page: 1 → 2',
        question: 'Что будет, когда page станет 2?', choices: ['Новый запрос и своя запись в кэше', 'Ничего: кэш тот же', 'Ошибка', 'Перезагрузка страницы'], correct: 0,
        explain: 'Ключ изменился: для страницы 2 свой запрос и своя запись в кэше. Страница 1 осталась в кэше.', notes: 'Голосование. Это понадобится в теме 5: там page и поиск идут в ключ.' },
      { self: 'Разминка по уроку NestJS #4: ValidationPipe отвечает 400, а тексты ошибок DTO лежат в message.\n\nСегодня покажем их человеку на странице.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>ответ 400</em>', lead: 'Урок NestJS #4: ValidationPipe.',
        minutes: 1.5, code: '{ "statusCode": 400,\n  "message": ["title: от 3 до 80 символов"],\n  "error": "Bad Request" }',
        question: 'Где текст для человека?', choices: ['В message', 'В statusCode', 'В error', 'Нигде'], correct: 0,
        explain: 'Сообщения DTO уже по-русски и лежат в message. Бывает строка, бывает список.', notes: 'Голосование. Это понадобится в теме 4.' },
      { self: 'Сайт с сервером похож на ресторан. Официант в зале записывает заказ и относит на кухню, кухня готовит. На двери кухни табличка «только свои». А иногда кухня возвращает не блюдо, а записку «нет мяса».\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'React просит, <em>NestJS отвечает</em>',
        lead: 'Официант в зале, повар на кухне. Кто что делает?', minutes: 3,
        notes: 'Без кода, 3 минуты. До шагов спросите: «официант сам готовит лагман?» На шаге 2: «кто знает, есть ли мясо: официант или кухня?» Кухня: проверка всегда на сервере. На шаге 3: наша страница на :5173 для API сначала тоже чужая, в список её вписывает enableCors (тема 2). На шаге 4: «что сделает хороший официант с запиской?» Скажет гостю. Так и страница: ответ 400 надо прочитать и показать. Итог прочитайте вслух: эти четыре слова будут темами урока.' },

      // ── Тема 1. Две программы
      { self: 'Проверьте себя до объяснения: страница открыта на localhost:5173 и вызывает fetch("/api/tasks"). API запущен на порту 3000. Куда уйдёт запрос?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'Две программы', title: 'Куда уйдёт <em>запрос</em>?', lead: 'Страница и API запущены на одном компьютере.', minutes: 2,
        code: '// страница открыта на http://localhost:5173\n// API запущен на http://localhost:3000\n\nconst res = await fetch("/api/tasks");', question: 'Куда уйдёт запрос?',
        choices: ['На :5173, туда же, где страница', 'На :3000, в API', 'Сразу в базу данных', 'На оба порта сразу'], correct: 0,
        explain: 'Адрес без хоста браузер дописывает адресом страницы: http://localhost:5173/api/tasks. Там Vite со страницей, API там нет. Это две разные программы, и адрес API пишут полностью.',
        notes: 'Голосование до объяснения. Многие думают, что «/api» сам найдёт сервер. Спросите: «сколько программ сейчас запущено?» Две, в двух терминалах.' },
      { self: 'До сих пор React брал данные из файла JSON рядом со страницей (урок React #15), а свой API вы проверяли в Postman. Сегодня страница спрашивает API сама.\n\nЭто две программы. API на NestJS запускают в первом терминале (npm start), он слушает порт 3000. Страницу на React и Vite запускают во втором (npm run dev), она открывается на порту 5173.\n\nsetGlobalPrefix("api") добавляет /api ко всем адресам API. Тип Task на странице повторяет поля, которые отдаёт API: это договор между программами.',
        id: 'arch', focus: [[1, 4], [6, 11], [12, 13]], type: 'theory', tag: 'тема 1 из 5', section: 'Две программы', title: 'Две <em>программы</em>',
        lead: 'Раньше React читал файл JSON, теперь спрашивает API.', minutes: 3, file: 'main.ts и App.tsx',
        code: '// api/src/main.ts: программа 1, NestJS\nconst app = await NestFactory.create(AppModule);\napp.setGlobalPrefix("api");    // все адреса с /api\nawait app.listen(3000);        // терминал 1: npm start\n\n// web/src/App.tsx: программа 2, React\n// терминал 2: npm run dev → localhost:5173\nasync function loadTasks(): Promise<Task[]> {\n  const res = await fetch("http://localhost:3000/api/tasks");\n  return res.json();\n}\n// те же поля, что в ответе API\ntype Task = { id: number; title: string; done: boolean };',
        items: [['API на :3000', 'NestJS, адреса с /api.', 'backend — бэкенд'], ['Страница на :5173', 'React, полный адрес API.', 'frontend — фронтенд'], ['Договор', 'Поля `Task` как в ответе API.', 'contract — договор']],
        notes: 'Откройте оба терминала рядом. Покажите http://localhost:3000/api/tasks прямо в браузере: это JSON от API, страница его ещё не рисует. Если вызвать loadTasks прямо сейчас, в консоли будет «blocked by CORS policy»: почему, разберём в следующей теме. В практике строки setGlobalPrefix и enableCors стоят в api/src/setup.ts: main.ts вызывает setupApp(app).' },
      { self: 'Проверьте себя: на сервере включён префикс api. Какой адрес у списка задач?', type: 'quiz', vote: true, tag: 'проверка', section: 'Две программы',
        title: 'Какой <em>адрес</em>?', lead: 'setGlobalPrefix("api") и контроллер tasks.', minutes: 1.5,
        code: '@Controller("tasks")\nexport class TasksController {\n  @Get() list() { … }\n}\n// main.ts: app.setGlobalPrefix("api")\n//          await app.listen(3000)',
        question: 'Какой адрес у списка задач?', choices: ['http://localhost:3000/api/tasks', 'http://localhost:3000/tasks', 'http://localhost:5173/api/tasks', 'http://localhost:3000/tasks/api'], correct: 0,
        explain: 'Порт от app.listen, префикс /api перед всеми маршрутами, потом tasks из контроллера.', notes: 'Голосование. Кто выбрал 5173, вернитесь к вопросу «Куда уйдёт запрос?».' },

      // ── Тема 2. CORS
      { self: 'Проверьте себя до объяснения: страница на порту 5173, API на порту 3000, оба на localhost. Для браузера это один источник (origin)?',
        type: 'quiz', vote: true, tag: 'как думаете', section: 'CORS', title: 'Один <em>источник</em>?', lead: 'Страница и API на одном компьютере.', minutes: 1.5,
        code: '// страница\nhttp://localhost:5173\n\n// API\nhttp://localhost:3000/api/tasks', question: 'Для браузера это один origin?',
        choices: ['Нет: порты разные', 'Да: оба localhost', 'Да: оба http', 'Origin это только домен'], correct: 0,
        explain: 'Origin это протокол, домен и порт вместе. Порт разный, значит origin разный, и браузер включает защиту CORS.',
        notes: 'Голосование до объяснения. Спросите, работает ли Postman без CORS. Да: это не браузер.' },
      { self: 'В уроке NestJS #6 вы уже писали enableCors, когда защищали API. Сегодня видно, зачем он нужен: без него своя страница не получит ответ.\n\nБраузер не отдаёт странице ответ с чужого origin, пока сервер не разрешит. Разрешение ставит enableCors({ origin }) со списком своих страниц: сервер добавляет его в заголовок ответа.\n\nПеред POST с JSON браузер сам спрашивает OPTIONS: «можно?». Это preflight, во вкладке Network его видно строкой выше.\n\nCORS проверяет только браузер: curl и Postman его не проверяют.',
        id: 'cors', focus: [[3, 5], [7, 8], [10, 12]], type: 'theory', tag: 'тема 2 из 5', section: 'CORS', title: '<em>CORS</em>: разрешение для браузера',
        lead: 'Проверяет браузер, разрешает сервер. Postman CORS не проверяет.', minutes: 3, file: 'api/src/main.ts',
        code: '// api/src/main.ts\napp.setGlobalPrefix("api");\napp.enableCors({\n  origin: ["http://localhost:5173"],   // кому можно\n});\n\n// в ответе сервера появляется заголовок\n// Access-Control-Allow-Origin: http://localhost:5173\n\n// F12 → Network, страница отправила POST с JSON:\n// OPTIONS /api/tasks  204   «можно?»\n// POST    /api/tasks  201   сам запрос',
        items: [['Origin', 'Протокол, домен и порт вместе.', 'origin — источник'], ['Разрешение', 'Сервер пишет, каким страницам можно.', 'CORS — корс'], ['Preflight', 'Перед POST с JSON браузер шлёт OPTIONS.', 'preflight — предварительный']],
        notes: 'Покажите вживую: закомментируйте enableCors, обновите страницу, в консоли «blocked by CORS policy». Верните строку, перезапустите API, список появился. Это самая частая ошибка новичков в связке.' },
      { self: 'Проверьте себя: Postman получает задачи, а страница пишет «blocked by CORS policy». Где чинить?', type: 'quiz', vote: true, tag: 'проверка',
        section: 'CORS', title: 'Где <em>чинить</em>?', lead: 'Postman работает, страница нет.', minutes: 2,
        code: '// Postman: GET /api/tasks → 200\n// страница: Access to fetch at ":3000/api/tasks"\n//   from origin ":5173" has been blocked by CORS policy',
        question: 'Где чинить?', choices: ['В API: enableCors({ origin })', 'На странице: другой fetch', 'В Postman', 'В базе'], correct: 0,
        explain: 'Разрешение даёт только сервер заголовком Access-Control-Allow-Origin. Страница сама его не включит.', notes: 'Голосование.' },

      // ── Тема 3. Клиент API
      { self: 'Проверьте себя до объяснения: fetch написан прямо в 12 компонентах, а адрес API поменялся. Сколько мест править?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Клиент', title: 'Адрес <em>поменялся</em>', lead: 'fetch в каждом компоненте.', minutes: 2,
        code: '// TaskList.tsx\nfetch("http://localhost:3000/api/tasks")\n// AddTask.tsx\nfetch("http://localhost:3000/api/tasks", { … })\n// … ещё 10 файлов',
        question: 'Сколько мест править?', choices: ['12: адрес в каждом файле', '1', '0', '2'], correct: 0,
        explain: 'Поэтому запросы собирают в один клиент API: адрес, заголовки и ошибки пишут один раз.', notes: 'Голосование до объяснения. Добавьте: когда сайт выложат в интернет, адрес API станет другим во всех 12 файлах.' },
      { self: 'Все запросы страницы идут через одну функцию request в файле api.ts. Адрес API она берёт из web/.env: VITE_API_URL. Приставка VITE_ обязательна, без неё Vite не отдаст переменную в браузер, будет undefined.\n\ninit это настройки для fetch (тип RequestInit): метод, заголовки и тело. Если у запроса есть тело, request ставит заголовок Content-Type: application/json и превращает объект в строку JSON.stringify. Без заголовка Nest не увидит полей.\n\nrequest<Task[]>: вместо T подставляют тип ответа, и компонент получает подсказки по полям.',
        id: 'client', focus: [[1, 1], [4, 8], [12, 14]], type: 'theory', tag: 'тема 3 из 5', section: 'Клиент', title: 'Один <em>клиент</em> API',
        lead: 'Все запросы через одну функцию.', minutes: 3, file: 'web/src/api.ts',
        code: 'const API = import.meta.env.VITE_API_URL;  // из web/.env\nasync function request<T>(method: string,\n  path: string, body?: unknown): Promise<T> {\n  const init: RequestInit = { method };\n  if (body) {\n    init.headers = { "Content-Type": "application/json" };\n    init.body = JSON.stringify(body);\n  }\n  const res = await fetch(API + path, init);\n  return res.json();          // ошибки проверим в теме 4\n}\nexport const api = {\n  tasks: () => request<Task[]>("GET", "/tasks"),\n};',
        items: [['.env', '`VITE_API_URL`: без VITE_ будет undefined.', 'env — окружение'], ['Тело', 'Есть body: заголовок и `JSON.stringify`.', 'Content-Type — тип тела'], ['Тип ответа', '`request<Task[]>`: T даём при вызове.', 'generics — дженерики']],
        notes: 'После правки web/.env перезапустите npm run dev: Vite читает .env только при запуске. В уроке NestJS #15 сюда же добавится токен входа, и снова в одном месте.' },
      { self: 'Попробуйте сами: адрес API из .env, тип ответа списка и метод для добавления задачи.', type: 'try', tag: 'пропуски', section: 'Клиент', title: 'Клиент <em>API</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// web/.env:\n//   VITE_API_URL=http://localhost:3000/api\n// api.tasks() отдаёт список задач\n// api.addTask(title) создаёт задачу']], file: 'web/src/api.ts',
        task: 'Что вписать вместо каждого ___?',
        how: 'const API = import.meta.env.___;\n\nexport const api = {\n  tasks: () => request<___>("GET", "/tasks"),\n  addTask: (title: string) =>\n    request<Task>("___", "/tasks", { title }),\n};',
        answer: 'const API = import.meta.env.VITE_API_URL;\n\nexport const api = {\n  tasks: () => request<Task[]>("GET", "/tasks"),\n  addTask: (title: string) =>\n    request<Task>("POST", "/tasks", { title }),\n};',
        lines: [['VITE_API_URL', 'адрес из .env, с приставкой VITE_.'], ['Task[]', 'ответ: список задач.'], ['"POST"', 'создать; тело { title } уйдёт как JSON.']],
        notes: 'Доп. вопрос: «а на сервере в интернете?» Тот же код, другой VITE_API_URL в .env.' },

      // ── Тема 4. Ошибки с сервера
      { self: 'Проверьте себя до объяснения: сервер ответил 400. Что увидит человек?', type: 'quiz', vote: true, tag: 'как думаете', section: 'res.ok',
        title: 'Что <em>увидит</em>?', lead: 'Добавление задачи, ответ 400.', minutes: 2,
        code: 'try {\n  await fetch(API + "/tasks", { method: "POST",\n    headers: { "Content-Type": "application/json" },\n    body: JSON.stringify({ title: "ab" }) });\n  alert("Сохранено!");\n} catch {\n  alert("Ошибка");\n}',
        question: 'Сервер ответил 400. Что увидит человек?',
        choices: ['«Сохранено!»: fetch не бросает на 400', '«Ошибка»', 'Ничего', 'Текст ошибки сервера'], correct: 0,
        explain: 'fetch бросает ошибку только при сбое сети. Ответ 400 для него обычный ответ, статус проверяем сами: if (!res.ok).', notes: 'Голосование до объяснения. Вспомните React #15: там тоже была строка с res.ok.' },
      { self: 'Ответ 400 для fetch обычный ответ: res.ok будет false, но ошибки он не бросит. res.ok true только для кодов 200–299.\n\nПоэтому request проверяет res.ok сам и бросает ApiError. Это своя ошибка, как HttpError в уроке Node.js #4: в ней статус и список текстов от сервера.\n\nУ Nest message бывает строкой («Нет задачи 9») или списком (тексты DTO). [data.message].flat() всегда даёт список.\n\nВ компоненте add.error для TypeScript обычный Error. Список messages виден после проверки add.error instanceof ApiError.\n\nОтвет 204 приходит без тела: его не читаем. А если сервер выключен, fetch бросит сам: Failed to fetch.',
        id: 'errors', focus: [[1, 6], [10, 13], [8, 8]], type: 'theory', tag: 'тема 4 из 5', section: 'res.ok', title: 'Ошибки <em>с сервера</em>',
        lead: 'fetch бросает сам только без сети. Ответ 400 проверяем сами.', minutes: 3, file: 'web/src/api.ts',
        code: 'export class ApiError extends Error {\n  constructor(public status: number,\n    public messages: string[]) {\n    super(messages.join("; "));\n  }\n}\n// в request, после fetch:\nif (res.status === 204) return undefined as T;  // тела нет\nconst data = await res.json();\nif (!res.ok) {\n  // Nest: { statusCode: 400, message: ["title: …"] }\n  throw new ApiError(res.status, [data.message].flat());\n}\nreturn data;',
        items: [['ApiError', 'Статус и тексты сервера.', 'error — ошибка'], ['res.ok', '`false` для 400 и 500.', 'status — код ответа'], ['204', 'Без тела: `res.json()` не вызываем.', 'No Content — пусто']],
        notes: 'В компоненте: {add.isError && <p>{add.error.message}</p>}. Это текст с сервера, его писали в DTO урока 4. В домашнем задании по add.error.messages выводят по строке на поле: сначала проверка add.error instanceof ApiError, у обычного Error поля messages нет. Остановите API (Ctrl+C) и обновите страницу: Failed to fetch, это сеть, а не ответ.' },
      { self: 'Попробуйте сами: проверьте ответ и достаньте текст ошибки.', type: 'try', tag: 'пропуски', section: 'res.ok', title: 'Проверьте <em>ответ</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// код 400 или 404:\n//   бросить ApiError\n//   с текстом сервера']], file: 'web/src/api.ts', task: 'Что вписать вместо каждого ___?',
        how: 'const res = await fetch(API + path, init);\nconst data = await res.json();\nif (!res.___) {\n  throw new ApiError(res.status, [data.___].flat());\n}',
        answer: 'const res = await fetch(API + path, init);\nconst data = await res.json();\nif (!res.ok) {\n  throw new ApiError(res.status, [data.message].flat());\n}',
        lines: [['res.ok', 'false для 400 и 404.'], ['data.message', 'текст ошибки из ответа Nest.']],
        notes: 'Доп. вопрос: «а ответ 204 после удаления?» res.json() упадёт: для 204 тело не читаем.' },
      // ── Тема 5. Кэш
      { self: 'Проверьте себя до объяснения: задачу добавили через useMutation, ответ 201, а список на странице старый. Почему?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Кэш', title: 'Список <em>старый</em>', lead: 'Добавили, а не видно.', minutes: 1.5,
        code: 'useMutation({ mutationFn: api.addTask });\n// POST /api/tasks → 201\n// а список на странице прежний', question: 'Почему список старый?',
        choices: ['Кэш useQuery не сброшен', 'Сервер не сохранил', 'Нужна перезагрузка страницы', 'useMutation не работает'], correct: 0,
        explain: 'React Query показывает список из кэша. После изменения кэш сбрасывают через invalidateQueries, и список запрашивается заново.',
        notes: 'Голосование до объяснения. Это повтор React #16, только сервер теперь свой.' },
      { self: 'В уроке React #16 вы сбрасывали кэш так же, только сервер был учебный: файл server.ts внутри страницы. Теперь сервер настоящий, свой API на NestJS.\n\nАдрес с параметрами собирает URLSearchParams: получится "/products?page=2&q=...", кириллицу и пробелы он закодирует сам. Значения там строки, поэтому число оборачивают в String(page). Пустой поиск в адрес не пишем.\n\nТе же параметры стоят в queryKey: там всё, от чего зависит запрос. У каждой страницы своя запись в кэше.\n\nПосле изменения invalidateQueries с ключом ["products"] сбрасывает все записи, которые с него начинаются, и видимая страница запрашивается заново.\n\nkeepPreviousData держит старую страницу на экране, пока грузится новая: список не мигает «Загрузкой…».',
        id: 'cache', focus: [[1, 7], [10, 14], [8, 8]], type: 'theory', tag: 'тема 5 из 5', section: 'Кэш', title: 'React Query и <em>свой API</em>',
        lead: 'Параметры в ключе, после изменения invalidateQueries.', minutes: 3, file: 'api.ts и App.tsx',
        code: '// api.products(page, q): адрес "/products?" + params\nconst params = new URLSearchParams({ page: String(page) });\nif (q) params.set("q", q);           // пустой не пишем\n\nconst list = useQuery({\n  queryKey: ["products", page, q],     // запись кэша\n  queryFn: () => api.products(page, q),\n  placeholderData: keepPreviousData,   // без мигания\n});\nconst add = useMutation({\n  mutationFn: api.addProduct,\n  onSuccess: () => queryClient\n    .invalidateQueries({ queryKey: ["products"] }),\n});',
        items: [['Параметры', 'Стоят и в адресе, и в ключе.', 'queryKey — ключ'], ['Сброс', '["products"] сбросит все страницы.', 'invalidate — сбросить'], ['Без мигания', 'Прежний список, пока грузится новый.', 'keepPreviousData — прежние данные']],
        notes: 'Это код домашнего задания: каталог по 5 товаров. В практике урока ключ проще: ["tasks"]. Строки 1–3 стоят внутри api.products: в React #7 копировали готовые параметры, здесь собираем их с нуля. Спросите: «зачем String(page)?» Значения в URLSearchParams это строки, с числом TypeScript покажет ошибку.' },
      { self: 'Проверьте себя: в кэше три записи товаров. Какой ключ сбросит их все?', type: 'quiz', vote: true, tag: 'проверка', section: 'Кэш',
        title: 'Сбросить <em>все</em>', lead: 'Три записи в кэше.', minutes: 2,
        code: '// в кэше:\n//   ["products", 1, ""]\n//   ["products", 2, ""]\n//   ["products", 1, "чай"]\nqueryClient.invalidateQueries({ queryKey: ??? });',
        question: 'Какой ключ сбросит все три?', choices: ['["products"]', '["products", 1]', '["products", 2, ""]', 'Ни один'], correct: 0,
        explain: 'invalidateQueries сравнивает начало ключа: ["products"] подходит ко всем трём. ["products", 1] сбросит только две.', notes: 'Голосование.' },
      { optional: true, self: 'Весь путь запроса по шагам, от страницы к API и базе: ошибка CORS, разрешённый origin, предварительный запрос OPTIONS, ошибка 400 с текстом сервера, обновление списка, сервер недоступен, другой адрес из .env.\n\nСлева тот же request, что в темах 3 и 4: подсвечена строка, которая работает на этом шаге.',
        type: 'fullstack', tag: 'путь запроса', section: 'Путь запроса', title: 'Путь <em>запроса</em> целиком', lead: 'Нажимайте «Следующий шаг» и сравнивайте с вкладкой Network.', minutes: 2, steps: P.length,
        notes: 'Повтор всех тем, если осталось время. На живой практике откройте F12 → Network: там те же строки.' },
      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Ошибки связки фронтенда и бэкенда.', minutes: 3,
        notes: 'Каждую стоит показать вживую в консоли и во вкладке Network.' },
      { type: 'type', project: 'Морской бой', tag: 'проект урока', section: 'Практика', title: 'Игра <em>«Морской бой»</em>', lead: 'Корабли прячет сервер, а ваша страница их ищет.', minutes: 16, self: 'Нажмите «Собрать проект»: код печатают поверх бледного образца, и после каждого шага страница справа уже работает. Следите за журналом запросов внизу: в нём метод, адрес и статус, как на вкладке Network.\n\nВ браузере отвечает учебный сервер. В скачанном проекте работает настоящий API на NestJS: он лежит в папке api.', notes: 'Каждый печатает в своём темпе. На слайде видно, сколько собрал каждый. Ждать всех не нужно: не успели, продолжат дома с того же места.\n\nПосле шага 2 спросите: «страница пишет, что выстрел принят, а в журнале 400. Кому верить?» Серверу. Почему страница ошиблась, станет ясно в шаге 5: request не проверяла res.ok.\n\nКто закончил, пусть найдёт все корабли Иссык-Куля и скажет, где в коде страницы они записаны. Для игры их прислал только сервер, клетка за клеткой.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP и распакуйте. Два терминала: в папке api npm install, npm run db:reset и npm start, в папке web npm install и npm run dev. Откройте страницу и вкладку Network (F12).\n\nПоправили код API: остановите сервер (Ctrl+C) и снова запустите npm start, сам он правок не увидит.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>задачи команды</em>',
        lead: 'В классе шаги 1 и 2: CORS на сервере, клиент api.ts, список. Остальное доделайте дома.', minutes: 19,
        notes: 'Каждый делает сам по шагам ТЗ, в классе шаги 1 и 2 (кто успел раньше, берёт шаг 3), вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. После шага 1 напомните перезапустить API: без этого страница пишет «blocked by CORS policy», хотя код верный. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nДальше самостоятельная работа. Домашнее задание ждёт в кабинете.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: книжная полка. API готов, вы пишете страницу: список, добавление, поиск ?q= и удаление.\n\nПосле каждого шага смотрите вкладку Network.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>книжная полка</em>',
        lead: 'API готов, вы пишете страницу: список, добавление, поиск ?q=, удаление.', minutes: 10,
        notes: 'Для тех, кто сделал практику урока раньше. Подглядывать в практику урока можно. Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'Нет CORS', problem: 'Фронтенд не получает данные: «blocked by CORS policy».', ask: 'Чего не хватает в main.ts?', bad: '// main.ts\nawait app.listen(3000);\n// консоль: blocked by CORS policy', good: 'app.enableCors({\n  origin: ["http://localhost:5173"] });', why: 'Без разрешения браузер прячет ответ от страницы с другого origin.' },
      { title: '400 как успех', problem: 'Сервер ответил 400, а страница показала ответ с ошибкой как обычные данные.', ask: 'Бросает ли fetch ошибку на 400?', bad: 'const res = await fetch(url, init);\nreturn res.json(); // { statusCode: 400 } как будто данные', good: 'const data = await res.json();\nif (!res.ok)\n  throw new ApiError(res.status, [data.message].flat());', why: 'fetch не бросает на 400 и 500. Проверяем res.ok сами.' },
      { title: 'Забыли заголовок', problem: 'Отправили задачу POST-запросом, а сервер отвечает 400: тело пустое.', ask: 'Чего не хватает в запросе?', bad: 'fetch(url, { method: "POST",\n  body: JSON.stringify(dto) });', good: 'fetch(url, { method: "POST",\n  headers: { "Content-Type": "application/json" },\n  body: JSON.stringify(dto) });', why: 'Без Content-Type Nest не разберёт тело: придёт пустой объект и ответ 400.' },
      { title: 'json() у 204', problem: 'Удалили задачу, а код падает: «Unexpected end of JSON input».', ask: 'Есть ли тело у ответа 204?', bad: 'const res = await fetch(url, { method: "DELETE" });\nawait res.json(); // Unexpected end of JSON input', good: 'if (res.status === 204) return undefined as T;', why: 'У ответа 204 нет тела, читать нечего.' },
      { title: 'Адрес в коде', problem: 'Адрес API прописан в 12 файлах, а на сервере в интернете он другой.', ask: 'Где должен жить адрес?', bad: 'fetch("http://localhost:3000/api/tasks")\n// в 12 файлах', good: 'const API = import.meta.env.VITE_API_URL;\n// web/.env: VITE_API_URL=…', why: 'На сервере адрес другой. Меняем одну строку в .env.' },
      { title: 'Список не обновился', problem: 'Добавили задачу: в базе она есть, а на странице нет.', ask: 'Что нужно сказать кэшу?', bad: 'useMutation({ mutationFn: api.addTask });\n// задача есть в базе, но не на странице', good: 'onSuccess: () => queryClient\n  .invalidateQueries({ queryKey: ["tasks"] })', why: 'Кэш не знает об изменениях. Просим перезапросить.' },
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
      ['Две программы', 'fullstack', ['api/: NestJS на :3000, префикс /api.', 'web/: React и Vite на :5173.', 'Между ними только HTTP и JSON.']],
      ['CORS', 'CORS', ['Origin: протокол, домен и порт.', '`app.enableCors({ origin: [...] })`.', 'POST с JSON: сначала OPTIONS.']],
      ['Клиент', 'api.ts', ['Один `request<T>(method, path, body)`.', 'Адрес: `import.meta.env.VITE_API_URL`.', 'Есть тело: `Content-Type: application/json`.']],
      ['Ошибки', 'errors', ['fetch не бросает на 400: проверяем `res.ok`.', '`ApiError`: статус и `[data.message].flat()`.', '204 без тела. Failed to fetch: сервер не ответил.']],
      ['Кэш', 'React Query', ['Параметры в `queryKey`.', 'После изменения `invalidateQueries`.', '`keepPreviousData`: без мигания.']],
      ['Адреса', 'URL', ['`const params = new URLSearchParams({ page: String(page) })`.', '`if (q) params.set("q", q)`, адрес: `"/products?" + params`.', 'Поиск сменился: снова страница 1.']],
    ],
    exceptions: [
      'Разные порты дают разный origin: без enableCors браузер прячет ответ.',
      'CORS проверяет браузер. Postman и curl его не проверяют.',
      'fetch не бросает ошибку на 400 и 500: проверяем res.ok.',
      'У ответа 204 нет тела, res.json() упадёт.',
      'Без Content-Type: application/json Nest не разберёт тело.',
      'Переменная из .env попадает в Vite только с приставкой VITE_, иначе undefined.',
      'Значение select и input это строка: Number(...) перед отправкой.',
      'Кириллицу и пробелы в адресе передают через encodeURIComponent.',
      'После изменения данных нужен invalidateQueries, иначе список старый.',
      'Проверка формы на странице только подсказывает, решает сервер.',
    ],
  };
})();
