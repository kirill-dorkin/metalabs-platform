/* React #14. Свои хуки, Portals и Error Boundaries */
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
    track: 'react', n: 14, title: 'Свои хуки, Portals и Error Boundaries',
    methods: ['useState', 'useEffect', 'useRef', 'useCallback', 'createPortal', 'getDerivedStateFromError', 'componentDidCatch', 'useFetch', 'useToggle', 'useLocalStorage', 'useDebounce', 'useKey', 'useCounter'],
    materials: {
      joint: { title: 'Вместе: кофейня — хуки, модалка, ошибки', files: ['src/App.tsx', 'public/menu.json', 'src/main.tsx', 'package.json'] },
      solo: { title: 'Самостоятельно: профиль и настройки', files: ['src/App.tsx', 'src/main.tsx', 'package.json'] },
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
      h1: 'Свои хуки<br><span>и ловушки</span>',
      sub: 'Выносим повторяющуюся логику в свои хуки, рисуем модалки поверх всего через портал и не даём одной ошибке уронить всё приложение.',
      pills: ['useFetch', 'useLocalStorage', 'useDebounce', 'createPortal', 'Error Boundary', 'правила хуков'],
      console: [['useToggle()', '[false, fn]', 'element'], ['useFetch(url).status', '"ok"', 'string'], ['portal → body', 'true', 'boolean'], ['Поймали:', 'Рейтинг > 5', 'error']],
      input: 'const menu = useFetch(url);',
      caption: 'hooks',
    },
    end: {
      h1: 'Логику — в хук,<br><em>ошибку — в ловушку.</em>',
      p: 'Свой хук — функция use… с хуками внутри: логика одна, состояние у каждого своё. createPortal рисует модалку в body, а события идут по дереву React. Error Boundary заменяет упавшую часть запасным экраном.',
      tags: ['function useX() { useState… }', 'return [value, set] as const', 'createPortal(jsx, document.body)', 'getDerivedStateFromError', 'componentDidCatch'],
      next: 'TanStack Query — серверные данные с кэшем без ручного useFetch.',
    },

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

    guess: {
      main: {
        prompt: 'что будет?', cols: 4,
        items: [['хук внутри if', '✗ правило хуков', 'error'], ['функция без use… с useState', '✗ линтер против', 'error'], ['два вызова useToggle', 'два разных состояния', 'boolean'], ['return [v, set] без as const', 'тип (A | B)[] — неудобно', 'string'],
          ['createPortal(…, body)', 'модалка в конце body', 'element'], ['клик в портале', 'всплывёт по дереву React', 'element'], ['throw в onClick', 'ловушка НЕ поймает', 'error'], ['throw в рендере под ловушкой', 'запасной экран', 'boolean']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 1, notes: 'React #14. Три инструмента, без которых не обходится ни одно приложение: свои хуки, порталы и ловушки ошибок. План: 5 — разминка, 30 — теория и схемы, 35 — вместе, 15 — сами, 5 — итог.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>правила хуков</em>', lead: 'React #3.', minutes: 2,
        code: 'function Profile({ admin }: { admin: boolean }) {\n  if (admin) {\n    const [x, setX] = useState(0);\n  }\n  …\n}', question: 'Что не так?', choices: ['всё хорошо', 'useState внутри if', 'нужен useEffect', 'admin не boolean'], correct: 1,
        explain: 'Хуки — всегда на верхнем уровне компонента, без условий и циклов. React узнаёт хуки по порядку вызова. Свои хуки подчиняются тем же правилам.', notes: 'Плагин ESLint react-hooks ловит это автоматически.' },
      { type: 'theory', tag: 'свой хук', section: 'Свои хуки', title: 'Логика — <em>в свой хук</em>', lead: 'Повторяется в двух компонентах? Вынесите в функцию use….', minutes: 5,
        code: '// hooks/useToggle.ts\nexport function useToggle(initial = false) {\n  const [on, setOn] = useState(initial);\n  const toggle = () => setOn((v) => !v);\n  return [on, toggle] as const;\n}\n\n// hooks/useLocalStorage.ts — generic (TS #4)\nexport function useLocalStorage<T>(key: string, initial: T) {\n  const [value, setValue] = useState<T>(() => …localStorage…);\n  useEffect(() => save(key, value), [key, value]);   // setItem\n  return [value, setValue] as const;\n}\n\nconst [cups, setCups] = useLocalStorage("cups", 0);',
        items: [['Имя use…', 'Так React и линтер понимают: внутри хуки.', 'naming'], ['as const', 'Кортеж [boolean, () => void], а не массив смеси.', 'tuple'], ['Generic', 'useLocalStorage<number[]> — типы снаружи.', 'type parameter']],
        notes: 'Покажите: в React #5–#10 мы писали этот код несколько раз. Теперь — один.' },
      { type: 'parts', tag: 'три сцены', section: 'Свои хуки', title: 'Хук · портал · <em>ловушка</em>', lead: 'Нажимайте «Следующий шаг»: три инструмента по очереди.', minutes: 7, steps: P.length, notes: 'Шаг 2 — главное о хуках: состояние не общее. Шаг 4 — неожиданное: всплытие по дереву React.' },
      { type: 'theory', tag: 'портал', section: 'Порталы', title: 'Модалка через <em>портал</em>', lead: 'Нарисовать компонент в другом месте DOM, оставив его в дереве React.', minutes: 4,
        code: 'import { createPortal } from "react-dom";\n\nexport function Modal({ title, onClose, children }: Props) {\n  useEffect(() => {\n    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();\n    window.addEventListener("keydown", onKey);\n    return () => window.removeEventListener("keydown", onKey);\n  }, [onClose]);\n\n  return createPortal(\n    <div className="overlay" onClick={onClose}>\n      <div className="modal" onClick={(e) => e.stopPropagation()}>\n        <h2>{title}</h2>{children}\n      </div>\n    </div>,\n    document.body\n  );\n}',
        items: [['Зачем', 'Поверх всего: не мешают overflow: hidden и z-index родителей.', 'overlay'], ['Контекст работает', 'Модалка видит контекст и Redux — она в дереве React.', 'React tree'], ['stopPropagation', 'Клик по окну не должен закрывать окно.', 'bubbling']],
        notes: 'Тултипы, всплывающие подсказки, тосты — тоже порталы.' },
      { type: 'theory', tag: 'ловушка', section: 'Ошибки', title: 'Error <em>Boundary</em>', lead: 'Единственное место, где в современном React нужен класс.', minutes: 4,
        code: 'export class ErrorBoundary extends Component<Props, State> {\n  state: State = { hasError: false };\n\n  static getDerivedStateFromError(): State {\n    return { hasError: true };          // → показать fallback\n  }\n\n  componentDidCatch(error: Error) {\n    console.log("Поймали: " + error.message);   // логи, Sentry\n  }\n\n  render() {\n    if (this.state.hasError) return this.props.fallback;\n    return this.props.children;\n  }\n}',
        items: [['getDerivedStateFromError', 'Переключает на запасной экран.', 'fallback'], ['componentDidCatch', 'Записать ошибку: консоль, сервис логов.', 'logging'], ['Где ставить', 'Вокруг виджетов, страниц, модалок — не одну на всё.', 'granularity']],
        notes: 'Готовый вариант — пакет react-error-boundary. Но один раз написать руками полезно.' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Что <em>будет</em>?', lead: 'Ученик отвечает — кликните по карточке.', minutes: 4, notes: 'Главные: хук в if, throw в onClick, клик в портале.' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Ошибки со своими хуками, порталами и ловушками.', minutes: 4, notes: 'Каждую: «что увидит пользователь?»' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>кофейня</em>', lead: 'useToggle, useLocalStorage, useFetch, модалка, Escape, ловушка.', minutes: 35, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>профиль</em>', lead: 'useCounter, useDebounce, диалог подтверждения, аватар с ловушкой.', minutes: 15, notes: 'Спрашивайте: «что здесь можно вынести в хук?»' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: useFetch и модалка.' },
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
