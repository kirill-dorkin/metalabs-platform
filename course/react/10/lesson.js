/* React #10. Оптимизация и useRef
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0: цели и главное для итога, две разминки
   голосованием, «без кода» шаблоном движка (табло и блокнот кассира), у каждой темы вопрос до объяснения и действие после.
   Свой вид «кто перерисовался» оставлен в теме перерисовок. Задания практики и домашнее задание прежние. */
(() => {
  const PLAIN = 'function ProductList({ items, onPick }: Props) {\n  return <ul>{items.map((p) => <Row key={p.id} p={p} />)}</ul>;\n}\nfunction App() {\n  const [query, setQuery] = useState("");\n  const [dark, setDark] = useState(false);\n  const visible = filterProducts(products, query);\n  const onPick = (p: Product) => setPicked(p.title);\n  return (\n    <main className={dark ? "dark" : ""}>\n      <SearchBox value={query} onChange={setQuery} />\n      <ProductList items={visible} onPick={onPick} />\n    </main>\n  );\n}';
  const FINAL = 'const ProductList = memo(function ProductList({ items, onPick }: Props) {\n  return <ul>{items.map((p) => <Row key={p.id} p={p} />)}</ul>;\n});\nfunction App() {\n  const [query, setQuery] = useState("");\n  const [dark, setDark] = useState(false);\n  const picks = useRef(0);\n  const visible = useMemo(() => filterProducts(products, query), [query]);\n  const onPick = useCallback(() => { picks.current += 1; }, []);\n  return (\n    <main className={dark ? "dark" : ""}>\n      <SearchBox value={query} onChange={setQuery} />\n      <ProductList items={visible} onPick={onPick} />\n    </main>\n  );\n}';
  // n: r — перерисован, s — пропущен, i — не трогали
  const S = [
    { code: PLAIN, line: [6, 10], ev: 'клик «Тема»', n: ['r', 'r', 'r'], filter: 1, picks: 0, cmp: null,
      say: 'Изменилась тема → App перерисовался → по умолчанию перерисовываются ВСЕ дети. И фильтр по 2000 товаров — заново, хотя поиск тот же.', term: 're-render — перерисовка' },
    { code: FINAL, line: [8], ev: 'клик «Тема»', n: ['r', 'r', 'r'], filter: 0, picks: 0, cmp: [true, false],
      say: '`useMemo`: фильтр не пересчитан — тот же массив. Но список всё равно перерисован: без memo React props не сравнивает.', term: 'useMemo — запомнить значение' },
    { code: FINAL, line: [1, 3], ev: 'клик «Тема»', n: ['r', 'r', 'r'], filter: 0, picks: 0, cmp: [true, false],
      say: '`memo` сравнивает props: items тот же ✓, а onPick — новая функция ✗ (каждый рендер создаёт новую стрелку). Перерисован.', term: 'memo — сравнить props' },
    { code: FINAL, line: [9, 13], ev: 'клик «Тема»', n: ['r', 'r', 's'], filter: 0, picks: 0, cmp: [true, true],
      say: '`useCallback` отдаёт ту же функцию. Все props равны → список пропущен. Работает только то, что изменилось.', term: 'useCallback — запомнить функцию' },
    { code: FINAL, line: [5, 8, 12, 13], ev: 'ввели «лам»', n: ['r', 'r', 'r'], filter: 1, picks: 0, cmp: [false, true],
      say: 'Изменился query → useMemo пересчитал → новый массив → список перерисован. Так и надо: данные поменялись.', term: 'dependencies — зависимости' },
    { code: FINAL, line: [7, 9], ev: 'выбрали товар', n: ['i', 'i', 'i'], filter: 0, picks: 1, cmp: null,
      say: '`picks.current += 1` — значение в ref изменилось, а перерисовки НЕТ. Для счётчиков, id таймеров и ссылок на элементы.', term: 'useRef — коробка без рендера' },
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

Поиск по 5000 товаров, который не тормозит: отложенный поиск (debounce), useMemo для фильтра, memo для строк и useCallback для избранного, «Показать ещё», горячая клавиша «/» и Escape для очистки, счётчик нажатий в useRef.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm run dev — откройте адрес из терминала.
4. Код пишите в src/App.tsx под каждым шагом ТЗ.
5. Проверка типов: npm run check — 0 ошибок.

Что нужно сделать (10 шагов):
• автофокус через useRef;
• debounce: useEffect + setTimeout + clearTimeout;
• useMemo для фильтра, «Показать ещё»;
• memo-строки и useCallback для избранного;
• «/» и Escape, счётчик в useRef, пустой результат.

В конце App.tsx письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Хранить элемент страницы или значение в useRef', 'ref', '`ref={inputRef}` и `.current`: помнит без перерисовки'],
        ['Убрать лишние перерисовки', 'memo', '`useMemo`, `memo` и `useCallback` пропускают лишнюю работу'],
        ['Отложить поиск до паузы в вводе', 'debounce', '`setTimeout` в эффекте, а очистка отменяет прошлый таймер'],
        ['Найти медленный компонент в Profiler', 'measure', 'Сначала Profiler: ускоряют то, что медленно, а не всё подряд'],
      ],
    },
    end: {
      next: 'React #11: Redux Toolkit, одно хранилище для всего приложения.',
    },

    // «Без кода» (шаблон движка scene): табло в зале перерисовывается для всех, блокнот кассира помнит без этого; состояние и useRef
    scene: { main: { steps: [{ art: 'board', label: 'Табло в зале', screen: true, title: 'ЗАКАЗЫ', rows: [['Готовится', '4'], ['Готово', '12']], say: 'Табло в зале показывает заказы. Поменяли число, и табло перерисовалось для всех гостей.' }, { art: 'form', label: 'Блокнот кассира', title: 'ЗАМЕТКИ', rows: [['Таймер', '№ 7'], ['Клики', '3'], ['Касса', 'открыта']], say: 'А в блокноте кассир держит свои пометки. Записал новое, и в зале ничего не поменялось.' }, { art: 'editor', label: 'React', ok: true, lines: ['const clicks = useRef(0);', 'clicks.current += 1;'], bad: [2, 0, 14], tip: 'без перерисовки', say: 'useRef как блокнот: помнит значение между отрисовками, но экран не обновляет. Состояние как табло.' }], sum: 'useRef помнит без перерисовки, а состояние меняет экран.', term: 'ref — ссылка, коробка с current' } },

    views: {
      // Кто перерисовался и почему
      memo(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, S.length - 1)), t = S[i];
        const node = (k) => '<div class="mo-node ' + t.n[k] + '"><b>' + NAMES[k] + '</b><span>' + LBL[t.n[k]] + '</span></div>';
        const cmp = t.cmp ? '<div class="mo-cmp"><span class="caps">memo сравнивает props ProductList</span>' + [['items', t.cmp[0]], ['onPick', t.cmp[1]]].map(([k, ok]) => '<div class="' + (ok ? 'ok' : 'bad') + '"><code>' + k + '</code><b>' + (ok ? 'тот же ✓' : 'новый ✗') + '</b></div>').join('') + '</div>'
          : '<div class="mo-cmp mute"><span class="caps">сравнение props</span><div><code>' + (i === 0 ? 'без memo — не сравнивает' : 'рендера нет') + '</code></div></div>';
        return '<div class="pair mo-pair"><div class="pane left"><div class="pane-heading"><span>' + (t.code === PLAIN ? 'App.tsx — без оптимизаций' : 'App.tsx — с оптимизацией') + '</span><span>ШАГ ' + (i + 1) + ' / ' + S.length + '</span></div>' + h.codeWindow(t.code, { active: t.line }) + h.stepButtons(i, S.length) + '</div>'
          + '<div class="pane right"><div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>'
          + '<div class="mo-ev">' + h.esc(t.ev) + '</div>'
          + '<div class="mo-tree">' + node(0) + '<div class="mo-fork"></div><div class="mo-kids">' + node(1) + node(2) + '</div></div>'
          + '<div class="mo-grid">' + cmp + '<div class="mo-count"><div><span class="caps">filterProducts</span><b class="' + (t.filter ? 'hot' : '') + '">' + (t.filter ? '×1 — работал' : '×0 — отдыхал') + '</b></div><div><span class="caps">picks.current</span><b class="' + (t.picks ? 'hot' : '') + '">' + t.picks + '</b></div></div></div></div></div>';
      },
    },

    slides: [
      { self: 'Тема урока: лишняя работа React. Храним значение без перерисовки, убираем лишние перерисовки, откладываем поиск до паузы и решаем, когда это вообще нужно.\n\nНа обложке четыре умения: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1,
        notes: 'Прочитайте вслух четыре пункта. Главная мысль урока: перерисовка это нормально, ускоряют только то, что медленно.' },
      { self: 'Разминка по уроку React #3: сеттер перерисовывает компонент и всех его детей, даже если их props не менялись.\n\nСегодня научимся пропускать лишние перерисовки.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>перерисовку</em>', lead: 'Урок React #3: что перерисуется.',
        minutes: 2,
        code: 'function App() {\n  const [dark, setDark] = useState(false);\n  console.log("App");\n  return <List />;\n}\nfunction List() {\n  console.log("List");\n  return <ul>…</ul>;\n}',
        question: 'Что появится в консоли после setDark(true)?', choices: ['Ничего', 'App', 'App, List', 'List'], correct: 2,
        explain: 'App перерисовался из-за состояния, а вместе с ним все его дети, в том числе List. Даже если List ничего не получил.', notes: 'Голосование.' },
      { self: 'Разминка по уроку React #5: эффект возвращает функцию очистки. React вызовет её перед следующим запуском и когда компонент убрали.\n\nСегодня очистка отменит прошлый таймер поиска.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>очистку</em>', lead: 'Урок React #5: остановить таймер.',
        minutes: 2, code: 'useEffect(() => {\n  const id = setInterval(tick, 1000);\n  return ___;\n}, []);', question: 'Что вписать вместо ___?',
        choices: ['() => clearInterval(id)', 'clearInterval(id)', 'id', 'null'], correct: 0,
        explain: 'Эффект возвращает функцию: React вызовет её позже. clearInterval(id) без стрелки остановит таймер сразу.', notes: 'Голосование.' },
      { self: 'useRef похож на блокнот кассира: он помнит пометки, но табло в зале от них не меняется.\n\nСостояние как табло: поменяли, и экран перерисовался. useRef помнит значение между отрисовками и экран не трогает.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'useRef: <em>помнить без перерисовки</em>',
        lead: 'Как блокнот кассира и табло в зале.', minutes: 2,
        notes: 'Без кода. Спросите: «нужно ли гостям видеть номер таймера кассира?» Нет: это для блокнота.' },
      { self: 'useRef это коробка с полем `.current`. У неё два применения.\n\nСсылка на элемент страницы: `ref={inputRef}`, и после показа React положит элемент в `.current`. Так ставят фокус в поле.\n\nЗначение между отрисовками: id таймера, счётчик кликов. Меняют `.current` напрямую, и перерисовки нет.',
        id: 'ref', focus: [[2, 6], [12, 13], [9, 10]], type: 'theory', tag: 'тема 1 из 4', section: 'useRef', title: 'useRef: <em>коробка без перерисовки</em>',
        lead: 'Элемент страницы или значение.', minutes: 3, file: 'Search.tsx',
        code: '// 1. ссылка на элемент страницы\nconst inputRef = useRef<HTMLInputElement>(null);\nuseEffect(() => {\n  inputRef.current?.focus();   // после показа\n}, []);\n<input ref={inputRef} />\n\n// 2. значение между отрисовками, без перерисовки\nconst timerRef = useRef<number | null>(null);\ntimerRef.current = window.setInterval(tick, 1000);\n\nconst clicks = useRef(0);\nclicks.current += 1;   // экран не обновится',
        items: [['ref={…}', 'После показа React кладёт элемент в `.current`.', 'DOM ref — ссылка на элемент'], ['.current', 'Меняют напрямую, React не перерисовывает.', 'mutable — изменяемое'], ['Когда', 'Фокус, id таймера, счётчик: то, что не нужно на экране.', 'not for UI — не для экрана']],
        notes: 'Связь с JS #14: querySelector. В React элемент берут через ref, а не ищут по странице.' },
      { self: 'Попробуйте сами: при открытии страницы курсор сразу в поле поиска.', type: 'try', tag: 'пропуски', section: 'useRef',
        title: 'Поставьте <em>фокус</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// поле поиска:\n//   ссылка на input в inputRef\n//   после первого показа\n//   курсор сразу в поле']], file: 'Search.tsx',
        task: 'Что вписать вместо каждого ___?',
        how: 'const inputRef = ___<HTMLInputElement>(null);\n\nuseEffect(() => {\n  inputRef.___?.focus();\n}, []);\n\n<input ___={inputRef} />',
        answer: 'const inputRef = useRef<HTMLInputElement>(null);\n\nuseEffect(() => {\n  inputRef.current?.focus();\n}, []);\n\n<input ref={inputRef} />',
        lines: [['useRef', 'коробка для ссылки на элемент.'], ['.current', 'в ней элемент после показа.'], ['ref={inputRef}', 'React положит сюда input.']],
        notes: 'Доп. вопрос: «почему ?.» До показа в current лежит null.' },
      { self: 'Проверьте себя до объяснения: родитель перерисовался из-за своего состояния. Перерисуется ли ProductList, если его props не менялись?',
        type: 'quiz', vote: true, tag: 'как думаете', section: 'Перерисовки', title: 'Props <em>те же</em>', lead: 'Родитель перерисовался.', minutes: 2,
        question: 'Перерисуется ли ProductList с теми же props?',
        choices: ['Да: по умолчанию перерисовываются все дети', 'Нет: React сам пропустит', 'Только если у него есть state', 'Ошибка'], correct: 0,
        explain: 'По умолчанию React перерисовывает всех детей. Пропускать компонент с теми же props умеет memo.', notes: 'Голосование до объяснения.' },
      { self: 'Три инструмента против лишней работы.\n\nuseMemo запоминает результат расчёта и пересчитывает, только если изменились зависимости.\n\nmemo пропускает перерисовку компонента, если props те же (сравнение через ===).\n\nuseCallback держит функцию той же между отрисовками, чтобы memo-компонент не видел «новую» функцию.',
        id: 'memo', focus: [[1, 5], [7, 8], [10, 13]], type: 'theory', tag: 'тема 2 из 4', section: 'Перерисовки', title: 'useMemo, memo <em>и useCallback</em>',
        lead: 'Запомнить расчёт, компонент и функцию.', minutes: 3, file: 'Catalog.tsx',
        code: '// значение: пересчитать, только если изменился query\nconst visible = useMemo(\n  () => products.filter((p) => p.title.includes(query)),\n  [query]\n);\n\n// компонент: пропустить, если props те же\nconst List = memo(function List(props: Props) { … });\n\n// функция: та же между отрисовками\nconst onPick = useCallback((p: Product) => {\n  setPicked(p.title);\n}, []);',
        items: [['useMemo', 'Дорогой расчёт. Зависимости как у useEffect.', 'memoized value — запомненное значение'], ['memo', 'Сравнивает props через ===. Те же: пропуск.', 'memoized component — запомненный компонент'], ['useCallback', 'Функция в props memo-компонента остаётся той же.', 'memoized callback — запомненная функция']],
        notes: 'Стрелка в JSX каждый раз новая функция: === даёт false, и memo не помогает.' },
      { self: 'Пройдите по шагам: ищем товар в каталоге и смотрим, какие компоненты перерисовались. Шаг за шагом добавляем useMemo, memo и useCallback.\n\nГлавное на третьем шаге: memo без useCallback не помогает, функция каждый раз новая.', type: 'memo', tag: 'перерисовки', section: 'Оптимизация', title: 'Кто <em>перерисовался</em>?', lead: 'Нажимайте «Следующий шаг»: добавляем useMemo, memo, useCallback.', minutes: 3, steps: S.length, notes: 'Главный момент — шаг 3: memo без useCallback не работает. И шаг 5: перерисовка, когда данные изменились, — правильная.' },
      { self: 'Проверьте себя: List обёрнут в memo, а родитель передаёт ему стрелку прямо в JSX. Пропустит ли memo перерисовку?', type: 'quiz', vote: true,
        tag: 'проверка', section: 'Перерисовки', title: 'memo и <em>стрелка</em>', lead: 'onPick={(p) => …} в JSX.', minutes: 2,
        code: '<List items={items} onPick={(p) => setPicked(p.title)} />', question: 'Пропустит ли memo перерисовку List?',
        choices: ['Нет: стрелка каждый раз новая, нужен useCallback', 'Да, props те же', 'Да, memo сравнивает текст функции', 'Нет, memo не работает с функциями'],
        correct: 0, explain: 'При каждой отрисовке родителя стрелка создаётся заново, и === даёт false. useCallback вернёт ту же функцию.',
        notes: 'Голосование.' },
      { self: 'Проверьте себя до объяснения: поиск фильтрует 5000 товаров на каждую букву. Что почувствует человек?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Поиск', title: 'Поиск <em>на каждую букву</em>', lead: '5000 товаров, фильтр на каждую букву.', minutes: 2,
        code: '<input value={query}\n  onChange={(e) => setQuery(e.target.value)} />\n\nconst found = items.filter((p) => p.title.includes(query));',
        question: 'Что почувствует человек при вводе?', choices: ['Поле подтормаживает, буквы появляются с задержкой', 'Ничего', 'Ошибку', 'Поиск не сработает'],
        correct: 0, explain: 'Каждая буква это отрисовка и фильтр по 5000 товаров. Поле ждёт, пока закончится тяжёлая работа.',
        notes: 'Голосование до объяснения.' },
      { self: 'Два состояния: query меняется сразу, поле отзывчивое. term меняется после паузы в вводе, по нему идёт тяжёлый поиск.\n\nТаймер в эффекте ставит term через 300 мс. Новая буква запускает очистку, и прошлый таймер отменяется, как в React #5.\n\nТак же поступают с запросами к серверу при вводе.',
        id: 'debounce', focus: [[1, 2], [4, 7], [9, 12]], type: 'theory', tag: 'тема 3 из 4', section: 'Поиск', title: 'Отложенный <em>поиск</em>',
        lead: 'Поле сразу, поиск после паузы.', minutes: 3, file: 'Catalog.tsx',
        code: 'const [query, setQuery] = useState("");   // поле: сразу\nconst [term, setTerm] = useState("");   // поиск: потом\n\nuseEffect(() => {\n  const id = setTimeout(() => setTerm(query), 300);\n  return () => clearTimeout(id);   // новая буква: отмена\n}, [query]);\n\nconst found = useMemo(\n  () => items.filter((p) => p.title.includes(term)),\n  [term]\n);',
        items: [['Два состояния', 'Поле отзывчивое, тяжёлая работа после паузы.', 'debounce — отложенный вызов'], ['Очистка', 'Каждая буква отменяет прошлый таймер.', 'cleanup — очистка'], ['Поиск по term', 'useMemo пересчитает, только когда term изменился.', 'fewer renders — меньше работы']],
        notes: 'Покажите: печатайте быстро, поиск сработает один раз после паузы.' },
      { self: 'Попробуйте сами: отложите поиск до паузы в 400 мс.', type: 'try', tag: 'пропуски', section: 'Поиск', title: 'Отложите <em>поиск</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// поиск:\n//   term меняется через 400 мс\n//   после последней буквы\n//   новая буква отменяет таймер']], file: 'Catalog.tsx',
        task: 'Что вписать вместо каждого ___?',
        how: 'useEffect(() => {\n  const id = setTimeout(() => setTerm(query), ___);\n  return () => ___(id);\n}, [query]);',
        answer: 'useEffect(() => {\n  const id = setTimeout(() => setTerm(query), 400);\n  return () => clearTimeout(id);\n}, [query]);',
        lines: [['400', 'пауза в миллисекундах.'], ['clearTimeout(id)', 'отменить прошлый таймер, если пришла новая буква.']],
        notes: 'Доп. вопрос: «а без очистки?» Сработают все таймеры, по одному на букву.' },
      { self: 'Проверьте себя до объяснения: обернуть все компоненты в memo на всякий случай?', type: 'quiz', vote: true, tag: 'как думаете', section: 'Когда',
        title: 'memo <em>везде</em>?', lead: 'На всякий случай.', minutes: 2, question: 'Обернуть все компоненты в memo?',
        choices: ['Нет: сначала измерить, где медленно', 'Да, так всегда быстрее', 'Да, так советует React', 'Только кнопки'], correct: 0,
        explain: 'memo тоже работает: сравнивает props каждый раз. Код без него проще. Ускоряют то, что медленно, а это видно в Profiler.',
        notes: 'Голосование до объяснения.' },
      { self: 'Сначала измеряют. Заметили тормоза: React DevTools, вкладка Profiler, записать действие. Видно, какой компонент и сколько миллисекунд.\n\nОптимизировать стоит большие списки, тяжёлые расчёты и частый ввод. Кнопки, маленькие компоненты и редкие клики не стоит: код без memo проще читать.',
        id: 'measure', focus: [[1, 3], [5, 6], [8, 10]], type: 'theory', tag: 'тема 4 из 4', section: 'Когда', title: 'Сначала <em>измерь</em>',
        lead: 'Ускоряют то, что медленно.', minutes: 2, file: 'Profiler',
        code: '// 1. заметили тормоза\n// 2. React DevTools → Profiler → Record → действие → Stop\n// 3. видно: какой компонент, сколько миллисекунд\n\n// ✓ стоит\n// большие списки, тяжёлые расчёты, частый ввод\n\n// ✗ не стоит\n// <button>, маленькие компоненты, редкие клики\nconst Title = memo(() => <h1>Каталог</h1>);   // лишнее',
        items: [['Profiler', 'Вкладка в React DevTools: время каждой отрисовки.', 'profiling — замер'], ['Большие списки', 'Тысячи строк показывают частями: «Показать ещё».', 'pagination — по частям'], ['Простота', 'Код без memo проще. Оптимизируют точечно.', 'premature optimization — ранняя оптимизация']],
        notes: 'Покажите Profiler на практике: до и после useMemo.' },
      { self: 'Проверьте себя: где memo и useMemo действительно к месту?', type: 'quiz', vote: true, tag: 'проверка', section: 'Когда',
        title: 'Где <em>к месту</em>?', lead: 'Четыре случая.', minutes: 2, question: 'Где оптимизация к месту?',
        choices: ['Список из 3000 товаров с фильтром по вводу', 'Кнопка «Купить»', 'Заголовок страницы', 'Счётчик кликов'], correct: 0,
        explain: 'Большой список с частым вводом это тяжёлая работа на каждую букву. Кнопка, заголовок и счётчик перерисовываются мгновенно.',
        notes: 'Голосование.' },
      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала смотрим, что перерисовалось, потом исправляем.', minutes: 3,
        notes: 'Каждый раз спрашивайте: «это нужно на экране? props правда те же?»' },
      { type: 'type', tag: 'на время', section: 'Практика', title: 'Печатаем <em>код</em>', lead: 'Код из тем урока: наберите его сами и сравните с прошлым разом.', minutes: 5, self: "Нажмите на код и печатайте прямо по нему, пока идёт время. Ещё не набранное — бледное, набранное верно — ярким цветом, ошибка — красным. Раскладка — английская. Отступы в начале строк можно не ставить. Результат — знаков в минуту: в следующий раз сравните с собой.", notes: 'Выберите время на код (− и +) и нажмите «Старт» — у всех пойдёт время; самим печатать не нужно. Под кодом видно, кто сколько набрал. «Закончить» — остановить раньше, «Следующий код» — дальше. Цель — привычка печатать код быстро, а не соревнование: результат каждый видит только свой.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm run dev. В конце npm run check: 0 ошибок.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>каталог без лишней работы</em>',
        lead: 'Отложенный поиск, useMemo, memo и фокус.', minutes: 35, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока. Дальше самостоятельная работа и домашнее задание.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное. Потом тест урока.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: секундомер. Старт, пауза и сброс, id таймера в useRef, очистка при уходе со страницы.\n\nПосле каждого шага сохраняйте файл и смотрите страницу. В конце npm run check: 0 ошибок.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>секундомер</em>',
        lead: 'useRef для таймера и очистка.', minutes: 15, notes: 'Для тех, кто сделал практику урока раньше. Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'ref в рендере', problem: 'Хотели сразу поставить курсор в поле, а inputRef.current — null.', ask: 'Есть ли элемент на странице во время рендера?', bad: 'const inputRef = useRef<HTMLInputElement>(null);\ninputRef.current.focus();   // null!\nreturn <input ref={inputRef} />;', good: 'useEffect(() => {\n  inputRef.current?.focus();\n}, []);', why: 'Элемента ещё нет на странице. Ref заполняется после показа — работаем в эффекте или обработчике.' },
      { title: 'Счётчик не обновляется', problem: 'Кликаем — счётчик в ref растёт, а на экране число не меняется.', ask: 'Перерисовывает ли ref?', bad: 'const count = useRef(0);\n<button onClick={() => count.current++}>\n  {count.current}\n</button>', good: 'const [count, setCount] = useState(0);', why: 'Изменение ref не перерисовывает. Для экрана — useState.' },
      { title: 'memo не работает', problem: 'Обернули список в memo, а он всё равно перерисовывается каждый раз.', ask: 'Что передаётся в onPick?', bad: 'const List = memo(ListImpl);\n<List onPick={(p) => setPicked(p)} />', good: 'const onPick = useCallback(\n  (p: Product) => setPicked(p), []);\n<List onPick={onPick} />', why: 'Стрелка в JSX — новая функция на каждый рендер. Props «разные».' },
      { title: 'Устаревший useMemo', problem: 'Вводим запрос в поиск, а отфильтрованный список не меняется.', ask: 'Чего не хватает в зависимостях useMemo?', bad: 'const visible = useMemo(\n  () => products.filter((p) => p.title.includes(query)),\n  []\n);', good: 'useMemo(() => …, [query]);', why: 'Без query в зависимостях фильтр посчитан один раз и больше не меняется.' },
      { title: 'Два таймера', problem: 'Дважды нажали «Старт» — время идёт вдвое быстрее и не останавливается.', ask: 'Куда делся первый таймер?', bad: 'function start() {\n  intervalRef.current = setInterval(tick, 1000);\n}\n// дважды «Старт» — время вдвое быстрее', good: 'function start() {\n  if (intervalRef.current !== null) return;\n  intervalRef.current = setInterval(tick, 1000);\n}', why: 'Первый id потерян — его уже не остановить.' },
      { title: 'debounce без очистки', problem: 'Хотели задержку поиска 300 мс, а срабатывает по запросу на каждую букву.', ask: 'Чего не хватает эффекту?', bad: 'useEffect(() => {\n  setTimeout(() => setDebounced(query), 300);\n}, [query]);', good: 'useEffect(() => {\n  const id = setTimeout(…, 300);\n  return () => clearTimeout(id);\n}, [query]);', why: 'Без очистки срабатывают все таймеры — по одному на каждую букву.' },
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
      ['useRef', 'ref', ['`useRef<HTMLInputElement>(null)` + `ref={…}`.', '`.current` — элемент после показа.', 'Значение без рендера: id, счётчик.']],
      ['Перерисовка', 'render', ['Родитель → все дети.', 'Обычно быстро — это нормально.', 'Тормозит — Profiler.']],
      ['useMemo', 'value', ['`useMemo(() => calc, [deps])`.', 'Тяжёлые вычисления.', 'Тот же результат → тот же объект.']],
      ['memo', 'component', ['`memo(function X(props) {…})`.', 'Props равны (===) → пропуск.', 'Объекты и функции — новые каждый рендер.']],
      ['useCallback', 'function', ['`useCallback(fn, [deps])`.', 'Для props memo-компонентов.', 'Функция-обновлятель → deps [].']],
      ['debounce', 'delay', ['Два состояния: ввод и поиск.', '`setTimeout` в эффекте.', '`return () => clearTimeout(id)`.']],
    ],
    exceptions: [
      'ref.current = … не перерисовывает экран.',
      'До показа ref.current === null — используйте ?. и эффект.',
      'memo бесполезен, если в props новая стрелка или объект.',
      'Забыли зависимость в useMemo — значение устарело.',
      'useCallback без memo-ребёнка почти ничего не даёт.',
      'Не оптимизируйте всё подряд — сначала Profiler.',
      'Второй setInterval без проверки — два таймера.',
      'Таймер в компоненте — очистка в useEffect return.',
      'debounce без clearTimeout — срабатывает каждая буква.',
      'Слушатель на window — removeEventListener в очистке.',
    ],
  };
})();
