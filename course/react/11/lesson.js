/* React #11. Redux Toolkit: архитектура
   Переделан 23.12 для новичков: пять тем с настоящим кодом корзины кофейни, каждая строится на прошлой.
   Тема 1 пишет редьюсер руками (как функция в reduce из разминки), тема 2 собирает стор и отправляет действия,
   тема 3 показывает, что createSlice делает то же короче, тема 4 читает стор селекторами, тема 5 связывает срезы.
   Весь код слайдов скомпилирован (tsc --strict) и выполнен на @reduxjs/toolkit 2.3: вывод на слайдах настоящий.
   Порядок слайдов: docs/STANDARD.md §2.6.0. Дополнительное задание прежнее.
   01.01: вместо «Печатаем код» проект урока «Табло матча», домашнее задание по ступени 2 (docs/PRACTICE.md);
   в практике готово начало cartSlice.ts, промокод стал бонусом: набора меньше, чтобы успеть дойти до селекторов. */
(() => {
  // Круг Redux: код тем 1 и 2, путь одного действия по шагам
  const CODE = 'function cartReducer(state = initialState, action: CartAction) {\n  if (action.type === "cart/add") {\n    return { items: [...state.items, action.payload] };\n  }\n  return state;\n}\n\nconst store = configureStore({ reducer: cartReducer });\nstore.subscribe(() => render(store.getState().items.length));\nstore.dispatch({ type: "cart/add", payload: latte });\nstore.dispatch({ type: "cart/add", payload: raf });\nstore.dispatch({ type: "cart/oops" });';
  // st: активный этап (ui, dispatch, reducer, store)
  const D = [
    { st: 'store', line: [8], action: null, prev: null, next: '{ items: [] }', ui: 0,
      say: 'Стор создан. Он сам вызвал редьюсер без состояния и получил начальное: пустую корзину.', term: 'store — хранилище' },
    { st: 'dispatch', line: [10], action: '{ type: "cart/add",\n  payload: Латте }', prev: null, next: '{ items: [] }', ui: 0,
      say: 'Кнопка «В корзину» отправляет действие через `dispatch`. Сама корзину она не меняет.', term: 'dispatch — отправить' },
    { st: 'reducer', line: [2, 3], action: '{ type: "cart/add", … }', prev: '{ items: [] }', next: '…считаем…', ui: 0,
      say: 'Стор вызывает редьюсер: старое состояние и действие. type совпал, редьюсер собирает новый объект.', term: 'reducer — редьюсер' },
    { st: 'store', line: [3], action: '{ type: "cart/add", … }', prev: '{ items: [] }', next: '{ items: [Латте] }', ui: 0,
      say: 'Стор запоминает ответ редьюсера. Старый объект не тронут: редьюсер вернул копию.', term: 'immutable — неизменяемый' },
    { st: 'ui', line: [9], action: null, prev: '{ items: [] }', next: '{ items: [Латте] }', ui: 1,
      say: 'Стор зовёт подписчиков. Функция из `subscribe` прочитала 1 и обновила значок корзины.', term: 'subscribe — подписаться' },
    { st: 'store', line: [11], action: '{ type: "cart/add", … }', prev: '{ items: [Латте] }', next: '{ items: [Латте, Раф] }', ui: 2,
      say: 'Второе действие идёт тем же кругом: отправили, редьюсер посчитал, стор запомнил, подписчики узнали.', term: 'one-way data flow — данные идут по кругу в одну сторону' },
    { st: 'reducer', line: [5, 12], action: '{ type: "cart/oops" }', prev: '{ items: [Латте, Раф] }', next: 'тот же объект', ui: 2, same: true,
      say: 'Незнакомый type: редьюсер вернул state как был. Подписчик всё равно сработает, но прочитает те же 2.', term: 'unknown action — незнакомое действие' },
  ];
  const ST = [['ui', 'Интерфейс'], ['dispatch', 'dispatch'], ['reducer', 'reducer'], ['store', 'store']];

  window.LESSON = {
    track: 'react', n: 11, title: 'Redux Toolkit: архитектура', standard: 2,
    methods: ['createSlice', 'configureStore', 'dispatch', 'getState', 'subscribe', 'isAction', 'reduce', 'filter', 'map'],
    materials: {
      joint: { title: 'Практика: стор кофейни', files: ['src/main.ts', 'src/cartSlice.ts', 'package.json'] },
      solo: { title: 'Дополнительно: стор задач', files: ['src/main.ts', 'package.json'] },
      homework: { title: 'Домашнее задание: стор магазина', files: ['src/main.ts', 'src/userSlice.ts', 'src/products.ts', 'src/productsSlice.ts', 'src/cartSlice.ts', 'package.json'] },
    },
    platform: {
      homework: `«Стор магазина»

Стор магазина на Redux Toolkit, пока без React, с выводом в терминал: товары, корзина, которая помнит только id, покупатель, чек и доставка. Покупатель вышел, и корзина пустеет сама.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm start, вывод появится в терминале.
4. Задание в src/main.ts. Готовы: срез покупателя (он же образец), товары и начало двух срезов. В шагах с новой темой есть «Как» с пропусками ___, остальное пишете сами.
5. Проверка типов: npm run check, должно быть 0 ошибок.

Что нужно сделать (8 шагов):
• шаг 1: стор и первое действие;
• шаги 2 и 3: срезы товаров и корзины;
• шаг 4: селектор количества и подписчик;
• шаг 5: чек, селектор из двух срезов;
• шаг 6: новая цена, и итог пересчитался сам;
• шаг 7: выход очищает корзину, extraReducers;
• шаг 8: цена доставки.
Бонус по желанию: редьюсер без стора.

В конце ТЗ письменно ответьте на 3 вопроса.
Если что-то забыли, откройте презентацию урока или шпаргалку SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Написать редьюсер, который возвращает новое состояние', 'rules', 'Редьюсер получает состояние и действие и возвращает новое'],
        ['Изменить состояние стора через действие', 'cycle', 'Стор меняет только `dispatch`, подписчик узнаёт о каждом действии'],
        ['Описать срез корзины через createSlice', 'slice', '`createSlice` даёт редьюсер и действия: `add(x)` создаёт `cart/add`'],
        ['Прочитать данные стора селектором с типом', 'store', 'Селектор считает из состояния, `RootState` даёт ему тип'],
        ['Очистить корзину по действию другого среза', 'arch', '`extraReducers` ловит чужое действие: выход очищает корзину'],
      ],
    },
    end: {
      next: 'React #12: Redux в компонентах, Provider, useSelector и useDispatch.',
    },

    // «Без кода» (шаблон движка scene): заказ в кафе идёт через кассу. Официант пишет бланк (действие), касса по бланку
    // пишет новый счёт (стор и редьюсер), экран на кухне показывает счёт из кассы (подписчик). Последний шаг: то же в коде
    scene: { main: { steps: [
      { art: 'form', label: 'Бланк заказа', title: 'ЗАКАЗ', rows: [['Что сделать', 'добавить'], ['Напиток', 'Латте'], ['Стол', '4']], edit: 1,
        say: 'Официант не исправляет счёт сам. Он пишет бланк: что сделать и с чем, и несёт его на кассу.' },
      { art: 'register', label: 'Касса', title: 'СЧЁТ СТОЛА 4', before: [['Латте', '1'], ['Итого', '250']], after: [['Латте', '2'], ['Итого', '500']], form: [['Латте', '+1']],
        say: 'Кассир берёт старый счёт и бланк и пишет новый. Менять счёт может только касса.' },
      { art: 'board', label: 'Экран кухни', screen: true, title: 'КУХНЯ', rows: [['Стол 4', 'Латте × 2']],
        say: 'Экран на кухне берёт заказы из кассы. Счёт поменялся, и экран сам показал новое.' },
      { art: 'editor', label: 'В Redux', ok: true, lines: ['store.dispatch(action);', 'store.subscribe(show);'], bad: [1, 6, 14], tip: 'бланк на кассу',
        say: 'В Redux бланк это действие, касса это стор с редьюсером, экран кухни это подписчик.' },
    ], sum: 'Состояние меняет только стор по действию, а читают его все.', term: 'store — хранилище' } },

    views: {
      // Круг Redux: интерфейс → dispatch → reducer → store → интерфейс
      redux(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, D.length - 1)), t = D[i];
        const flow = ST.map(([k, label], n) => '<div class="rx-st' + (t.st === k ? ' on' : '') + '"><span>' + (n + 1) + '</span><b>' + label + '</b></div>' + (n < ST.length - 1 ? '<i class="rx-arr">→</i>' : '')).join('');
        return '<div class="pair rx-pair"><div class="pane left"><div class="pane-heading"><span>store.ts</span><span>ШАГ ' + (i + 1) + ' / ' + D.length + '</span></div>' + h.codeWindow(CODE, { active: t.line, caption: 'store.ts' }) + h.stepButtons(i, D.length) + '</div>'
          + '<div class="pane right"><div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>'
          + '<div class="rx-flow">' + flow + '<i class="rx-back">↺ подписчики</i></div>'
          + '<div class="rx-grid"><div class="rx-card act' + (t.action ? ' on' : '') + '"><span class="caps">action</span><pre>' + h.esc(t.action || '—') + '</pre></div>'
          + '<div class="rx-card state"><span class="caps">состояние</span>' + (t.prev ? '<div class="rx-prev"><em>было</em><code>' + h.esc(t.prev) + '</code></div>' : '') + '<div class="rx-next' + (t.same ? ' same' : '') + '"><em>стало</em><code>' + h.esc(t.next) + '</code></div></div></div>'
          + '<div class="rx-ui"><span class="caps">интерфейс</span><b class="' + (t.st === 'ui' ? 'flash' : '') + '">🛒 ' + t.ui + '</b><span class="rx-sel">getState().items.length → ' + t.ui + '</span></div></div></div>';
      },
    },

    slides: [
      { self: 'Тема урока: Redux Toolkit. Это библиотека, которая хранит общие данные приложения в одном месте, в сторе.\n\nСегодня соберём стор корзины кофейни без React, с выводом в терминал: редьюсер, действия, срез, селекторы и связь двух срезов.\n\nНа обложке пять умений: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1,
        notes: 'Прочитайте вслух пять пунктов. Сегодня без компонентов: только стор и вывод в терминал. Компоненты подключим в React #12.' },
      { self: 'Разминка по уроку JS #12: reduce проходит по массиву и копит результат. Начинает с 0 и прибавляет каждый элемент.\n\nСегодня так же устроен редьюсер Redux: состояние и действие дают новое состояние.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>reduce</em>', lead: 'Урок JS #12: копим результат.', minutes: 2, file: 'script.js',
        code: 'const actions = [1, 2, 3];\nconst total = actions.reduce(\n  (state, action) => state + action,\n  0\n);\nconsole.log(total);',
        question: 'Что выведется?', choices: ['0', '3', '6', '[1, 2, 3]'], correct: 2,
        explain: '0 + 1 + 2 + 3 = 6. Функция в reduce получает накопленное и следующий элемент. Редьюсер Redux так же получает состояние и действие.',
        notes: 'Голосование. Обратите внимание на имена state и action в коде: через 10 минут они вернутся.' },
      { self: 'Разминка по уроку React #9: поменялось значение контекста, и перерисовались все, кто его читает.\n\nRedux даёт каждому месту читать только свою часть данных.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>контекст</em>', lead: 'Урок React #9: цена контекста.', minutes: 2,
        question: 'В контексте лежат корзина и тема. Поменялась тема. Кто перерисуется?',
        choices: ['Все, кто читает этот контекст, даже ради корзины', 'Только те, кто читает тему', 'Никто', 'Только провайдер'], correct: 0,
        explain: 'Контекст не знает, какую часть value читает компонент: перерисуются все читатели. В Redux каждый выбирает свою часть селектором.',
        notes: 'Голосование. Мостик: в большом приложении общих данных много (корзина, пользователь, товары), и для них есть отдельное хранилище.' },
      { self: 'Redux устроен как заказ в кафе. Официант не исправляет счёт сам: он пишет бланк и несёт его на кассу.\n\nКассир по старому счёту и бланку пишет новый счёт. Экран на кухне берёт заказы из кассы и обновляется сам.\n\nВ Redux бланк это действие, касса это стор с редьюсером, экран это подписчик.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Redux: <em>данные меняет только стор</em>',
        lead: 'Как заказ в кафе идёт через кассу.', minutes: 2,
        notes: 'Без кода. Спросите: «что будет, если каждый официант сам исправляет счёт на своём листке?» У всех разные цифры, и никто не знает, какая верная. Касса одна, поэтому цифра одна.' },

      // ── Тема 1. Редьюсер
      { self: 'Проверьте себя до объяснения. Новое слово: редьюсер. Это функция, которая получает состояние и действие.\n\nВ коде два вызова: с действием "add" и с действием "oops". Что выведется?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Редьюсер', title: 'Что вернёт <em>редьюсер</em>?', lead: 'Функция получает состояние и действие.', minutes: 2, file: 'reducer.js',
        code: 'const reducer = (state, action) =>\n  action.type === "add" ? state + action.payload : state;\n\nconsole.log(reducer(10, { type: "add", payload: 5 }));\nconsole.log(reducer(10, { type: "oops" }));',
        question: 'Что выведется?', choices: ['15 и 10', '15 и undefined', '15 и 15', '5 и 10'], correct: 0,
        explain: 'Знакомый type "add": редьюсер посчитал новое значение 10 + 5. Незнакомый "oops": вернул state без изменений, 10.',
        notes: 'Голосование до объяснения. Напомните тернарный оператор из JS #5: условие ? одно : другое.' },
      { self: 'Редьюсер это обычная функция. Она получает старое состояние и действие и возвращает новое состояние.\n\nДействие это объект с полем type: что случилось ("cart/add", добавить в корзину). Данные к нему лежат в payload.\n\nСтарый state не меняют: возвращают новый объект, копию через `...`, как в уроке JS #13. Незнакомое действие: возвращают state как был.\n\nРедьюсер только считает: без fetch, Math.random и Date.now. Тогда одни и те же входы всегда дают один и тот же ответ.',
        id: 'rules', focus: [[1, 6], [8, 11], [13, 13]], type: 'theory', tag: 'тема 1 из 5', section: 'Редьюсер', title: 'Редьюсер <em>считает новое состояние</em>',
        lead: 'Старое состояние и действие дают новое.', minutes: 3, file: 'cartReducer.ts',
        code: 'type Drink = { title: string; price: number };\ntype CartState = { items: Drink[] };\ntype CartAction =\n  | { type: "cart/add"; payload: Drink }\n  | { type: "cart/clear" };\nconst initialState: CartState = { items: [] };\n\nfunction cartReducer(state = initialState, action: CartAction) {\n  if (action.type === "cart/add") {\n    return { items: [...state.items, action.payload] };\n  }\n  if (action.type === "cart/clear") return { items: [] };\n  return state;\n}',
        items: [['Действие', 'type: что случилось, payload: с чем.', 'action — действие'], ['Копия', 'Не меняем state, возвращаем новый объект.', 'immutable — неизменяемый'], ['Чужой type', 'Возвращаем state как был.', 'reducer — редьюсер']],
        notes: 'Связь с разминкой: это та же функция, что в reduce. Спросите: «почему не state.items.push?» Старый объект должен остаться прежним, иначе не сравнить «было» и «стало». Типы действий через | это union из TS #3. Назовите три правила Redux: все общие данные в одном сторе, менять их только действием, редьюсер только считает (без fetch, Math.random, Date.now; запросы будут в React #13).' },
      { self: 'Попробуйте сами: три действия по очереди проходят через редьюсер, как числа в разминке через reduce. Что вписать вместо ___ и что останется в корзине?', type: 'try', tag: 'пропуски', section: 'Редьюсер',
        title: 'Прогоните действия через <em>reduce</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['дано', 'const latte = { title: "Латте", price: 250 };\nconst raf = { title: "Раф", price: 280 };\nconst actions: CartAction[] = [\n  { type: "cart/add", payload: latte },\n  { type: "cart/clear" },\n  { type: "cart/add", payload: raf },\n];']], file: 'cartReducer.ts',
        task: 'Что вписать вместо каждого ___? Что выведется?',
        how: 'const result = actions.___(___, initialState);\nconsole.log(result.items);',
        answer: 'const result = actions.reduce(cartReducer, initialState);\nconsole.log(result.items);\n// [ { title: \'Раф\', price: 280 } ]',
        lines: [['actions.reduce(cartReducer, …)', 'редьюсер вызывается для каждого действия по очереди.'], ['initialState', 'с чего начинаем: пустая корзина.'], ['[ Раф ]', 'латте добавили, clear очистил, потом добавили раф.']],
        notes: 'Главная мысль: Redux это тот же reduce, только действия приходят по одному, когда пользователь нажимает кнопки. Спросите: «почему в корзине не латте и раф?» clear стоит в середине.' },

      // ── Тема 2. Стор
      { self: 'Проверьте себя до объяснения: вспомните кассу со слайда «без кода». Корзина лежит в сторе. Как кнопке «В корзину» добавить латте?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'Стор', title: 'Как <em>добавить</em> в стор?', lead: 'Корзина лежит в сторе.', minutes: 2, question: 'Как кнопке «В корзину» добавить латте?',
        choices: ['store.dispatch({ type: "cart/add", payload: latte })', 'store.getState().items.push(latte)', 'cartReducer(state, { type: "cart/add", payload: latte })', 'Создать объект { type: "cart/add", payload: latte }'], correct: 0,
        explain: 'Действие отправляют в стор через dispatch. Стор сам вызовет редьюсер и запомнит ответ. Если вызвать редьюсер руками, стор об этом не узнает.', notes: 'Голосование до объяснения, быстро: после кассы ответ угадывают.' },
      { self: 'Стор хранит состояние и сам вызывает редьюсер. Создаёт его функция configureStore из библиотеки Redux Toolkit.\n\nstore.getState() отдаёт текущее состояние. store.subscribe(функция) подписывает функцию: она сработает после каждого dispatch.\n\nstore.dispatch(действие) отправляет действие: стор вызывает редьюсер со старым состоянием и этим действием, запоминает ответ и зовёт подписчиков.',
        id: 'cycle', focus: [[1, 3], [5, 7], [9, 14]], type: 'theory', tag: 'тема 2 из 5', section: 'Стор', title: 'Стор: <em>dispatch и subscribe</em>',
        lead: 'Отправить действие и узнать об изменении.', minutes: 3, file: 'store.ts',
        code: 'import { configureStore } from "@reduxjs/toolkit";\n\nconst store = configureStore({ reducer: cartReducer });\n\nstore.subscribe(() => {\n  console.log("В корзине:", store.getState().items.length);\n});\n\nstore.dispatch({ type: "cart/add", payload: latte });\nstore.dispatch({ type: "cart/add", payload: raf });\nstore.dispatch({ type: "cart/clear" });\n// В корзине: 1\n// В корзине: 2\n// В корзине: 0',
        items: [['configureStore', 'Создаёт стор, начальное состояние берёт у редьюсера.', 'store — хранилище'], ['subscribe', 'Срабатывает после каждого dispatch.', 'subscriber — подписчик'], ['dispatch', 'Стор вызовет редьюсер и запомнит ответ.', 'dispatch — отправить']],
        notes: 'Подписку ставят до dispatch, иначе первые изменения никто не увидит. В React подписку сделает useSelector (React #12). Если есть время, пройдите следующий слайд «Круг Redux» по шагам.' },
      { optional: true, self: 'Пройдите по шагам путь одного действия: кнопка отправила действие, стор передал его редьюсеру, редьюсер посчитал новое состояние, подписчики узнали.\n\nНа последнем шаге незнакомое действие: состояние то же, а подписчик всё равно срабатывает.', type: 'redux', tag: 'круг', section: 'Стор', title: 'Круг <em>Redux</em>', lead: 'Нажимайте «Следующий шаг»: путь одного действия.', minutes: 3, steps: D.length, notes: 'Главное: кнопка только отправляет действие. Считает редьюсер. Узнают подписчики. На последнем шаге спросите: «сработает ли подписчик?» Да, на каждый dispatch.' },
      { self: 'Проверьте себя: подписчик выводит число товаров. Сколько строк появится в терминале?', type: 'quiz', vote: true, tag: 'проверка', section: 'Стор',
        title: 'Что увидит <em>подписчик</em>?', lead: 'Одно действие отправили, другое только создали.', minutes: 2, file: 'store.ts',
        code: 'store.subscribe(() => {\n  console.log(store.getState().items.length);\n});\n\nstore.dispatch({ type: "cart/add", payload: latte });\nconst clear = { type: "cart/clear" };',
        question: 'Что выведется?', choices: ['1', '1, потом 0', '0', 'Ничего'], correct: 0,
        explain: 'Подписчик сработал один раз, на dispatch. Второе действие только создали, а в стор не отправили: стор о нём не знает.', notes: 'Голосование. Это самая частая ошибка новичка: создать действие и забыть dispatch.' },

      // ── Тема 3. Срез
      { self: 'Проверьте себя до объяснения: у среза name "cart" и функция add. Какой type будет у действия add(latte)?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Срез', title: 'Какой <em>type</em>?', lead: 'Срез cart, функция add.', minutes: 2, file: 'cartSlice.ts',
        code: 'const cartSlice = createSlice({\n  name: "cart",\n  initialState,\n  reducers: { add(state, action) { … } },\n});',
        question: 'Какой type у действия add(latte)?', choices: ['"cart/add"', '"add"', '"cart"', '"ADD_CART"'], correct: 0,
        explain: 'type собирается из имени среза и имени функции: "cart/add". Руками его писать не нужно.', notes: 'Голосование до объяснения. Подсказка: в теме 1 мы писали type "cart/add" сами.' },
      { self: 'В теме 1 редьюсер писали руками: тип для каждого действия, if по type и копия через `...`. createSlice делает то же короче.\n\nname "cart" становится началом type. Каждая функция в reducers обрабатывает одно действие. PayloadAction<Drink> говорит TypeScript, что в payload лежит напиток.\n\nВнутри можно писать state.items.push: библиотека Immer из Redux Toolkit сама сделает новый объект.\n\ncartSlice.actions даёт генераторы действий: add(latte) возвращает { type: "cart/add", payload: latte }. cartSlice.reducer отдают в configureStore.',
        id: 'slice', focus: [[1, 3], [5, 7], [13, 14]], type: 'theory', tag: 'тема 3 из 5', section: 'Срез', title: 'Срез: <em>createSlice</em>',
        lead: 'Тот же редьюсер, только короче.', minutes: 3, file: 'cartSlice.ts',
        code: 'const cartSlice = createSlice({\n  name: "cart",\n  initialState,\n  reducers: {\n    add(state, action: PayloadAction<Drink>) {\n      state.items.push(action.payload);\n    },\n    clear(state) {\n      state.items = [];\n    },\n  },\n});\nexport const { add, clear } = cartSlice.actions;\nexport default cartSlice.reducer;',
        items: [['name', 'Начало type: add даёт "cart/add".', 'slice — срез, часть состояния'], ['push в state', 'Можно: Immer сделает копию.', 'Immer — копия за нас'], ['actions', '`add(latte)` создаёт действие.', 'action creator — генератор действия']],
        notes: 'Положите рядом тему 1: те же add и clear, но без if и без копий. Предупредите: push в state можно только внутри createSlice. В редьюсере из темы 1 так нельзя.' },
      { self: 'Попробуйте сами: добавьте в срез действие remove. Оно получает название напитка и оставляет в корзине все напитки, кроме него.', type: 'try', tag: 'пропуски', section: 'Срез',
        title: 'Удалить <em>из корзины</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// в reducers среза cart:\n//   remove получает название напитка\n//   и оставляет все напитки, кроме него\n// потом отправьте remove("Раф")']], file: 'cartSlice.ts',
        task: 'Что вписать вместо каждого ___?',
        how: 'remove(state, action: PayloadAction<___>) {\n  state.items = state.items.___(\n    (d) => d.title !== action.payload\n  );\n},\n\nstore.dispatch(___("Раф"));',
        answer: 'remove(state, action: PayloadAction<string>) {\n  state.items = state.items.filter(\n    (d) => d.title !== action.payload\n  );\n},\n\nstore.dispatch(remove("Раф"));',
        lines: [['PayloadAction<string>', 'в payload придёт строка: название.'], ['filter(…)', 'новый массив без этого напитка.'], ['remove("Раф")', 'действие с type "cart/remove", его отправляет dispatch.']],
        notes: 'Доп. вопрос: «какой type у remove("Раф")?» "cart/remove". Здесь state.items присваивают новый массив: так тоже можно. Это шаг 7 практики.' },

      // ── Тема 4. Селекторы
      { self: 'Проверьте себя до объяснения: нужно показывать, сколько товаров в корзине. Где это считать?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'Селекторы', title: 'Где <em>считать</em>?', lead: 'Число товаров в корзине.', minutes: 2, question: 'Где считать число товаров в корзине?',
        choices: ['В функции, которая читает items', 'Отдельным полем count в состоянии', 'В каждом компоненте свой расчёт', 'В localStorage'], correct: 0,
        explain: 'Число выводится из items. Отдельное поле легко забыть обновить, а расчёт в каждом компоненте повторяется. Функция-селектор считает в одном месте.',
        notes: 'Голосование до объяснения. Связь с React #4: вычисляемое не хранят.' },
      { self: 'Когда срезов несколько, их собирают в объект: { cart: …, user: … }. Состояние стора выглядит так же: s.cart и s.user. Срез пользователя userReducer хранит имя, его код будет в теме 5.\n\nТип всего состояния руками не пишут. ReturnType<typeof store.getState> значит «тип того, что возвращает store.getState». AppDispatch понадобится в React #12.\n\nСелектор это обычная функция: получает всё состояние и возвращает нужную часть или расчёт. Количество и сумму не хранят отдельным полем: их считает селектор из items.',
        id: 'store', focus: [[1, 3], [4, 5], [7, 13]], type: 'theory', tag: 'тема 4 из 5', section: 'Селекторы', title: 'Селекторы и <em>RootState</em>',
        lead: 'Собрать срезы и читать из них.', minutes: 3, file: 'store.ts',
        code: 'export const store = configureStore({\n  reducer: { cart: cartReducer, user: userReducer },\n});\nexport type RootState = ReturnType<typeof store.getState>;\nexport type AppDispatch = typeof store.dispatch;\n\nexport const selectCount = (s: RootState) => s.cart.items.length;\nexport const selectTotal = (s: RootState) =>\n  s.cart.items.reduce((sum, d) => sum + d.price, 0);\n\nstore.dispatch(add(latte));\nconsole.log(selectCount(store.getState()));   // 1\nconsole.log(selectTotal(store.getState()));   // 250',
        items: [['Два среза', 'Ключи reducer дают s.cart и s.user.', 'root state — всё состояние'], ['ReturnType', 'Тип результата getState, выводится сам.', 'ReturnType — тип результата'], ['Селектор', 'Читает состояние, возвращает расчёт.', 'selector — селектор']],
        notes: 'Разберите ReturnType медленно: typeof store.getState это тип функции, ReturnType берёт тип её результата. Добавили поле в срез, и RootState поменялся сам. userReducer опишем в теме 5. Покажите Redux DevTools в браузере, если стоит расширение.' },
      { self: 'Попробуйте сами: селектор возвращает названия всех напитков в корзине.', type: 'try', tag: 'пропуски', section: 'Селекторы',
        title: 'Напишите <em>селектор</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// селектор selectTitles:\n//   получает всё состояние\n//   возвращает массив названий\n//   из s.cart.items']],
        file: 'store.ts', task: 'Что вписать вместо каждого ___?', how: 'export const selectTitles = (s: ___) =>\n  s.cart.items.___((d) => d.title);',
        answer: 'export const selectTitles = (s: RootState) =>\n  s.cart.items.map((d) => d.title);\n// [ "Латте", "Раф" ]',
        lines: [['s: RootState', 'тип всего состояния стора.'], ['.map((d) => d.title)', 'из напитков массив названий.']],
        notes: 'Доп. вопрос: «а селектор числа напитков дороже 260?» filter и length.' },

      // ── Тема 5. Связь срезов
      { self: 'Проверьте себя до объяснения. Второй срез стора, user, хранит имя. Его действие loggedOut (пользователь вышел) ставит имя null.\n\nКорзина лежит в другом срезе и тоже должна очиститься. Как это сделать?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Связь срезов', title: 'Пользователь <em>вышел</em>', lead: 'Срез user: имя и выход.', minutes: 1, file: 'userSlice.ts',
        code: 'const userInitial: { name: string | null } = { name: "Айбек" };\n\nconst userSlice = createSlice({\n  name: "user",\n  initialState: userInitial,\n  reducers: {\n    loggedOut(state) {\n      state.name = null;\n    },\n  },\n});\nexport const { loggedOut } = userSlice.actions;',
        question: 'Как очистить корзину при выходе пользователя?',
        choices: ['Срез корзины отвечает на действие loggedOut', 'userSlice сам меняет state.cart', 'Компонент всегда шлёт два действия', 'Никак'], correct: 0,
        explain: 'Срез меняет только свою часть. Но он может ответить на чужое действие: loggedOut из userSlice. Для этого есть extraReducers.',
        notes: 'Голосование до объяснения.' },
      { self: 'В userSlice есть действие loggedOut: пользователь вышел, имя стало null. Корзина при этом тоже должна опустеть.\n\nuserSlice не может менять корзину: каждый срез меняет только свою часть. Зато срез корзины может ответить на чужое действие. Для этого рядом с reducers пишут extraReducers.\n\nbuilder.addCase(loggedOut, () => initialState) читается так: «когда пришло loggedOut, верни пустую корзину». Один dispatch(loggedOut()) меняет оба среза.',
        id: 'arch', focus: [[1, 1], [11, 13], [12, 12]], type: 'theory', tag: 'тема 5 из 5', section: 'Связь срезов', title: 'extraReducers: <em>чужое действие</em>',
        lead: 'Корзина очищается, когда пользователь вышел.', minutes: 3, file: 'cartSlice.ts',
        code: 'import { loggedOut } from "./userSlice";   // чужое действие\n\nconst cartSlice = createSlice({\n  name: "cart",\n  initialState,\n  reducers: {\n    add(state, action: PayloadAction<Drink>) {\n      state.items.push(action.payload);\n    },\n  },\n  extraReducers: (builder) => {\n    builder.addCase(loggedOut, () => initialState);\n  },\n});',
        items: [['Чужое действие', 'loggedOut создан в userSlice.', 'cross-slice — между срезами'], ['extraReducers', 'Ответы на действия других срезов.', 'extraReducers — чужие действия'], ['addCase', 'Какое действие ловим и что вернуть.', 'builder — сборщик случаев']],
        notes: 'Спросите: «почему не вызвать clear() из userSlice?» Срез не знает о других срезах, а отправленное действие получают все редьюсеры стора. Папки по фичам: src/features/cart/cartSlice.ts, src/app/store.ts.' },
      { self: 'Проверьте себя: в корзине латте и раф, потом пользователь вышел. Что окажется в сторе?', type: 'quiz', vote: true, tag: 'проверка', section: 'Связь срезов',
        title: 'Что в сторе <em>после выхода</em>?', lead: 'Одно действие, два среза.', minutes: 2, file: 'store.ts',
        code: 'store.dispatch(add(latte));\nstore.dispatch(add(raf));\nstore.dispatch(loggedOut());\nconsole.log(JSON.stringify(store.getState()));',
        question: 'Что выведется?', choices: ['Корзина пуста, name: null', 'В корзине латте и раф, name: null', 'Корзина пуста, name: "Айбек"', 'Ошибка: loggedOut не из среза корзины'], correct: 0,
        explain: 'Одно действие loggedOut получили оба среза: userSlice обнулил name, корзина через extraReducers вернула начальное состояние. Вывод: {"cart":{"items":[]},"user":{"name":null}}.', notes: 'Голосование.' },
      { optional: true, self: 'middleware стоит между dispatch и редьюсером и видит каждое действие. Так пишут журнал действий, аналитику, сохранение.\n\nТри стрелки это формат Redux: сначала стор, потом next, потом само действие. Пишут по образцу.\n\nnext(action) передаёт действие дальше, к редьюсеру. Свой middleware подключают к стандартным в configureStore через concat.',
        id: 'mw', focus: [[1, 4], [3, 3], [6, 12]], type: 'theory', tag: 'дополнительно', section: 'Связь срезов', title: 'middleware <em>видит каждое действие</em>',
        lead: 'Журнал действий: логгер.', minutes: 2, file: 'store.ts',
        code: 'const logger: Middleware = () => (next) => (action) => {\n  if (isAction(action)) console.log("→ " + action.type);\n  return next(action);\n};\n\nexport const store = configureStore({\n  reducer: { cart: cartReducer, user: userReducer },\n  middleware: (getDefault) => getDefault().concat(logger),\n});\n\nstore.dispatch(add(latte));    // → cart/add\nstore.dispatch(loggedOut());   // → user/loggedOut',
        items: [['Где стоит', 'Между dispatch и редьюсером.', 'middleware — посредник'], ['next(action)', 'Передать дальше, к редьюсеру.', 'next — следующий шаг'], ['concat', 'Стандартные плюс свой логгер.', 'getDefaultMiddleware — стандартные']],
        notes: 'Показывайте, если есть время: такой логгер уже стоит в `store.ts` практики React #12. Три стрелки не разбирайте глубоко, это образец. Главное: next(action) передаёт дальше. Спросите: «когда сработает logger?» На каждое действие, до редьюсера.' },
      { optional: true, self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Какое действие ушло и что вернул редьюсер.', minutes: 2,
        notes: 'Каждый раз спрашивайте: «какое действие ушло? что вернул редьюсер?»' },
      { type: 'type', project: 'Табло матча', tag: 'проект урока', section: 'Практика', title: 'Табло <em>матча на Redux</em>', lead: 'Печатаете код, и счёт голов растёт.', minutes: 19, self: 'Нажмите «Собрать проект»: код печатают поверх бледного образца, каждый шаг сразу работает. Первый шаг на странице не виден: он готовит срез. Внизу страницы видно, что лежит в сторе. В конце проект можно скачать.', notes: 'Каждый печатает в своём темпе. На слайде видно, сколько собрал каждый. Ждать всех не нужно: не успели, продолжат дома с того же места. После шага «Кнопки» спросите: «почему стор уже поменялся, а табло ещё 0 : 0?» На табло пока никто не подписан. Кто закончил, пусть найдёт в коде dispatch, subscribe и два селектора.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm start. В конце npm run check: 0 ошибок.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>стор кофейни</em>', lead: 'Срез корзины, стор и селекторы.',
        minutes: 21, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nДальше самостоятельная работа. Домашнее задание ждёт в кабинете.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Самостоятельная практика по теме урока. После каждого шага запускайте проект и смотрите результат.\n\nВ конце npm run check: 0 ошибок.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>стор задач</em>',
        lead: 'Два среза, селектор видимых, подписка и отписка.', minutes: 15, notes: 'Для тех, кто сделал практику урока раньше. Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'Стор не изменился', file: 'store.ts', problem: 'Хотели добавить латте в корзину, а в сторе по-прежнему 0 товаров.', ask: 'Что на самом деле делает add(…)?', bad: 'add(latte);\nstore.getState().cart.items.length;   // 0', good: 'store.dispatch(add(latte));', why: 'add(…) только создаёт объект действия. Изменяет стор dispatch.' },
      { title: 'Изменение мимо стора', file: 'store.ts', problem: 'Хотели добавить товар прямо в состояние, а получили ошибку.', ask: 'Как правильно менять стор?', bad: 'store.getState().cart.items.push(latte);\n// TypeError: Cannot add property 1,\n// object is not extensible', good: 'store.dispatch(add(latte));', why: 'Состояние заморожено. Менять его можно только редьюсером через dispatch.' },
      { title: 'И изменить, и вернуть', file: 'cartSlice.ts', problem: 'Редьюсер и меняет state, и возвращает новый массив: Redux выдаёт ошибку Immer.', ask: 'Что из двух нужно оставить?', bad: 'removed(state, action) {\n  state.items.pop();\n  return { items: [] };\n}\n// [Immer] An immer producer returned a new value\n// *and* modified its draft', good: 'removed(state, action) {\n  state.items = state.items.filter(…);\n}', why: 'Внутри createSlice либо меняйте state, либо верните новое значение. Оба сразу нельзя.' },
      { title: 'Запрос в редьюсере', file: 'cartSlice.ts', problem: 'В редьюсере делаем запрос на сервер, и поведение становится непредсказуемым.', ask: 'Каким должен быть редьюсер?', bad: 'add(state, action) {\n  fetch("/api/cart", …);\n  state.items.push(…);\n}', good: '// запросы будут в thunk (React #13)\n// редьюсер только считает', why: 'Редьюсер должен быть чистым: одни и те же входы дают один и тот же результат.' },
      { title: 'Копия данных', file: 'cartSlice.ts', problem: 'Цена товара поменялась, а в корзине старая.', ask: 'Что хранить в корзине?', bad: 'type CartLine = { id: number; price: number; qty: number };\n// цена поменялась, в корзине старая', good: 'type CartLine = { id: number; qty: number };\n// цена берётся из среза товаров', why: 'Храните id, остальное достаёт селектор. Тогда данные лежат в одном месте.' },
      { title: 'state = …', file: 'cartSlice.ts', problem: 'Хотели заменить значение в редьюсере, а состояние не изменилось.', ask: 'Что делает присваивание state = …?', bad: 'changed(state, action) {\n  state = action.payload;   // не работает\n}', good: 'changed(_state, action) {\n  return action.payload;\n}', why: 'Присваивание параметру стор не видит. Новое значение возвращают через return.' },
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
          ['Ещё редьюсер', 'remove', 'Immer'],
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
      ['Редьюсер', 'reducer', '«редьюсер»', '(state, action) => новое'],
      ['Отправить', 'dispatch', '«диспатч»', 'store.dispatch(a)'],
      ['Подписка', 'subscribe', '«сабскрайб»', 'store.subscribe(fn)'],
      ['Срез', 'slice', '«слайс»', 'createSlice'],
      ['Генератор действия', 'action creator', '«экшен криэйтор»', 'add(latte)'],
      ['Селектор', 'selector', '«селектор»', '(s: RootState) => …'],
      ['Тип результата', 'ReturnType', '«ретёрн тайп»', 'ReturnType<typeof f>'],
      ['Чистая функция', 'pure function', '«чистая»', 'без fetch и случайностей'],
      ['Неизменяемость', 'immutability', '«иммутабельность»', 'копия через ... или Immer'],
      ['Чужие действия', 'extraReducers', '«экстра редьюсеры»', 'addCase(loggedOut)'],
      ['Промежуточный слой', 'middleware', '«мидлвар»', 'логгер'],
      ['Нормализация', 'normalization', '«нормализация»', 'хранить id'],
    ],

    summary: [
      ['Редьюсер', 'reducer', ['`(state, action)` → новое состояние.', 'Копия через `...`, старый state не трогаем.', 'Незнакомый type: `return state`.']],
      ['Стор', 'store', ['`configureStore({ reducer })`.', '`dispatch(действие)` меняет, `getState()` читает.', '`subscribe(fn)`: после каждого dispatch.']],
      ['Срез', 'slice', ['`createSlice({ name, initialState, reducers })`.', '`slice.actions`: `add(x)` даёт `cart/add`.', 'Внутри можно `push`: Immer сделает копию.']],
      ['Селекторы', 'selectors', ['`RootState = ReturnType<typeof store.getState>`.', '`selectX = (s: RootState) => …`.', 'Сумму и число считает селектор, не хранят.']],
      ['Связь срезов', 'extraReducers', ['`extraReducers`: ответ на чужое действие.', '`addCase(loggedOut, () => initialState)`.', 'middleware видит каждое действие: `next(action)`.']],
    ],
    exceptions: [
      'add(x) без dispatch ничего не меняет.',
      'Менять getState() напрямую нельзя: объект заморожен.',
      'В редьюсере createSlice: либо менять state, либо return, не оба.',
      'state = … в редьюсере не работает: нужен return.',
      'Обычный редьюсер без createSlice: только копия, push нельзя.',
      'Редьюсер без fetch, Math.random и Date.now.',
      'Незнакомый type: состояние возвращается тем же.',
      'Подписчик срабатывает после каждого dispatch, даже незнакомого.',
      'Два среза с одинаковым name дают одинаковые type.',
      'subscribe ставят до dispatch: иначе первые изменения никто не увидит.',
    ],
  };
})();
