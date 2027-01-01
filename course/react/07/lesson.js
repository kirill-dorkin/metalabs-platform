/* React #7. React Router: страницы и параметры
   Переделан 27.11 по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0. 23.12 доработан для новичков: пять тем
   (маршруты, каркас, параметр :id, переход из кода, сортировка в адресе), у каждой вопрос до и действие после; разминка по find
   со строкой вместо location (его не проходили); «без кода» в четыре шага (канал телевизора → адрес → Route); ловушка
   «NavLink "/" без end горит везде» убрана: в React Router 6.28 проекта это не так (проверено рендером). */
(() => {
  const CODE = '<Routes>\n  <Route path="/" element={<Layout />}>\n    <Route index element={<Home />} />\n    <Route path="menu" element={<Menu />} />\n    <Route path="menu/:id" element={<DrinkPage />} />\n    <Route path="*" element={<NotFound />} />\n  </Route>\n</Routes>\n\nfunction DrinkPage() {\n  const { id } = useParams();     // всегда строка\n  const drink = drinks.find((d) => d.id === Number(id));\n  if (!drink) return <p>Нет такого напитка</p>;\n  return <h2>{drink.title}</h2>;\n}';
  // page: что в Outlet; nav: активная ссылка
  const R = [
    { url: '/', line: [2, 3], route: 'index', params: '—', nav: 'Главная', page: ['h', 'Кофейня'], net: false, ev: 'открыли сайт',
      say: 'Адрес «/». Routes ищет подходящий маршрут: каркас Layout с шапкой, а в его Outlet страница index, то есть Home.', term: 'route — маршрут' },
    { url: '/menu', line: [2, 4], route: 'menu', params: '—', nav: 'Меню', page: ['list', 'Латте', 'Раф', 'Капучино'], net: false, click: 'Меню', ev: 'клик <Link to="/menu">',
      say: 'Клик по Link: адрес поменялся, а запроса к серверу не было. Шапка осталась, сменилось только то, что в Outlet.', term: 'SPA — одностраничное приложение' },
    { url: '/menu/2', line: [5, 11, 12, 14], route: 'menu/:id', params: '{ id: "2" }', nav: 'Меню', page: ['h', 'Раф', '280 сом'], net: false, click: 'Раф', ev: 'клик «Раф»',
      say: 'Адрес «/menu/2» подходит под «menu/:id». `useParams()` отдаёт { id: "2" }, и это строка: поэтому `Number(id)`.', term: 'URL params — параметры адреса' },
    { url: '/menu/99', line: [5, 12, 13], route: 'menu/:id', params: '{ id: "99" }', nav: 'Меню', page: ['muted', 'Нет такого напитка'], net: false, ev: 'ввели адрес вручную',
      say: 'Маршрут тот же, но напитка с id 99 нет: find вернул undefined. Показываем «Нет такого напитка».', term: 'not found — не найдено' },
    { url: '/abc', line: [6], route: '*', params: '—', nav: '', page: ['h', 'Страница не найдена'], net: false, ev: 'неизвестный адрес',
      say: 'Звёздочка подходит, только если ничего точнее не нашлось. Это страница 404, «не найдено».', term: 'catch-all — маршрут «всё остальное»' },
    { url: '/menu', line: [4], route: 'menu', params: '—', nav: 'Меню', page: ['list', 'Латте', 'Раф', 'Капучино'], net: true, ev: '<a href> вместо Link', bad: true,
      say: 'Ловушка: по обычной `<a href>` браузер перезагружает страницу. Пошёл запрос к серверу, состояние вместе с корзиной пропало.', term: 'full reload — полная перезагрузка' },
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

Магазин на React Router: каталог, страница товара и корзина, у каждой свой адрес и общая шапка. Корзина не пропадает, когда переходите со страницы на страницу.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm run dev, потом откройте адрес из терминала.
4. ТЗ в src/App.tsx, код пишите там же, под строкой «ВАШ КОД». Товары уже готовы в src/data.ts.
5. Проверка типов: npm run check, должно быть 0 ошибок.

Что нужно сделать (8 шагов):
• шаги 1 и 2: общая шапка с меню и каталог;
• шаг 3: сортировка в адресе (?sort=price);
• шаги 4 и 5: страница товара по номеру из адреса, «Товар не найден»;
• шаг 6: «Страница не найдена» для любого другого адреса;
• шаг 7: кнопка «В корзину» и число товаров в шапке;
• шаг 8: страница корзины, сумма и заказ.
Бонус по желанию: убрать товар из корзины.

В конце ТЗ письменно ответьте на 3 вопроса.
Если что-то забыли, откройте презентацию урока или шпаргалку SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Показать разные страницы по адресу', 'spa', 'Route связывает адрес с компонентом, Link меняет его без перезагрузки'],
        ['Собрать общую шапку для всех страниц', 'layout', 'Шапка живёт в Layout, страница рисуется на месте `<Outlet />`'],
        ['Открыть страницу товара по номеру из адреса', 'params', '`useParams()` отдаёт строку: ищем товар через `Number(id)`'],
        ['Перейти на другую страницу из кода', 'navigate', '`navigate("/thanks")` после действия, `navigate(-1)` назад'],
        ['Сохранить сортировку каталога в адресе', 'search', '`?sort=year` читает `params.get`, меняет `setParams`'],
      ],
    },
    end: {
      next: 'React #8: хакатон, собираем Frontend MVP командой из всего, что изучили.',
    },

    // «Без кода» (шаблон движка scene): телевизор один, номер канала выбирает передачу, при переключении он не выключается;
    // адрес так же выбирает экран сайта, страница не перезагружается
    scene: { main: { steps: [
      { art: 'board', label: 'Канал 1', screen: true, title: 'КАНАЛ 1', rows: [['Новости', '']], say: 'Телевизор один, а передачи разные. Номер канала выбирает, что показать на экране.' },
      { art: 'board', label: 'Канал 5', screen: true, title: 'КАНАЛ 5', rows: [['Футбол', '2:1']], say: 'Переключили на пятый канал. Телевизор не выключился, громкость прежняя, сменилась только передача.' },
      { art: 'browser', label: 'Адрес /menu', url: '/menu', nav: ['Главная', 'Меню', 'Контакты'], on: 1, rows: [['Латте', '250'], ['Раф', '280']], say: 'У сайта номер канала это адрес. Набрали /menu, и на экране меню кофейни.' },
      { art: 'browser', label: 'React Router', url: '/contacts', nav: ['Главная', 'Меню', 'Контакты'], on: 2, rows: [['Телефон', '0555 123'], ['Адрес', 'Токтогула 1']], say: 'Набрали /contacts, и React Router показал другой компонент. Страница не перезагружается, поэтому корзина в состоянии остаётся.' },
    ], sum: 'Адрес выбирает компонент, страница не перезагружается, состояние остаётся.', term: 'routing — маршрутизация: какой экран показать по адресу' } },

    guess: {
      // думаем ДО объяснения: у каждой карточки свой адрес и вопрос; ответы проверены рендером (React Router 6.28)
      routes: {
        prompt: 'что на экране?', cols: 2, file: 'App.tsx',
        items: [
          ['<Route path="/" element={<Home />} />\n<Route path="/menu" element={<Menu />} />', 'Menu', 'element', 'Что на /menu?', 'Путь /menu совпал с адресом: рисуется компонент `Menu`.'],
          ['<Route path="/" element={<Home />} />\n<Route path="/menu" element={<Menu />} />', 'пусто', 'undefined', 'Что на /about?', 'Ни один путь не совпал: на экране ничего, в консоли предупреждение.'],
          ['<Route path="/menu" element={<Menu />} />\n<Route path="*" element={<NotFound />} />', 'NotFound', 'element', 'Что на /about?', 'Звёздочка подходит под любой адрес. Сработала, потому что /menu не подошёл.'],
          ['<Route path="*" element={<NotFound />} />\n<Route path="/menu" element={<Menu />} />', 'Menu', 'element', 'Что на /menu?', 'Порядок строк не влияет: путь /menu точнее звёздочки, поэтому выбран он.'],
        ],
      },
      params: {
        prompt: 'что в id?', cols: 2, file: 'FilmPage.tsx',
        items: [
          ['// маршрут film/:id\n// адрес /film/2\nconst { id } = useParams();', '"2"', 'string', 'Что в `id`?', 'Адрес это текст, поэтому всё из него приходит строкой.'],
          ['// маршрут film/:id\n// адрес /film/shrek\nconst { id } = useParams();', '"shrek"', 'string', 'Что в `id`?', '`:id` подходит под любое слово, не только под число.'],
          ['// маршрут film без :id\n// адрес /film\nconst { id } = useParams();', 'undefined', 'undefined', 'Что в `id`?', 'Параметр появляется, только если он объявлен в path через двоеточие.'],
          ['const id = "2";\nconsole.log(2 === id, 2 === Number(id));', 'false true', 'boolean', 'Что выведется?', 'Строка "2" и число 2 строго не равны. `Number(id)` делает из строки число.'],
        ],
      },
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

    slides: [
      { self: 'Тема урока: страницы в React. Адрес выбирает экран, общая шапка у всех страниц, номер товара в адресе, переход из кода и сортировка в адресе.\n\nНа обложке пять умений: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1,
        notes: 'Прочитайте вслух пять пунктов. До сих пор приложение было одним экраном. Сегодня у него появятся страницы со своими адресами, как у настоящего магазина: каталог, товар, корзина.' },
      { self: 'Разминка по урокам JavaScript: find возвращает первый подходящий элемент или undefined, если такого нет. Строгое === сравнивает и значение, и тип.\n\nСегодня номер товара придёт из адреса строкой, и эта ловушка встретится снова.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>find</em>', lead: 'JavaScript #13: find ищет первый подходящий.', minutes: 2,
        code: 'const drinks = [\n  { id: 1, title: "Латте" },\n  { id: 2, title: "Раф" },\n];\nconst drink = drinks.find((d) => d.id === "2");\nconsole.log(drink);', question: 'Что выведется?',
        choices: ['undefined', '{ id: 2, title: "Раф" }', '"Раф"', 'Ошибка'], correct: 0,
        explain: 'В данных id это число 2, а ищем строку "2". Строгое === сравнивает и тип, поэтому совпадений нет. Сегодня номер товара придёт из адреса строкой.',
        notes: 'Голосование. Если многие выбрали «Раф», напишите на доске 2 === "2" и спросите, что выведется.' },
      { self: 'Разминка по уроку React #6: без preventDefault браузер перезагружает страницу, и состояние React пропадает.\n\nСегодня то же с переходами: обычная ссылка перезагружает страницу, а Link нет.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>перезагрузку</em>',
        lead: 'Урок React #6: форма без preventDefault.', minutes: 2, code: '<form onSubmit={() => setSent(true)}>\n  <button>Заказать</button>\n</form>',
        question: 'Что будет с состоянием после нажатия?', choices: ['Пропадёт: страница перезагрузится', 'sent станет true и останется', 'Ничего не произойдёт', 'React покажет ошибку'], correct: 0,
        explain: 'Перезагрузка запускает приложение заново: всё состояние пропадает. Поэтому между страницами переходят без перезагрузки.',
        notes: 'Голосование. Мостик: «сегодня та же беда с обычной ссылкой».' },
      { self: 'Страницы в React похожи на каналы телевизора: телевизор один, а номер канала выбирает передачу. Переключили канал, и телевизор не выключился.\n\nУ сайта номер канала это адрес: он выбирает компонент, а страница не перезагружается. Поэтому состояние, например корзина, остаётся.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'React Router: <em>адрес выбирает экран</em>',
        lead: 'Как каналы одного телевизора.', minutes: 2, notes: 'Без кода. Спросите: «когда переключаете канал, телевизор выключается и включается заново?» Нет, и громкость та же. Так работает Link: меняется только экран.' },

      // ── тема 1: маршруты
      { self: 'Новая запись: Route связывает адрес страницы с компонентом. Подумайте, что нарисуется на каждом адресе, и только потом откройте карточку.',
        type: 'guess', demo: 'routes', tag: 'как думаете', section: 'Маршруты', title: 'Что <em>на экране</em>?', lead: 'Новое: Route связывает адрес с компонентом.', minutes: 2,
        notes: 'Пусть 2–3 человека скажут версию до открытия. Главный вопрос на каждой карточке: «какой путь совпал с адресом?»' },
      { self: 'Routes смотрит на адрес и выбирает из списка Route тот, чей path совпал. На экране рисуется его element. Маршрут со звёздочкой ловит адреса, для которых страницы нет.\n\nПереходят по Link: он меняет адрес без запроса к серверу, страница не перезагружается. BrowserRouter, который следит за адресной строкой, уже стоит в main.tsx проекта.',
        id: 'spa', focus: [[6, 10], [9, 9], [4, 5]], type: 'theory', tag: 'тема 1 из 5', section: 'Маршруты', title: 'Маршруты <em>и Link</em>',
        lead: 'Адрес выбирает компонент.', minutes: 3, file: 'App.tsx',
        code: 'function App() {\n  return (\n    <>\n      <Link to="/">Главная</Link>\n      <Link to="/menu">Меню</Link>\n      <Routes>\n        <Route path="/" element={<Home />} />\n        <Route path="/menu" element={<Menu />} />\n        <Route path="*" element={<NotFound />} />\n      </Routes>\n    </>\n  );\n}',
        items: [['Route', 'Пара «адрес → компонент»: на /menu рисуется `<Menu />`.', 'route — маршрут'], ['path="*"', 'Ловит адреса без своего маршрута: «не найдено».', 'catch-all — маршрут «всё остальное»'], ['Link', 'Меняет адрес без перезагрузки страницы.', 'SPA — одностраничное приложение']],
        notes: 'Скажите: BrowserRouter уже стоит в main.tsx, его не трогаем. Покажите во вкладке Network (сеть): по Link новых запросов нет.' },
      { self: 'Проверьте себя: корзина лежит в состоянии App. Перешли в корзину по обычной ссылке a href. Что с корзиной?', type: 'quiz', vote: true,
        tag: 'проверка', section: 'Маршруты', title: 'a href <em>или Link</em>?', lead: 'Корзина в состоянии App.', minutes: 2,
        code: '<a href="/cart">Корзина</a>', question: 'Что будет с корзиной после перехода?',
        choices: ['Пропадёт: страница перезагрузится', 'Останется: React помнит состояние', 'Останется только последний товар', 'Откроется страница «не найдено»'], correct: 0,
        explain: 'По a href браузер просит у сервера страницу заново: приложение запускается с нуля, состояние пустое. Link меняет адрес без перезагрузки.',
        notes: 'Голосование. Потом покажите вживую: положите товар в корзину и перейдите по a href, счётчик обнулится.' },

      // ── тема 2: каркас
      { self: 'Проверьте себя до объяснения: один Route вложили в другой. Где нарисуется Menu?', type: 'quiz', vote: true, tag: 'как думаете', section: 'Каркас',
        title: 'Route <em>внутри Route</em>', lead: 'Вложенный маршрут.', minutes: 1.5,
        code: '<Route path="/" element={<Layout />}>\n  <Route path="menu" element={<Menu />} />\n</Route>', question: 'Где нарисуется Menu на адресе /menu?',
        choices: ['Внутри Layout, на отведённом месте', 'Вместо Layout, шапка пропадёт', 'Под Layout, отдельным блоком', 'Нигде: Route в Route не работает'], correct: 0,
        explain: 'Вложенный маршрут рисуется внутри родителя, там, где он поставил Outlet. Шапка и меню Layout остаются на месте.',
        notes: 'Голосование до объяснения. Напомните React #2: children тоже рисуется внутри другого компонента.' },
      { self: 'Шапку и меню пишут один раз в компоненте Layout. Место для страницы отмечают `<Outlet />`: туда React Router рисует вложенный маршрут.\n\nМаршруты страниц вкладывают в маршрут каркаса. `index` это страница по адресу самого каркаса, «/».\n\nВнутри element стоит обычный компонент, поэтому пропсы ему передают как всегда: `element={<Menu city={city} />}`.\n\nNavLink это Link, который на своей странице получает класс active: по нему CSS подсвечивает пункт меню.',
        id: 'layout', focus: [[6, 6], [11, 13], [4, 5]], type: 'theory', tag: 'тема 2 из 5', section: 'Каркас', title: 'Общий каркас: <em>Outlet</em>',
        lead: 'Шапка одна, страницы меняются.', minutes: 3, file: 'App.tsx',
        code: 'function Layout() {\n  return (\n    <main>\n      <NavLink to="/">Главная</NavLink>\n      <NavLink to="/menu">Меню</NavLink>\n      <Outlet />   {/* сюда страница */}\n    </main>\n  );\n}\n\n<Route path="/" element={<Layout />}>\n  <Route index element={<Home />} />\n  <Route path="menu" element={<Menu />} />\n</Route>',
        items: [['Outlet', 'Здесь рисуется вложенная страница.', 'nested routes — вложенные маршруты'], ['index', 'Страница по адресу каркаса «/».', 'index route — по умолчанию'], ['NavLink', 'Сама получает класс active на своей странице.', 'active link — активная ссылка']],
        notes: 'Спросите: «что будет без Outlet?» Шапка видна, страница пустая. Скажите вслух: внутри element обычный компонент, пропсы ему передают как всегда, например element={<Menu city={city} />}. Дома так корзина попадёт в шапку и на страницы. В практике у «Главной» стоит end («только точный адрес»): в React Router 6.28 «/» и без него горит только на главной, end ничего не ломает. Там же useLocation: он даёт текущий адрес, шаг расписан в ТЗ.' },
      { self: 'Попробуйте сами: в каркасе отметьте место для страницы и сделайте главную страницей по умолчанию.', type: 'try', tag: 'пропуски',
        section: 'Каркас', title: 'Соберите <em>каркас</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// каркас Layout:\n//   шапка и меню на всех страницах\n//   страница рисуется под меню\n//   по адресу «/» страница Home']],
        file: 'App.tsx', task: 'Что вписать вместо каждого ___?',
        how: 'function Layout() {\n  return (\n    <main>\n      <Nav />\n      <___ />\n    </main>\n  );\n}\n\n<Route path="/" element={<Layout />}>\n  <Route ___ element={<Home />} />\n</Route>',
        answer: 'function Layout() {\n  return (\n    <main>\n      <Nav />\n      <Outlet />\n    </main>\n  );\n}\n\n<Route path="/" element={<Layout />}>\n  <Route index element={<Home />} />\n</Route>',
        lines: [['<Outlet />', 'место для вложенной страницы.'], ['index', 'страница по адресу каркаса «/».']],
        notes: 'Доп. вопрос: «а без Outlet?» Шапка видна, а страница пустая.' },

      // ── тема 3: параметр :id
      { self: 'Новое: часть пути с двоеточием, `:id`, и функция useParams, которая читает её из адреса. Подумайте, что лежит в id, и только потом откройте карточку.',
        type: 'guess', demo: 'params', tag: 'как думаете', section: 'Параметры', title: 'Что <em>в id</em>?', lead: 'Новое: :id в пути, useParams() читает его из адреса.', minutes: 2,
        notes: 'Главный вопрос: «строка или число?» Последняя карточка повторяет разминку: строка "2" и число 2 строго не равны.' },
      { self: 'Часть пути с двоеточием, `:id`, это параметр: на её месте может стоять любое значение. Один маршрут обслуживает все фильмы: /film/1, /film/2 и дальше.\n\n`useParams()` отдаёт параметр строкой, поэтому ищем фильм через `Number(id)`.\n\nАдрес человек может набрать руками любой. Если фильм не нашёлся, find вернёт undefined: показываем «Такого фильма нет».',
        id: 'params', focus: [[1, 2], [5, 8], [9, 9]], type: 'theory', tag: 'тема 3 из 5', section: 'Параметры', title: 'Параметр <em>:id</em>',
        lead: 'Одна страница на все фильмы.', minutes: 3, file: 'FilmPage.tsx',
        code: '<Route path="film/:id"\n       element={<FilmPage />} />\n\nfunction FilmPage() {\n  const { id } = useParams();   // "2": строка\n  const film = films.find(\n    (f) => f.id === Number(id)\n  );\n  if (!film) return <p>Такого фильма нет</p>;\n  return <h2>{film.title}</h2>;\n}\n\n// в афише: ссылка на каждый фильм\n<Link to={"/film/" + f.id}>{f.title}</Link>',
        items: [[':id', 'На этом месте адреса любое значение.', 'dynamic segment — параметр пути'], ['Number(id)', 'Из адреса строка, в данных число.', 'string — строка'], ['Не найден', 'Адрес набирают любой: проверяем фильм.', 'not found — не найдено']],
        notes: 'Покажите вживую: откройте /film/999, страница говорит «Такого фильма нет» и не падает. Спросите: «почему не сработала звёздочка?» Путь film/:id совпал, фильма просто нет в данных.' },
      { optional: true, self: 'Пройдите по шагам: какой адрес набрали, какой маршрут подошёл, что нарисовалось и был ли запрос к серверу.\n\nНа последнем шаге обычная ссылка a href: страница перезагрузилась, и состояние пропало.', type: 'router', tag: 'адрес', section: 'Параметры', title: 'Адрес → <em>маршрут</em> → экран', lead: 'Нажимайте «Следующий шаг»: какой маршрут подошёл и был ли запрос.', minutes: 3, steps: R.length, notes: 'Показ всех трёх тем разом. На последнем шаге a href: покажите вживую, что корзина в состоянии обнулилась.' },
      { self: 'Попробуйте сами: страница напитка находит его по id из адреса.', type: 'try', tag: 'пропуски', section: 'Параметры',
        title: 'Найдите <em>по адресу</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// страница напитка /menu/:id\n//   id из адреса\n//   у напитков id числом\n//   не нашли: «Нет такого напитка»']],
        file: 'DrinkPage.tsx', task: 'Что вписать вместо каждого ___?',
        how: 'const { id } = ___();\nconst drink = drinks.find((d) => d.id === ___(id));\nif (!drink) return <p>Нет такого напитка</p>;',
        answer: 'const { id } = useParams();\nconst drink = drinks.find((d) => d.id === Number(id));\nif (!drink) return <p>Нет такого напитка</p>;',
        lines: [['useParams()', 'параметры из адреса.'], ['Number(id)', 'из адреса пришла строка, а id в данных число.']],
        notes: 'Доп. вопрос: «а d.id === id?» Число и строка не равны: find вернёт undefined. Это шаги 4–5 практики.' },

      // ── тема 4: переход из кода
      { self: 'Проверьте себя до объяснения: заказ оформлен, человека нужно отправить на страницу «Спасибо». Как сделать переход из кода?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Переходы', title: 'Переход <em>из кода</em>', lead: 'После оформления заказа.', minutes: 1.5,
        code: 'function order() {\n  console.log("Заказ принят");\n  // перейти на /thanks\n}', question: 'Как перейти на /thanks без перезагрузки?',
        choices: ['navigate("/thanks") из useNavigate', 'location.href = "/thanks"', '<Link to="/thanks"> внутри функции', 'window.location.reload()'], correct: 0,
        explain: 'Link это ссылка, её нажимает человек. Из кода переходят функцией navigate. location.href и reload перезагрузят страницу.',
        notes: 'Голосование до объяснения.' },
      { self: '`useNavigate()` даёт функцию `navigate`. Её вызывают в коде, когда переход зависит от действия: заказ принят, оплата прошла, человек вошёл.\n\n`navigate("/thanks")` открывает страницу «Спасибо» без перезагрузки. `navigate(-1)` возвращает на прошлую страницу, как стрелка «назад» в браузере.',
        id: 'navigate', focus: [[2, 2], [4, 7], [3, 3]], type: 'theory', tag: 'тема 4 из 5', section: 'Переходы', title: 'useNavigate: <em>переход из кода</em>',
        lead: 'Link нажимает человек, navigate вызывает код.', minutes: 3, file: 'DrinkPage.tsx',
        code: 'function DrinkPage() {\n  const navigate = useNavigate();\n  const back = () => navigate(-1);\n  function order() {\n    console.log("Заказ принят");\n    navigate("/thanks");\n  }\n  return (\n    <div>\n      <button onClick={back}>← Назад</button>\n      <button onClick={order}>Заказать</button>\n    </div>\n  );\n}',
        items: [['useNavigate()', 'Даёт функцию navigate.', 'programmatic navigation — переход из кода'], ['navigate("/thanks")', 'Переход после действия: заказ, оплата, вход.', 'redirect — перенаправление'], ['navigate(-1)', 'Шаг назад, как стрелка браузера.', 'history — история переходов']],
        notes: 'Спросите: «почему тут не Link?» Переход случается после кода: сначала заказ, потом «Спасибо». Это шаги 7–8 практики.' },
      { self: 'Попробуйте сами: после записи на курс поле с именем очищается, и человек попадает на страницу «Спасибо».', type: 'try', tag: 'пропуски', section: 'Переходы',
        title: 'Запишите <em>на курс</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// кнопка «Записаться»:\n//   вывести имя в консоль\n//   очистить поле с именем\n//   перейти на /thanks']],
        file: 'SignUp.tsx', task: 'Что вписать вместо каждого ___?',
        how: 'const navigate = ___();\n\nfunction signUp() {\n  console.log("Записали: " + name);\n  setName("");\n  ___("/thanks");\n}',
        answer: 'const navigate = useNavigate();\n\nfunction signUp() {\n  console.log("Записали: " + name);\n  setName("");\n  navigate("/thanks");\n}',
        lines: [['useNavigate()', 'даёт функцию перехода.'], ['navigate("/thanks")', 'после записи открывает «Спасибо» без перезагрузки.']],
        notes: 'Доп. вопрос: «а location.href = "/thanks"?» Страница перезагрузится, всё состояние приложения пропадёт.' },

      // ── тема 5: сортировка в адресе
      { self: 'Проверьте себя до объяснения: сортировка лежит в useState. Нажали «Сначала новые» и отправили другу ссылку из адресной строки. Что увидит друг?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Адрес-фильтр', title: 'Ссылка <em>другу</em>', lead: 'Сортировка в состоянии.', minutes: 1.5,
        code: 'const [sort, setSort] = useState("name");\n\n<button onClick={() => setSort("year")}>\n  Сначала новые\n</button>', question: 'Как друг увидит список фильмов?',
        choices: ['В обычном порядке, как при открытии', 'Сначала новые, как у вас', 'Пустой список без фильмов', 'Страницу «не найдено»'], correct: 0,
        explain: 'Состояние живёт только в открытой вкладке, адрес не поменялся. Чтобы выбор попал в ссылку, его кладут в адрес: ?sort=year.',
        notes: 'Голосование до объяснения. Мостик: «как положить выбор в адрес?»' },
      { self: 'Часть адреса после знака вопроса, например `?sort=year`, это параметры поиска. Их читает и меняет useSearchParams: он похож на useState, только значение лежит в адресе.\n\n`params.get("sort")` отдаёт строку или null, если параметра нет. `setParams({ sort: "year" })` меняет адрес без перезагрузки, `setParams({})` убирает параметры.\n\nТакую ссылку можно отправить: у друга фильмы откроются в том же порядке.',
        id: 'search', focus: [[2, 3], [4, 6], [7, 7]], type: 'theory', tag: 'тема 5 из 5', section: 'Адрес-фильтр', title: 'Сортировка <em>в адресе</em>',
        lead: 'Как useState, только значение в адресе.', minutes: 3, file: 'Films.tsx',
        code: 'function Films() {\n  const [params, setParams] = useSearchParams();\n  const sort = params.get("sort");  // или null\n  const list = sort === "year"\n    ? [...films].sort((a, b) => b.year - a.year)\n    : films;\n  const fresh = () => setParams({ sort: "year" });\n  return (\n    <>\n      <button onClick={fresh}>Новые</button>\n      {list.map((f) => <p key={f.id}>{f.title}</p>)}\n    </>\n  );\n}',
        items: [['params.get', 'Строка после ?sort= или null.', 'query — параметры адреса'], ['Копия', 'Сортируем копию, исходный массив не трогаем.', 'spread — копия массива'], ['setParams', 'Меняет адрес: /?sort=year. Ссылкой можно поделиться.', 'URL — адрес страницы']],
        notes: 'Покажите: нажмите «Новые», скопируйте адрес в новую вкладку, порядок тот же. setParams заменяет все параметры сразу: если их два, меняют копию (слайд «Почему не так?»).' },
      { optional: true, self: 'Проверьте себя: открыли /menu без параметров. Что вернёт params.get("sort")?', type: 'quiz', vote: true, tag: 'проверка', section: 'Адрес-фильтр',
        title: 'Параметра <em>нет</em>', lead: 'Адрес /menu без ?sort.', minutes: 1.5,
        code: 'const [params] = useSearchParams();\nconst sort = params.get("sort");', question: 'Что в sort на адресе /menu?',
        choices: ['null', '""', 'undefined', '"year"'], correct: 0,
        explain: 'get возвращает null, если такого параметра в адресе нет. Значение по умолчанию пишут так: params.get("sort") ?? "name".',
        notes: 'Голосование.' },
      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Смотрим адрес и что нарисовалось.', minutes: 3,
        notes: 'Каждый раз спрашивайте: «какой адрес? какой маршрут подошёл?»' },
      { type: 'type', project: 'Сайт группы «Тоо Жели»', tag: 'проект урока', section: 'Практика', title: 'Сайт группы <em>«Тоо Жели»</em>', lead: 'Печатаете код и сразу видите, как он работает.', minutes: 15, self: 'Нажмите «Собрать проект»: код печатают поверх бледного образца, каждый шаг сразу работает. Внизу сайта виден его адрес: следите, как он меняется. Пятый шаг на странице не виден: он читает цвет света из адреса. В конце проект можно скачать.', notes: 'Каждый печатает в своём темпе. На слайде видно, сколько собрал каждый. Ждать всех не нужно: не успели, продолжат дома с того же места. Кто закончил, пусть найдёт в коде Outlet, useParams и setParams и скажет, что каждый делает с адресом.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm run dev. В конце npm run check: 0 ошибок.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>сайт кофейни</em>',
        lead: 'Главная, меню, страница напитка и «Спасибо за заказ».', minutes: 25, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nДальше самостоятельная работа. Домашнее задание ждёт в кабинете.',
        type: 'end', section: 'Итог', minutes: 3,
        notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное. Дальше хакатон.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: блог. Список статей, страница статьи по id из адреса и страница «не найдено».\n\nПосле каждого шага сохраняйте файл и смотрите страницу. В конце npm run check: 0 ошибок.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>блог</em>', lead: 'Список статей и страница статьи.',
        minutes: 15, notes: 'Для тех, кто сделал практику урока раньше. Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'Состояние пропало', problem: 'Перешли в корзину по ссылке, и корзина обнулилась.', ask: 'Что делает обычный <a href>?', bad: '<a href="/cart">Корзина</a>\n// корзина обнулилась', good: '<Link to="/cart">Корзина</Link>', why: 'По <a href> браузер перезагружает страницу, React запускается заново.' },
      { title: 'Фильм не находится', problem: 'Хотели найти фильм по id из адреса, а find ничего не находит.', ask: 'Какого типа id из useParams?', bad: 'const { id } = useParams();\nfilms.find((f) => f.id === id);', good: 'films.find((f) => f.id === Number(id));', why: 'Параметр из адреса это строка. TypeScript подчеркнёт сравнение number и string.' },
      { title: '/menu/menu/2', problem: 'На странице /menu кликнули «Раф», а адрес стал /menu/menu/2.', ask: 'Что значит путь без / в начале?', bad: '// мы на странице /menu\n<Link to="menu/2">Раф</Link>\n// → /menu/menu/2', good: '<Link to="/menu/2">Раф</Link>\n// или to={"/menu/" + d.id}', why: 'Путь без «/» в начале относительный: он прибавляется к текущему маршруту.' },
      { title: 'Пустая страница', problem: 'Перешли на /menu, шапка видна, а страница под ней пустая.', ask: 'Где рисуется вложенный маршрут?', bad: '<Route path="/" element={<Layout />}>\n  <Route path="menu" … />\n</Route>\n// в Layout нет <Outlet />', good: 'function Layout() {\n  return <main><header>…</header><Outlet /></main>;\n}', why: 'Вложенный маршрут рисуется там, где стоит Outlet.' },
      { title: 'Пункт меню не горит', problem: 'В CSS есть .active, а «Меню» в шапке не подсвечено на странице /menu.', ask: 'Кто ставит класс active?', bad: '<Link to="/menu">Меню</Link>', good: '<NavLink to="/menu">Меню</NavLink>', why: 'Класс active на своей странице получает только NavLink. Link его не ставит.' },
      { title: 'useParams пустой', problem: 'Хотели id фильма из адреса, а useParams().id это undefined.', ask: 'Объявлен ли параметр в path?', bad: '<Route path="film" element={<FilmPage />} />\n// useParams().id → undefined', good: '<Route path="film/:id" element={<FilmPage />} />', why: 'Параметр появляется, только если он объявлен в path через двоеточие.' },
      { title: 'Сортировка пропала', problem: 'Адрес /?sort=price&category=hot. Выбрали холодные напитки, а сортировка сбросилась.', ask: 'Что setParams делает с остальными параметрами?', bad: 'setParams({ category: "cold" });\n// → /?category=cold', good: 'const next = new URLSearchParams(params);\nnext.set("category", "cold");\nsetParams(next);\n// → /?sort=price&category=cold', why: 'setParams с объектом заменяет все параметры. Копия params сохраняет остальные, меняется только category.' },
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
      ['Параметры поиска', 'query string', '«квери»', '?sort=year'],
      ['Переход из кода', 'programmatic navigation', '«навигейт»', 'navigate("/")'],
      ['Вложенные маршруты', 'nested routes', '«вложенные»', 'Route в Route'],
      ['Страница по умолчанию', 'index route', '«индекс»', '<Route index />'],
      ['Маршрут «всё остальное»', 'catch-all', '«звёздочка»', 'path="*"'],
      ['История переходов', 'history', '«хистори»', 'navigate(-1)'],
    ],

    summary: [
      ['Маршруты', 'routes', ['`<Routes>` и `<Route path element>`.', 'BrowserRouter уже в main.tsx.', '`path="*"`: «не найдено», если ничего не подошло.']],
      ['Ссылки', 'links', ['`<Link to="/menu">`: без перезагрузки.', '`<NavLink>`: класс active на своей странице.', '`end` у NavLink: горит только на точном адресе.']],
      ['Каркас', 'layout', ['Route внутри Route.', 'Вложенная страница в `<Outlet />`.', '`index`: страница по адресу каркаса.']],
      ['Параметры', ':id', ['`path="film/:id"`.', '`const { id } = useParams()`.', 'Строка: `Number(id)`, проверка «не найден».']],
      ['Переходы', 'navigate', ['`const navigate = useNavigate()`.', '`navigate("/thanks")`, `navigate(-1)`.', 'После заказа, оплаты, входа.']],
      ['Адрес-фильтр', '?sort', ['`useSearchParams()`.', '`params.get("sort")`: строка или null.', '`setParams({ sort: "year" })`, `setParams({})`.']],
    ],
    exceptions: [
      '`<a href>` перезагружает страницу: состояние пропадает.',
      'useParams всегда отдаёт строки: Number(id).',
      'Адрес можно ввести любой: проверяйте «не найдено».',
      'Нет `<Outlet />` в Layout: вложенные страницы не видны.',
      'NavLink без end горит и на вложенных адресах: «Меню» на /menu/2.',
      'Порядок Route не влияет: выбирается самый точный путь, «*» срабатывает, если ничего не подошло.',
      'Хуки (useParams, useNavigate) вызывают до раннего return.',
      'params.get(…) возвращает null, если параметра нет.',
      'setParams с объектом заменяет все параметры: чтобы сохранить остальные, меняют копию.',
      'Состояние, нужное нескольким страницам, держат выше Routes (в App) и передают пропсами: `element={<Menu city={city} />}`.',
      'Vite в режиме разработки отдаёт index.html на любой путь: так и нужно.',
    ],
  };
})();
