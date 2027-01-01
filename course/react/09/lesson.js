/* React #9. Context API
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0.
   23.12 продуман для новичков (Кирилл: «чтобы темы понятно разбирались даже для новичка»): пять тем с кодом, каждая строится
   из прошлой. 1) props сквозь дерево; 2) три части контекста на простой строке "light"; 3) провайдер с состоянием и функцией
   в value, отсюда null по умолчанию; 4) свой хук убирает null; 5) что класть в контекст и свой контекст на каждую тему данных.
   Код всех тем скомпилирован TypeScript и выполнен (вывод на слайдах совпадает). Дерево «по шагам» стоит после темы 3:
   до него ученик уже знает все части, которые там показаны. Задания практики и домашнее задание прежние. */
(() => {
  // Тема 1 и первый шаг дерева: корзина в App, props идут через Layout и Header до значка
  const DRILL = 'function App() {\n  const [cart, setCart] = useState<string[]>([]);\n  return <Layout cart={cart} />;\n}\nfunction Layout({ cart }: { cart: string[] }) {\n  return <Header cart={cart} />;   // сам не использует\n}\nfunction Header({ cart }: { cart: string[] }) {\n  return <CartBadge cart={cart} />;   // и этот тоже\n}\nfunction CartBadge({ cart }: { cart: string[] }) {\n  return <span>🛒 {cart.length}</span>;\n}';
  // Дерево «по шагам» после темы 3: только то, что уже объяснено (без своего хука, он в теме 4)
  const CTX = 'type CartValue = { cart: string[]; add: (name: string) => void };\nconst CartContext = createContext<CartValue | null>(null);\nfunction CartProvider({ children }: { children: ReactNode }) {\n  const [cart, setCart] = useState<string[]>([]);\n  const add = (name: string) => setCart([...cart, name]);\n  return (\n    <CartContext.Provider value={{ cart, add }}>\n      {children}\n    </CartContext.Provider>\n  );\n}\nfunction CartBadge() {\n  const ctx = useContext(CartContext);\n  return <span>🛒 {ctx?.cart.length}</span>;\n}';
  // n: состояние узлов: t передаёт дальше, u читает, f перерисовался
  const READ = { CartBadge: ['u', 'useContext'], AddButton: ['u', 'useContext'] };
  const X = [
    { code: DRILL, line: [2, 3, 5, 6, 8, 9, 11, 12], provider: false, box: false, badge: 0,
      n: { Layout: ['t', 'cart'], Header: ['t', 'cart'], CartBadge: ['u', 'cart'], Page: ['t', 'add'], AddButton: ['u', 'add'] },
      say: 'Без контекста. Корзина живёт в App. Layout и Header получают cart только для того, чтобы отдать дальше. Кнопке нужна вторая цепочка через Page.', term: 'prop drilling — props сквозь дерево' },
    { code: CTX, line: [1, 2], provider: false, box: true, badge: 0,
      n: { Layout: ['t', 'cart'], Header: ['t', 'cart'], CartBadge: ['u', 'cart'], Page: ['t', 'add'], AddButton: ['u', 'add'] },
      say: '`createContext` создаёт контекст. Провайдера ещё нет, поэтому в нём значение по умолчанию: null.', term: 'default value — значение по умолчанию' },
    { code: CTX, line: [3, 4, 5, 6, 7, 8, 9, 10, 11], provider: true, box: true, badge: 0,
      n: {},
      say: 'CartProvider оборачивает дерево и кладёт в value `{ cart, add }`. Layout, Header и Page больше ничего не передают.', term: 'Provider — поставщик' },
    { code: CTX, line: [12, 13, 14, 15], provider: true, box: true, badge: 0,
      n: READ,
      say: 'Значок и кнопка берут данные сами: `useContext(CartContext)`. Середина дерева о корзине не знает.', term: 'useContext — прочитать контекст' },
    { code: CTX, line: [5, 7, 14], provider: true, box: true, badge: 1,
      n: { CartBadge: ['f', '🛒 1'], AddButton: ['u', 'add("Латте")'] },
      say: 'Клик по кнопке: `add` меняет cart в провайдере. Новое value получают все, кто читает контекст: значок показал 1.', term: 're-render — перерисовка' },
    { code: CTX, line: [13, 14], provider: true, box: true, badge: 1, outside: true,
      n: READ,
      say: 'Значок в Footer стоит вне провайдера: useContext вернул null, и значок пустой. Ошибки нет, поломку легко не заметить. Тема 4 это исправит.', term: 'вне провайдера: значение по умолчанию' },
  ];
  const BR = [['Layout', 'Header', 'CartBadge'], ['Page', 'AddButton']];

  window.LESSON = {
    track: 'react', n: 9, title: 'Context API', standard: 2,
    methods: ['createContext', 'useContext', 'useCart', 'useTheme', 'useUser', 'useLang', 'useState', 'useEffect'],
    materials: {
      joint: { title: 'Практика: тема и пользователь', files: ['src/App.tsx', 'src/main.tsx', 'package.json'] },
      solo: { title: 'Дополнительно: язык интерфейса', files: ['src/App.tsx', 'src/texts.ts', 'package.json'] },
      homework: { title: 'Домашнее задание: корзина через контекст', files: ['src/App.tsx', 'src/CartContext.tsx', 'src/products.ts', 'package.json'] },
    },
    platform: {
      homework: `«Корзина через контекст»

Корзина магазина живёт в контексте: каталог, значок в шапке и панель корзины берут её сами через useCart(), без передачи через props.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm run dev, потом откройте адрес из терминала.
4. ТЗ в src/App.tsx, компоненты пишите там же, под строкой «ВАШ КОД». Корзину пишите в src/CartContext.tsx. В первых двух шагах есть «Как» с пропусками ___, остальное пишете сами.
5. Проверка типов: npm run check, должно быть 0 ошибок.

Что нужно сделать (9 шагов):
• шаги 1 и 2: контекст, провайдер и свой хук useCart с проверкой;
• шаг 3: значок в шапке, сколько штук в корзине;
• шаг 4: каталог и кнопка «В корзину»;
• шаги 5 и 6: строки корзины, тот же товар второй раз;
• шаг 7: итог в сомах;
• шаг 8: убрать товар из корзины;
• шаг 9: корзина остаётся после F5.
Бонус по желанию: кнопки «−» и «+», оформление заказа.

В конце App.tsx письменно ответьте на 3 вопроса.
Если что-то забыли, откройте презентацию урока или шпаргалку SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Найти props, которые идут сквозь всё дерево', 'drilling', 'Layout и Header только передают cart дальше: это prop drilling'],
        ['Передать данные через контекст', 'parts', '`createContext` создаёт, `Provider` раздаёт, `useContext` читает'],
        ['Менять данные контекста из любого компонента', 'update', 'В value кладут значение и функцию: `{{ theme, setTheme }}`'],
        ['Написать свой хук для контекста', 'hook', '`useTheme()` проверяет null и без провайдера даёт понятную ошибку'],
        ['Решить, что класть в контекст', 'when', 'В контекст то, что нужно многим: тема, пользователь, корзина'],
      ],
    },
    end: {
      next: 'React #10: оптимизация и useRef, когда перерисовок слишком много и как достать элемент страницы.',
    },

    // «Без кода» (шаблон движка scene): провод через все комнаты или Wi-Fi на весь дом; props или контекст
    scene: { main: { steps: [
      { art: 'wifi', label: 'Провод', wire: true, say: 'Ноутбуку в дальней комнате нужен интернет. Провод от роутера тянут через все комнаты, хотя им он не нужен.' },
      { art: 'wifi', label: 'Wi-Fi', say: 'Роутер раздаёт сеть на весь дом. Ноутбук в любой комнате подключается сам, через соседние комнаты ничего не тянут.' },
      { art: 'wifi', label: 'В React', rooms: ['App', 'Layout', 'Header'], router: 'Provider', devices: ['CartBadge'], say: 'Провайдер как роутер: раздаёт данные всему дереву. Компонент на любой глубине берёт их сам, без props через Layout и Header.' },
    ], sum: 'Провайдер раздаёт данные всем внутри, компонент берёт их сам.', term: 'context — контекст: общие данные дерева' } },

    views: {
      // Дерево компонентов: props сквозь всех → контекст напрямую
      context(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, X.length - 1)), t = X[i];
        const node = (name) => {
          const [k, note] = t.n[name] || ['p', ''];
          const label = { t: 'передаёт', u: 'читает', f: 'перерисован', p: '' }[k];
          return '<div class="cx-node ' + k + '"><b>' + name + '</b>' + (note ? '<code>' + h.esc(note) + '</code>' : '') + (label ? '<span>' + label + '</span>' : '') + '</div>';
        };
        const branches = BR.map((b) => '<div class="cx-branch">' + b.map(node).join('<i class="cx-down"></i>') + '</div>').join('');
        const tree = '<div class="cx-app"><b>App</b>' + (t.provider ? '' : '<code>cart, add</code>') + '</div><div class="cx-fork"></div>'
          + '<div class="cx-frame' + (t.provider ? ' on' : '') + '">' + (t.provider ? '<span class="cx-label">CartContext.Provider value={{ cart, add }}</span>' : '') + '<div class="cx-branches">' + branches + '</div></div>'
          + (t.outside ? '<div class="cx-out"><b>Footer</b><span>вне провайдера: null</span></div>' : '');
        return '<div class="pair cx-pair"><div class="pane left"><div class="pane-heading"><span>' + (t.code === DRILL ? 'Без контекста' : 'С контекстом') + '</span><span>ШАГ ' + (i + 1) + ' / ' + X.length + '</span></div>' + h.codeWindow(t.code, { active: t.line, caption: t.code === DRILL ? 'App.tsx' : 'CartContext.tsx' }) + h.stepButtons(i, X.length) + '</div>'
          + '<div class="pane right"><div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>'
          // место под рамку «контекст» занято и на шаге 1: дерево не прыгает вниз на шаге 2
          + '<div class="cx-box"' + (t.box ? '' : ' style="visibility:hidden"') + '><span class="caps">контекст</span><code>' + (t.provider ? '{ cart: [' + (t.badge ? '"Латте"' : '') + '], add }' : 'null') + '</code></div>'
          + '<div class="cx-tree">' + tree + '</div></div></div>';
      },
    },

    slides: [
      { self: 'Тема урока: контекст. Это данные, которые нужны многим компонентам на разных уровнях: тема оформления, пользователь, корзина. Сегодня научимся передавать их без props через всё дерево.\n\nНа обложке пять умений: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1,
        notes: 'Прочитайте вслух пять пунктов. Связь с React #2: props идут сверху вниз по одному уровню. Сегодня разберём, что делать, когда уровней много.' },
      { self: 'Разминка по уроку React #2: всё, что написано между тегами компонента, приходит в prop `children`.\n\nСегодня так устроен провайдер: он оборачивает всё приложение и показывает его через `{children}`.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>children</em>', lead: 'Урок React #2: содержимое между тегами.', minutes: 2,
        code: 'function Card({ children }: { children: ReactNode }) {\n  return <div className="card">{children}</div>;\n}\n\n<Card>\n  <h2>Латте</h2>\n</Card>',
        question: 'Что окажется внутри div?', choices: ['<h2>Латте</h2>', 'Ничего, div пустой', 'Слово children', 'Ошибка: у Card нет props'], correct: 0,
        explain: 'Всё между `<Card>` и `</Card>` приходит в `children`, и Card показывает это внутри div. Провайдер контекста сегодня устроен так же.', notes: 'Голосование. Если путаются, напомните слайд children из React #2.' },
      { self: 'Разминка по уроку TS #3: после проверки на null TypeScript сужает тип. Ниже if значение уже точно не null.\n\nСегодня на этом построим свой хук для контекста.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>сужение</em>', lead: 'Урок TS #3: проверка на null.', minutes: 2,
        code: 'function read(v: string | null) {\n  if (!v) throw new Error("нет темы");\n  return v.toUpperCase();\n}', question: 'Какой тип у v в строке return?',
        choices: ['string', 'string | null', 'null', 'any'], correct: 0,
        explain: 'Если v равен null, функция бросила ошибку и дальше не пошла. Ниже if TypeScript знает: v это string, и `toUpperCase()` разрешён.', notes: 'Голосование. Спросите: «а без if что скажет TypeScript на v.toUpperCase()?» Что v может быть null.' },
      { self: 'Контекст похож на Wi-Fi в доме. Провод от роутера пришлось бы тянуть через все комнаты, а Wi-Fi раздаёт сеть всем сразу.\n\nВ React провайдер раздаёт данные всему дереву компонентов, а нужный компонент берёт их сам.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Контекст раздаёт данные <em>всему дереву</em>',
        lead: 'Как Wi-Fi вместо провода через все комнаты.', minutes: 2,
        notes: 'Без кода. Спросите: «ноутбук переставили в другую комнату, что с проводом?» Тянуть заново через другие комнаты. С props так же: новый уровень дерева, и его props тоже правят.' },

      // ── Тема 1. Props сквозь всё дерево
      { self: 'Проверьте себя до объяснения: корзина лежит в App. Значок корзины стоит в Header, а Header внутри Layout. Вы знаете только props из React #2.',
        type: 'quiz', vote: true, tag: 'как думаете', section: 'Проблема', title: 'Как значок <em>получит</em> корзину?', lead: 'Корзина в App, значок глубоко внутри.', minutes: 1,
        question: 'Как CartBadge получит корзину из App?', choices: ['По цепочке: App → Layout → Header → значок', 'Значок сам прочитает cart из App', 'Значок создаст свою корзину', 'App отдаст cart прямо значку'], correct: 0,
        explain: 'Props идут только от родителя к ребёнку, по одному уровню. Каждый компонент по пути получает cart и отдаёт дальше. Посмотрим это в коде.', notes: 'Голосование до объяснения. Нарисуйте на доске цепочку из четырёх прямоугольников.' },
      { self: 'Props идут только от родителя к ребёнку, по одному уровню. Если данные нужны глубоко внизу, каждый компонент по пути получает их и отдаёт дальше, даже если сам их не использует.\n\nЭто называют prop drilling: «сверлить» дерево насквозь.\n\nДобавили компонент между Header и CartBadge: правьте и его props. Кнопке «В корзину» в другой ветке нужна функция add: тянем вторую такую же цепочку.',
        id: 'drilling', focus: [[1, 4], [5, 10], [11, 13]], type: 'theory', tag: 'тема 1 из 5', section: 'Проблема', title: 'Props <em>сквозь всё дерево</em>',
        lead: 'Данные по цепочке.', minutes: 3, file: 'App.tsx',
        code: DRILL,
        items: [['Данные в App', 'Корзина в useState у App.', 'state — состояние'], ['Передают дальше', 'Layout и Header cart не используют.', 'prop drilling — сквозь дерево'], ['Читает один', 'Число показывает только CartBadge.', 'consumer — читатель']],
        notes: 'Спросите: «сколько файлов поправить, если значок переедет в Footer?» Цепочку придётся тянуть заново. Это и решает контекст.' },
      { self: 'Проверьте себя: между Header и CartBadge добавили новый компонент Toolbar. Что придётся сделать, чтобы значок снова получил корзину?',
        type: 'quiz', vote: true, tag: 'проверка', section: 'Проблема', title: 'Новый <em>уровень</em>', lead: 'Header теперь рисует Toolbar.', minutes: 2,
        code: 'function Header({ cart }: { cart: string[] }) {\n  return <Toolbar />;   // новый уровень\n}\nfunction Toolbar() {\n  return <CartBadge />;   // где взять cart?\n}',
        question: 'Что придётся сделать?', choices: ['Добавить cart в props Toolbar и передать дальше', 'Ничего: CartBadge найдёт cart сам', 'Перенести useState в CartBadge', 'Убрать cart из Header'], correct: 0,
        explain: 'Props идут только по цепочке. Новый уровень тоже получает cart, хотя сам его не использует. Это цена prop drilling.', notes: 'Голосование. «Перенести useState в CartBadge» частая ошибка: тогда кнопка в другой ветке корзину не увидит.' },

      // ── Тема 2. Три части контекста
      { self: 'Проверьте себя до объяснения: провайдер раздаёт тему "dark". Header, Page и Footer читают тему. Кто получит "dark"? Вспомните Wi-Fi: сеть есть только внутри дома.',
        type: 'quiz', vote: true, tag: 'как думаете', section: 'Контекст', title: 'Кто <em>получит</em> тему?', lead: 'Провайдер и три компонента.', minutes: 2,
        code: '<ThemeContext.Provider value="dark">\n  <Header />\n  <Page />\n</ThemeContext.Provider>\n<Footer />',
        question: 'Кто получит "dark"?', choices: ['Header и Page', 'Все трое', 'Только Header', 'Никто'], correct: 0,
        explain: 'Провайдер раздаёт значение тем, кто внутри его тегов, на любой глубине. Footer снаружи: ему достанется значение по умолчанию.', notes: 'Голосование до объяснения. Свяжите с Wi-Fi: Footer «за стеной».' },
      { self: 'У контекста три части.\n\n`createContext("light")` создаёт контекст. В скобках значение по умолчанию: его получит компонент вне провайдера.\n\n`<ThemeContext.Provider value="dark">` раздаёт значение всем компонентам внутри своих тегов.\n\n`useContext(ThemeContext)` читает значение в любом компоненте внутри. Layout рисует Header и ничего ему не передаёт, а Header всё равно получает "dark".',
        id: 'parts', focus: [[1, 1], [3, 9], [11, 14]], type: 'theory', tag: 'тема 2 из 5', section: 'Контекст', title: 'Три части <em>контекста</em>',
        lead: 'Создать, раздать, прочитать.', minutes: 3, file: 'App.tsx',
        code: 'const ThemeContext = createContext("light");\n\nfunction App() {\n  return (\n    <ThemeContext.Provider value="dark">\n      <Layout />\n    </ThemeContext.Provider>\n  );\n}\n\nfunction Header() {   // внутри Layout\n  const theme = useContext(ThemeContext);\n  return <header className={theme}>MetaLabs</header>;\n}',
        items: [['createContext', 'В скобках значение для тех, кто снаружи.', 'default value — по умолчанию'], ['Provider', 'Раздаёт value всем внутри, на любой глубине.', 'provider — поставщик'], ['useContext', 'Читает ближайший провайдер выше.', 'consumer — читатель']],
        notes: 'Покажите: Layout без props, а Header всё равно получает "dark". Спросите: «а что получит Header вне провайдера?» Значение по умолчанию "light".' },
      { self: 'Попробуйте сами: контекст языка. По умолчанию "ru", App раздаёт "ky", кнопка показывает язык.', type: 'try', tag: 'пропуски', section: 'Контекст',
        title: 'Раздайте <em>язык</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// LangContext: язык интерфейса, по умолчанию "ru"\n// App раздаёт "ky" всему дереву\n// LangButton показывает язык на кнопке']],
        file: 'App.tsx', task: 'Что вписать вместо каждого ___?',
        how: 'const LangContext = createContext("ru");\n\nfunction App() {\n  return (\n    <LangContext.___ value="ky">\n      <Layout />\n    </LangContext.___>\n  );\n}\nfunction LangButton() {\n  const lang = ___(LangContext);\n  return <button>{lang}</button>;\n}',
        answer: 'const LangContext = createContext("ru");\n\nfunction App() {\n  return (\n    <LangContext.Provider value="ky">\n      <Layout />\n    </LangContext.Provider>\n  );\n}\nfunction LangButton() {\n  const lang = useContext(LangContext);\n  return <button>{lang}</button>;\n}',
        lines: [['LangContext.Provider', 'раздаёт "ky" всем внутри App.'], ['useContext(LangContext)', 'читает ближайший провайдер: на кнопке будет ky.']],
        notes: 'Спросите: «а если LangButton вынести из App?» Будет "ru", значение по умолчанию.' },

      // ── Тема 3. Менять данные контекста
      { self: 'Проверьте себя до объяснения: провайдер раздаёт только строку theme. Кнопка «Тёмная тема» лежит глубоко в дереве. Как ей переключить тему?',
        type: 'quiz', vote: true, tag: 'как думаете', section: 'Менять', title: 'Как <em>переключить</em> тему?', lead: 'В value только строка.', minutes: 2,
        code: 'function ThemeProvider({ children }: { children: ReactNode }) {\n  const [theme, setTheme] = useState("light");\n  return (\n    <ThemeContext.Provider value={theme}>\n      {children}\n    </ThemeContext.Provider>\n  );\n}\n// где-то глубоко: кнопка «Тёмная тема»',
        question: 'Как кнопке переключить тему?', choices: ['Положить в value и setTheme', 'Написать в кнопке theme = "dark"', 'Вызвать createContext ещё раз', 'Сделать в кнопке свой useState("dark")'], correct: 0,
        explain: 'Кнопка может вызвать только то, что получила. Кладём в value объект: тему и функцию, которая её меняет. Свой useState в кнопке поменяет только кнопку, тема в провайдере останется прежней.', notes: 'Голосование до объяснения. Если предложат передать setTheme через props: сработает, но это снова prop drilling. Обратите внимание: провайдер теперь свой компонент с useState и children, как Card из разминки.' },
      { self: 'Провайдер стал своим компонентом: ThemeProvider хранит тему в useState и раздаёт объект `{ theme, setTheme }`. В `value={{ }}` внешние скобки значат «здесь JavaScript», внутренние это сам объект.\n\nФункции setTheme вне провайдера нет, поэтому значение по умолчанию `null`, а тип `ThemeValue | null`.\n\nКнопка вызывает `ctx?.setTheme("dark")`. Знак `?.` пропускает вызов, если ctx равен null. Тема меняется в провайдере, и все, кто её читает, перерисуются.',
        id: 'update', focus: [[3, 10], [1, 2], [11, 14]], type: 'theory', tag: 'тема 3 из 5', section: 'Менять', title: 'Функция <em>в value</em>',
        lead: 'Кнопка меняет тему.', minutes: 3, file: 'ThemeContext.tsx',
        code: 'type ThemeValue = { theme: string; setTheme: (t: string) => void };\nconst ThemeContext = createContext<ThemeValue | null>(null);\nfunction ThemeProvider({ children }: { children: ReactNode }) {\n  const [theme, setTheme] = useState("light");\n  return (\n    <ThemeContext.Provider value={{ theme, setTheme }}>\n      {children}\n    </ThemeContext.Provider>\n  );\n}\nfunction DarkButton() {\n  const ctx = useContext(ThemeContext);\n  return <button onClick={() => ctx?.setTheme("dark")}>Тёмная</button>;\n}',
        items: [['Провайдер с useState', 'В value объект: тема и функция.', 'value — значение'], ['null по умолчанию', 'Вне провайдера функции нет.', 'null — «пока ничего»'], ['Вызов из глубины', 'setTheme перерисует читателей темы.', 're-render — перерисовка']],
        notes: 'Двойные фигурные скобки путают многих: покажите пальцем внешние (JSX) и внутренние (объект). Корзина в домашнем задании устроена так же: cart и add.' },
      { self: 'Попробуйте сами: провайдер корзины раздаёт список товаров и функцию add, а кнопка добавляет «Латте». Так начинается домашнее задание.', type: 'try', tag: 'пропуски', section: 'Менять',
        title: 'Раздайте <em>корзину</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// CartProvider хранит список товаров\n// и раздаёт его вместе с функцией add\n// AddButton добавляет «Латте»']],
        file: 'CartContext.tsx', task: 'Что вписать вместо каждого ___?',
        how: 'function CartProvider({ children }: { children: ReactNode }) {\n  const [cart, setCart] = useState<string[]>([]);\n  const add = (name: string) => setCart([...cart, name]);\n  return (\n    <CartContext.Provider value={{ ___, ___ }}>\n      {children}\n    </CartContext.Provider>\n  );\n}\nfunction AddButton() {\n  const ctx = useContext(CartContext);\n  return <button onClick={() => ctx?.___("Латте")}>В корзину</button>;\n}',
        answer: 'function CartProvider({ children }: { children: ReactNode }) {\n  const [cart, setCart] = useState<string[]>([]);\n  const add = (name: string) => setCart([...cart, name]);\n  return (\n    <CartContext.Provider value={{ cart, add }}>\n      {children}\n    </CartContext.Provider>\n  );\n}\nfunction AddButton() {\n  const ctx = useContext(CartContext);\n  return <button onClick={() => ctx?.add("Латте")}>В корзину</button>;\n}',
        lines: [['value={{ cart, add }}', 'список и функция в одном объекте.'], ['ctx?.add("Латте")', 'кнопка меняет корзину в провайдере.']],
        notes: 'Спросите: «кто перерисуется после клика?» Все, кто читает CartContext, например значок в шапке.' },
      { self: 'Пройдите по шагам всю картину на корзине: сначала props сквозь дерево, потом то же через контекст. Смотрите, кто только передаёт, кто читает и кто перерисовался после клика.\n\nПоследний шаг: компонент вне провайдера получает null и тихо показывает пустой значок. Следующая тема это исправит.', id: 'tree', type: 'context', tag: 'по шагам', section: 'Менять', optional: true,
        title: 'Корзина <em>в контексте</em>', lead: 'Нажимайте «Следующий шаг»: кто передаёт, кто читает.', minutes: 3, steps: X.length,
        notes: 'Главное: после провайдера середина дерева «чистая». На шаге 6 спросите: «почему значок пустой, а ошибки нет?»' },

      // ── Тема 4. Свой хук
      { self: 'Проверьте себя до объяснения: useContext вернул `ThemeValue | null`. Что скажет TypeScript на `ctx.theme`?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Свой хук', title: 'А если <em>null</em>?', lead: 'Тип ThemeValue | null.', minutes: 2,
        code: 'function Title() {\n  const ctx = useContext(ThemeContext);\n  return <p>{ctx.theme}</p>;\n}', question: 'Что скажет TypeScript?',
        choices: ['Ошибка: ctx может быть null', 'Ничего, всё верно', 'theme будет undefined', 'Ошибка только в браузере'], correct: 0,
        explain: 'TypeScript пишет «\'ctx\' is possibly \'null\'»: вне провайдера там null. Писать `?.` в каждом компоненте долго, проверку делают один раз, в своём хуке.', notes: 'Голосование до объяснения.' },
      { self: 'Свой хук это функция с именем на use, внутри которой вызывают другие хуки. useTheme читает контекст и проверяет null.\n\nЗабыли провайдер: сразу ошибка с понятным текстом, а не тихий пустой значок. После проверки TypeScript знает, что значение есть, как в TS #3.\n\nКомпоненты пишут одну строку: `const { theme, setTheme } = useTheme()`, без `?.`.',
        id: 'hook', focus: [[1, 7], [3, 5], [10, 14]], type: 'theory', tag: 'тема 4 из 5', section: 'Свой хук', title: 'Свой хук <em>useTheme</em>',
        lead: 'Проверка null один раз.', minutes: 3, file: 'ThemeContext.tsx',
        code: 'export function useTheme() {\n  const ctx = useContext(ThemeContext);\n  if (!ctx) {\n    throw new Error("useTheme без ThemeProvider");\n  }\n  return ctx;   // ThemeValue, без null\n}\n\n// любой компонент внутри ThemeProvider\nfunction ThemeButton() {\n  const { theme, setTheme } = useTheme();\n  const next = theme === "light" ? "dark" : "light";\n  return <button onClick={() => setTheme(next)}>{theme}</button>;\n}',
        items: [['Имя на use', 'Функция с хуками внутри тоже хук.', 'custom hook — свой хук'], ['Проверка null', 'Нет провайдера: понятная ошибка.', 'guard — защита'], ['Без ?.', 'Ниже if тип уже без null.', 'narrowing — сужение']],
        notes: 'Так делают в каждом контексте: useCart в домашнем задании, useUser в практике.' },
      { self: 'Проверьте себя: App забыли обернуть в ThemeProvider, а кнопка вызывает useTheme(). Что будет?', type: 'quiz', vote: true, tag: 'проверка',
        section: 'Свой хук', title: 'Забыли <em>провайдер</em>', lead: 'useTheme() без ThemeProvider.', minutes: 2, question: 'Что будет при открытии страницы?',
        choices: ['Ошибка «useTheme без ThemeProvider»', 'Светлая тема по умолчанию', 'Пустая кнопка без ошибки', 'Ничего не изменится'], correct: 0,
        explain: 'useContext вернул null, и хук бросил ошибку со своим текстом. Сразу ясно, что исправить: обернуть App в ThemeProvider.', notes: 'Голосование. Сравните с шагом 6 дерева: там без хука был тихий пустой значок.' },

      // ── Тема 5. Что класть в контекст
      { self: 'Проверьте себя до объяснения: текст в поле поиска нужен только странице меню. Класть его в контекст?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Когда', title: 'Поиск <em>в контекст</em>?', lead: 'Поле ввода одной страницы.', minutes: 2,
        question: 'Класть текст поиска в контекст?',
        choices: ['Нет: хватит useState в странице меню', 'Да, всё общее в контекст', 'Да, иначе не заработает', 'Только в localStorage'], correct: 0,
        explain: 'Поиск нужен одной странице: useState там, где он нужен. Контекст для данных, которые нужны многим на разных уровнях.',
        notes: 'Голосование до объяснения.' },
      { self: 'В контекст кладут то, что нужно многим компонентам на разных уровнях: тему, пользователя, корзину. Поле поиска одной страницы остаётся в её useState.\n\nУ каждой темы данных свой контекст, и провайдеры вкладывают друг в друга в main.tsx.\n\nЗачем делить: поменялось значение контекста, и перерисовались все, кто его читает. Добавили товар: перерисуются читатели корзины, а читатели темы нет.',
        id: 'when', focus: [[1, 9], [10, 14], [2, 4]], type: 'theory', tag: 'тема 5 из 5', section: 'Когда', title: 'Что класть <em>в контекст</em>',
        lead: 'Многим провайдер, одному useState.', minutes: 3, file: 'main.tsx',
        code: 'createRoot(document.getElementById("root")!).render(\n  <ThemeProvider>     {/* тема: нужна почти всем */}\n    <UserProvider>    {/* кто вошёл: шапка, профиль */}\n      <CartProvider>  {/* корзина: значок, каталог */}\n        <App />\n      </CartProvider>\n    </UserProvider>\n  </ThemeProvider>\n);\nfunction SearchPage() {   // поиск нужен одной странице\n  const [query, setQuery] = useState("");\n  return <input value={query}\n    onChange={(e) => setQuery(e.target.value)} />;\n}',
        items: [['Нужно многим', 'Тема, пользователь, корзина: провайдер вокруг App.', 'global state — общее'], ['Нужно одному', 'Поиск, поле формы: useState.', 'local state — своё'], ['Свой контекст', 'Корзина изменилась: перерисуются её читатели.', 're-render — перерисовка']],
        notes: 'Итоги (число товаров, сумму) не хранят отдельно, а считают в провайдере из корзины. В практике будет два контекста: тема и пользователь.' },
      { self: 'Проверьте себя: что из этого положить в контекст?', type: 'quiz', vote: true, tag: 'проверка', section: 'Когда',
        title: 'Что <em>в контекст</em>?', lead: 'Четыре кандидата.', minutes: 2, question: 'Что положить в контекст?',
        choices: ['Язык интерфейса', 'Текст в поле поиска', 'Открыто ли одно окно', 'Цену одной карточки'], correct: 0,
        explain: 'Язык нужен почти всем компонентам. Остальное нужно одному месту: useState или props от родителя.', notes: 'Голосование.' },
      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала читаем ошибку, потом исправляем.', minutes: 3,
        notes: 'Каждый раз спрашивайте: «этот компонент внутри провайдера?»' },
      { type: 'type', project: 'Дом «Спокойной ночи»', tag: 'проект урока', section: 'Практика', title: 'Дом <em>«Спокойной ночи»</em>', lead: 'Печатаете код и сразу видите, как он работает.', minutes: 13, self: 'Нажмите «Собрать проект»: код печатают поверх бледного образца, каждый шаг сразу работает. Первый шаг на странице не виден: он создаёт контекст. В конце проект можно скачать.', notes: 'Каждый печатает в своём темпе. На слайде видно, сколько собрал каждый. Ждать всех не нужно: не успели, продолжат дома с того же места. Кто закончил, пусть найдёт в коде три компонента, которые читают контекст, и два, которые о нём не знают.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm run dev. В конце npm run check: 0 ошибок.\n\nНа уроке хватает шагов 1–5: тема работает через контекст. Шаги 6–8 по желанию, их можно сделать дома.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>тема и пользователь</em>',
        lead: 'На уроке шаги 1–5. Шаги 6–8 по желанию, можно дома.', minutes: 22, notes: 'Скажите сразу: цель урока шаги 1–5, до шага 8 дойдут не все. Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nДальше самостоятельная работа. Домашнее задание ждёт в кабинете.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: язык интерфейса. Контекст языка, свой хук useLang и переключатель в шапке.\n\nПосле каждого шага сохраняйте файл и смотрите страницу. В конце npm run check: 0 ошибок.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>язык интерфейса</em>',
        lead: 'Контекст языка и свой хук.', minutes: 15, notes: 'Для тех, кто сделал практику урока раньше. Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'Забыли провайдер', problem: 'Хотели взять корзину из контекста, а страница упала с ошибкой «useCart без CartProvider».', ask: 'Где провайдер?', bad: 'createRoot(root).render(<App />);\n// Error: useCart без CartProvider', good: 'createRoot(root).render(\n  <CartProvider>\n    <App />\n  </CartProvider>\n);', why: 'useContext ищет провайдер выше по дереву. Его нет: вернулся null, и хук бросил ошибку.' },
      { title: 'Провайдер ниже', problem: 'App сам рисует CartProvider и тут же читает useCart, а получает ошибку.', ask: 'Видит ли компонент провайдер, который сам рисует?', bad: 'function App() {\n  const { cart } = useCart();   // ✗\n  return <CartProvider>…</CartProvider>;\n}', good: 'function App() {\n  return <CartProvider><Header /></CartProvider>;\n}\n// useCart внутри Header', why: 'Провайдер раздаёт значение тем, кто внутри его тегов. Компонент, который его рисует, стоит снаружи.' },
      { title: 'value | null без проверки', problem: 'Хотели взять cart из контекста, а TypeScript пишет: «Property \'cart\' does not exist on type \'CartValue | null\'».', ask: 'Где один раз проверить null?', bad: 'const { cart } = useContext(CartContext);\n// TS2339: … on type \'CartValue | null\'', good: 'export function useCart() {\n  const ctx = useContext(CartContext);\n  if (!ctx) throw new Error("useCart без CartProvider");\n  return ctx;\n}', why: 'Свой хук проверяет null один раз, дальше тип без null.' },
      { title: 'Хранить сумму', problem: 'Удалили песню из плейлиста, а общая длительность не изменилась.', ask: 'Зачем хранить то, что можно вычислить?', bad: 'const [minutes, setMinutes] = useState(0);\n// забыли обновить при удалении', good: 'const minutes = songs.reduce(\n  (sum, song) => sum + song.minutes, 0);', why: 'То, что можно вычислить, вычисляйте при каждой отрисовке (React #4).' },
      { title: 'Всё в один контекст', problem: 'Ввод каждой буквы в поиске перерисовывает всё приложение.', ask: 'Что не так с одним большим контекстом?', bad: '<AppContext.Provider\n  value={{ theme, user, cart, query }}>\n  <App />\n</AppContext.Provider>', good: '<ThemeProvider>\n  <UserProvider>\n    <CartProvider><App /></CartProvider>\n  </UserProvider>\n</ThemeProvider>\n// query: useState в SearchPage', why: 'Каждая буква поиска меняет value, и перерисовываются все его читатели. Делите по смыслу, поиск оставьте в useState.' },
      { title: 'Хук вне компонента', problem: 'Вызвали useCart на уровне файла, React пишет «Invalid hook call».', ask: 'Где можно вызывать хуки?', bad: 'const { cart } = useCart();   // на уровне файла\nfunction Header() {\n  return <span>🛒 {cart.length}</span>;\n}', good: 'function Header() {\n  const { cart } = useCart();\n  return <span>🛒 {cart.length}</span>;\n}', why: 'Хуки вызывают только внутри компонентов и других хуков.' },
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
      ['Props сквозь дерево', 'prop drilling', ['Props идут через компоненты, которым не нужны.', 'Новый уровень дерева: правьте и его props.', 'Это называют prop drilling.']],
      ['Три части контекста', 'создать, раздать, прочитать', ['`createContext(значение по умолчанию)` создаёт.', '`<Ctx.Provider value>` раздаёт всем внутри.', '`useContext(Ctx)` читает ближайший выше.']],
      ['Функция в value', 'менять из глубины', ['Провайдер хранит данные в useState.', '`value={{ theme, setTheme }}`: значение и функция.', 'Без провайдера функции нет: по умолчанию null.']],
      ['Свой хук', 'useTheme', ['`useContext(Ctx)` и проверка null.', 'Нет провайдера: `throw new Error(…)`.', 'В компоненте: `const { theme } = useTheme()`.']],
      ['Что класть в контекст', 'многим или одному', ['Тема, язык, пользователь, корзина.', 'Поиск и поля формы: useState.', 'Свой контекст на каждую тему данных.']],
    ],
    exceptions: [
      'Без провайдера useContext вернёт значение по умолчанию из createContext.',
      'Компонент, который рисует Provider, сам его не читает.',
      'Свой хук с проверкой убирает «| null» для TypeScript.',
      'Хуки вызывают только внутри компонентов и других хуков.',
      'Каждое изменение value перерисовывает всех читателей.',
      'Не кладите всё в один контекст: делите по смыслу.',
      'count и total вычисляйте в провайдере, не храните отдельно.',
      'children: тип ReactNode.',
      'Сохранение в localStorage: useState(() => …) и useEffect.',
      'Контекст не заменяет props: от родителя к ребёнку по-прежнему props.',
    ],
  };
})();
