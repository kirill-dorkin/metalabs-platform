/* React #9. Context API
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0: цели и главное для итога, две разминки
   голосованием, «без кода» шаблоном движка (рисунок «дом с роутером»), у каждой темы вопрос до объяснения и действие после.
   Свой вид «дерево» стал первой темой. Задания практики и домашнее задание прежние. */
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
    track: 'react', n: 9, title: 'Context API', standard: 2,
    methods: ['createContext', 'useContext', 'useCart', 'useTheme', 'useUser', 'useLang', 'useState', 'useEffect'],
    materials: {
      joint: { title: 'Практика: тема и пользователь', files: ['src/App.tsx', 'src/main.tsx', 'package.json'] },
      solo: { title: 'Дополнительно: язык интерфейса', files: ['src/App.tsx', 'src/texts.ts', 'package.json'] },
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
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Найти props, которые тащат сквозь всё дерево', 'drilling', 'Props идут через компоненты, которым не нужны: пора в контекст'],
        ['Передать данные через контекст', 'parts', '`createContext`, `<Ctx.Provider value>` и `useContext(Ctx)`'],
        ['Написать свой хук для контекста', 'hook', '`useTheme()` проверяет null и сразу даёт понятную ошибку'],
        ['Решить, что класть в контекст', 'when', 'Тема, язык, пользователь да; поля формы и поиск нет'],
      ],
    },
    end: {
      next: 'React #10: оптимизация и useRef, когда перерисовок слишком много и как достать элемент страницы.',
    },

    // «Без кода» (шаблон движка scene): провод через все комнаты или Wi-Fi на весь дом; props или контекст
    scene: { main: { steps: [{ art: 'wifi', label: 'Провод', wire: true, say: 'Ноутбуку в дальней комнате нужен интернет. Провод тянут через все комнаты, хотя им он не нужен.' }, { art: 'wifi', label: 'Wi-Fi', say: 'Роутер раздаёт сеть на весь дом. Любое устройство подключается само, без провода через стены.' }, { art: 'editor', label: 'React', ok: true, lines: ['const { theme } =', '  useTheme();'], bad: [2, 2, 12], tip: 'из контекста', say: 'Контекст как Wi-Fi: провайдер раздаёт данные всему дереву, а компонент берёт их хуком, без props через всех.' }], sum: 'Провайдер раздаёт данные всему дереву, компонент берёт их хуком.', term: 'context — контекст' } },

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

    slides: [
      { self: 'Тема урока: контекст. Данные, которые нужны многим компонентам на разных уровнях: тема, пользователь, корзина. Передаём их без props через всё дерево.\n\nНа обложке четыре умения: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1,
        notes: 'Прочитайте вслух четыре пункта. Связь с React #2: props идут сверху вниз по одному уровню. Сегодня, когда уровней много.' },
      { self: 'Разминка по уроку React #2: props идут от родителя к ребёнку по одному уровню. Чтобы count дошёл до Badge, его передают через Layout и Header.\n\nСегодня разберём, как обойтись без этого.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>props</em>', lead: 'Урок React #2: данные сверху вниз.', minutes: 2,
        code: 'function App() {\n  const [count, setCount] = useState(3);\n  return <Layout count={count} />;\n}\nfunction Layout({ count }: { count: number }) {\n  return <Header />;\n}\nfunction Header() {\n  return <Badge />;   // как достать count?\n}',
        question: 'Как Badge получит count?', choices: ['useState(3) в Badge', 'Передать через Layout и Header', 'Глобальной переменной', 'Никак'], correct: 1,
        explain: 'Props идут только от родителя к ребёнку: count придётся передать через Layout и Header, хотя им он не нужен.', notes: 'Голосование.' },
      { self: 'Разминка по уроку TS #3: после проверки на null TypeScript сужает тип. Ниже if значение уже точно не null.\n\nСегодня на этом построим свой хук для контекста.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>сужение</em>', lead: 'Урок TS #3: проверка на null.', minutes: 2,
        code: 'function read(v: ThemeValue | null) {\n  if (!v) throw new Error("нет темы");\n  return v.theme;\n}', question: 'Какой тип у v в строке return?',
        choices: ['ThemeValue', 'ThemeValue | null', 'null', 'any'], correct: 0,
        explain: 'Если v равен null, функция бросила ошибку и дальше не пошла. Ниже if TypeScript знает: v это ThemeValue.', notes: 'Голосование.' },
      { self: 'Контекст похож на Wi-Fi в доме: роутер раздаёт сеть всем, и провод через каждую комнату не нужен.\n\nВ React провайдер раздаёт данные всему дереву компонентов, а нужный компонент берёт их хуком.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Context API: <em>данные без проводов</em>',
        lead: 'Как Wi-Fi вместо провода через все комнаты.', minutes: 2,
        notes: 'Без кода. Спросите: «если ноутбук переставят в другую комнату, что с проводом?» Тянуть заново. Так и props.' },
      { self: 'Пройдите по шагам: корзину нужно показать в значке шапки, а лежит она в App. Сначала props тащат через Layout и Header, которым они не нужны. Потом то же через контекст.\n\nСмотрите, кто только передаёт дальше, а кто читает.', id: 'drilling', type: 'context', tag: 'тема 1 из 4', section: 'Проблема', title: 'Props сквозь всех → <em>контекст</em>', lead: 'Нажимайте «Следующий шаг»: кто транзит, кто читает.', minutes: 4, steps: X.length, notes: 'Главное: после Provider середина дерева «чистая». Шаг 6 — зачем проверка в хуке.' },
      { self: 'Проверьте себя: в каком случае контекст действительно нужен?', type: 'quiz', vote: true, tag: 'проверка', section: 'Проблема',
        title: 'Когда <em>нужен</em> контекст?', lead: 'Четыре случая.', minutes: 2, question: 'Где контекст к месту?',
        choices: ['Тему читают шапка, кнопки и карточки на разных уровнях', 'Родитель передаёт товар в свою карточку', 'Текст в поле поиска одной страницы', 'Счётчик внутри одной кнопки'],
        correct: 0, explain: 'Тема нужна многим компонентам на разных уровнях: это случай контекста. Остальное решают props или useState в одном компоненте.',
        notes: 'Голосование.' },
      { self: 'Проверьте себя до объяснения: контекст создали со значением по умолчанию null, а компонент прочитал его вне провайдера. Что он получит?',
        type: 'quiz', vote: true, tag: 'как думаете', section: 'Контекст', title: 'Без <em>провайдера</em>', lead: 'useContext вне Provider.', minutes: 2,
        code: 'const ThemeContext = createContext<ThemeValue | null>(null);\n\n// компонент вне ThemeContext.Provider\nconst ctx = useContext(ThemeContext);',
        question: 'Что будет в ctx?', choices: ['null: значение по умолчанию', 'Ошибка', 'undefined', 'Пустой объект'], correct: 0,
        explain: 'Без провайдера useContext возвращает значение по умолчанию из createContext, здесь null. Значение получат только компоненты внутри Provider.',
        notes: 'Голосование до объяснения.' },
      { self: 'У контекста три части. createContext создаёт его: тип значения и значение по умолчанию, обычно null.\n\nProvider кладёт значение: компонент с состоянием оборачивает дерево, и value получат все внутри.\n\nuseContext достаёт значение в любом компоненте внутри провайдера.',
        id: 'parts', focus: [[1, 2], [4, 11], [13, 14]], type: 'theory', tag: 'тема 2 из 4', section: 'Контекст', title: 'Три части <em>контекста</em>',
        lead: 'Создать, положить, достать.', minutes: 3, file: 'ThemeContext.tsx',
        code: '// 1. создать: тип и значение по умолчанию\nconst ThemeContext = createContext<ThemeValue | null>(null);\n\n// 2. положить: провайдер вокруг дерева\nfunction ThemeProvider({ children }: Props) {\n  const [theme, setTheme] = useState<Theme>("light");\n  return (\n    <ThemeContext.Provider value={{ theme, setTheme }}>\n      {children}\n    </ThemeContext.Provider>\n  );\n}\n// 3. достать: в любом компоненте внутри\nconst ctx = useContext(ThemeContext);',
        items: [['createContext', 'Тип значения и значение по умолчанию, обычно null.', 'create — создать'], ['Provider', 'Компонент с состоянием: value получат все внутри.', 'provide — раздать'], ['useContext', 'Читает ближайший Provider выше по дереву.', 'consume — прочитать']],
        notes: 'Provider ставят в main.tsx вокруг App или вокруг части дерева, где данные нужны.' },
      { self: 'Попробуйте сами: провайдер языка раздаёт lang, а кнопка его читает.', type: 'try', tag: 'пропуски', section: 'Контекст',
        title: 'Раздайте <em>язык</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// контекст языка LangContext:\n//   провайдер раздаёт { lang, setLang }\n//   кнопка читает lang\n//   и показывает его на себе']],
        file: 'LangContext.tsx', task: 'Что вписать вместо каждого ___?',
        how: '<LangContext.___ value={{ lang, setLang }}>\n  {children}\n</LangContext.Provider>\n\nconst ctx = ___(LangContext);\nreturn <button>{ctx?.lang}</button>;',
        answer: '<LangContext.Provider value={{ lang, setLang }}>\n  {children}\n</LangContext.Provider>\n\nconst ctx = useContext(LangContext);\nreturn <button>{ctx?.lang}</button>;',
        lines: [['LangContext.Provider', 'раздаёт value всем внутри.'], ['useContext(LangContext)', 'читает ближайший провайдер.']],
        notes: 'ctx?.lang: ctx может быть null. Следующая тема уберёт эту проверку в свой хук.' },
      { self: 'Проверьте себя до объяснения: useContext вернул ThemeValue | null. Что скажет TypeScript на ctx.theme?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Свой хук', title: 'А если <em>null</em>?', lead: 'Тип ThemeValue | null.', minutes: 2,
        code: 'const ctx = useContext(ThemeContext);\nreturn <p>{ctx.theme}</p>;', question: 'Что скажет TypeScript?',
        choices: ['Ошибка: ctx может быть null', 'Ничего', 'theme будет undefined', 'Ошибка только в браузере'], correct: 0,
        explain: 'TypeScript помнит, что вне провайдера там null. Проверку пишут один раз, в своём хуке.', notes: 'Голосование до объяснения.' },
      { self: 'Свой хук это функция с именем на use, внутри которой вызывают другие хуки. useTheme читает контекст и проверяет null.\n\nЗабыли провайдер: сразу понятная ошибка, а не тихая поломка. После проверки TypeScript знает, что значение есть, как в TS #3.\n\nКомпоненты пишут коротко: `const { theme } = useTheme()`.',
        id: 'hook', focus: [[2, 8], [3, 6], [11, 12]], type: 'theory', tag: 'тема 3 из 4', section: 'Свой хук', title: 'Свой хук <em>useTheme</em>',
        lead: 'Проверка null в одном месте.', minutes: 3, file: 'ThemeContext.tsx',
        code: '// ThemeContext.tsx\nexport function useTheme() {\n  const value = useContext(ThemeContext);\n  if (!value) {\n    throw new Error("useTheme без ThemeProvider");\n  }\n  return value;   // ThemeValue, не null\n}\n\n// любой компонент\nfunction ThemeButton() {\n  const { theme, setTheme } = useTheme();\n  return <button>{theme}</button>;\n}',
        items: [['Имя на use', 'Функция с хуками внутри тоже хук. Правила те же.', 'custom hook — свой хук'], ['Проверка null', 'Забыли провайдер: сразу понятная ошибка.', 'guard — проверка'], ['Коротко в компонентах', 'Одна строка: `const { theme } = useTheme()`.', 'narrowing — сужение типа']],
        notes: 'Так делают в каждом контексте: useCart, useUser, useLang.' },
      { self: 'Проверьте себя: App забыли обернуть в ThemeProvider, а кнопка вызывает useTheme(). Что будет?', type: 'quiz', vote: true, tag: 'проверка',
        section: 'Свой хук', title: 'Забыли <em>провайдер</em>', lead: 'useTheme() без ThemeProvider.', minutes: 2, question: 'Что будет при открытии страницы?',
        choices: ['Ошибка «useTheme без ThemeProvider»', 'Тема светлая по умолчанию', 'Тихо пустая кнопка', 'Ничего'], correct: 0,
        explain: 'value равен null, и хук бросает ошибку со своим текстом. Сразу понятно, что исправить: обернуть App в провайдер.', notes: 'Голосование.' },
      { self: 'Проверьте себя до объяснения: текст в поле поиска нужен только странице меню. Класть его в контекст?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Когда', title: 'Поиск <em>в контекст</em>?', lead: 'Поле поиска одной страницы.', minutes: 2,
        question: 'Класть текст поиска в контекст?',
        choices: ['Нет: хватит useState в странице меню', 'Да, всё общее в контекст', 'Да, иначе не заработает', 'Только в localStorage'], correct: 0,
        explain: 'Поиск нужен одной странице: useState там, где он нужен. Контекст для данных, которые нужны многим на разных уровнях.',
        notes: 'Голосование до объяснения.' },
      { self: 'В контекст кладут то, что нужно многим компонентам на разных уровнях и меняется нечасто: тему, язык, пользователя, корзину.\n\nПоля формы, поиск одной страницы, данные строки списка остаются в useState и props.\n\nУ контекста есть цена: поменялось значение, и перерисовались все, кто его читает.',
        id: 'when', focus: [[1, 8], [10, 12], [2, 4]], type: 'theory', tag: 'тема 4 из 4', section: 'Когда', title: 'Контекст <em>не для всего</em>',
        lead: 'Общее многим, меняется редко.', minutes: 3, file: 'main.tsx',
        code: '// ✓ в контексте: нужно многим, меняется редко\n<ThemeProvider>   // тема\n  <UserProvider>   // кто вошёл\n    <CartProvider>   // корзина\n      <App />\n    </CartProvider>\n  </UserProvider>\n</ThemeProvider>\n\n// ✗ не в контексте\nconst [query, setQuery] = useState("");   // поиск\n<ProductCard product={p} />   // родитель → ребёнок',
        items: [['Да', 'Тема, язык, пользователь, корзина.', 'global state — общее состояние'], ['Нет', 'Поля формы, поиск, данные строки списка.', 'local state — своё состояние'], ['Цена', 'Значение поменялось: перерисовались все, кто читает.', 're-render — перерисовка']],
        notes: 'Итоги (число товаров, сумму) не хранят, а считают в провайдере из корзины.' },
      { self: 'Проверьте себя: что из этого лучше положить в контекст?', type: 'quiz', vote: true, tag: 'проверка', section: 'Когда',
        title: 'Что <em>в контекст</em>?', lead: 'Четыре кандидата.', minutes: 2, question: 'Что положить в контекст?',
        choices: ['Язык интерфейса', 'Текст в поле поиска', 'Открыто ли одно окно', 'Цену одной карточки'], correct: 0,
        explain: 'Язык нужен почти всем компонентам и меняется редко. Остальное нужно одному месту: useState или props.', notes: 'Голосование.' },
      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала читаем ошибку, потом исправляем.', minutes: 3,
        notes: 'Каждый раз спрашивайте: «этот компонент внутри провайдера?»' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm run dev. В конце npm run check: 0 ошибок.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>тема и пользователь</em>',
        lead: 'Два контекста и свои хуки.', minutes: 35, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока. Дальше самостоятельная работа и домашнее задание.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное. Потом тест урока.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: язык интерфейса. Контекст языка, свой хук useLang и переключатель в шапке.\n\nПосле каждого шага сохраняйте файл и смотрите страницу. В конце npm run check: 0 ошибок.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>язык интерфейса</em>',
        lead: 'Контекст языка и свой хук.', minutes: 15, notes: 'Для тех, кто сделал практику урока раньше. Не успели: по желанию дома.' },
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
