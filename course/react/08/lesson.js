/* React #8. Хакатон: Frontend MVP */
(() => {
  // Как растёт MVP: время, что готово, какие уроки помогли
  const G = [
    { time: '0:00–0:15', title: 'План на бумаге', parts: [], lessons: [], say: 'Выбрали тему и роли. Нарисовали экраны на бумаге: список → детали → форма. Кода ещё нет — и это правильно.', term: 'wireframe — набросок экранов' },
    { time: '0:15–0:45', title: 'Каркас', parts: ['head'], lessons: ['React #7 · Router'], say: 'Все вместе: маршруты, Layout с навигацией, пустые страницы. Каждый видит, куда класть свою часть.', term: 'skeleton — каркас' },
    { time: '0:45–1:15', title: 'Данные', parts: ['head', 'state', 'list'], lessons: ['React #5 · useEffect', 'React #4 · списки'], say: 'Загрузка JSON, три состояния, список. Уже можно показывать — это первый работающий срез.', term: 'vertical slice — сквозной срез' },
    { time: '1:15–1:45', title: 'Детали и фильтры', parts: ['head', 'state', 'list', 'filters', 'detail'], lessons: ['React #7 · useParams', 'React #6 · поиск'], say: 'Страница по :id, жанр в адресе, поиск. Каждый — в своей ветке, свой файл.', term: 'feature branch — ветка фичи' },
    { time: '1:45–2:15', title: 'Фича команды', parts: ['head', 'state', 'list', 'filters', 'detail', 'fav', 'form'], lessons: ['React #6 · формы', 'JS #24 · localStorage'], say: 'Избранное с сохранением и форма добавления. Это то, чем ваш проект отличается от других.', term: 'feature — функция' },
    { time: '2:15–2:30', title: 'Собрать и починить', parts: ['head', 'state', 'list', 'filters', 'detail', 'fav', 'form'], fix: true, lessons: ['npm run check', 'Console'], say: 'Слили ветки — что-то сломалось. `npm run check` и консоль: ноль красного. Новые фичи уже не начинаем!', term: 'integration — сборка вместе' },
    { time: '2:30–3:00', title: 'Демо', parts: ['head', 'state', 'list', 'filters', 'detail', 'fav', 'form'], demo: true, lessons: ['3 минуты'], say: 'Проблема — путь пользователя — что было сложным. Показываем работающее, а не «тут ещё будет…».', term: 'demo — показ' },
  ];
  const SLOTS = G.map((g) => g.time);

  window.LESSON = {
    track: 'react', n: 8, title: 'Хакатон: Frontend MVP',
    methods: ['useState', 'useEffect', 'useParams', 'useSearchParams', 'useNavigate'],
    materials: {
      joint: { title: 'Старт проекта: каркас «Кинотеки»', files: ['src/App.tsx', 'src/types.ts', 'public/movies.json', 'package.json'] },
      solo: { title: 'Фича: избранное и отзывы', files: ['src/App.tsx', 'src/data.ts', 'package.json'] },
      homework: { title: 'Домашнее задание: MVP команды', files: ['src/App.tsx', 'MVP.md', 'src/types.ts', 'public/movies.json'] },
    },
    platform: {
      homework: `«MVP команды»

Доводим проект хакатона до MVP — самой маленькой версии, которой уже можно пользоваться. Пример в ТЗ — «Кинотека»: загрузка данных, список с жанром, поиском и сортировкой в адресе, страница фильма, избранное с сохранением, форма добавления и страница 404. Команды с другой темой (кофейня, трекер привычек, библиотека) делают те же пункты по чек-листу MVP.md.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm run dev — откройте адрес из терминала.
4. Код пишите в src/App.tsx под каждым шагом ТЗ. Чек-лист команды — MVP.md.
5. Проверка типов: npm run check — 0 ошибок.

Что нужно сделать (10 шагов):
• каркас, загрузка с loading / error, список;
• жанр и сортировка в адресе (не теряя друг друга), поиск;
• страница по :id, избранное в localStorage со счётчиком в шапке;
• форма добавления с проверкой и переходом на новую страницу;
• «О проекте» со статистикой и 404.

В конце App.tsx письменно ответьте на 3 вопроса.
Если что-то забыли — презентации React #1–7 или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Три часа —<br><span>один продукт</span>',
      sub: 'Собираем всё из React #1–7 в приложение командой. Не «всё и красиво», а «главное и работает».',
      pills: ['MVP', 'команда', 'Router', 'useEffect', 'формы', 'демо'],
      console: [['страниц', '3+', 'number'], ['npm run check', '0 ошибок', 'boolean'], ['красного в консоли', '0', 'number'], ['демо', '3 минуты', 'string']],
      input: 'git checkout -b feature/favorites',
      caption: 'hackathon',
    },
    end: {
      h1: 'Работает главное —<br><em>это уже продукт.</em>',
      p: 'MVP — это путь пользователя от начала до конца без поломок. Каркас вместе, фичи по веткам, сборка заранее, демо работающего. Дома доводим проект по чек-листу.',
      tags: ['каркас → данные → фичи', 'ветка на фичу', 'npm run check', '0 красного в консоли', 'демо 3 минуты'],
      next: 'Context API — общие данные без передачи props через все уровни.',
    },

    views: {
      // Как растёт MVP за хакатон
      mvp(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, G.length - 1)), t = G[i];
        const has = (p) => t.parts.includes(p);
        const part = (p, label, inner) => '<div class="mv-part mv-' + p + (has(p) ? ' on' : '') + '">' + (has(p) ? inner : '<span class="mv-todo">' + label + '</span>') + '</div>';
        const slots = SLOTS.map((x, k) => '<div class="mv-slot' + (k < i ? ' done' : k === i ? ' now' : '') + '"><b>' + x + '</b><span>' + h.esc(G[k].title) + '</span></div>').join('');
        const star = has('fav') ? '<i>★</i>' : '';
        const app = part('head', 'шапка и маршруты', '<b>🎬 Кинотека</b><span class="on">Фильмы</span><span>Избранное' + (has('fav') ? ' (2)' : '') + '</span><span>+ Фильм</span>')
          + part('filters', 'жанр и поиск', '<span class="chip on">Все</span><span class="chip">Драма</span><span class="chip">Фантастика</span><span class="search">Поиск…</span>')
          + '<div class="mv-cols">' + part('list', 'список', (has('state') ? '<em class="mv-ok">✓ loading · error</em>' : '') + '<div>Интерстеллар (2014)' + star + '</div><div>1+1 (2011)</div><div>Зелёная миля (1999)' + star + '</div>')
          + '<div class="mv-stack">' + part('detail', 'страница :id', '<b>Зелёная миля</b><span class="rate">★ 9.1</span>') + part('form', 'форма', '<span class="inp">Дюна</span><span class="inp">2021</span><span class="btn">Добавить</span>') + '</div></div>';
        return '<div class="mv-wrap"><div class="mv-left"><div class="pane-heading"><span>план дня</span><span>ШАГ ' + (i + 1) + ' / ' + G.length + '</span></div><div class="mv-time">' + slots + '</div>'
          + '<div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>' + h.stepButtons(i, G.length) + '</div>'
          + '<div class="mv-right"><div class="mv-app' + (t.fix ? ' fix' : '') + (t.demo ? ' demo' : '') + '"><div class="mv-bar">localhost:5173' + (t.fix ? '<span class="mv-badge">npm run check ✓</span>' : '') + (t.demo ? '<span class="mv-badge demo">● ДЕМО</span>' : '') + '</div>' + app + '</div>'
          + '<div class="mv-lessons"><span class="caps">пригодилось</span>' + (t.lessons.length ? t.lessons.map((x) => '<code>' + h.esc(x) + '</code>').join('') : '<code>ручка и бумага</code>') + '</div></div></div>';
      },
    },

    guess: {
      main: {
        prompt: 'что делать?', cols: 4,
        items: [['до демо 20 минут, фича не готова', 'выключить и показать готовое', 'boolean'], ['двое правят App.tsx', 'конфликт при merge', 'error'], ['белый экран после слияния', 'Console + npm run check', 'string'], ['«а давайте ещё регистрацию»', 'в «Потом»', 'string'],
          ['нет данных с сервера', 'свой JSON в public', 'element'], ['фильтр сбросил сортировку', 'копия URLSearchParams', 'element'], ['избранное пропало после F5', 'localStorage + useEffect', 'element'], ['спор о цвете кнопки', '2 минуты, решает капитан', 'boolean']],
      },
    },

    slides: [
      { type: 'cover', section: 'Старт', minutes: 2, notes: 'React #8 — хакатон. Новой теории нет: собираем React #1–7 в продукт командой. План: 15 — правила и темы, 20 — каркас вместе, дальше — команды. Домашка — довести MVP.' },
      { type: 'cards', tag: 'MVP', section: 'Старт', title: 'Что такое <em>MVP</em>', lead: 'Самая маленькая версия продукта, которой уже можно пользоваться.', minutes: 3,
        cards: [
          ['MVP', 'главное и работает', 'список · детали · форма', 'Пользователь проходит путь от начала до конца без поломок.', '✓ делаем сегодня', '#2caf8b'],
          ['Потом', 'nice to have', 'анимации · тёмная тема · адаптив', 'Красиво, но и без этого продукт уже полезен.', 'если останется время', '#f2a33a'],
          ['Не сегодня', 'ловушка', 'регистрация · оплата · свой сервер', 'Долго и рискованно для трёх часов. Будет в Node.js и NestJS.', '✗ не начинаем', '#e5484d'],
        ],
        notes: 'Пример: скейт → самокат → велосипед. Каждый этап — уже транспорт. А колесо от машины — нет.' },
      { type: 'cards', tag: 'темы', section: 'Старт', title: 'Темы <em>на выбор</em>', lead: 'Одна тема на команду. У всех одинаковый обязательный минимум.', minutes: 3,
        cards: [
          ['🎬 Кинотека', 'пример в ТЗ', '/movie/:id · ?genre=', 'Фильмы, жанр, поиск, избранное, добавить фильм.', 'вся домашка — по ней', '#61dafb'],
          ['☕ Кофейня', 'заказы', '/menu/:id · ?cat=', 'Меню, категории, напиток, корзина, оформление.', 'корзина в App', '#f2a33a'],
          ['✅ Привычки', 'трекер', '/habit/:id · ?done=', 'Привычки, фильтр, отметки по дням, новая привычка.', 'отметки в localStorage', '#2caf8b'],
          ['📚 Библиотека', 'книги', '/book/:id · ?author=', 'Книги, автор, «прочитано», добавить книгу.', 'статистика чтения', '#7956f7'],
        ],
        notes: 'Чек-лист обязательного — в MVP.md в архиве домашки. Покажите его на экране.' },
      { type: 'mvp', tag: 'план', section: 'Как работаем', title: 'Как растёт <em>MVP</em>', lead: 'Нажимайте «Следующий шаг»: что готово к каждому часу.', minutes: 4, steps: G.length, notes: 'Главное: к 1:15 уже есть работающий срез. Последние 30 минут — только сборка и демо.' },
      { type: 'theory', tag: 'данные', section: 'Как работаем', title: 'Где живут <em>данные</em>', lead: 'Нужно нескольким страницам — в App. Нужно одной — на странице.', minutes: 4,
        code: 'export default function App() {\n  // общее: список, избранное — нужны разным страницам\n  const [movies, setMovies] = useState<Movie[]>([]);\n  const [favorites, setFavorites] = useState<number[]>(\n    () => JSON.parse(localStorage.getItem("favorites") ?? "[]")\n  );\n\n  return (\n    <Routes>\n      <Route path="/" element={<Layout favCount={favorites.length} />}>\n        <Route index element={<MovieList movies={movies} />} />\n        <Route path="movie/:id" element={<MoviePage movies={movies} … />} />\n      </Route>\n    </Routes>\n  );\n}\n// а поиск — только в MovieList: useState("")',
        items: [['Общее — вверх', 'Данные для нескольких страниц — в App, вниз через props.', 'lifting state up'], ['Своё — на месте', 'Текст поиска, поля формы — внутри страницы.', 'local state'], ['Уже скоро', 'Через урок — Context: без передачи props по цепочке.', 'prop drilling']],
        notes: 'Нарисуйте дерево компонентов на доске: App → Layout → страницы. Стрелки props вниз, колбэки вверх.' },
      { type: 'theory', tag: 'git', section: 'Как работаем', title: 'Команда и <em>ветки</em>', lead: 'Каждый — в своей ветке. В main — только то, что работает.', minutes: 4,
        code: '// один раз: капитан создаёт репозиторий с каркасом\ngit clone https://github.com/team/kinoteka.git\n\n// у каждого — своя ветка на фичу\ngit checkout -b feature/favorites\n\n// маленькие коммиты\ngit add .\ngit commit -m "Избранное: кнопка и счётчик"\ngit push -u origin feature/favorites\n\n// на GitHub: Pull Request → посмотрели → Merge\n// перед merge: npm run check — 0 ошибок',
        items: [['Ветка на фичу', 'feature/favorites, feature/add-form — не мешаем друг другу.', 'feature branch'], ['Разные файлы', 'Страницы — в отдельных файлах, меньше конфликтов.', 'merge conflict'], ['Pull Request', 'Товарищ смотрит код перед слиянием.', 'code review']],
        notes: 'Если git ещё страшный — один ноутбук «интегратора», остальные присылают файлы. Но ветки — цель.' },
      { type: 'cards', tag: 'роли', section: 'Как работаем', title: 'Роли в <em>команде</em>', lead: '3–4 человека. Каждый отвечает за свою часть — и помогает другим.', minutes: 2,
        cards: [
          ['Капитан', 'план и демо', 'MVP.md · README', 'Делит задачи, следит за временем, ведёт демо.', 'решает споры за 2 минуты', '#61dafb'],
          ['Данные', 'JSON и типы', 'types.ts · public/*.json', 'Придумывает данные, загрузка, loading / error.', 'React #5', '#2caf8b'],
          ['Страницы', 'маршруты', 'Layout · :id · 404', 'Список, детали, фильтры в адресе.', 'React #4, #7', '#7956f7'],
          ['Формы', 'действия', 'форма · избранное', 'Добавление с проверкой, сохранение в localStorage.', 'React #6, JS #24', '#f2a33a'],
        ],
        notes: 'В команде из трёх капитан берёт ещё и данные.' },
      { type: 'guess', tag: 'ситуации', section: 'Закрепление', title: 'Что <em>делать</em>, если…', lead: 'Ситуации, которые случатся сегодня. Кликните — ответ.', minutes: 4, notes: 'Главное: за 20 минут до демо новые фичи не начинаем.' },
      { type: 'bugs', tag: 'отладка', section: 'Закрепление', title: 'Ошибки <em>сборки</em>', lead: 'Что ломается, когда части собирают вместе.', minutes: 4, notes: 'Учите читать первую красную строку в консоли — там файл и строка.' },
      { type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Хакатон', title: 'Старт проекта: <em>каркас</em>', lead: 'Маршруты, загрузка, список, жанр, поиск, страница фильма — 20 минут.', minutes: 20, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий — teacher/JOINT-GUIDE.md. Это общий скелет для всех команд.' },
      { type: 'practice', practice: 'solo', tag: 'команды', section: 'Хакатон', title: 'Фича: <em>избранное и отзывы</em>', lead: 'Пример отдельной фичи: делаем рядом, потом переносим в проект.', minutes: 100, notes: 'Для тех, кто сделал практику урока раньше. Команды с другой темой делают свою фичу по образцу. Обходите столы каждые 15 минут.' },
      { type: 'summary', part: 'concepts', tag: 'чек-лист', section: 'Итог', title: 'Чек-лист <em>MVP</em>', lead: 'Это проверим на демо и в домашке.', minutes: 2, notes: 'Пусть капитан сфотографирует.' },
      { type: 'summary', part: 'exceptions', tag: 'ловушки', section: 'Итог', title: 'Ловушки <em>хакатона</em>', lead: 'На этом команды теряют больше всего времени.', minutes: 2, notes: 'Спросите: «с чем из этого вы сегодня столкнулись?»' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>команды</em>', lead: 'Так говорят на работе в продуктовой команде.', minutes: 2, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: довести MVP по чек-листу. Демо команд — в начале следующего урока или на Demo Day (React #18).' },
    ],

    bugs: [
      { title: 'Белый экран после merge', problem: 'После слияния веток — белый экран.', ask: 'Что говорит первая красная строка в консоли?', bad: '// MoviePage.tsx удалили при слиянии\nimport MoviePage from "./MoviePage";\n// Failed to resolve import', good: '// npm run check — до merge\n// git status — какие файлы пропали', why: 'Первая красная строка в консоли называет файл. Проверяйте сборку перед слиянием.' },
      { title: 'Читаем до загрузки', problem: 'Хотели заголовок первого фильма, а страница упала: «Cannot read properties of undefined».', ask: 'Что лежит в movies до ответа сервера?', bad: 'const first = movies[0].title;\n// Cannot read properties of undefined', good: 'if (status === "loading") return <p>Загрузка…</p>;\nconst first = movies[0]?.title;', why: 'Пока fetch не ответил, массив пустой.' },
      { title: 'Жанр стёр сортировку', problem: 'Выбрали жанр — и сортировка ?sort=rating пропала из адреса.', ask: 'Что делает setParams с остальными параметрами?', bad: 'setParams({ genre: "drama" });\n// ?sort=rating пропал', good: 'const next = new URLSearchParams(params);\nnext.set("genre", "drama");\nsetParams(next);', why: 'setParams заменяет все параметры — меняйте копию.' },
      { title: 'Дубли id', problem: 'Удалили один фильм — и у нового id совпал со старым.', ask: 'Почему длина массива не годится для id?', bad: 'const id = movies.length + 1;\n// удалили один — id повторился', good: 'const id = Math.max(0, ...movies.map((m) => m.id)) + 1;', why: 'Длина массива ≠ самый большой id. Повтор ключей ломает список.' },
      { title: 'Избранное пропало', problem: 'Добавили фильмы в избранное, нажали F5 — пусто.', ask: 'Где живёт состояние?', bad: 'const [favorites, setFavorites] = useState<number[]>([]);\n// F5 — пусто', good: 'useState(() => JSON.parse(localStorage.getItem("favorites") ?? "[]"));\nuseEffect(() => localStorage.setItem(…), [favorites]);', why: 'Состояние живёт до перезагрузки. Сохранять — отдельно.' },
      { title: 'Все правят App.tsx', problem: 'Четыре человека правят App.tsx — при слиянии конфликт за конфликтом.', ask: 'Как поделить работу?', bad: '// 4 человека — один файл\n// CONFLICT (content): Merge conflict in App.tsx', good: '// каждая страница — свой файл\nsrc/pages/MovieList.tsx\nsrc/pages/AddMovie.tsx', why: 'Разные файлы — меньше конфликтов при слиянии веток.' },
    ],

    practice: {
      joint: {
        title: 'Каркас «Кинотеки»', files: 'src/App.tsx',
        tasks: [
          ['Каркас', 'Layout · NavLink', 'React #7'],
          ['Данные', 'useEffect + fetch', 'React #5'],
          ['Состояния', 'loading · error', 'React #5'],
          ['Список', 'map + Link', 'React #4'],
          ['Жанр', '?genre=', 'React #7'],
          ['Поиск', 'input + filter', 'React #6'],
          ['Фильм', ':id', 'React #7'],
          ['404 и вкладка', 'path="*" · title', 'итог'],
        ],
      },
      solo: {
        title: 'Избранное и отзывы', files: 'src/App.tsx',
        tasks: [
          ['Список', '☆ / ★', 'кнопка'],
          ['Избранное', 'number[]', 'toggle'],
          ['Сохранить', 'useEffect', 'localStorage'],
          ['Загрузить', 'useState(() => …)', 'НОВОЕ'],
          ['Фильтр', 'checkbox', 'вычисление'],
          ['Отзыв', 'форма', 'React #6'],
          ['Отзывы', 'localStorage', 'повтор'],
          ['Очистить', 'type="button"', 'сброс'],
        ],
      },
    },

    glossary: [
      ['Минимальный продукт', 'MVP', '«эм-ви-пи»', 'главное и работает'],
      ['Хакатон', 'hackathon', '«хакатон»', 'проект за день'],
      ['Набросок экранов', 'wireframe', '«вайрфрейм»', 'на бумаге'],
      ['Сквозной срез', 'vertical slice', '«слайс»', 'данные → экран'],
      ['Ветка фичи', 'feature branch', '«фича-бранч»', 'feature/favorites'],
      ['Запрос на слияние', 'pull request', '«пул реквест»', 'PR на GitHub'],
      ['Конфликт слияния', 'merge conflict', '«мерж конфликт»', '<<<<<<< HEAD'],
      ['Ревью кода', 'code review', '«ревью»', 'посмотреть перед merge'],
      ['Сборка вместе', 'integration', '«интеграция»', 'слить ветки'],
      ['Отложенное', 'backlog', '«бэклог»', '«Потом»'],
      ['Объём работ', 'scope', '«скоуп»', 'что входит в MVP'],
      ['Урезать объём', 'scope cut', '«порезать скоуп»', 'выключить фичу'],
      ['Показ', 'demo', '«демо»', '3 минуты'],
      ['Путь пользователя', 'user flow', '«юзер флоу»', 'список → детали → действие'],
    ],

    summary: [
      ['Страницы', 'Router', ['3+ маршрута, Layout, NavLink.', 'Страница по `:id` и «не найдено».', '404 через `path="*"`.']],
      ['Данные', 'fetch', ['JSON в `public/`.', '`useEffect` + loading / error.', 'Общие данные — в App.']],
      ['Список', 'list', ['map + key из id.', 'Фильтр в адресе `?…`.', 'Поиск — вычисление.']],
      ['Форма', 'form', ['Управляемые поля.', 'Ошибки — вычисление.', 'После добавления — navigate.']],
      ['Сохранение', 'storage', ['`useState(() => …)` из localStorage.', '`useEffect` сохраняет.', 'Проверьте F5.']],
      ['Качество', 'quality', ['`npm run check` — 0 ошибок.', 'Console — 0 красного.', 'Демо работающего пути.']],
    ],
    exceptions: [
      'Новые фичи за 20 минут до демо — не начинаем.',
      'Сначала некрасиво, но работает — потом красиво.',
      'Все в одном App.tsx — конфликты. Страницы — в разных файлах.',
      'Перед merge — npm run check и проверка в браузере.',
      'Данные ещё не пришли — проверяйте status перед чтением.',
      'setParams({…}) стирает остальные параметры — меняйте копию.',
      'id = length + 1 даёт дубли после удаления.',
      'Без localStorage избранное пропадает после F5.',
      'Спор дольше 2 минут — решает капитан.',
      'На демо — путь пользователя, а не код.',
    ],
  };
})();
