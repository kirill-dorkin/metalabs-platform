/* React #15. TanStack Query: серверное состояние */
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
    track: 'react', n: 15, title: 'TanStack Query: серверное состояние',
    methods: ['useQuery', 'useQueryClient', 'useIsFetching', 'prefetchQuery', 'refetch', 'keepPreviousData', 'fetch', 'useState'],
    materials: {
      joint: { title: 'Вместе: меню на React Query', files: ['src/App.tsx', 'src/main.tsx', 'public/coffee.json', 'package.json'] },
      solo: { title: 'Самостоятельно: пользователи на React Query', files: ['src/App.tsx', 'src/main.tsx', 'public/users.json', 'package.json'] },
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
      h1: 'Данные с сервера<br><span>с кэшем</span>',
      sub: 'Загрузка, ошибки, кэш, повторы и фоновое обновление — одной строкой useQuery. Без своих useEffect и статусов.',
      pills: ['useQuery', 'queryKey', 'staleTime', 'isPending', 'enabled', 'prefetch'],
      console: [['menu.isPending', 'false', 'boolean'], ['menu.data', '[3 шт.]', 'element'], ['queryKey', '["menu","tea"]', 'string'], ['запросов', '0 — из кэша', 'number']],
      input: 'useQuery({ queryKey, queryFn })',
      caption: 'react-query',
    },
    end: {
      h1: 'Ключ → кэш →<br><em>свежие данные.</em>',
      p: 'useQuery берёт данные по ключу из кэша или вызывает queryFn. staleTime решает, когда перезапросить, gcTime — когда забыть. Параметры — в ключе, зависимые запросы — через enabled, а свои хуки прячут детали.',
      tags: ['useQuery({ queryKey, queryFn })', 'staleTime: 60_000', 'enabled: id !== null', 'placeholderData', 'prefetchQuery'],
      next: 'мутации — добавлять и удалять на сервере и обновлять кэш.',
    },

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

    guess: {
      main: {
        prompt: 'что будет?', cols: 4,
        items: [['queryKey: ["menu"] для всех категорий', '✗ один кэш на всё', 'error'], ['вернулись к свежему ключу', 'из кэша, без запроса', 'boolean'], ['staleTime: 0 и возврат', 'кэш + запрос в фоне', 'element'], ['enabled: false', 'запроса нет', 'boolean'],
          ['queryFn бросил ошибку', 'isError, error.message', 'error'], ['два компонента — один ключ', 'один запрос на двоих', 'boolean'], ['select', 'меняет вид, не кэш', 'element'], ['useEffect + fetch рядом с useQuery', 'лишнее', 'string']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 1, notes: 'React #15. В React #5, #13, #14 мы руками писали статусы, кэш, повторы. Сегодня — библиотека, которая делает это за нас. План: 5 — разминка, 30 — теория и кэш, 35 — вместе, 15 — сами, 5 — итог.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>useFetch</em>', lead: 'React #14.', minutes: 2,
        code: 'function Menu() {\n  const menu = useFetch("/menu.json");\n  …\n}\nfunction Badge() {\n  const menu = useFetch("/menu.json");\n  …\n}\n// оба на экране', question: 'Сколько будет запросов?', choices: ['0', '1', '2', 'бесконечно'], correct: 2,
        explain: 'У каждого вызова своё состояние — и свой запрос. С React Query два компонента с одним ключом делят ОДИН запрос и один кэш.', notes: 'Вот проблема, которую решает React Query: общий кэш серверных данных.' },
      { type: 'theory', tag: 'зачем', section: 'Серверное состояние', title: 'Сервер — <em>другое</em> состояние', lead: 'Данные с сервера не наши: они устаревают, их меняют другие люди.', minutes: 4,
        code: '// клиентское состояние — наше, всегда актуально\nconst [open, setOpen] = useState(false);       // модалка\nconst theme = useAppSelector((s) => s.theme);  // тема\n\n// серверное — копия чужих данных\n//   • может устареть\n//   • нужно грузить, ждать, повторять при ошибке\n//   • одни данные нужны многим компонентам\nconst menu = useQuery({\n  queryKey: ["menu", category],\n  queryFn: () => fetchMenu(category),\n});',
        items: [['Клиентское', 'Формы, модалки, тема — useState, контекст, Redux.', 'client state'], ['Серверное', 'Списки, профили, заказы — React Query.', 'server state'], ['Что даёт', 'Кэш, повторы, фон, дедупликация, статусы.', 'data fetching']],
        notes: 'Redux + thunk тоже умеет, но кэш и свежесть пришлось бы писать самим (React #13).' },
      { type: 'theory', tag: 'useQuery', section: 'useQuery', title: 'Анатомия <em>useQuery</em>', lead: 'Ключ, функция и настройки. Всё остальное — в ответе.', minutes: 5,
        code: '// main.tsx — один раз\nconst queryClient = new QueryClient();\n<QueryClientProvider client={queryClient}><App /></QueryClientProvider>\n\n// компонент\nconst menu = useQuery({\n  queryKey: ["menu", category],   // адрес в кэше\n  queryFn: () => fetchMenu(category),\n  staleTime: 60_000,              // минуту — свежие\n});\n\nmenu.isPending;   // первая загрузка\nmenu.isFetching;  // любой запрос, и фоновый\nmenu.isError;  menu.error;  menu.data;  menu.refetch();',
        items: [['queryKey', 'Массив. Всё, от чего зависят данные, — внутрь.', 'cache key'], ['queryFn', 'Обычная async-функция: вернуть данные или бросить ошибку.', 'fetcher'], ['Статусы', 'isPending, isError, isFetching — уже готовы.', 'status flags']],
        notes: 'queryFn должна бросать ошибку — проверка r.ok, как всегда.' },
      { type: 'cache', tag: 'кэш', section: 'Кэш', title: 'Как живёт <em>кэш</em>', lead: 'Нажимайте «Следующий шаг»: ключи, свежесть и фоновые запросы.', minutes: 6, steps: Q.length, notes: 'Главное: ключ = адрес. Свежие — из кэша. Несвежие — из кэша + запрос в фоне.' },
      { type: 'theory', tag: 'ещё', section: 'Возможности', title: 'enabled, select, <em>prefetch</em>', lead: 'Зависимые запросы, выборка и предзагрузка.', minutes: 5,
        code: '// зависимый: ждём, пока выберут пользователя\nuseQuery({\n  queryKey: ["user", id],\n  queryFn: () => fetchUser(id!),\n  enabled: id !== null,\n});\n\n// select — вид данных, кэш не меняется\nselect: (d) => [...d].sort((a, b) => a.price - b.price),\n\n// старый список, пока грузится новый\nplaceholderData: keepPreviousData,\n\n// загрузить заранее — при наведении\nqueryClient.prefetchQuery({ queryKey: ["details", id], queryFn: … });',
        items: [['enabled', 'false — не грузить. Для зависимых запросов.', 'dependent query'], ['select', 'Фильтр, сортировка, часть данных — без запроса.', 'derived'], ['prefetch', 'Наведение → запрос. Клик → мгновенно.', 'prefetching']],
        notes: 'Свои хуки (React #14): useProducts(cat) прячет ключи и функции — так в больших проектах.' },
      { type: 'theory', tag: 'настройки', section: 'Возможности', title: 'staleTime, gcTime, <em>retry</em>', lead: 'Три числа, которые решают, когда грузить, хранить и повторять.', minutes: 3,
        code: 'new QueryClient({\n  defaultOptions: {\n    queries: {\n      staleTime: 0,          // сразу «несвежие» (по умолчанию)\n      gcTime: 5 * 60_000,    // без зрителей — удалить через 5 минут\n      retry: 3,              // ошибка — ещё 3 попытки\n      refetchOnWindowFocus: true,   // вернулись во вкладку — обновить\n    },\n  },\n});\n\n// React Query Devtools — панель кэша прямо на странице\n// npm i @tanstack/react-query-devtools',
        items: [['staleTime', 'Сколько данные свежие. Списки — минута, курс валют — 0.', 'freshness'], ['gcTime', 'Сколько хранить без зрителей.', 'garbage collection'], ['retry', 'Повторы при ошибке. В учебных проектах — false.', 'retries']],
        notes: 'Покажите refetchOnWindowFocus: переключитесь на другую вкладку и обратно — в Network новый запрос.' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Что <em>будет</em>?', lead: 'Ученик отвечает — кликните по карточке.', minutes: 4, notes: 'Главные: ключ без параметра, staleTime 0, два компонента — один запрос.' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Ошибки с React Query.', minutes: 4, notes: 'Логи в queryFn — лучший способ увидеть, когда идёт запрос.' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>меню на React Query</em>', lead: 'useQuery, ключ с категорией, staleTime, refetch, ошибка, select.', minutes: 35, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>пользователи</em>', lead: 'Список, зависимый запрос, кэш по ключу.', minutes: 15, notes: 'Спрашивайте: «будет ли сейчас запрос?» — и проверяйте по логу.' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: каталог на React Query.' },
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
