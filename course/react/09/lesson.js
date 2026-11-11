/* React #9. Context API */
(() => {
  const DRILL = 'function App() {\n  const [cart, setCart] = useState<Product[]>([]);\n  const add = (p: Product) => setCart([...cart, p]);\n  return (\n    <>\n      <Layout cart={cart} />\n      <Page onAdd={add} />\n    </>\n  );\n}\nfunction Layout({ cart }: Props) {\n  return <Header cart={cart} />;      // сам не использует\n}\nfunction Header({ cart }: Props) {\n  return <CartBadge cart={cart} />;   // и этот тоже\n}';
  const CTX = 'const CartContext = createContext<CartValue | null>(null);\nfunction CartProvider({ children }: { children: ReactNode }) {\n  const [cart, setCart] = useState<Product[]>([]);\n  const add = (p: Product) => setCart([...cart, p]);\n  return (\n    <CartContext.Provider value={{ cart, add }}>\n      {children}\n    </CartContext.Provider>\n  );\n}\nfunction useCart() {\n  const value = useContext(CartContext);\n  if (!value) throw new Error("Нет CartProvider");\n  return value;\n}\nconst CartBadge = () => <span>🛒 {useCart().cart.length}</span>;';
  // n: состояние узлов — t транзит, u читает контекст, f перерисовался, e ошибка
  const X = [
    { code: DRILL, line: [2, 3, 6, 7, 11, 12, 14, 15], provider: false, box: false, badge: 0,
      n: { Layout: ['t', 'cart'], Header: ['t', 'cart'], CartBadge: ['u', 'cart'], Page: ['t', 'onAdd'], ProductCard: ['t', 'onAdd'], AddButton: ['u', 'onAdd'] },
      say: 'Корзина живёт в App. Чтобы дойти до значка и кнопки, props идут через Layout, Header, Page, ProductCard — а им корзина не нужна.', term: 'prop drilling — «сверление» props' },
    { code: CTX, line: [1], provider: false, box: true, badge: 0,
      n: { Layout: ['t', 'cart'], Header: ['t', 'cart'], CartBadge: ['u', 'cart'], Page: ['t', 'onAdd'], ProductCard: ['t', 'onAdd'], AddButton: ['u', 'onAdd'] },
      say: '`createContext` — «коробка» для общих данных. Пока пустая (null). Тип — CartValue или null.', term: 'context — контекст' },
    { code: CTX, line: [2, 3, 4, 5, 6, 7, 8, 9, 10], provider: true, box: true, badge: 0,
      n: {},
      say: 'Провайдер кладёт в коробку `{ cart, add }` и оборачивает всё дерево. Props из середины убрали — Layout и Page больше не знают о корзине.', term: 'Provider — поставщик' },
    { code: CTX, line: [11, 12, 13, 14, 15, 16], provider: true, box: true, badge: 0,
      n: { CartBadge: ['u', 'useCart()'], AddButton: ['u', 'useCart()'] },
      say: 'Кому нужно — берёт сам: `useCart()` в значке и в кнопке. Свой хук проверяет null — TypeScript доволен.', term: 'useContext — читать контекст' },
    { code: CTX, line: [4, 6, 16], provider: true, box: true, badge: 1, click: true,
      n: { CartBadge: ['f', '🛒 1'], AddButton: ['u', 'add(p)'] },
      say: 'Клик: add → setCart в провайдере → новое value → все, кто читает контекст, перерисовались. Значок показал 1.', term: 're-render consumers' },
    { code: CTX, line: [12, 13], provider: true, box: true, badge: 1, outside: true,
      n: { CartBadge: ['u', 'useCart()'], AddButton: ['u', 'useCart()'] },
      say: 'Компонент ВНЕ провайдера вызвал useCart — контекст null, наш хук сразу бросает понятную ошибку. Без проверки было бы «cannot read … of null».', term: 'outside provider ⚠' },
  ];
  const BR = [['Layout', 'Header', 'CartBadge'], ['Page', 'ProductCard', 'AddButton']];

  window.LESSON = {
    track: 'react', n: 9, title: 'Context API',
    methods: ['createContext', 'useContext', 'useCart', 'useTheme', 'useUser', 'useLang', 'useState', 'useEffect'],
    materials: {
      joint: { title: 'Вместе: тема и пользователь', files: ['src/App.tsx', 'src/main.tsx', 'package.json'] },
      solo: { title: 'Самостоятельно: язык интерфейса', files: ['src/App.tsx', 'src/texts.ts', 'package.json'] },
      homework: { title: 'Домашнее задание: корзина через контекст', files: ['src/App.tsx', 'src/products.ts', 'package.json'] },
    },
    platform: {
      homework: `«Корзина через контекст»

Корзина магазина в контексте: каталог, значок в шапке и панель корзины берут данные из useCart() — без передачи через props. Добавление, количество, удаление, итог, сохранение после F5 и оформление заказа.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm run dev — откройте адрес из терминала.
4. ТЗ — в src/App.tsx. Контекст создайте в новом файле src/CartContext.tsx.
5. Проверка типов: npm run check — 0 ошибок.

Что нужно сделать (10 шагов):
• createContext, CartProvider и свой хук useCart с проверкой;
• каталог и значок в шапке без props;
• повторное добавление (qty + 1), панель корзины, итог;
• кнопки «−», «+», «✕», сохранение в localStorage;
• оформление заказа.

В конце App.tsx письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Данные для всех —<br><span>без передачи</span>',
      sub: 'Тема, пользователь, корзина нужны в разных концах дерева. Контекст отдаёт их напрямую — без props через каждый уровень.',
      pills: ['prop drilling', 'createContext', 'Provider', 'useContext', 'свой хук', 'несколько контекстов'],
      console: [['useContext(Ctx)', '{ cart, add }', 'element'], ['вне провайдера', 'null', 'null'], ['useCart() вне', 'Error', 'error'], ['theme', '"dark"', 'string']],
      input: 'const { cart, add } = useCart();',
      caption: 'context',
    },
    end: {
      h1: 'Провайдер даёт,<br><em>хук забирает.</em>',
      p: 'createContext создаёт «коробку», Provider кладёт в неё значение и оборачивает дерево, свой хук с useContext достаёт его где угодно внутри. Общие данные — в контексте, остальное — по-прежнему в props и useState.',
      tags: ['createContext<T | null>(null)', '<Ctx.Provider value={…}>', 'useContext(Ctx)', 'useCart() + throw', 'вычислять в провайдере'],
      next: 'оптимизация и useRef — когда перерисовок слишком много и как достать DOM-элемент.',
    },

    views: {
      // Дерево компонентов: props сквозь всех → контекст напрямую
      context(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, X.length - 1)), t = X[i];
        const node = (name) => {
          const [k, note] = t.n[name] || ['p', ''];
          const label = { t: 'транзит', u: 'читает', f: 'перерисован', p: '' }[k];
          return '<div class="cx-node ' + k + '"><b>' + name + '</b>' + (note ? '<code>' + h.esc(note) + '</code>' : '') + (label ? '<span>' + label + '</span>' : '') + '</div>';
        };
        const branches = BR.map((b) => '<div class="cx-branch">' + b.map(node).join('<i class="cx-down"></i>') + '</div>').join('');
        const tree = '<div class="cx-app"><b>App</b>' + (t.provider ? '' : '<code>cart, add</code>') + '</div><div class="cx-fork"></div>'
          + '<div class="cx-frame' + (t.provider ? ' on' : '') + '">' + (t.provider ? '<span class="cx-label">CartContext.Provider value={{ cart, add }}</span>' : '') + '<div class="cx-branches">' + branches + '</div></div>'
          + (t.outside ? '<div class="cx-out"><b>Footer</b><span>вне провайдера → Error</span></div>' : '');
        return '<div class="pair cx-pair"><div class="pane left"><div class="pane-heading"><span>' + (t.code === DRILL ? 'App.tsx — без контекста' : 'CartContext.tsx') + '</span><span>ШАГ ' + (i + 1) + ' / ' + X.length + '</span></div>' + h.codeWindow(t.code, { active: t.line }) + h.stepButtons(i, X.length) + '</div>'
          + '<div class="pane right"><div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>'
          + (t.box ? '<div class="cx-box"><span class="caps">коробка-контекст</span><code>' + (t.provider ? '{ cart: [' + (t.badge ? 'Лампа' : '') + '], add }' : 'null') + '</code></div>' : '')
          + '<div class="cx-tree">' + tree + '</div></div></div>';
      },
    },

    guess: {
      main: {
        prompt: 'что будет?', cols: 4,
        items: [['useContext без Provider', 'значение по умолчанию (null)', 'null'], ['свой хук вне провайдера', 'понятная Error', 'error'], ['Provider value меняется', 'читатели перерисуются', 'element'], ['контекст для текста поиска', 'лишнее — useState', 'string'],
          ['два Provider вложены', 'работают оба', 'boolean'], ['useContext в обычной функции', '✗ хук вне компонента', 'error'], ['total в useState провайдера', 'лишнее — вычислить', 'string'], ['Provider ниже читателя', 'читатель не видит', 'null']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 1, notes: 'React #9. После хакатона все почувствовали: корзину и избранное приходится тащить через props. Сегодня — контекст. План: 5 — разминка, 30 — теория и дерево, 35 — вместе, 15 — сами, 5 — итог.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>props</em>', lead: 'React #2 и хакатон.', minutes: 2,
        code: 'function App() {\n  const [count, setCount] = useState(3);\n  return <Layout count={count} />;\n}\nfunction Layout({ count }: { count: number }) {\n  return <Header />;\n}\nfunction Header() {\n  return <Badge />;   // как достать count?\n}', question: 'Как Badge получит count?', choices: ['useState(3) в Badge', 'передать через Layout и Header', 'глобальная переменная', 'никак'], correct: 1,
        explain: 'Без контекста — только через каждый уровень. Это и есть prop drilling — сегодня его уберём.', notes: 'Спросите: «а если уровней 6?»' },
      { type: 'context', tag: 'дерево', section: 'Проблема', title: 'Props сквозь всех → <em>контекст</em>', lead: 'Нажимайте «Следующий шаг»: кто транзит, кто читает.', minutes: 6, steps: X.length, notes: 'Главное: после Provider середина дерева «чистая». Шаг 6 — зачем проверка в хуке.' },
      { type: 'theory', tag: 'createContext', section: 'Контекст', title: 'Три части <em>контекста</em>', lead: 'Создать — положить — достать.', minutes: 5,
        code: '// 1. создать (один раз, в своём файле)\nconst ThemeContext = createContext<ThemeValue | null>(null);\n\n// 2. положить — провайдер вокруг дерева\nexport function ThemeProvider({ children }: { children: ReactNode }) {\n  const [theme, setTheme] = useState<Theme>("light");\n  const toggle = () => setTheme(theme === "light" ? "dark" : "light");\n  return (\n    <ThemeContext.Provider value={{ theme, toggle }}>\n      {children}\n    </ThemeContext.Provider>\n  );\n}\n\n// 3. достать — в любом компоненте внутри\nconst { theme, toggle } = useContext(ThemeContext)!;',
        items: [['createContext', 'Тип значения и значение по умолчанию (обычно null).', 'create'], ['Provider', 'Компонент со state, value — что получат все внутри.', 'provide'], ['useContext', 'Читает ближайший Provider выше по дереву.', 'consume']],
        notes: 'children — React #2: всё, что внутри тега провайдера.' },
      { type: 'theory', tag: 'свой хук', section: 'Контекст', title: 'Свой хук <em>useTheme</em>', lead: 'Так пишут в реальных проектах: контекст спрятан, наружу — хук.', minutes: 4,
        code: '// ThemeContext.tsx\nexport function useTheme() {\n  const value = useContext(ThemeContext);\n  if (!value) {\n    throw new Error("useTheme — только внутри ThemeProvider");\n  }\n  return value;          // ThemeValue, не null\n}\n\n// любой компонент\nfunction ThemeButton() {\n  const { theme, toggle } = useTheme();\n  return <button onClick={toggle}>{theme}</button>;\n}',
        items: [['Проверка null', 'Забыли провайдер — сразу понятная ошибка.', 'guard'], ['Типы', 'После проверки TypeScript знает: value есть (TS #3 сужение).', 'narrowing'], ['Имя use…', 'Функция с хуками внутри — тоже хук. Правила хуков те же.', 'custom hook']],
        notes: 'Свои хуки подробно — React #14. Здесь — первый пример.' },
      { type: 'theory', tag: 'когда', section: 'Когда нужен', title: 'Контекст — <em>не для всего</em>', lead: 'Контекст — для того, что нужно многим и далеко.', minutes: 4,
        code: '// ✓ в контексте — нужно многим, меняется редко\n<ThemeProvider>       // тема\n  <UserProvider>      // кто вошёл\n    <CartProvider>    // корзина\n      <App />\n    </CartProvider>\n  </UserProvider>\n</ThemeProvider>\n\n// ✗ не в контексте\nconst [query, setQuery] = useState("");   // поиск — одной странице\n<ProductCard product={p} />                // данные — родитель → ребёнок\n\n// вычислять в провайдере, а не хранить\nconst count = items.reduce((s, i) => s + i.qty, 0);',
        items: [['Да', 'Тема, язык, пользователь, корзина.', 'global state'], ['Нет', 'Поля формы, поиск, данные строки списка.', 'local state'], ['Цена', 'Value изменился — все читатели перерисовались.', 're-render']],
        notes: 'Через урок — Redux: тот же принцип «общий стор», но для больших приложений.' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Что <em>будет</em>?', lead: 'Ученик отвечает — кликните по карточке.', minutes: 4, notes: 'Главные: без Provider — null; Provider ниже читателя.' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Ошибки с контекстом.', minutes: 4, notes: 'Самая частая — забыли обернуть в провайдер.' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>тема и пользователь</em>', lead: 'Сначала props сквозь всех, потом два контекста.', minutes: 35, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>язык интерфейса</em>', lead: 'Контекст со словарём: ru, ky, en — и lang у страницы.', minutes: 15, notes: 'Спрашивайте: «кто читает контекст? кто — нет?»' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: корзина через контекст.' },
    ],

    bugs: [
      { title: 'Забыли провайдер', problem: 'Хотели взять корзину из контекста, а получили ошибку «useCart — только внутри CartProvider».', ask: 'Где провайдер?', bad: 'createRoot(root).render(<App />);\n// useCart — только внутри CartProvider', good: '<CartProvider>\n  <App />\n</CartProvider>', why: 'useContext ищет провайдер ВЫШЕ по дереву. Нет — значение по умолчанию (null).' },
      { title: 'Провайдер ниже', problem: 'App сам рисует CartProvider и тут же читает useCart — а получает пусто.', ask: 'Видит ли компонент провайдер, который сам рисует?', bad: 'function App() {\n  const { count } = useCart();   // ✗\n  return <CartProvider>…</CartProvider>;\n}', good: 'function App() {\n  return <CartProvider><Header /></CartProvider>;\n}\n// useCart — внутри Header', why: 'Компонент, который рисует провайдер, сам его не видит.' },
      { title: 'value | null без проверки', problem: 'Хотели взять cart из контекста, а TS пишет: «Property cart does not exist on null».', ask: 'Где один раз проверить null?', bad: 'const { cart } = useContext(CartContext);\n// TS: Property cart does not exist on null', good: 'export function useCart() {\n  const v = useContext(CartContext);\n  if (!v) throw new Error("…");\n  return v;\n}', why: 'Свой хук проверяет null один раз — дальше всё типизировано.' },
      { title: 'Хранить total', problem: 'Удалили товар, а итоговая сумма не изменилась.', ask: 'Зачем хранить то, что можно вычислить?', bad: 'const [total, setTotal] = useState(0);\n// забыли обновить при удалении', good: 'const total = items.reduce(\n  (s, i) => s + i.qty * i.product.price, 0);', why: 'То, что можно вычислить, — вычисляйте (React #4).' },
      { title: 'Всё в один контекст', problem: 'Ввод каждой буквы в поиске перерисовывает всё приложение.', ask: 'Что не так с одним большим контекстом?', bad: '<AppContext.Provider value={{ theme, user, cart, query, … }}>', good: '<ThemeProvider><UserProvider><CartProvider>', why: 'Каждая буква поиска перерисует всех читателей. Делите по смыслу.' },
      { title: 'Хук вне компонента', problem: 'Вызвали useCart на уровне файла — React ругается.', ask: 'Где можно вызывать хуки?', bad: 'const cart = useCart();   // на уровне файла\nfunction Header() { … }', good: 'function Header() {\n  const { count } = useCart();\n  …\n}', why: 'Хуки — только внутри компонентов и других хуков.' },
    ],

    practice: {
      joint: {
        title: 'Тема и пользователь', files: 'src/App.tsx',
        tasks: [
          ['Проблема', 'props сквозь всех', 'drilling'],
          ['Контекст', 'createContext', 'НОВОЕ'],
          ['Провайдер', 'Provider value', 'НОВОЕ'],
          ['Хук', 'useTheme', 'НОВОЕ'],
          ['Без props', 'useTheme()', 'рефакторинг'],
          ['Пользователь', 'второй контекст', 'повтор'],
          ['Оба', 'два хука', 'вместе'],
          ['Запомнить', 'localStorage', 'JS #24'],
        ],
      },
      solo: {
        title: 'Язык интерфейса', files: 'src/App.tsx',
        tasks: [
          ['Контекст', 'LangContext', 'create'],
          ['Перевод', 't(key)', 'провайдер'],
          ['Заголовок', 't("title")', 'useLang'],
          ['Выбор', 'select', 'setLang'],
          ['Карточки', 'без props', 'useLang'],
          ['Счётчик', 'useState', 'локально'],
          ['Запомнить', 'localStorage', 'F5'],
          ['lang', 'documentElement', 'эффект'],
        ],
      },
    },

    glossary: [
      ['Контекст', 'context', '«контекст»', 'createContext()'],
      ['Поставщик', 'provider', '«провайдер»', '<Ctx.Provider value>'],
      ['Читатель', 'consumer', '«консьюмер»', 'useContext(Ctx)'],
      ['Сверление props', 'prop drilling', '«проп дриллинг»', 'props через всех'],
      ['Свой хук', 'custom hook', '«кастом хук»', 'useCart()'],
      ['Значение по умолчанию', 'default value', '«дефолт»', 'createContext(null)'],
      ['Общее состояние', 'global state', '«глобальный стейт»', 'тема, корзина'],
      ['Локальное состояние', 'local state', '«локальный»', 'useState в компоненте'],
      ['Дочерние элементы', 'children', '«чилдрен»', '{children}'],
      ['Тип узла React', 'ReactNode', '«реакт нод»', '{ children: ReactNode }'],
      ['Проверка-защита', 'guard', '«гард»', 'if (!v) throw'],
      ['Вложенные провайдеры', 'nested providers', '«вложенные»', '<A><B>…</B></A>'],
      ['Перерисовка читателей', 'consumer re-render', '«ререндер»', 'value изменился'],
      ['Тема оформления', 'theme', '«тема»', 'light / dark'],
    ],

    summary: [
      ['Проблема', 'drilling', ['Props через компоненты, которым они не нужны.', 'Чем глубже — тем больнее.', 'Контекст — прямая доставка.']],
      ['Создать', 'create', ['Свой файл: `XContext.tsx`.', '`createContext<Value | null>(null)`.', 'Тип Value — данные + функции.']],
      ['Провайдер', 'provider', ['Компонент с useState внутри.', '`<Ctx.Provider value={{ … }}>{children}`.', 'Вычисления — тоже там.']],
      ['Хук', 'useX', ['`useContext(Ctx)` + проверка null.', '`throw new Error(…)` вне провайдера.', 'Экспортируем Provider и хук.']],
      ['Где', 'tree', ['Провайдер оборачивает читателей.', 'Можно вкладывать несколько.', 'Читается ближайший выше.']],
      ['Когда', 'when', ['Тема, язык, пользователь, корзина.', 'Не для поиска и полей формы.', 'Value изменился — читатели перерисовались.']],
    ],
    exceptions: [
      'Без провайдера useContext вернёт значение по умолчанию (null).',
      'Компонент, который рисует Provider, сам его не читает.',
      'Свой хук с проверкой убирает «| null» для TypeScript.',
      'Хуки — только внутри компонентов и хуков.',
      'Каждое изменение value перерисовывает всех читателей.',
      'Не кладите всё в один контекст — делите по смыслу.',
      'count и total — вычисляйте в провайдере.',
      'children — тип ReactNode.',
      'Сохранение в localStorage — useState(() => …) + useEffect.',
      'Контекст не заменяет props: родитель → ребёнок — по-прежнему props.',
    ],
  };
})();
