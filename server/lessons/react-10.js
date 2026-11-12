/* React #10. Оптимизация и useRef */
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
    track: 'react', n: 10, title: 'Оптимизация и useRef',
    methods: ['useRef', 'useMemo', 'useCallback', 'memo', 'useEffect', 'useState', 'focus', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'],
    materials: {
      joint: { title: 'Вместе: каталог без лишней работы', files: ['src/App.tsx', 'src/data.ts', 'package.json'] },
      solo: { title: 'Самостоятельно: секундомер', files: ['src/App.tsx', 'package.json'] },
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
      h1: 'Без лишней<br><span>работы</span>',
      sub: 'Почему компонент перерисовывается, как пропустить лишнее и где хранить то, что не нужно показывать.',
      pills: ['re-render', 'useMemo', 'memo', 'useCallback', 'useRef', 'debounce'],
      console: [['inputRef.current', '<input>', 'element'], ['picks.current', '3', 'number'], ['prev === next', 'true', 'boolean'], ['Фильтруем', '×1', 'string']],
      input: 'const ref = useRef(null);',
      caption: 'performance',
    },
    end: {
      h1: 'Сначала измерь,<br><em>потом ускоряй.</em>',
      p: 'Перерисовка — это нормально. Когда она дорогая: useMemo запоминает вычисление, memo пропускает компонент с теми же props, useCallback держит функцию той же. useRef хранит элемент или значение без перерисовки.',
      tags: ['useRef<HTMLInputElement>(null)', 'ref.current', 'useMemo(fn, [deps])', 'memo(Component)', 'useCallback(fn, [])', 'setTimeout + clearTimeout'],
      next: 'Redux Toolkit — один стор для всего приложения.',
    },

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

    guess: {
      main: {
        prompt: 'что будет?', cols: 4,
        items: [['ref.current = 5', 'без перерисовки', 'number'], ['useState для id таймера', 'лишний рендер', 'string'], ['memo + стрелка в props', 'всё равно перерисует', 'error'], ['useMemo без зависимостей []', 'посчитает один раз — устареет', 'error'],
          ['inputRef.current до показа', 'null', 'null'], ['родитель перерисовался', 'дети тоже (без memo)', 'boolean'], ['useCallback(fn, [])', 'та же функция', 'element'], ['memo на каждом компоненте', 'лишнее — сначала измерить', 'string']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 1, notes: 'React #10. Приложение после хакатона работает — но что, если товаров 5000? Сегодня: почему React перерисовывает, как пропустить лишнее, и useRef. План: 5 — разминка, 30 — теория и схема, 35 — вместе, 15 — сами, 5 — итог.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>рендер</em>', lead: 'React #3.', minutes: 2,
        code: 'function App() {\n  const [dark, setDark] = useState(false);\n  console.log("App");\n  return <List />;\n}\nfunction List() {\n  console.log("List");\n  return <ul>…</ul>;\n}', question: 'После setDark(true) в консоли:', choices: ['ничего', 'App', 'App, List', 'List'], correct: 2,
        explain: 'Родитель перерисовался — по умолчанию перерисовываются и все дети, даже без новых props. Обычно это быстро. Сегодня — когда это не так.', notes: 'Важно: перерисовка ≠ изменение DOM. React сравнит и поменяет только нужное.' },
      { type: 'theory', tag: 'useRef', section: 'useRef', title: 'useRef — <em>коробка</em> без рендера', lead: 'Два применения: ссылка на элемент и значение «для себя».', minutes: 5,
        code: '// 1. ссылка на DOM-элемент\nconst inputRef = useRef<HTMLInputElement>(null);\nuseEffect(() => {\n  inputRef.current?.focus();        // после показа\n}, []);\n<input ref={inputRef} />\n\n// 2. значение между рендерами — без перерисовки\nconst intervalRef = useRef<number | null>(null);\nintervalRef.current = window.setInterval(tick, 1000);\nclearInterval(intervalRef.current);\n\nconst clicks = useRef(0);\nclicks.current += 1;                 // экран не обновится',
        items: [['ref={…}', 'React сам положит элемент в `.current` после показа.', 'DOM ref'], ['.current', 'Меняем напрямую — React не перерисовывает.', 'mutable'], ['Когда', 'Фокус, id таймера, счётчик, прошлое значение.', 'не для экрана']],
        notes: 'Правило: если значение нужно ПОКАЗАТЬ — useState. Если только «помнить» — useRef.' },
      { type: 'memo', tag: 'перерисовки', section: 'Оптимизация', title: 'Кто <em>перерисовался</em>?', lead: 'Нажимайте «Следующий шаг»: добавляем useMemo, memo, useCallback.', minutes: 6, steps: S.length, notes: 'Главный момент — шаг 3: memo без useCallback не работает. И шаг 5: перерисовка, когда данные изменились, — правильная.' },
      { type: 'theory', tag: 'три инструмента', section: 'Оптимизация', title: 'useMemo, memo, <em>useCallback</em>', lead: 'Запомнить значение, компонент и функцию.', minutes: 5,
        code: '// значение: пересчитать, только если изменился query\nconst visible = useMemo(\n  () => products.filter((p) => p.title.includes(query)),\n  [query]\n);\n\n// компонент: пропустить, если props те же\nconst ProductList = memo(function ProductList(props: Props) {\n  …\n});\n\n// функция: та же между рендерами\nconst onPick = useCallback((p: Product) => {\n  setPicked(p.title);\n}, []);',
        items: [['useMemo', 'Дорогое вычисление. Зависимости — как у useEffect.', 'memoized value'], ['memo', 'Сравнивает props через ===. Равны — пропуск.', 'memoized component'], ['useCallback', 'Чтобы функция в props memo-компонента была «той же».', 'memoized callback']],
        notes: 'Объекты и функции, созданные в рендере, всегда новые: {} !== {}. Вспомните JS #11 — ссылки.' },
      { type: 'theory', tag: 'debounce', section: 'Оптимизация', title: 'Отложенный <em>поиск</em>', lead: 'Не искать на каждую букву — подождать, пока пользователь остановится.', minutes: 4,
        code: 'const [query, setQuery] = useState("");          // в поле — сразу\nconst [debounced, setDebounced] = useState("");  // поиск — потом\n\nuseEffect(() => {\n  const id = setTimeout(() => setDebounced(query), 300);\n  return () => clearTimeout(id);   // новая буква — отмена\n}, [query]);\n\nconst found = useMemo(\n  () => products.filter((p) => p.title.includes(debounced)),\n  [debounced]\n);',
        items: [['Два состояния', 'Поле отзывчивое, тяжёлая работа — после паузы.', 'debounce'], ['Очистка', 'Каждая буква отменяет прошлый таймер (React #5).', 'cleanup'], ['Где ещё', 'Запросы к серверу при вводе — особенно важно.', 'fewer requests']],
        notes: 'Покажите: «лампа» — 5 букв, без debounce 5 фильтраций, с debounce — одна.' },
      { type: 'theory', tag: 'когда', section: 'Оптимизация', title: 'Сначала <em>измерь</em>', lead: 'Оптимизация стоит кода и внимания. Не делайте её «на всякий случай».', minutes: 3,
        code: '// 1. заметили тормоза\n// 2. React DevTools → Profiler → Record → действие → Stop\n// 3. видно: какой компонент, сколько миллисекунд\n\n// ✓ стоит\n// большие списки, тяжёлые вычисления, частый ввод\n\n// ✗ не стоит\n// <button>, маленькие компоненты, редкие клики\nconst Title = memo(() => <h1>Каталог</h1>);   // лишнее',
        items: [['Profiler', 'Вкладка в React DevTools — показывает время рендеров.', 'profiling'], ['Большие списки', 'Тысячи строк — показывайте частями («Показать ещё»).', 'pagination'], ['Простота', 'Код без memo проще читать. Оптимизируйте точечно.', 'premature optimization']],
        notes: 'Установите React DevTools в браузер — пригодится на всех следующих уроках.' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Что <em>будет</em>?', lead: 'Ученик отвечает — кликните по карточке.', minutes: 4, notes: 'Главные: memo + стрелка в props, ref.current без рендера.' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Ошибки с ref и оптимизацией.', minutes: 4, notes: 'Каждую: «что увидит пользователь?»' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>каталог без лишней работы</em>', lead: 'Автофокус, 2000 товаров, useMemo, memo, useCallback, счётчик в ref.', minutes: 35, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>секундомер</em>', lead: 'id таймера в useRef, круги, очистка, фокус.', minutes: 15, notes: 'Спрашивайте: «почему не useState для id?»' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: быстрый поиск.' },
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
