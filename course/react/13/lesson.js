/* React #13. Асинхронность в Redux: createAsyncThunk
   Переделан 27.11 по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0.
   23.12 (Кирилл: «чтобы темы понятно разбирались даже для новичка», «особенно на этапе объяснения с картинкой»): пять тем
   вместо четырёх, каждая строится на знакомом. Тема 1: тот же fetch из React #5 переезжает в thunk. Тема 2: срез ловит три
   действия. Тема 3 (новая): компонент грузит при показе и выбирает экран по status, как в React #5. Тема 4: аргумент и свой
   текст ошибки. Тема 5: unwrap в обработчике кнопки. condition и «жизнь одного запроса» необязательные (optional).
   «Без кода»: заказ в кофейне, табло «готовится», потом «готово» или причина. Весь код слайдов скомпилирован (tsc --strict)
   и выполнен на @reduxjs/toolkit 2.3 с подменённым fetch: порядок действий в логе и тексты ошибок на слайдах настоящие.
   Практика и дополнительное задание прежние.
   01.01.2027 проект урока «Вечерний Марс» вместо набора кода, домашнее по ступени 3 (docs/PRACTICE.md). */
(() => {
  // Жизнь одного запроса: код тем 1–3 одним окном
  const CODE = 'export const fetchMenu = createAsyncThunk("menu/fetch", async (file: string) => {\n  const res = await fetch("/" + file);\n  if (!res.ok) throw new Error("HTTP " + res.status);\n  return (await res.json()) as Drink[];\n});\nbuilder\n  .addCase(fetchMenu.pending, (state) => { state.status = "loading"; })\n  .addCase(fetchMenu.fulfilled, (state, action) => {\n    state.items = action.payload; state.status = "ok"; })\n  .addCase(fetchMenu.rejected, (state, action) => {\n    state.status = "error"; state.error = action.error.message ?? "Ошибка"; });\nuseEffect(() => { dispatch(fetchMenu("menu.json")); }, [dispatch]);';
  // ev: [дорожка, текст]: comp компонент, store стор, net сеть
  const T = [
    { line: [12], ev: [['comp', 'dispatch(fetchMenu("menu.json"))']], st: 'idle', items: 0, err: null, ui: 'idle',
      say: 'Компонент показался, эффект отправил `fetchMenu("menu.json")`. Это thunk: функция, её Redux запускает сам.', term: 'thunk — функция вместо действия' },
    { line: [1, 7], ev: [['comp', 'dispatch(fetchMenu("menu.json"))'], ['store', '→ menu/fetch/pending']], st: 'loading', items: 0, err: null, ui: 'loading',
      say: 'Первым делом thunk сам отправил `pending`. Срез поставил status "loading", на странице «Загрузка…».', term: 'pending — запрос идёт' },
    { line: [2], ev: [['comp', 'dispatch(fetchMenu("menu.json"))'], ['store', '→ menu/fetch/pending'], ['net', 'GET /menu.json …']], st: 'loading', items: 0, err: null, ui: 'loading',
      say: 'Запрос в пути. Страница живая: можно листать и нажимать. Ответа ждёт только thunk, редьюсер ничего не ждёт.', term: 'async — асинхронно' },
    { line: [4, 8, 9], ev: [['store', '→ menu/fetch/pending'], ['net', 'GET /menu.json · 200 OK'], ['store', '→ menu/fetch/fulfilled  payload: 3 напитка']], st: 'ok', items: 3, err: null, ui: 'list',
      say: 'Ответ пришёл. То, что thunk вернул через return, стало `action.payload` в `fulfilled`. Срез записал три напитка.', term: 'fulfilled — выполнено' },
    { line: [3, 10, 11], ev: [['comp', 'dispatch(fetchMenu("seasonal.json"))'], ['store', '→ menu/fetch/pending'], ['net', 'GET /seasonal.json · 404'], ['store', '→ menu/fetch/rejected  error: HTTP 404']], st: 'error', items: 3, err: 'HTTP 404', ui: 'error',
      say: 'Кнопка «Сезонное меню»: файла нет, thunk бросил ошибку. Вместо `fulfilled` пришёл `rejected`, текст в `action.error.message`.', term: 'rejected — отклонено' },
  ];
  const LANE = { comp: 'компонент', store: 'стор', net: 'сеть' };

  window.LESSON = {
    track: 'react', n: 13, title: 'Асинхронность в Redux: createAsyncThunk', standard: 2,
    methods: ['createAsyncThunk', 'createSlice', 'createSelector', 'fetch', 'unwrap', 'rejectWithValue', 'dispatch', 'useEffect', 'useState', 'useAppSelector', 'useAppDispatch'],
    materials: {
      joint: { title: 'Практика: меню с сервера на Redux', files: ['src/App.tsx', 'src/menuSlice.ts', 'src/store.ts', 'public/menu.json'] },
      solo: { title: 'Дополнительно: пользователи через thunk', files: ['src/App.tsx', 'src/usersSlice.ts', 'src/store.ts', 'public/users.json'] },
      homework: { title: 'Домашнее задание: загрузка через thunk', files: ['src/App.tsx', 'src/catalogSlice.ts', 'src/store.ts', 'public/categories.json'] },
    },
    platform: {
      homework: `«Загрузка через thunk»

Каталог, который берёт категории и товары с сервера через Redux. У каждой категории свой статус и своя ошибка, загруженное показываем сразу, без второго запроса. Если файла нет, человек видит понятный текст и кнопку «Повторить».

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm run dev, потом откройте адрес из терминала.
4. ТЗ в src/App.tsx, страницу пишите там же, под строкой «ВАШ КОД». Запросы и редьюсеры пишите в src/catalogSlice.ts. Готового кода в шагах нет: вы пишете сами по описанию. Логгер в консоли показывает каждое действие.
5. Проверка типов: npm run check, должно быть 0 ошибок.

Что нужно сделать (8 шагов):
• шаг 1: страница с заголовком;
• шаг 2: категории с сервера, первый thunk;
• шаг 3: выбранная категория, обычный редьюсер;
• шаг 4: товары категории, thunk с аргументом;
• шаг 5: не грузить второй раз, настройка condition;
• шаги 6 и 7: загрузка, своя ошибка и «Повторить»;
• шаг 8: сбросить кэш и загрузить заново.
Бонус по желанию: сколько товаров в кэше и значок, пока идёт загрузка.

В конце App.tsx письменно ответьте на 3 вопроса.
Если что-то забыли, откройте презентацию урока или шпаргалку SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Описать запрос к серверу через createAsyncThunk', 'thunk', 'Thunk делает fetch: return даёт fulfilled, throw даёт rejected'],
        ['Записать загрузку, данные и ошибку в срез', 'extra', '`extraReducers` ловит pending, fulfilled, rejected и меняет status'],
        ['Показать загрузку, ошибку или список по статусу из стора', 'show', '`useEffect` отправляет thunk, экран выбирают по `status`'],
        ['Описать thunk с аргументом и понятной ошибкой', 'args', '`fetchUser(7)` даёт id, `rejectWithValue` кладёт текст в payload'],
        ['Дождаться результата thunk в обработчике кнопки', 'unwrap', '`.unwrap()` даёт данные, а при rejected срабатывает `catch`'],
      ],
    },
    end: {
      next: 'React #14: свои хуки, Portals и Error Boundaries.',
    },

    guess: {
      // угадываем ДО объяснения; код карточки не длиннее 4 строк
      thunk: {
        prompt: 'что напечатает логгер?', cols: 2, file: 'menuSlice.ts',
        items: [
          ['export const fetchMenu = createAsyncThunk("menu/fetch",\n  async (file: string) => { /* fetch из React #5 */ });\n\ndispatch(fetchMenu("menu.json"));   // файл есть', 'pending, fulfilled', 'string', 'Что напечатает логгер?', 'Один `dispatch`, а действий два: сначала `pending` (начали), потом `fulfilled` (готово). Оба отправил thunk сам.'],
          ['// тот же fetchMenu\n\ndispatch(fetchMenu("seasonal.json"));   // файла нет', 'pending, rejected', 'error', 'Что напечатает логгер?', 'Начало то же, `pending`. Файла нет, функция бросила ошибку, и вместо `fulfilled` пришёл `rejected`.'],
        ],
      },
      args: {
        prompt: 'что получится?', cols: 2, file: 'usersSlice.ts',
        items: [
          ['const fetchUser = createAsyncThunk("users/fetchOne",\n  async (id: number) => {\n    const res = await fetch("/users/" + id + ".json");\n    // проверка res.ok и return', '/users/7.json', 'string', 'Какой адрес запросит `fetchUser(7)`?', 'Что передали в `fetchUser(…)`, то пришло в функцию первым параметром: `id` равен 7.'],
          ['if (!res.ok) throw new Error("HTTP " + res.status);\n// в срезе, случай rejected:\nstate.error = action.error.message;', 'HTTP 404', 'error', 'Ответ 404. Что прочитает человек?', 'Текст из `throw` попал в `error.message`. «HTTP 404» понятен программисту, а человеку нужен свой текст: «Нет пользователя 7».'],
        ],
      },
    },

    // «Без кода» (шаблон движка scene): заказ в кофейне. Кассир (компонент) отдал заказ, кухня (thunk) сама пишет на табло
    // (срез со статусом) «готовится», потом «готово» или причину. Табло видят все гости, как status видят все компоненты
    scene: { main: { steps: [
      { art: 'form', label: 'Заказ принят', title: 'ЗАКАЗ 12', rows: [['Напиток', 'Латте'], ['Гость', 'Айгерим'], ['Сахар', 'без сахара']], say: 'Кассир принял заказ и передал на кухню. Гость не стоит у плиты, он смотрит на табло.' },
      { art: 'board', label: 'Готовится', screen: true, title: 'ЗАКАЗ 12', rows: [['Латте', 'готовится'], ['Ждать', '3 мин']], say: 'Кухня сразу пишет на табло «готовится». Гость видит, что заказ не потерялся, и не спрашивает второй раз.' },
      { art: 'board', label: 'Готово', screen: true, title: 'ЗАКАЗ 12', rows: [['Латте', 'готово'], ['Забрать', 'у стойки']], ok: 1, say: 'Кофе сварили, на табло «готово». Гость забирает чашку.' },
      { art: 'board', label: 'Или: не вышло', screen: true, title: 'ЗАКАЗ 12', rows: [['Латте', 'нет молока'], ['Можно', 'чай']], warn: 1, say: 'Бывает и так: молоко кончилось. Вместо «готово» табло пишет причину, гость не ждёт зря и берёт чай.' },
    ], sum: 'Запрос в Redux сам сообщает: начали, готово или ошибка.', term: 'pending, fulfilled, rejected — начали, готово, ошибка' } },

    views: {
      // Жизнь thunk: компонент → pending → сеть → fulfilled / rejected
      thunk(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, T.length - 1)), t = T[i];
        const ev = t.ev.map(([lane, text], k) => '<div class="th-ev ' + lane + (k === t.ev.length - 1 ? ' last' : '') + '"><span>' + LANE[lane] + '</span><code>' + h.esc(text) + '</code></div>').join('');
        const ui = t.ui === 'loading' ? '<p class="th-load">Загрузка…</p>' : t.ui === 'error' ? '<p class="th-err">Ошибка: ' + h.esc(t.err) + '</p>' : t.ui === 'list' ? '<ul><li>Латте</li><li>Раф</li><li>Капучино</li></ul>' : '<p class="th-idle">—</p>';
        return '<div class="pair th-pair"><div class="pane left"><div class="pane-heading"><span>menuSlice.ts + Menu.tsx</span><span>ШАГ ' + (i + 1) + ' / ' + T.length + '</span></div>' + h.codeWindow(CODE, { active: t.line, caption: 'menuSlice.ts + Menu.tsx' }) + h.stepButtons(i, T.length) + '</div>'
          + '<div class="pane right"><div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>'
          + '<div class="th-log"><span class="caps">что произошло</span>' + ev + '</div>'
          + '<div class="th-grid"><div class="th-state"><span class="caps">state.menu</span><div><em>status</em><code class="' + t.st + '">"' + t.st + '"</code></div><div><em>items</em><code>' + t.items + ' шт.</code></div><div><em>error</em><code>' + (t.err ? '"' + h.esc(t.err) + '"' : 'null') + '</code></div></div>'
          + '<div class="th-ui"><span class="caps">страница</span>' + ui + '</div></div></div></div>';
      },
    },

    slides: [
      { self: 'Тема урока: загрузка данных с сервера в Redux. Запрос через createAsyncThunk, загрузка и ошибка в срезе, экран по статусу, аргумент и понятная ошибка, результат в обработчике кнопки.\n\nНа обложке пять умений: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1,
        notes: 'Прочитайте вслух пять пунктов. Связь: в React #5 меню грузили в useEffect и хранили в useState, в React #11 и #12 завели стор. Сегодня загрузка переезжает в стор, и её статус видят все компоненты.' },
      { self: 'Разминка по уроку React #11: редьюсер чистый и синхронный. Ждать ответа сервера внутри него нельзя.\n\nСегодня запрос выносим в отдельную функцию: createAsyncThunk.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>редьюсер</em>', lead: 'Урок React #11: редьюсер только считает.', minutes: 2,
        code: 'add(state, action) {\n  const data = await fetch("/menu.json");\n  state.items = data;\n}', question: 'Что не так?',
        choices: ['Всё правильно', 'Нет return', 'Редьюсер не может ждать (await)', 'Нужен dispatch'], correct: 2,
        explain: 'Редьюсер считает новое состояние сразу, без запросов и ожидания. Запрос делают снаружи, а редьюсер только записывает результат.',
        notes: 'Голосование. Спросите: «а где тогда делать fetch?» Ответ сегодня: в thunk.' },
      { self: 'Разминка по уроку React #5: у загрузки три состояния, у каждого свой экран.\n\nСегодня эти три состояния станут тремя действиями Redux.', type: 'quiz',
        vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>загрузку</em>', lead: 'Урок React #5: меню с сервера.', minutes: 2,
        code: 'type Status = "___" | "___" | "___";\nconst [status, setStatus] = useState<Status>(…);', question: 'Какие три состояния у загрузки?',
        choices: ['loading, ok, error', 'start, end', 'true, false', 'fetch, then, catch'], correct: 0,
        explain: 'Идёт загрузка, данные пришли, случилась ошибка. Для каждого свой экран. В Redux это pending, fulfilled и rejected.', notes: 'Голосование.' },
      { self: 'Запрос в Redux похож на заказ в кофейне. Кассир принял заказ, а кухня сама пишет на табло: «готовится», потом «готово» или причину, почему не вышло.\n\nТак же createAsyncThunk: компонент отправил запрос, а thunk сам сообщает стору «начали», потом «готово» или «ошибка». Срез по этим сообщениям меняет статус, экран показывает его.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Запрос в Redux: <em>начали, готово или ошибка</em>',
        lead: 'Как заказ в кофейне и табло над стойкой.', minutes: 2,
        notes: 'Без кода. Назовите соответствия вслух: кассир это компонент (отправил заказ), кухня это thunk (делает долгую работу), табло это срез со статусом (его видят все гости). Спросите: «что будет, если табло молчит, пока готовят?» Гость решит, что заказ потерялся, и закажет второй раз. На сайте так человек жмёт кнопку снова.' },

      // ── Тема 1. Thunk
      { self: 'Это новая запись, её ещё не объясняли. В сторе стоит логгер из урока React #11: он печатает type каждого действия.\n\nПодумайте, что он напечатает после одного dispatch, и только потом откройте карточку.', type: 'guess', demo: 'thunk',
        tag: 'как думаете', section: 'Thunk', title: 'Сколько действий <em>от одного dispatch</em>?', lead: 'Логгер в сторе печатает type каждого действия, как в React #11.', minutes: 2,
        notes: 'Пусть 2–3 человека скажут версии до открытия. Если молчат, подскажите: вспомните табло из «без кода». Главное, что должны заметить: dispatch один, а действий два.' },
      { self: 'Thunk (читается «санк») это функция, которую отдают в dispatch вместо обычного действия. Redux запускает её, а она по ходу работы сама отправляет действия.\n\ncreateAsyncThunk получает два значения. Имя "menu/fetch": из него три типа действий, /pending, /fulfilled и /rejected. И async-функцию: внутри тот же fetch и проверка res.ok, что в React #5.\n\nЧто функция вернула (return), станет action.payload в fulfilled. Бросила ошибку (throw): уйдёт rejected.',
        id: 'thunk', focus: [[4, 6], [7, 9], [13, 14]], type: 'theory', tag: 'тема 1 из 5', section: 'Thunk', title: 'Thunk: <em>запрос для Redux</em>',
        lead: 'Тот же fetch из React #5.', minutes: 3, file: 'menuSlice.ts',
        code: 'import { createAsyncThunk } from "@reduxjs/toolkit";\nexport type Drink = { id: number; title: string; price: number };\n\nexport const fetchMenu = createAsyncThunk(\n  "menu/fetch",                       // имя для трёх действий\n  async (file: string) => {           // file придёт из dispatch\n    const res = await fetch("/" + file);\n    if (!res.ok) throw new Error("HTTP " + res.status);\n    return (await res.json()) as Drink[];   // станет payload\n  }\n);\n\ndispatch(fetchMenu("menu.json"));   // в компоненте\n// → menu/fetch/pending   → menu/fetch/fulfilled',
        items: [['Имя', '"menu/fetch" даёт три типа действий.', 'action type — тип действия'], ['return и throw', 'return: данные в fulfilled, throw: rejected.', 'payload — данные действия'], ['dispatch', 'Запускает thunk, дальше он шлёт действия сам.', 'thunk — функция вместо действия']],
        notes: 'Положите рядом код из React #5: fetch, res.ok и throw те же. Разница одна: раньше результат шёл в setItems, теперь функция его возвращает, а записывает срез. Спросите: «зачем проверяем res.ok?» fetch не бросает ошибку на 404, это обычный ответ.' },
      { self: 'Проверьте себя: внутри thunk сработал throw. Какое действие уйдёт в стор?', type: 'quiz', vote: true, tag: 'проверка', section: 'Thunk',
        title: 'Сработал <em>throw</em>', lead: 'Сервер ответил 500.', minutes: 2, question: 'Какое действие уйдёт после throw в thunk "menu/fetch"?',
        choices: ['menu/fetch/rejected', 'menu/fetch/fulfilled', 'menu/fetch/error', 'Никакое'], correct: 0,
        explain: 'Ошибка внутри thunk превращается в действие /rejected. Перед ним уже ушло /pending.', notes: 'Голосование. Кто выбрал «error», спросите: «какие три окончания даёт имя?»' },

      // ── Тема 2. Срез
      { self: 'Проверьте себя до объяснения: thunk создан отдельно от среза. Где срез меню ловит действие fetchMenu.fulfilled?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Статус', title: 'Где <em>ловить</em>?', lead: 'Thunk создан отдельно от среза.', minutes: 1,
        question: 'Где срез ловит fetchMenu.fulfilled?', choices: ['В extraReducers', 'В reducers', 'В компоненте', 'В middleware'], correct: 0,
        explain: 'В reducers срез создаёт свои действия. Чужие, в том числе от thunk, ловят в extraReducers, как выход из аккаунта в React #11.', notes: 'Голосование до объяснения, быстро: это повторение React #11.' },
      { self: 'Срез меню хранит три поля: items (напитки), status (что сейчас с загрузкой) и error (текст ошибки). "idle" значит «ещё не грузили».\n\nThunk создан отдельно от среза, поэтому его действия ловят в extraReducers, как чужое действие в React #11. На каждое из трёх свой addCase.\n\npending: status "loading". fulfilled: записали action.payload в items, status "ok". rejected: status "error" и текст ошибки. TypeScript знает, что payload это Drink[]: тип взят из return в thunk.',
        id: 'extra', focus: [[1, 5], [6, 9], [10, 13]], type: 'theory', tag: 'тема 2 из 5', section: 'Статус', title: 'Три <em>состояния</em> в срезе',
        lead: 'На каждое действие thunk свой addCase.', minutes: 3, file: 'menuSlice.ts',
        code: '// initialState: { items: [], status: "idle", error: null }\nextraReducers: (builder) => {\n  builder.addCase(fetchMenu.pending, (state) => {\n    state.status = "loading";\n  });\n  builder.addCase(fetchMenu.fulfilled, (state, action) => {\n    state.items = action.payload;\n    state.status = "ok";\n  });\n  builder.addCase(fetchMenu.rejected, (state, action) => {\n    state.status = "error";\n    state.error = action.error.message ?? "Ошибка";\n  });\n},',
        items: [['pending', 'Запрос ушёл: status "loading".', 'pending — ожидание'], ['fulfilled', 'payload в items, status "ok".', 'payload — данные действия'], ['rejected', 'status "error" и текст ошибки.', 'error.message — текст ошибки']],
        notes: 'На каждом случае спросите: «что сейчас видит человек?» Тип Status это union из TS #3: "idle" | "loading" | "ok" | "error", он уже есть в заготовке практики. В pending можно ещё обнулить error: тогда после «Повторить» не останется старый текст.' },
      { self: 'Попробуйте сами: ответ на запрос пользователей пришёл. Запишите список и статус.', type: 'try', tag: 'пропуски', section: 'Статус', title: 'Запишите <em>ответ</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// срез users: { list: [], status: "idle" }\n// ответ fetchUsers пришёл:\n//   записать список в list\n//   status "ok"']], file: 'usersSlice.ts',
        task: 'Что вписать вместо каждого ___?', how: 'builder.addCase(fetchUsers.___, (state, action) => {\n  state.list = action.___;\n  state.status = "___";\n});',
        answer: 'builder.addCase(fetchUsers.fulfilled, (state, action) => {\n  state.list = action.payload;\n  state.status = "ok";\n});',
        lines: [['fetchUsers.fulfilled', 'действие «ответ пришёл».'], ['action.payload', 'то, что thunk вернул через return.'], ['"ok"', 'на экране список вместо «Загрузка…».']],
        notes: 'Доп. вопрос: «а что в rejected?» status "error" и текст из action.error.message.' },

      // ── Тема 3. Экран по статусу
      { self: 'Проверьте себя до объяснения: компонент показался впервые. Что человек увидит в самый первый миг, пока эффект ещё не сработал?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Экран', title: 'Что на экране <em>сначала</em>?', lead: 'Загрузка при показе компонента.', minutes: 2, file: 'Menu.tsx',
        code: 'const status = useAppSelector((state) => state.menu.status);\nuseEffect(() => {\n  dispatch(fetchMenu("menu.json"));\n}, [dispatch]);\nif (status === "loading") return <p>Загрузка…</p>;\nreturn <ul>{/* напитки */}</ul>;',
        question: 'Что в самый первый миг?', choices: ['Пустой список', '«Загрузка…»', 'Ошибка', 'Белый экран: React ждёт эффект'], correct: 0,
        explain: 'useEffect срабатывает после первой отрисовки. В первый миг status ещё "idle", проверка на "loading" не прошла, и вышел пустой список. Поэтому "idle" тоже показывают как загрузку.',
        notes: 'Голосование до объяснения. Напомните React #5: эффект идёт после отрисовки. Пустой список на долю секунды выглядит как «меню пустое»: это настоящая ошибка на сайтах.' },
      { self: 'Компонент только читает и отправляет. Данные, статус и ошибку он берёт из стора через useAppSelector, как в React #12.\n\nЗагрузку запускает useEffect: после первого показа он отправляет thunk. В массиве [dispatch]: dispatch не меняется, поэтому эффект сработает один раз.\n\nДальше экран выбирают по status, как в React #5. "idle" тоже показывают как загрузку: в первый миг эффект ещё не сработал.',
        id: 'show', focus: [[2, 3], [4, 6], [7, 13]], type: 'theory', tag: 'тема 3 из 5', section: 'Экран', title: 'Экран <em>по статусу</em>',
        lead: 'useEffect отправляет thunk, status выбирает экран.', minutes: 3, file: 'Menu.tsx',
        code: 'export function Menu() {\n  const dispatch = useAppDispatch();\n  const { items, status, error } = useAppSelector((state) => state.menu);\n  useEffect(() => {\n    dispatch(fetchMenu("menu.json"));      // при показе, один раз\n  }, [dispatch]);\n  if (status === "idle" || status === "loading") return <p>Загрузка…</p>;\n  if (status === "error") return <p className="error">Ошибка: {error}</p>;\n  return (\n    <ul>{items.map((drink) => (\n      <li key={drink.id}>{drink.title}: {drink.price} сом</li>\n    ))}</ul>\n  );\n}',
        items: [['Чтение', 'Данные и статус из стора, как в React #12.', 'selector — селектор'], ['Загрузка', 'Эффект после показа, [dispatch]: один раз.', 'effect — эффект'], ['Экран', '"idle" и "loading": загрузка, "error": текст.', 'conditional rendering — показ по условию']],
        notes: 'Сравните с React #5: там статус жил в useState этого компонента. Теперь он в сторе, и значок загрузки в шапке может прочитать тот же status. Кнопку «Повторить» при ошибке сделают в практике: это снова dispatch(fetchMenu("menu.json")).' },
      { self: 'Попробуйте сами: компонент Users при показе загружает пользователей и показывает загрузку и ошибку.', type: 'try', tag: 'пропуски', section: 'Экран', title: 'Загрузите <em>при показе</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// компонент Users:\n//   при показе отправить fetchUsers\n//   пока грузим: «Загрузка…»\n//   ошибка: «Не удалось загрузить»']], file: 'Users.tsx',
        task: 'Что вписать вместо каждого ___?', how: 'useEffect(() => {\n  dispatch(___());\n}, [___]);\nif (status === "idle" || status === "___") return <p>Загрузка…</p>;\nif (status === "___") return <p>Не удалось загрузить</p>;',
        answer: 'useEffect(() => {\n  dispatch(fetchUsers());\n}, [dispatch]);\nif (status === "idle" || status === "loading") return <p>Загрузка…</p>;\nif (status === "error") return <p>Не удалось загрузить</p>;',
        lines: [['dispatch(fetchUsers())', 'отправить thunk при показе.'], ['[dispatch]', 'эффект сработает один раз.'], ['"loading" и "error"', 'свой экран на каждый статус.']],
        notes: 'Доп. вопрос: «что будет без массива [dispatch]?» Эффект после каждой отрисовки, а каждый ответ даёт отрисовку: запросы без конца.' },
      { optional: true, self: 'Пройдите по шагам жизнь одного запроса: компонент отправил thunk, ушло pending, пришёл ответ, ушло fulfilled или rejected. Смотрите, что в это время лежит в сторе и что видит человек.', type: 'thunk', tag: 'жизнь', section: 'Экран', title: 'Жизнь <em>одного запроса</em>', lead: 'Нажимайте «Следующий шаг»: кто что отправляет и что видит человек.', minutes: 2, steps: T.length,
        notes: 'Показывайте, если есть время. Это код тем 1–3 одним окном. Сравните со схемой React #5: те же три состояния, но теперь они в сторе, их видят все компоненты.' },

      // ── Тема 4. Аргумент и своя ошибка
      { self: 'Новое: аргумент thunk и текст ошибки для человека. Подумайте над каждой карточкой и только потом откройте её.', type: 'guess', demo: 'args',
        tag: 'как думаете', section: 'Аргументы', title: 'Что придёт <em>в thunk</em>?', lead: 'Карточка пользователя: thunk получает его id.', minutes: 2,
        notes: 'Первая карточка простая, на ней покажите: аргумент из dispatch приходит первым параметром. На второй спросите: «понятно ли человеку „HTTP 404“?» Нет, нужен свой текст: это следующий слайд.' },
      { self: 'Аргумент передают при запуске: fetchUser(7). Он приходит в функцию первым параметром, id равен 7.\n\nВторым параметром Redux даёт помощников. rejectWithValue отправляет rejected со своим текстом: «Нет пользователя 7» понятнее, чем «HTTP 404». Этот текст лежит в action.payload, а не в error.message.\n\nВ угловых скобках три типа: что вернёт, какой аргумент, какая своя ошибка. Без них TypeScript не знает, что в payload строка.\n\nВ редьюсере аргумент виден в action.meta.arg: так в домашнем задании хранят статус каждой категории.',
        id: 'args', focus: [[1, 5], [6, 9], [10, 14]], type: 'theory', tag: 'тема 4 из 5', section: 'Аргументы', title: 'Аргумент и <em>своя ошибка</em>',
        lead: 'Понятный текст вместо «HTTP 404».', minutes: 3, file: 'usersSlice.ts',
        code: 'export const fetchUser = createAsyncThunk<\n  UserDetails,             // что вернёт\n  number,                  // аргумент: id\n  { rejectValue: string }  // своя ошибка: строка\n>("users/fetchOne", async (id, { rejectWithValue }) => {\n  const res = await fetch("/users/" + id + ".json");\n  if (!res.ok) return rejectWithValue("Нет пользователя " + id);\n  return (await res.json()) as UserDetails;\n});\nbuilder.addCase(fetchUser.rejected, (state, action) => {\n  state.detailsStatus = "error";\n  state.detailsError = action.payload ?? "Ошибка";   // «Нет пользователя 7»\n  // action.meta.arg: тот самый id, 7\n});',
        items: [['Три типа', 'Что вернёт, аргумент, своя ошибка.', 'generic — тип-параметр, TS #4'], ['rejectWithValue', 'Свой текст ошибки в action.payload.', 'reject value — своя ошибка'], ['meta.arg', 'Аргумент в редьюсере: статус по id.', 'meta — сведения о действии']],
        notes: 'UserDetails это тип карточки пользователя (id, имя, почта, город), он уже есть в заготовке дополнительного задания. Типы в угловых скобках не разбирайте глубоко: это образец, его копируют. Главное: rejectWithValue кладёт текст в payload, а в error.message при этом будет «Rejected». condition (не грузить загруженное) на следующем слайде, если есть время; иначе он в самостоятельной работе и домашнем задании.' },
      { self: 'Проверьте себя: thunk вернул rejectWithValue("Нет пользователя 7"). Где этот текст в редьюсере rejected?', type: 'quiz', vote: true,
        tag: 'проверка', section: 'Аргументы', title: 'Где <em>текст</em>?', lead: 'rejectWithValue в rejected.', minutes: 2,
        question: 'Где текст от rejectWithValue?', choices: ['action.payload', 'action.error.message', 'action.meta.arg', 'state.error'], correct: 0,
        explain: 'Своя ошибка лежит в payload. В error.message попадает текст обычного throw (здесь там «Rejected»), а в meta.arg аргумент, 7.', notes: 'Голосование.' },
      { optional: true, self: 'condition проверяет стор до запуска thunk. Вернул false: не уходит ни pending, ни запрос.\n\nПример: сеть кофеен, в каждом городе своё меню. Статус хранят по городу: status["osh"]. Меню Оша уже загрузили, при втором клике напитки видны сразу, без «Загрузка…».\n\nТип всего стора, RootState, берут из store.ts: эту строку импорта часто забывают, и npm run check пишет, что RootState не найден.\n\nПосле ошибки статус "error": condition вернёт true, запрос уйдёт снова, и «Повторить» сработает.',
        id: 'cond', focus: [[1, 1], [9, 12], [14, 14]], type: 'theory', tag: 'дополнительно', section: 'Аргументы', title: 'condition: <em>не грузить второй раз</em>',
        lead: 'Проверка стора до запроса.', minutes: 2, file: 'menuSlice.ts',
        code: 'import type { RootState } from "./store";\nexport const fetchCityMenu = createAsyncThunk(\n  "menu/fetchCity",\n  async (city: string) => {\n    const res = await fetch("/menu/" + city + ".json");\n    if (!res.ok) throw new Error("HTTP " + res.status);\n    return (await res.json()) as Drink[];\n  },\n  {\n    condition: (city, { getState }) =>\n      (getState() as RootState).menu.status[city] !== "ok",\n  }\n);\n// меню Оша уже есть: нет ни pending, ни запроса',
        items: [['RootState', 'Тип всего стора из store.ts.', 'root state — всё состояние'], ['condition', 'Третье значение. false: thunk не запускается.', 'condition — условие запуска'], ['Кэш', 'Загруженное видно сразу.', 'cache — кэш']],
        notes: 'Показывайте, если есть время: это нужно в самостоятельной работе и домашнем задании. В домашнем тот же приём для категорий товаров ученик переносит сам, готовый код не диктуйте. getState() as RootState: тип стора из React #12. Если вызвать unwrap у пропущенного запроса, сработает catch: это не ошибка сервера, а отмена.' },

      // ── Тема 5. Результат в компоненте
      { self: 'Проверьте себя до объяснения: кнопка «Обновить» отправила thunk, а файла нет. Какое сообщение увидит человек?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Компонент', title: 'Какое <em>сообщение</em>?', lead: 'Кнопка «Обновить», файла нет.', minutes: 2, file: 'Menu.tsx',
        code: 'async function refresh() {\n  try {\n    await dispatch(fetchMenu("seasonal.json"));   // файла нет\n    alert("Обновлено!");\n  } catch {\n    alert("Не вышло");\n  }\n}',
        question: 'Что увидит человек?', choices: ['«Обновлено!»', '«Не вышло»', 'Оба сообщения', 'Никакого'], correct: 0,
        explain: 'dispatch(thunk) сам ошибку не бросает: его Promise выполняется всегда, внутри лежит действие rejected. Поэтому catch молчит. Достать данные или ошибку помогает unwrap.',
        notes: 'Голосование до объяснения. Многие выберут «Не вышло»: это и есть причина темы. Ошибка в сторе есть (status "error"), но до catch она не дошла.' },
      { self: 'dispatch(thunk) возвращает Promise. Сам он ошибку не бросает, поэтому без unwrap catch молчит.\n\n.unwrap() достаёт результат: при fulfilled даёт данные (здесь массив напитков), при rejected бросает ошибку, и срабатывает catch. Как fetch с await и try из React #5.\n\nТак делают разовые вещи для того, кто нажал: сообщение «Обновлено», переход на другую страницу, закрыть окно. Сами данные по-прежнему записывает срез.\n\nПока status "loading", кнопка выключена: второй клик не отправит второй запрос.',
        id: 'unwrap', focus: [[6, 7], [8, 10], [13, 14]], type: 'theory', tag: 'тема 5 из 5', section: 'Компонент', title: 'Результат <em>в компоненте</em>',
        lead: 'unwrap: данные в try, ошибка в catch.', minutes: 3, file: 'Menu.tsx',
        code: 'const [note, setNote] = useState("");\nconst status = useAppSelector((state) => state.menu.status);\n\nasync function refresh() {\n  try {\n    const items = await dispatch(fetchMenu("menu.json")).unwrap();\n    setNote("Обновлено: " + items.length);\n  } catch {\n    setNote("Не вышло, попробуйте ещё раз");\n  }\n}\n\n<button onClick={refresh} disabled={status === "loading"}>Обновить</button>\n<p>{note}</p>',
        items: [['unwrap', 'При fulfilled даёт данные: items это Drink[].', 'unwrap — развернуть'], ['catch', 'При rejected unwrap бросает ошибку.', 'try / catch — поймать ошибку'], ['disabled', 'Пока "loading", второй клик невозможен.', 'disabled — выключена']],
        notes: 'Покажите вживую: DevTools, вкладка Network, Offline, нажмите «Обновить»: сработал catch. Спросите: «почему note в useState, а не в сторе?» Сообщение нужно одной кнопке, правило из React #12.' },
      { self: 'Попробуйте сами: кнопка «Обновить» сообщает, сколько пользователей пришло.', type: 'try', tag: 'пропуски', section: 'Компонент',
        title: 'Получите <em>результат</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// кнопка «Обновить»:\n//   отправить fetchUsers()\n//   дождаться данных\n//   ошибка: «Не вышло»']], file: 'Users.tsx',
        task: 'Что вписать вместо каждого ___?',
        how: 'async function refresh() {\n  try {\n    const users = await dispatch(fetchUsers()).___();\n    alert("Пришло: " + users.length);\n  } ___ {\n    alert("Не вышло");\n  }\n}',
        answer: 'async function refresh() {\n  try {\n    const users = await dispatch(fetchUsers()).unwrap();\n    alert("Пришло: " + users.length);\n  } catch {\n    alert("Не вышло");\n  }\n}',
        lines: [['.unwrap()', 'данные или ошибка из thunk.'], ['catch', 'сюда попадёт rejected.']],
        notes: 'Доп. вопрос: «а без unwrap?» В users придёт действие, а не массив, и catch не сработает.' },
      { optional: true, self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Смотрим действия в логе и Redux DevTools.', minutes: 3,
        notes: 'Показывайте, если есть время. Каждый раз спрашивайте: «какие действия ушли? какое последнее?»' },
      { type: 'type', project: 'Вечерний Марс', tag: 'проект урока', section: 'Практика', title: 'Лента новостей <em>«Вечерний Марс»</em>', lead: 'Печатаете код и сразу видите, как он работает.', minutes: 18, self: 'Нажмите «Собрать проект»: код печатают поверх бледного образца, каждый шаг сразу работает. Первый шаг на странице не виден: он описывает запрос за новостями. Дальше следите за пультом связи вверху: на нём видно, какие действия пришли в стор. В конце проект можно скачать.', notes: 'Каждый печатает в своём темпе. На слайде видно, сколько собрал каждый. Ждать всех не нужно: не успели, продолжат дома с того же места. Кто закончил, пусть найдёт в коде два места, где отправляют fetchNews, и скажет, какие действия придут после каждого.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm run dev. В конце npm run check: 0 ошибок.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>меню с сервера</em>',
        lead: 'Thunk, три состояния, ошибка, «Повторить», unwrap.', minutes: 22, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nДальше самостоятельная работа. Домашнее задание ждёт в кабинете.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: пользователи. Два thunk-а, своя ошибка через rejectWithValue и condition, чтобы не грузить уже загруженное.\n\nПосле каждого шага смотрите действия в Redux DevTools. В конце npm run check: 0 ошибок.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>пользователи</em>',
        lead: 'Два thunk-а, rejectWithValue, condition.', minutes: 15, notes: 'Для тех, кто сделал практику урока раньше. Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'await в редьюсере', problem: 'Хотели загрузить меню в редьюсере через await, а ничего не работает.', ask: 'Где место для ожидания?', bad: 'reducers: {\n  async load(state) {\n    state.items = await fetch(…);\n  },\n}', good: 'export const fetchMenu = createAsyncThunk(…);\nextraReducers: (builder) => {\n  builder.addCase(fetchMenu.fulfilled, …);\n}', why: 'Редьюсер синхронный: ответа сервера ждут только в thunk.' },
      { title: '404 как «успех»', problem: 'Файла нет, а thunk падает на разборе ответа.', ask: 'Что fetch делает на 404?', bad: 'async () => {\n  const res = await fetch("/x.json");\n  return res.json();   // упадёт: ответ не JSON\n}', good: 'if (!res.ok) throw new Error("HTTP " + res.status);\nreturn res.json();', why: 'fetch не бросает ошибку на 404: проверяйте res.ok, как в React #5.' },
      { title: 'Обработчик в reducers', problem: 'Обработали fetchMenu.fulfilled в reducers, а он не вызывается.', ask: 'Куда пишут чужие действия?', bad: 'reducers: {\n  [fetchMenu.fulfilled.type]: …   // не так\n}', good: 'extraReducers: (builder) => {\n  builder.addCase(fetchMenu.fulfilled, …);\n}', why: 'Действия thunk для среза чужие: их ловят только в extraReducers.' },
      { title: 'Грузит дважды', problem: 'Меню города уже загружено, а при каждом клике снова уходит запрос.', ask: 'Как проверить стор до запроса?', bad: 'onClick={() => dispatch(fetchCityMenu(city))}\n// уже загружено, а запрос снова', good: '{ condition: (city, { getState }) =>\n    (getState() as RootState).menu.status[city] !== "ok" }', why: 'condition проверяет стор до запуска: загруженное не грузят снова.' },
      { title: 'Вместо текста «Rejected»', problem: 'Хотели текст «Нет данных», а на экране «Rejected».', ask: 'Куда приходит значение из rejectWithValue?', bad: 'return rejectWithValue("Нет данных");\n// в срезе: action.error.message → "Rejected"', good: 'state.error = action.payload ?? "Ошибка";', why: 'Своя ошибка из rejectWithValue приходит в payload, а не в error.' },
      { title: 'Цикл запросов', problem: 'Хотели загрузить меню один раз, а запросы идут без конца.', ask: 'Чего не хватает у useEffect?', bad: 'useEffect(() => {\n  dispatch(fetchMenu("menu.json"));\n});   // без массива', good: 'useEffect(() => {\n  dispatch(fetchMenu("menu.json"));\n}, [dispatch]);', why: 'Без массива эффект идёт после каждой отрисовки, а каждый ответ даёт отрисовку.' },
    ],

    practice: {
      joint: {
        title: 'Меню с сервера на Redux', files: 'src/menuSlice.ts · src/App.tsx',
        tasks: [
          ['Thunk', 'createAsyncThunk', 'НОВОЕ'],
          ['Состояния', 'extraReducers', 'НОВОЕ'],
          ['Загрузка', 'useEffect + dispatch', 'pending'],
          ['Показ', 'loading · ok · error', 'статус'],
          ['Ошибка', '404 → rejected', 'error'],
          ['Повторить', 'dispatch снова', 'retry'],
          ['unwrap', 'then / catch', 'НОВОЕ'],
          ['Двойной клик', 'disabled', 'UX'],
        ],
      },
      solo: {
        title: 'Пользователи через thunk', files: 'src/usersSlice.ts · src/App.tsx',
        tasks: [
          ['Список', 'fetchUsers', 'thunk'],
          ['Показ', 'useEffect', 'dispatch'],
          ['Поиск', 'useState', 'не в сторе'],
          ['С аргументом', 'fetchUser(id)', 'generic'],
          ['Карточка', 'detailsStatus', 'показ'],
          ['Своя ошибка', 'rejectWithValue', 'НОВОЕ'],
          ['Повтор', 'condition', 'НОВОЕ'],
          ['Счётчик', 'list.length', 'селектор'],
        ],
      },
    },

    glossary: [
      ['Санк', 'thunk', '«санк»', 'функция в dispatch'],
      ['Асинхронный санк', 'createAsyncThunk', '«криэйт асинк санк»', 'запрос + 3 действия'],
      ['Ожидание', 'pending', '«пендинг»', 'x/fetch/pending'],
      ['Выполнено', 'fulfilled', '«фулфилд»', 'данные в payload'],
      ['Отклонено', 'rejected', '«реджектед»', 'error / payload'],
      ['Свой отказ', 'rejectWithValue', '«реджект виз вэлью»', 'понятный текст ошибки'],
      ['Достать результат', 'unwrap', '«анврап»', '.unwrap().then()'],
      ['Условие запуска', 'condition', '«кондишн»', 'кэш, без дублей'],
      ['Мета-данные', 'meta', '«мета»', 'action.meta.arg'],
      ['Чужие действия', 'extraReducers', '«экстра редьюсеры»', 'builder.addCase'],
      ['Статус загрузки', 'loading status', '«статус»', 'idle · loading · ok · error'],
      ['Кэш', 'cache', '«кэш»', 'не грузить повторно'],
      ['Повтор', 'retry', '«ретрай»', 'кнопка «Повторить»'],
      ['Полезная нагрузка', 'payload', '«пейлоад»', 'return из thunk'],
    ],

    summary: [
      ['Thunk', 'async', ['`createAsyncThunk("menu/fetch", async (file) => …)`.', 'return → fulfilled, данные в payload.', 'throw → rejected, текст в error.message.']],
      ['Срез', 'extraReducers', ['`builder.addCase(fetchMenu.pending, …)`.', 'pending: "loading"; fulfilled: items и "ok".', 'rejected: "error" и текст ошибки.']],
      ['Экран', 'status', ['`dispatch(fetchMenu(…))` в useEffect с [dispatch].', '"idle" и "loading": «Загрузка…».', '"error": текст, "ok": список.']],
      ['Аргумент', 'arg', ['`fetchUser(7)`: id первым параметром, в редьюсере `action.meta.arg`.', '`rejectWithValue("текст")` → action.payload.', 'Типы: `createAsyncThunk<Данные, Аргумент,` `{ rejectValue: string }>`.']],
      ['Компонент', 'unwrap', ['`await dispatch(x()).unwrap()` внутри try.', 'rejected → catch.', 'Кнопка disabled, пока "loading".']],
      ['Кэш', 'condition', ['`condition` проверяет стор до запуска, тип `RootState` из store.ts.', 'false: ни pending, ни запроса.', '«Повторить»: снова dispatch.']],
    ],
    exceptions: [
      'Редьюсер не может ждать (await): запросы только в thunk.',
      'fetch не бросает ошибку на 404: проверяйте res.ok.',
      'Действия thunk ловят в extraReducers, не в reducers.',
      'rejectWithValue кладёт текст в payload, а не в error.',
      'condition вернул false: ни pending, ни запроса.',
      'unwrap у запроса, пропущенного condition, попадёт в catch.',
      'dispatch(thunk) без unwrap не бросает ошибку: catch молчит.',
      'useEffect без массива: бесконечные запросы.',
      '"idle" и «загружено, но пусто» разные состояния: нужен свой статус.',
      'Поиск по загруженному списку: useState, а не новый thunk.',
    ],
  };
})();
