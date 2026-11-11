/* NestJS #14. Связка React и NestJS */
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
    track: 'nest', n: 14, title: 'Связка React и NestJS',
    methods: ['enableCors', 'setGlobalPrefix', 'fetch', 'res.ok', 'import.meta.env', 'useQuery', 'useMutation', 'invalidateQueries', 'keepPreviousData', 'URLSearchParams'],
    materials: {
      joint: { title: 'Вместе: задачи команды', files: ['TASK.ts', 'api/src/setup.ts', 'web/src/api.ts', 'web/src/App.tsx', 'web/.env', 'api/package.json', 'web/package.json'] },
      solo: { title: 'Самостоятельно: книжная полка', files: ['TASK.ts', 'web/src/api.ts', 'web/src/App.tsx', 'web/src/types.ts', 'api/src/books/books.module.ts'] },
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
      h1: 'React +<br><span>свой API</span>',
      sub: 'Две программы: страница на React и сервер на NestJS. Разрешаем браузеру ходить в API (CORS), пишем один клиент запросов и показываем данные, загрузку и ошибки сервера.',
      pills: ['CORS', 'preflight', 'api.ts', 'res.ok', 'VITE_API_URL', 'React Query'],
      console: [['без CORS', 'blocked', 'error'], ['GET /api/tasks', '200', 'boolean'], ['короткое название', '400', 'error'], ['API выключен', 'Failed to fetch', 'error']],
      input: 'fetch(API + "/tasks")',
      caption: 'nestjs',
    },
    end: {
      h1: 'Два приложения —<br><em>один продукт.</em>',
      p: 'API разрешает origin страницы и отдаёт JSON. На клиенте — один request: адрес из .env, проверка res.ok, текст ошибки с сервера. React Query держит кэш и перезапрашивает после изменений.',
      tags: ['enableCors', 'setGlobalPrefix("api")', 'request<T>', 'res.ok', 'invalidateQueries'],
      next: 'Сессия на клиенте: вход, токен в запросах и защищённые страницы.',
    },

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

    guess: {
      main: {
        prompt: 'что будет?', cols: 4,
        items: [[':5173 → :3000 без CORS', 'blocked', 'error'], ['Postman без CORS', 'работает', 'boolean'], ['POST с JSON', 'сначала OPTIONS', 'string'], ['fetch получил 400', 'не бросает', 'error'],
          ['API выключен', 'Failed to fetch', 'error'], ['ответ 204', 'тела нет', 'string'], ['rating из select', 'строка "5"', 'error'], ['invalidate ["books"]', 'все поиски', 'boolean']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 1, notes: 'NestJS #14. Склеиваем React (месяцы 3–4) и NestJS. Главная мысль: две программы общаются JSON по HTTP. План: 5 — разминка, 30 — теория и схема, 35 — вместе, 15 — сами, 5 — итог.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Один <em>адрес</em>?', lead: 'Страница и API на одном компьютере.', minutes: 2,
        code: '// страница\nhttp://localhost:5173\n\n// API\nhttp://localhost:3000/api/tasks', question: 'Для браузера это один «источник» (origin)?', choices: ['Нет — порты разные, значит origin разный', 'Да — оба localhost', 'Да — оба http', 'Origin — это только домен'], correct: 0,
        explain: 'Origin = протокол + домен + порт. Разный порт — разный origin, и браузер включает защиту CORS.', notes: 'Спросите, работает ли Postman без CORS (да — это не браузер).' },
      { type: 'theory', tag: 'две программы', section: 'Архитектура', title: 'Две <em>программы</em>', lead: 'Страница рисует, API хранит и проверяет.', minutes: 4,
        code: 'project/\n├─ api/   NestJS + Prisma   → npm start    (:3000)\n│   └─ src/setup.ts         префикс /api, CORS\n└─ web/   React + Vite      → npm run dev  (:5173)\n    ├─ .env                  VITE_API_URL\n    └─ src/api.ts            все запросы\n\n// между ними — только HTTP и JSON',
        items: [['Два терминала', 'Сначала API, потом страница.', 'frontend + backend'], ['/api', 'Префикс: API не путается со страницами.', 'setGlobalPrefix'], ['Контракт', 'Типы на клиенте = ответы сервера.', 'API contract']],
        notes: 'Покажите оба терминала рядом. В реальных командах это две разные команды людей.' },
      { type: 'theory', tag: 'cors', section: 'Архитектура', title: '<em>CORS</em> — разрешение для браузера', lead: 'Защита браузера, а не сервера.', minutes: 5,
        code: '// api/src/setup.ts\napp.setGlobalPrefix("api");\napp.enableCors({\n  origin: ["http://localhost:5173"],   // кому можно\n});\n\n// ответ сервера\nAccess-Control-Allow-Origin: http://localhost:5173\n\n// ✗ origin: "*" + токены — так не делают',
        items: [['Origin', 'Протокол + домен + порт.', 'same-origin policy'], ['Preflight', 'OPTIONS перед POST с JSON.', 'preflight'], ['Только браузер', 'curl и Postman CORS не проверяют.', 'browser security']],
        notes: 'Сначала покажите ошибку в консоли без enableCors, потом исправьте — это самая частая ошибка новичков.' },
      { type: 'fullstack', tag: 'путь запроса', section: 'Архитектура', title: 'Путь <em>запроса</em>', lead: 'Нажимайте «Следующий шаг» и сравнивайте с вкладкой Network.', minutes: 7, steps: P.length, notes: 'Откройте F12 → Network на живой практике — те же строки.' },
      { type: 'theory', tag: 'клиент', section: 'Клиент', title: 'Один <em>клиент</em> API', lead: 'fetch — в одном месте, а не в каждом компоненте.', minutes: 4,
        code: 'async function request<T>(method: string, path: string,\n  body?: unknown): Promise<T> { … }\n\nexport const api = {\n  tasks: () => request<Task[]>("GET", "/tasks"),\n  addTask: (title: string) =>\n    request<Task>("POST", "/tasks", { title }),\n  removeTask: (id: number) =>\n    request<void>("DELETE", "/tasks/" + id),\n};',
        items: [['Одно место', 'Адрес, заголовки, ошибки — один раз.', 'API client'], ['Типы', 'request<Task[]> — подсказки в компонентах.', 'generics'], ['.env', 'VITE_ — иначе Vite не отдаст в браузер.', 'import.meta.env']],
        notes: 'Позже сюда же добавится токен — урок 15.' },
      { type: 'theory', tag: 'ошибки', section: 'Клиент', title: 'Ошибки <em>с сервера</em>', lead: 'fetch не считает 400 ошибкой.', minutes: 4,
        code: 'if (!res.ok) {\n  const data = await res.json();\n  // Nest: { statusCode, message, error }\n  //   message: "Нет задачи 9"  или  ["title: …", "price: …"]\n  throw new ApiError(res.status, [data.message].flat());\n}\n\n// сеть упала — fetch бросит сам: TypeError\n// в компоненте:\n{add.isError && <p className="error">{add.error.message}</p>}',
        items: [['res.ok', 'true только для 200–299.', 'status'], ['Текст сервера', 'Сообщения DTO уже по-русски — показываем их.', 'validation'], ['Сеть', 'Failed to fetch — сервер не ответил вовсе.', 'network error']],
        notes: 'Проверка на клиенте — для удобства. Решает всегда сервер: клиент можно обойти.' },
      { type: 'theory', tag: 'кэш', section: 'Клиент', title: 'React Query + <em>свой API</em>', lead: 'Параметры — в ключе, изменения — invalidate.', minutes: 4,
        code: 'useQuery({\n  queryKey: ["products", page, q],     // свой кэш на страницу\n  queryFn: () => api.products(page, q),\n  placeholderData: keepPreviousData,   // без мигания\n});\n\nuseMutation({\n  mutationFn: api.addProduct,\n  onSuccess: () => queryClient\n    .invalidateQueries({ queryKey: ["products"] }),\n});',
        items: [['Ключ', 'Всё, от чего зависит запрос.', 'queryKey'], ['Префикс', '["products"] сбросит все страницы.', 'invalidate'], ['Без мигания', 'Старая страница видна, пока грузится новая.', 'keepPreviousData']],
        notes: 'Повтор React #15–16 — но теперь сервер настоящий.' },
      { type: 'quiz', tag: 'проверка', section: 'Клиент', title: 'Что <em>не так</em>?', lead: 'Добавление задачи.', minutes: 2,
        code: 'try {\n  await fetch(API + "/tasks", { method: "POST",\n    headers: { "Content-Type": "application/json" },\n    body: JSON.stringify({ title: "ab" }) });\n  alert("Сохранено!");\n} catch {\n  alert("Ошибка");\n}', question: 'Сервер ответил 400. Что увидит пользователь?', choices: ['«Сохранено!» — fetch не бросает ошибку на 400', '«Ошибка»', 'Ничего', 'Текст ошибки сервера'], correct: 0,
        explain: 'fetch падает только при сетевой ошибке. Статус проверяем сами: if (!res.ok) throw …', notes: '' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Что <em>будет</em>?', lead: 'Ученик отвечает — кликните по карточке.', minutes: 4, notes: 'Главные: origin, preflight, res.ok, Failed to fetch.' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Ошибки связки фронтенда и бэкенда.', minutes: 4, notes: 'Каждую стоит показать вживую в консоли.' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>задачи команды</em>', lead: 'CORS и /api на сервере, клиент api.ts, список, добавление с ошибкой сервера, отметить и удалить.', minutes: 35, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>книжная полка</em>', lead: 'API готов — пишем страницу: список, добавление, поиск ?q=, удаление.', minutes: 15, notes: 'Подглядывать в совместную практику можно.' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: фронтенд на своём API.' },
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
