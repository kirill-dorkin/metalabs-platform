/* React #14. Свои хуки, Portals и Error Boundaries
   Переделан 23.12 (Кирилл: «чтобы темы понятно разбирались даже для новичка», «минимум 5 нужных кусков кода»): пять тем
   по шагам практики урока: useToggle, useLocalStorage, useFetch, модалка через портал, ловушка ошибок. Каждая тема строится
   от знакомого (useState из React #3, загрузка из React #5, классы из TS #5), до неё вопрос, после неё действие класса.
   Свой вид «три сцены» разделён по темам: показ после своей темы, необязательный (optional), если остаётся время.
   Задания практики прежние. С 01.01.2027 на уроке собирают проект «Музей оживших картин», домашнее из 7 шагов и бонуса
   (docs/PRACTICE.md). */
(() => {
  const PORTAL = 'function Modal({ title, onClose, children }: Props) {\n  return createPortal(\n    <div className="overlay" onClick={onClose}>\n      <div className="modal">{children}</div>\n    </div>,\n    document.body\n  );\n}\n\nfunction Card() {\n  const [open, setOpen] = useState(true);\n  return <div onClick={() => console.log("клик в Card")}>\n    {open && <Modal title="Раф" onClose={…}>…</Modal>}\n  </div>;\n}';
  const BOUND = 'class ErrorBoundary extends Component<Props, State> {\n  state = { hasError: false };\n  static getDerivedStateFromError() { return { hasError: true }; }\n  componentDidCatch(e: Error) { console.log("Поймали: " + e.message); }\n  render() {\n    if (this.state.hasError) return <p>Отзывы недоступны</p>;\n    return this.props.children;\n  }\n}\n<main>\n  <Menu />\n  <ErrorBoundary>\n    <Rating stars={6} />   {/* throw new Error(…) */}\n  </ErrorBoundary>\n</main>';
  const BOUND0 = BOUND.replace('  <ErrorBoundary>\n    <Rating stars={6} />   {/* throw new Error(…) */}\n  </ErrorBoundary>', '  <Rating stars={6} />   {/* throw new Error(…) */}'); // шаг «без ловушки»: тот же код без обёртки
  // шаги показа «по шагам»: kind — тема, к которой показ относится (слайд берёт свои шаги по demo)
  const P = [
    { kind: 'portal', code: PORTAL, line: [2, 6], bubble: false,
      say: 'В дереве React модалка внутри Card. А в DOM `createPortal` положил её в конец `<body>`: окно поверх страницы, overflow и z-index родителей ему не мешают.', term: 'portal — портал' },
    { kind: 'portal', code: PORTAL, line: [12], bubble: true,
      say: 'Клик внутри модалки всплывает по дереву React: сработает onClick у Card, хотя в DOM модалка не внутри него. Остановить всплытие: `e.stopPropagation()`.', term: 'event bubbling — всплытие события' },
    { kind: 'bound', code: BOUND0, line: [12], guard: false,
      say: 'Без ловушки: Rating бросил ошибку при отрисовке, и React убрал всё приложение. На экране белая страница.', term: 'uncaught error — непойманная ошибка' },
    { kind: 'bound', code: BOUND, line: [1, 3, 4, 6, 12, 14], guard: true,
      say: 'С ErrorBoundary сломалась только своя часть: на её месте запасной текст. Меню и кнопки работают, componentDidCatch пишет ошибку в консоль.', term: 'Error Boundary — ловушка ошибок' },
    { kind: 'bound', code: BOUND, line: [4], guard: true, limits: true,
      say: 'Ловушка ловит ошибки отрисовки. Ошибки в onClick, в setTimeout и в fetch она не видит: их ловят try/catch и status: "error".', term: 'limits — ограничения' },
  ];

  window.LESSON = {
    track: 'react', n: 14, title: 'Свои хуки, Portals и Error Boundaries', standard: 2,
    methods: ['useState', 'useEffect', 'useRef', 'useCallback', 'createPortal', 'getDerivedStateFromError', 'componentDidCatch', 'useFetch', 'useToggle', 'useLocalStorage', 'useDebounce', 'useKey', 'useCounter'],
    materials: {
      joint: { title: 'Практика: кофейня — хуки, модалка, ошибки', files: ['src/App.tsx', 'public/menu.json', 'src/main.tsx', 'package.json'] },
      solo: { title: 'Дополнительно: профиль и настройки', files: ['src/App.tsx', 'src/main.tsx', 'package.json'] },
      homework: { title: 'Домашнее задание: useFetch и модалка', files: ['src/App.tsx', 'public/products.json', 'src/main.tsx', 'package.json'] },
    },
    platform: {
      homework: `«useFetch и модалка»

Каталог магазина на своих хуках: один загружает товары, другой помнит избранное после F5. Товар открывается в окне поверх страницы, а если его данные сломаны, падает только кусочек окна, а не весь сайт.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm run dev, потом откройте адрес из терминала.
4. ТЗ в src/App.tsx, код пишите в конце этого файла, под строкой «ВАШ КОД». Хуки кладите в src/hooks, окно и ловушку в отдельные файлы. Подсказок с кодом нет: похожее было на слайдах и в практике урока.
5. Проверка типов: npm run check, должно быть 0 ошибок.

Что нужно сделать (7 шагов):
• шаг 1: страница и счётчик избранного;
• шаг 2: свой хук useFetch и товары с сервера;
• шаг 3: свой хук useFavorites, избранное помнит F5;
• шаг 4: окно товара через портал;
• шаг 5: характеристики товара в окне;
• шаг 6: ловушка ErrorBoundary, сломанный товар не роняет страницу;
• шаг 7: понятная ошибка, когда файла нет.
Бонус по желанию: Escape, поиск, «Повторить» и недавно открытые товары.

В конце App.tsx письменно ответьте на 3 вопроса.
Если что-то забыли, откройте презентацию урока или шпаргалку SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Вынести повторяющуюся логику в свой хук', 'hook', 'Свой хук: функция на `use` с хуками внутри, состояние у вызова своё'],
        ['Сохранить значение в памяти браузера своим хуком', 'storage', '`useLocalStorage` работает как useState и помнит значение после F5'],
        ['Загрузить данные с сервера своим хуком', 'fetch', '`useFetch(url)` возвращает data и status: loading, ok или error'],
        ['Показать модальное окно через портал', 'portal', '`createPortal(…, document.body)`: окно поверх всей страницы'],
        ['Поймать ошибку части страницы через Error Boundary', 'boundary', 'Упал виджет в ловушке: на его месте запасной экран, страница цела'],
      ],
    },
    end: {
      next: 'React #15: TanStack Query, данные с сервера без ручной загрузки.',
    },

    // «Без кода» (шаблон движка scene): рецепт записан один раз, по нему готовят все, но чашка у каждого бариста своя.
    // Так и свой хук: логика одна, состояние у каждого вызова своё (главная ловушка темы)
    scene: { main: { steps: [
      { art: 'form', label: 'Один рецепт', title: 'РЕЦЕПТ ЛАТТЕ', rows: [['Эспрессо', '1 порция'], ['Молоко', '200 мл'], ['Пена', '1 см']],
        say: 'Рецепт латте записан один раз, на карточке. Решили лить больше молока: исправили одну карточку, и так готовят все.' },
      { art: 'baristas', label: 'Чашка у каждого', title: 'РЕЦЕПТ ЛАТТЕ', names: ['Айбек', 'Нурай'], nums: ['12', '13'],
        say: 'Айбек и Нурай готовят по одной карточке. Но чашка и заказ у каждого свои: латте №12 не попадёт к гостю Нурай.' },
      { art: 'editor', label: 'В React', ok: true, lines: ['const a = useToggle();', 'const b = useToggle();'], bad: [2, 10, 21], tip: 'у b своё состояние',
        say: 'Свой хук как эта карточка: логику с useState пишут один раз. Каждый вызов получает своё состояние, как бариста свою чашку.' },
    ], sum: 'Свой хук: логика записана один раз, состояние у каждого вызова своё.', term: 'custom hook — свой хук' } },

    guess: {
      // угадываем ДО объяснения: у каждой карточки свой вопрос; код — не длиннее 4 строк
      hook: {
        prompt: 'что получится?', cols: 2,
        items: [
          ['function Faq() {\n  const [open, setOpen] = useState(false);\n  const toggle = () => setOpen((v) => !v);\n} // так же в Cart, Menu, Header', '4 места', 'number', 'Нашли ошибку в toggle. Сколько мест исправлять?', 'Одни и те же строки живут в четырёх компонентах, и правка нужна в каждом. Свой хук держит их в одном файле.'],
          ['const [a, toggleA] = useToggle();\nconst [b, toggleB] = useToggle();\ntoggleA();', 'false', 'boolean', 'Чему теперь равно `b`?', 'У каждого вызова хука своё состояние: `toggleA` меняет только `a`.'],
        ],
      },
      storage: {
        prompt: 'что получится?', cols: 2,
        items: [
          ['const [cups, setCups] = useState(0);\n// нажали «+1» два раза: cups = 2\n// обновили страницу: F5', '0', 'number', 'Сколько чашек на экране?', 'Состояние React живёт, пока страница открыта. После F5 `useState` снова начинает с 0.'],
          ['localStorage.setItem("cups", "2");\n// обновили страницу: F5\nlocalStorage.getItem("cups");', '"2"', 'string', 'Что вернёт getItem?', 'Память браузера переживает F5, как в JavaScript #24. Хранит она строки: число из строки вернёт `JSON.parse`.'],
        ],
      },
      fetch: {
        prompt: 'что получится?', cols: 2,
        items: [
          ['const res = await fetch("/nope.json");\nconsole.log(res.ok);\n// такого файла нет: ответ 404', 'false', 'boolean', 'Что выведется?', 'На 404 fetch не бросает ошибку: ответ пришёл, но `res.ok` равно false. Поэтому `res.ok` проверяем сами, как в React #5.'],
          ['useEffect(() => {\n  load(url);\n}, [url]);\n// url: "/menu.json" → "/promo.json"', '2 раза', 'number', 'Сколько раз сработает эффект?', 'Первый раз после первой отрисовки. Второй раз, когда изменился `url` из списка зависимостей.'],
        ],
      },
    },

    views: {
      // По шагам: портал · ловушка ошибок. Слайд берёт шаги своей темы: s.demo = portal | bound
      parts(s, st, h) {
        const PP = P.filter((p) => p.kind === s.demo), i = Math.max(0, Math.min(st.step || 0, PP.length - 1)), t = PP[i];
        let right = '';
        if (t.kind === 'portal') {
          // отступ (lvl) задаём сами: в DOM окно стоит рядом с div#root, прямо в body, а не внутри карточки
          const node = (txt, cls, lvl) => '<div class="pt-node ' + (cls || '') + '"' + (lvl != null ? ' style="margin-left:' + lvl * 18 + 'px"' : '') + '>' + txt + '</div>';
          right = '<div class="pt-trees"><div class="pt-tree"><span class="caps">дерево React</span>' + node('App') + node('Card' + (t.bubble ? ' ← onClick сработал' : ''), t.bubble ? 'hit' : '') + node('Modal', 'hot') + '</div>'
            + '<div class="pt-tree"><span class="caps">дерево DOM</span>' + node('body') + node('div#root › main › div.card') + node('div.overlay', 'hot', 1) + '</div></div>'
            + '<div class="pt-note">' + (t.bubble ? 'console: «клик в Card»: событие пошло по дереву React' : 'в DOM окно отдельно, в конце body') + '</div>';
        } else {
          const screen = !t.guard ? '<div class="pt-white">белый экран</div>'
            : '<div class="pt-screen"><p>☕ Меню: Латте, Раф, Капучино</p><p class="pt-fb">Отзывы недоступны</p><p>Кнопки работают ✓</p></div>';
          right = '<div class="pt-trees"><div class="pt-tree"><span class="caps">дерево</span><div class="pt-node">main</div><div class="pt-node" style="margin-left:18px">Menu</div>' + (t.guard ? '<div class="pt-node guard" style="margin-left:18px">ErrorBoundary</div>' : '') + '<div class="pt-node boom" style="margin-left:' + (t.guard ? 36 : 18) + 'px">Rating 💥</div></div>'
            + '<div class="pt-tree"><span class="caps">экран</span>' + screen + '</div></div>'
            + '<div class="pt-note">' + (t.limits ? 'ловит: отрисовку · не ловит: onClick, setTimeout, fetch' : t.guard ? 'console: Поймали: Рейтинг больше 5' : 'React убрал всё дерево') + '</div>';
        }
        const file = t.kind === 'portal' ? 'Modal.tsx' : 'ErrorBoundary.tsx';
        return '<div class="pair pt-pair"><div class="pane left"><div class="pane-heading"><span>' + file + '</span><span>ШАГ ' + (i + 1) + ' / ' + PP.length + '</span></div>' + h.codeWindow(t.code, { active: t.line }) + h.stepButtons(i, PP.length) + '</div>'
          + '<div class="pane right"><div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>' + right + '</div></div>';
      },
    },

    slides: [
      { self: 'Тема урока: свои хуки, модальное окно через портал и ловушка ошибок. Три хука вы напишете сами: useToggle, useLocalStorage и useFetch.\n\nНа обложке пять умений: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1, notes: 'Прочитайте вслух пять пунктов. Все пять станут шагами практики урока, а хуки и модалка пригодятся на командном хакатоне.' },
      { self: 'Разминка по уроку React #3: хуки вызывают на верхнем уровне компонента, всегда в одном порядке. Внутри if нельзя.\n\nСвои хуки подчиняются тем же правилам.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>правила хуков</em>', lead: 'Урок React #3: где вызывать хуки.',
        minutes: 2, code: 'function Profile({ admin }: { admin: boolean }) {\n  if (admin) {\n    const [x, setX] = useState(0);\n  }\n  …\n}',
        question: 'Что не так?', choices: ['Всё хорошо', 'useState внутри if', 'Нужен useEffect', 'admin не boolean'], correct: 1,
        explain: 'React узнаёт хуки по порядку вызова. Внутри if порядок может поменяться, и состояние перепутается.', notes: 'Голосование. Мостик: сегодня мы будем писать свои хуки, и это правило действует внутри них тоже.' },
      { self: 'Разминка по уроку React #9: useTheme это наш собственный хук, внутри он вызывает useContext.\n\nСегодня такие хуки научимся писать для любой повторяющейся логики.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>useTheme</em>', lead: 'Урок React #9: свой хук контекста.',
        minutes: 2,
        code: 'export function useTheme() {\n  const value = useContext(ThemeContext);\n  if (!value) throw new Error("нет провайдера");\n  return value;\n}',
        question: 'Что такое useTheme?', choices: ['Наша функция, внутри которой вызван хук', 'Встроенный хук React', 'Компонент', 'Класс'], correct: 0,
        explain: 'Это обычная функция с именем на use, внутри неё другие хуки. Так и пишут свои хуки.', notes: 'Голосование. Скажите: «Свой хук вы уже писали в React #9. Сегодня сделаем так же с useState и useEffect».' },
      { self: 'Свой хук похож на карточку с рецептом латте. Рецепт записан один раз, и любой бариста готовит по нему. Но чашка у каждого бариста своя.\n\nТак и в React: логику с useState и useEffect, которая повторяется в разных компонентах, выносят в свой хук. Компоненты зовут его одной строкой, и у каждого вызова своё состояние.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Свой хук: <em>общая логика</em>',
        lead: 'Как карточка рецепта у бариста.', minutes: 2, notes: 'Без кода. На втором шаге спросите: «Если Айбек положил сахар в свою чашку, будет ли сладким латте у Нурай?» Нет. Это главное о своих хуках: логика общая, состояние у каждого своё.' },

      // ── Тема 1. Свой хук
      { self: 'Подумайте до объяснения. Первая карточка: одни и те же строки переписаны в четыре компонента. Вторая: useToggle это переключатель true/false, его мы напишем на следующем слайде. Откройте карточку, когда ответили про себя.',
        type: 'guess', demo: 'hook', tag: 'как думаете', section: 'Свой хук', title: 'Сколько раз <em>исправлять</em>?', lead: 'useToggle() во второй карточке: переключатель true/false.', minutes: 2,
        notes: 'Первая карточка даёт «зачем»: копии логики приходится чинить в каждом месте. Вторая готовит главное: у каждого вызова своё состояние.' },
      { self: 'Раньше переключатель писали в каждом компоненте: useState и функция toggle. Теперь эти строки живут в одной функции useToggle.\n\nСвой хук это функция с именем на use, внутри которой вызваны другие хуки. По имени React и редактор понимают, что внутри действуют правила хуков.\n\n`as const` в return говорит TypeScript: это пара, первое место boolean, второе функция. Без него тип станет массивом, где любой элемент «boolean или функция».\n\nКаждый компонент, который вызвал useToggle, получает своё состояние.',
        id: 'hook', focus: [[2, 6], [5, 5], [10, 11]], type: 'theory', tag: 'тема 1 из 5', section: 'Свой хук', title: 'Свой <em>хук</em>',
        lead: 'Одна функция вместо копий.', minutes: 3, file: 'useToggle.ts',
        code: '// hooks/useToggle.ts\nexport function useToggle(initial = false) {\n  const [on, setOn] = useState(initial);\n  const toggle = () => setOn((v) => !v);\n  return [on, toggle] as const;\n}\n\n// Faq.tsx\nfunction Faq() {\n  const [open, toggleOpen] = useToggle();\n  return <button onClick={toggleOpen}>{open ? "Скрыть" : "Ответ"}</button>;\n}',
        items: [['Имя на use', 'Функция с хуками внутри.', 'custom hook — свой хук'], ['as const', 'Пара: boolean и функция.', 'tuple — кортеж, у каждого места свой тип'], ['Вызов', 'У Faq своё состояние open.', 'call — вызов']],
        notes: 'Шаг 1: те же две строки, что в карточке «Как думаете», только в функции. Шаг 2: без as const наведите мышь на тип в VS Code, будет (boolean | (() => void))[]. Шаг 3: спросите «если Cart тоже вызовет useToggle, откроется ли ответ в Faq?» Нет.' },
      { self: 'Попробуйте сами: допишите хук useToggle. Скажите про себя, что вписать вместо каждого ___, потом откройте решение.', type: 'try', tag: 'пропуски', section: 'Свой хук', title: 'Допишите <em>useToggle</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// хук useToggle:\n//   хранит true или false\n//   toggle меняет на обратное\n//   возвращает пару: значение и toggle']],
        file: 'useToggle.ts', task: 'Что вписать вместо каждого ___?',
        how: 'export function useToggle(initial = false) {\n  const [on, setOn] = ___(initial);\n  const toggle = () => setOn((v) => ___);\n  return [on, toggle] as ___;\n}',
        answer: 'export function useToggle(initial = false) {\n  const [on, setOn] = useState(initial);\n  const toggle = () => setOn((v) => !v);\n  return [on, toggle] as const;\n}',
        lines: [['useState(initial)', 'хук внутри своего хука.'], ['(v) => !v', 'от текущего значения, как в React #3.'], ['as const', 'пара с точными типами.']],
        notes: 'Доп. вопрос: «а если два компонента зовут useToggle?» У каждого своё состояние.' },

      // ── Тема 2. useLocalStorage
      { self: 'Подумайте до объяснения: что останется от значения после обновления страницы (F5)? Первая карточка про useState, вторая про память браузера localStorage из JavaScript #24.',
        type: 'guess', demo: 'storage', tag: 'как думаете', section: 'useLocalStorage', title: 'Что останется <em>после F5</em>?', lead: 'F5 обновляет страницу: React запускает её заново.', minutes: 1,
        notes: 'Быстро: две карточки. Вывод: useState забывает, localStorage помнит, но хранит строки. Следующий хук соединяет одно с другим.' },
      { self: 'useLocalStorage работает как useState, но значение переживает обновление страницы.\n\nПри первой отрисовке хук читает значение из localStorage. В useState передана функция: React вызовет её только при первой отрисовке, ведь начальное значение нужно один раз (React #3). Если записи ещё нет, getItem вернёт null, и хук возьмёт initial.\n\nКогда значение меняется, useEffect записывает его обратно. JSON.stringify и JSON.parse превращают число или массив в строку и обратно.\n\n<T> это дженерик из TS #4: тип значения TypeScript берёт из initial. Для 0 это number.',
        id: 'storage', focus: [[2, 5], [6, 8], [12, 13]], type: 'theory', tag: 'тема 2 из 5', section: 'useLocalStorage', title: 'Хук <em>useLocalStorage</em>',
        lead: 'useState, который помнит F5.', minutes: 3, file: 'useLocalStorage.ts',
        code: 'export function useLocalStorage<T>(key: string, initial: T) {\n  const [value, setValue] = useState<T>(() => {\n    const saved = localStorage.getItem(key);\n    return saved === null ? initial : JSON.parse(saved);\n  });\n  useEffect(() => {\n    localStorage.setItem(key, JSON.stringify(value));\n  }, [key, value]);\n  return [value, setValue] as const;\n}\n\n// в компоненте: как useState\nconst [cups, setCups] = useLocalStorage("cups", 0);',
        items: [['Чтение один раз', 'При первой отрисовке.', 'lazy initial state — начальное значение один раз'], ['Запись в эффекте', 'Изменилось value: записали.', 'side effect — побочный эффект'], ['Дженерик <T>', 'Тип из initial: number.', 'type parameter — параметр типа']],
        notes: 'Шаг 1: getItem вернул null, значит записи ещё нет, берём initial. Шаг 2: эффект после каждого изменения value. Шаг 3: в компоненте всё как с useState. Спросите: «Где пригодится?» Тема сайта, избранное, корзина.' },
      { self: 'Проверьте себя: счётчик чашек на useLocalStorage, нажали «+1 чашка» два раза и обновили страницу. Что на экране?', type: 'quiz', vote: true, tag: 'проверка',
        section: 'useLocalStorage', title: 'Чашки <em>после F5</em>', lead: 'Счётчик на своём хуке.', minutes: 2,
        code: 'const [cups, setCups] = useLocalStorage("cups", 0);\n// нажали «+1 чашка» два раза, потом F5',
        question: 'Что на экране после F5?',
        choices: ['2: хук прочитал число из localStorage', '0: состояние начинается заново', '"2" строкой: localStorage хранит строки', 'Ошибка: после F5 хук не работает'], correct: 0,
        explain: 'После каждого нажатия useEffect записывал число в localStorage, последним "2". После F5 функция в useState прочитала запись, и JSON.parse вернул число 2.', notes: 'Голосование. Кто выбрал «строкой», покажите строку 4 хука: JSON.parse.' },

      // ── Тема 3. useFetch
      { self: 'Подумайте до объяснения. Это код загрузки из React #5: сегодня он переедет в свой хук. Вспомните, как ведёт себя fetch на 404 и когда срабатывает эффект.',
        type: 'guess', demo: 'fetch', tag: 'как думаете', section: 'useFetch', title: 'Как ведут себя <em>fetch и эффект</em>?', lead: 'Код загрузки из React #5.', minutes: 2,
        notes: 'Это повторение React #5, без него useFetch не понять. Карточка 1: зачем проверка res.ok. Карточка 2: почему url стоит в зависимостях.' },
      { self: 'useFetch собирает в одну функцию загрузку из React #5: два состояния (data и status) и эффект с fetch. Раньше эти строки стояли в каждом компоненте, который грузит данные.\n\nАдрес приходит параметром url и стоит в списке зависимостей: сменился адрес, загрузка идёт заново. Тип данных <T> задаёт компонент: `useFetch<Drink[]>("/menu.json")`. Status это тип из React #5: "loading" | "ok" | "error".\n\nОтвет 404: res.ok равно false, throw бросает ошибку, `.catch` ставит status "error".\n\nВ практике допишите флаг ignore из React #5: он не даёт показать устаревший ответ.',
        id: 'fetch', focus: [[1, 3], [4, 12], [13, 13]], type: 'theory', tag: 'тема 3 из 5', section: 'useFetch', title: 'Хук <em>useFetch</em>',
        lead: 'Загрузка из React #5 в одной функции.', minutes: 3, file: 'useFetch.ts',
        code: 'export function useFetch<T>(url: string) {\n  const [data, setData] = useState<T | null>(null);\n  const [status, setStatus] = useState<Status>("loading");\n  useEffect(() => {\n    async function load() {\n      const res = await fetch(url);\n      if (!res.ok) throw new Error("HTTP " + res.status);\n      setData(await res.json());\n      setStatus("ok");\n    }\n    load().catch(() => setStatus("error"));\n  }, [url]);\n  return { data, status };\n}',
        items: [['useFetch<T>(url)', 'Адрес и тип задаёт компонент.', 'generic — дженерик'], ['Эффект с [url]', 'Код из React #5.', 'dependency — зависимость'], ['{ data, status }', 'Что показать, решает компонент.', 'return value — результат функции']],
        notes: 'Шаг 1: новое только рамка: имя, url, <T>. Шаг 2: строки 5–11 почти слово в слово из React #5, вместо "/menu.json" стоит url. Шаг 3: компонент пишет const menu = useFetch<Drink[]>("/menu.json") и по menu.status показывает загрузку, ошибку или список. Флаг ignore допишут в практике (шаг 3 ТЗ).' },
      { self: 'Проверьте себя: меню и акция грузятся одним хуком, а файла акции на сервере нет. Что будет в status у каждого?', type: 'quiz', vote: true, tag: 'проверка',
        section: 'useFetch', title: 'Меню и акция: <em>чей статус</em>?', lead: 'Два вызова одного хука.', minutes: 2,
        code: 'const menu = useFetch<Drink[]>("/menu.json");\nconst promo = useFetch<Promo>("/promo.json");\n// promo.json нет на сервере: ответ 404',
        question: 'Что будет в menu.status и promo.status?',
        choices: ['menu "ok", promo "error"', 'Оба "error": хук один на двоих', 'Оба "ok": 404 не ошибка', 'Оба "loading", пока не исправят promo'], correct: 0,
        explain: 'У каждого вызова своё состояние. У promo ответ 404: res.ok равно false, throw уводит в catch, status "error". Меню загрузилось: "ok".', notes: 'Голосование. Вариант 2 выбирают те, кто думает, что хук делит данные. Вариант 3: забыли про проверку res.ok.' },

      // ── Тема 4. Портал
      { self: 'Проверьте себя до объяснения: модальное окно стоит position: fixed, как в HTML&CSS #20, и рисуется внутри карточки. У карточки overflow: hidden (всё, что выходит за её края, обрезается) и transform: scale (карточка чуть увеличена). Что увидит человек?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Портал', title: 'Окно <em>внутри карточки</em>', lead: 'Окно position: fixed, у карточки overflow: hidden и transform.', minutes: 2,
        code: '<article className="card">\n  {/* overflow: hidden */}\n  {/* transform: scale(1.02) */}\n  <Modal title="Заказ">…</Modal>\n</article>', question: 'Что будет с окном?',
        choices: ['Обрежется краями карточки', 'Окажется поверх всего', 'Ошибка', 'Не появится'], correct: 0,
        explain: 'Из-за transform у карточки fixed отсчитывается от карточки, а не от окна браузера, и overflow: hidden обрезает окно по её краям. Через портал окно рисуют прямо в body, и стили родителей ему не мешают.',
        notes: 'Голосование до объяснения. Модальное окно (модалка) это окно поверх страницы с тёмным фоном, как в HTML&CSS #20. Без transform окно не обрежется, но соседняя карточка с transform или z-index может лечь поверх него: тоже лечится порталом.' },
      { self: 'createPortal рисует JSX в другом месте страницы, обычно прямо в body. Так окно оказывается поверх всего: ему не мешают overflow, transform и z-index родителей.\n\nВ дереве React окно остаётся внутри своего компонента: видит его props, контекст и Redux.\n\nКлик по тёмному фону закрывает окно, а клик по самому окну нет: stopPropagation останавливает всплытие клика до фона.',
        id: 'portal', focus: [[4, 13], [3, 3], [6, 7]], type: 'theory', tag: 'тема 4 из 5', section: 'Портал', title: 'Модалка через <em>портал</em>',
        lead: 'Окно поверх всей страницы.', minutes: 3, file: 'Modal.tsx',
        code: 'import { createPortal } from "react-dom";\n\nexport function Modal({ title, onClose, children }: Props) {\n  return createPortal(\n    <div className="overlay" onClick={onClose}>\n      <div className="modal"\n        onClick={(e) => e.stopPropagation()}>\n        <h2>{title}</h2>\n        {children}\n      </div>\n    </div>,\n    document.body\n  );\n}',
        items: [['createPortal', 'Рисует окно прямо в body.', 'portal — портал'], ['Дерево React', 'Окно видит контекст и Redux.', 'React tree — дерево React'], ['stopPropagation', 'Клик по окну не закрывает его.', 'bubbling — всплытие']],
        notes: 'Шаг 1: два аргумента createPortal: что рисовать и куда. Откройте DevTools → Elements: overlay стоит в конце body. Шаг 3: уберите stopPropagation и кликните по окну: закроется. Закрытие по Escape будет в практике: в useEffect addEventListener("keydown"), в очистке removeEventListener, как слушатель на window в React #10.' },
      { optional: true, self: 'Где окно на самом деле. В дереве React модалка внутри Card, а в DOM она в конце body. Клик внутри модалки всплывает по дереву React.\n\nЛистайте шаги кнопкой «Следующий шаг».', type: 'parts', demo: 'portal', tag: 'по шагам', section: 'Портал',
        title: 'Дерево React <em>и дерево DOM</em>', lead: 'Нажимайте «Следующий шаг».', minutes: 2, steps: P.filter((p) => p.kind === 'portal').length,
        notes: 'Если есть время. Шаг 2 неожиданный: onClick у Card сработал, хотя в DOM окно не внутри него.' },
      { self: 'Попробуйте сами: допишите модалку. Скажите про себя, что вписать вместо каждого ___, потом откройте решение.', type: 'try', tag: 'пропуски', section: 'Портал', title: 'Допишите <em>модалку</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// окно «Заказ»:\n//   рисуется прямо в body, поверх страницы\n//   клик по тёмному фону закрывает окно\n//   клик по самому окну не закрывает']],
        file: 'Modal.tsx', task: 'Что вписать вместо каждого ___?',
        how: 'return ___(\n  <div className="overlay" onClick={onClose}>\n    <div className="modal" onClick={(e) => e.___()}>\n      {children}\n    </div>\n  </div>,\n  document.___\n);',
        answer: 'return createPortal(\n  <div className="overlay" onClick={onClose}>\n    <div className="modal" onClick={(e) => e.stopPropagation()}>\n      {children}\n    </div>\n  </div>,\n  document.body\n);',
        lines: [['createPortal', 'рисует окно в другом месте страницы.'], ['stopPropagation()', 'клик по окну не дойдёт до фона.'], ['document.body', 'куда рисовать: в конец body.']],
        notes: 'Спросите: «а если забыть stopPropagation?» Клик по окну всплывёт к overlay, и окно закроется.' },

      // ── Тема 5. Ловушка ошибок
      { self: 'Проверьте себя до объяснения: компонент аватара упал с ошибкой при отрисовке. Что станет с остальной страницей?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Ловушка', title: 'Упал <em>аватар</em>', lead: 'Ошибка при отрисовке одного компонента.', minutes: 2,
        code: 'function Avatar({ user }: Props) {\n  return <img src={user.photo.url} />;   // photo нет\n}', question: 'Что увидит человек?',
        choices: ['Пустую белую страницу', 'Всё, кроме аватара', 'Ничего не изменится', 'Страница перезагрузится'], correct: 0,
        explain: 'Ошибка при отрисовке убирает всё дерево React: белый экран. Чтобы падала только часть, её оборачивают в ловушку ошибок.',
        notes: 'Голосование до объяснения. Большинство выберет «всё, кроме аватара»: тем интереснее ответ.' },
      { self: 'Error Boundary это компонент-ловушка. Если внутри него упала отрисовка, он показывает запасной экран (fallback), а остальная страница работает.\n\nЛовушку пишут классом, как в TS #5: в React нет хука, который ловит ошибки отрисовки. getDerivedStateFromError включает запасной экран, componentDidCatch записывает ошибку.\n\nЛовушки ставят вокруг виджетов, страниц и окон: упадёт одна часть, остальные останутся.',
        id: 'boundary', focus: [[3, 5], [6, 8], [14, 14]], type: 'theory', tag: 'тема 5 из 5', section: 'Ловушка', title: 'Error <em>Boundary</em>',
        lead: 'Падает часть, а не вся страница.', minutes: 3, file: 'ErrorBoundary.tsx',
        code: 'class ErrorBoundary extends Component<Props, State> {\n  state: State = { hasError: false };\n  static getDerivedStateFromError(): State {\n    return { hasError: true };   // показать запасной экран\n  }\n  componentDidCatch(error: Error) {\n    console.log("Поймали: " + error.message);\n  }\n  render() {\n    if (this.state.hasError) return this.props.fallback;\n    return this.props.children;\n  }\n}\n// <ErrorBoundary fallback={…}><Avatar /></ErrorBoundary>',
        items: [['getDerivedStateFromError', 'Включает запасной экран.', 'fallback — запасной экран'], ['componentDidCatch', 'Записывает ошибку.', 'logging — журнал'], ['Где ставить', 'Вокруг виджетов и окон.', 'granularity — дробность']],
        notes: 'Классы из TS #5: extends, state, static. Ловушку пишут один раз и переиспользуют. React ещё напечатает пойманную ошибку красным в консоли: так и должно быть.' },
      { optional: true, self: 'Белый экран или запасной. Без ловушки ошибка одного виджета убирает всю страницу, с ловушкой падает только он.\n\nЛистайте шаги кнопкой «Следующий шаг».', type: 'parts', demo: 'bound', tag: 'по шагам', section: 'Ловушка',
        title: 'Белый экран <em>или запасной</em>', lead: 'Нажимайте «Следующий шаг».', minutes: 2, steps: P.filter((p) => p.kind === 'bound').length,
        notes: 'Если есть время. Шаг 3: что ловушка не ловит.' },
      { self: 'Проверьте себя: кнопка внутри ловушки бросила ошибку в onClick. Поймает ли её Error Boundary?', type: 'quiz', vote: true, tag: 'проверка',
        section: 'Ловушка', title: 'Ошибка <em>в onClick</em>', lead: 'Ошибка в обработчике клика.', minutes: 2,
        question: 'Поймает ли Error Boundary ошибку в onClick?',
        choices: ['Нет: он ловит только ошибки отрисовки', 'Да, любую ошибку внутри', 'Только ошибки fetch', 'Только в useEffect'], correct: 0,
        explain: 'Ловушка ловит ошибки, когда React рисует компоненты. Ошибку в обработчике клика ловят обычным try и catch.', notes: 'Голосование.' },
      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала читаем, что случилось, потом исправляем.', minutes: 3,
        notes: 'Каждый раз спрашивайте: «это ошибка отрисовки или клика? где окно в дереве?»' },
      { type: 'type', project: 'Музей оживших картин', tag: 'проект урока', section: 'Практика', title: 'Музей <em>оживших картин</em>', lead: 'Печатаете код и сразу видите, как он работает.', minutes: 14, self: 'Нажмите «Собрать проект»: код печатают поверх бледного образца, каждый шаг сразу работает. Первый шаг на странице не виден: он пишет свой хук. В конце проект можно скачать.', notes: 'Каждый печатает в своём темпе. На слайде видно, сколько собрал каждый. Ждать всех не нужно: не успели, продолжат дома с того же места. После шага 5 многие откроют «Призрака», и музей пропадёт: так и задумано, это белый экран из темы 5. Страница вернётся со следующим шагом. Спросите: «Где поставить ловушку, чтобы пропала только картина?» Кто закончил, пусть найдёт в коде два вызова useLoop.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm run dev. Главные шаги 1, 2, 3, 5, 7 и 8. Шаги 4 и 6, если успели, или дома. В конце npm run check: 0 ошибок.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>кофейня</em>',
        lead: 'useToggle, useLocalStorage, useFetch, модалка, Escape, ловушка.', minutes: 26, notes: 'Главные шаги 1, 2, 3, 5, 7 и 8, шаги 4 и 6, если успели. Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nДальше самостоятельная работа. Домашнее задание ждёт в кабинете.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: профиль. Хуки useCounter и useDebounce, окно подтверждения и аватар в ловушке ошибок.\n\nПосле каждого шага сохраняйте файл и смотрите страницу. В конце npm run check: 0 ошибок.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>профиль</em>',
        lead: 'useCounter, useDebounce, диалог подтверждения, аватар с ловушкой.', minutes: 15, notes: 'Для тех, кто сделал практику урока раньше. Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'Хук без use', problem: 'Хотели свой хук загрузки, а редактор не проверяет внутри правила хуков.', ask: 'Как должно начинаться имя хука?', bad: 'function fetchData(url: string) {\n  const [data, setData] = useState(null);\n  …\n}', good: 'function useFetch(url: string) {\n  const [data, setData] = useState(null);\n  …\n}', why: 'Имя use… говорит React и редактору, что внутри хуки и действуют их правила.' },
      { title: 'Хук в условии', problem: 'Хотели загружать детали, только если есть id, а React ругается на порядок хуков.', ask: 'Можно ли вызывать хук в условии?', bad: 'if (id) {\n  const details = useFetch("/d/" + id);\n}', good: 'const details = useFetch("/d/" + id);\n// а внутри хука: если id нет, не грузить', why: 'Порядок хуков должен быть одинаковым в каждой отрисовке.' },
      { title: 'Пара стала массивом', problem: 'Хук возвращает [on, toggle], а TypeScript видит массив смешанных типов.', ask: 'Как сохранить места и типы?', bad: 'return [on, toggle];\n// тип: (boolean | (() => void))[]', good: 'return [on, toggle] as const;\n// тип: readonly [boolean, () => void]', why: 'as const сохраняет, что на первом месте boolean, а на втором функция.' },
      { title: 'Окно закрывается само', problem: 'Кликаем внутри модального окна, а оно закрывается.', ask: 'Куда всплывает клик?', bad: '<div className="overlay" onClick={onClose}>\n  <div className="modal">…</div>\n</div>', good: '<div className="modal"\n  onClick={(e) => e.stopPropagation()}>', why: 'Клик по окну всплывает до overlay и закрывает модалку.' },
      { title: 'Ловушка молчит', problem: 'Ошибка в обработчике клика, а Error Boundary её не поймал.', ask: 'Какие ошибки ловит Error Boundary?', bad: '<button onClick={() => {\n  throw new Error("Ой");\n}}>', good: 'onClick={() => {\n  try { … } catch (e) { setError(…) }\n}}', why: 'Error Boundary ловит только ошибки отрисовки, а не обработчиков.' },
      { title: 'Слушатель на каждую отрисовку', problem: 'Модалка на каждой отрисовке заново подписывается на клавиши.', ask: 'Что передаётся в onClose?', bad: '<Modal onClose={() => setOpen(null)} />\n// эффект модалки: [onClose]', good: 'const close = useCallback(() => setOpen(null), []);\n<Modal onClose={close} />', why: 'Новая стрелка на каждой отрисовке: эффект отписывается и подписывается снова. useCallback из React #10 держит одну функцию.' },
    ],

    practice: {
      joint: {
        title: 'Кофейня: хуки, модалка, ошибки', files: 'src/App.tsx',
        tasks: [
          ['useToggle', 'первый хук', 'НОВОЕ'],
          ['useLocalStorage', 'generic', 'F5'],
          ['useFetch', 'загрузка', 'хук'],
          ['Два вызова', 'своё состояние', 'если успели'],
          ['Модалка', 'createPortal', 'НОВОЕ'],
          ['Escape', 'keydown + очистка', 'если успели'],
          ['Ловушка', 'ErrorBoundary', 'НОВОЕ'],
          ['Сломать', 'throw в рендере', 'проверка'],
        ],
      },
      solo: {
        title: 'Профиль и настройки', files: 'src/App.tsx',
        tasks: [
          ['Тема', 'useToggle', 'повтор'],
          ['Счётчик', 'useCounter', 'min/max'],
          ['Задержка', 'useDebounce', 'generic'],
          ['F5', 'useLocalStorage', 'повтор'],
          ['Диалог', 'портал', 'Да / Нет'],
          ['Escape', 'onNo', 'клавиша'],
          ['Аватар', 'ловушка', 'throw'],
          ['Снова', 'reset', 'setState'],
        ],
      },
    },

    glossary: [
      ['Свой хук', 'custom hook', '«кастом хук»', 'useFetch()'],
      ['Правила хуков', 'rules of hooks', '«правила»', 'верхний уровень, use…'],
      ['Кортеж', 'tuple', '«тапл»', 'as const'],
      ['Память браузера', 'localStorage', '«локал сторадж»', 'useLocalStorage'],
      ['Портал', 'portal', '«портал»', 'createPortal'],
      ['Модальное окно', 'modal', '«модалка»', '.overlay › .modal'],
      ['Подложка', 'overlay', '«оверлей»', 'тёмный фон'],
      ['Всплытие', 'event bubbling', '«баблинг»', 'по дереву React'],
      ['Ловушка ошибок', 'Error Boundary', '«эррор баундари»', 'class Component'],
      ['Запасной экран', 'fallback', '«фолбэк»', 'Отзывы недоступны'],
      ['Поймать ошибку', 'componentDidCatch', '«дид кэтч»', 'запись в журнал'],
      ['Отложенное значение', 'debounce', '«дебаунс»', 'useDebounce'],
      ['Горячая клавиша', 'hotkey', '«хоткей»', 'useKey("/")'],
      ['Перезагрузить', 'refetch / reload', '«рефетч»', 'reload()'],
    ],

    summary: [
      ['Свой хук', 'custom', ['Функция `useX` с хуками внутри.', 'Логика общая, состояние у вызова своё.', '`return [on, toggle] as const`: пара.']],
      ['useLocalStorage', 'storage', ['Читает `localStorage` один раз: `useState(() => …)`.', 'Пишет в `useEffect` при каждом изменении.', '`JSON.stringify` и `JSON.parse`.']],
      ['useFetch', 'fetch', ['Загрузка из React #5 в функции.', '`useEffect(…, [url])`: новый адрес, новая загрузка.', 'Возвращает `{ data, status }`.']],
      ['Портал', 'portal', ['`createPortal(jsx, document.body)`.', 'В дереве React окно на своём месте.', '`stopPropagation` внутри окна.']],
      ['Ловушка', 'boundary', ['Класс: `getDerivedStateFromError`.', '`componentDidCatch`: запись ошибки.', 'Вокруг виджетов и окон.']],
      ['Не ловит', 'limits', ['Обработчики событий.', 'setTimeout, fetch, Promise.', 'Там try/catch и status.']],
    ],
    exceptions: [
      'Свой хук обязан начинаться с use.',
      'Хуки без if и циклов, и внутри своих хуков тоже.',
      'Два вызова хука: два разных состояния.',
      'Без as const пара превращается в массив смешанного типа.',
      'localStorage хранит строки: число и массив через JSON.',
      'fetch на 404 не бросает ошибку: проверяйте res.ok.',
      'Клик в портале всплывает по дереву React, а не DOM.',
      'Без stopPropagation клик по окну закроет модалку.',
      'Error Boundary пишут только классом.',
      'Ошибки в onClick и async ловите try/catch.',
      'onClose для эффекта модалки оборачивают в useCallback.',
      'React печатает пойманную ошибку красным в консоли: так и должно быть.',
    ],
  };
})();
