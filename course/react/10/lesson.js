/* React #10. Оптимизация и useRef
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0.
   23.12 (Кирилл: «чтобы темы понятно разбирались даже для новичка», «минимум 5 нужных кусков кода»): пять тем вместо четырёх,
   useMemo отдельно от memo и useCallback (раньше три новых слова на одном слайде); код тем как в практике (filterProducts,
   кнопка «Тема»), замер через console.time вместо кода из одних комментариев; «Показать ещё» из домашнего задания в теме замера. */
(() => {
  const PLAIN = 'function ProductList({ items, onPick }: Props) {\n  return <ul>{items.map((p) => <Row key={p.id} p={p} onPick={onPick} />)}</ul>;\n}\nfunction App() {\n  const [query, setQuery] = useState("");\n  const [dark, setDark] = useState(false);\n  const picks = useRef(0);\n  const visible = filterProducts(products, query);\n  const onPick = () => { picks.current += 1; };\n  return (\n    <main className={dark ? "dark" : ""}>\n      <button onClick={() => setDark(!dark)}>Тема</button>\n      <SearchBox value={query} onChange={setQuery} />\n      <ProductList items={visible} onPick={onPick} />\n    </main>\n  );\n}';
  const FINAL = 'const ProductList = memo(function ProductList({ items, onPick }: Props) {\n  return <ul>{items.map((p) => <Row key={p.id} p={p} onPick={onPick} />)}</ul>;\n});\nfunction App() {\n  const [query, setQuery] = useState("");\n  const [dark, setDark] = useState(false);\n  const picks = useRef(0);\n  const visible = useMemo(() => filterProducts(products, query), [query]);\n  const onPick = useCallback(() => { picks.current += 1; }, []);\n  return (\n    <main className={dark ? "dark" : ""}>\n      <button onClick={() => setDark(!dark)}>Тема</button>\n      <SearchBox value={query} onChange={setQuery} />\n      <ProductList items={visible} onPick={onPick} />\n    </main>\n  );\n}';
  // n: r — перерисован, s — пропущен, i — не трогали
  const S = [
    { code: PLAIN, line: [6, 8, 12], ev: 'клик «Тема»', n: ['r', 'r', 'r'], filter: 1, picks: 0, cmp: null,
      say: 'Нажали «Тема»: App перерисовался, а с ним по умолчанию ВСЕ дети. Фильтр по 2000 товаров тоже отработал заново, хотя поиск тот же.', term: 're-render — перерисовка' },
    { code: FINAL, line: [8], ev: 'клик «Тема»', n: ['r', 'r', 'r'], filter: 0, picks: 0, cmp: [true, false],
      say: '`useMemo`: фильтр не пересчитан, массив тот же. Но список всё равно перерисован: без memo React props не сравнивает.', term: 'useMemo — запомнить значение' },
    { code: FINAL, line: [1, 3], ev: 'клик «Тема»', n: ['r', 'r', 'r'], filter: 0, picks: 0, cmp: [true, false],
      say: '`memo` сравнивает props: items тот же ✓, а onPick новая функция ✗, потому что каждая отрисовка App создаёт новую стрелку. Перерисован.', term: 'memo — сравнить props' },
    { code: FINAL, line: [9, 14], ev: 'клик «Тема»', n: ['r', 'r', 's'], filter: 0, picks: 0, cmp: [true, true],
      say: '`useCallback` отдаёт ту же функцию. Все props равны → список пропущен. SearchBox без memo, поэтому он перерисован.', term: 'useCallback — запомнить функцию' },
    { code: FINAL, line: [5, 8, 13, 14], ev: 'ввели «лам»', n: ['r', 'r', 'r'], filter: 1, picks: 0, cmp: [false, true],
      say: 'Изменился query → useMemo пересчитал → новый массив → список перерисован. Так и надо: данные поменялись.', term: 'dependencies — зависимости' },
    { code: FINAL, line: [7, 9], ev: 'выбрали товар', n: ['i', 'i', 'i'], filter: 0, picks: 1, cmp: null,
      say: '`picks.current += 1`: значение в ref изменилось, а перерисовки НЕТ. Так хранят счётчики, id таймеров и ссылки на элементы.', term: 'useRef — коробка без перерисовки' },
  ];
  const NAMES = ['App', 'SearchBox', 'ProductList'];
  const LBL = { r: 'перерисован', s: 'пропущен', i: '—' };

  window.LESSON = {
    track: 'react', n: 10, title: 'Оптимизация и useRef', standard: 2,
    methods: ['useRef', 'useMemo', 'useCallback', 'memo', 'useEffect', 'useState', 'focus', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'],
    materials: {
      joint: { title: 'Практика: каталог без лишней работы', files: ['src/App.tsx', 'src/data.ts', 'package.json'] },
      solo: { title: 'Дополнительно: секундомер', files: ['src/App.tsx', 'package.json'] },
      homework: { title: 'Домашнее задание: быстрый поиск', files: ['src/App.tsx', 'src/data.ts', 'package.json'] },
    },
    platform: {
      homework: `«Быстрый поиск»

Поиск по библиотеке из 5000 книг, который не тормозит: он ждёт паузу в вводе, помнит отобранное и не рисует лишнего. Ещё избранное со звёздами и клавиша «/», как на больших сайтах.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm run dev, потом откройте адрес из терминала.
4. Код пишите в конце src/App.tsx, под строкой «ВАШ КОД». Подсказок с кодом нет: почти всё вы уже делали на уроке, новое названо прямо в шаге.
5. Проверка типов: npm run check, должно быть 0 ошибок.

Что нужно сделать (9 шагов):
• шаг 1: курсор сразу в поле;
• шаг 2: отбор книг по названию и автору, который запоминается;
• шаг 3: поиск после паузы в 300 мс;
• шаги 4 и 5: первые 20 строк и «Показать ещё»;
• шаг 6: избранное со звёздами;
• шаги 7 и 8: панель избранного, которая не рисуется зря, и кнопка «Очистить»;
• шаг 9: клавиша «/» ставит курсор в поиск.
Бонус по желанию: Escape очищает поиск.

В конце App.tsx письменно ответьте на 3 вопроса.
Если что-то забыли, откройте презентацию урока или шпаргалку SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Хранить элемент страницы или значение в useRef', 'ref', 'В `.current` лежит элемент или число, экран от него не меняется'],
        ['Запомнить тяжёлый расчёт через useMemo', 'usememo', '`useMemo` считает заново, только когда изменились зависимости'],
        ['Пропустить лишнюю перерисовку списка', 'memo', '`memo` сравнивает props, `useCallback` держит ту же функцию'],
        ['Отложить поиск до паузы в вводе', 'debounce', '`setTimeout` в эффекте, а очистка отменяет прошлый таймер'],
        ['Найти медленное место замером', 'measure', '`console.time` меряет расчёт, Profiler меряет отрисовку'],
      ],
    },
    end: {
      next: 'React #11: Redux Toolkit, одно хранилище для всего приложения.',
    },

    // «Без кода» (шаблон движка scene): табло в зале перерисовывается для всех гостей (состояние), блокнот кассира помнит
    // свои пометки, и табло от них не меняется (useRef). Пометки кассира те же, что в коде темы: счётчик и время напоминания
    scene: { main: { steps: [
      { art: 'board', label: 'Табло в зале', screen: true, title: 'ЗАКАЗЫ', rows: [['Готовится', '4'], ['Готово', '12']], say: 'Табло в зале показывает заказы. Заказ готов, число поменяли, и табло перерисовалось для всех гостей.' },
      { art: 'notebook', label: 'Блокнот кассира', title: 'БЛОКНОТ', rows: [['Чеков за смену', '37'], ['Напомнить', '18:00']], edit: 1, say: 'Кассир считает чеки в своём блокноте. Дописал 37, а табло в зале осталось прежним: гостям это не нужно.' },
      { art: 'editor', label: 'В React', ok: true, lines: ['const presses = useRef(0);', 'presses.current += 1;'], bad: [2, 0, 15], tip: 'экран не обновится', say: 'Табло это useState: поменяли, экран перерисовался. Блокнот это useRef: значение хранится, экран не трогается.' },
    ], sum: 'useState меняет экран, а useRef помнит значение без перерисовки.', term: 'ref — ссылка, коробка с полем current' } },

    views: {
      // Кто перерисовался и почему
      memo(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, S.length - 1)), t = S[i];
        const node = (k) => '<div class="mo-node ' + t.n[k] + '"><b>' + NAMES[k] + '</b><span>' + LBL[t.n[k]] + '</span></div>';
        const cmp = t.cmp ? '<div class="mo-cmp"><span class="caps">memo сравнивает props ProductList</span>' + [['items', t.cmp[0]], ['onPick', t.cmp[1]]].map(([k, ok]) => '<div class="' + (ok ? 'ok' : 'bad') + '"><code>' + k + '</code><b>' + (ok ? 'тот же ✓' : 'новый ✗') + '</b></div>').join('') + '</div>'
          : '<div class="mo-cmp mute"><span class="caps">сравнение props</span><div><code>' + (i === 0 ? 'без memo не сравнивает' : 'отрисовки нет') + '</code></div></div>';
        return '<div class="pair mo-pair"><div class="pane left"><div class="pane-heading"><span>' + (t.code === PLAIN ? 'App.tsx — без оптимизаций' : 'App.tsx — с оптимизацией') + '</span><span>ШАГ ' + (i + 1) + ' / ' + S.length + '</span></div>' + h.codeWindow(t.code, { active: t.line }) + h.stepButtons(i, S.length) + '</div>'
          + '<div class="pane right"><div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>'
          + '<div class="mo-ev">' + h.esc(t.ev) + '</div>'
          + '<div class="mo-tree">' + node(0) + '<div class="mo-fork"></div><div class="mo-kids">' + node(1) + node(2) + '</div></div>'
          + '<div class="mo-grid">' + cmp + '<div class="mo-count"><div><span class="caps">filterProducts</span><b class="' + (t.filter ? 'hot' : '') + '">' + (t.filter ? '×1: работал' : '×0: отдыхал') + '</b></div><div><span class="caps">picks.current</span><b class="' + (t.picks ? 'hot' : '') + '">' + t.picks + '</b></div></div></div></div></div>';
      },
    },

    slides: [
      { self: 'Тема урока: лишняя работа React и как её убрать. Храним значение без перерисовки, запоминаем расчёт и компонент, откладываем поиск до паузы и замеряем, что на самом деле тормозит.\n\nНа обложке пять умений: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1,
        notes: 'Прочитайте вслух пять пунктов. Главная мысль урока: перерисовка это нормально, ускоряют только то, что медленно, и только после замера.' },
      { self: 'Разминка по уроку React #3: сеттер перерисовывает компонент и всех его детей, даже если их props не менялись.\n\nСегодня научимся пропускать лишние перерисовки.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>перерисовку</em>', lead: 'Урок React #3: сеттер и дети.',
        minutes: 2,
        code: 'function App() {\n  const [dark, setDark] = useState(false);\n  console.log("App");\n  return <List />;\n}\nfunction List() {\n  console.log("List");\n  return <ul>…</ul>;\n}',
        question: 'Что появится в консоли после setDark(true)?', choices: ['Ничего', 'App', 'App, List', 'List'], correct: 2,
        explain: 'App перерисовался из-за состояния, а вместе с ним все его дети, в том числе List. Даже если List ничего не получил.', notes: 'Голосование. Перерисовка значит: React снова вызвал функцию компонента. Отсюда и вывод в консоли.' },
      { self: 'Разминка по уроку React #5: эффект возвращает функцию очистки. React вызовет её перед следующим запуском и когда компонент убрали.\n\nСегодня очистка отменит прошлый таймер поиска.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>очистку</em>', lead: 'Урок React #5: остановить таймер.',
        minutes: 2, code: 'useEffect(() => {\n  const id = setInterval(tick, 1000);\n  return ___;\n}, []);', question: 'Что вписать вместо ___?',
        choices: ['() => clearInterval(id)', 'clearInterval(id)', 'id', 'null'], correct: 0,
        explain: 'Эффект возвращает функцию: React вызовет её позже. clearInterval(id) без стрелки остановит таймер сразу.', notes: 'Голосование. Запомните ответ: в теме про отложенный поиск очистка понадобится снова.' },
      { self: 'Табло в зале кафе видят все гости: поменяли число, и табло перерисовалось. Это useState.\n\nБлокнот кассира видит только кассир: дописал число, а табло прежнее. Это useRef: значение хранится между отрисовками, а экран не меняется.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'useRef: <em>помнить без перерисовки</em>',
        lead: 'Табло в зале и блокнот кассира.', minutes: 2,
        notes: 'Без кода. На втором шаге спросите: «Нужно ли гостям видеть, сколько чеков пробил кассир?» Нет: это для блокнота. На третьем: «А номер готового заказа?» Да: это табло, то есть useState.' },
      { self: 'useRef создаёт коробку с одним полем `.current`. У коробки два применения.\n\nСсылка на элемент: `useRef(null)` и `ref={inputRef}` на теге. После показа React кладёт сам `<input>` в `inputRef.current`, и эффект ставит в него курсор.\n\nЗначение между отрисовками: `useRef(0)` для счётчика нажатий. Меняем `.current` напрямую, и экран не перерисовывается.',
        id: 'ref', focus: [[2, 5], [12, 12], [7, 10]], type: 'theory', tag: 'тема 1 из 5', section: 'useRef', title: 'useRef: <em>коробка без перерисовки</em>',
        lead: 'Элемент или значение.', minutes: 3, file: 'Search.tsx',
        code: 'function Search() {\n  const inputRef = useRef<HTMLInputElement>(null);\n  useEffect(() => {\n    inputRef.current?.focus();   // курсор сразу в поле\n  }, []);\n\n  const presses = useRef(0);\n  function onKey() {\n    presses.current += 1;   // экран не обновится\n  }\n\n  return <input ref={inputRef} onKeyDown={onKey} />;\n}',
        items: [['useRef(null)', 'После показа в `.current` лежит поле.', 'ref — коробка с current'], ['ref={inputRef}', 'Тег, который React положит в коробку.', 'DOM-элемент — тег на странице'], ['useRef(0)', 'Число: меняют `.current`, перерисовки нет.', 'mutable — можно менять']],
        notes: 'Связь с JS #14: там элемент искали через querySelector. В React его берут через ref. Спросите: «Почему ?. перед focus?» До показа в current лежит null.' },
      { self: 'Попробуйте сами: при открытии страницы курсор сразу в поле поиска.', type: 'try', tag: 'пропуски', section: 'useRef',
        title: 'Поставьте <em>фокус</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// поле поиска:\n//   ссылка на input в inputRef\n//   после первого показа\n//   курсор сразу в поле']], file: 'Search.tsx',
        task: 'Что вписать вместо каждого ___?',
        how: 'const inputRef = ___<HTMLInputElement>(null);\n\nuseEffect(() => {\n  inputRef.___?.focus();\n}, []);\n\n<input ___={inputRef} />',
        answer: 'const inputRef = useRef<HTMLInputElement>(null);\n\nuseEffect(() => {\n  inputRef.current?.focus();\n}, []);\n\n<input ref={inputRef} />',
        lines: [['useRef', 'коробка для ссылки на элемент.'], ['.current', 'в ней элемент после показа.'], ['ref={inputRef}', 'React положит сюда input.']],
        notes: 'Доп. вопрос: «Что будет, если забыть ref={inputRef} на теге?» В current так и останется null: ошибки нет благодаря ?., но и курсор не встанет.' },
      { self: 'Проверьте себя до объяснения: фильтр товаров написан прямо в теле компонента. Человек нажал кнопку «Тема», поиск не трогал. Сработает ли фильтр снова?',
        type: 'quiz', vote: true, tag: 'как думаете', section: 'useMemo', title: 'Фильтр <em>после «Темы»</em>', lead: 'Поиск не трогали.', minutes: 2,
        code: 'function Catalog() {\n  const [query, setQuery] = useState("");\n  const [dark, setDark] = useState(false);\n  const visible = filterProducts(products, query);\n  return <ProductList items={visible} />;\n}',
        question: 'После setDark(true) вызовется ли filterProducts?',
        choices: ['Да: функция компонента выполняется целиком', 'Нет: query не изменился', 'Да, но вернёт пустой список', 'Нет: React запомнит результат сам'], correct: 0,
        explain: 'setDark перерисовал Catalog, то есть React снова вызвал всю функцию. Строка с фильтром выполнилась тоже, и 2000 товаров перебраны зря.',
        notes: 'Голосование до объяснения. В практике это видно по консоли: при нажатии «Тема» снова появляется «Фильтруем».' },
      { self: 'Раньше вы писали расчёт прямо в теле компонента. Такая строка выполняется при каждой отрисовке, даже когда сменилась только тема.\n\nuseMemo получает функцию расчёта и список зависимостей. Первый раз он считает и запоминает результат. Дальше считает заново, только если изменилось что-то из списка, иначе отдаёт тот же массив.',
        id: 'usememo', focus: [[5, 6], [9, 10], [11, 11]], type: 'theory', tag: 'тема 2 из 5', section: 'useMemo', title: 'useMemo: <em>запомнить расчёт</em>',
        lead: 'Пересчёт при новом query.', minutes: 3, file: 'Catalog.tsx',
        code: 'function Catalog() {\n  const [query, setQuery] = useState("");\n  const [dark, setDark] = useState(false);\n\n  // было: фильтр при каждой отрисовке\n  // const visible = filterProducts(products, query);\n\n  // стало: фильтр, только когда изменился query\n  const visible = useMemo(\n    () => filterProducts(products, query),\n    [query]\n  );\n  return <ProductList items={visible} />;\n}',
        items: [['Было', 'Строка в теле работает на каждую отрисовку.', 're-render — перерисовка'], ['useMemo(() => …)', 'Вызывает расчёт и запоминает результат.', 'memoization — запоминание'], ['[query]', 'Как у useEffect. query тот же: массив прежний.', 'dependencies — зависимости']],
        notes: 'Подчеркните третий пункт: useMemo отдаёт тот же массив, а не копию. Это понадобится в следующей теме, когда memo будет сравнивать props.' },
      { self: 'Попробуйте сами: список дешёвых товаров считается заново, только когда изменилась предельная цена maxPrice.', type: 'try', tag: 'пропуски', section: 'useMemo',
        title: 'Запомните <em>расчёт</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// дешёвые товары:\n//   цена не выше maxPrice\n//   считать заново, только\n//   когда изменился maxPrice']], file: 'Catalog.tsx',
        task: 'Что вписать вместо каждого ___?',
        how: 'const cheap = ___(\n  () => products.filter((p) => p.price <= maxPrice),\n  ___\n);',
        answer: 'const cheap = useMemo(\n  () => products.filter((p) => p.price <= maxPrice),\n  [maxPrice]\n);',
        lines: [['useMemo', 'запомнить результат расчёта.'], ['[maxPrice]', 'расчёт зависит от maxPrice: изменился, считаем заново.']],
        notes: 'Доп. вопрос: «А если оставить [] пустым?» Список посчитается один раз и больше не изменится, даже когда maxPrice другой.' },
      { self: 'Проверьте себя до объяснения: родитель перерисовался из-за своего состояния. Перерисуется ли ProductList, если его props не менялись?',
        type: 'quiz', vote: true, tag: 'как думаете', section: 'Перерисовки', title: 'Props <em>те же</em>', lead: 'Родитель перерисовался.', minutes: 2,
        code: 'function Catalog() {\n  const [dark, setDark] = useState(false);\n  return <ProductList items={visible} />;\n}',
        question: 'Перерисуется ли ProductList?',
        choices: ['Да: все дети перерисовываются', 'Нет: React пропустит сам', 'Только если у него есть state', 'Ошибка'], correct: 0,
        explain: 'По умолчанию React перерисовывает всех детей, даже с теми же props. Пропускать компонент с теми же props умеет memo.', notes: 'Голосование до объяснения. Это та же мысль, что в первой разминке.' },
      { self: 'Компонент оборачивают в memo. Перед каждой отрисовкой memo сравнивает новые props со старыми через ===. Все те же: компонент не рисуется.\n\nЛовушка: стрелка в родителе создаётся заново на каждой отрисовке, и === даёт false. useCallback отдаёт ту же функцию, пока не изменились зависимости.\n\nВместе: items из useMemo и onPick из useCallback те же, и memo пропускает список.',
        id: 'memo', focus: [[2, 6], [9, 11], [12, 12]], type: 'theory', tag: 'тема 3 из 5', section: 'Перерисовки', title: 'memo <em>и useCallback</em>',
        lead: 'Пропуск при тех же props.', minutes: 3, file: 'Catalog.tsx',
        code: '// было: function List({ items, onPick }: Props) {…}\nconst List = memo(function List({ items, onPick }: Props) {\n  return <ul>{items.map((p) => (\n    <li key={p.id} onClick={() => onPick(p)}>{p.title}</li>\n  ))}</ul>;\n});\n\nfunction Catalog() {\n  const onPick = useCallback((p: Product) => {\n    setPicked(p.title);\n  }, []);\n  return <List items={visible} onPick={onPick} />;\n}',
        items: [['memo(…)', 'Сравнивает props через ===. Те же: пропуск.', 'memo — запомненный компонент'], ['useCallback', 'Без него стрелка всегда новая.', 'useCallback — запомненная функция'], ['Вместе', 'items и onPick те же: пропуск.', 'referential equality — равенство ссылок']],
        notes: 'Покажите в консоли: (() => 1) === (() => 1) даёт false. Две одинаковые на вид стрелки это две разные функции.' },
      { self: 'Пройдите по шагам: каталог, кнопка «Тема» и поиск. Смотрите, какие компоненты перерисовались. Шаг за шагом добавляем useMemo, memo и useCallback.\n\nГлавное на третьем шаге: memo без useCallback не помогает, функция каждый раз новая.', type: 'memo', tag: 'по шагам', section: 'Перерисовки', title: 'Кто <em>перерисовался</em>?', lead: 'Нажимайте «Следующий шаг»: добавляем useMemo, memo, useCallback.', minutes: 3, steps: S.length, notes: 'Главный момент на шаге 3: memo без useCallback не работает. И шаг 5: перерисовка, когда данные изменились, правильная.' },
      { self: 'Проверьте себя: List обёрнут в memo, а родитель передаёт ему стрелку прямо в JSX. Пропустит ли memo перерисовку?', type: 'quiz', vote: true,
        tag: 'проверка', section: 'Перерисовки', title: 'memo и <em>стрелка</em>', lead: 'onPick={(p) => …} в JSX.', minutes: 2,
        code: '<List items={items} onPick={(p) => setPicked(p.title)} />', question: 'Пропустит ли memo перерисовку List?',
        choices: ['Нет: стрелка каждый раз новая, нужен useCallback', 'Да, props те же', 'Да, memo сравнивает текст функции', 'Нет, memo не работает с функциями'],
        correct: 0, explain: 'При каждой отрисовке родителя стрелка создаётся заново, и === даёт false. useCallback вернёт ту же функцию.',
        notes: 'Голосование.' },
      { self: 'Проверьте себя до объяснения: поиск фильтрует 5000 товаров и рисует список на каждую букву. Что почувствует человек?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Поиск', title: 'Поиск <em>на каждую букву</em>', lead: '5000 товаров в каталоге.', minutes: 2,
        code: '<input value={query}\n  onChange={(e) => setQuery(e.target.value)} />\n\nconst found = filterProducts(products, query);',
        question: 'Что почувствует человек при вводе?', choices: ['Поле подтормаживает, буквы появляются с задержкой', 'Ничего', 'Ошибку', 'Поиск не сработает'],
        correct: 0, explain: 'Каждая буква это отрисовка, фильтр и новый список из тысяч строк. Поле ждёт, пока закончится тяжёлая работа.',
        notes: 'Голосование до объяснения.' },
      { self: 'Два состояния. query меняется сразу на каждую букву: поле отзывчивое. term меняется после паузы в вводе, по нему идёт тяжёлый поиск.\n\nТаймер в эффекте ставит term через 300 мс. Новая буква запускает очистку, и прошлый таймер отменяется, как в разминке по React #5.\n\nТак же откладывают запросы к серверу при вводе.',
        id: 'debounce', focus: [[1, 2], [4, 7], [9, 12]], type: 'theory', tag: 'тема 4 из 5', section: 'Поиск', title: 'Отложенный <em>поиск</em>',
        lead: 'Поле сразу, фильтр после паузы.', minutes: 3, file: 'Catalog.tsx',
        code: 'const [query, setQuery] = useState("");   // поле: сразу\nconst [term, setTerm] = useState("");   // поиск: потом\n\nuseEffect(() => {\n  const id = setTimeout(() => setTerm(query), 300);\n  return () => clearTimeout(id);   // новая буква: отмена\n}, [query]);\n\nconst found = useMemo(\n  () => filterProducts(products, term),\n  [term]\n);',
        items: [['Два состояния', 'query для поля, term для поиска.', 'debounce — отложенный вызов'], ['Очистка', 'Новая буква отменяет прошлый таймер.', 'cleanup — очистка'], ['Поиск по term', 'Расчёт, только когда изменился term.', 'debounced value — отложенное значение']],
        notes: 'Покажите на доске: печатаем «лам» быстро. Три буквы, три таймера, два отменены очисткой, сработал один, через 300 мс после «м».' },
      { self: 'Попробуйте сами: отложите поиск до паузы в 400 мс.', type: 'try', tag: 'пропуски', section: 'Поиск', title: 'Отложите <em>поиск</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// поиск:\n//   term меняется через 400 мс\n//   после последней буквы\n//   новая буква отменяет таймер']], file: 'Catalog.tsx',
        task: 'Что вписать вместо каждого ___?',
        how: 'useEffect(() => {\n  const id = setTimeout(() => setTerm(query), ___);\n  return () => ___(id);\n}, [query]);',
        answer: 'useEffect(() => {\n  const id = setTimeout(() => setTerm(query), 400);\n  return () => clearTimeout(id);\n}, [query]);',
        lines: [['400', 'пауза в миллисекундах.'], ['clearTimeout(id)', 'отменить прошлый таймер, если пришла новая буква.']],
        notes: 'Доп. вопрос: «А без очистки?» Сработают все таймеры, по одному на букву.' },
      { self: 'Проверьте себя до объяснения: обернуть все компоненты в memo на всякий случай?', type: 'quiz', vote: true, tag: 'как думаете', section: 'Замер',
        title: 'memo <em>везде</em>?', lead: 'На всякий случай.', minutes: 2, question: 'Обернуть все компоненты в memo?',
        choices: ['Нет: сначала замерить, где медленно', 'Да, так всегда быстрее', 'Да, так советует React', 'Только кнопки'], correct: 0,
        explain: 'memo тоже тратит время: сравнивает props на каждой отрисовке. Код без него проще. Ускоряют то, что медленно, а это показывает замер.',
        notes: 'Голосование до объяснения.' },
      { self: 'Сначала замер, потом ускорение.\n\nРасчёт меряют в консоли: `console.time` и `console.timeEnd` с одним названием. Документация React советует useMemo, когда расчёт идёт 1 мс и дольше. Фильтр 5000 товаров обычно быстрее.\n\nОтрисовку меряют в React DevTools, вкладка Profiler: записать действие, во вкладке Ranked сверху самый медленный компонент.\n\nЧасто медленно рисовать тысячи строк. Тогда показывают по 50 и добавляют кнопку «Показать ещё».',
        id: 'measure', focus: [[1, 3], [5, 7], [9, 13]], type: 'theory', tag: 'тема 5 из 5', section: 'Замер', title: 'Сначала <em>замер</em>',
        lead: 'Ускоряют то, что медленно.', minutes: 3, file: 'Catalog.tsx',
        code: 'console.time("фильтр");\nconst found = filterProducts(products, query);\nconsole.timeEnd("фильтр");   // фильтр: 0.6 ms\n\n// React DevTools → Profiler: запись,\n// ввести букву, стоп. Ranked: сверху\n// самый медленный компонент\n\nconst [limit, setLimit] = useState(50);\nconst shown = found.slice(0, limit);\n<button onClick={() => setLimit(limit + 50)}>\n  Показать ещё\n</button>',
        items: [['console.time', 'Время расчёта. От 1 мс ставят useMemo.', 'profiling — замер'], ['Profiler', 'Время отрисовки каждого компонента.', 'React DevTools — расширение браузера'], ['Показать ещё', 'Рисуем по 50 строк за раз.', 'pagination — по частям']],
        notes: 'Число в консоли у каждого своё. Фильтр 5000 товаров обычно быстрее 1 мс: сам по себе он не тормозит. useMemo для него нужен ещё и затем, чтобы memo-список получал тот же массив. Тормозит отрисовка тысяч строк, это и показывает Profiler. React DevTools ставят как расширение Chrome.' },
      { optional: true, self: 'Проверьте себя: где memo и useMemo действительно к месту?', type: 'quiz', vote: true, tag: 'проверка', section: 'Замер',
        title: 'Где <em>к месту</em>?', lead: 'Четыре случая.', minutes: 2, question: 'Где оптимизация к месту?',
        choices: ['Список из 3000 товаров с фильтром по вводу', 'Кнопка «Купить»', 'Заголовок страницы', 'Счётчик кликов'], correct: 0,
        explain: 'Большой список с частым вводом это тяжёлая работа на каждую букву. Кнопка, заголовок и счётчик перерисовываются мгновенно.',
        notes: 'Голосование.' },
      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала смотрим, что перерисовалось, потом исправляем.', minutes: 3,
        notes: 'Каждый раз спрашивайте: «Это нужно на экране? Props правда те же?»' },
      { type: 'type', project: 'Мастерская шырдака', tag: 'проект урока', section: 'Практика', title: 'Мастерская <em>шырдака</em>', lead: 'Печатаете код и сразу видите, как он работает.', minutes: 13, self: 'Нажмите «Собрать проект»: код печатают поверх бледного образца, каждый шаг сразу работает. Внизу два счётчика: сколько клеток React нарисовал заново и сколько раз посчитан узор. Кнопка «Стена» готова: она меняет цвет, а узор от неё не считается заново. В конце проект можно скачать.', notes: 'Каждый печатает в своём темпе. На слайде видно, сколько собрал каждый. Ждать всех не нужно: не успели, продолжат дома с того же места. После шага 1 нажмите «Стена»: App нарисован заново, а расчёт узора один, это работа useMemo. Главный момент после шага 3: счётчик был 256, стал 4. Спросите: «Почему выбор нитки в шаге 4 счётчик не меняет?» Нитка лежит в useRef.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm run dev. В конце npm run check: 0 ошибок.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>каталог без лишней работы</em>',
        lead: 'useMemo, memo, useCallback и фокус.', minutes: 27, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nДальше самостоятельная работа. Домашнее задание ждёт в кабинете.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: секундомер. Старт, пауза и сброс, id таймера в useRef, очистка при уходе со страницы.\n\nПосле каждого шага сохраняйте файл и смотрите страницу. В конце npm run check: 0 ошибок.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>секундомер</em>',
        lead: 'useRef для таймера и очистка.', minutes: 15, notes: 'Для тех, кто сделал практику урока раньше. Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'ref во время отрисовки', problem: 'Хотели сразу поставить курсор в поле, а в inputRef.current лежит null.', ask: 'Есть ли элемент на странице во время отрисовки?', bad: 'const inputRef = useRef<HTMLInputElement>(null);\ninputRef.current.focus();   // null!\nreturn <input ref={inputRef} />;', good: 'useEffect(() => {\n  inputRef.current?.focus();\n}, []);', why: 'Во время отрисовки элемента ещё нет на странице. Ref заполняется после показа: работаем в эффекте или обработчике.' },
      { title: 'Счётчик не обновляется', problem: 'Кликаем: счётчик в ref растёт, а число на экране не меняется.', ask: 'Перерисовывает ли ref?', bad: 'const count = useRef(0);\n<button onClick={() => count.current++}>\n  {count.current}\n</button>', good: 'const [count, setCount] = useState(0);', why: 'Изменение ref не перерисовывает экран. Для того, что видно на экране, нужен useState.' },
      { title: 'memo не работает', problem: 'Обернули список в memo, а он всё равно перерисовывается каждый раз.', ask: 'Что передаётся в onPick?', bad: 'const List = memo(ListImpl);\n<List onPick={(p) => setPicked(p)} />', good: 'const onPick = useCallback(\n  (p: Product) => setPicked(p), []);\n<List onPick={onPick} />', why: 'Стрелка в JSX создаётся заново на каждой отрисовке, и memo видит «новый» prop.' },
      { title: 'Устаревший useMemo', problem: 'Вводим запрос в поиск, а отфильтрованный список не меняется.', ask: 'Чего не хватает в зависимостях useMemo?', bad: 'const visible = useMemo(\n  () => products.filter((p) => p.title.includes(query)),\n  []\n);', good: 'useMemo(() => …, [query]);', why: 'Без query в зависимостях фильтр посчитан один раз и больше не меняется.' },
      { title: 'Два таймера', problem: 'Дважды нажали «Старт»: время идёт вдвое быстрее и не останавливается.', ask: 'Куда делся первый таймер?', bad: 'function start() {\n  intervalRef.current = setInterval(tick, 1000);\n}\n// дважды «Старт»: время вдвое быстрее', good: 'function start() {\n  if (intervalRef.current !== null) return;\n  intervalRef.current = setInterval(tick, 1000);\n}', why: 'Второй вызов затёр id первого таймера, и первый уже не остановить.' },
      { title: 'debounce без очистки', problem: 'Хотели задержку поиска 300 мс, а срабатывает по запросу на каждую букву.', ask: 'Чего не хватает эффекту?', bad: 'useEffect(() => {\n  setTimeout(() => setTerm(query), 300);\n}, [query]);', good: 'useEffect(() => {\n  const id = setTimeout(() => setTerm(query), 300);\n  return () => clearTimeout(id);\n}, [query]);', why: 'Без очистки срабатывают все таймеры, по одному на каждую букву.' },
    ],

    practice: {
      joint: {
        title: 'Каталог без лишней работы', files: 'src/App.tsx',
        tasks: [
          ['Фокус', 'useRef + focus', 'НОВОЕ'],
          ['Фильтр', '2000 товаров', 'лог'],
          ['Список', 'ProductList', 'лог'],
          ['Проблема', 'тема', 'лишняя работа'],
          ['useMemo', '[query]', 'НОВОЕ'],
          ['memo', 'сравнить props', 'НОВОЕ'],
          ['useCallback', '+ ref-счётчик', 'НОВОЕ'],
          ['Очистить', 'focus()', 'ref'],
        ],
      },
      solo: {
        title: 'Секундомер', files: 'src/App.tsx',
        tasks: [
          ['Время', 'useState', 'экран'],
          ['Старт', 'id в useRef', 'НОВОЕ'],
          ['Стоп', 'clearInterval', 'ref'],
          ['Двойной старт', 'проверка', 'защита'],
          ['Круги', 'массив', 'лог'],
          ['Сброс', 'всё к нулю', 'стоп'],
          ['Очистка', 'useEffect return', 'React #5'],
          ['Фокус', 'ref на input', 'DOM'],
        ],
      },
    },

    glossary: [
      ['Ссылка', 'ref', '«реф»', 'useRef(null)'],
      ['Текущее значение', 'current', '«каррент»', 'ref.current'],
      ['Перерисовка', 're-render', '«ререндер»', 'вызов функции снова'],
      ['Запомненное значение', 'memoization', '«мемоизация»', 'useMemo'],
      ['Запомненный компонент', 'memo', '«мемо»', 'memo(Component)'],
      ['Запомненная функция', 'useCallback', '«юз колбэк»', 'useCallback(fn, [])'],
      ['Ссылочное равенство', 'referential equality', '«===»', '{} !== {}'],
      ['Отложенный вызов', 'debounce', '«дебаунс»', 'setTimeout + clear'],
      ['Профилирование', 'profiling', '«профайлер»', 'React DevTools'],
      ['Преждевременная оптимизация', 'premature optimization', '«преждевременная»', 'memo везде ✗'],
      ['Фокус', 'focus', '«фокус»', 'input.focus()'],
      ['Горячая клавиша', 'hotkey', '«хоткей»', 'keydown "/"'],
      ['Постраничный вывод', 'pagination', '«пагинация»', 'Показать ещё'],
      ['Функция-обновлятель', 'updater function', '«апдейтер»', 'setX((x) => …)'],
    ],

    summary: [
      ['useRef', 'ref', ['`useRef<HTMLInputElement>(null)` и `ref={…}` на теге.', '`.current`: элемент после показа.', 'Значение без перерисовки: id таймера, счётчик.']],
      ['useMemo', 'value', ['`useMemo(() => расчёт, [зависимости])`.', 'Считает заново, только когда изменились зависимости.', 'Иначе отдаёт тот же массив.']],
      ['memo', 'component', ['`memo(function X(props) {…})`.', 'Props те же (===): компонент пропущен.', 'Стрелка и объект в JSX каждый раз новые.']],
      ['useCallback', 'function', ['`useCallback(fn, [зависимости])`.', 'Та же функция между отрисовками.', 'Нужен для props memo-компонента.']],
      ['debounce', 'delay', ['Два состояния: поле и поиск.', '`setTimeout` в эффекте.', '`return () => clearTimeout(id)`.']],
      ['Замер', 'measure', ['`console.time` и `console.timeEnd`.', 'React DevTools: Profiler, вкладка Ranked.', 'Тысячи строк: «Показать ещё».']],
    ],
    exceptions: [
      'ref.current = … не перерисовывает экран.',
      'До показа ref.current равен null: используйте ?. и эффект.',
      'memo бесполезен, если в props новая стрелка или объект.',
      'Забыли зависимость в useMemo: значение устарело.',
      'useCallback без memo-ребёнка почти ничего не даёт.',
      'Не оптимизируйте всё подряд: сначала замер.',
      'Второй setInterval без проверки: два таймера.',
      'Таймер в компоненте очищают в return эффекта.',
      'debounce без clearTimeout: срабатывает каждая буква.',
      'Слушатель на window снимают removeEventListener в очистке.',
    ],
  };
})();
