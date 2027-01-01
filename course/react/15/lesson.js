/* React #15. TanStack Query: серверное состояние
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0.
   23.12 (Кирилл: «чтобы темы понятно разбирались даже для новичка»; «особенно на этапе объяснения с картинкой»): пять тем
   вместо четырёх, каждая на настоящем коде практики и домашнего задания: useQuery вместо useEffect, загрузка и ошибка,
   staleTime и isFetching, enabled, свой хук с select. «Без кода» без кода на рисунке: кухня, фото меню, цены поменялись,
   новое фото. Поведение библиотеки на слайдах (один запрос на ключ, фоновый запрос, isPending у выключенного запроса,
   select не меняет кэш, prefetch и staleTime, 3 повтора за 7 секунд) проверено на @tanstack/react-query 5.59 в jsdom.
   Задания практики прежние.
   01.01.2027 проект урока «Приставка «Тулпар-8»» вместо набора кода, домашнее по ступени 3 (docs/PRACTICE.md). */
(() => {
  const CODE = 'const menu = useQuery({\n  queryKey: ["menu", category],\n  queryFn: () => fetchMenu(category),\n  staleTime: 60_000,\n});\n\nif (menu.isPending) return <p>Загрузка…</p>;\nif (menu.isError) return <p>Ошибка: {menu.error.message}</p>;\nreturn (\n  <ul>\n    {menu.data.map((d) => <li key={d.id}>{d.title}</li>)}\n  </ul>\n);';
  // rows: [ключ, статус, данные, свежесть, активен]; fresh / stale / fetch / error / gone
  const Q = [
    { line: [1, 2, 3], rows: [['["menu","coffee"]', 'pending', '—', 'fetch', true]], net: ['GET /coffee.json …'], ui: 'load', tab: 'Кофе',
      say: 'Компонент показался. По ключу ["menu","coffee"] в кэше пусто, поэтому React Query сам вызвал queryFn. isPending = true.', term: 'cache miss — в кэше пусто' },
    { line: [4, 9, 10, 11], rows: [['["menu","coffee"]', 'success', '3 шт.', 'fresh', true]], net: ['GET /coffee.json · 200'], ui: 'coffee', tab: 'Кофе',
      say: 'Ответ пришёл и лёг в кэш. staleTime 60 секунд: минуту данные свежие, и повторно их не грузят.', term: 'fresh — свежие' },
    { line: [2], rows: [['["menu","coffee"]', 'success', '3 шт.', 'fresh', false], ['["menu","tea"]', 'pending', '—', 'fetch', true]], net: ['GET /tea.json …'], ui: 'load', tab: 'Чай', click: true,
      say: 'Категория входит в ключ. Новый ключ ["menu","tea"]: новая запись и новый запрос. Кофе остался в кэше, его просто сейчас не показывают.', term: 'queryKey — ключ запроса' },
    { line: [9, 10, 11], rows: [['["menu","coffee"]', 'success', '3 шт.', 'fresh', true], ['["menu","tea"]', 'success', '2 шт.', 'fresh', false]], net: ['запросов нет'], ui: 'coffee', tab: 'Кофе', click: true,
      say: 'Вернулись к кофе через 10 секунд. Данные свежие, поэтому список виден сразу из кэша, запроса нет.', term: 'cache hit — нашли в кэше' },
    { line: [4], rows: [['["menu","coffee"]', 'success', '3 шт.', 'stale', true], ['["menu","tea"]', 'success', '2 шт.', 'stale', false]], net: ['GET /coffee.json … (в фоне)'], ui: 'coffee', tab: 'Кофе', bg: true,
      say: 'Прошла минута, вы ушли в другую вкладку и вернулись. Данные несвежие: список виден из кэша, а запрос идёт в фоне. isFetching = true, isPending = false.', term: 'stale — несвежие' },
    { line: [8], rows: [['["menu","coffee"]', 'success', '3 шт.', 'fresh', false], ['["menu","tea"]', 'success', '2 шт.', 'stale', false], ['["menu","dessert"]', 'error', 'HTTP 404', 'error', true]], net: ['GET /dessert.json · 404'], ui: 'error', tab: 'Десерты', click: true,
      say: 'Десертов на сервере нет: queryFn бросила ошибку, isError = true, текст в error.message. В практике стоит retry: false, поэтому ошибка видна сразу.', term: 'retry — повтор запроса' },
    { line: [1], rows: [['["menu","coffee"]', 'success', '3 шт.', 'gone', false], ['["menu","tea"]', 'success', '2 шт.', 'gone', false], ['["menu","dessert"]', 'error', 'HTTP 404', 'error', true]], net: ['через 5 минут без зрителей'], ui: 'error', tab: 'Десерты',
      say: 'Кофе и чай никто не показывает уже 5 минут. Такая запись хранится gcTime (по умолчанию 5 минут) и удаляется, поэтому кэш не растёт бесконечно.', term: 'gcTime — сколько хранить' },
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

Страница каталога: категории, товары и подробности товара приходят с сервера через TanStack Query. Товары не мигают при переходе между категориями, сортируются без нового запроса, ошибку можно повторить, а выбранная категория остаётся после F5.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm run dev, потом откройте адрес из терминала.
4. ТЗ в src/App.tsx, компоненты пишите там же, под строкой «ВАШ КОД». Функции загрузки в src/api.ts, хуки запросов в src/hooks/useCatalog.ts. Готового кода в шагах нет: вы пишете сами по описанию.
5. Проверка типов: npm run check, должно быть 0 ошибок.

Что нужно сделать (8 шагов):
• шаг 1: страница и первая функция загрузки;
• шаг 2: хук useCategories и кнопки категорий;
• шаг 3: товары выбранной категории, без выбора запроса нет;
• шаг 4: «Загрузка…» в первый раз, потом прежний список вместо мигания;
• шаг 5: ошибка и кнопка «Повторить»;
• шаг 6: сначала дешёвые, без нового запроса;
• шаг 7: подробности товара;
• шаг 8: категория остаётся после F5, свой хук из React #14.
Бонус по желанию: подробности грузятся заранее, при наведении, и счётчик запросов.

В конце App.tsx письменно ответьте на 3 вопроса.
Если что-то забыли, откройте презентацию урока или шпаргалку SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Загрузить данные через useQuery', 'usequery', '`queryKey` это адрес ответа в кэше, `queryFn` его загружает'],
        ['Показать загрузку и ошибку запроса', 'status', 'При `!res.ok` бросаем ошибку, `isPending` и `isError` готовы'],
        ['Задать, сколько данные считаются свежими', 'fresh', '`staleTime`: пока данные свежие, они берутся из кэша без запроса'],
        ['Отложить запрос, пока ничего не выбрано', 'enabled', '`enabled: id !== null`: без выбора запрос не уходит'],
        ['Вынести запрос в свой хук', 'hook', 'Хук `useMenu` держит запрос в одном месте, `select` меняет вид'],
      ],
    },
    end: {
      next: 'React #16: мутации, отправка данных на сервер и обновление кэша.',
    },

    // «Без кода» (шаблон движка scene): цены знает кухня, фото меню это копия, цены поменялись, фото пересняли.
    // Тот же путь у данных сервера: запрос, кэш, данные устарели, обновление
    scene: { main: { steps: [
      { art: 'board', screen: true, title: 'КУХНЯ', rows: [['Латте', '250'], ['Раф', '280']], label: 'Цены знает кухня', say: 'Настоящие цены знает только кухня. Сходить и спросить долго: так приложение ждёт ответа сервера.' },
      { art: 'phone', title: 'ФОТО 12:00', rows: [['Латте', '250'], ['Раф', '280']], stamp: 'свежее', label: 'Фото меню', say: 'Гость сфотографировал меню. Теперь цены видны сразу, без похода на кухню. Сохранённая копия ответа называется кэш.' },
      { art: 'board', screen: true, title: 'КУХНЯ 13:00', rows: [['Латте', '280'], ['Раф', '300']], label: 'Цены изменились', say: 'Через час кухня подняла цены. На фото всё ещё 250: копия устарела, а гость об этом не знает.' },
      { art: 'phone', title: 'ФОТО 13:00', rows: [['Латте', '280'], ['Раф', '300']], stamp: 'свежее', label: 'Новое фото', say: 'Поэтому фото считают свежим какое-то время. Потом показывают старое и сразу переснимают. TanStack Query делает так сам.' },
    ], sum: 'Данные сервера в приложении это копия: её хранят в кэше и обновляют.', term: 'server state — серверное состояние' } },

    guess: {
      // угадываем ДО объяснения: у каждой карточки свой вопрос; код не длиннее 4 строк
      usequery: {
        prompt: '?', cols: 2, file: 'Menu.tsx',
        items: [
          ['// Menu.tsx\nuseQuery({ queryKey: ["menu", "coffee"], … });\n// Badge.tsx\nuseQuery({ queryKey: ["menu", "coffee"], … });', '1', 'number', 'Оба на экране. Сколько запросов уйдёт?', 'Ключ одинаковый: второй вызов получает тот же ответ из кэша, нового запроса нет.'],
          ['useQuery({\n  queryKey: ["menu", category],\n  queryFn: () => fetchMenu(category),\n}); // category: "coffee" → "tea"', 'да', 'string', 'Уйдёт новый запрос?', 'Ключ стал `["menu", "tea"]`. По новому ключу в кэше пусто, и React Query грузит заново.'],
          ['// Menu.tsx\nuseQuery({ queryKey: ["menu", "coffee"], … });\n// Badge.tsx\nuseQuery({ queryKey: ["menu", "tea"], … });', '2', 'number', 'Оба на экране. Сколько запросов уйдёт?', 'Ключи разные: у каждого свой адрес в кэше и свой запрос.'],
          ['const menu = useQuery({\n  queryKey: ["menu", category], queryFn: …,\n});', 'нет', 'string', 'Нужен ли ещё useState для списка?', 'Ответ хранит сам useQuery: он лежит в `menu.data`.'],
        ],
      },
      status: {
        prompt: '?', cols: 2, file: 'Menu.tsx',
        items: [
          ['const res = await fetch("/dessert.json");\n// такого файла нет: ответ 404\nconsole.log(res.ok);', 'false', 'boolean', 'Что выведется?', '`fetch` не бросает ошибку на 404. Он вернул ответ, у которого `res.ok` = false.'],
          ['const menu = useQuery({\n  queryKey: ["menu"], queryFn: …,\n});\nconsole.log(menu.data); // первый показ', 'undefined', 'undefined', 'Что выведется при первом показе?', 'Ответ ещё в пути: данных нет, `isPending` = true.'],
          ['queryFn: async () => {\n  throw new Error("HTTP 404");\n},', 'true', 'boolean', 'Чему равен `menu.isError`?', 'queryFn бросила ошибку: React Query ставит `isError` = true, а текст кладёт в `error.message`. Без `retry: false` это случится после 3 повторов.'],
          ['// ответ пришёл, список на экране\nconsole.log(menu.isPending);', 'false', 'boolean', 'Что выведется?', 'Данные есть, поэтому `isPending` = false. Список лежит в `menu.data`.'],
        ],
      },
      fresh: {
        prompt: '?', cols: 2, file: 'Menu.tsx',
        items: [
          ['useQuery({ queryKey: ["menu", category],\n  queryFn: …, staleTime: 60_000 });\n// «Чай», через 10 секунд снова «Кофе»', 'нет', 'string', 'Уйдёт запрос за кофе?', 'Кофе загрузили меньше минуты назад. Данные свежие и берутся из кэша без запроса.'],
          ['useQuery({ queryKey: ["menu", category],\n  queryFn: … }); // staleTime не задан\n// «Чай», через 10 секунд снова «Кофе»', 'кофе сразу и запрос в фоне', 'string', 'Что будет?', 'Без `staleTime` данные сразу несвежие. Кофе виден из кэша, а свежий список грузится в фоне.'],
          ['// staleTime: 60_000, список свежий\nmenu.refetch(); // нажали «Обновить»', 'да', 'string', 'Уйдёт запрос?', '`refetch()` загружает заново всегда, даже свежие данные.'],
          ['// список на экране, запрос идёт в фоне\nconsole.log(menu.isPending, menu.isFetching);', 'false true', 'boolean', 'Что выведется?', 'Данные есть: `isPending` = false. Запрос идёт: `isFetching` = true.'],
        ],
      },
      hook: {
        prompt: '?', cols: 2, file: 'Menu.tsx',
        items: [
          ['// отметили «Дешевле 260»\nselect: (d) =>\n  cheap ? d.filter((x) => x.price < 260) : d', 'нет', 'string', 'Уйдёт новый запрос?', '`select` меняет вид уже загруженных данных. Ключ тот же, запрос не нужен.'],
          ['// в кэше: Латте 250, Раф 280, Капучино 230\nselect: (d) => d.filter((x) => x.price < 260)', '3', 'number', 'Сколько напитков осталось в кэше?', 'Компонент получит 2 напитка, а в кэше остались все 3. `select` кэш не меняет.'],
          ['// Menu.tsx: select сортирует по цене\n// Badge.tsx: тот же ключ, без select', 'как с сервера', 'string', 'В каком порядке напитки в Badge?', '`select` меняет данные только для своего компонента. Badge получает список из кэша как есть.'],
          ['function useMenu(category: string) {\n  return useQuery({ queryKey: ["menu", category],\n    queryFn: … });\n}', 'да', 'string', 'Так можно?', 'Это свой хук: имя с use, внутри другой хук. Как `useToggle` в React #14.'],
        ],
      },
    },

    views: {
      // Кэш запросов: ключи, свежесть, фоновые запросы
      cache(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, Q.length - 1)), t = Q[i];
        const rows = t.rows.map(([key, status, data, fresh, active]) => '<div class="qc-row ' + fresh + (active ? ' active' : '') + '"><code>' + h.esc(key) + '</code><span class="qc-s">' + status + '</span><span>' + h.esc(data) + '</span><b>' + ST[fresh] + '</b><i>' + (active ? '👁 смотрят' : '—') + '</i></div>').join('');
        const tabs = ['Кофе', 'Чай', 'Десерты'].map((x) => '<span class="' + (t.tab === x ? 'on' + (t.click ? ' pressed' : '') : '') + '">' + x + '</span>').join('');
        const ui = t.ui === 'load' ? '<p class="qc-load">Загрузка…</p>' : t.ui === 'error' ? '<p class="qc-err">Ошибка: HTTP 404</p>' : '<ul><li>Латте</li><li>Раф</li><li>Капучино</li></ul>';
        return '<div class="pair qc-pair"><div class="pane left"><div class="pane-heading"><span>Menu.tsx</span><span>ШАГ ' + (i + 1) + ' / ' + Q.length + '</span></div>' + h.codeWindow(CODE, { active: t.line, caption: 'Menu.tsx' }) + h.stepButtons(i, Q.length) + '</div>'
          + '<div class="pane right"><div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>'
          + '<div class="qc-cache"><span class="caps">кэш QueryClient</span><div class="qc-head"><span>ключ</span><span>статус</span><span>данные</span><span>свежесть</span><span>кто смотрит</span></div>' + rows + '</div>'
          + '<div class="qc-grid"><div class="qc-net"><span class="caps">сеть</span>' + t.net.map((x) => '<code>' + h.esc(x) + '</code>').join('') + '</div>'
          + '<div class="qc-ui"><span class="caps">страница' + (t.bg ? ' · isFetching' : '') + '</span><div class="qc-tabs">' + tabs + '</div>' + ui + '</div></div></div></div>';
      },
    },

    slides: [
      { self: 'Тема урока: данные с сервера без ручной загрузки через useEffect. Библиотека TanStack Query (её старое имя React Query) сама грузит данные, хранит их и обновляет.\n\nНа обложке пять умений: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1,
        notes: 'Прочитайте вслух пять пунктов. Связь с React #5 и #14: там загрузку писали сами, через useState и useEffect. Сегодня то же самое делает библиотека, и делает больше: общий кэш, свежесть, повторы.' },
      { self: 'Разминка по уроку React #14: свой хук useFetch делит логику, но не данные. У каждого вызова свой useState и свой эффект, поэтому два компонента с useFetch сделают два одинаковых запроса.\n\nСегодня библиотека, у которой ответ общий на всех.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>useFetch</em>', lead: 'Урок React #14: свой хук загрузки.',
        minutes: 2,
        code: 'function Menu() {\n  const menu = useFetch("/menu.json");\n  …\n}\nfunction Badge() {\n  const menu = useFetch("/menu.json");\n  …\n}\n// оба на экране',
        question: 'Сколько будет запросов?', choices: ['0', '1', '2', 'Бесконечно'], correct: 2,
        explain: 'У каждого вызова хука свой useState и свой эффект: два одинаковых запроса за одним и тем же файлом. Сегодня научимся делать один на двоих.',
        notes: 'Голосование. После ответа спросите: «а если компонентов десять?» Десять одинаковых запросов.' },
      { self: 'Разминка по уроку React #5: эффект с [category] запускается после показа и снова, когда category изменилась.\n\nСегодня ту же работу сделает ключ запроса: ["menu", category].',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>зависимости</em>', lead: 'Урок React #5: массив зависимостей.',
        minutes: 2, code: 'useEffect(() => {\n  fetchMenu(category).then(setItems);\n}, [category]);', question: 'Когда запустится эффект?',
        choices: ['После показа и при смене category', 'Один раз', 'При каждой отрисовке', 'Никогда'], correct: 0,
        explain: 'Массив зависимостей говорит, когда повторить загрузку. В TanStack Query это делает ключ запроса: поменялся ключ, пошёл новый запрос.', notes: 'Голосование. Запомните ответ: на теме 1 этот же код перепишем через useQuery.' },
      { self: 'Данные с сервера похожи на фото меню в телефоне. Настоящие цены знает кухня, а фото это копия: смотреть быстро, но она может устареть.\n\nTanStack Query хранит такую копию ответа сервера в кэше (сохранённые ответы), показывает её сразу и сам обновляет, когда она устарела.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Серверное состояние: <em>устаревающая копия</em>',
        lead: 'Как фото меню в телефоне.', minutes: 2, notes: 'Без кода. На третьем шаге спросите: «можно ли верить фото, которому час?» Нет: нужно переснять. Свои данные (открыто ли окно, текст в поиске) так не устаревают: их знает только наше приложение. Для них по-прежнему useState и Redux.' },

      // Тема 1. useQuery вместо useEffect
      { self: 'Новое: функция useQuery из TanStack Query. Ей дают ключ (queryKey) и функцию загрузки (queryFn).\n\nЗапись ещё не объясняли: подумайте, сколько будет запросов, и только потом откройте карточку.',
        type: 'guess', demo: 'usequery', tag: 'как думаете', section: 'useQuery', title: 'Сколько <em>запросов</em>?',
        lead: 'useQuery({ queryKey, queryFn }) загружает данные.', minutes: 2,
        notes: 'Сравните с первой разминкой: там useFetch сделал два запроса. Здесь ключ одинаковый, и запрос один.' },
      { self: 'Раньше загрузку писали сами: useState для списка и useEffect, который грузит данные при смене category.\n\nТеперь то же делает useQuery. queryKey это адрес ответа в кэше: всё, от чего зависят данные, кладут в массив. queryFn это обычная async-функция, которая загружает данные: та же fetchMenu, что раньше была в эффекте.\n\nОтвет лежит в menu.data. Пока он не пришёл, там undefined. Один ключ в разных компонентах даёт один запрос и общий ответ.\n\nuseQuery не входит в сам React: его импортируют из пакета "@tanstack/react-query". Оттуда же все функции библиотеки из этого урока.\n\nuseQuery работает внутри QueryClientProvider: в практике он уже стоит в main.tsx.',
        id: 'usequery', focus: [[1, 5], [10, 10], [11, 11]], type: 'theory', tag: 'тема 1 из 5', section: 'useQuery', title: 'useQuery <em>вместо useEffect</em>',
        lead: 'Раньше писали сами.', minutes: 3, file: 'Menu.tsx',
        code: '// раньше (React #5): своё состояние и эффект\nconst [items, setItems] = useState<Drink[]>([]);\nuseEffect(() => {\n  fetchMenu(category).then(setItems);\n}, [category]);\n\n// теперь: TanStack Query\nimport { useQuery } from "@tanstack/react-query";\nconst menu = useQuery({\n  queryKey: ["menu", category],\n  queryFn: () => fetchMenu(category),\n});\nmenu.data; // Drink[] или undefined',
        items: [['Раньше', 'Состояние и эффект писали сами.', 'useEffect — загрузка вручную'], ['queryKey', 'Адрес в кэше: всё, от чего зависят данные.', 'query key — ключ запроса'], ['queryFn', 'Загружает данные: та же fetchMenu.', 'query function — функция запроса']],
        notes: 'Покажите по строкам: строки 2–5 знакомы с React #5. Строка 8: useQuery импортируем из библиотеки, в файле эта строка стоит в самом верху. Строка 10: [category] переехал из массива зависимостей в ключ. Строка 11: fetchMenu та же. Спросите: «где здесь useState и useEffect?» Их нет, состояние внутри useQuery. TanStack Query и React Query это одна библиотека: новое и старое имя.' },
      { self: 'Попробуйте сами: список пользователей выбранной команды. Скажите, что вписать вместо каждого ___, потом откройте решение.', type: 'try', tag: 'пропуски', section: 'useQuery',
        title: 'Напишите <em>useQuery</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// пользователи команды team:\n//   ключ: "users" и команда\n//   загрузка: fetchUsers(team)\n//   новая команда: новый запрос']],
        file: 'Users.tsx', task: 'Что вписать вместо каждого ___?',
        how: 'const users = useQuery({\n  queryKey: ["users", ___],\n  queryFn: () => fetchUsers(___),\n});\nusers.___; // список пользователей',
        answer: 'const users = useQuery({\n  queryKey: ["users", team],\n  queryFn: () => fetchUsers(team),\n});\nusers.data; // список пользователей',
        lines: [['["users", team]', 'команда в ключе: новая команда, новый адрес в кэше.'], ['fetchUsers(team)', 'загрузка по той же команде.'], ['users.data', 'ответ сервера, пока не пришёл, undefined.']],
        notes: 'Доп. вопрос: «а если team не положить в ключ?» Сменили команду, а список прежний: все команды попали по одному адресу в кэше.' },

      // Тема 2. Загрузка и ошибка
      { self: 'Два вопроса про загрузку: что делает fetch, если файла нет, и что лежит в data, пока ответ не пришёл. Подумайте и только потом откройте карточку.',
        type: 'guess', demo: 'status', tag: 'как думаете', section: 'Статусы', title: 'Что <em>выведется</em>?',
        lead: 'fetch и useQuery при первом показе.', minutes: 2,
        notes: 'Первая карточка повторяет JS #23: fetch бросает ошибку, только когда нет сети. На 404 приходит обычный ответ с res.ok = false.' },
      { self: 'useQuery узнаёт об ошибке только одним способом: queryFn бросила её через throw. fetch на ответ 404 ошибку не бросает, поэтому в функции запроса проверяем res.ok сами.\n\nСтатусы уже готовы. isPending: данных ещё нет, показываем «Загрузка…». isError: queryFn бросила ошибку, её текст в error.message.\n\nПосле этих двух проверок TypeScript знает, что menu.data точно есть: map можно звать без проверки на undefined.',
        id: 'status', focus: [[4, 4], [9, 9], [10, 10]], type: 'theory', tag: 'тема 2 из 5', section: 'Статусы', title: 'Загрузка и <em>ошибка</em>',
        lead: 'Ошибку бросаем сами.', minutes: 3, file: 'api.ts, Menu.tsx',
        code: '// api.ts\nexport async function fetchMenu(cat: string): Promise<Drink[]> {\n  const res = await fetch("/" + cat + ".json");\n  if (!res.ok) throw new Error("HTTP " + res.status);\n  return res.json();\n}\n\n// Menu.tsx\nif (menu.isPending) return <p>Загрузка…</p>;\nif (menu.isError) return <p>Ошибка: {menu.error.message}</p>;\nreturn (\n  <ul>{menu.data.map((d) => <li key={d.id}>{d.title}</li>)}</ul>\n);',
        items: [['throw', 'Ошибку при 404 бросаем сами: `fetch` её не бросит.', 'HTTP status — код ответа'], ['isPending', 'Данных ещё нет: «Загрузка…».', 'pending — ожидание'], ['isError', 'queryFn бросила ошибку, текст в `error.message`.', 'error — ошибка запроса']],
        notes: 'Строка 4: без неё ответ 404 с JSON-телом (например { "error": "Нет категории" }) станет «данными», и страница упадёт на map. Если тело пустое, как у Vite в практике, ошибка будет, но с непонятным текстом «Unexpected end of JSON input» вместо «HTTP 404». Строки 9–10: три состояния из React #5 (загрузка, ошибка, данные) теперь даёт библиотека. Спросите: «почему на строке 12 нет проверки data на undefined?» Две проверки выше уже отсекли этот случай.' },
      { self: 'Попробуйте сами: функция загрузки пользователей и показ загрузки и ошибки. Скажите, что вписать вместо каждого ___, потом откройте решение.', type: 'try', tag: 'пропуски', section: 'Статусы',
        title: 'Загрузка и ошибка <em>для команды</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// загрузить пользователей команды\n// ответ 404 должен стать ошибкой\n// пока грузится: «Загрузка…»\n// ошибка: показать её текст']],
        file: 'Users.tsx', task: 'Что вписать вместо каждого ___?',
        how: 'async function fetchUsers(team: string) {\n  const res = await fetch("/users/" + team + ".json");\n  if (!res.___) throw new Error("HTTP " + res.status);\n  return res.json();\n}\nif (users.___) return <p>Загрузка…</p>;\nif (users.___) return <p>Ошибка: {users.error.___}</p>;',
        answer: 'async function fetchUsers(team: string) {\n  const res = await fetch("/users/" + team + ".json");\n  if (!res.ok) throw new Error("HTTP " + res.status);\n  return res.json();\n}\nif (users.isPending) return <p>Загрузка…</p>;\nif (users.isError) return <p>Ошибка: {users.error.message}</p>;',
        lines: [['!res.ok', 'ответ с ошибкой, например 404: бросаем ошибку сами.'], ['isPending', 'данных ещё нет.'], ['isError', 'queryFn бросила ошибку.'], ['error.message', 'текст ошибки: «HTTP 404».']],
        notes: 'Чаще всего забывают строку с res.ok. Спросите: «что будет без неё, если команды нет, а сервер прислал { "error": "Нет команды" }?» isError не включится, а users.data окажется объектом, а не списком.' },

      // Тема 3. Свежесть: staleTime, isFetching, refetch
      { self: 'Новое: настройка staleTime, сколько миллисекунд данные считаются свежими. Подумайте, уйдёт ли запрос в каждом случае, и только потом откройте карточку.',
        type: 'guess', demo: 'fresh', tag: 'как думаете', section: 'Свежесть', title: 'Уйдёт <em>запрос</em>?',
        lead: 'staleTime: сколько данные свежие.', minutes: 2,
        notes: 'Связь с «без кода»: свежее фото показывают и не переснимают, старое показывают и сразу переснимают.' },
      { self: 'staleTime: сколько миллисекунд данные считаются свежими. Пока свежие, их берут из кэша без запроса. По умолчанию 0: данные несвежие сразу, и при каждом новом показе или возврате во вкладку уходит запрос в фоне.\n\nisPending и isFetching это разное. isPending: данных нет совсем. isFetching: идёт любой запрос, даже когда список уже на экране. Поэтому при обновлении в фоне показывают маленькую надпись, а не «Загрузка…» на весь экран. Для общей надписи на всё приложение есть useIsFetching(): сколько запросов идёт сейчас.\n\nrefetch() загружает данные заново по кнопке.',
        id: 'fresh', focus: [[4, 4], [7, 7], [8, 8]], type: 'theory', tag: 'тема 3 из 5', section: 'Свежесть', title: 'staleTime и <em>isFetching</em>',
        lead: 'Свежесть и запрос в фоне.', minutes: 3, file: 'Menu.tsx',
        code: 'const menu = useQuery({\n  queryKey: ["menu", category],\n  queryFn: () => fetchMenu(category),\n  staleTime: 60_000, // минуту данные свежие\n});\n\n<button onClick={() => menu.refetch()}>Обновить</button>\n{menu.isFetching && <span>обновляется…</span>}',
        items: [['staleTime', 'Время свежести в миллисекундах, по умолчанию 0.', 'stale — несвежие'], ['refetch()', 'Загрузка по кнопке.', 'refetch — повторная загрузка'], ['isFetching', 'Идёт запрос, а список уже на экране.', 'background refetch — запрос в фоне']],
        notes: '60_000 это 60 000 миллисекунд, то есть минута: подчёркивание только для чтения, как пробел в числе. Списку товаров хватит минуты, курсу валют нужен 0. useIsFetching() пригодится в бонусе домашнего задания: одна полоска «обновляется…» в шапке, пока идёт хоть один запрос. Следующий слайд покажет всё это по шагам.' },
      { optional: true, self: 'Пройдите по шагам, как живёт кэш: первый запрос, смена категории, возврат из кэша, обновление в фоне, ошибка и уборка.\n\nГлавное: ключ это адрес в кэше. Свежие данные берутся из кэша без запроса, несвежие показываются из кэша, а запрос идёт в фоне.', type: 'cache', tag: 'кэш', section: 'Свежесть', title: 'Как живёт <em>кэш</em>', lead: 'Нажимайте «Следующий шаг»: ключи, свежесть и запросы.', minutes: 3, steps: Q.length, notes: 'На каждом шаге спрашивайте: «какой ключ? данные свежие? уйдёт запрос?» Шаг 6: по умолчанию React Query повторяет запрос 3 раза (через 1, 2 и 4 секунды), в практике main.tsx ставит retry: false.' },
      { self: 'Проверьте себя: список стран почти никогда не меняется. Какой staleTime ему подойдёт?', type: 'quiz', vote: true, tag: 'проверка', section: 'Свежесть',
        title: 'Свежесть <em>стран</em>', lead: 'Список стран меняется редко.', minutes: 1, question: 'Какой staleTime для списка стран?',
        choices: ['Большой, например час', '0', '1 секунда', 'Он не нужен: поставить retry'], correct: 0,
        explain: 'Чем реже меняются данные, тем дольше они свежие. Список стран можно не перезапрашивать час и больше: `staleTime: 60 * 60_000`.', notes: 'Голосование. Доп. вопрос: «а курс валют?» 0, его обновляют при каждом показе.' },

      // Тема 4. enabled: запрос после выбора
      { self: 'Проверьте себя до объяснения: детали грузятся по id выбранного товара, а пока ничего не выбрали, selectedId равен null. Что будет?', type: 'quiz',
        vote: true, tag: 'как думаете', section: 'Выбор', title: 'Товар <em>ещё не выбран</em>', lead: 'selectedId = null.', minutes: 2,
        code: 'useQuery({\n  queryKey: ["details", selectedId], // null\n  queryFn: () => fetchDetails(selectedId!),\n});', question: 'Что будет, пока товар не выбран?',
        choices: ['Уйдёт запрос /details/null.json', 'Ничего: React подождёт сам', 'Ошибка TypeScript', 'Запрос уйдёт только после выбора'], correct: 0,
        explain: 'useQuery запускает запрос сразу при показе. Знак `!` только успокоил TypeScript, а в адрес попал null.', notes: 'Голосование до объяснения. `!` после значения ученики знают с TypeScript #6: «здесь точно не null».' },
      { self: 'enabled: false значит «пока не грузить». Запрос стоит и не уходит, а когда условие стало true, уходит сам. Так делают зависимый запрос: детали ждут, пока выберут товар.\n\nselectedId! («точно не null») здесь честный: без выбора enabled не даст вызвать queryFn.\n\nВыключенный запрос тоже isPending: данных у него нет. Поэтому сначала проверяем, выбран ли товар, а потом isPending. Иначе «Загрузка…» будет висеть без запроса.',
        id: 'enabled', focus: [[6, 6], [5, 5], [9, 10]], type: 'theory', tag: 'тема 4 из 5', section: 'Выбор', title: 'enabled: <em>запрос после выбора</em>',
        lead: 'Без выбора запрос стоит.', minutes: 3, file: 'Details.tsx',
        code: 'const [selectedId, setSelectedId] = useState<number | null>(null);\n\nconst details = useQuery({\n  queryKey: ["details", selectedId],\n  queryFn: () => fetchDetails(selectedId!),\n  enabled: selectedId !== null,\n});\n\nif (selectedId === null) return <p>Выберите товар</p>;\nif (details.isPending) return <p>Загрузка…</p>;',
        items: [['enabled', 'false: запрос стоит. Стало true: уходит сам.', 'dependent query — зависимый запрос'], ['selectedId!', 'Без выбора queryFn не вызовется.', 'non-null assertion — «не null»'], ['Порядок', 'Сначала выбор, потом `isPending`.', 'idle — запрос стоит']],
        notes: 'Спросите: «что покажет страница, если строки 9 и 10 поменять местами?» «Загрузка…» навсегда: выключенный запрос тоже isPending. Это пригодится в домашнем задании: useDetails(id).' },
      { self: 'Попробуйте сами: профиль пользователя грузим, только когда его выбрали. Скажите, что вписать вместо каждого ___, потом откройте решение.', type: 'try', tag: 'пропуски', section: 'Выбор',
        title: 'Профиль <em>после выбора</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// профиль грузим по userId\n// userId = null: никого не выбрали\n// без выбора запроса быть не должно']],
        file: 'Profile.tsx', task: 'Что вписать вместо каждого ___?',
        how: 'const profile = useQuery({\n  queryKey: ["user", ___],\n  queryFn: () => fetchUser(userId!),\n  ___: userId !== null,\n});',
        answer: 'const profile = useQuery({\n  queryKey: ["user", userId],\n  queryFn: () => fetchUser(userId!),\n  enabled: userId !== null,\n});',
        lines: [['["user", userId]', 'id в ключе: у каждого пользователя своя запись в кэше.'], ['enabled: userId !== null', 'никого не выбрали: запрос не уходит.']],
        notes: 'Доп. вопрос: «а если userId забыть в ключе?» Все пользователи попадут по одному адресу в кэше, и при выборе другого покажется прежний профиль.' },

      // Тема 5. Свой хук запроса: select и placeholderData
      { self: 'Новое: настройка select, она меняет вид данных. Подумайте, уйдёт ли запрос и что останется в кэше, и только потом откройте карточку.',
        type: 'guess', demo: 'hook', tag: 'как думаете', section: 'Свой хук', title: 'Что меняет <em>select</em>?',
        lead: 'select получает ответ и возвращает новый вид.', minutes: 2,
        notes: 'Данные из coffee.json практики: Латте 250, Раф 280, Капучино 230. Дешевле 260 два напитка.' },
      { self: 'Один и тот же запрос нужен в нескольких компонентах. Чтобы не копировать ключ и настройки, его выносят в свой хук, как useToggle в React #14: функция с use в начале имени, внутри useQuery.\n\nselect меняет вид данных для компонента: фильтр, сортировка, часть полей. Кэш тот же, нового запроса нет.\n\nplaceholderData: keepPreviousData: пока грузится новая категория, на экране остаётся старый список, и он не мигает «Загрузкой…». keepPreviousData это готовая функция библиотеки: писать её не нужно, её импортируют вместе с useQuery.',
        id: 'hook', focus: [[3, 4], [9, 9], [8, 8]], type: 'theory', tag: 'тема 5 из 5', section: 'Свой хук', title: 'Свой хук <em>запроса</em>',
        lead: 'Один запрос для всех компонентов.', minutes: 3, file: 'useMenu.ts',
        code: '// hooks/useMenu.ts\nimport { keepPreviousData, useQuery } from "@tanstack/react-query";\nexport function useMenu(category: string, cheap: boolean) {\n  return useQuery({\n    queryKey: ["menu", category],\n    queryFn: () => fetchMenu(category),\n    staleTime: 60_000,\n    placeholderData: keepPreviousData,\n    select: (d) => (cheap ? d.filter((x) => x.price < 260) : d),\n  });\n}\n\n// Menu.tsx\nconst menu = useMenu(category, cheap);',
        items: [['Свой хук', 'Функция `useMenu`, внутри useQuery.', 'custom hook — свой хук'], ['select', 'Вид данных для компонента. Кэш тот же.', 'select — выборка'], ['placeholderData', 'Пока грузится новое, виден старый список.', 'placeholder — заглушка']],
        notes: 'keepPreviousData это готовая функция библиотеки, строка 2: её импортируют, а не пишут. Так устроено домашнее задание: useCategories, useProducts, useDetails в src/hooks/useCatalog.ts. Спросите: «если ключ поменять в хуке, сколько компонентов править?» Ни одного.' },
      { self: 'Дополнительно, для бонуса в домашнем задании. Пока человек наводит мышь на товар, данные уже можно грузить: prefetchQuery кладёт ответ в кэш заранее. По клику useQuery с тем же ключом берёт его из кэша.\n\nДоступ к кэшу в компоненте даёт useQueryClient().\n\nУ useQuery деталей должен быть staleTime, например 60_000. Без него данные из prefetch сразу несвежие, и по клику уйдёт второй запрос.',
        id: 'prefetch', focus: [[1, 1], [5, 8], [10, 10]], type: 'theory', tag: 'дополнительно', section: 'Свой хук', title: 'Загрузить <em>заранее</em>',
        lead: 'Запрос при наведении.', minutes: 2, file: 'Products.tsx',
        code: 'const queryClient = useQueryClient();\n\n<button\n  onMouseEnter={() =>\n    queryClient.prefetchQuery({\n      queryKey: ["details", p.id],\n      queryFn: () => fetchDetails(p.id),\n    })\n  }\n  onClick={() => setSelectedId(p.id)}\n>\n  {p.title}\n</button>',
        items: [['useQueryClient', 'Доступ к кэшу из компонента.', 'QueryClient — хранилище кэша'], ['prefetchQuery', 'Грузит в кэш при наведении.', 'prefetch — загрузка заранее'], ['Клик', 'Тот же ключ: ответ из кэша.', 'cache hit — нашли в кэше']],
        notes: 'Слайд для тех, кто будет делать бонус домашнего задания. Покажите на сайте любого магазина: наведение на товар, вкладка Network, запрос ушёл до клика.' },
      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Смотрим ключ, статусы и запросы.', minutes: 3,
        notes: 'Каждый раз спрашивайте: «какой ключ? данные свежие? queryFn бросила ошибку?»' },
      { type: 'type', project: 'Приставка «Тулпар-8»', tag: 'проект урока', section: 'Практика', title: 'Игровая приставка <em>«Тулпар-8»</em>', lead: 'Печатаете код и сразу видите, как он работает.', minutes: 15, self: 'Нажмите «Собрать проект»: код печатают поверх бледного образца, каждый шаг сразу работает. Второй шаг на странице не виден: в нём пишут хук useGame, а вызывают его в третьем. В конце на приставке четыре игры, в них можно играть, а проект скачать.', notes: 'Каждый печатает в своём темпе. На слайде видно, сколько собрал каждый. Ждать всех не нужно: не успели, продолжат дома с того же места. Кто закончил, пусть найдёт в коде два вызова useGame с одним ключом и скажет, почему запрос всё равно один и почему «Обновить» не прерывает игру.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm run dev. В конце npm run check: 0 ошибок.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>меню на React Query</em>',
        lead: 'useQuery, ключ с категорией, staleTime, refetch, ошибка, select.', minutes: 25, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nДальше самостоятельная работа. Домашнее задание ждёт в кабинете.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: пользователи. Список, зависимый запрос профиля и кэш по ключу.\n\nПосле каждого шага смотрите в консоли, какие запросы ушли. В конце npm run check: 0 ошибок.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>пользователи</em>',
        lead: 'Список, зависимый запрос, кэш по ключу.', minutes: 15, notes: 'Для тех, кто сделал практику урока раньше. Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'Список не меняется', problem: 'Переключаем категорию, а список меню прежний.', ask: 'Что должно входить в queryKey?', bad: 'useQuery({\n  queryKey: ["menu"],\n  queryFn: () => fetchMenu(category),\n});', good: 'useQuery({\n  queryKey: ["menu", category],\n  queryFn: () => fetchMenu(category),\n});', why: 'Ключ это адрес в кэше. Без category все категории лежат по одному адресу.' },
      { title: 'Нет QueryClientProvider', problem: 'Хотели загрузить данные через useQuery, а получили ошибку «No QueryClient set».', ask: 'Чего не хватает выше по дереву?', bad: 'createRoot(root).render(<App />);\n// No QueryClient set', good: '<QueryClientProvider client={queryClient}>\n  <App />\n</QueryClientProvider>', why: 'useQuery ищет кэш в провайдере выше по дереву, как useSelector ищет store у Redux.' },
      { title: 'Ответ 404 стал данными', problem: 'Сервер ответил 404 и прислал { "error": "Нет категории" }. isError не включился, а страница упала: menu.data.map is not a function.', ask: 'Как сообщить React Query об ошибке?', bad: 'queryFn: async () => {\n  const res = await fetch(url);\n  return res.json();\n}', good: 'if (!res.ok) throw new Error("HTTP " + res.status);\nreturn res.json();', why: 'React Query узнаёт об ошибке, только если queryFn её бросила. Без проверки res.ok ответ с ошибкой стал данными.' },
      { title: 'Запрос с null', problem: 'Хотели загрузить детали товара, а запрос ушёл на /details/null.json.', ask: 'Как не запускать запрос раньше времени?', bad: 'useQuery({\n  queryKey: ["details", id],\n  queryFn: () => fetchDetails(id!),\n}); // id ещё null', good: 'useQuery({ …, enabled: id !== null });', why: 'Без enabled запрос уходит сразу при показе, с тем id, какой есть.' },
      { title: '«Загрузка…» без конца', problem: 'Товар не выбран, на экране «Загрузка…», а запросов во вкладке Network нет.', ask: 'Что показывает isPending у выключенного запроса?', bad: 'if (details.isPending) return <p>Загрузка…</p>;\nif (id === null) return <p>Выберите товар</p>;', good: 'if (id === null) return <p>Выберите товар</p>;\nif (details.isPending) return <p>Загрузка…</p>;', why: 'Выключенный запрос тоже isPending: данных у него нет. Сначала проверяем выбор.' },
      { title: 'Копия в useState', problem: 'Данные лежат и в кэше, и в useState, и копия перестала обновляться.', ask: 'Зачем вторая копия?', bad: 'const [items, setItems] = useState([]);\nuseEffect(() => { if (menu.data) setItems(menu.data); }, [menu.data]);', good: 'const items = menu.data ?? [];', why: 'Данные уже в кэше. Копия в useState отстаёт от кэша и путает.' },
      { title: 'Ошибка через 7 секунд', problem: 'Файла нет, а «Загрузка…» висит секунд семь, прежде чем показать ошибку.', ask: 'Что React Query делает до ошибки?', bad: '// 404, а «Загрузка…» висит 7 секунд', good: 'new QueryClient({ defaultOptions:\n  { queries: { retry: false } } });', why: 'По умолчанию 3 повтора: через 1, 2 и 4 секунды. Для учёбы retry: false, и ошибка видна сразу.' },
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
      ['Серверное состояние', 'server state', '«сервер стейт»', 'копия данных сервера'],
      ['Запрос', 'query', '«квери»', 'useQuery({…})'],
      ['Ключ запроса', 'query key', '«квери кей»', '["menu", category]'],
      ['Функция запроса', 'query function', '«квери фн»', 'queryFn'],
      ['Клиент запросов', 'QueryClient', '«квери клиент»', 'кэш всех запросов'],
      ['Свежесть', 'staleTime', '«стейл тайм»', 'сколько без запроса'],
      ['Время хранения', 'gcTime', '«джи-си тайм»', 'когда забыть'],
      ['Устаревшие данные', 'stale', '«стейл»', 'показать и обновить'],
      ['Попадание в кэш', 'cache hit', '«кэш хит»', 'без запроса'],
      ['Зависимый запрос', 'dependent query', '«зависимый»', 'enabled'],
      ['Выборка', 'select', '«селект»', 'вид данных без запроса'],
      ['Предзагрузка', 'prefetch', '«префетч»', 'при наведении'],
      ['Повторы', 'retry', '«ретрай»', 'retry: 3'],
      ['Фоновое обновление', 'background refetch', '«бэкграунд»', 'isFetching'],
    ],

    summary: [
      ['useQuery', 'query', ['`useQuery({ queryKey, queryFn })` вместо useState и useEffect.', 'В ключ всё, от чего зависят данные: `["menu", category]`.', 'Один ключ в разных компонентах: один запрос.']],
      ['Загрузка и ошибка', 'status', ['В queryFn: `if (!res.ok) throw new Error(…)`.', '`isPending`: данных нет, «Загрузка…».', '`isError` и `error.message`, после них `data` точно есть.']],
      ['Свежесть', 'staleTime', ['`staleTime: 60_000`: минуту без запроса.', 'Несвежие: из кэша сразу и запрос в фоне.', '`isFetching`: идёт запрос; `refetch()`: загрузить заново.']],
      ['Запрос после выбора', 'enabled', ['`enabled: id !== null`: без выбора запроса нет.', 'id в ключе: `["details", id]`.', 'Выключенный запрос тоже `isPending`: сначала проверить выбор.']],
      ['Свой хук', 'hook', ['`useMenu(category, cheap)`: запрос в одном месте.', '`select`: вид данных, кэш прежний.', '`placeholderData: keepPreviousData`: старый список, пока грузится новый.']],
      ['Подключение', 'setup', ['`new QueryClient()` и `<QueryClientProvider>` в main.tsx.', '`retry: false` для учёбы: ошибка видна сразу.', '`prefetchQuery` при наведении, `useIsFetching()` для общей загрузки.']],
    ],
    exceptions: [
      'Параметр не в queryKey: все варианты делят одну запись в кэше.',
      'Без проверки res.ok ответ 404 с JSON станет данными, а не ошибкой.',
      'Без enabled зависимый запрос уйдёт с null.',
      'Выключенный запрос тоже isPending: сначала проверяйте выбор.',
      'Не копируйте data в useState: читайте прямо из запроса.',
      'isPending и isFetching разные: обновление в фоне не показывает «Загрузка…».',
      'staleTime по умолчанию 0: при каждом новом показе запрос в фоне.',
      'По умолчанию 3 повтора при ошибке: ошибка видна через 7 секунд.',
      'select не меняет кэш и не делает запрос.',
      'Нет QueryClientProvider: ошибка «No QueryClient set».',
    ],
  };
})();
