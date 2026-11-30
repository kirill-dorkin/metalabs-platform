/* React #11. Redux Toolkit: архитектура
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0: цели и главное для итога, две разминки
   голосованием, «без кода» шаблоном движка (бланк заказа и касса), у каждой темы вопрос до объяснения и действие после.
   Свой вид «круг Redux» оставлен в первой теме. Задания практики и домашнее задание прежние. */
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
    track: 'react', n: 11, title: 'Redux Toolkit: архитектура', standard: 2,
    methods: ['createSlice', 'configureStore', 'dispatch', 'getState', 'subscribe', 'isAction', 'reduce', 'filter', 'find'],
    materials: {
      joint: { title: 'Практика: стор кофейни', files: ['src/main.ts', 'package.json'] },
      solo: { title: 'Дополнительно: стор задач', files: ['src/main.ts', 'package.json'] },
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
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Объяснить путь действия в Redux', 'rules', 'Одна правда, менять только через `dispatch`, редьюсер считает новое'],
        ['Описать срез через createSlice', 'slice', '`reducers` даёт и редьюсер, и действие: `add(x)` это `cart/add`'],
        ['Собрать стор с типами и селектором', 'store', '`configureStore`, `RootState` и селектор: чтение в одном месте'],
        ['Связать срезы через extraReducers', 'arch', 'Срез реагирует на чужое действие, middleware видит каждое'],
      ],
    },
    end: {
      next: 'React #12: Redux в компонентах, Provider, useSelector и useDispatch.',
    },

    // «Без кода» (шаблон движка scene): официант отдаёт бланк в кассу, только касса меняет счёт; Redux так же
    scene: { main: { steps: [{ art: 'form', label: 'Бланк в кассу', title: 'ЗАКАЗ', rows: [['Действие', 'добавить'], ['Что', 'Латте'], ['Стол', '4']], say: 'Официант не пишет на табло сам. Он отдаёт кассиру бланк: что сделать и с чем.' }, { art: 'board', label: 'Касса', screen: true, title: 'КАССА', rows: [['Латте', '2'], ['Итого', '500']], say: 'Только касса меняет общий счёт по бланку. Табло и чеки берут данные из кассы.' }, { art: 'editor', label: 'Redux', ok: true, lines: ['dispatch(add(latte));'], bad: [1, 0, 8], tip: 'бланк в кассу', say: 'В Redux бланк это действие, касса это стор. Компонент отправляет действие, а состояние меняет редьюсер.' }], sum: 'Состояние меняют только действием через стор, а читают все.', term: 'store — хранилище' } },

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

    slides: [
      { self: 'Тема урока: Redux Toolkit. Одно хранилище для всего приложения: как в нём меняют данные, как описать срез, собрать стор и связать срезы.\n\nНа обложке четыре умения: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1,
        notes: 'Прочитайте вслух четыре пункта. Сегодня без компонентов: только стор. Связь с React завтра, в React #12.' },
      { self: 'Разминка по уроку JS #12: reduce проходит по массиву и копит результат. Начинает с 0 и прибавляет каждый элемент.\n\nRedux устроен так же: состояние плюс действие даёт новое состояние.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>reduce</em>', lead: 'Урок JS #12: копим результат.', minutes: 2,
        code: 'const actions = [1, 2, 3];\nconst total = actions.reduce(\n  (state, action) => state + action,\n  0\n);\nconsole.log(total);',
        question: 'Что выведется?', choices: ['0', '3', '6', '[1, 2, 3]'], correct: 2,
        explain: '0 + 1 + 2 + 3 = 6. Функция в reduce получает накопленное и следующий элемент. Редьюсер Redux так же получает состояние и действие.',
        notes: 'Голосование.' },
      { self: 'Разминка по уроку React #9: поменялось значение контекста, и перерисовались все, кто его читает.\n\nRedux даёт подписаться только на свою часть данных.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>контекст</em>', lead: 'Урок React #9: цена контекста.', minutes: 2,
        question: 'В контексте лежат корзина и тема. Поменялась тема. Кто перерисуется?',
        choices: ['Все, кто читает этот контекст, даже ради корзины', 'Только те, кто читает тему', 'Никто', 'Только провайдер'], correct: 0,
        explain: 'Контекст не знает, какую часть value читает компонент: перерисуются все читатели. В Redux каждый компонент выбирает свою часть селектором.',
        notes: 'Голосование.' },
      { self: 'Redux похож на кассу в кофейне: официант не меняет счёт сам, он отдаёт бланк кассиру. Только касса меняет общий счёт, а табло показывает данные из кассы.\n\nВ Redux бланк это действие, касса это стор, а считает новое состояние редьюсер.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Redux: <em>все изменения через кассу</em>',
        lead: 'Как бланк заказа и касса.', minutes: 2,
        notes: 'Без кода. Спросите: «что будет, если каждый официант сам переписывает табло?» Разные цифры у всех.' },
      { self: 'У Redux три правила. Одна правда: всё общее состояние лежит в одном объекте, в сторе.\n\nТолько через действия: менять состояние можно, отправив действие, объект с type. Видно, кто и что поменял.\n\nЧистые редьюсеры: функция получает состояние и действие и возвращает новое состояние. Без запросов, случайных чисел и времени.',
        id: 'rules', focus: [[1, 3], [5, 6], [8, 12]], type: 'theory', tag: 'тема 1 из 4', section: 'Правила', title: 'Один стор, <em>три правила</em>',
        lead: 'Одна правда, действия, чистые функции.', minutes: 3, file: 'store.ts',
        code: '// 1. Одна правда: всё состояние в одном объекте\nstore.getState();\n// { cart: {…}, user: {…}, products: […] }\n\n// 2. Только через действия\nstore.dispatch({ type: "cart/add", payload: latte });\n\n// 3. Чистый редьюсер считает новое состояние\nfunction cartReducer(state, action) {\n  // никаких fetch, Math.random, Date.now\n  return newState;\n}',
        items: [['Одна правда', 'Нет копий данных в разных компонентах.', 'single source of truth — один источник'], ['Через действия', 'Каждое изменение это объект с type.', 'action — действие'], ['Чистый редьюсер', 'Те же входы дают тот же результат.', 'pure function — чистая функция']],
        notes: 'Связь с разминкой: редьюсер как функция в reduce, состояние плюс действие.' },
      { self: 'Проверьте себя: компонент хочет добавить латте в корзину, которая лежит в сторе. Что он делает?', type: 'quiz', vote: true, tag: 'проверка',
        section: 'Правила', title: 'Как <em>добавить</em>?', lead: 'Корзина лежит в сторе.', minutes: 2, question: 'Как компоненту добавить латте в корзину?',
        choices: ['store.dispatch(add(latte))', 'store.getState().cart.push(latte)', 'Поменять состояние напрямую', 'Вызвать редьюсер самому'], correct: 0,
        explain: 'Компонент только отправляет действие. Новое состояние считает редьюсер, а стор сообщает подписчикам.', notes: 'Голосование.' },
      { self: 'Пройдите по шагам путь одного действия: кнопка отправила действие, стор передал его редьюсеру, редьюсер посчитал новое состояние, подписчики узнали.\n\nСмотрите: компонент ничего не считает сам.', type: 'redux', tag: 'круг', section: 'Правила', title: 'Круг <em>Redux</em>', lead: 'Нажимайте «Следующий шаг»: путь одного действия.', minutes: 3, steps: D.length, notes: 'Главное: компонент только отправляет действие. Считает — редьюсер. Узнают — подписчики.' },
      { self: 'Проверьте себя до объяснения: у среза name "cart" и редьюсер add. Какой type будет у действия add(latte)?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Срез', title: 'Какой <em>type</em>?', lead: 'Срез cart, редьюсер add.', minutes: 2,
        code: 'const cartSlice = createSlice({\n  name: "cart",\n  initialState,\n  reducers: { add(state, action) { … } },\n});',
        question: 'Какой type у действия add(latte)?', choices: ['"cart/add"', '"add"', '"cart"', '"ADD_CART"'], correct: 0,
        explain: 'type собирается из имени среза и имени редьюсера: "cart/add". Писать его руками не нужно.', notes: 'Голосование до объяснения.' },
      { self: 'createSlice описывает часть состояния: имя, начальное значение и редьюсеры. Имя становится префиксом type: cart/add.\n\nКаждый редьюсер это сразу и функция изменения, и генератор действия: `add(x)` даёт `{ type: "cart/add", payload: x }`.\n\nВнутри редьюсера можно писать `state.items.push`: библиотека Immer сама сделает копию.',
        id: 'slice', focus: [[2, 2], [4, 11], [6, 6]], type: 'theory', tag: 'тема 2 из 4', section: 'Срез', title: 'Срез: <em>createSlice</em>',
        lead: 'Часть состояния и её действия.', minutes: 3, file: 'cartSlice.ts',
        code: 'const cartSlice = createSlice({\n  name: "cart",   // префикс type\n  initialState,\n  reducers: {\n    add(state, action: PayloadAction<Drink>) {\n      state.items.push({ ...action.payload, qty: 1 });\n    },\n    clear(state) {\n      state.items = [];\n    },\n  },\n});\nexport const { add, clear } = cartSlice.actions;\nexport default cartSlice.reducer;',
        items: [['name', 'Префикс type: cart/add, cart/clear.', 'slice name — имя среза'], ['reducers', 'Каждый и редьюсер, и генератор действия.', 'action creator — генератор действия'], ['Immer', 'Пишем push в state, получается копия.', 'immutable update — обновление копией']],
        notes: 'Связь с React #3: там копии писали сами. Здесь Immer делает копию за нас, но только внутри createSlice.' },
      { self: 'Попробуйте сами: срез лайков. Начинается с 0, действие like прибавляет один.', type: 'try', tag: 'пропуски', section: 'Срез',
        title: 'Опишите <em>срез</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// срез лайков:\n//   имя likes\n//   начальное значение count: 0\n//   действие like прибавляет 1']], file: 'likesSlice.ts',
        task: 'Что вписать вместо каждого ___?',
        how: 'const likesSlice = createSlice({\n  name: "___",\n  initialState: { count: 0 },\n  reducers: {\n    like(state) {\n      state.count ___;\n    },\n  },\n});\nexport const { ___ } = likesSlice.actions;',
        answer: 'const likesSlice = createSlice({\n  name: "likes",\n  initialState: { count: 0 },\n  reducers: {\n    like(state) {\n      state.count += 1;\n    },\n  },\n});\nexport const { like } = likesSlice.actions;',
        lines: [['name: "likes"', 'type будет "likes/like".'], ['state.count += 1', 'внутри createSlice можно так: Immer сделает копию.'], ['{ like }', 'генератор действия для dispatch.']],
        notes: 'Доп. вопрос: «какой type у like()?» "likes/like".' },
      { self: 'Проверьте себя до объяснения: нужно показывать, сколько товаров в корзине. Где это считать?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'Стор', title: 'Где <em>считать</em>?', lead: 'Число товаров в корзине.', minutes: 2, question: 'Где считать число товаров в корзине?',
        choices: ['В селекторе: из items при чтении', 'Отдельным полем count в состоянии', 'В каждом компоненте свой расчёт', 'В localStorage'], correct: 0,
        explain: 'Число выводится из items. Отдельное поле легко забыть обновить, а расчёт в каждом компоненте повторяется. Селектор считает в одном месте.',
        notes: 'Голосование до объяснения. Связь с React #4: вычисляемое не хранят.' },
      { self: 'configureStore собирает стор из срезов и сам подключает DevTools и проверки в разработке.\n\nТипы для TypeScript пишут один раз: RootState выводится из стора, как ReturnType в TS #4.\n\nСелектор это функция «прочитать»: получает всё состояние и возвращает нужную часть или расчёт.',
        id: 'store', focus: [[1, 3], [5, 7], [9, 11]], type: 'theory', tag: 'тема 3 из 4', section: 'Стор', title: 'Стор и <em>селекторы</em>',
        lead: 'Собрать и прочитать.', minutes: 3, file: 'store.ts',
        code: 'export const store = configureStore({\n  reducer: { cart: cartReducer, user: userReducer },\n});\n\n// типы для TypeScript: один раз\nexport type RootState = ReturnType<typeof store.getState>;\nexport type AppDispatch = typeof store.dispatch;\n\n// селектор: функция «прочитать»\nexport const selectCount = (s: RootState) =>\n  s.cart.items.reduce((sum, i) => sum + i.qty, 0);',
        items: [['configureStore', 'Срезы, DevTools и проверки в разработке.', 'store setup — сборка стора'], ['RootState', 'Тип всего состояния выводится сам.', 'ReturnType — тип результата'], ['Селектор', 'Чтение и расчёт в одном месте.', 'selector — селектор']],
        notes: 'Покажите Redux DevTools в браузере: каждое действие и состояние после него.' },
      { self: 'Попробуйте сами: селектор возвращает названия всех товаров корзины.', type: 'try', tag: 'пропуски', section: 'Стор',
        title: 'Напишите <em>селектор</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// селектор selectTitles:\n//   получает всё состояние\n//   возвращает массив названий\n//   из s.cart.items']],
        file: 'cartSlice.ts', task: 'Что вписать вместо каждого ___?', how: 'export const selectTitles = (s: ___) =>\n  s.cart.items.___((i) => i.title);',
        answer: 'export const selectTitles = (s: RootState) =>\n  s.cart.items.map((i) => i.title);',
        lines: [['s: RootState', 'тип всего состояния стора.'], ['.map((i) => i.title)', 'из товаров массив названий.']],
        notes: 'Доп. вопрос: «а селектор числа товаров дороже 300?» filter и length.' },
      { self: 'Проверьте себя до объяснения: пользователь вышел, и корзина в другом срезе должна очиститься. Как это сделать?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Связи', title: 'Пользователь <em>вышел</em>', lead: 'Корзина в другом срезе.', minutes: 2,
        question: 'Как очистить корзину при выходе пользователя?',
        choices: ['Срез корзины реагирует на действие loggedOut', 'userSlice сам меняет state.cart', 'Компонент всегда шлёт два действия', 'Никак'], correct: 0,
        explain: 'Срез меняет только свою часть. Но он может отвечать на чужое действие: loggedOut из userSlice. Для этого extraReducers.',
        notes: 'Голосование до объяснения.' },
      { self: 'extraReducers: срез отвечает на действие другого среза. Пользователь вышел, и корзина вернулась к начальному значению.\n\nmiddleware стоит между dispatch и редьюсером и видит каждое действие: логи, аналитика, запросы.\n\nmiddleware подключают в configureStore к стандартным.',
        id: 'arch', focus: [[1, 4], [6, 10], [11, 14]], type: 'theory', tag: 'тема 4 из 4', section: 'Связи', title: 'Срезы <em>общаются</em>',
        lead: 'Чужие действия и middleware.', minutes: 3, file: 'store.ts',
        code: '// cartSlice: вышел пользователь → корзину очистить\nextraReducers: (builder) => {\n  builder.addCase(loggedOut, () => initialState);\n},\n\n// middleware: видит каждое действие до редьюсера\nconst logger: Middleware = () => (next) => (action) => {\n  if (isAction(action)) console.log("→ " + action.type);\n  return next(action);\n};\nconfigureStore({\n  reducer,\n  middleware: (gd) => gd().concat(logger),\n});',
        items: [['extraReducers', 'Срез реагирует на действие другого среза.', 'cross-slice — между срезами'], ['middleware', 'Между dispatch и редьюсером: логи, аналитика.', 'middleware — посредник'], ['Подключение', 'К стандартным middleware в configureStore.', 'getDefaultMiddleware — стандартные']],
        notes: 'Папки: src/features/cart/cartSlice.ts, src/app/store.ts. Корзина хранит id, цена берётся из товаров (нормализация).' },
      { self: 'Проверьте себя: middleware logger подключён к стору. Когда он срабатывает?', type: 'quiz', vote: true, tag: 'проверка', section: 'Связи',
        title: 'Когда <em>logger</em>?', lead: 'middleware в сторе.', minutes: 2, question: 'Когда срабатывает logger?',
        choices: ['На каждое действие, до редьюсера', 'Только при ошибке', 'После отрисовки', 'Один раз при запуске'], correct: 0,
        explain: 'middleware стоит между dispatch и редьюсером: видит каждое действие и передаёт его дальше через next.', notes: 'Голосование.' },
      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Смотрим действие и состояние в DevTools.', minutes: 3,
        notes: 'Каждый раз спрашивайте: «какое действие ушло? что вернул редьюсер?»' },
      { type: 'type', tag: 'на время', section: 'Практика', title: 'Печатаем <em>код</em>', lead: 'Код из тем урока: наберите его сами и сравните с прошлым разом.', minutes: 5, self: "Нажмите на код и печатайте прямо по нему, пока идёт время. Ещё не набранное — бледное, набранное верно — ярким цветом, ошибка — красным. Раскладка — английская. Отступы в начале строк можно не ставить. Результат — знаков в минуту: в следующий раз сравните с собой.", notes: 'Выберите время на код (− и +) и нажмите «Старт» — у всех пойдёт время; самим печатать не нужно. Под кодом видно, кто сколько набрал. «Закончить» — остановить раньше, «Следующий код» — дальше. Цель — привычка печатать код быстро, а не соревнование: результат каждый видит только свой.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm run dev. В конце npm run check: 0 ошибок.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>стор кофейни</em>', lead: 'Срез корзины, стор и селекторы.',
        minutes: 35, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока. Дальше самостоятельная работа и домашнее задание.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное. Потом тест урока.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Самостоятельная практика по теме урока. После каждого шага запускайте проект и смотрите результат.\n\nВ конце npm run check: 0 ошибок.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>стор задач</em>',
        lead: 'Два среза, селектор видимых, подписка и отписка.', minutes: 15, notes: 'Для тех, кто сделал практику урока раньше. Не успели: по желанию дома.' },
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
