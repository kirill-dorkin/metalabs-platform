/* React #13. Асинхронность в Redux: createAsyncThunk */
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
    track: 'react', n: 13, title: 'Асинхронность в Redux: createAsyncThunk',
    methods: ['createAsyncThunk', 'createSlice', 'createSelector', 'fetch', 'unwrap', 'rejectWithValue', 'dispatch', 'useEffect', 'useAppSelector', 'useAppDispatch'],
    materials: {
      joint: { title: 'Вместе: меню с сервера на Redux', files: ['src/App.tsx', 'src/menuSlice.ts', 'src/store.ts', 'public/menu.json'] },
      solo: { title: 'Самостоятельно: пользователи через thunk', files: ['src/App.tsx', 'src/usersSlice.ts', 'src/store.ts', 'public/users.json'] },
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
      h1: 'Запросы<br><span>в Redux</span>',
      sub: 'Редьюсер не умеет ждать. Запросы делает thunk, а срез получает три действия: pending, fulfilled или rejected.',
      pills: ['createAsyncThunk', 'pending', 'fulfilled', 'rejected', 'unwrap', 'condition'],
      console: [['→ menu/fetch/pending', 'loading', 'string'], ['→ …/fulfilled', 'payload [3]', 'element'], ['→ …/rejected', 'HTTP 404', 'error'], ['condition', 'false', 'boolean']],
      input: 'dispatch(fetchMenu("menu.json"))',
      caption: 'thunk',
    },
    end: {
      h1: 'Thunk ждёт,<br><em>срез считает.</em>',
      p: 'createAsyncThunk делает запрос и сам отправляет pending, fulfilled или rejected. Срез обрабатывает их в extraReducers и хранит статус. unwrap отдаёт результат компоненту, condition не даёт грузить лишний раз.',
      tags: ['createAsyncThunk("x/fetch", async () => …)', 'builder.addCase(x.pending, …)', 'action.meta.arg', 'rejectWithValue(…)', '.unwrap()'],
      next: 'свои хуки, порталы и Error Boundaries — переиспользуем логику и ловим ошибки.',
    },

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

    guess: {
      main: {
        prompt: 'что будет?', cols: 4,
        items: [['fetch внутри reducers', '✗ редьюсер не ждёт', 'error'], ['return из thunk', 'станет payload в fulfilled', 'element'], ['throw в thunk', 'rejected, error.message', 'error'], ['rejectWithValue("…")', 'rejected, текст в payload', 'string'],
          ['condition вернул false', 'ни одного действия', 'boolean'], ['unwrap() при ошибке', 'попадём в catch', 'error'], ['action.meta.arg', 'аргумент thunk-а', 'element'], ['dispatch(thunk) в рендере', '✗ запросы без конца', 'error']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 1, notes: 'React #13. В React #5 грузили данные в useEffect + useState. Сегодня — то же, но данные и статусы в сторе. План: 5 — разминка, 30 — теория и схема, 35 — вместе, 15 — сами, 5 — итог.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>редьюсер</em>', lead: 'React #11.', minutes: 2,
        code: 'add(state, action) {\n  const data = await fetch("/menu.json");\n  state.items = data;\n}', question: 'Что не так?', choices: ['всё правильно', 'нет return', 'редьюсер не может ждать (await)', 'нужен dispatch'], correct: 2,
        explain: 'Редьюсер — чистая и синхронная функция. Запрос делают ДО него — в thunk, а редьюсер получает уже готовые данные.', notes: 'Это главная мысль урока: thunk ждёт, редьюсер считает.' },
      { type: 'theory', tag: 'thunk', section: 'createAsyncThunk', title: 'Thunk — <em>запрос</em> для Redux', lead: 'Функция, которую можно dispatch-ить. Внутри — await, fetch, что угодно.', minutes: 5,
        code: 'export const fetchMenu = createAsyncThunk(\n  "menu/fetch",                       // префикс типов действий\n  async (file: string) => {           // аргумент из dispatch\n    const r = await fetch("/" + file);\n    if (!r.ok) throw new Error("HTTP " + r.status);\n    return (await r.json()) as Drink[]; // → payload\n  }\n);\n\ndispatch(fetchMenu("menu.json"));\n// → menu/fetch/pending\n// → menu/fetch/fulfilled   (или rejected)',
        items: [['Тип', '"menu/fetch" → /pending, /fulfilled, /rejected.', 'action types'], ['return', 'Результат → action.payload в fulfilled.', 'payload'], ['throw', 'Ошибка → rejected, текст в action.error.message.', 'error']],
        notes: 'Покажите логгер: три строчки на один dispatch — и это всё сделал Toolkit.' },
      { type: 'thunk', tag: 'жизнь', section: 'createAsyncThunk', title: 'Жизнь <em>одного запроса</em>', lead: 'Нажимайте «Следующий шаг»: кто что отправляет и что видит пользователь.', minutes: 6, steps: T.length, notes: 'Сравните со схемой React #5: те же три состояния, но в сторе — их видят все компоненты.' },
      { type: 'theory', tag: 'extraReducers', section: 'Срез', title: 'Три <em>состояния</em> в срезе', lead: 'Срез не делает запросов — он реагирует на действия thunk-а.', minutes: 5,
        code: 'const menuSlice = createSlice({\n  name: "menu",\n  initialState,                 // { items, status: "idle", error: null }\n  reducers: {},\n  extraReducers: (builder) => {\n    builder\n      .addCase(fetchMenu.pending, (state) => { state.status = "loading"; })\n      .addCase(fetchMenu.fulfilled, (state, action) => {\n        state.items = action.payload;\n        state.status = "ok";\n      })\n      .addCase(fetchMenu.rejected, (state, action) => {\n        state.status = "error";\n        state.error = action.error.message ?? "Ошибка";\n      });\n  },\n});',
        items: [['extraReducers', 'Для действий, созданных НЕ этим срезом.', 'builder'], ['Status', 'Union из TS #3 — опечатка не пройдёт.', 'status flag'], ['Типы', 'payload уже Drink[] — TypeScript знает из thunk.', 'inference']],
        notes: 'Спросите: «зачем idle?» — чтобы отличить «ещё не начинали» от «загрузили пустое».' },
      { type: 'theory', tag: 'аргументы', section: 'Продвинутое', title: 'Аргумент, <em>своя ошибка</em>, кэш', lead: 'Три инструмента, которые нужны почти в каждом проекте.', minutes: 5,
        code: 'export const fetchUser = createAsyncThunk<\n  UserDetails, number, { rejectValue: string }\n>(\n  "users/fetchOne",\n  async (id, { rejectWithValue }) => {\n    const r = await fetch("/users/" + id + ".json");\n    if (!r.ok) return rejectWithValue("Нет пользователя " + id);\n    return (await r.json()) as UserDetails;\n  },\n  { condition: (id, { getState }) =>\n      (getState() as RootState).users.current?.id !== id }\n);\n\n// в срезе: action.meta.arg — тот самый id',
        items: [['rejectWithValue', 'Своя понятная ошибка → action.payload.', 'reject value'], ['condition', 'false — thunk не запустится совсем.', 'cache / dedupe'], ['meta.arg', 'Аргумент в редьюсере — статус по каждому id.', 'action meta']],
        notes: 'Generic-и createAsyncThunk — TS #4 в деле: <Результат, Аргумент, Настройки>.' },
      { type: 'theory', tag: 'unwrap', section: 'Продвинутое', title: 'Результат <em>в компоненте</em>', lead: 'Иногда компоненту нужен ответ сразу: показать сообщение, перейти, закрыть окно.', minutes: 3,
        code: 'function refresh() {\n  dispatch(fetchMenu("menu.json"))\n    .unwrap()\n    .then((items) => console.log("Обновлено: " + items.length))\n    .catch((e: Error) => console.log("Не вышло: " + e.message));\n}\n\n// загрузка при показе\nuseEffect(() => {\n  dispatch(fetchMenu("menu.json"));\n}, [dispatch]);\n\n// кнопка не жмётся, пока грузим\n<button disabled={status === "loading"}>Обновить</button>',
        items: [['unwrap', 'Promise с данными или ошибкой — как обычный fetch.', 'unwrap'], ['[dispatch]', 'dispatch не меняется — эффект один раз.', 'stable'], ['disabled', 'Простая защита от двойного клика в интерфейсе.', 'UX']],
        notes: 'unwrap + condition: если condition отменил thunk, unwrap попадёт в catch — учитывайте.' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Что <em>будет</em>?', lead: 'Ученик отвечает — кликните по карточке.', minutes: 4, notes: 'Главные: return → payload, throw → rejected, condition → тишина.' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Ошибки с асинхронностью в Redux.', minutes: 4, notes: 'Логгер и DevTools — лучшие помощники: видно, какие действия ушли.' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>меню с сервера</em>', lead: 'Thunk, три состояния, ошибка, «Повторить», unwrap.', minutes: 35, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>пользователи</em>', lead: 'Два thunk-а, rejectWithValue, condition.', minutes: 15, notes: 'Спрашивайте: «какие действия сейчас уйдут?» — и проверяйте по логгеру.' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: загрузка через thunk.' },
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
