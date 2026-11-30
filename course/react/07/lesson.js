/* React #7. React Router: страницы и параметры
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0: цели и главное для итога, две разминки
   голосованием, «без кода» шаблоном движка (табло как телевизор с каналами), у каждой темы вопрос до объяснения и действие после.
   Свой вид «адрес, маршрут, экран» оставлен в теме параметров. Задания практики и домашнее задание прежние. */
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
    track: 'react', n: 7, title: 'React Router: страницы и параметры', standard: 2,
    methods: ['useParams', 'useNavigate', 'useLocation', 'useSearchParams', 'Number'],
    materials: {
      joint: { title: 'Практика: сайт кофейни', files: ['src/App.tsx', 'src/data.ts', 'src/main.tsx', 'package.json'] },
      solo: { title: 'Дополнительно: блог', files: ['src/App.tsx', 'src/data.ts', 'src/main.tsx', 'package.json'] },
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
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Показать разные экраны по адресу', 'spa', '`<Route path="/menu" element={<Menu />} />`, Link без перезагрузки'],
        ['Собрать общий каркас страниц через Outlet', 'layout', 'Layout с меню и `<Outlet />`: страница рисуется внутри'],
        ['Взять параметр из адреса через useParams', 'params', '`/product/:id`, а `useParams()` даёт строку: `Number(id)`'],
        ['Перейти на другую страницу из кода', 'navigate', '`navigate("/")` после действия, `?sort=` через useSearchParams'],
      ],
    },
    end: {
      next: 'React #8: хакатон, собираем Frontend MVP командой из всего, что изучили.',
    },

    // «Без кода» (шаблон движка scene): телевизор один, номер канала выбирает передачу; адрес так же выбирает экран
    scene: { main: { steps: [{ art: 'board', label: 'Канал 1', screen: true, title: 'КАНАЛ 1', rows: [['Новости', '']], say: 'Телевизор один, а передачи разные. Номер канала выбирает, что показать на экране.' }, { art: 'board', label: 'Канал 5', screen: true, title: 'КАНАЛ 5', rows: [['Футбол', '2:1']], say: 'Переключили канал: телевизор не выключали и новый не покупали. Экран сменился сразу.' }, { art: 'editor', label: 'React Router', ok: true, lines: ['<Route path="/menu"', '  element={<Menu />} />'], bad: [1, 7, 19], tip: 'адрес → экран', say: 'В React адрес как номер канала: Router по адресу выбирает компонент, а страница не перезагружается.' }], sum: 'Адрес выбирает экран, страница не перезагружается, состояние живёт.', term: 'routing — маршрутизация' } },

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

    slides: [
      { self: 'Тема урока: страницы в React. Адрес выбирает экран, общий каркас с меню, параметр товара в адресе и переход из кода.\n\nНа обложке четыре умения: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1,
        notes: 'Прочитайте вслух четыре пункта. До сих пор приложение было одним экраном. Сегодня у него появляются страницы с адресами.' },
      { self: 'Разминка: адрес страницы состоит из частей. location.pathname это путь после домена, без параметров после знака вопроса.\n\nСегодня по пути будем выбирать, какой экран показать.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>адрес</em>', lead: 'Из каких частей адрес страницы.', minutes: 2,
        code: '// https://shop.kg/product/2?sort=price\nconsole.log(location.pathname);', question: 'Что выведется?',
        choices: ['"shop.kg"', '"/product/2"', '"/product/2?sort=price"', '"?sort=price"'], correct: 1,
        explain: 'pathname это путь: "/product/2". Домен отдельно, а параметры после ? лежат в location.search.', notes: 'Голосование.' },
      { self: 'Разминка по уроку React #6: без preventDefault браузер перезагружает страницу, и состояние React пропадает.\n\nСегодня то же с переходами: обычная ссылка перезагружает страницу, а Link нет.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>перезагрузку</em>',
        lead: 'Урок React #6: форма без preventDefault.', minutes: 2, code: '<form onSubmit={() => setSent(true)}>\n  <button>Заказать</button>\n</form>',
        question: 'Что будет с состоянием после нажатия?', choices: ['Пропадёт: страница перезагрузится', 'sent станет true', 'Ничего', 'Ошибка'], correct: 0,
        explain: 'Перезагрузка страницы запускает приложение заново: всё состояние пропадает. Поэтому переходы между страницами делают без перезагрузки.',
        notes: 'Голосование.' },
      { self: 'Страницы в React похожи на каналы телевизора: телевизор один, а номер канала выбирает передачу.\n\nВ React адрес выбирает компонент, а страница не перезагружается. Поэтому состояние, например корзина, остаётся.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'React Router: <em>адрес выбирает экран</em>',
        lead: 'Как каналы одного телевизора.', minutes: 2, notes: 'Без кода. Спросите: «при переключении канала телевизор выключается?» Нет. Так и Link.' },
      { self: 'BrowserRouter следит за адресом, он уже стоит в main.tsx. Routes сравнивает адрес с маршрутами и рисует подходящий компонент.\n\nСсылки делают через Link: он меняет адрес без запроса к серверу и без перезагрузки. Обычная a href перезагрузит страницу, и состояние пропадёт.',
        id: 'spa', focus: [[1, 4], [6, 10], [12, 13]], type: 'theory', tag: 'тема 1 из 4', section: 'Маршруты', title: 'Одна страница, <em>много экранов</em>',
        lead: 'Адрес выбирает компонент.', minutes: 3, file: 'App.tsx',
        code: '// main.tsx: уже готово\n<BrowserRouter>\n  <App />\n</BrowserRouter>\n\n// App.tsx\n<Routes>\n  <Route path="/" element={<Home />} />\n  <Route path="/menu" element={<Menu />} />\n</Routes>\n\n// ссылка без перезагрузки\n<Link to="/menu">Меню</Link>',
        items: [['BrowserRouter', 'Следит за адресом, оборачивает всё приложение.', 'router — маршрутизатор'], ['Routes и Route', 'Адрес → компонент: рисуется подходящий.', 'route — маршрут'], ['Link', 'Меняет адрес без запроса к серверу.', 'client-side navigation — переход без перезагрузки']],
        notes: 'Покажите во вкладке Network: по Link запросов нет, по a href страница грузится заново.' },
      { self: 'Проверьте себя: корзина лежит в состоянии App. Перешли в корзину по обычной ссылке a href. Что с корзиной?', type: 'quiz', vote: true,
        tag: 'проверка', section: 'Маршруты', title: 'a href <em>или Link</em>?', lead: 'Корзина в состоянии App.', minutes: 2,
        code: '<a href="/cart">Корзина</a>', question: 'Что будет с корзиной после перехода?',
        choices: ['Пропадёт: страница перезагрузилась', 'Останется', 'Удвоится', 'Ошибка'], correct: 0,
        explain: 'a href просит у сервера новую страницу: приложение запускается заново, состояние пустое. Link меняет адрес без перезагрузки.',
        notes: 'Голосование.' },
      { self: 'Проверьте себя до объяснения: один Route вложили в другой. Где нарисуется Menu?', type: 'quiz', vote: true, tag: 'как думаете', section: 'Каркас',
        title: 'Route <em>внутри Route</em>', lead: 'Вложенный маршрут.', minutes: 2,
        code: '<Route path="/" element={<Layout />}>\n  <Route path="menu" element={<Menu />} />\n</Route>', question: 'Где нарисуется Menu на адресе /menu?',
        choices: ['Внутри Layout, в отведённом месте', 'Вместо Layout', 'Под Layout отдельно', 'Нигде'], correct: 0,
        explain: 'Вложенный маршрут рисуется внутри родителя, там, где он поставил Outlet. Шапка и меню Layout остаются на месте.',
        notes: 'Голосование до объяснения.' },
      { self: 'Общий каркас (шапка, меню) пишут один раз в Layout. Место для страницы отмечают `<Outlet />`: туда React рисует дочерний маршрут.\n\n`index` это страница по самому адресу родителя, «/».\n\nNavLink сам получает класс active на своей странице. `end` значит точное совпадение адреса.',
        id: 'layout', focus: [[6, 6], [12, 12], [4, 5]], type: 'theory', tag: 'тема 2 из 4', section: 'Каркас', title: 'Общий каркас: <em>Outlet</em>',
        lead: 'Шапка одна, страницы меняются внутри.', minutes: 3, file: 'App.tsx',
        code: 'function Layout() {\n  return (\n    <main>\n      <NavLink to="/" end>Главная</NavLink>\n      <NavLink to="/menu">Меню</NavLink>\n      <Outlet />   {/* сюда дочерняя страница */}\n    </main>\n  );\n}\n\n<Route path="/" element={<Layout />}>\n  <Route index element={<Home />} />\n  <Route path="menu" element={<Menu />} />\n</Route>',
        items: [['Outlet', 'Место, где рисуется дочерняя страница.', 'nested routes — вложенные маршруты'], ['index', 'Что показать по самому адресу родителя «/».', 'index route — главная'], ['NavLink', 'Сам получает класс active. end: точное совпадение.', 'active link — активная ссылка']],
        notes: 'Без end «Главная» подсвечена на всех страницах: любой адрес начинается с «/».' },
      { self: 'Попробуйте сами: в каркасе отметьте место для страницы и сделайте главную страницей по умолчанию.', type: 'try', tag: 'пропуски',
        section: 'Каркас', title: 'Соберите <em>каркас</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// каркас Layout:\n//   шапка и меню на всех страницах\n//   страница рисуется под меню\n//   по адресу «/» страница Home']],
        file: 'App.tsx', task: 'Что вписать вместо каждого ___?',
        how: 'function Layout() {\n  return (\n    <main>\n      <Nav />\n      <___ />\n    </main>\n  );\n}\n\n<Route path="/" element={<Layout />}>\n  <Route ___ element={<Home />} />\n</Route>',
        answer: 'function Layout() {\n  return (\n    <main>\n      <Nav />\n      <Outlet />\n    </main>\n  );\n}\n\n<Route path="/" element={<Layout />}>\n  <Route index element={<Home />} />\n</Route>',
        lines: [['<Outlet />', 'место для дочерней страницы.'], ['index', 'страница по адресу родителя «/».']],
        notes: 'Доп. вопрос: «а без Outlet?» Шапка видна, а страница пустая.' },
      { self: 'Проверьте себя до объяснения: маршрут product/:id, открыли /product/2. Что вернёт useParams().id?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'Параметры', title: 'Что в <em>:id</em>?', lead: 'Адрес /product/2.', minutes: 2,
        code: '<Route path="product/:id" element={<ProductPage />} />\n\nconst { id } = useParams();', question: 'Что лежит в id на адресе /product/2?',
        choices: ['"2", строка', '2, число', 'undefined', '{ id: 2 }'], correct: 0,
        explain: 'Адрес это текст, поэтому всё из него приходит строкой. Сравнивать с числовым id надо через Number(id).', notes: 'Голосование до объяснения.' },
      { self: 'Часть адреса с двоеточием, `:id`, это параметр: на её месте может быть что угодно. useParams возвращает его значение строкой, поэтому `Number(id)`.\n\nАдрес можно ввести руками любой: если товар не нашёлся, показывают «не найдено». Маршрут `path="*"` ловит все адреса, которым ничего не подошло.',
        id: 'params', focus: [[1, 1], [4, 5], [6, 6]], type: 'theory', tag: 'тема 3 из 4', section: 'Параметры', title: 'Параметр <em>:id</em> в адресе',
        lead: 'Одна страница на все товары.', minutes: 3, file: 'ProductPage.tsx',
        code: '<Route path="product/:id" element={<ProductPage />} />\n\nfunction ProductPage() {\n  const { id } = useParams();   // "2": строка\n  const item = menu.find((m) => m.id === Number(id));\n  if (!item) return <p>Товар не найден</p>;\n  return <h2>{item.title}</h2>;\n}\n\n<Link to={"/product/" + p.id}>{p.title}</Link>\n<Route path="*" element={<NotFound />} />',
        items: [[':id', 'Имя после двоеточия это ключ в useParams.', 'dynamic segment — параметр пути'], ['Строка', 'Из адреса всё приходит строкой: `Number(id)`.', 'string param — строковый параметр'], ['Не найдено', 'Адрес можно ввести любой: проверяем, нашёлся ли товар.', 'not found — не найдено']],
        notes: 'Покажите: откройте /product/999, и страница говорит «Товар не найден», а не падает.' },
      { self: 'Пройдите по шагам: какой адрес набрали, какой маршрут подошёл, что нарисовалось и был ли запрос к серверу.\n\nНа последнем шаге обычная ссылка a href: страница перезагрузилась, и состояние пропало.', type: 'router', tag: 'адрес', section: 'Параметры', title: 'Адрес → <em>маршрут</em> → экран', lead: 'Нажимайте «Следующий шаг»: какой маршрут подошёл и был ли запрос.', minutes: 3, steps: R.length, notes: 'Последний шаг — <a href>. Покажите вживую: корзина в состоянии обнулилась.' },
      { self: 'Попробуйте сами: страница напитка находит его по id из адреса.', type: 'try', tag: 'пропуски', section: 'Параметры',
        title: 'Найдите <em>по адресу</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// страница напитка /drink/:id\n//   id из адреса\n//   у напитков id числом\n//   не нашли: «Нет такого напитка»']],
        file: 'DrinkPage.tsx', task: 'Что вписать вместо каждого ___?',
        how: 'const { id } = ___();\nconst drink = drinks.find((d) => d.id === ___(id));\nif (!drink) return <p>Нет такого напитка</p>;',
        answer: 'const { id } = useParams();\nconst drink = drinks.find((d) => d.id === Number(id));\nif (!drink) return <p>Нет такого напитка</p>;',
        lines: [['useParams()', 'параметры из адреса.'], ['Number(id)', 'из адреса пришла строка, а id в данных число.']],
        notes: 'Доп. вопрос: «а d.id === id?» Число и строка не равны: find вернёт undefined.' },
      { self: 'Проверьте себя до объяснения: заказ оформлен, человека нужно отправить на главную. Как сделать переход из кода?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Переходы', title: 'Переход <em>из кода</em>', lead: 'После оформления заказа.', minutes: 2,
        code: 'function checkout() {\n  setCart([]);\n  // перейти на главную\n}', question: 'Как перейти на главную без перезагрузки?',
        choices: ['Функцией navigate("/") из useNavigate', 'location.href = "/"', 'Написать <Link to="/"> в функции', 'window.location.reload()'], correct: 0,
        explain: 'Link это ссылка для нажатия, а из кода переходят функцией navigate. location.href и reload перезагрузят страницу.',
        notes: 'Голосование до объяснения.' },
      { self: 'useNavigate даёт функцию перехода из кода: после формы, оплаты, входа. `navigate(-1)` возвращает назад, как кнопка браузера.\n\nПараметры после знака вопроса, например `?sort=price`, читают и меняют через useSearchParams. Фильтр в адресе: такой ссылкой можно поделиться.',
        id: 'navigate', focus: [[3, 6], [7, 7], [9, 12]], type: 'theory', tag: 'тема 4 из 4', section: 'Переходы', title: 'useNavigate и <em>?параметры</em>',
        lead: 'Переход из кода и фильтр в адресе.', minutes: 3, file: 'Cart.tsx',
        code: 'const navigate = useNavigate();\n\nfunction checkout() {\n  setCart([]);\n  navigate("/");   // перейти\n}\n<button onClick={() => navigate(-1)}>Назад</button>\n\n// /menu?sort=price\nconst [params, setParams] = useSearchParams();\nconst sort = params.get("sort");   // "price" или null\nsetParams({ sort: "price" });   // поменять адрес',
        items: [['navigate(путь)', 'Переход из кода: после формы, оплаты, входа.', 'programmatic navigation — переход из кода'], ['navigate(-1)', 'Назад по истории, как кнопка браузера.', 'history — история'], ['useSearchParams', 'Фильтр в адресе: ссылкой можно поделиться.', 'query string — параметры адреса']],
        notes: 'Покажите: выберите сортировку, скопируйте адрес в новую вкладку, сортировка та же.' },
      { self: 'Проверьте себя: открыли /menu без параметров. Что вернёт params.get("sort")?', type: 'quiz', vote: true, tag: 'проверка', section: 'Переходы',
        title: 'Параметра <em>нет</em>', lead: 'Адрес /menu без ?sort.', minutes: 2,
        code: 'const [params] = useSearchParams();\nconst sort = params.get("sort");', question: 'Что в sort на адресе /menu?',
        choices: ['null', '""', 'undefined', '"price"'], correct: 0,
        explain: 'get возвращает null, если такого параметра в адресе нет. Поэтому пишут значение по умолчанию: params.get("sort") ?? "name".',
        notes: 'Голосование.' },
      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Смотрим адрес и что нарисовалось.', minutes: 3,
        notes: 'Каждый раз спрашивайте: «какой адрес? какой маршрут подошёл?»' },
      { type: 'type', tag: 'на время', section: 'Практика', title: 'Печатаем <em>код</em>', lead: 'Код из тем урока: наберите его сами и сравните с прошлым разом.', minutes: 5, self: "Нажмите на код и печатайте прямо по нему, пока идёт время. Ещё не набранное — бледное, набранное верно — ярким цветом, ошибка — красным. Раскладка — английская. Отступы в начале строк можно не ставить. Результат — знаков в минуту: в следующий раз сравните с собой.", notes: 'Выберите время на код (− и +) и нажмите «Старт» — у всех пойдёт время; самим печатать не нужно. Под кодом видно, кто сколько набрал. «Закончить» — остановить раньше, «Следующий код» — дальше. Цель — привычка печатать код быстро, а не соревнование: результат каждый видит только свой.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm run dev. В конце npm run check: 0 ошибок.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>сайт кофейни</em>',
        lead: 'Главная, меню, страница напитка и корзина.', minutes: 35, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока. Дальше самостоятельная работа и домашнее задание.',
        type: 'end', section: 'Итог', minutes: 3,
        notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное. Потом тест урока. Дальше хакатон.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: блог. Список статей, страница статьи по id из адреса и страница «не найдено».\n\nПосле каждого шага сохраняйте файл и смотрите страницу. В конце npm run check: 0 ошибок.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>блог</em>', lead: 'Список статей и страница статьи.',
        minutes: 15, notes: 'Для тех, кто сделал практику урока раньше. Не успели: по желанию дома.' },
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
