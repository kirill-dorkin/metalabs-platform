/* React #13. Асинхронность в Redux: createAsyncThunk
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0: цели и главное для итога, две разминки
   голосованием, «без кода» шаблоном движка (заказ на кухню и табло), у каждой темы вопрос до объяснения и действие после.
   Свой вид «жизнь одного запроса» оставлен в первой теме. Задания практики и домашнее задание прежние. */
(() => {
  const CODE = 'const fetchMenu = createAsyncThunk("menu/fetch", async (file: string) => {\n  const r = await fetch("/" + file);\n  if (!r.ok) throw new Error("HTTP " + r.status);\n  return (await r.json()) as Drink[];\n});\nbuilder\n  .addCase(fetchMenu.pending, (s) => { s.status = "loading"; })\n  .addCase(fetchMenu.fulfilled, (s, a) => {\n    s.items = a.payload; s.status = "ok"; })\n  .addCase(fetchMenu.rejected, (s, a) => {\n    s.status = "error"; s.error = a.error.message ?? ""; });\nuseEffect(() => { dispatch(fetchMenu("menu.json")); }, [dispatch]);\ndispatch(fetchMenu("menu.json")).unwrap()\n  .then((items) => console.log("Обновлено: " + items.length));';
  // ev: [дорожка, текст] — comp компонент, store стор, net сеть
  const T = [
    { line: [12], ev: [['comp', 'dispatch(fetchMenu("menu.json"))']], st: 'idle', items: 0, err: null, ui: 'idle',
      say: 'Компонент показался — эффект отправил thunk. `fetchMenu(…)` — не объект, а функция: middleware её запускает.', term: 'thunk — отложенная функция' },
    { line: [1, 7], ev: [['comp', 'dispatch(fetchMenu("menu.json"))'], ['store', '→ menu/fetch/pending']], st: 'loading', items: 0, err: null, ui: 'loading',
      say: 'Первым делом thunk сам отправил `pending`. Срез поставил status = "loading" — на экране «Загрузка…».', term: 'pending — ожидание' },
    { line: [2], ev: [['comp', 'dispatch(fetchMenu("menu.json"))'], ['store', '→ menu/fetch/pending'], ['net', 'GET /menu.json …']], st: 'loading', items: 0, err: null, ui: 'loading',
      say: 'Пока идёт запрос, приложение живое: можно кликать, React рисует. Редьюсер не ждёт — ждёт только thunk.', term: 'async — асинхронно' },
    { line: [4, 8, 9], ev: [['store', '→ menu/fetch/pending'], ['net', 'GET /menu.json · 200 OK'], ['store', '→ menu/fetch/fulfilled  payload: [3]']], st: 'ok', items: 3, err: null, ui: 'list',
      say: 'Ответ пришёл. То, что thunk вернул (return), стало `action.payload` в `fulfilled`. Срез сохранил товары.', term: 'fulfilled — выполнено' },
    { line: [3, 10, 11], ev: [['comp', 'dispatch(fetchMenu("seasonal.json"))'], ['store', '→ menu/fetch/pending'], ['net', 'GET /seasonal.json · 404'], ['store', '→ menu/fetch/rejected  error: HTTP 404']], st: 'error', items: 3, err: 'HTTP 404', ui: 'error',
      say: 'Файла нет — thunk бросил ошибку. Вместо fulfilled пришёл `rejected`, текст ошибки — в `action.error.message`.', term: 'rejected — отклонено' },
    { line: [13, 14], ev: [['comp', 'dispatch(…).unwrap()'], ['store', '→ menu/fetch/pending'], ['store', '→ menu/fetch/fulfilled'], ['comp', 'console: Обновлено: 3']], st: 'ok', items: 3, err: null, ui: 'list',
      say: '`unwrap()` отдаёт результат прямо в компонент: then — данные, catch — ошибка. Для сообщений «Сохранено», переходов, закрытия окна.', term: 'unwrap — достать результат' },
    { line: [12], ev: [['comp', 'dispatch(fetchMenu("menu.json"))'], ['comp', 'condition → false: ничего не отправлено']], st: 'ok', items: 3, err: null, ui: 'list',
      say: 'С `condition` thunk проверяет стор ДО запуска: уже загружено или уже грузится — не отправляет ни pending, ни запрос. Это кэш.', term: 'condition — условие запуска' },
  ];
  const LANE = { comp: 'компонент', store: 'стор', net: 'сеть' };

  window.LESSON = {
    track: 'react', n: 13, title: 'Асинхронность в Redux: createAsyncThunk', standard: 2,
    methods: ['createAsyncThunk', 'createSlice', 'createSelector', 'fetch', 'unwrap', 'rejectWithValue', 'dispatch', 'useEffect', 'useAppSelector', 'useAppDispatch'],
    materials: {
      joint: { title: 'Практика: меню с сервера на Redux', files: ['src/App.tsx', 'src/menuSlice.ts', 'src/store.ts', 'public/menu.json'] },
      solo: { title: 'Дополнительно: пользователи через thunk', files: ['src/App.tsx', 'src/usersSlice.ts', 'src/store.ts', 'public/users.json'] },
      homework: { title: 'Домашнее задание: загрузка через thunk', files: ['src/App.tsx', 'src/catalogSlice.ts', 'src/store.ts', 'public/categories.json'] },
    },
    platform: {
      homework: `«Загрузка через thunk»

Каталог, который загружает данные через Redux: категории и товары каждой категории — thunk-ами. Статус и ошибка для каждой категории (action.meta.arg), кэш через condition, своя ошибка через rejectWithValue, «Повторить», селекторы «сколько в кэше» и «идёт ли загрузка», сброс кэша.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm run dev — откройте адрес из терминала.
4. ТЗ — в src/App.tsx, срез — в src/catalogSlice.ts (заготовка есть).
5. Проверка типов: npm run check — 0 ошибок.

Что нужно сделать (10 шагов):
• thunk категорий и thunk товаров с аргументом;
• extraReducers по action.meta.arg: loading / ok / error;
• кэш через condition, «Повторить»;
• rejectWithValue — понятный текст ошибки;
• createSelector для кэша, индикатор загрузки, сброс кэша.

В конце App.tsx письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Загрузить данные в Redux через createAsyncThunk', 'thunk', 'Thunk делает запрос: return даёт payload, throw даёт rejected'],
        ['Показать загрузку и ошибку из среза', 'extra', '`pending`, `fulfilled`, `rejected` в extraReducers меняют status'],
        ['Передать в thunk аргумент и свою ошибку', 'args', '`fetchUser(7)` и `rejectWithValue("…")` для понятной ошибки'],
        ['Получить результат thunk в компоненте', 'unwrap', '`.unwrap()` даёт данные или ошибку, как обычный fetch'],
      ],
    },
    end: {
      next: 'React #14: свои хуки, Portals и Error Boundaries.',
    },

    // «Без кода» (шаблон движка scene): заказ на кухню, табло «Готовится», потом «Готово» или ошибка; thunk так же
    scene: { main: { steps: [{ art: 'board', label: 'Отдали на кухню', screen: true, title: 'ЗАКАЗ 12', rows: [['Готовится', '…']], say: 'Заказ ушёл на кухню. На табло сразу «Готовится»: гость видит, что его не забыли.' }, { art: 'board', label: 'Готово или нет', screen: true, title: 'ЗАКАЗ 12', rows: [['Готово', '✓']], say: 'Кухня ответила: готово или «нет молока». Табло показывает одно из двух, и гость знает, что делать.' }, { art: 'editor', label: 'Redux', ok: true, lines: ['dispatch(fetchMenu());', '// pending → fulfilled'], bad: [1, 0, 8], tip: 'запрос', say: 'createAsyncThunk так же: запрос отправляет три действия, pending в начале, потом fulfilled или rejected.' }], sum: 'Запрос в Redux это три действия: начали, получили или ошибка.', term: 'thunk — асинхронное действие' } },

    views: {
      // Жизнь thunk: компонент → pending → сеть → fulfilled / rejected
      thunk(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, T.length - 1)), t = T[i];
        const ev = t.ev.map(([lane, text], k) => '<div class="th-ev ' + lane + (k === t.ev.length - 1 ? ' last' : '') + '"><span>' + LANE[lane] + '</span><code>' + h.esc(text) + '</code></div>').join('');
        const ui = t.ui === 'loading' ? '<p class="th-load">Загрузка…</p>' : t.ui === 'error' ? '<p class="th-err">Ошибка: ' + h.esc(t.err) + '</p>' : t.ui === 'list' ? '<ul><li>Латте</li><li>Раф</li><li>Капучино</li></ul>' : '<p class="th-idle">—</p>';
        return '<div class="pair th-pair"><div class="pane left"><div class="pane-heading"><span>menuSlice.ts + Menu.tsx</span><span>ШАГ ' + (i + 1) + ' / ' + T.length + '</span></div>' + h.codeWindow(CODE, { active: t.line }) + h.stepButtons(i, T.length) + '</div>'
          + '<div class="pane right"><div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>'
          + '<div class="th-log"><span class="caps">что произошло</span>' + ev + '</div>'
          + '<div class="th-grid"><div class="th-state"><span class="caps">state.menu</span><div><em>status</em><code class="' + t.st + '">"' + t.st + '"</code></div><div><em>items</em><code>' + t.items + ' шт.</code></div><div><em>error</em><code>' + (t.err ? '"' + h.esc(t.err) + '"' : 'null') + '</code></div></div>'
          + '<div class="th-ui"><span class="caps">страница</span>' + ui + '</div></div></div></div>';
      },
    },

    slides: [
      { self: 'Тема урока: загрузка данных в Redux. Запрос через createAsyncThunk, загрузка и ошибка в срезе, аргумент и своя ошибка, результат в компоненте.\n\nНа обложке четыре умения: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1,
        notes: 'Прочитайте вслух четыре пункта. Связь с React #5: там загрузку делали в useEffect. Сегодня она живёт в сторе.' },
      { self: 'Разминка по уроку React #11: редьюсер чистый и синхронный. Ждать ответа сервера внутри него нельзя.\n\nСегодня запрос выносим в отдельную функцию: createAsyncThunk.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>редьюсер</em>', lead: 'Урок React #11: чистая функция.', minutes: 2,
        code: 'add(state, action) {\n  const data = await fetch("/menu.json");\n  state.items = data;\n}', question: 'Что не так?',
        choices: ['Всё правильно', 'Нет return', 'Редьюсер не может ждать (await)', 'Нужен dispatch'], correct: 2,
        explain: 'Редьюсер считает новое состояние сразу, без запросов и ожидания. Запрос делают снаружи, а редьюсер только записывает результат.',
        notes: 'Голосование.' },
      { self: 'Разминка по уроку React #5: у загрузки три состояния, у каждого свой экран.\n\nСегодня эти три состояния будут действиями Redux.', type: 'quiz',
        vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>загрузку</em>', lead: 'Урок React #5: три состояния.', minutes: 2,
        code: 'type Status = "___" | "___" | "___";', question: 'Какие три состояния у загрузки?',
        choices: ['loading, ok, error', 'start, end', 'true, false', 'fetch, then, catch'], correct: 0,
        explain: 'Идёт загрузка, данные пришли, случилась ошибка. Для каждого свой экран. В Redux это pending, fulfilled и rejected.', notes: 'Голосование.' },
      { self: 'Запрос в Redux похож на заказ на кухню: табло сразу показывает «Готовится», а потом «Готово» или что случилось.\n\ncreateAsyncThunk так же отправляет три действия: начали, получили или ошибка. Срез по ним меняет статус.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'createAsyncThunk: <em>запрос в три шага</em>',
        lead: 'Как заказ на кухню и табло.', minutes: 2, notes: 'Без кода. Спросите: «что если табло молчит, пока готовят?» Гость думает, что заказ потерялся.' },
      { self: 'createAsyncThunk делает запрос снаружи редьюсера. Первый аргумент это имя: из него получаются три типа действий, /pending, /fulfilled и /rejected.\n\nТо, что функция вернула (return), станет action.payload в fulfilled. Ошибка (throw) отправит rejected.\n\nЗапускают thunk как обычное действие: `dispatch(fetchMenu("menu.json"))`.',
        id: 'thunk', focus: [[2, 2], [6, 6], [5, 5]], type: 'theory', tag: 'тема 1 из 4', section: 'Thunk', title: 'Thunk: <em>запрос</em> для Redux',
        lead: 'Запрос снаружи редьюсера.', minutes: 3, file: 'menuSlice.ts',
        code: 'export const fetchMenu = createAsyncThunk(\n  "menu/fetch",   // префикс типов действий\n  async (file: string) => {   // аргумент из dispatch\n    const r = await fetch("/" + file);\n    if (!r.ok) throw new Error("HTTP " + r.status);\n    return (await r.json()) as Drink[];   // → payload\n  }\n);\n\ndispatch(fetchMenu("menu.json"));\n// → menu/fetch/pending\n// → menu/fetch/fulfilled   (или rejected)',
        items: [['Имя', '"menu/fetch" даёт /pending, /fulfilled, /rejected.', 'action types — типы действий'], ['return', 'Результат становится action.payload в fulfilled.', 'payload — данные действия'], ['throw', 'Ошибка отправляет rejected, текст в action.error.message.', 'error — ошибка']],
        notes: 'Связь с React #5: проверка r.ok та же, 404 для fetch не ошибка.' },
      { self: 'Проверьте себя: внутри thunk сработал throw. Какое действие уйдёт в стор?', type: 'quiz', vote: true, tag: 'проверка', section: 'Thunk',
        title: 'Сработал <em>throw</em>', lead: 'Сервер ответил 500.', minutes: 2, question: 'Какое действие уйдёт после throw в thunk "menu/fetch"?',
        choices: ['menu/fetch/rejected', 'menu/fetch/fulfilled', 'menu/fetch/error', 'Никакое'], correct: 0,
        explain: 'Ошибка внутри thunk превращается в действие /rejected. Перед ним уже ушло /pending.', notes: 'Голосование.' },
      { self: 'Пройдите по шагам жизнь одного запроса: компонент отправил thunk, ушло pending, пришёл ответ, ушло fulfilled или rejected. Смотрите, что в это время видит человек.', type: 'thunk', tag: 'жизнь', section: 'createAsyncThunk', title: 'Жизнь <em>одного запроса</em>', lead: 'Нажимайте «Следующий шаг»: кто что отправляет и что видит пользователь.', minutes: 3, steps: T.length, notes: 'Сравните со схемой React #5: те же три состояния, но в сторе — их видят все компоненты.' },
      { self: 'Проверьте себя до объяснения: thunk создан отдельно от среза. Где срез меню ловит действие fetchMenu.fulfilled?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Статус', title: 'Где <em>ловить</em>?', lead: 'Thunk создан отдельно от среза.', minutes: 2,
        question: 'Где срез ловит fetchMenu.fulfilled?', choices: ['В extraReducers', 'В reducers', 'В компоненте', 'В middleware'], correct: 0,
        explain: 'reducers создают свои действия, а чужие, в том числе от thunk, ловят в extraReducers, как в React #11.', notes: 'Голосование до объяснения.' },
      { self: 'Срез хранит items, status и error. На каждое из трёх действий thunk свой случай в extraReducers.\n\npending: status "loading". fulfilled: записали items, status "ok". rejected: status "error" и текст ошибки.\n\naction.payload уже нужного типа: TypeScript знает его из thunk.',
        id: 'extra', focus: [[2, 5], [10, 13], [6, 9]], type: 'theory', tag: 'тема 2 из 4', section: 'Статус', title: 'Три <em>состояния</em> в срезе',
        lead: 'pending, fulfilled, rejected.', minutes: 3, file: 'menuSlice.ts',
        code: '// menuSlice: { items, status: "idle", error: null }\nextraReducers: (builder) => {\n  builder.addCase(fetchMenu.pending, (state) => {\n    state.status = "loading";\n  });\n  builder.addCase(fetchMenu.fulfilled, (state, action) => {\n    state.items = action.payload;\n    state.status = "ok";\n  });\n  builder.addCase(fetchMenu.rejected, (state, action) => {\n    state.status = "error";\n    state.error = action.error.message ?? "Ошибка";\n  });\n},',
        items: [['extraReducers', 'Для действий, созданных не этим срезом: здесь thunk.', 'builder — сборщик случаев'], ['rejected', 'status "error" и текст ошибки для экрана.', 'error — ошибка'], ['payload с типом', 'action.payload уже Drink[]: тип из thunk.', 'inference — вывод типа']],
        notes: 'status лучше сделать union из TS #3: "idle" | "loading" | "ok" | "error".' },
      { self: 'Попробуйте сами: пока идёт запрос, статус «загрузка».', type: 'try', tag: 'пропуски', section: 'Статус', title: 'Покажите <em>загрузку</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// запрос пользователей fetchUsers:\n//   начался: status "loading"\n//   в extraReducers среза users']], file: 'usersSlice.ts',
        task: 'Что вписать вместо каждого ___?', how: 'builder.addCase(fetchUsers.___, (state) => {\n  state.status = "___";\n});',
        answer: 'builder.addCase(fetchUsers.pending, (state) => {\n  state.status = "loading";\n});',
        lines: [['fetchUsers.pending', 'действие «запрос начался».'], ['"loading"', 'на экране «Загрузка…», кнопка выключена.']],
        notes: 'Доп. вопрос: «а что в fulfilled?» Записать payload и status "ok".' },
      { self: 'Проверьте себя до объяснения: сервер ответил 404 на пользователя 7. Хотим в ошибке понятный текст «Нет пользователя». Как?', type: 'quiz',
        vote: true, tag: 'как думаете', section: 'Аргументы', title: 'Своя <em>ошибка</em>', lead: 'Сервер ответил 404.', minutes: 2,
        question: 'Как отдать из thunk свой текст ошибки?',
        choices: ['return rejectWithValue("Нет пользователя")', 'return null', 'console.log("Нет пользователя")', 'alert("Нет пользователя")'], correct: 0,
        explain: 'rejectWithValue отправит rejected, а текст положит в action.payload. Так ошибка понятна человеку, а не только программисту.',
        notes: 'Голосование до объяснения.' },
      { self: 'В угловых скобках у createAsyncThunk три типа: что вернёт, какой аргумент, тип своей ошибки. Аргумент приходит из dispatch: `fetchUser(7)`.\n\nrejectWithValue отдаёт свою понятную ошибку: она окажется в action.payload у rejected.\n\nВ редьюсере аргумент виден в action.meta.arg: так хранят статус по каждому id.',
        id: 'args', focus: [[1, 3], [7, 7], [12, 13]], type: 'theory', tag: 'тема 3 из 4', section: 'Аргументы', title: 'Аргумент и <em>своя ошибка</em>',
        lead: 'Типы, rejectWithValue, meta.arg.', minutes: 3, file: 'usersSlice.ts',
        code: 'export const fetchUser = createAsyncThunk<\n  UserDetails, number, { rejectValue: string }\n>(\n  "users/fetchOne",\n  async (id, { rejectWithValue }) => {\n    const r = await fetch("/users/" + id + ".json");\n    if (!r.ok) return rejectWithValue("Нет пользователя");\n    return (await r.json()) as UserDetails;\n  }\n);\n\ndispatch(fetchUser(7));   // id = 7\n// в срезе: action.meta.arg это тот самый id',
        items: [['Три типа', 'Что вернёт, аргумент, тип своей ошибки.', 'generics — дженерики, TS #4'], ['rejectWithValue', 'Своя понятная ошибка в action.payload.', 'reject value — своя ошибка'], ['meta.arg', 'Аргумент виден в редьюсере: статус по каждому id.', 'action meta — данные действия']],
        notes: 'condition: функция, которая вернёт false, и thunk не запустится: так не грузят то, что уже есть. Это в самостоятельной практике.' },
      { self: 'Проверьте себя: thunk вернул rejectWithValue("Нет пользователя"). Где этот текст в редьюсере rejected?', type: 'quiz', vote: true,
        tag: 'проверка', section: 'Аргументы', title: 'Где <em>текст</em>?', lead: 'rejectWithValue в rejected.', minutes: 2,
        question: 'Где текст от rejectWithValue?', choices: ['action.payload', 'action.error.message', 'action.meta.arg', 'state.error'], correct: 0,
        explain: 'Своя ошибка лежит в payload. В error.message попадает текст обычного throw, а в meta.arg аргумент.', notes: 'Голосование.' },
      { self: 'Проверьте себя до объяснения: кнопка «Обновить» отправила thunk. Как в компоненте узнать, получилось ли?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Компонент', title: 'Получилось <em>ли</em>?', lead: 'Кнопка «Обновить».', minutes: 2,
        question: 'Как в компоненте узнать результат thunk?',
        choices: ['.unwrap(): данные или ошибка', 'Прочитать стор сразу после dispatch', 'Подождать секунду', 'Никак'], correct: 0,
        explain: 'dispatch(thunk) возвращает Promise. unwrap превращает его в данные или ошибку, как обычный fetch с await.',
        notes: 'Голосование до объяснения.' },
      { self: 'dispatch(thunk) возвращает Promise. `.unwrap()` даёт данные или бросает ошибку: try и catch, как с обычным fetch.\n\nЗагрузка при показе: thunk в useEffect с [dispatch]. dispatch не меняется, и эффект сработает один раз.\n\nПока грузим, кнопку выключают: так не будет двойного клика.',
        id: 'unwrap', focus: [[3, 8], [11, 13], [14, 14]], type: 'theory', tag: 'тема 4 из 4', section: 'Компонент', title: 'Результат <em>в компоненте</em>',
        lead: 'unwrap, загрузка при показе, кнопка.', minutes: 3, file: 'Menu.tsx',
        code: 'async function refresh() {\n  try {\n    const action = fetchMenu("menu.json");\n    const items = await dispatch(action).unwrap();\n    alert("Обновлено: " + items.length);\n  } catch {\n    alert("Не вышло");\n  }\n}\n\nuseEffect(() => {\n  dispatch(fetchMenu("menu.json"));   // при показе\n}, [dispatch]);\n<button disabled={status === "loading"}>Обновить</button>',
        items: [['unwrap', 'Данные или ошибка, как обычный fetch с await.', 'unwrap — развернуть'], ['[dispatch]', 'dispatch не меняется: эффект сработает один раз.', 'stable — постоянный'], ['disabled', 'Пока грузим, кнопка выключена.', 'double click — двойной клик']],
        notes: 'Покажите: выключите сеть в DevTools, нажмите «Обновить», сработал catch.' },
      { self: 'Попробуйте сами: кнопка «Обновить» сообщает, сколько пользователей пришло.', type: 'try', tag: 'пропуски', section: 'Компонент',
        title: 'Получите <em>результат</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// кнопка «Обновить»:\n//   отправить fetchUsers()\n//   дождаться данных\n//   ошибка: «Не вышло»']], file: 'Users.tsx',
        task: 'Что вписать вместо каждого ___?',
        how: 'async function refresh() {\n  try {\n    const users = await dispatch(fetchUsers()).___();\n    alert("Пришло: " + users.length);\n  } ___ {\n    alert("Не вышло");\n  }\n}',
        answer: 'async function refresh() {\n  try {\n    const users = await dispatch(fetchUsers()).unwrap();\n    alert("Пришло: " + users.length);\n  } catch {\n    alert("Не вышло");\n  }\n}',
        lines: [['.unwrap()', 'данные или ошибка из thunk.'], ['catch', 'сюда попадёт rejected.']],
        notes: 'Доп. вопрос: «а без unwrap?» Придёт действие, а не данные, и catch не сработает.' },
      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Смотрим действия в DevTools.', minutes: 3,
        notes: 'Каждый раз спрашивайте: «какие три действия ушли? какое последнее?»' },
      { type: 'type', tag: 'на время', section: 'Практика', title: 'Печатаем <em>код</em>', lead: 'Код из тем урока: наберите его сами и сравните с прошлым разом.', minutes: 5, self: "Нажмите на код и печатайте прямо по нему, пока идёт время. Ещё не набранное — бледное, набранное верно — ярким цветом, ошибка — красным. Раскладка — английская. Отступы в начале строк можно не ставить. Результат — знаков в минуту: в следующий раз сравните с собой.", notes: 'Выберите время на код (− и +) и нажмите «Старт» — у всех пойдёт время; самим печатать не нужно. Под кодом видно, кто сколько набрал. «Закончить» — остановить раньше, «Следующий код» — дальше. Цель — привычка печатать код быстро, а не соревнование: результат каждый видит только свой.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm run dev. В конце npm run check: 0 ошибок.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>меню с сервера</em>',
        lead: 'Thunk, три состояния, ошибка, «Повторить», unwrap.', minutes: 35, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока. Дальше самостоятельная работа и домашнее задание.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное. Потом тест урока.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: пользователи. Два thunk-а, своя ошибка через rejectWithValue и condition, чтобы не грузить уже загруженное.\n\nПосле каждого шага смотрите действия в Redux DevTools. В конце npm run check: 0 ошибок.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>пользователи</em>',
        lead: 'Два thunk-а, rejectWithValue, condition.', minutes: 15, notes: 'Для тех, кто сделал практику урока раньше. Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'await в редьюсере', problem: 'Хотели загрузить меню в редьюсере через await, а ничего не работает.', ask: 'Где место для ожидания?', bad: 'reducers: {\n  async load(state) {\n    state.items = await fetch(…);\n  },\n}', good: 'export const load = createAsyncThunk(…);\nextraReducers: (b) => b.addCase(load.fulfilled, …)', why: 'Редьюсер синхронный. Ожидание — в thunk.' },
      { title: '404 — «успех»', problem: 'Файла нет — а thunk падает на разборе ответа.', ask: 'Что fetch делает на 404?', bad: 'async () => {\n  const r = await fetch("/x.json");\n  return r.json();   // упадёт на HTML\n}', good: 'if (!r.ok) throw new Error("HTTP " + r.status);\nreturn r.json();', why: 'fetch не бросает ошибку на 404 — проверяйте r.ok (React #5).' },
      { title: 'Обработчик в reducers', problem: 'Обработали fetchMenu.fulfilled в reducers, а он не вызывается.', ask: 'Куда пишут чужие действия?', bad: 'reducers: {\n  [fetchMenu.fulfilled.type]: …   // не так\n}', good: 'extraReducers: (builder) => {\n  builder.addCase(fetchMenu.fulfilled, …);\n}', why: 'Чужие действия (и thunk-а тоже) — только в extraReducers.' },
      { title: 'Грузит дважды', problem: 'Меню уже загружено, а при каждом клике снова уходит запрос.', ask: 'Как проверить стор до запроса?', bad: 'onClick={() => dispatch(fetchProducts(cat))}\n// уже загружено — снова запрос', good: '{ condition: (cat, { getState }) =>\n    (getState() as RootState).catalog.status[cat] !== "ok" }', why: 'condition проверяет стор до запуска — кэш.' },
      { title: 'error — пусто', problem: 'Хотели текст «Нет данных», а в error.message — «Rejected».', ask: 'Куда приходит значение из rejectWithValue?', bad: 'return rejectWithValue("Нет данных");\n// в срезе: action.error.message → "Rejected"', good: 'state.error = action.payload ?? "Ошибка";', why: 'Своя ошибка из rejectWithValue приходит в payload, а не в error.' },
      { title: 'Цикл запросов', problem: 'Хотели загрузить меню один раз, а запросы идут без конца.', ask: 'Чего не хватает у useEffect?', bad: 'useEffect(() => {\n  dispatch(fetchMenu("menu.json"));\n});   // без массива', good: 'useEffect(() => {\n  dispatch(fetchMenu("menu.json"));\n}, [dispatch]);', why: 'Без массива — после каждого рендера, а каждый ответ даёт рендер.' },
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
      ['Выполнено', 'fulfilled', '«фулфилд»', 'payload — данные'],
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
      ['Thunk', 'async', ['`createAsyncThunk("x/fetch", async (arg) => …)`.', 'return → fulfilled.payload.', 'throw → rejected.error.message.']],
      ['Срез', 'extraReducers', ['`builder.addCase(x.pending, …)`.', 'fulfilled — данные, rejected — ошибка.', 'Status: idle · loading · ok · error.']],
      ['Компонент', 'UI', ['`useEffect(() => { dispatch(x()) }, [dispatch])`.', 'Показ по status.', 'Кнопки disabled при loading.']],
      ['Ошибки', 'errors', ['`if (!r.ok) throw …`.', '`rejectWithValue("текст")` → payload.', '«Повторить» — dispatch снова.']],
      ['Аргумент', 'arg', ['`fetchUser(id)`.', '`action.meta.arg` в редьюсере.', 'Статус по каждому id.']],
      ['Продвинутое', 'more', ['`condition` — кэш, без дублей.', '`.unwrap()` — результат в компонент.', 'Generic: <Результат, Аргумент, {…}>.']],
    ],
    exceptions: [
      'Редьюсер не может await — запросы только в thunk.',
      'fetch не бросает ошибку на 404 — проверяйте r.ok.',
      'Действия thunk-а — в extraReducers, не в reducers.',
      'rejectWithValue кладёт текст в payload, а не в error.',
      'condition: false — ни pending, ни запроса.',
      'unwrap на отменённом condition попадёт в catch.',
      'useEffect без массива — бесконечные запросы.',
      'idle ≠ ok с пустым списком — нужен отдельный статус.',
      'Поиск по загруженному — useState, не новый thunk.',
      'Vite с appType "mpa" — честный 404 для отсутствующих файлов.',
    ],
  };
})();
