/* React #15. TanStack Query: серверное состояние
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0: цели и главное для итога, две разминки
   голосованием, «без кода» шаблоном движка (меню на кухне и его фото), у каждой темы вопрос до объяснения и действие после.
   Свой вид «как живёт кэш» оставлен в теме useQuery. Задания практики и домашнее задание прежние. */
(() => {
  const CODE = 'const menu = useQuery({\n  queryKey: ["menu", category],\n  queryFn: () => fetchMenu(category),\n  staleTime: 60_000,\n});\n\nif (menu.isPending) return <p>Загрузка…</p>;\nif (menu.isError) return <p>Ошибка: {menu.error.message}</p>;\nreturn (\n  <ul>\n    {menu.data.map((d) => <li key={d.id}>{d.title}</li>)}\n  </ul>\n);';
  // rows: [ключ, статус, данные, свежесть, активен]; fresh / stale / fetch / error / gone
  const Q = [
    { line: [1, 2, 3], rows: [['["menu","coffee"]', 'pending', '—', 'fetch', true]], net: ['GET /coffee.json …'], ui: 'load', tab: 'Кофе',
      say: 'Компонент показался. В кэше по ключу ["menu","coffee"] пусто — React Query сам вызвал queryFn. isPending = true.', term: 'cache miss' },
    { line: [4, 9, 10, 11], rows: [['["menu","coffee"]', 'success', '3 шт.', 'fresh', true]], net: ['GET /coffee.json · 200'], ui: 'coffee', tab: 'Кофе',
      say: 'Данные пришли и легли в кэш. staleTime 60 с — минуту они считаются свежими: повторно не грузим.', term: 'fresh — свежие' },
    { line: [2], rows: [['["menu","coffee"]', 'success', '3 шт.', 'fresh', false], ['["menu","tea"]', 'pending', '—', 'fetch', true]], net: ['GET /tea.json …'], ui: 'load', tab: 'Чай', click: true,
      say: 'Категория — часть ключа. Новый ключ ["menu","tea"] → новая запись и новый запрос. Кофе остался в кэше, просто сейчас никто его не смотрит.', term: 'queryKey — ключ кэша' },
    { line: [9, 10, 11], rows: [['["menu","coffee"]', 'success', '3 шт.', 'fresh', true], ['["menu","tea"]', 'success', '2 шт.', 'fresh', false]], net: ['— запросов нет —'], ui: 'coffee', tab: 'Кофе', click: true,
      say: 'Вернулись к кофе: данные свежие → показаны мгновенно из кэша, запроса нет. Ни useEffect, ни useState мы не писали.', term: 'cache hit' },
    { line: [4], rows: [['["menu","coffee"]', 'success', '3 шт.', 'stale', true], ['["menu","tea"]', 'success', '2 шт.', 'stale', false]], net: ['GET /coffee.json … (в фоне)'], ui: 'coffee', tab: 'Кофе', bg: true,
      say: 'Без staleTime (0) данные сразу «несвежие». Кэш покажет их мгновенно, но в фоне перезапросит. isFetching = true, а isPending — нет.', term: 'stale-while-revalidate' },
    { line: [8], rows: [['["menu","coffee"]', 'success', '3 шт.', 'fresh', false], ['["menu","dessert"]', 'error', 'HTTP 404', 'error', true]], net: ['GET /dessert.json · 404'], ui: 'error', tab: 'Десерты', click: true,
      say: 'queryFn бросил ошибку → isError, текст в error.message. По умолчанию React Query повторил бы 3 раза — у нас retry: false.', term: 'retry — повтор' },
    { line: [1], rows: [['["menu","coffee"]', 'success', '3 шт.', 'gone', false], ['["menu","dessert"]', 'error', 'HTTP 404', 'error', true]], net: ['через 5 минут без зрителей'], ui: 'error', tab: 'Десерты',
      say: 'Запись, которую никто не смотрит, живёт gcTime (5 минут) и удаляется. Кэш не растёт бесконечно.', term: 'gcTime — сборка мусора' },
  ];
  const ST = { fresh: 'свежие', stale: 'несвежие', fetch: 'грузится', error: 'ошибка', gone: 'удалена' };

  window.LESSON = {
    track: 'react', n: 15, title: 'TanStack Query: серверное состояние', standard: 2,
    methods: ['useQuery', 'useQueryClient', 'useIsFetching', 'prefetchQuery', 'refetch', 'keepPreviousData', 'fetch', 'useState'],
    materials: {
      joint: { title: 'Практика: меню на React Query', files: ['src/App.tsx', 'src/main.tsx', 'public/coffee.json', 'package.json'] },
      solo: { title: 'Дополнительно: пользователи на React Query', files: ['src/App.tsx', 'src/main.tsx', 'public/users.json', 'package.json'] },
      homework: { title: 'Домашнее задание: каталог на React Query', files: ['src/App.tsx', 'src/main.tsx', 'public/categories.json', 'package.json'] },
    },
    platform: {
      homework: `«Каталог на React Query»

Каталог, где все данные с сервера идут через TanStack Query: свои хуки запросов, ключи с параметрами, кэш и staleTime, список без мигания (placeholderData), сортировка через select, предзагрузка деталей при наведении, общий индикатор загрузки и «Повторить» при ошибке.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm run dev — откройте адрес из терминала.
4. ТЗ — в src/App.tsx. Запросы — в src/api.ts, хуки — в src/hooks/useCatalog.ts.
5. Проверка типов: npm run check — 0 ошибок.

Что нужно сделать (10 шагов):
• функции запросов и свои хуки useCategories / useProducts / useDetails;
• ключи с параметрами, staleTime, enabled;
• placeholderData и select;
• prefetchQuery при наведении;
• useIsFetching и «Повторить» при ошибке.

В конце App.tsx письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Отличить серверное состояние от клиентского', 'server', 'Данные сервера это копия: может устареть и нужна многим'],
        ['Загрузить данные через useQuery', 'usequery', '`queryKey` это адрес в кэше, `queryFn` загружает данные'],
        ['Настроить зависимый запрос и вид данных', 'more', '`enabled` ждёт id, `select` меняет вид, `prefetch` грузит заранее'],
        ['Задать свежесть и повторы запросов', 'settings', '`staleTime` сколько свежие, `gcTime` сколько хранить, `retry`'],
      ],
    },
    end: {
      next: 'React #16: мутации, отправка данных на сервер и обновление кэша.',
    },

    // «Без кода» (шаблон движка scene): настоящие цены знает кухня, фото меню в телефоне устаревает; кэш так же
    scene: { main: { steps: [{ art: 'board', label: 'Меню на кухне', screen: true, title: 'КУХНЯ', rows: [['Латте', '280'], ['Раф', '300']], say: 'Настоящие цены знает кухня. Всё, что видят гости, это копии её меню.' }, { art: 'phone', label: 'Фото меню', hello: 'Фото меню', text: 'Латте 250', from: 200, to: 200, say: 'Гость сфотографировал меню. Смотреть быстро и удобно, но через час цены могли поменяться.' }, { art: 'editor', label: 'TanStack Query', ok: true, lines: ['useQuery({', '  queryKey: ["menu"],', '  staleTime: 60_000 })'], bad: [3, 2, 20], tip: 'свежая минуту', say: 'React Query хранит такую копию в кэше: показывает её сразу и сам обновляет, когда она устарела.' }], sum: 'Данные сервера это копия: её кэшируют и обновляют, когда устарела.', term: 'server state — серверное состояние' } },

    views: {
      // Кэш запросов: ключи, свежесть, фоновые запросы
      cache(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, Q.length - 1)), t = Q[i];
        const rows = t.rows.map(([key, status, data, fresh, active]) => '<div class="qc-row ' + fresh + (active ? ' active' : '') + '"><code>' + h.esc(key) + '</code><span class="qc-s">' + status + '</span><span>' + h.esc(data) + '</span><b>' + ST[fresh] + '</b><i>' + (active ? '👁 смотрят' : '—') + '</i></div>').join('');
        const tabs = ['Кофе', 'Чай', 'Десерты'].map((x) => '<span class="' + (t.tab === x ? 'on' + (t.click ? ' pressed' : '') : '') + '">' + x + '</span>').join('');
        const ui = t.ui === 'load' ? '<p class="qc-load">Загрузка…</p>' : t.ui === 'error' ? '<p class="qc-err">Ошибка: HTTP 404</p>' : '<ul><li>Латте</li><li>Раф</li><li>Капучино</li></ul>';
        return '<div class="pair qc-pair"><div class="pane left"><div class="pane-heading"><span>Menu.tsx</span><span>ШАГ ' + (i + 1) + ' / ' + Q.length + '</span></div>' + h.codeWindow(CODE, { active: t.line }) + h.stepButtons(i, Q.length) + '</div>'
          + '<div class="pane right"><div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>'
          + '<div class="qc-cache"><span class="caps">кэш QueryClient</span><div class="qc-head"><span>ключ</span><span>статус</span><span>данные</span><span>свежесть</span><span>кто смотрит</span></div>' + rows + '</div>'
          + '<div class="qc-grid"><div class="qc-net"><span class="caps">сеть</span>' + t.net.map((x) => '<code>' + h.esc(x) + '</code>').join('') + '</div>'
          + '<div class="qc-ui"><span class="caps">страница' + (t.bg ? ' · isFetching' : '') + '</span><div class="qc-tabs">' + tabs + '</div>' + ui + '</div></div></div></div>';
      },
    },

    slides: [
      { self: 'Тема урока: данные с сервера без ручной загрузки. Чем они отличаются от своих данных, как их загрузить через useQuery, как сделать зависимый запрос и сколько данные считаются свежими.\n\nНа обложке четыре умения: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1,
        notes: 'Прочитайте вслух четыре пункта. Связь с React #5 и #13: там загрузку писали сами. Сегодня библиотека делает это за нас.' },
      { self: 'Разминка по уроку React #14: свой хук useFetch делит логику, но не данные. Два компонента с useFetch сделают два одинаковых запроса.\n\nСегодня библиотека, у которой данные общие по ключу.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>useFetch</em>', lead: 'Урок React #14: свой хук загрузки.',
        minutes: 2,
        code: 'function Menu() {\n  const menu = useFetch("/menu.json");\n  …\n}\nfunction Badge() {\n  const menu = useFetch("/menu.json");\n  …\n}\n// оба на экране',
        question: 'Сколько будет запросов?', choices: ['0', '1', '2', 'Бесконечно'], correct: 2,
        explain: 'У каждого компонента свой вызов хука и своё состояние: два одинаковых запроса. React Query сделает один и даст данные обоим.',
        notes: 'Голосование.' },
      { self: 'Разминка по уроку React #5: эффект с [category] запускается после показа и снова, когда category изменилась.\n\nСегодня ту же работу сделает ключ запроса: ["menu", category].',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>зависимости</em>', lead: 'Урок React #5: массив зависимостей.',
        minutes: 2, code: 'useEffect(() => {\n  fetchMenu(category).then(setItems);\n}, [category]);', question: 'Когда запустится эффект?',
        choices: ['После показа и при смене category', 'Один раз', 'При каждой отрисовке', 'Никогда'], correct: 0,
        explain: 'Массив зависимостей говорит, когда повторить. В React Query это делает queryKey: поменялся ключ, и пошёл новый запрос.', notes: 'Голосование.' },
      { self: 'Данные с сервера похожи на фото меню в телефоне: смотреть быстро, но настоящие цены знает кухня, и фото может устареть.\n\nReact Query хранит такую копию в кэше, показывает её сразу и сам обновляет, когда она устарела.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'TanStack Query: <em>копия данных сервера</em>',
        lead: 'Как фото меню в телефоне.', minutes: 2, notes: 'Без кода. Спросите: «можно ли верить фото меню недельной давности?» Нужно обновить.' },
      { self: 'Своё, клиентское состояние всегда актуально: открыто ли окно, тема, поля формы. Для него useState, контекст и Redux.\n\nСерверное это копия чужих данных. Она может устареть, её нужно грузить, ждать и повторять при ошибке, и одни данные нужны многим компонентам.\n\nДля серверного есть React Query: кэш, повторы, обновление в фоне и готовые статусы.',
        id: 'server', focus: [[1, 3], [5, 8], [9, 12]], type: 'theory', tag: 'тема 1 из 4', section: 'Сервер', title: 'Сервер это <em>другое состояние</em>',
        lead: 'Своё и копия чужого.', minutes: 3, file: 'Menu.tsx',
        code: '// клиентское: наше, всегда актуально\nconst [open, setOpen] = useState(false);   // окно\nconst theme = useAppSelector((s) => s.theme);   // тема\n\n// серверное: копия чужих данных\n//   может устареть\n//   нужно грузить, ждать, повторять при ошибке\n//   одни данные нужны многим компонентам\nconst menu = useQuery({\n  queryKey: ["menu", category],\n  queryFn: () => fetchMenu(category),\n});',
        items: [['Клиентское', 'Формы, окна, тема: useState, контекст, Redux.', 'client state — своё состояние'], ['Серверное', 'Списки, профили, заказы: копия, которая устаревает.', 'server state — серверное состояние'], ['Что даёт React Query', 'Кэш, повторы, обновление в фоне, статусы.', 'data fetching — загрузка данных']],
        notes: 'TanStack Query и React Query это одна библиотека: старое и новое имя.' },
      { self: 'Проверьте себя: что из этого серверное состояние?', type: 'quiz', vote: true, tag: 'проверка', section: 'Сервер',
        title: 'Что <em>с сервера</em>?', lead: 'Четыре вида данных.', minutes: 2, question: 'Что из этого серверное состояние?',
        choices: ['Список заказов из базы', 'Открыто ли окно', 'Тема оформления', 'Текст в поле поиска'], correct: 0,
        explain: 'Заказы живут на сервере, у нас только копия. Окно, тема и поле поиска это наше состояние: оно всегда актуально.', notes: 'Голосование.' },
      { self: 'Проверьте себя до объяснения: два компонента вызвали useQuery с одним ключом ["menu"]. Сколько будет запросов?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'useQuery', title: 'Один <em>ключ</em>', lead: 'Два компонента, ключ ["menu"].', minutes: 2,
        question: 'Сколько запросов уйдёт на сервер?', choices: ['Один: данные общие по ключу', 'Два', 'Ноль', 'Бесконечно'], correct: 0,
        explain: 'Ключ это адрес в кэше. Второй компонент с тем же ключом получит те же данные без нового запроса.', notes: 'Голосование до объяснения.' },
      { self: 'QueryClient хранит кэш, его кладут в приложение один раз через провайдер.\n\nuseQuery получает ключ и функцию загрузки. Ключ это массив: всё, от чего зависят данные, кладут внутрь. queryFn это обычная async-функция: вернула данные или бросила ошибку.\n\nСтатусы уже готовы: isPending, isError, isFetching.',
        id: 'usequery', focus: [[8, 8], [9, 9], [12, 14]], type: 'theory', tag: 'тема 2 из 4', section: 'useQuery', title: 'Анатомия <em>useQuery</em>',
        lead: 'Ключ, функция загрузки, статусы.', minutes: 3, file: 'Menu.tsx',
        code: '// main.tsx: один раз\nconst queryClient = new QueryClient();\n<QueryClientProvider client={queryClient}>\n  <App />\n</QueryClientProvider>\n// компонент\nconst menu = useQuery({\n  queryKey: ["menu", category],   // адрес в кэше\n  queryFn: () => fetchMenu(category),\n  staleTime: 60_000,   // минуту свежие\n});\nmenu.isPending;   // первая загрузка\nmenu.isFetching;   // любой запрос, и фоновый\nmenu.isError;  menu.error;  menu.data;',
        items: [['queryKey', 'Массив: всё, от чего зависят данные.', 'cache key — ключ кэша'], ['queryFn', 'async-функция: вернуть данные или бросить ошибку.', 'fetcher — загрузчик'], ['Статусы', 'isPending, isError, isFetching уже готовы.', 'status flags — флаги статуса']],
        notes: 'Связь с React #5: три состояния загрузки теперь даёт библиотека.' },
      { self: 'Пройдите по шагам, как живёт кэш: первый запрос, второй компонент с тем же ключом, данные устарели, фоновый запрос, смена категории.\n\nГлавное: ключ это адрес в кэше. Свежие данные берутся из кэша без запроса.', type: 'cache', tag: 'кэш', section: 'useQuery', title: 'Как живёт <em>кэш</em>', lead: 'Нажимайте «Следующий шаг»: ключи, свежесть и фоновые запросы.', minutes: 3, steps: Q.length, notes: 'Главное: ключ = адрес. Свежие — из кэша. Несвежие — из кэша + запрос в фоне.' },
      { self: 'Попробуйте сами: список пользователей по выбранной команде.', type: 'try', tag: 'пропуски', section: 'useQuery',
        title: 'Напишите <em>useQuery</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// пользователи команды team:\n//   ключ: "users" и команда\n//   загрузка: fetchUsers(team)\n//   новая команда: новый запрос']],
        file: 'Users.tsx', task: 'Что вписать вместо каждого ___?',
        how: 'const users = useQuery({\n  queryKey: ["users", ___],\n  queryFn: () => fetchUsers(___),\n});\nif (users.___) return <p>Загрузка…</p>;',
        answer: 'const users = useQuery({\n  queryKey: ["users", team],\n  queryFn: () => fetchUsers(team),\n});\nif (users.isPending) return <p>Загрузка…</p>;',
        lines: [['["users", team]', 'команда в ключе: новая команда, новый адрес в кэше.'], ['fetchUsers(team)', 'загрузка по той же команде.'], ['isPending', 'первая загрузка.']],
        notes: 'Доп. вопрос: «а если team не положить в ключ?» Сменили команду, а список прежний из кэша.' },
      { self: 'Проверьте себя до объяснения: профиль грузится по id выбранного пользователя, а пока никого не выбрали, id равен null. Что будет?', type: 'quiz',
        vote: true, tag: 'как думаете', section: 'Ещё', title: 'id <em>ещё нет</em>', lead: 'Пользователя пока не выбрали.', minutes: 2,
        code: 'useQuery({\n  queryKey: ["user", id],   // id = null\n  queryFn: () => fetchUser(id),\n});', question: 'Что будет, пока id равен null?',
        choices: ['Уйдёт запрос /users/null', 'Ничего', 'Ошибка TypeScript', 'React подождёт сам'], correct: 0,
        explain: 'useQuery запускает запрос сразу. Чтобы ждать id, есть enabled: false, и запроса не будет.', notes: 'Голосование до объяснения.' },
      { self: 'enabled: false значит «пока не грузить». Так делают зависимый запрос: профиль ждёт, пока выберут пользователя.\n\nselect меняет вид данных для компонента: сортировка, фильтр, часть полей. Кэш при этом не меняется.\n\nprefetchQuery грузит заранее, например при наведении на карточку: по клику страница откроется мгновенно.',
        id: 'more', focus: [[1, 6], [7, 8], [11, 14]], type: 'theory', tag: 'тема 3 из 4', section: 'Ещё', title: 'enabled, select, <em>prefetch</em>',
        lead: 'Ждать, менять вид, грузить заранее.', minutes: 3, file: 'Users.tsx',
        code: '// зависимый: ждём, пока выберут пользователя\nuseQuery({\n  queryKey: ["user", id],\n  queryFn: () => fetchUser(id!),\n  enabled: id !== null,\n});\n// select: вид данных, кэш не меняется\nselect: (d) => [...d].sort((a, b) => a.price - b.price),\n// старый список, пока грузится новый\nplaceholderData: keepPreviousData,\n// загрузить заранее: при наведении\nqueryClient.prefetchQuery({\n  queryKey: ["details", id], queryFn: …,\n});',
        items: [['enabled', 'false: не грузить. Для зависимых запросов.', 'dependent query — зависимый запрос'], ['select', 'Сортировка, фильтр, часть данных без запроса.', 'derived — вычисляемое'], ['prefetch', 'Наведение: запрос. Клик: мгновенно.', 'prefetching — загрузка заранее']],
        notes: 'keepPreviousData: при смене страницы списка старый список виден, пока грузится новый, экран не мигает.' },
      { self: 'Проверьте себя: нужно показать меню, отсортированное по цене, не меняя данные в кэше. Что использовать?', type: 'quiz', vote: true,
        tag: 'проверка', section: 'Ещё', title: 'Сортировка <em>без запроса</em>', lead: 'Меню по цене.', minutes: 2,
        question: 'Что использовать для сортировки?', choices: ['select', 'enabled', 'staleTime', 'prefetchQuery'], correct: 0,
        explain: 'select меняет то, что получит компонент. Кэш и запрос те же, другим компонентам меню придёт как было.', notes: 'Голосование.' },
      { self: 'Проверьте себя до объяснения: staleTime по умолчанию 0. Вы ушли в другую вкладку и вернулись. Что будет со списком?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Настройки', title: 'Вернулись <em>во вкладку</em>', lead: 'staleTime по умолчанию 0.', minutes: 2,
        question: 'Что будет со списком, когда вы вернулись во вкладку?',
        choices: ['Список из кэша сразу и запрос в фоне', 'Пустой экран и загрузка', 'Ничего', 'Ошибка'], correct: 0,
        explain: 'С staleTime 0 данные сразу считаются несвежими. Возврат во вкладку запускает фоновый запрос, а пока виден список из кэша.',
        notes: 'Голосование до объяснения.' },
      { self: 'staleTime: сколько данные считаются свежими и берутся из кэша без запроса. Списку товаров хватит минуты, курсу валют нужен 0.\n\ngcTime: сколько хранить данные, которые сейчас никто не показывает.\n\nretry: сколько раз повторить запрос при ошибке. Настройки задают для всех запросов в QueryClient.',
        id: 'settings', focus: [[4, 4], [5, 5], [6, 6]], type: 'theory', tag: 'тема 4 из 4', section: 'Настройки', title: 'staleTime, gcTime, <em>retry</em>',
        lead: 'Свежесть, хранение, повторы.', minutes: 2, file: 'main.tsx',
        code: 'new QueryClient({\n  defaultOptions: {\n    queries: {\n      staleTime: 0,   // сразу несвежие\n      gcTime: 5 * 60_000,   // без зрителей: 5 минут\n      retry: 3,   // ошибка: ещё 3 попытки\n      refetchOnWindowFocus: true,   // вернулись: обновить\n    },\n  },\n});\n\n// React Query Devtools: панель кэша на странице\n// npm i @tanstack/react-query-devtools',
        items: [['staleTime', 'Сколько свежие. Списки минута, курс валют 0.', 'freshness — свежесть'], ['gcTime', 'Сколько хранить без зрителей.', 'garbage collection — уборка'], ['retry', 'Повторы при ошибке. В учебных проектах false.', 'retries — повторы']],
        notes: 'Покажите Devtools: ключи, свежие и несвежие данные, фоновые запросы.' },
      { self: 'Проверьте себя: список стран почти никогда не меняется. Какой staleTime ему подойдёт?', type: 'quiz', vote: true, tag: 'проверка',
        section: 'Настройки', title: 'Свежесть <em>стран</em>', lead: 'Список стран меняется редко.', minutes: 2, question: 'Какой staleTime для списка стран?',
        choices: ['Большой, например час', '0', 'Как у курса валют', 'Он не нужен: поставить retry'], correct: 0,
        explain: 'Чем реже меняются данные, тем дольше они свежие. Список стран можно не перезапрашивать час и больше.', notes: 'Голосование.' },
      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Смотрим ключи и запросы в Devtools.', minutes: 3,
        notes: 'Каждый раз спрашивайте: «какой ключ? данные свежие или нет?»' },
      { type: 'type', tag: 'на время', section: 'Практика', title: 'Печатаем <em>код</em>', lead: 'Код из тем урока: наберите его сами и сравните с прошлым разом.', minutes: 5, self: "Нажмите на код и печатайте прямо по нему, пока идёт время. Ещё не набранное — бледное, набранное верно — ярким цветом, ошибка — красным. Раскладка — английская. Отступы в начале строк можно не ставить. Результат — знаков в минуту: в следующий раз сравните с собой.", notes: 'Выберите время на код (− и +) и нажмите «Старт» — у всех пойдёт время; самим печатать не нужно. Под кодом видно, кто сколько набрал. «Закончить» — остановить раньше, «Следующий код» — дальше. Цель — привычка печатать код быстро, а не соревнование: результат каждый видит только свой.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm run dev. В конце npm run check: 0 ошибок.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>меню на React Query</em>',
        lead: 'useQuery, ключ с категорией, staleTime, refetch, ошибка, select.', minutes: 35, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока. Дальше самостоятельная работа и домашнее задание.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное. Потом тест урока.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: пользователи. Список, зависимый запрос профиля и кэш по ключу.\n\nПосле каждого шага смотрите ключи в Devtools. В конце npm run check: 0 ошибок.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>пользователи</em>',
        lead: 'Список, зависимый запрос, кэш по ключу.', minutes: 15, notes: 'Для тех, кто сделал практику урока раньше. Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'Список не меняется', problem: 'Переключаем категорию, а список меню не меняется.', ask: 'Что должно входить в queryKey?', bad: 'useQuery({\n  queryKey: ["menu"],\n  queryFn: () => fetchMenu(category),\n});', good: 'useQuery({\n  queryKey: ["menu", category],\n  queryFn: () => fetchMenu(category),\n});', why: 'Ключ — адрес в кэше. Без category все категории в одной ячейке.' },
      { title: 'Нет QueryClientProvider', problem: 'Хотели загрузить данные через useQuery, а получили «No QueryClient set».', ask: 'Чего не хватает выше по дереву?', bad: 'createRoot(root).render(<App />);\n// No QueryClient set', good: '<QueryClientProvider client={queryClient}>\n  <App />\n</QueryClientProvider>', why: 'useQuery ищет кэш в провайдере выше.' },
      { title: '404 — «успех»', problem: 'Файла нет — а React Query считает запрос успешным и падает дальше.', ask: 'Как сообщить React Query об ошибке?', bad: 'queryFn: async () => {\n  const r = await fetch(url);\n  return r.json();\n}', good: 'if (!r.ok) throw new Error("HTTP " + r.status);\nreturn r.json();', why: 'React Query узнаёт об ошибке только если queryFn её бросил.' },
      { title: 'Запрос с undefined', problem: 'Хотели загрузить пользователя, а запрос ушёл на /users/null.json.', ask: 'Как не запускать запрос раньше времени?', bad: 'useQuery({\n  queryKey: ["user", id],\n  queryFn: () => fetchUser(id!),\n});   // id ещё null', good: 'useQuery({ …, enabled: id !== null });', why: 'Без enabled запрос уйдёт сразу — /users/null.json.' },
      { title: 'Копия в useState', problem: 'Данные лежат и в кэше, и в useState — и копия устаревает.', ask: 'Зачем вторая копия?', bad: 'const [items, setItems] = useState([]);\nuseEffect(() => { if (menu.data) setItems(menu.data); }, [menu.data]);', good: 'const items = menu.data ?? [];', why: 'Данные уже в кэше. Копия устаревает и путает.' },
      { title: 'Ошибка через 7 секунд', problem: 'Файла нет, а «Загрузка…» висит секунд семь, прежде чем показать ошибку.', ask: 'Что React Query делает до ошибки?', bad: '// 404 — а «Загрузка…» висит долго', good: 'new QueryClient({ defaultOptions:\n  { queries: { retry: false } } });', why: 'По умолчанию 3 повтора с паузами. Для отладки — retry: false.' },
    ],

    practice: {
      joint: {
        title: 'Меню на React Query', files: 'src/App.tsx',
        tasks: [
          ['Запрос', 'api.ts', 'функция'],
          ['useQuery', 'key + fn', 'НОВОЕ'],
          ['Статусы', 'isPending · isError', 'готовы'],
          ['Ключ', '["menu", category]', 'кэш'],
          ['staleTime', '60 секунд', 'НОВОЕ'],
          ['Обновить', 'refetch · isFetching', 'фон'],
          ['Ошибка', '404', 'isError'],
          ['select', 'дешевле 260', 'без запроса'],
        ],
      },
      solo: {
        title: 'Пользователи', files: 'src/App.tsx',
        tasks: [
          ['Запросы', 'api.ts', 'функции'],
          ['Список', 'useQuery', 'staleTime'],
          ['Поиск', 'локально', 'без запроса'],
          ['Зависимый', 'enabled', 'НОВОЕ'],
          ['Карточка', 'details', 'показ'],
          ['Ошибка', '404', 'isError'],
          ['Кэш', 'по ключу', 'проверка'],
          ['Сколько', 'getQueryCache', 'клиент'],
        ],
      },
    },

    glossary: [
      ['Серверное состояние', 'server state', '«сервер стейт»', 'useQuery'],
      ['Запрос', 'query', '«квери»', 'useQuery({…})'],
      ['Ключ запроса', 'query key', '«квери кей»', '["menu", cat]'],
      ['Функция запроса', 'query function', '«квери фн»', 'queryFn'],
      ['Клиент запросов', 'QueryClient', '«квери клиент»', 'кэш всех запросов'],
      ['Свежесть', 'staleTime', '«стейл тайм»', 'когда перезапросить'],
      ['Время хранения', 'gcTime', '«джи-си тайм»', 'когда забыть'],
      ['Устаревшие данные', 'stale', '«стейл»', 'показать + обновить'],
      ['Попадание в кэш', 'cache hit', '«кэш хит»', 'без запроса'],
      ['Зависимый запрос', 'dependent query', '«зависимый»', 'enabled'],
      ['Предзагрузка', 'prefetch', '«префетч»', 'при наведении'],
      ['Повторы', 'retry', '«ретрай»', 'retry: 3'],
      ['Дедупликация', 'deduplication', '«дедуп»', 'один запрос на ключ'],
      ['Фоновое обновление', 'background refetch', '«бэкграунд»', 'isFetching'],
    ],

    summary: [
      ['Подключить', 'setup', ['`new QueryClient()`.', '`<QueryClientProvider client={…}>`.', 'retry: false — для учёбы.']],
      ['Запрос', 'useQuery', ['`useQuery({ queryKey, queryFn })`.', 'queryFn бросает ошибку при !r.ok.', 'Всё, от чего зависят данные, — в ключ.']],
      ['Статусы', 'flags', ['`isPending` — первая загрузка.', '`isFetching` — любой запрос.', '`isError`, `error.message`, `data`.']],
      ['Кэш', 'cache', ['Свежие (staleTime) — без запроса.', 'Несвежие — кэш + фон.', 'Без зрителей — удалить (gcTime).']],
      ['Возможности', 'more', ['`enabled` — зависимые запросы.', '`select` — вид данных.', '`placeholderData`, `prefetchQuery`.']],
      ['Порядок', 'structure', ['Запросы — в api.ts.', 'Свои хуки — useProducts(cat).', 'Компоненты зовут хуки.']],
    ],
    exceptions: [
      'Параметр не в queryKey — все варианты делят один кэш.',
      'queryFn без проверки r.ok не даст isError.',
      'Без enabled зависимый запрос уйдёт с null.',
      'Не копируйте data в useState — читайте из запроса.',
      'isPending ≠ isFetching: фоновое обновление не показывает «Загрузка…».',
      'staleTime 0 по умолчанию — повторные запросы при каждом показе.',
      'По умолчанию 3 повтора при ошибке — ошибка видна не сразу.',
      'select не меняет кэш и не делает запрос.',
      'Выключенный запрос тоже заводит запись в кэше.',
      'Нет QueryClientProvider — ошибка «No QueryClient set».',
    ],
  };
})();
