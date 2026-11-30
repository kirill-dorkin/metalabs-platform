/* React #14. Свои хуки, Portals и Error Boundaries
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0: цели и главное для итога, две разминки
   голосованием, «без кода» шаблоном движка (рецепт для всех бариста), у каждой темы вопрос до объяснения и действие после.
   Свой вид «три сцены» стал финалом объяснения. Задания практики и домашнее задание прежние. */
(() => {
  const HOOK = 'function useFetch<T>(url: string) {\n  const [data, setData] = useState<T | null>(null);\n  const [status, setStatus] = useState<Status>("loading");\n  useEffect(() => { /* fetch(url) → setData, setStatus */ }, [url]);\n  return { data, status };\n}\n\nfunction Menu() {\n  const menu = useFetch<Drink[]>("/menu.json");\n  …\n}\nfunction Promo() {\n  const promo = useFetch<PromoInfo>("/promo.json");\n  …\n}';
  const PORTAL = 'function Modal({ title, onClose, children }: Props) {\n  return createPortal(\n    <div className="overlay" onClick={onClose}>\n      <div className="modal">{children}</div>\n    </div>,\n    document.body\n  );\n}\n\nfunction Card() {\n  const [open, setOpen] = useState(true);\n  return <div onClick={() => console.log("клик в Card")}>\n    {open && <Modal title="Раф" onClose={…}>…</Modal>}\n  </div>;\n}';
  const BOUND = 'class ErrorBoundary extends Component<Props, State> {\n  state = { hasError: false };\n  static getDerivedStateFromError() { return { hasError: true }; }\n  componentDidCatch(e: Error) { console.log("Поймали: " + e.message); }\n  render() {\n    if (this.state.hasError) return <p>Отзывы недоступны</p>;\n    return this.props.children;\n  }\n}\n<main>\n  <Menu />\n  <ErrorBoundary>\n    <Rating stars={6} />   {/* throw new Error(…) */}\n  </ErrorBoundary>\n</main>';
  const P = [
    { kind: 'hook', code: HOOK, line: [1, 2, 3, 4, 5, 6], two: false,
      say: 'Свой хук — обычная функция с именем `use…`, внутри которой вызываются другие хуки. Логику загрузки написали один раз.', term: 'custom hook — свой хук' },
    { kind: 'hook', code: HOOK, line: [9, 13], two: true,
      say: 'Два компонента вызвали один хук — и у каждого СВОЁ состояние. Хук делится логикой, а не данными (для общих данных — контекст или Redux).', term: 'reusable logic' },
    { kind: 'portal', code: PORTAL, line: [2, 6], bubble: false,
      say: 'В дереве React модалка внутри Card. А в DOM `createPortal` положил её в конец `<body>` — поверх всего, без проблем с overflow и z-index.', term: 'portal — портал' },
    { kind: 'portal', code: PORTAL, line: [12], bubble: true,
      say: 'Клик внутри модалки всплывает по дереву REACT: сработает onClick у Card, хотя в DOM модалка не внутри него. Поэтому stopPropagation.', term: 'event bubbling' },
    { kind: 'bound', code: BOUND, line: [13], guard: false,
      say: 'Без ловушки: Rating бросил ошибку при рендере — React размонтировал ВСЁ приложение. Белый экран.', term: 'uncaught error' },
    { kind: 'bound', code: BOUND, line: [1, 3, 4, 6, 12, 14], guard: true,
      say: 'С ErrorBoundary: сломалась только своя часть — вместо неё запасной текст. Меню и кнопки работают. componentDidCatch — для логов.', term: 'Error Boundary — ловушка ошибок' },
    { kind: 'bound', code: BOUND, line: [4], guard: true, limits: true,
      say: 'Ловушка ловит ошибки РЕНДЕРА. Ошибки в onClick, в setTimeout и в fetch — нет: их ловят try/catch и status: "error".', term: 'limits — ограничения' },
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

Каталог на своих хуках: useFetch с перезагрузкой, useDebounce для поиска, useLocalStorage для избранного и «недавно смотрели», useKey для горячих клавиш. Карточка товара — модалка через портал с загрузкой деталей, а ошибки внутри неё ловит Error Boundary.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm run dev — откройте адрес из терминала.
4. ТЗ — в src/App.tsx. Хуки — в src/hooks/, модалка и ловушка — отдельными файлами.
5. Проверка типов: npm run check — 0 ошибок.

Что нужно сделать (10 шагов):
• useFetch с reload, useDebounce, useLocalStorage, useKey;
• каталог с поиском и избранным;
• модалка товара через createPortal, Escape закрывает;
• ErrorBoundary внутри модалки, «Повторить» при 404;
• «Недавно смотрели» — последние три товара.

В конце App.tsx письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Вынести повторяющуюся логику в свой хук', 'hook', '`useToggle()`: функция с хуками внутри, имя начинается с use'],
        ['Показать модальное окно через портал', 'portal', '`createPortal(…, document.body)`: окно поверх всей страницы'],
        ['Поймать ошибку части страницы через Error Boundary', 'boundary', 'Сломался виджет, а страница работает: виден запасной экран'],
      ],
    },
    end: {
      next: 'React #15: TanStack Query, данные с сервера без ручной загрузки.',
    },

    // «Без кода» (шаблон движка scene): рецепт записан один раз, любой бариста готовит по нему; свой хук так же
    scene: { main: { steps: [{ art: 'form', label: 'Рецепт', title: 'РЕЦЕПТ ЛАТТЕ', rows: [['Эспрессо', '1 порция'], ['Молоко', '200 мл'], ['Пена', '1 см']], say: 'В кофейне рецепт латте записан один раз на карточке. Его не придумывают заново у каждой кофемашины.' }, { art: 'board', label: 'Все по рецепту', screen: true, title: 'ГОТОВЯТ', rows: [['Бариста 1', 'латте'], ['Бариста 2', 'латте']], say: 'Любой бариста берёт карточку и готовит одинаково. Поменяли рецепт, и у всех стало по-новому.' }, { art: 'editor', label: 'React', ok: true, lines: ['const [open, toggle] =', '  useToggle();'], bad: [2, 2, 13], tip: 'свой хук', say: 'Свой хук как рецепт: логику с useState и useEffect пишут один раз, а компоненты зовут её одной строкой.' }], sum: 'Свой хук хранит общую логику, компоненты зовут его одной строкой.', term: 'custom hook — свой хук' } },

    views: {
      // Три сцены: свой хук · портал · ловушка ошибок
      parts(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, P.length - 1)), t = P[i];
        let right = '';
        if (t.kind === 'hook') {
          const box = (name, url, data) => '<div class="pt-box"><b>' + name + '</b><span>useFetch("' + url + '")</span><div class="pt-state"><code>status: "ok"</code><code>data: ' + data + '</code></div></div>';
          right = '<div class="pt-hooks">' + box('Menu', '/menu.json', '3 напитка') + (t.two ? box('Promo', '/promo.json', '{ text: … }') : '<div class="pt-box ghost"><b>Promo</b><span>ещё не вызывал</span></div>') + '</div>'
            + '<div class="pt-note">' + (t.two ? 'два вызова → два независимых состояния' : 'useState и useEffect внутри — работают как в компоненте') + '</div>';
        } else if (t.kind === 'portal') {
          const node = (txt, cls) => '<div class="pt-node ' + (cls || '') + '">' + txt + '</div>';
          right = '<div class="pt-trees"><div class="pt-tree"><span class="caps">дерево React</span>' + node('App') + node('Card' + (t.bubble ? ' ← onClick сработал' : ''), t.bubble ? 'hit' : '') + node('Modal', 'hot') + '</div>'
            + '<div class="pt-tree"><span class="caps">дерево DOM</span>' + node('body') + node('div#root › main › div.card') + node('div.overlay', 'hot') + '</div></div>'
            + '<div class="pt-note">' + (t.bubble ? 'console: «клик в Card» — событие пошло по дереву React' : 'в DOM — отдельно, в конце body') + '</div>';
        } else {
          const screen = !t.guard ? '<div class="pt-white">белый экран</div>'
            : '<div class="pt-screen"><p>☕ Меню: Латте, Раф, Капучино</p><p class="pt-fb">Отзывы недоступны</p><p>Кнопки работают ✓</p></div>';
          right = '<div class="pt-trees"><div class="pt-tree"><span class="caps">дерево</span><div class="pt-node">main</div><div class="pt-node">Menu</div>' + (t.guard ? '<div class="pt-node guard">ErrorBoundary</div>' : '') + '<div class="pt-node boom">Rating 💥</div></div>'
            + '<div class="pt-tree"><span class="caps">экран</span>' + screen + '</div></div>'
            + '<div class="pt-note">' + (t.limits ? 'ловит: рендер · не ловит: onClick, setTimeout, fetch' : t.guard ? 'console: Поймали: Рейтинг больше 5' : 'React убрал всё дерево') + '</div>';
        }
        const file = t.kind === 'hook' ? 'hooks/useFetch.ts' : t.kind === 'portal' ? 'Modal.tsx' : 'ErrorBoundary.tsx';
        return '<div class="pair pt-pair"><div class="pane left"><div class="pane-heading"><span>' + file + '</span><span>ШАГ ' + (i + 1) + ' / ' + P.length + '</span></div>' + h.codeWindow(t.code, { active: t.line }) + h.stepButtons(i, P.length) + '</div>'
          + '<div class="pane right"><div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>' + right + '</div></div>';
      },
    },

    slides: [
      { self: 'Тема урока: три инструмента взрослого React. Свой хук для общей логики, модальное окно через портал и ловушка ошибок, чтобы одна поломка не роняла всю страницу.\n\nНа обложке три умения: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1, notes: 'Прочитайте вслух три пункта. Всё это пригодится на командном хакатоне.' },
      { self: 'Разминка по уроку React #3: хуки вызывают на верхнем уровне компонента, всегда в одном порядке. Внутри if нельзя.\n\nСвои хуки подчиняются тем же правилам.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>правила хуков</em>', lead: 'Урок React #3: где вызывать хуки.',
        minutes: 2, code: 'function Profile({ admin }: { admin: boolean }) {\n  if (admin) {\n    const [x, setX] = useState(0);\n  }\n  …\n}',
        question: 'Что не так?', choices: ['Всё хорошо', 'useState внутри if', 'Нужен useEffect', 'admin не boolean'], correct: 1,
        explain: 'React узнаёт хуки по порядку вызова. Внутри if порядок может поменяться, и состояние перепутается.', notes: 'Голосование.' },
      { self: 'Разминка по уроку React #9: useTheme это наш собственный хук, внутри он вызывает useContext.\n\nСегодня такие хуки научимся писать для любой повторяющейся логики.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>useTheme</em>', lead: 'Урок React #9: свой хук контекста.',
        minutes: 2,
        code: 'export function useTheme() {\n  const value = useContext(ThemeContext);\n  if (!value) throw new Error("нет провайдера");\n  return value;\n}',
        question: 'Что такое useTheme?', choices: ['Наша функция, внутри которой вызван хук', 'Встроенный хук React', 'Компонент', 'Класс'], correct: 0,
        explain: 'Это обычная функция с именем на use, внутри неё другие хуки. Так и пишут свои хуки.', notes: 'Голосование.' },
      { self: 'Свой хук похож на рецепт на карточке: его записали один раз, и любой бариста готовит по нему одинаково.\n\nЛогику с useState и useEffect, которая повторяется в разных компонентах, выносят в свой хук. Компоненты зовут его одной строкой.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Свой хук: <em>один рецепт для всех</em>',
        lead: 'Как карточка рецепта у бариста.', minutes: 2, notes: 'Без кода. Спросите: «что если каждый бариста помнит рецепт по-своему?» Латте везде разный.' },
      { self: 'Свой хук это функция с именем на use, внутри которой вызывают другие хуки. По имени React и проверка кода понимают, что правила хуков действуют и тут.\n\nХук возвращает то, что нужно компоненту. Пару значений возвращают `as const`, тогда TypeScript знает тип каждого.\n\nХук может быть дженериком, как в TS #4: тип приходит снаружи.',
        id: 'hook', focus: [[1, 6], [5, 5], [11, 12]], type: 'theory', tag: 'тема 1 из 3', section: 'Свой хук', title: 'Логика <em>в свой хук</em>',
        lead: 'Пишем один раз, зовём одной строкой.', minutes: 4, file: 'useToggle.ts',
        code: '// hooks/useToggle.ts\nexport function useToggle(initial = false) {\n  const [on, setOn] = useState(initial);\n  const toggle = () => setOn((v) => !v);\n  return [on, toggle] as const;\n}\n\n// в компоненте: одна строка\nconst [open, toggleOpen] = useToggle();\n\n// useLocalStorage<T>: дженерик, как в TS #4\nconst [cups, setCups] = useLocalStorage("cups", 0);',
        items: [['Имя на use', 'Функция с хуками внутри. Правила хуков те же.', 'custom hook — свой хук'], ['as const', 'Пара [boolean, функция], а не массив смеси.', 'tuple — кортеж'], ['Дженерик', 'useLocalStorage<number[]>: тип снаружи.', 'type parameter — параметр типа']],
        notes: 'Каждый компонент со своим хуком получает своё состояние: хук делит логику, а не данные.' },
      { self: 'Попробуйте сами: допишите хук useToggle.', type: 'try', tag: 'пропуски', section: 'Свой хук', title: 'Допишите <em>useToggle</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// хук useToggle:\n//   хранит true или false\n//   toggle меняет на обратное\n//   возвращает пару: значение и toggle']],
        file: 'useToggle.ts', task: 'Что вписать вместо каждого ___?',
        how: 'export function useToggle(initial = false) {\n  const [on, setOn] = ___(initial);\n  const toggle = () => setOn((v) => ___);\n  return [on, toggle] as ___;\n}',
        answer: 'export function useToggle(initial = false) {\n  const [on, setOn] = useState(initial);\n  const toggle = () => setOn((v) => !v);\n  return [on, toggle] as const;\n}',
        lines: [['useState(initial)', 'хук внутри своего хука.'], ['(v) => !v', 'от текущего значения, как в React #3.'], ['as const', 'пара с точными типами.']],
        notes: 'Доп. вопрос: «а если два компонента зовут useToggle?» У каждого своё состояние.' },
      { self: 'Проверьте себя до объяснения: модальное окно рисуется внутри карточки, у которой overflow: hidden. Что увидит человек?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Портал', title: 'Окно <em>внутри карточки</em>', lead: 'У карточки overflow: hidden.', minutes: 2,
        code: '<article className="card">   {/* overflow: hidden */}\n  <Modal title="Заказ">…</Modal>\n</article>', question: 'Что будет с окном?',
        choices: ['Обрежется краями карточки', 'Окажется поверх всего', 'Ошибка', 'Не появится'], correct: 0,
        explain: 'Окно внутри карточки подчиняется её overflow и z-index. Чтобы оказаться поверх всего, его рисуют прямо в body: через портал.',
        notes: 'Голосование до объяснения.' },
      { self: 'createPortal рисует JSX в другом месте страницы, обычно прямо в body. Так окно оказывается поверх всего: ему не мешают overflow и z-index родителей.\n\nВ дереве React окно остаётся внутри своего компонента: видит контекст и Redux.\n\nКлик по фону закрывает окно, а клик по самому окну нет: stopPropagation.',
        id: 'portal', focus: [[4, 13], [3, 3], [6, 7]], type: 'theory', tag: 'тема 2 из 3', section: 'Портал', title: 'Модалка через <em>портал</em>',
        lead: 'Окно поверх всей страницы.', minutes: 3, file: 'Modal.tsx',
        code: 'import { createPortal } from "react-dom";\n\nexport function Modal({ title, onClose, children }: Props) {\n  return createPortal(\n    <div className="overlay" onClick={onClose}>\n      <div className="modal"\n        onClick={(e) => e.stopPropagation()}>\n        <h2>{title}</h2>\n        {children}\n      </div>\n    </div>,\n    document.body\n  );\n}',
        items: [['createPortal', 'Рисует окно прямо в body, поверх всего.', 'portal — портал'], ['Контекст работает', 'Окно видит контекст и Redux: оно в дереве React.', 'React tree — дерево React'], ['stopPropagation', 'Клик по самому окну не закрывает его.', 'bubbling — всплытие']],
        notes: 'Закрытие по Escape: в useEffect слушатель keydown на window и очистка removeEventListener, как в React #5.' },
      { self: 'Проверьте себя: модалка нарисована через портал в body. Видит ли она контекст темы из App?', type: 'quiz', vote: true, tag: 'проверка',
        section: 'Портал', title: 'Портал <em>и контекст</em>', lead: 'Окно в body, тема в App.', minutes: 2,
        question: 'Видит ли модалка через портал контекст темы?',
        choices: ['Да: в дереве React она внутри App', 'Нет: она вне App', 'Только через props', 'Только Redux'], correct: 0,
        explain: 'Портал меняет место на странице, но не место в дереве React. Контекст, Redux и события работают как обычно.', notes: 'Голосование.' },
      { self: 'Проверьте себя до объяснения: компонент аватара упал с ошибкой при отрисовке. Что станет с остальной страницей?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Ловушка', title: 'Упал <em>аватар</em>', lead: 'Ошибка при отрисовке одного компонента.', minutes: 2,
        code: 'function Avatar({ user }: Props) {\n  return <img src={user.photo.url} />;   // photo нет\n}', question: 'Что увидит человек?',
        choices: ['Пустую белую страницу', 'Всё, кроме аватара', 'Ничего не изменится', 'Страница перезагрузится'], correct: 0,
        explain: 'Ошибка при отрисовке убирает всё дерево React: белый экран. Чтобы падала только часть, её оборачивают в ловушку ошибок.',
        notes: 'Голосование до объяснения.' },
      { self: 'Error Boundary это компонент-ловушка. Если внутри него упала отрисовка, он показывает запасной экран (fallback), а остальная страница работает.\n\nПишется классом: getDerivedStateFromError включает запасной экран, componentDidCatch записывает ошибку.\n\nЛовушки ставят вокруг виджетов, страниц и окон, а не одну на всё.',
        id: 'boundary', focus: [[3, 5], [6, 8], [14, 14]], type: 'theory', tag: 'тема 3 из 3', section: 'Ловушка', title: 'Error <em>Boundary</em>',
        lead: 'Падает часть, а не вся страница.', minutes: 3, file: 'ErrorBoundary.tsx',
        code: 'class ErrorBoundary extends Component<Props, State> {\n  state: State = { hasError: false };\n  static getDerivedStateFromError(): State {\n    return { hasError: true };   // показать запасной экран\n  }\n  componentDidCatch(error: Error) {\n    console.log("Поймали: " + error.message);\n  }\n  render() {\n    if (this.state.hasError) return this.props.fallback;\n    return this.props.children;\n  }\n}\n// <ErrorBoundary fallback={…}><Avatar /></ErrorBoundary>',
        items: [['getDerivedStateFromError', 'Переключает на запасной экран.', 'fallback — запасной экран'], ['componentDidCatch', 'Записать ошибку: консоль, сервис логов.', 'logging — журнал'], ['Где ставить', 'Вокруг виджетов, страниц, окон.', 'granularity — дробность']],
        notes: 'Классы из TS #5. Ловушку пишут один раз и переиспользуют.' },
      { self: 'Проверьте себя: кнопка внутри ловушки бросила ошибку в onClick. Поймает ли её Error Boundary?', type: 'quiz', vote: true, tag: 'проверка',
        section: 'Ловушка', title: 'Ошибка <em>в onClick</em>', lead: 'Ошибка в обработчике клика.', minutes: 2,
        question: 'Поймает ли Error Boundary ошибку в onClick?',
        choices: ['Нет: он ловит только ошибки отрисовки', 'Да, любую ошибку внутри', 'Только ошибки fetch', 'Только в useEffect'], correct: 0,
        explain: 'Ловушка ловит ошибки, когда React рисует компоненты. Ошибку в обработчике клика ловят обычным try и catch.', notes: 'Голосование.' },
      { self: 'Все три инструмента вместе на одной странице кофейни: свой хук загружает меню, модалка открывается через портал, а ловушка не даёт сломанному виджету уронить страницу.\n\nЛистайте шаги кнопкой «Следующий шаг».', type: 'parts', tag: 'три сцены', section: 'Всё вместе', title: 'Хук · портал · <em>ловушка</em>', lead: 'Нажимайте «Следующий шаг»: три инструмента по очереди.', minutes: 3, steps: P.length, notes: 'Шаг 2 — главное о хуках: состояние не общее. Шаг 4 — неожиданное: всплытие по дереву React.' },
      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала читаем, что случилось, потом исправляем.', minutes: 3,
        notes: 'Каждый раз спрашивайте: «это ошибка отрисовки или клика? где окно в дереве?»' },
      { type: 'type', tag: 'на время', section: 'Практика', title: 'Печатаем <em>код</em>', lead: 'Код из тем урока: наберите его сами и сравните с прошлым разом.', minutes: 5, self: "Нажмите на код и печатайте прямо по нему, пока идёт время. Ещё не набранное — бледное, набранное верно — ярким цветом, ошибка — красным. Раскладка — английская. Отступы в начале строк можно не ставить. Результат — знаков в минуту: в следующий раз сравните с собой.", notes: 'Выберите время на код (− и +) и нажмите «Старт» — у всех пойдёт время; самим печатать не нужно. Под кодом видно, кто сколько набрал. «Закончить» — остановить раньше, «Следующий код» — дальше. Цель — привычка печатать код быстро, а не соревнование: результат каждый видит только свой.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm run dev. В конце npm run check: 0 ошибок.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>кофейня</em>',
        lead: 'useToggle, useLocalStorage, useFetch, модалка, Escape, ловушка.', minutes: 35, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока. Дальше самостоятельная работа и домашнее задание.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное. Потом тест урока.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: профиль. Хуки useCounter и useDebounce, окно подтверждения и аватар в ловушке ошибок.\n\nПосле каждого шага сохраняйте файл и смотрите страницу. В конце npm run check: 0 ошибок.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>профиль</em>',
        lead: 'useCounter, useDebounce, диалог подтверждения, аватар с ловушкой.', minutes: 15, notes: 'Для тех, кто сделал практику урока раньше. Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'Хук без use', problem: 'Хотели свой хук загрузки, а линтер не проверяет правила хуков внутри.', ask: 'Как должно называться имя хука?', bad: 'function fetchData(url: string) {\n  const [data, setData] = useState(null);\n  …\n}', good: 'function useFetch(url: string) {\n  const [data, setData] = useState(null);\n  …\n}', why: 'Имя use… — сигнал React и линтеру, что внутри хуки и действуют правила.' },
      { title: 'Хук в условии', problem: 'Хотели загружать детали, только если есть id, а React ругается на порядок хуков.', ask: 'Можно ли вызывать хук в условии?', bad: 'if (id) {\n  const details = useFetch("/d/" + id);\n}', good: 'const details = useFetch("/d/" + id);\n// а внутри хука: если id нет — не грузить', why: 'Порядок хуков должен быть одинаковым в каждом рендере.' },
      { title: 'Кортеж стал массивом', problem: 'Хук возвращает [on, toggle], а TS видит массив смешанных типов.', ask: 'Как сохранить позиции и типы?', bad: 'return [on, toggle];\n// тип: (boolean | (() => void))[]', good: 'return [on, toggle] as const;\n// тип: readonly [boolean, () => void]', why: 'as const сохраняет позиции и типы.' },
      { title: 'Окно закрывается само', problem: 'Кликаем внутри модального окна — а оно закрывается.', ask: 'Куда всплывает клик?', bad: '<div className="overlay" onClick={onClose}>\n  <div className="modal">…</div>\n</div>', good: '<div className="modal"\n  onClick={(e) => e.stopPropagation()}>', why: 'Клик по окну всплывает до overlay и закрывает модалку.' },
      { title: 'Ловушка молчит', problem: 'Ошибка в обработчике клика, а Error Boundary её не поймал.', ask: 'Какие ошибки ловит Error Boundary?', bad: '<button onClick={() => {\n  throw new Error("Ой");\n}}>', good: 'onClick={() => {\n  try { … } catch (e) { setError(…) }\n}}', why: 'Error Boundary ловит только ошибки рендера, не обработчиков.' },
      { title: 'Слушатель на каждый рендер', problem: 'Модалка на каждом рендере заново подписывается на клавиши.', ask: 'Что передаётся в onClose?', bad: '<Modal onClose={() => setOpen(null)} />\n// эффект модалки: [onClose]', good: 'const close = useCallback(() => setOpen(null), []);\n<Modal onClose={close} />', why: 'Новая стрелка каждый рендер → эффект отписывается и подписывается снова.' },
    ],

    practice: {
      joint: {
        title: 'Кофейня: хуки, модалка, ошибки', files: 'src/App.tsx',
        tasks: [
          ['useToggle', 'первый хук', 'НОВОЕ'],
          ['useLocalStorage', 'generic', 'F5'],
          ['useFetch', 'загрузка', 'хук'],
          ['Два вызова', 'своё состояние', 'важно'],
          ['Модалка', 'createPortal', 'НОВОЕ'],
          ['Escape', 'keydown + очистка', 'эффект'],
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
      ['Портал', 'portal', '«портал»', 'createPortal'],
      ['Модальное окно', 'modal', '«модалка»', '.overlay › .modal'],
      ['Подложка', 'overlay', '«оверлей»', 'тёмный фон'],
      ['Всплытие', 'event bubbling', '«баблинг»', 'по дереву React'],
      ['Ловушка ошибок', 'Error Boundary', '«эррор баундари»', 'class Component'],
      ['Запасной экран', 'fallback', '«фолбэк»', 'Отзывы недоступны'],
      ['Поймать ошибку', 'componentDidCatch', '«дид кэтч»', 'логирование'],
      ['Отложенное значение', 'debounce', '«дебаунс»', 'useDebounce'],
      ['Горячая клавиша', 'hotkey', '«хоткей»', 'useKey("/")'],
      ['Перезагрузить', 'refetch / reload', '«рефетч»', 'reload()'],
      ['Переиспользование', 'reusability', '«реюз»', 'одна логика — много мест'],
    ],

    summary: [
      ['Свой хук', 'custom', ['Функция `useX` с хуками внутри.', 'Логика общая, состояние — у каждого своё.', 'Файл в `src/hooks/`.']],
      ['Возврат', 'return', ['`[value, set] as const` — кортеж.', 'Или объект `{ data, status, reload }`.', 'Generic `<T>` — типы снаружи.']],
      ['Готовые', 'examples', ['useToggle, useCounter.', 'useLocalStorage, useDebounce.', 'useFetch, useKey.']],
      ['Портал', 'portal', ['`createPortal(jsx, document.body)`.', 'События — по дереву React.', 'stopPropagation внутри окна.']],
      ['Ловушка', 'boundary', ['Класс: `getDerivedStateFromError`.', '`componentDidCatch` — логи.', 'Вокруг виджетов и модалок.']],
      ['Не ловит', 'limits', ['Обработчики событий.', 'setTimeout, fetch, Promise.', 'Там — try/catch и status.']],
    ],
    exceptions: [
      'Свой хук обязан начинаться с use.',
      'Хуки — без if и циклов, и внутри своих хуков тоже.',
      'Два вызова хука — два разных состояния.',
      'Без as const кортеж превращается в массив смешанного типа.',
      'Клик в портале всплывает по дереву React, а не DOM.',
      'Без stopPropagation клик по окну закроет модалку.',
      'Error Boundary — только класс.',
      'Ошибки в onClick и async ловите try/catch.',
      'onClose для эффекта модалки — в useCallback.',
      'React печатает пойманную ошибку красным в консоли — это нормально.',
    ],
  };
})();
