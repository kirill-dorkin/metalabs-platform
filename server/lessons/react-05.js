/* React #5. Эффекты и загрузка данных */
(() => {
  const CODE = 'function Menu() {\n  const [category, setCategory] = useState("coffee");\n  const [items, setItems] = useState<Item[]>([]);\n\n  useEffect(() => {\n    fetch("/" + category + ".json")\n      .then((r) => r.json())\n      .then((data) => setItems(data));\n  }, [category]);\n\n  return <List items={items} />;\n}';
  const COFFEE = ['Латте', 'Раф', 'Капучино'], TEA = ['Зелёный чай', 'Чай с мёдом'];
  const E = [
    { line: [1, 2, 3], ph: 'render', render: 1, prev: '—', now: '["coffee"]', verdict: ['first', 'первый показ'], ui: [], tab: 'Кофе', log: ['Рендер №1'],
      say: 'React вызывает Menu. items = []. `useEffect` только ЗАПИСЫВАЕТ функцию «на потом» — пока она не работает.', term: 'render — вызов функции компонента' },
    { line: [11], ph: 'screen', render: 1, prev: '—', now: '["coffee"]', verdict: ['first', 'первый показ'], ui: [], tab: 'Кофе', log: ['Рендер №1', 'Показали страницу'],
      say: 'JSX попал на страницу. Пользователь уже видит интерфейс — пока пустой список.', term: 'commit — показ на экране' },
    { line: [5, 6], ph: 'effect', render: 1, prev: '—', now: '["coffee"]', verdict: ['run', 'запустить'], ui: [], tab: 'Кофе', net: 'GET /coffee.json …', log: ['Рендер №1', 'Показали страницу', 'Эффект → fetch coffee'],
      say: 'Только ПОСЛЕ показа React запускает эффект. Запрос ушёл на сервер — ждём ответ.', term: 'side effect — побочный эффект' },
    { line: [7, 8], ph: 'effect', render: 1, prev: '—', now: '["coffee"]', verdict: ['run', 'запущен'], ui: [], tab: 'Кофе', net: '200 OK · 3 шт.', log: ['Рендер №1', 'Показали страницу', 'Эффект → fetch coffee', 'Ответ → setItems(3)'],
      say: 'Ответ пришёл. `setItems(data)` — просим React перерисовать (как в React #3).', term: 'async — асинхронно' },
    { line: [1, 2, 3, 9], ph: 'render', render: 2, prev: '["coffee"]', now: '["coffee"]', verdict: ['skip', 'не изменились → пропуск'], ui: COFFEE, tab: 'Кофе', log: ['Рендер №1', 'Показали страницу', 'Эффект → fetch coffee', 'Ответ → setItems(3)', 'Рендер №2 · эффект пропущен'],
      say: 'Рендер №2: список на экране. React сравнил зависимости — category та же, значит эффект НЕ запускается. Иначе был бы бесконечный цикл.', term: 'dependencies — зависимости' },
    { line: [2, 9], ph: 'effect', render: 3, prev: '["coffee"]', now: '["tea"]', verdict: ['run', 'изменились → запустить'], ui: COFFEE, tab: 'Чай', click: true, net: 'GET /tea.json …', log: ['…', 'Рендер №2 · эффект пропущен', 'Клик «Чай» → setCategory', 'Рендер №3', 'Эффект → fetch tea'],
      say: 'Клик «Чай». Рендер №3: category стала "tea" — зависимость изменилась, эффект запускается снова. На экране пока старый кофе.', term: 're-run — повторный запуск' },
    { line: [8, 11], ph: 'screen', render: 4, prev: '["tea"]', now: '["tea"]', verdict: ['skip', 'не изменились → пропуск'], ui: TEA, tab: 'Чай', net: '200 OK · 2 шт.', log: ['…', 'Клик «Чай» → setCategory', 'Рендер №3', 'Эффект → fetch tea', 'Ответ → setItems(2)', 'Рендер №4 · эффект пропущен'],
      say: 'Ответ про чай → setItems → рендер №4. Зависимость та же — эффект молчит. Правило: эффект работает после показа и только когда изменились зависимости.', term: 'synchronization — синхронизация' },
  ];
  const PH = [['render', '① Рендер'], ['screen', '② Экран'], ['effect', '③ Эффект']];

  window.LESSON = {
    track: 'react', n: 5, title: 'Эффекты и загрузка данных',
    methods: ['useEffect', 'useState', 'fetch', 'then', 'catch', 'setInterval', 'clearInterval'],
    materials: {
      joint: { title: 'Вместе: меню с сервера', files: ['src/App.tsx', 'public/coffee.json', 'src/main.tsx', 'package.json'] },
      solo: { title: 'Самостоятельно: пользователи и таймер', files: ['src/App.tsx', 'public/users.json', 'src/main.tsx', 'package.json'] },
      homework: { title: 'Домашнее задание: каталог с API', files: ['src/App.tsx', 'public/products.json', 'src/main.tsx', 'package.json'] },
    },
    platform: {
      homework: `«Каталог с API»

Каталог магазина, который загружает товары с «сервера» (JSON-файлы в папке public). Три состояния загрузки, поиск и сортировка, детали товара по клику — отдельным запросом, обработка ошибки 404 и защита от «гонки» ответов.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm run dev — откройте адрес из терминала.
4. Код пишите в src/App.tsx под каждым шагом ТЗ.
5. Проверка типов: npm run check — 0 ошибок.

Что нужно сделать (10 шагов):
• три состояния: загрузка, ошибка, данные (тип Status);
• useEffect с [] — загрузить список один раз;
• поиск и сортировка — вычисления, без новых запросов;
• детали товара: эффект с зависимостью [selectedId];
• ошибка 404 — «Описание недоступно»;
• заголовок вкладки через эффект и очистка эффекта (ignore).

В конце App.tsx письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Данные с сервера —<br><span>после показа</span>',
      sub: 'Рендер только рисует. Всё «снаружи» — запросы, таймеры, заголовок вкладки — делаем в useEffect. Учимся загрузке, ошибкам и очистке.',
      pills: ['useEffect', '[] — один раз', '[id] — при смене', 'loading · ok · error', 'return () => …', 'r.ok'],
      console: [['useEffect(fn, [])', 'один раз', 'element'], ['status', '"loading"', 'string'], ['r.ok', 'false', 'boolean'], ['r.status', '404', 'number']],
      input: 'useEffect(() => { fetch(url) }, [url]);',
      caption: 'effects',
    },
    end: {
      h1: 'Рендер рисует,<br><em>эффект общается с миром.</em>',
      p: 'useEffect запускается после показа и повторяется, только когда меняются зависимости. Загрузка — это три состояния: loading, ok, error. Функция очистки останавливает таймеры и отменяет устаревшие ответы.',
      tags: ['useEffect(fn, [])', 'useEffect(fn, [id])', 'type Status = "loading" | "ok" | "error"', 'if (!r.ok) throw …', 'return () => clearInterval(id)'],
      next: 'управляемые формы — input, value и onChange, валидация.',
    },

    views: {
      // Жизнь эффекта: рендер → экран → эффект, сравнение зависимостей
      effect(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, E.length - 1)), t = E[i];
        const phases = PH.map(([k, label]) => '<div class="ef-ph ' + k + (t.ph === k ? ' on' : '') + '">' + label + '</div>').join('');
        const list = t.ui.length ? '<ul>' + t.ui.map((x) => '<li>' + h.esc(x) + '</li>').join('') + '</ul>' : '<p class="ef-empty">(список пуст)</p>';
        const log = t.log.map((x, k) => '<div class="ef-line' + (k === t.log.length - 1 ? ' last' : '') + '">' + h.esc(x) + '</div>').join('');
        return '<div class="pair ef-pair"><div class="pane left"><div class="pane-heading"><span>Menu.tsx</span><span>ШАГ ' + (i + 1) + ' / ' + E.length + '</span></div>' + h.codeWindow(CODE, { active: t.line }) + h.stepButtons(i, E.length) + '</div>'
          + '<div class="pane right"><div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>'
          + '<div class="ef-phases">' + phases + '</div>'
          + '<div class="ef-grid"><div class="ef-deps"><span class="caps">зависимости · рендер №' + t.render + '</span><div><span>было</span><code>' + h.esc(t.prev) + '</code></div><div><span>стало</span><code>' + h.esc(t.now) + '</code></div><b class="ef-v ' + t.verdict[0] + '">' + h.esc(t.verdict[1]) + '</b></div>'
          + '<div class="ef-page"><span class="caps">страница</span><div class="ef-tabs"><span class="' + (t.tab === 'Кофе' ? 'on' : '') + '">Кофе</span><span class="' + (t.tab === 'Чай' ? 'on' + (t.click ? ' pressed' : '') : '') + '">Чай</span></div>' + list + (t.net ? '<div class="ef-net">' + h.esc(t.net) + '</div>' : '') + '</div></div>'
          + '<div class="ef-log"><span class="caps">что произошло</span>' + log + '</div></div></div>';
      },
    },

    guess: {
      main: {
        prompt: 'что будет?', cols: 4,
        items: [['fetch прямо в теле компонента', '✗ запрос на каждый рендер', 'error'], ['setItems в эффекте без массива', '✗ бесконечный цикл', 'error'], ['useEffect(fn, [])', 'один раз после показа', 'boolean'], ['useEffect(fn, [id])', 'после показа и при смене id', 'boolean'],
          ['fetch на 404', 'НЕ ошибка — r.ok === false', 'boolean'], ['useEffect(async () => …)', '✗ эффект вернёт Promise', 'error'], ['return () => clearInterval(id)', 'таймер остановится', 'element'], ['поиск по уже загруженным', 'вычисление, без эффекта', 'string']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 1, notes: 'React #5. До сих пор данные лежали в коде. Сегодня — с «сервера» (JSON в public, как в JS #23 и TS #6). Новое — useEffect. План: 5 — разминка, 30 — теория и демо, 35 — вместе, 15 — сами, 5 — итог.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>fetch</em>', lead: 'JS #22–23.', minutes: 2,
        code: 'console.log("A");\nfetch("/menu.json").then(() => console.log("B"));\nconsole.log("C");', question: 'В каком порядке?', choices: ['A B C', 'A C B', 'B A C', 'C A B'], correct: 1,
        explain: 'fetch не ждёт — ответ придёт позже, через then. В React то же самое: сначала компонент покажется, данные придут потом.', notes: 'Если путаются — покажите слайд event loop из JS #22.' },
      { type: 'theory', tag: 'эффект', section: 'Зачем эффекты', title: 'Рендер — <em>только рисует</em>', lead: 'Функция компонента вызывается много раз. Всё «снаружи» в ней делать нельзя.', minutes: 4,
        code: '// ✗ запрос при КАЖДОМ рендере\nfunction Menu() {\n  const [items, setItems] = useState<Item[]>([]);\n  fetch("/menu.json")\n    .then((r) => r.json())\n    .then(setItems);   // → рендер → fetch → …\n  return <List items={items} />;\n}\n\n// ✓ запрос — в эффекте, после показа\nuseEffect(() => {\n  fetch("/menu.json").then((r) => r.json()).then(setItems);\n}, []);',
        items: [['Чистый рендер', 'Из props и state → JSX. Без запросов, таймеров и document.', 'pure render'], ['Побочный эффект', 'Запрос, таймер, заголовок вкладки, localStorage.', 'side effect'], ['Бесконечный цикл', 'fetch → setItems → рендер → fetch → …', 'infinite loop']],
        notes: 'Покажите бесконечный цикл вживую: вкладка Network заполняется запросами. Потом — useEffect.' },
      { type: 'theory', tag: 'useEffect', section: 'useEffect', title: 'Когда <em>запускается</em>', lead: 'Второй аргумент — массив зависимостей. Он решает, когда повторить.', minutes: 4,
        code: 'useEffect(() => {\n  console.log("после КАЖДОГО рендера");\n});\n\nuseEffect(() => {\n  console.log("один раз — после первого показа");\n}, []);\n\nuseEffect(() => {\n  console.log("после показа и когда изменился id");\n}, [id]);',
        items: [['Без массива', 'После каждого рендера — почти никогда не нужно.', 'no deps'], ['[] — пустой', 'Один раз: загрузить данные при открытии.', 'on mount'], ['[id] — с зависимостями', 'Повторить, если изменилось то, что используем внутри.', 'dependencies array']],
        notes: 'Правило: всё из props/state, что используется в эффекте, — в массив. Плагин ESLint react-hooks подсказывает.' },
      { type: 'effect', tag: 'жизнь эффекта', section: 'useEffect', title: 'Рендер → экран → <em>эффект</em>', lead: 'Нажимайте «Следующий шаг» — смотрите зависимости и журнал.', minutes: 5, steps: E.length, notes: 'Главное: эффект — ПОСЛЕ показа. Рендер №2 — эффект пропущен, поэтому цикла нет. Клик «Чай» — зависимость изменилась.' },
      { type: 'theory', tag: 'загрузка', section: 'Загрузка данных', title: 'Три <em>состояния</em> загрузки', lead: 'Пользователь всегда видит, что происходит: ждём, ошибка или данные.', minutes: 5,
        code: 'type Status = "loading" | "ok" | "error";\nconst [status, setStatus] = useState<Status>("loading");\nconst [items, setItems] = useState<Item[]>([]);\n\nuseEffect(() => {\n  fetch("/menu.json")\n    .then((r) => {\n      if (!r.ok) throw new Error("HTTP " + r.status);\n      return r.json();\n    })\n    .then((data: Item[]) => { setItems(data); setStatus("ok"); })\n    .catch(() => setStatus("error"));\n}, []);\n\nif (status === "loading") return <p>Загрузка…</p>;\nif (status === "error") return <p>Не удалось загрузить</p>;\nreturn <List items={items} />;',
        items: [['Тип Status', 'Объединение строк — TS #3. Нельзя опечататься.', 'union type'], ['r.ok', '404 — НЕ исключение для fetch. Проверяем сами.', 'HTTP status'], ['catch', 'Сеть упала или мы бросили ошибку → "error".', 'error handling']],
        notes: 'Связь с TS #6: тот же fetch, только результат — в состояние, а не в DOM руками.' },
      { type: 'theory', tag: 'очистка', section: 'Очистка', title: 'Эффект <em>убирает за собой</em>', lead: 'Функция, которую вернул эффект, — очистка. React вызывает её перед повтором и при удалении компонента.', minutes: 5,
        code: '// таймер: остановить при удалении\nuseEffect(() => {\n  const id = setInterval(() => setSeconds((s) => s + 1), 1000);\n  return () => clearInterval(id);\n}, []);\n\n// гонка ответов: старый ответ — игнорировать\nuseEffect(() => {\n  let ignore = false;\n  fetch("/" + category + ".json")\n    .then((r) => r.json())\n    .then((data) => { if (!ignore) setItems(data); });\n  return () => { ignore = true; };\n}, [category]);',
        items: [['Когда вызывается', 'Перед следующим запуском эффекта и когда компонент исчез.', 'cleanup'], ['Таймеры', 'Не очистили — таймер тикает вечно, даже без компонента.', 'memory leak'], ['Гонка', 'Ответ на старый запрос пришёл позже нового.', 'race condition']],
        notes: 'Нарисуйте на доске: клик «Чай», клик «Кофе», ответ «Кофе», ответ «Чай» — без ignore на экране чай.' },
      { type: 'theory', tag: 'ловушки', section: 'Очистка', title: 'async и <em>двойной запуск</em>', lead: 'Две вещи, которые путают на первых проектах.', minutes: 3,
        code: '// ✗ эффект не может быть async\nuseEffect(async () => {\n  const r = await fetch(url);\n}, [url]);\n\n// ✓ async-функция ВНУТРИ эффекта\nuseEffect(() => {\n  async function load() {\n    const r = await fetch(url);\n    setItems(await r.json());\n  }\n  load();\n}, [url]);',
        items: [['Почему не async', 'async-функция возвращает Promise, а React ждёт функцию очистки.', 'async effect ✗'], ['StrictMode', 'В разработке React запускает эффект ДВАЖДЫ — проверяет очистку.', 'StrictMode'], ['У нас', 'В main.tsx StrictMode выключен, чтобы логи не двоились.', 'dev only']],
        notes: 'Если включить StrictMode — два запроса в Network. В продакшене — один.' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Что <em>будет</em>?', lead: 'Ученик отвечает — кликните по карточке.', minutes: 4, notes: 'Главные: fetch в теле, эффект без массива + setState, 404 без r.ok.' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Ошибки с эффектами.', minutes: 4, notes: 'Учите смотреть во вкладку Network: сколько запросов ушло.' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>меню с сервера</em>', lead: 'Загрузка, ошибка, категория-зависимость, заголовок, очистка.', minutes: 35, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>пользователи</em>', lead: 'Загрузка, поиск, таймер с очисткой, кнопка «Обновить».', minutes: 15, notes: 'Спрашивайте: «это эффект или вычисление?»' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: каталог с API.' },
    ],

    bugs: [
      { title: 'fetch в теле', problem: 'Хотели загрузить меню один раз, а во вкладке Network сотни запросов.', ask: 'Где должен быть запрос?', bad: 'function Menu() {\n  fetch(url).then(…).then(setItems);\n  return …;\n}\n// сотни запросов', good: 'useEffect(() => {\n  fetch(url).then(…).then(setItems);\n}, [url]);', why: 'Тело компонента выполняется на каждый рендер. Запросы — только в эффекте.' },
      { title: 'Нет массива', problem: 'Хотели загрузить меню, а запросы идут без конца.', ask: 'Чего не хватает у useEffect?', bad: 'useEffect(() => {\n  fetch(url).then(…).then(setItems);\n});\n// бесконечный цикл', good: 'useEffect(() => {\n  fetch(url).then(…).then(setItems);\n}, [url]);', why: 'Без массива эффект идёт после каждого рендера, а setItems вызывает новый рендер.' },
      { title: 'Забыли зависимость', problem: 'Меняем категорию, а список остаётся прежним.', ask: 'Что забыли в массиве зависимостей?', bad: 'useEffect(() => {\n  fetch("/" + category + ".json")…\n}, []);\n// категория меняется — список нет', good: 'useEffect(() => {\n  fetch("/" + category + ".json")…\n}, [category]);', why: 'Всё, что эффект использует из state и props, — в массив зависимостей.' },
      { title: '404 — «успех»', problem: 'Файла нет — а код пытается разобрать ответ как данные и падает.', ask: 'Бросает ли fetch ошибку на 404?', bad: 'fetch("/nope.json")\n  .then((r) => r.json())   // падает на HTML\n  .then(setItems);', good: '.then((r) => {\n  if (!r.ok) throw new Error("HTTP " + r.status);\n  return r.json();\n})', why: 'fetch бросает ошибку только при обрыве сети. Код ответа проверяем сами.' },
      { title: 'async эффект', problem: 'Хотели запрос внутри эффекта, а React ругается на функцию эффекта.', ask: 'Что вернёт async-функция?', bad: 'useEffect(async () => {\n  const r = await fetch(url);\n}, [url]);', good: 'useEffect(() => {\n  async function load() { … }\n  load();\n}, [url]);', why: 'Эффект должен вернуть функцию очистки или ничего, а async вернёт Promise.' },
      { title: 'Таймер без очистки', problem: 'Компонент скрыли, а таймер продолжает тикать.', ask: 'Кто должен остановить таймер?', bad: 'useEffect(() => {\n  setInterval(tick, 1000);\n}, []);\n// компонент скрыли — тикает', good: 'useEffect(() => {\n  const id = setInterval(tick, 1000);\n  return () => clearInterval(id);\n}, []);', why: 'Очистка останавливает то, что эффект запустил.' },
    ],

    practice: {
      joint: {
        title: 'Меню с сервера', files: 'src/App.tsx',
        tasks: [
          ['Статус', 'loading · ok · error', 'union'],
          ['Загрузка', 'useEffect + []', 'НОВОЕ'],
          ['Список', 'map + key', 'повтор'],
          ['Ошибка', 'r.ok + catch', 'НОВОЕ'],
          ['Категория', '[category]', 'зависимость'],
          ['404', 'проверка', 'ошибка'],
          ['Вкладка', 'document.title', 'эффект'],
          ['Гонка', 'return () => …', 'очистка'],
        ],
      },
      solo: {
        title: 'Пользователи', files: 'src/App.tsx',
        tasks: [
          ['Загрузка', 'useEffect + []', 'fetch'],
          ['Список', 'ok / error', 'статус'],
          ['Поиск', 'filter', 'вычисление'],
          ['Вкладка', 'document.title', 'эффект'],
          ['Таймер', 'setInterval', 'очистка'],
          ['Скрыть', '{show && <Timer/>}', 'cleanup'],
          ['Обновить', '[reload]', 'зависимость'],
          ['Пусто', 'empty state', 'сообщение'],
        ],
      },
    },

    glossary: [
      ['Эффект', 'effect', '«эффект»', 'useEffect(fn, deps)'],
      ['Побочный эффект', 'side effect', '«сайд эффект»', 'fetch, таймер, title'],
      ['Зависимости', 'dependencies', '«депсы»', '[category]'],
      ['Монтирование', 'mount', '«маунт»', 'первый показ'],
      ['Удаление', 'unmount', '«анмаунт»', 'компонент исчез'],
      ['Очистка', 'cleanup', '«клинап»', 'return () => …'],
      ['Загрузка', 'loading state', '«лоадинг»', '"loading"'],
      ['Обработка ошибок', 'error handling', '«хендлинг»', '.catch(…)'],
      ['Код ответа', 'status code', '«статус код»', 'r.ok · r.status'],
      ['Гонка', 'race condition', '«рейс кондишн»', 'let ignore'],
      ['Утечка', 'memory leak', '«утечка памяти»', 'нет clearInterval'],
      ['Строгий режим', 'StrictMode', '«стрикт мод»', 'двойной запуск в dev'],
      ['Синхронизация', 'synchronization', '«синк»', 'эффект ↔ внешний мир'],
      ['Чистый рендер', 'pure render', '«чистый»', 'без fetch в теле'],
    ],

    summary: [
      ['Зачем', 'side effects', ['Рендер только считает JSX.', 'Запросы, таймеры, title — в эффект.', 'Эффект — ПОСЛЕ показа.']],
      ['Когда', 'deps', ['Без массива — после каждого рендера.', '`[]` — один раз.', '`[id]` — и когда id изменился.']],
      ['Загрузка', 'fetch', ['`type Status = "loading" | "ok" | "error"`.', '`if (!r.ok) throw …`.', '`.catch(() => setStatus("error"))`.']],
      ['Показ', 'UI', ['loading → «Загрузка…».', 'error → понятное сообщение.', 'ok → данные; пусто → empty state.']],
      ['Очистка', 'cleanup', ['`return () => clearInterval(id)`.', 'Перед повтором и при удалении.', '`let ignore` — против гонки.']],
      ['Не эффект', 'derived', ['Поиск и сортировка — вычисления.', 'Данные уже есть — новый fetch не нужен.', 'Эффект — только для внешнего мира.']],
    ],
    exceptions: [
      'fetch в теле компонента — запрос на каждый рендер.',
      'Эффект без массива + setState = бесконечный цикл.',
      'Забыли зависимость — эффект не повторится, данные устарели.',
      'fetch не бросает ошибку на 404 — проверяйте r.ok.',
      'useEffect(async …) нельзя — async внутри эффекта.',
      'Таймер без clearInterval тикает после удаления компонента.',
      'Быстрые клики — старый ответ может прийти последним (ignore).',
      'В StrictMode (dev) эффект запускается дважды — это проверка.',
      'Поиск по загруженным данным — вычисление, не эффект.',
      'Vite без appType "mpa" отдаёт index.html вместо 404.',
    ],
  };
})();
