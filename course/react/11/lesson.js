/* React #11. Redux Toolkit: архитектура */
(() => {
  const CODE = 'const cartSlice = createSlice({\n  name: "cart",\n  initialState: { items: [] as CartItem[] },\n  reducers: {\n    add(state, action: PayloadAction<Drink>) {\n      const item = state.items.find((i) => i.id === action.payload.id);\n      if (item) item.qty += 1;\n      else state.items.push({ ...action.payload, qty: 1 });\n    },\n  },\n});\nconst store = configureStore({ reducer: { cart: cartSlice.reducer } });\nstore.subscribe(() => render(selectCount(store.getState())));\nstore.dispatch(add(latte));   // { type: "cart/add", payload: latte }\nstore.dispatch(add(latte));\nstore.dispatch({ type: "cart/oops" });';
  // st: активный этап (ui, dispatch, reducer, store)
  const D = [
    { st: 'store', line: [12], action: null, prev: null, next: '{ cart: { items: [] } }', ui: 0,
      say: 'Стор — ОДИН объект состояния на всё приложение. Срезы (cart, user…) — его части. Менять напрямую нельзя.', term: 'store — хранилище' },
    { st: 'dispatch', line: [14], action: '{ type: "cart/add",\n  payload: { id: 1, title: "Латте" } }', prev: null, next: '{ cart: { items: [] } }', ui: 0,
      say: 'Компонент не меняет стор — он ОТПРАВЛЯЕТ действие. `add(latte)` просто создаёт объект { type, payload }.', term: 'action · dispatch' },
    { st: 'reducer', line: [5, 6, 8], action: '{ type: "cart/add", … }', prev: '{ items: [] }', next: '…считаем…', ui: 0,
      say: 'Стор вызывает редьюсер: (старое состояние, действие) → новое. Чистая функция: без fetch, без случайностей.', term: 'reducer — редьюсер' },
    { st: 'store', line: [8], action: '{ type: "cart/add", … }', prev: '{ items: [] }', next: '{ items: [Латте × 1] }', ui: 0,
      say: 'Пишем как будто «мутируем» (push), а Immer внутри Redux Toolkit сделал новую копию. Старое состояние не тронуто.', term: 'immutable update · Immer' },
    { st: 'ui', line: [13], action: null, prev: '{ items: [] }', next: '{ items: [Латте × 1] }', ui: 1,
      say: 'Подписчики узнали об изменении. Селектор `selectCount` прочитал 1 — интерфейс обновился. В React это сделает useSelector.', term: 'subscribe · selector' },
    { st: 'store', line: [7, 15], action: '{ type: "cart/add", … }', prev: '{ items: [Латте × 1] }', next: '{ items: [Латте × 2] }', ui: 2,
      say: 'Тот же круг за миллисекунды: действие → редьюсер → новое состояние → подписчики. Латте уже есть — qty + 1.', term: 'one-way data flow' },
    { st: 'reducer', line: [16], action: '{ type: "cart/oops" }', prev: '{ items: [Латте × 2] }', next: 'то же самое (===)', ui: 2, same: true,
      say: 'Неизвестное действие: ни один редьюсер не узнал type — состояние вернулось тем же объектом. Ничего не перерисуется.', term: 'unknown action' },
  ];
  const ST = [['ui', 'Интерфейс'], ['dispatch', 'dispatch'], ['reducer', 'reducer'], ['store', 'store']];

  window.LESSON = {
    track: 'react', n: 11, title: 'Redux Toolkit: архитектура',
    methods: ['createSlice', 'configureStore', 'dispatch', 'getState', 'subscribe', 'isAction', 'reduce', 'filter', 'find'],
    materials: {
      joint: { title: 'Вместе: стор кофейни', files: ['src/main.ts', 'package.json'] },
      solo: { title: 'Самостоятельно: стор задач', files: ['src/main.ts', 'package.json'] },
      homework: { title: 'Домашнее задание: стор магазина', files: ['src/main.ts', 'package.json'] },
    },
    platform: {
      homework: `«Стор магазина»

Архитектура данных магазина на Redux Toolkit — пока без React, в терминале: срезы товаров, корзины и пользователя, корзина хранит только id, селекторы считают строки и итог, выход очищает корзину (extraReducers), свой middleware-логгер печатает все действия.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm start — вывод в терминале.
4. ТЗ — в src/main.ts. Срезы и стор — в отдельных файлах (названия в ТЗ).
5. Проверка типов: npm run check — 0 ошибок.

Что нужно сделать (10 шагов):
• три среза createSlice и стор configureStore;
• типы RootState и AppDispatch;
• extraReducers: выход → корзина пуста;
• селекторы строк, итога и количества;
• middleware-логгер и сценарий покупки.

В конце main.ts письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Одно хранилище<br><span>для всего</span>',
      sub: 'Состояние приложения — в одном сторе. Менять его можно только действиями, а считают новое состояние редьюсеры.',
      pills: ['store', 'action', 'reducer', 'createSlice', 'dispatch', 'selector'],
      console: [['add(latte).type', '"cart/add"', 'string'], ['getState().cart', '{ items: […] }', 'element'], ['selectCount(s)', '2', 'number'], ['state === prev', 'true', 'boolean']],
      input: 'store.dispatch(add(latte));',
      caption: 'redux',
    },
    end: {
      h1: 'Действие → редьюсер →<br><em>новое состояние.</em>',
      p: 'Один стор на приложение. Состояние меняется только через dispatch(action). Редьюсер — чистая функция, Immer делает копии за нас. Селекторы читают, подписчики узнают об изменениях.',
      tags: ['createSlice({ name, initialState, reducers })', 'configureStore({ reducer })', 'dispatch(add(x))', 'selectX(state)', 'extraReducers', 'middleware'],
      next: 'Redux в компонентах — Provider, useSelector и useDispatch.',
    },

    views: {
      // Круг Redux: интерфейс → dispatch → reducer → store → интерфейс
      redux(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, D.length - 1)), t = D[i];
        const flow = ST.map(([k, label], n) => '<div class="rx-st' + (t.st === k ? ' on' : '') + '"><span>' + (n + 1) + '</span><b>' + label + '</b></div>' + (n < ST.length - 1 ? '<i class="rx-arr">→</i>' : '')).join('');
        return '<div class="pair rx-pair"><div class="pane left"><div class="pane-heading"><span>cartSlice.ts + store.ts</span><span>ШАГ ' + (i + 1) + ' / ' + D.length + '</span></div>' + h.codeWindow(CODE, { active: t.line }) + h.stepButtons(i, D.length) + '</div>'
          + '<div class="pane right"><div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>'
          + '<div class="rx-flow">' + flow + '<i class="rx-back">↺ подписчики</i></div>'
          + '<div class="rx-grid"><div class="rx-card act' + (t.action ? ' on' : '') + '"><span class="caps">action</span><pre>' + h.esc(t.action || '—') + '</pre></div>'
          + '<div class="rx-card state"><span class="caps">состояние</span>' + (t.prev ? '<div class="rx-prev"><em>было</em><code>' + h.esc(t.prev) + '</code></div>' : '') + '<div class="rx-next' + (t.same ? ' same' : '') + '"><em>стало</em><code>' + h.esc(t.next) + '</code></div></div></div>'
          + '<div class="rx-ui"><span class="caps">интерфейс</span><b class="' + (t.st === 'ui' ? 'flash' : '') + '">🛒 ' + t.ui + '</b><span class="rx-sel">selectCount(state) → ' + t.ui + '</span></div></div></div>';
      },
    },

    guess: {
      main: {
        prompt: 'что будет?', cols: 4,
        items: [['state.cart.items.push(x) в компоненте', '✗ менять стор напрямую нельзя', 'error'], ['add(latte) без dispatch', 'просто объект — стор не изменится', 'element'], ['push внутри createSlice', '✓ Immer сделает копию', 'boolean'], ['fetch внутри редьюсера', '✗ редьюсер — чистая функция', 'error'],
          ['dispatch неизвестного type', 'состояние то же', 'boolean'], ['getState() после dispatch', 'уже новое состояние', 'element'], ['два среза с одним name', '✗ type перепутаются', 'error'], ['unsubscribe()', 'подписчик больше не вызывается', 'boolean']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 1, notes: 'React #11. Контекст хорош для темы и пользователя. Когда данных много и их меняют из разных мест — нужен порядок: Redux. Сегодня — только архитектура, в терминале. Через урок подключим к React.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>reduce</em>', lead: 'JS #12 — откуда название «редьюсер».', minutes: 2,
        code: 'const actions = [1, 2, 3];\nconst total = actions.reduce(\n  (state, action) => state + action,\n  0\n);\nconsole.log(total);', question: 'Что выведется?', choices: ['0', '3', '6', '[1, 2, 3]'], correct: 2,
        explain: 'reduce: (накопленное, очередное) → новое накопленное. Редьюсер в Redux — то же самое: (состояние, действие) → новое состояние.', notes: 'Запишите на доске: (state, action) => newState. Это вся идея.' },
      { type: 'theory', tag: 'зачем', section: 'Зачем Redux', title: 'Один стор, <em>три правила</em>', lead: 'Когда данных много и их меняют из разных мест.', minutes: 4,
        code: '// 1. Одна правда: всё состояние — один объект\nstore.getState();\n// { cart: {…}, user: {…}, products: […] }\n\n// 2. Только для чтения: менять — через действия\nstore.dispatch({ type: "cart/add", payload: latte });\n\n// 3. Чистые функции: редьюсер считает новое состояние\nfunction cartReducer(state, action) {\n  // никаких fetch, Math.random, Date.now\n  return newState;\n}',
        items: [['Одна правда', 'Нет копий данных в разных компонентах.', 'single source of truth'], ['Через действия', 'Каждое изменение — объект с type. Видно, кто и что поменял.', 'actions'], ['Чистые редьюсеры', 'Те же входы → тот же результат. Легко тестировать.', 'pure functions']],
        notes: 'Context vs Redux: контекст — доставка данных, Redux — правила изменения + DevTools.' },
      { type: 'redux', tag: 'круг', section: 'Как работает', title: 'Круг <em>Redux</em>', lead: 'Нажимайте «Следующий шаг»: путь одного действия.', minutes: 6, steps: D.length, notes: 'Главное: компонент только отправляет действие. Считает — редьюсер. Узнают — подписчики.' },
      { type: 'theory', tag: 'createSlice', section: 'Redux Toolkit', title: 'Срез — <em>createSlice</em>', lead: 'Состояние, редьюсеры и действия одной части приложения — в одном месте.', minutes: 5,
        code: 'const cartSlice = createSlice({\n  name: "cart",                       // префикс type\n  initialState,\n  reducers: {\n    add(state, action: PayloadAction<Drink>) {\n      state.items.push({ ...action.payload, qty: 1 });\n    },\n    remove(state, action: PayloadAction<number>) {\n      state.items = state.items.filter((i) => i.id !== action.payload);\n    },\n  },\n});\n// add(x) → { type: "cart/add", payload: x }\nexport const { add, remove } = cartSlice.actions;\nexport default cartSlice.reducer;',
        items: [['name', 'Префикс: cart/add, cart/remove.', 'slice name'], ['reducers', 'Каждый — и редьюсер, и генератор действия.', 'action creator'], ['Immer', '«Мутируйте» state внутри — получится копия.', 'immutable update']],
        notes: 'Покажите старый Redux без Toolkit: switch по type и спреды. Toolkit делает то же короче.' },
      { type: 'theory', tag: 'стор', section: 'Redux Toolkit', title: 'Стор и <em>селекторы</em>', lead: 'Собрать срезы вместе и читать данные правильно.', minutes: 4,
        code: 'export const store = configureStore({\n  reducer: { cart: cartReducer, user: userReducer },\n});\n\n// типы для TypeScript — один раз\nexport type RootState = ReturnType<typeof store.getState>;\nexport type AppDispatch = typeof store.dispatch;\n\n// селектор — функция «прочитать»\nexport const selectCount = (s: RootState) =>\n  s.cart.items.reduce((sum, i) => sum + i.qty, 0);\n\nselectCount(store.getState());   // 3',
        items: [['configureStore', 'Срезы + DevTools + проверки в разработке.', 'store setup'], ['RootState', 'Тип всего состояния — выводится сам (TS #4).', 'ReturnType'], ['Селектор', 'Чтение и вычисление в одном месте.', 'selector']],
        notes: 'Установите Redux DevTools в браузер — увидим на следующем уроке.' },
      { type: 'theory', tag: 'архитектура', section: 'Архитектура', title: 'Срезы <em>общаются</em>', lead: 'Реакция на чужие действия и перехват всех действий.', minutes: 4,
        code: '// cartSlice: вышел пользователь → корзину очистить\nextraReducers: (builder) => {\n  builder.addCase(loggedOut, () => []);\n},\n\n// middleware — видит каждое действие до редьюсера\nconst logger: Middleware = () => (next) => (action) => {\n  if (isAction(action)) console.log("→ " + action.type);\n  return next(action);\n};\nconfigureStore({ reducer, middleware: (gd) => gd().concat(logger) });\n\n// папки: src/features/cart/cartSlice.ts, src/app/store.ts',
        items: [['extraReducers', 'Срез реагирует на действие другого среза.', 'cross-slice'], ['middleware', 'Логи, аналитика, запросы — между dispatch и редьюсером.', 'middleware'], ['Нормализация', 'Корзина хранит id — цена берётся из товаров.', 'normalized state']],
        notes: 'Async-запросы — тоже через middleware (thunk). Это React #13.' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Что <em>будет</em>?', lead: 'Ученик отвечает — кликните по карточке.', minutes: 4, notes: 'Главные: push вне среза, add без dispatch, fetch в редьюсере.' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Ошибки с Redux.', minutes: 4, notes: 'Каждую: «где здесь нарушено правило?»' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>стор кофейни</em>', lead: 'Срез, стор, действия, подписчик, селекторы — в терминале.', minutes: 35, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>стор задач</em>', lead: 'Два среза, селектор видимых, подписка и отписка.', minutes: 15, notes: 'Спрашивайте: «это действие или селектор?»' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: стор магазина.' },
    ],

    bugs: [
      { title: 'Стор не изменился', problem: 'Хотели добавить латте в корзину, а в сторе по-прежнему 0 товаров.', ask: 'Что на самом деле делает add(…)?', bad: 'add(latte);\nstore.getState().cart.items.length;   // 0', good: 'store.dispatch(add(latte));', why: 'add(…) только создаёт объект действия. Изменяет стор — dispatch.' },
      { title: 'Мутация вне среза', problem: 'Хотели добавить товар напрямую в стор, а получили «object is not extensible».', ask: 'Как правильно менять стор?', bad: 'store.getState().cart.items.push(latte);\n// Error: object is not extensible', good: 'store.dispatch(add(latte));', why: 'Состояние заморожено. Менять можно только редьюсером.' },
      { title: 'И мутировать, и вернуть', problem: 'Редьюсер и меняет state, и возвращает новый массив — Redux ругается.', ask: 'Что из двух нужно оставить?', bad: 'removed(state, action) {\n  state.items.pop();\n  return state.items.filter(…);\n}', good: 'removed(state, action) {\n  state.items = state.items.filter(…);\n}', why: 'Immer: либо меняйте state, либо верните новый — не оба.' },
      { title: 'Запрос в редьюсере', problem: 'В редьюсере делаем запрос на сервер — и поведение становится непредсказуемым.', ask: 'Каким должен быть редьюсер?', bad: 'add(state, action) {\n  fetch("/api/cart", …);\n  state.items.push(…);\n}', good: '// запросы — в thunk (React #13)\n// редьюсер только считает', why: 'Редьюсер должен быть чистым: тот же вход → тот же выход.' },
      { title: 'Копия данных', problem: 'Цена товара поменялась, а в корзине старая.', ask: 'Что лучше хранить в корзине?', bad: 'type CartLine = { id; title; price; qty };\n// цена поменялась — в корзине старая', good: 'type CartLine = { id: number; qty: number };\n// цена — из среза товаров', why: 'Храните id, остальное достаёт селектор. Одна правда.' },
      { title: 'state = …', problem: 'Хотели заменить значение в редьюсере, а состояние не изменилось.', ask: 'Что делает присваивание state = …?', bad: 'changed(state, action) {\n  state = action.payload;   // не работает\n}', good: 'changed(_state, action) {\n  return action.payload;\n}', why: 'Присваивание параметру ничего не меняет. Для простых значений — return.' },
    ],

    practice: {
      joint: {
        title: 'Стор кофейни', files: 'src/main.ts',
        tasks: [
          ['Состояние', 'CartState', 'типы'],
          ['Срез', 'createSlice', 'НОВОЕ'],
          ['Стор', 'configureStore', 'НОВОЕ'],
          ['Действие', '{ type, payload }', 'объект'],
          ['Подписка', 'subscribe', 'НОВОЕ'],
          ['dispatch', '3 действия', 'круг'],
          ['Ещё редьюсеры', 'remove · promo', 'Immer'],
          ['Селекторы', 'count · total', 'чтение'],
        ],
      },
      solo: {
        title: 'Стор задач', files: 'src/main.ts',
        tasks: [
          ['Задачи', 'added', 'срез'],
          ['Изменить', 'toggled · removed', 'Immer'],
          ['Фильтр', 'второй срез', 'return'],
          ['Стор', 'два среза', 'getState'],
          ['Сценарий', 'dispatch', 'действия'],
          ['Видимые', 'selectVisible', 'селектор'],
          ['Подписка', 'unsubscribe', 'отписка'],
          ['Итог', 'removed', 'проверка'],
        ],
      },
    },

    glossary: [
      ['Хранилище', 'store', '«стор»', 'configureStore'],
      ['Действие', 'action', '«экшен»', '{ type, payload }'],
      ['Полезные данные', 'payload', '«пейлоад»', 'action.payload'],
      ['Редьюсер', 'reducer', '«редьюсер»', '(state, action) => new'],
      ['Отправить', 'dispatch', '«диспатч»', 'store.dispatch(a)'],
      ['Срез', 'slice', '«слайс»', 'createSlice'],
      ['Селектор', 'selector', '«селектор»', '(s) => s.cart'],
      ['Подписка', 'subscribe', '«сабскрайб»', 'store.subscribe(fn)'],
      ['Создатель действия', 'action creator', '«экшен криэйтор»', 'add(latte)'],
      ['Чистая функция', 'pure function', '«чистая»', 'без побочных эффектов'],
      ['Неизменяемость', 'immutability', '«иммутабельность»', 'Immer'],
      ['Промежуточный слой', 'middleware', '«мидлвар»', 'логгер'],
      ['Чужие действия', 'extraReducers', '«экстра редьюсеры»', 'addCase(loggedOut)'],
      ['Нормализация', 'normalization', '«нормализация»', 'хранить id'],
    ],

    summary: [
      ['Идея', 'flow', ['Один стор на приложение.', 'Изменения — только `dispatch(action)`.', 'Редьюсер: (state, action) → new.']],
      ['Срез', 'slice', ['`createSlice({ name, initialState, reducers })`.', '`slice.actions` → создатели действий.', '`slice.reducer` → в стор.']],
      ['Immer', 'update', ['Внутри редьюсера можно push и =.', 'Или вернуть новое значение.', 'Не оба сразу.']],
      ['Стор', 'store', ['`configureStore({ reducer: { … } })`.', '`RootState`, `AppDispatch`.', '`getState()`, `subscribe(fn)`.']],
      ['Чтение', 'selectors', ['`selectX = (s: RootState) => …`.', 'Вычисления — в селекторах.', 'Храните id, а не копии.']],
      ['Связи', 'architecture', ['`extraReducers` — ответ на чужое действие.', 'middleware — между dispatch и редьюсером.', 'Папки по фичам.']],
    ],
    exceptions: [
      'add(x) без dispatch ничего не меняет.',
      'Менять getState() напрямую нельзя — объект заморожен.',
      'В редьюсере: либо мутировать черновик, либо return — не оба.',
      'state = … в редьюсере не работает — используйте return.',
      'Редьюсер без fetch, Math.random и Date.now.',
      'Неизвестный type — состояние возвращается тем же.',
      'Два среза с одинаковым name — конфликт type.',
      'Не копируйте данные между срезами — храните id.',
      'import type { RootState } — чтобы не было циклического импорта.',
      'Подписчик вызывается после каждого dispatch.',
    ],
  };
})();
