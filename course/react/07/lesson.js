/* React #7. React Router: страницы и параметры */
(() => {
  const CODE = '<Routes>\n  <Route path="/" element={<Layout />}>\n    <Route index element={<Home />} />\n    <Route path="menu" element={<Menu />} />\n    <Route path="menu/:id" element={<DrinkPage />} />\n    <Route path="*" element={<NotFound />} />\n  </Route>\n</Routes>\n\nfunction DrinkPage() {\n  const { id } = useParams();     // всегда строка\n  const drink = drinks.find((d) => d.id === Number(id));\n  if (!drink) return <p>Нет такого напитка</p>;\n  return <h2>{drink.title}</h2>;\n}';
  // page: что в Outlet; nav: активная ссылка
  const R = [
    { url: '/', line: [2, 3], route: 'index', params: '—', nav: 'Главная', page: ['h', 'Кофейня'], net: false, ev: 'открыли сайт',
      say: 'Адрес «/». Routes ищет подходящий маршрут: Layout (шапка) + index → Home в Outlet.', term: 'route — маршрут' },
    { url: '/menu', line: [2, 4], route: 'menu', params: '—', nav: 'Меню', page: ['list', 'Латте', 'Раф', 'Капучино'], net: false, click: 'Меню', ev: 'клик <Link to="/menu">',
      say: 'Клик по Link: адрес поменялся, но запроса на сервер НЕТ. Шапка осталась — сменилось только содержимое Outlet.', term: 'SPA — одностраничное приложение' },
    { url: '/menu/2', line: [5, 11, 12, 14], route: 'menu/:id', params: '{ id: "2" }', nav: 'Меню', page: ['h', 'Раф', '280 сом'], net: false, click: 'Раф', ev: 'клик «Раф»',
      say: 'Адрес «/menu/2» подходит под «menu/:id». `useParams()` → { id: "2" } — это СТРОКА, поэтому `Number(id)`.', term: 'URL params — параметры адреса' },
    { url: '/menu/99', line: [5, 12, 13], route: 'menu/:id', params: '{ id: "99" }', nav: 'Меню', page: ['muted', 'Нет такого напитка'], net: false, ev: 'ввели адрес вручную',
      say: 'Маршрут тот же, но напитка с id 99 нет — find вернул undefined. Показываем понятное сообщение.', term: 'not found — не найдено' },
    { url: '/abc', line: [6], route: '*', params: '—', nav: '', page: ['h', 'Страница не найдена'], net: false, ev: 'неизвестный адрес',
      say: '«*» подходит, только если ничего точнее не нашлось. Это страница 404.', term: 'catch-all — 404' },
    { url: '/menu', line: [4], route: 'menu', params: '—', nav: 'Меню', page: ['list', 'Латте', 'Раф', 'Капучино'], net: true, ev: '<a href> вместо Link', bad: true,
      say: 'Ловушка: обычный `<a href>` — браузер перезагружает страницу. Запрос на сервер, всё состояние (корзина!) пропало.', term: 'full reload ⚠' },
  ];

  window.LESSON = {
    track: 'react', n: 7, title: 'React Router: страницы и параметры',
    methods: ['useParams', 'useNavigate', 'useLocation', 'useSearchParams', 'Number'],
    materials: {
      joint: { title: 'Вместе: сайт кофейни', files: ['src/App.tsx', 'src/data.ts', 'src/main.tsx', 'package.json'] },
      solo: { title: 'Самостоятельно: блог', files: ['src/App.tsx', 'src/data.ts', 'src/main.tsx', 'package.json'] },
      homework: { title: 'Домашнее задание: магазин из трёх страниц', files: ['src/App.tsx', 'src/data.ts', 'src/main.tsx', 'package.json'] },
    },
    platform: {
      homework: `«Магазин из трёх страниц»

Магазин на React Router: каталог, страница товара и корзина. Общая шапка со счётчиком, сортировка в адресе (?sort=price), параметр :id, страница «не найдено», корзина в состоянии App, оформление заказа с переходом на главную.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm run dev — откройте адрес из терминала.
4. Код пишите в src/App.tsx под каждым шагом ТЗ. Товары — в готовом src/data.ts.
5. Проверка типов: npm run check — 0 ошибок.

Что нужно сделать (10 шагов):
• Layout + Outlet + NavLink со счётчиком корзины;
• каталог, сортировка через useSearchParams;
• страница товара по useParams и «товар не найден»;
• корзина в App: добавить, удалить, итог;
• оформить заказ и перейти на главную (useNavigate), страница 404.

В конце App.tsx письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Много страниц —<br><span>одна загрузка</span>',
      sub: 'Адрес в браузере решает, какой компонент показать. Ссылки без перезагрузки, параметры в адресе, страница 404 и переходы из кода.',
      pills: ['Routes · Route', 'Link · NavLink', 'Outlet', ':id → useParams', 'useNavigate', '?sort= → useSearchParams'],
      console: [['location.pathname', '"/menu/2"', 'string'], ['useParams().id', '"2"', 'string'], ['Number(id)', '2', 'number'], ['params.get("tag")', 'null', 'null']],
      input: '<Route path="menu/:id" element={…} />',
      caption: 'router',
    },
    end: {
      h1: 'Адрес выбирает страницу,<br><em>Link меняет адрес.</em>',
      p: 'Routes сравнивает адрес с маршрутами и рисует нужный компонент в Outlet. Link и navigate меняют адрес без перезагрузки — состояние живёт. Параметры :id и ?tag= — строки из адреса.',
      tags: ['<Route path="menu/:id" />', '<Link to="/menu">', '<NavLink> → .active', 'useParams()', 'navigate("/thanks")', 'path="*"'],
      next: 'хакатон: собираем Frontend MVP командой из всего, что изучили.',
    },

    views: {
      // Адрес → маршрут → компонент в Outlet
      router(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, R.length - 1)), t = R[i];
        const nav = ['Главная', 'Меню'].map((n) => '<span class="' + (t.nav === n ? 'on' : '') + (t.click === n ? ' pressed' : '') + '">' + n + '</span>').join('');
        const [kind, ...rest] = t.page;
        const body = kind === 'list' ? '<ul>' + rest.map((x) => '<li class="' + (t.click === x ? 'pressed' : '') + '">' + h.esc(x) + '</li>').join('') + '</ul>'
          : kind === 'muted' ? '<p class="rt-muted">' + h.esc(rest[0]) + '</p>' : '<h4>' + h.esc(rest[0]) + '</h4>' + (rest[1] ? '<p>' + h.esc(rest[1]) + '</p>' : '');
        return '<div class="pair rt-pair"><div class="pane left"><div class="pane-heading"><span>App.tsx</span><span>ШАГ ' + (i + 1) + ' / ' + R.length + '</span></div>' + h.codeWindow(CODE, { active: t.line }) + h.stepButtons(i, R.length) + '</div>'
          + '<div class="pane right"><div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>'
          + '<div class="rt-browser' + (t.bad ? ' bad' : '') + '"><div class="rt-bar"><span class="rt-dots"><i></i><i></i><i></i></span><div class="rt-url">localhost:5173<b>' + h.esc(t.url) + '</b></div>' + (t.net ? '<span class="rt-reload">⟳</span>' : '') + '</div>'
          + '<div class="rt-head"><span class="rt-logo">☕</span>' + nav + '<em>Layout</em></div><div class="rt-outlet"><span class="rt-tag">Outlet</span>' + body + '</div></div>'
          + '<div class="rt-facts"><div><span class="caps">маршрут</span><code>' + h.esc(t.route) + '</code></div><div><span class="caps">useParams()</span><code>' + h.esc(t.params) + '</code></div><div class="' + (t.net ? 'bad' : 'ok') + '"><span class="caps">запрос на сервер</span><b>' + (t.net ? '✗ перезагрузка' : '✓ нет') + '</b></div></div>'
          + '<div class="rt-ev">' + h.esc(t.ev) + '</div></div></div>';
      },
    },

    guess: {
      main: {
        prompt: 'что будет?', cols: 4,
        items: [['<a href="/menu">', 'перезагрузка страницы', 'error'], ['<Link to="/menu">', 'без перезагрузки', 'boolean'], ['typeof useParams().id', '"string"', 'string'], ['d.id === id (без Number)', '✗ 2 === "2" → false', 'error'],
          ['path="*" первым', 'не мешает — выбирается самый точный', 'boolean'], ['NavLink на текущей странице', 'класс active', 'element'], ['params.get("tag") без ?tag', 'null', 'null'], ['navigate(-1)', 'назад по истории', 'boolean']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 1, notes: 'React #7. До сих пор всё приложение — одна страница. Сегодня — несколько страниц без перезагрузки. План: 5 — разминка, 30 — теория и демо, 35 — вместе, 15 — сами, 5 — итог.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>адрес</em>', lead: 'Части URL — пригодятся сегодня.', minutes: 2,
        code: '// https://shop.kg/product/2?sort=price\nconsole.log(location.pathname);', question: 'Что выведется?', choices: ['"shop.kg"', '"/product/2"', '"/product/2?sort=price"', '"?sort=price"'], correct: 1,
        explain: 'pathname — путь без домена и без ?. Часть после ? — search, её читают через useSearchParams.', notes: 'Нарисуйте URL на доске: протокол, домен, путь, параметры.' },
      { type: 'theory', tag: 'SPA', section: 'Маршруты', title: 'Одна страница — <em>много экранов</em>', lead: 'Браузер загружает приложение один раз. Дальше React сам меняет экран по адресу.', minutes: 4,
        code: '// main.tsx — готов\n<BrowserRouter>\n  <App />\n</BrowserRouter>\n\n// App.tsx\n<Routes>\n  <Route path="/" element={<Home />} />\n  <Route path="/menu" element={<Menu />} />\n</Routes>\n\n// ссылка — без перезагрузки\n<Link to="/menu">Меню</Link>',
        items: [['BrowserRouter', 'Следит за адресом. Оборачивает всё приложение.', 'router'], ['Routes + Route', 'Адрес → компонент. Показывается подходящий.', 'routing'], ['Link', 'Меняет адрес без запроса на сервер.', 'client-side navigation']],
        notes: 'Покажите Network: при клике по Link — ни одного HTML-запроса.' },
      { type: 'theory', tag: 'Layout', section: 'Маршруты', title: 'Общий каркас: <em>Outlet</em>', lead: 'Шапка одна на все страницы. Меняется только середина.', minutes: 4,
        code: 'function Layout() {\n  return (\n    <main>\n      <header>\n        <NavLink to="/" end>Главная</NavLink>\n        <NavLink to="/menu">Меню</NavLink>\n      </header>\n      <Outlet />      {/* сюда — дочерняя страница */}\n    </main>\n  );\n}\n\n<Route path="/" element={<Layout />}>\n  <Route index element={<Home />} />\n  <Route path="menu" element={<Menu />} />\n</Route>',
        items: [['Вложенные маршруты', 'Route внутри Route — дочерний рисуется в Outlet.', 'nested routes'], ['index', 'Что показать по самому адресу родителя «/».', 'index route'], ['NavLink', 'Ссылка, которая сама получает класс active. end — точное совпадение.', 'active link']],
        notes: 'Без end у «Главная» она подсвечена на всех страницах — «/» входит в любой адрес.' },
      { type: 'router', tag: 'адрес', section: 'Параметры', title: 'Адрес → <em>маршрут</em> → экран', lead: 'Нажимайте «Следующий шаг»: какой маршрут подошёл и был ли запрос.', minutes: 5, steps: R.length, notes: 'Последний шаг — <a href>. Покажите вживую: корзина в состоянии обнулилась.' },
      { type: 'theory', tag: 'useParams', section: 'Параметры', title: 'Параметр <em>:id</em> в адресе', lead: 'Один маршрут — сотни страниц товаров.', minutes: 4,
        code: '<Route path="product/:id" element={<ProductPage />} />\n\nfunction ProductPage() {\n  const { id } = useParams();        // "2" — строка!\n  const product = products.find((p) => p.id === Number(id));\n\n  if (!product) return <p>Товар не найден</p>;\n  return <h2>{product.title}</h2>;\n}\n\n// ссылки на товары\n<Link to={"/product/" + p.id}>{p.title}</Link>\n\n// 404 — если ничего не подошло\n<Route path="*" element={<NotFound />} />',
        items: [[':id', 'Имя после двоеточия — ключ в useParams.', 'dynamic segment'], ['Строка', 'Из адреса всё приходит строкой — Number(id).', 'string param'], ['Не найдено', 'Адрес можно ввести любой — проверяйте undefined.', 'not found']],
        notes: 'Спросите: «что будет, если сравнить p.id === id?» Ответ: ничего не найдётся.' },
      { type: 'theory', tag: 'navigate', section: 'Переходы из кода', title: 'useNavigate и <em>?параметры</em>', lead: 'Перейти после действия. Хранить фильтр в адресе.', minutes: 4,
        code: 'const navigate = useNavigate();\n\nfunction checkout() {\n  console.log("Заказ оформлен");\n  setCart([]);\n  navigate("/");          // перейти\n}\n<button onClick={() => navigate(-1)}>Назад</button>\n\n// /?sort=price\nconst [params, setParams] = useSearchParams();\nconst sort = params.get("sort");     // "price" или null\nsetParams({ sort: "price" });         // поменять адрес',
        items: [['navigate(путь)', 'Переход из кода: после формы, оплаты, входа.', 'programmatic navigation'], ['navigate(-1)', 'Назад по истории, как кнопка браузера.', 'history'], ['useSearchParams', 'Фильтр в адресе — ссылкой можно поделиться.', 'query string']],
        notes: 'Почему фильтр в адресе, а не в useState? Обновили страницу или скинули ссылку — фильтр сохранился.' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Что <em>будет</em>?', lead: 'Ученик отвечает — кликните по карточке.', minutes: 4, notes: 'Главные: a href, сравнение без Number, * первым.' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Ошибки с маршрутами.', minutes: 4, notes: 'Для каждой: «что увидит пользователь?»' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>сайт кофейни</em>', lead: 'Маршруты, Layout, меню, страница напитка, 404, переходы.', minutes: 35, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>блог</em>', lead: 'Статьи по slug, фильтр по тегу в адресе, «Дальше →».', minutes: 15, notes: 'Спрашивайте: «где хранится выбранный тег?»' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: магазин из трёх страниц.' },
    ],

    bugs: [
      { title: 'Состояние пропало', problem: 'Перешли в корзину по ссылке — и корзина обнулилась.', ask: 'Что делает обычный <a href>?', bad: '<a href="/cart">Корзина</a>\n// корзина обнулилась', good: '<Link to="/cart">Корзина</Link>', why: '<a href> перезагружает страницу — React запускается заново.' },
      { title: 'Товар не находится', problem: 'Хотели найти товар по id из адреса, а find ничего не находит.', ask: 'Какого типа id из useParams?', bad: 'const { id } = useParams();\nproducts.find((p) => p.id === id);', good: 'products.find((p) => p.id === Number(id));', why: 'Параметр из адреса — строка. TypeScript подчеркнёт сравнение number и string.' },
      { title: '/menu/menu/2', problem: 'На странице /menu кликнули «Раф» — а адрес стал /menu/menu/2.', ask: 'Что значит путь без / в начале?', bad: '// мы на странице /menu\n<Link to="menu/2">Раф</Link>\n// → /menu/menu/2', good: '<Link to="/menu/2">Раф</Link>\n// или to={"/menu/" + d.id}', why: 'Путь без «/» в начале — относительный: прибавляется к текущему маршруту.' },
      { title: 'Пустая страница', problem: 'Перешли на /menu, а страница пустая.', ask: 'Где рисуется дочерний маршрут?', bad: '<Route path="/" element={<Layout />}>\n  <Route path="menu" … />\n</Route>\n// в Layout нет <Outlet />', good: 'function Layout() {\n  return <main><header>…</header><Outlet /></main>;\n}', why: 'Дочерний маршрут рисуется там, где стоит Outlet.' },
      { title: '«Главная» всегда активна', problem: 'Пункт «Главная» в меню подсвечен на всех страницах.', ask: 'Чего не хватает NavLink?', bad: '<NavLink to="/">Главная</NavLink>', good: '<NavLink to="/" end>Главная</NavLink>', why: 'Без end «/» совпадает с началом любого адреса.' },
      { title: 'useParams — пусто', problem: 'Хотели id товара из адреса, а useParams().id — undefined.', ask: 'Объявлен ли параметр в path?', bad: '<Route path="product" element={<ProductPage />} />\n// useParams().id → undefined', good: '<Route path="product/:id" element={<ProductPage />} />', why: 'Параметр появляется только если он объявлен в path через двоеточие.' },
    ],

    practice: {
      joint: {
        title: 'Сайт кофейни', files: 'src/App.tsx',
        tasks: [
          ['Маршруты', 'Routes · Route', 'НОВОЕ'],
          ['Каркас', 'Layout · Outlet · NavLink', 'НОВОЕ'],
          ['Меню', 'Link', 'ссылки'],
          ['Напиток', 'useParams', 'НОВОЕ'],
          ['Нет такого', 'Number(id)', 'not found'],
          ['404', 'path="*"', 'catch-all'],
          ['Назад', 'useNavigate', 'НОВОЕ'],
          ['Заказ', 'navigate("/thanks")', 'переход'],
        ],
      },
      solo: {
        title: 'Блог', files: 'src/App.tsx',
        tasks: [
          ['Каркас', 'Layout · NavLink', 'повтор'],
          ['Список', 'Link', 'ссылки'],
          ['Статья', ':slug', 'useParams'],
          ['Нет статьи', 'хуки до return', 'not found'],
          ['404', 'path="*"', 'catch-all'],
          ['Фильтр', 'useSearchParams', 'НОВОЕ'],
          ['Дальше', 'posts[i + 1]', 'ссылка'],
          ['Тег', 'to="/?tag=…"', 'ссылка'],
        ],
      },
    },

    glossary: [
      ['Маршрутизация', 'routing', '«роутинг»', '<Routes>'],
      ['Маршрут', 'route', '«роут»', '<Route path="menu" />'],
      ['Одностраничное приложение', 'SPA', '«эс-пи-эй»', 'single page app'],
      ['Ссылка', 'link', '«линк»', '<Link to="/menu">'],
      ['Активная ссылка', 'active link', '«актив»', '<NavLink> → .active'],
      ['Каркас', 'layout', '«лейаут»', '<Layout />'],
      ['Место для страницы', 'outlet', '«аутлет»', '<Outlet />'],
      ['Параметр адреса', 'URL param', '«парам»', ':id → useParams()'],
      ['Строка запроса', 'query string', '«квери»', '?sort=price'],
      ['Переход из кода', 'programmatic navigation', '«навигейт»', 'navigate("/")'],
      ['Вложенные маршруты', 'nested routes', '«вложенные»', 'Route в Route'],
      ['Главный дочерний', 'index route', '«индекс»', '<Route index />'],
      ['Ловушка всего', 'catch-all', '«звёздочка»', 'path="*"'],
      ['История', 'history', '«хистори»', 'navigate(-1)'],
    ],

    summary: [
      ['Маршруты', 'routes', ['`<Routes>` + `<Route path element>`.', 'BrowserRouter — в main.tsx.', '`path="*"` — 404, если ничего не подошло.']],
      ['Ссылки', 'links', ['`<Link to="/menu">` — без перезагрузки.', '`<NavLink>` — класс active.', '`end` — для «/».']],
      ['Каркас', 'layout', ['Route внутри Route.', 'Дочерний — в `<Outlet />`.', '`index` — страница по умолчанию.']],
      ['Параметры', ':id', ['`path="product/:id"`.', '`const { id } = useParams()`.', 'Строка → `Number(id)`, проверка undefined.']],
      ['Переходы', 'navigate', ['`const navigate = useNavigate()`.', '`navigate("/")`, `navigate(-1)`.', 'После формы, заказа, входа.']],
      ['Адрес-фильтр', '?query', ['`useSearchParams()`.', '`params.get("sort")` — строка или null.', '`setParams({ sort: "price" })`.']],
    ],
    exceptions: [
      '<a href> перезагружает страницу — состояние пропадает.',
      'useParams всегда отдаёт строки — Number(id).',
      'Адрес можно ввести любой — проверяйте «не найдено».',
      'Нет <Outlet /> в Layout — дочерние страницы не видны.',
      'NavLink на «/» без end активна везде.',
      'Порядок Route не важен: выбирается самый точный путь, «*» — если ничего не подошло.',
      'Хуки (useParams, useEffect) — до раннего return.',
      'params.get(…) возвращает null, если параметра нет.',
      'Состояние, нужное нескольким страницам, — выше Routes (в App).',
      'Vite в режиме SPA отдаёт index.html на любой путь — так и нужно.',
    ],
  };
})();
